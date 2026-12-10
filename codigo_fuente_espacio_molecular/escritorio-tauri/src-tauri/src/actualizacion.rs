//! Busca una versión nueva de la página (igual que `buscarActualizacion()` de Electron).
//!
//! 8 segundos después de abrir, pide `version.json` al sitio publicado (GitHub Pages). Si hay una versión más
//! nueva, descarga `index.html`, la revisa (misma versión, más de 500 000 caracteres y el título de la app) y la
//! guarda de forma segura (primero `index.tmp`, luego se renombra). Se usa la próxima vez que se abra la app.
//! Solo DESCARGA: nunca envía datos. Sin internet no hace nada ni muestra errores.
//! La dirección se puede cambiar con la variable de entorno `EM3D_WEB` (para probar con un servidor local).

use std::path::{Path, PathBuf};
use std::time::{Duration, SystemTime, UNIX_EPOCH};

use tauri::http::header;
use tauri::{AppHandle, Manager};

use crate::pagina::{self, ARCHIVO, LARGO_MINIMO, TITULO};
use crate::{ventana, ErrorApp};

/// El sitio publicado (el mismo de Electron).
pub const WEB_PREDETERMINADA: &str = "https://antonnio999.github.io/Espacio-Molecular-3D/";
/// El mismo aviso que muestra Electron cuando termina la descarga.
pub const AVISO: &str = "window.__em3dAviso && window.__em3dAviso('Se descargó una versión nueva de Espacio Molecular 3D: se usará la próxima vez que abra la aplicación.', 'ok', 7000)";
const ESPERA_INICIAL: Duration = Duration::from_secs(8);
/// Lo máximo que se acepta descargar: `version.json` tiene unos pocos bytes y la página pesa ~1,4 MB.
/// Una respuesta más grande no es la app (y no se deja que llene la memoria).
const MAXIMO_VERSION: usize = 64 * 1024;
const MAXIMO_PAGINA: usize = 32 * 1024 * 1024;

/// Dirección del sitio: `EM3D_WEB` si existe y no está vacía (como `process.env.EM3D_WEB || …` en Electron).
pub fn web() -> String {
    match std::env::var("EM3D_WEB") {
        Ok(w) if !w.is_empty() => w,
        _ => WEB_PREDETERMINADA.to_owned(),
    }
}

/// Programa la búsqueda: 8 s después de abrir, en un hilo aparte (no frena la ventana ni la página).
pub fn iniciar(app: AppHandle, carpeta: PathBuf, version_actual: String) {
    // si no se pudiera crear el hilo, la app sigue igual con la versión que tiene
    let _ = std::thread::Builder::new()
        .name("actualizacion".into())
        .spawn(move || {
            std::thread::sleep(ESPERA_INICIAL);
            let hubo = tauri::async_runtime::block_on(buscar(&web(), &carpeta, &version_actual));
            if matches!(hubo, Ok(true)) {
                if let Some(w) = app.get_webview_window(ventana::ETIQUETA) {
                    let _ = w.eval(AVISO);
                }
            }
        });
}

/// Devuelve `Ok(true)` si se descargó y guardó una versión nueva.
pub async fn buscar(web: &str, carpeta: &Path, actual: &str) -> Result<bool, ErrorApp> {
    let cliente = reqwest::Client::builder()
        .timeout(Duration::from_secs(60))
        .connect_timeout(Duration::from_secs(10))
        .user_agent(concat!("EspacioMolecular3D/", env!("CARGO_PKG_VERSION")))
        // si el sitio es https (el publicado), una redirección nunca puede llevar a http sin cifrar
        .https_only(web.starts_with("https://"))
        .build()?;
    let ahora = SystemTime::now()
        .duration_since(UNIX_EPOCH)
        .map(|d| d.as_millis())
        .unwrap_or_default();

    let r = cliente
        .get(format!("{web}version.json?t={ahora}"))
        .header(header::CACHE_CONTROL, "no-store")
        .send()
        .await?;
    if !r.status().is_success() {
        return Ok(false);
    }
    let Some(json) = leer_con_limite(r, MAXIMO_VERSION).await? else {
        return Ok(false);
    };
    let info: serde_json::Value = match serde_json::from_slice(&json) {
        Ok(v) => v,
        Err(_) => return Ok(false),
    };
    let Some(remota) = info.get("version").and_then(|v| v.as_str()) else {
        return Ok(false);
    };
    if !es_mas_nueva(remota, actual) {
        return Ok(false);
    }

    let h = cliente
        .get(format!("{web}index.html?v={}", codificar(remota)))
        .header(header::CACHE_CONTROL, "no-store")
        .send()
        .await?;
    if !h.status().is_success() {
        return Ok(false);
    }
    let Some(html) = leer_con_limite(h, MAXIMO_PAGINA).await? else {
        return Ok(false);
    };
    if !es_valida(&html, remota) {
        return Ok(false);
    }
    guardar(carpeta, &html)?;
    Ok(true)
}

/// Lee la respuesta completa, pero si pasa de `maximo` bytes la descarta (`None`) sin seguir descargando.
async fn leer_con_limite(
    mut r: reqwest::Response,
    maximo: usize,
) -> Result<Option<Vec<u8>>, ErrorApp> {
    let tope = u64::try_from(maximo).unwrap_or(u64::MAX);
    if r.content_length().is_some_and(|n| n > tope) {
        return Ok(None);
    }
    let mut datos = Vec::new();
    while let Some(trozo) = r.chunk().await? {
        if datos.len().saturating_add(trozo.len()) > maximo {
            return Ok(None);
        }
        datos.extend_from_slice(&trozo);
    }
    Ok(Some(datos))
}

/// `info.version` existe y es mayor que la versión en uso (comparación de texto, como en Electron).
pub fn es_mas_nueva(remota: &str, actual: &str) -> bool {
    !remota.is_empty() && remota > actual
}

/// Misma revisión que Electron: la versión del meta coincide, pesa al menos 500 000 caracteres y es la app.
pub fn es_valida(html: &[u8], version: &str) -> bool {
    pagina::version_de(html) == Some(version)
        && pagina::largo_js(html) >= LARGO_MINIMO
        && String::from_utf8_lossy(html).contains(TITULO)
}

/// Escritura segura: primero `index.tmp` y después se renombra (nunca queda un archivo a medias).
pub fn guardar(carpeta: &Path, html: &[u8]) -> Result<(), ErrorApp> {
    std::fs::create_dir_all(carpeta)?;
    let tmp = carpeta.join("index.tmp");
    std::fs::write(&tmp, html)?;
    std::fs::rename(&tmp, carpeta.join(ARCHIVO))?;
    Ok(())
}

/// Igual que `encodeURIComponent` de JavaScript.
pub fn codificar(texto: &str) -> String {
    let mut s = String::with_capacity(texto.len() * 3);
    for b in texto.bytes() {
        if b.is_ascii_alphanumeric() || b"-_.!~*'()".contains(&b) {
            s.push(char::from(b));
        } else {
            s.push_str(&format!("%{b:02X}"));
        }
    }
    s
}

#[cfg(test)]
mod pruebas {
    use super::*;

    fn pagina_con(version: &str, relleno: usize) -> Vec<u8> {
        format!(
            "<html><head><meta name=\"em3d-version\" content=\"{version}\">{TITULO}</head><body>{}</body></html>",
            "x".repeat(relleno)
        )
        .into_bytes()
    }

    #[test]
    fn codifica_como_encode_uri_component() {
        assert_eq!(
            codificar("2026-12-10 02:35:31"),
            "2026-12-10%2002%3A35%3A31"
        );
        assert_eq!(codificar("a/b?c&d=é"), "a%2Fb%3Fc%26d%3D%C3%A9");
        assert_eq!(codificar("-_.!~*'()"), "-_.!~*'()");
    }

    #[test]
    fn compara_versiones_como_electron() {
        assert!(es_mas_nueva("2026-12-11 00:00:00", "2026-12-10 23:59:59"));
        assert!(!es_mas_nueva("2026-12-10 02:35:31", "2026-12-10 02:35:31"));
        assert!(!es_mas_nueva("2026-01-01 00:00:00", "2026-12-10 02:35:31"));
        assert!(!es_mas_nueva("", "2026-12-10 02:35:31"));
    }

    #[test]
    fn revisa_la_pagina_descargada() {
        let v = "2999-01-01 00:00:00";
        assert!(es_valida(&pagina_con(v, LARGO_MINIMO), v));
        assert!(!es_valida(&pagina_con(v, 10), v), "incompleta");
        assert!(
            !es_valida(&pagina_con(v, LARGO_MINIMO), "2999-01-02 00:00:00"),
            "otra versión"
        );
        let sin_titulo = String::from_utf8_lossy(&pagina_con(v, LARGO_MINIMO))
            .replace(TITULO, "<title>Otra</title>");
        assert!(
            !es_valida(sin_titulo.as_bytes(), v),
            "sin el título de la app"
        );
    }

    /// Carpeta de pruebas dentro de `target\` (nunca fuera de la carpeta de trabajo).
    fn carpeta_prueba(nombre: &str) -> PathBuf {
        Path::new(env!("CARGO_MANIFEST_DIR"))
            .join("target")
            .join("pruebas")
            .join(format!("{nombre}-{}", std::process::id()))
    }

    #[test]
    fn guarda_de_forma_segura() {
        let carpeta = carpeta_prueba("guardar");
        let _ = std::fs::remove_dir_all(&carpeta);
        assert!(guardar(&carpeta, b"uno").is_ok());
        assert!(guardar(&carpeta, b"dos").is_ok(), "reemplaza la anterior");
        assert_eq!(
            std::fs::read(carpeta.join(ARCHIVO)).ok(),
            Some(b"dos".to_vec())
        );
        assert!(!carpeta.join("index.tmp").exists());
        let _ = std::fs::remove_dir_all(&carpeta);
    }

    /// Servidor HTTP mínimo en 127.0.0.1 (puerto libre al azar) para las pruebas: responde `version.json` e
    /// `index.html` con lo que se le pase, `pedidos` veces, y se cierra. Nunca sale a internet.
    fn servidor(json: Vec<u8>, html: Vec<u8>, pedidos: usize) -> String {
        use std::io::{Read, Write};
        let Ok(escucha) = std::net::TcpListener::bind("127.0.0.1:0") else {
            unreachable!("no se pudo abrir un puerto local para la prueba");
        };
        let puerto = escucha.local_addr().map(|d| d.port()).unwrap_or_default();
        std::thread::spawn(move || {
            for conexion in escucha.incoming().take(pedidos) {
                let Ok(mut c) = conexion else { continue };
                let mut b = [0u8; 2048];
                let n = c.read(&mut b).unwrap_or(0);
                let pedido = String::from_utf8_lossy(b.get(..n).unwrap_or_default()).into_owned();
                let cuerpo = if pedido.starts_with("GET /version.json") {
                    &json
                } else {
                    &html
                };
                let _ = c.write_all(
                    format!(
                        "HTTP/1.1 200 OK\r\nContent-Length: {}\r\nConnection: close\r\n\r\n",
                        cuerpo.len()
                    )
                    .as_bytes(),
                );
                let _ = c.write_all(cuerpo);
            }
        });
        format!("http://127.0.0.1:{puerto}/")
    }

    fn json_version(v: &str) -> Vec<u8> {
        format!("{{\"version\":\"{v}\"}}").into_bytes()
    }

    #[test]
    fn descarga_y_guarda_una_version_nueva() {
        let v = "2999-01-01 00:00:00";
        let web = servidor(json_version(v), pagina_con(v, LARGO_MINIMO), 2);
        let carpeta = carpeta_prueba("nueva");
        let _ = std::fs::remove_dir_all(&carpeta);
        let r = tauri::async_runtime::block_on(buscar(&web, &carpeta, "2026-01-01 00:00:00"));
        assert!(matches!(r, Ok(true)), "{r:?}");
        assert_eq!(
            std::fs::read(carpeta.join(ARCHIVO)).ok(),
            Some(pagina_con(v, LARGO_MINIMO))
        );
        let _ = std::fs::remove_dir_all(&carpeta);
    }

    #[test]
    fn no_descarga_si_no_hay_version_nueva() {
        let v = "2026-01-01 00:00:00";
        let web = servidor(json_version(v), Vec::new(), 1);
        let carpeta = carpeta_prueba("igual");
        let r = tauri::async_runtime::block_on(buscar(&web, &carpeta, v));
        assert!(matches!(r, Ok(false)), "{r:?}");
        assert!(!carpeta.exists(), "no escribe nada");
    }

    #[test]
    fn descarta_una_respuesta_demasiado_grande() {
        let v = "2999-01-01 00:00:00";
        // version.json gigante: se descarta sin leerlo entero
        let web = servidor(vec![b' '; MAXIMO_VERSION + 1], Vec::new(), 1);
        let carpeta = carpeta_prueba("grande-json");
        let r = tauri::async_runtime::block_on(buscar(&web, &carpeta, "2026-01-01 00:00:00"));
        assert!(matches!(r, Ok(false)), "{r:?}");
        // página más grande que el máximo (aunque traiga la versión y el título): no se guarda
        let web = servidor(json_version(v), pagina_con(v, MAXIMO_PAGINA), 2);
        let carpeta = carpeta_prueba("grande-html");
        let r = tauri::async_runtime::block_on(buscar(&web, &carpeta, "2026-01-01 00:00:00"));
        assert!(matches!(r, Ok(false)), "{r:?}");
        assert!(!carpeta.exists(), "no escribe nada");
    }

    #[test]
    fn sin_internet_no_hace_nada() {
        // puerto 9 en 127.0.0.1: nadie responde
        let carpeta = carpeta_prueba("sin-red");
        let r = tauri::async_runtime::block_on(buscar(
            "http://127.0.0.1:9/",
            &carpeta,
            "2026-01-01 00:00:00",
        ));
        assert!(r.is_err());
        assert!(!carpeta.exists(), "no escribe nada");
    }
}
