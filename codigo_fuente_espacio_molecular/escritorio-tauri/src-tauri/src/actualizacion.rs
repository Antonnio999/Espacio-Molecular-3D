//! Busca versiones nuevas en el sitio publicado (GitHub Pages). No usa la API de GitHub: así no hay límite de
//! consultas aunque decenas de computadores de un colegio salgan a internet con la misma dirección.
//!
//! 3 segundos después de abrir, en un hilo aparte (no frena la ventana ni la página), pide `version.json`
//! (solo HTTPS, máximo 64 KB, 10 s). De ahí salen dos cosas independientes:
//!   · `version_app` (mayor.menor.parche): si es mayor que la versión de este ejecutable, la pantalla de inicio
//!     muestra el botón "Actualizar a vX.Y.Z", que abre la página oficial de descargas en el navegador del sistema.
//!     Es solo un aviso opcional: la app nunca descarga ni instala un ejecutable.
//!   · `version` (fecha y hora de la página, igual que `buscarActualizacion()` de Electron): si es más nueva, descarga
//!     `index.html`, la revisa (misma versión, más de 500 000 caracteres y el título de la app) y la guarda de forma
//!     segura (primero `index.tmp`, luego se renombra). Se usa la próxima vez que se abra la app o, si la persona
//!     quiere, de inmediato con el botón "Usar la versión descargada" (`comandos::aplicar_actualizacion`).
//! Solo DESCARGA: nunca envía datos. Sin internet, con la versión al día o con una respuesta rara, no hace nada ni
//! muestra errores. La dirección se puede cambiar con la variable de entorno `EM3D_WEB` (para probar en local).

use std::fmt;
use std::path::{Path, PathBuf};
use std::sync::Mutex;
use std::time::{Duration, SystemTime, UNIX_EPOCH};

use tauri::http::header;
use tauri::{AppHandle, Manager, WebviewWindow};

use crate::pagina::{self, ARCHIVO, LARGO_MINIMO, TITULO};
use crate::{ventana, ErrorApp};

/// El sitio publicado (el mismo de Electron).
pub const WEB_PREDETERMINADA: &str = "https://antonnio999.github.io/Espacio-Molecular-3D/";
/// El mismo aviso que muestra Electron cuando termina la descarga.
pub const AVISO: &str = "window.__em3dAviso && window.__em3dAviso('Se descargó una versión nueva de Espacio Molecular 3D: se usará la próxima vez que abra la aplicación.', 'ok', 7000)";
/// Primero abre la app; después, en segundo plano, se pregunta.
const ESPERA_INICIAL: Duration = Duration::from_secs(3);
/// Tope para `version.json`: si el sitio no responde en ese tiempo, se deja para la próxima vez.
const TIEMPO_VERSION: Duration = Duration::from_secs(10);
/// Lo máximo que se acepta descargar: `version.json` tiene unos pocos bytes y la página pesa ~1,4 MB.
/// Una respuesta más grande no es la app (y no se deja que llene la memoria).
const MAXIMO_VERSION: usize = 64 * 1024;
const MAXIMO_PAGINA: usize = 32 * 1024 * 1024;
/// Solo se ofrecen enlaces de descarga del repositorio oficial.
const PREFIJO_DESCARGAS: &str = "https://github.com/antonnio999/Espacio-Molecular-3D/";

/// Dirección del sitio: `EM3D_WEB` si existe y no está vacía (como `process.env.EM3D_WEB || …` en Electron).
pub fn web() -> String {
    match std::env::var("EM3D_WEB") {
        Ok(w) if !w.is_empty() => w,
        _ => WEB_PREDETERMINADA.to_owned(),
    }
}

/// Versión de la app, `mayor.menor.parche`. Se compara por números (1.10.0 > 1.9.0), en ese orden.
#[derive(Debug, Clone, Copy, PartialEq, Eq, PartialOrd, Ord)]
pub struct Version(u32, u32, u32);

impl Version {
    /// Lee "1.2.0" o "v1.2.0". Cualquier otra cosa (letras, espacios, signos, partes de más o de menos) → `None`.
    pub fn leer(texto: &str) -> Option<Self> {
        let sin_v = texto.strip_prefix('v').unwrap_or(texto);
        let mut partes = sin_v.split('.');
        let v = Self(
            numero(partes.next())?,
            numero(partes.next())?,
            numero(partes.next())?,
        );
        partes.next().is_none().then_some(v)
    }
}

/// Solo dígitos (sin `+`, `-` ni espacios, que `parse` aceptaría o no), de 1 a 9 cifras (nunca se desborda).
fn numero(parte: Option<&str>) -> Option<u32> {
    let p = parte?;
    if p.is_empty() || p.len() > 9 || !p.bytes().all(|b| b.is_ascii_digit()) {
        return None;
    }
    p.parse().ok()
}

impl fmt::Display for Version {
    fn fmt(&self, f: &mut fmt::Formatter<'_>) -> fmt::Result {
        write!(f, "{}.{}.{}", self.0, self.1, self.2)
    }
}

/// Lo que se entiende de `version.json`. Cada campo se lee por separado: si uno falta o viene raro, los demás sirven.
#[derive(Debug, Default, PartialEq, Eq)]
pub struct Info {
    /// `version`: fecha y hora de la página publicada (también la leen Electron 1.0.x y Tauri 1.1.0).
    pub contenido: Option<String>,
    /// `version_app`: versión oficial de la app.
    pub app: Option<Version>,
    /// `url_descarga`: página oficial de descargas (solo si es del repositorio oficial).
    pub descarga: Option<String>,
}

/// Lee `version.json` sin confiar en nada: tamaño máximo, objeto JSON y cada campo de su tipo. Si no, `None`.
pub fn leer_info(json: &[u8]) -> Option<Info> {
    if json.len() > MAXIMO_VERSION {
        return None;
    }
    let valor: serde_json::Value = serde_json::from_slice(json).ok()?;
    let objeto = valor.as_object()?;
    let texto = |clave: &str| objeto.get(clave).and_then(serde_json::Value::as_str);
    Some(Info {
        contenido: texto("version")
            .filter(|v| !v.is_empty())
            .map(str::to_owned),
        app: texto("version_app").and_then(Version::leer),
        descarga: texto("url_descarga")
            .filter(|u| es_descarga_oficial(u))
            .map(str::to_owned),
    })
}

/// HTTPS, del repositorio oficial y solo con caracteres simples (nada que pueda engañar ni salirse del texto).
pub fn es_descarga_oficial(url: &str) -> bool {
    url.len() <= 300
        && url.strip_prefix(PREFIJO_DESCARGAS).is_some_and(|resto| {
            resto
                .bytes()
                .all(|b| b.is_ascii_alphanumeric() || b"._~/-".contains(&b))
        })
}

/// Lo que la pantalla de inicio necesita saber.
#[derive(Debug, Default, Clone, PartialEq, Eq)]
pub struct Novedad {
    /// Versión oficial más nueva que este ejecutable (botón "Actualizar a vX.Y.Z").
    pub app: Option<Version>,
    /// Página de descargas que dice `version.json` (si no hay, la página usa la de siempre).
    pub descarga: Option<String>,
    /// Ya se descargó una página más nueva, lista para usar (botón "Usar la versión descargada").
    pub descargada: bool,
}

/// Lo que recibe la página (`window.__em3dNovedad` del puente).
#[derive(serde::Serialize)]
struct ParaLaPagina<'a> {
    app: Option<String>,
    url: Option<&'a str>,
    descargada: bool,
}

impl Novedad {
    /// ¿Hay algo que mostrar?
    pub fn hay_algo(&self) -> bool {
        self.app.is_some() || self.descargada
    }

    /// Lo que se ejecuta en la página. Los datos van como JSON (una versión de solo números y puntos y un enlace ya
    /// revisado): nunca se arma código con texto que venga de internet.
    pub fn js(&self) -> String {
        let datos = serde_json::to_string(&ParaLaPagina {
            app: self.app.map(|v| v.to_string()),
            url: self.descarga.as_deref(),
            descargada: self.descargada,
        })
        .unwrap_or_else(|_| "null".to_owned());
        format!("window.__em3dNovedad && window.__em3dNovedad({datos})")
    }
}

/// La última novedad conocida. Se vuelve a avisar cada vez que la página termina de cargar (por ejemplo, al recargar).
#[derive(Default)]
pub struct EstadoNovedad(Mutex<Novedad>);

impl EstadoNovedad {
    fn poner(&self, n: &Novedad) {
        if let Ok(mut g) = self.0.lock() {
            *g = n.clone();
        }
    }

    /// La página descargada ya se está usando: deja de ofrecerse.
    pub fn marcar_aplicada(&self) {
        if let Ok(mut g) = self.0.lock() {
            g.descargada = false;
        }
    }

    fn js(&self) -> Option<String> {
        self.0.lock().ok().filter(|g| g.hay_algo()).map(|g| g.js())
    }
}

/// Programa la búsqueda: 3 s después de abrir, en un hilo aparte (no frena la ventana ni la página).
/// `version_actual` es la de la página en uso; `version_app`, la de este ejecutable (tauri.conf.json).
pub fn iniciar(app: AppHandle, carpeta: PathBuf, version_actual: String, version_app: String) {
    // si no se pudiera crear el hilo, la app sigue igual con la versión que tiene
    let _ = std::thread::Builder::new()
        .name("actualizacion".into())
        .spawn(move || {
            std::thread::sleep(ESPERA_INICIAL);
            let app_actual = Version::leer(&version_app);
            let hubo = tauri::async_runtime::block_on(buscar(
                &web(),
                &carpeta,
                &version_actual,
                app_actual,
                |n| publicar(&app, n),
            ));
            if matches!(hubo, Ok(ref n) if n.descargada) {
                if let Some(w) = app.get_webview_window(ventana::ETIQUETA) {
                    let _ = w.eval(AVISO);
                }
            }
        });
}

/// Guarda la novedad y se la dice a la página (si todavía no termina de cargar, se la dirá `reenviar`).
fn publicar(app: &AppHandle, n: &Novedad) {
    if let Some(e) = app.try_state::<EstadoNovedad>() {
        e.poner(n);
    }
    if let Some(w) = app.get_webview_window(ventana::ETIQUETA) {
        let _ = w.eval(n.js());
    }
}

/// La página terminó de cargar (también al recargar): se le vuelve a decir lo que ya se sabe.
pub fn reenviar(w: &WebviewWindow) {
    if let Some(js) = w.try_state::<EstadoNovedad>().and_then(|e| e.js()) {
        let _ = w.eval(js);
    }
}

/// Busca. Avisa con `al_saber` apenas hay algo nuevo (primero la versión de la app; después, si se descargó, la
/// página) y devuelve lo encontrado. Sin internet: `Err` (no se muestra). Al día o respuesta rara: nada nuevo.
pub async fn buscar(
    web: &str,
    carpeta: &Path,
    actual: &str,
    app_actual: Option<Version>,
    mut al_saber: impl FnMut(&Novedad),
) -> Result<Novedad, ErrorApp> {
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
        .timeout(TIEMPO_VERSION)
        .send()
        .await?;
    if !r.status().is_success() {
        return Ok(Novedad::default());
    }
    let Some(json) = leer_con_limite(r, MAXIMO_VERSION).await? else {
        return Ok(Novedad::default());
    };
    let Some(info) = leer_info(&json) else {
        return Ok(Novedad::default());
    };

    // 1) ¿hay una versión oficial de la app más nueva que este ejecutable?
    let mut novedad = Novedad {
        app: info.app.filter(|v| app_actual.is_some_and(|a| *v > a)),
        descarga: info.descarga,
        descargada: false,
    };
    if novedad.app.is_some() {
        al_saber(&novedad);
    }

    // 2) ¿hay una página más nueva? (igual que Electron)
    let Some(remota) = info.contenido.filter(|r| es_mas_nueva(r, actual)) else {
        return Ok(novedad);
    };
    let h = cliente
        .get(format!("{web}index.html?v={}", codificar(&remota)))
        .header(header::CACHE_CONTROL, "no-store")
        .send()
        .await?;
    if !h.status().is_success() {
        return Ok(novedad);
    }
    let Some(html) = leer_con_limite(h, MAXIMO_PAGINA).await? else {
        return Ok(novedad);
    };
    if !es_valida(&html, &remota) {
        return Ok(novedad);
    }
    guardar(carpeta, &html)?;
    novedad.descargada = true;
    al_saber(&novedad);
    Ok(novedad)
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

    fn json_completo(contenido: &str, app: &str) -> Vec<u8> {
        format!(
            "{{\"version\":\"{contenido}\",\"version_app\":\"{app}\",\"fecha\":\"2026-12-10\",\
             \"url_descarga\":\"https://github.com/antonnio999/Espacio-Molecular-3D/releases/latest\"}}"
        )
        .into_bytes()
    }

    fn v(texto: &str) -> Version {
        match Version::leer(texto) {
            Some(v) => v,
            None => unreachable!("versión de prueba inválida: {texto}"),
        }
    }

    const ESTA_APP: Option<Version> = Some(Version(1, 1, 0));

    #[test]
    fn lee_versiones_semanticas() {
        assert_eq!(Version::leer("1.2.0"), Some(Version(1, 2, 0)));
        assert_eq!(Version::leer("v1.10.3"), Some(Version(1, 10, 3)));
        assert_eq!(Version::leer("0.0.0"), Some(Version(0, 0, 0)));
        assert_eq!(v("1.2.0").to_string(), "1.2.0");
        for mala in [
            "",
            "1.2",
            "1.2.3.4",
            "1.2.x",
            " 1.2.0",
            "1.2.0 ",
            "+1.2.0",
            "1.+2.0",
            "1.-2.0",
            "1.2.0-beta",
            "1..0",
            "v",
            "vv1.2.0",
            "1234567890.0.0",
            "١.٢.٠",
        ] {
            assert_eq!(
                Version::leer(mala),
                None,
                "{mala:?} no es una versión válida"
            );
        }
    }

    #[test]
    fn compara_versiones_por_numero() {
        assert!(v("1.2.0") > v("1.1.0"));
        assert!(v("1.10.0") > v("1.9.0"), "por número, no por texto");
        assert!(v("2.0.0") > v("1.99.99"));
        assert!(v("1.1.1") > v("1.1.0"));
        assert!(v("1.1.0") == v("v1.1.0"));
        assert!(v("1.0.9") < v("1.1.0"));
    }

    #[test]
    fn lee_version_json_sin_confiar_en_nada() {
        let info = leer_info(&json_completo("2026-12-10 19:02:34", "1.2.0"));
        assert_eq!(
            info,
            Some(Info {
                contenido: Some("2026-12-10 19:02:34".into()),
                app: Some(Version(1, 2, 0)),
                descarga: Some(
                    "https://github.com/antonnio999/Espacio-Molecular-3D/releases/latest".into()
                ),
            })
        );
        // el formato antiguo (solo "version") sigue sirviendo para el contenido
        assert_eq!(
            leer_info(br#"{"version":"2026-12-10 19:02:34"}"#),
            Some(Info {
                contenido: Some("2026-12-10 19:02:34".into()),
                ..Info::default()
            })
        );
        // un campo raro no estropea los demás
        assert_eq!(
            leer_info(br#"{"version":"2026-12-10 19:02:34","version_app":120,"url_descarga":"https://ejemplo.com/x.exe"}"#)
                .map(|i| (i.contenido.is_some(), i.app, i.descarga)),
            Some((true, None, None))
        );
        assert_eq!(
            leer_info(br#"{"version_app":"1.2.0-beta"}"#).and_then(|i| i.app),
            None
        );
        // no es un objeto JSON: nada
        for malo in [
            &b""[..],
            b"no es json",
            b"[]",
            b"null",
            b"\"1.2.0\"",
            b"12",
            b"{\"version_app\":\"1.2.0\"",
            b"\xff\xfe",
        ] {
            assert_eq!(leer_info(malo), None, "{:?}", String::from_utf8_lossy(malo));
        }
        // demasiado grande o anidado sin fin: se descarta sin caerse
        let grande = format!(
            "{{\"version_app\":\"1.2.0\",\"x\":\"{}\"}}",
            "a".repeat(MAXIMO_VERSION)
        );
        assert_eq!(leer_info(grande.as_bytes()), None);
        assert_eq!(leer_info("[".repeat(20_000).as_bytes()), None);
    }

    #[test]
    fn solo_ofrece_enlaces_del_repositorio_oficial() {
        assert!(es_descarga_oficial(
            "https://github.com/antonnio999/Espacio-Molecular-3D/releases/latest"
        ));
        assert!(es_descarga_oficial(
            "https://github.com/antonnio999/Espacio-Molecular-3D/releases/tag/v1.2.0"
        ));
        for malo in [
            "http://github.com/antonnio999/Espacio-Molecular-3D/releases/latest",
            "https://github.com/antonnio999/Espacio-Molecular-3D.evil.com/",
            "https://github.com/otro/Espacio-Molecular-3D/releases/latest",
            "https://github.com.evil.com/antonnio999/Espacio-Molecular-3D/",
            "https://github.com/antonnio999/Espacio-Molecular-3D/x\")+alert(1)//",
            "https://github.com/antonnio999/Espacio-Molecular-3D/a b",
            "javascript:alert(1)",
        ] {
            assert!(!es_descarga_oficial(malo), "{malo}");
        }
        let largo = format!("{PREFIJO_DESCARGAS}{}", "a".repeat(300));
        assert!(!es_descarga_oficial(&largo));
    }

    #[test]
    fn avisa_a_la_pagina_con_json() {
        let n = Novedad {
            app: Some(Version(1, 2, 0)),
            descarga: Some(
                "https://github.com/antonnio999/Espacio-Molecular-3D/releases/latest".into(),
            ),
            descargada: true,
        };
        assert_eq!(
            n.js(),
            "window.__em3dNovedad && window.__em3dNovedad({\"app\":\"1.2.0\",\
             \"url\":\"https://github.com/antonnio999/Espacio-Molecular-3D/releases/latest\",\"descargada\":true})"
        );
        assert!(!Novedad::default().hay_algo());
        assert!(Novedad::default()
            .js()
            .ends_with("({\"app\":null,\"url\":null,\"descargada\":false})"));
    }

    #[test]
    fn recuerda_la_novedad_para_cuando_la_pagina_recarga() {
        let e = EstadoNovedad::default();
        assert_eq!(e.js(), None, "nada que decir");
        e.poner(&Novedad {
            app: Some(Version(1, 2, 0)),
            descarga: None,
            descargada: true,
        });
        assert!(e.js().is_some_and(|j| j.contains("\"descargada\":true")));
        e.marcar_aplicada();
        assert!(
            e.js().is_some_and(
                |j| j.contains("\"app\":\"1.2.0\"") && j.contains("\"descargada\":false")
            )
        );
        e.poner(&Novedad::default());
        assert_eq!(e.js(), None);
    }

    /// Corre `buscar` contra el servidor de prueba y devuelve el resultado y cada aviso que recibió la página.
    fn buscar_en(
        web: &str,
        carpeta: &Path,
        actual: &str,
        app_actual: Option<Version>,
    ) -> (Result<Novedad, ErrorApp>, Vec<Novedad>) {
        let mut avisos = Vec::new();
        let r = tauri::async_runtime::block_on(buscar(web, carpeta, actual, app_actual, |n| {
            avisos.push(n.clone())
        }));
        (r, avisos)
    }

    #[test]
    fn avisa_si_hay_una_version_oficial_mas_nueva() {
        // misma página, app más nueva: solo el aviso del botón (no descarga nada)
        let c = "2026-12-10 19:02:34";
        let web = servidor(json_completo(c, "1.2.0"), Vec::new(), 1);
        let carpeta = carpeta_prueba("app-nueva");
        let (r, avisos) = buscar_en(&web, &carpeta, c, ESTA_APP);
        let esperada = Novedad {
            app: Some(Version(1, 2, 0)),
            descarga: Some(
                "https://github.com/antonnio999/Espacio-Molecular-3D/releases/latest".into(),
            ),
            descargada: false,
        };
        assert!(matches!(r, Ok(ref n) if *n == esperada), "{r:?}");
        assert_eq!(avisos, vec![esperada]);
        assert!(!carpeta.exists(), "no escribe nada");
    }

    #[test]
    fn no_avisa_si_la_app_esta_al_dia_o_es_mas_nueva() {
        let c = "2026-12-10 19:02:34";
        for publicada in ["1.1.0", "1.0.9", "0.9.0", "1.2", "x"] {
            let web = servidor(json_completo(c, publicada), Vec::new(), 1);
            let (r, avisos) = buscar_en(&web, &carpeta_prueba("al-dia"), c, ESTA_APP);
            assert!(
                matches!(r, Ok(ref n) if !n.hay_algo()),
                "{publicada}: {r:?}"
            );
            assert!(avisos.is_empty(), "{publicada}: sin avisos");
        }
        // si no se sabe la versión de este ejecutable, nunca se ofrece actualizar
        let web = servidor(json_completo(c, "9.9.9"), Vec::new(), 1);
        let (r, avisos) = buscar_en(&web, &carpeta_prueba("sin-version"), c, None);
        assert!(matches!(r, Ok(ref n) if !n.hay_algo()), "{r:?}");
        assert!(avisos.is_empty());
    }

    #[test]
    fn app_y_pagina_nuevas_avisa_las_dos_cosas() {
        let nueva = "2999-01-01 00:00:00";
        let web = servidor(
            json_completo(nueva, "1.2.0"),
            pagina_con(nueva, LARGO_MINIMO),
            2,
        );
        let carpeta = carpeta_prueba("ambas");
        let _ = std::fs::remove_dir_all(&carpeta);
        let (r, avisos) = buscar_en(&web, &carpeta, "2026-01-01 00:00:00", ESTA_APP);
        assert!(
            matches!(r, Ok(ref n) if n.descargada && n.app == Some(Version(1, 2, 0))),
            "{r:?}"
        );
        // primero el botón de la app (apenas se sabe) y después, con la página ya guardada, las dos cosas
        assert_eq!(avisos.len(), 2);
        assert!(avisos
            .first()
            .is_some_and(|n| n.app.is_some() && !n.descargada));
        assert!(avisos
            .get(1)
            .is_some_and(|n| n.app.is_some() && n.descargada));
        assert!(carpeta.join(ARCHIVO).exists());
        let _ = std::fs::remove_dir_all(&carpeta);
    }

    #[test]
    fn descarga_y_guarda_una_version_nueva() {
        let v = "2999-01-01 00:00:00";
        let web = servidor(json_version(v), pagina_con(v, LARGO_MINIMO), 2);
        let carpeta = carpeta_prueba("nueva");
        let _ = std::fs::remove_dir_all(&carpeta);
        let (r, avisos) = buscar_en(&web, &carpeta, "2026-01-01 00:00:00", ESTA_APP);
        assert!(
            matches!(r, Ok(ref n) if n.descargada && n.app.is_none()),
            "{r:?}"
        );
        assert_eq!(
            avisos.len(),
            1,
            "la página se ofrece para usar de inmediato"
        );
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
        let (r, avisos) = buscar_en(&web, &carpeta, v, ESTA_APP);
        assert!(matches!(r, Ok(ref n) if !n.hay_algo()), "{r:?}");
        assert!(avisos.is_empty());
        assert!(!carpeta.exists(), "no escribe nada");
    }

    #[test]
    fn descarta_una_respuesta_demasiado_grande() {
        let v = "2999-01-01 00:00:00";
        // version.json gigante: se descarta sin leerlo entero
        let web = servidor(vec![b' '; MAXIMO_VERSION + 1], Vec::new(), 1);
        let carpeta = carpeta_prueba("grande-json");
        let (r, avisos) = buscar_en(&web, &carpeta, "2026-01-01 00:00:00", ESTA_APP);
        assert!(matches!(r, Ok(ref n) if !n.hay_algo()), "{r:?}");
        assert!(avisos.is_empty());
        // página más grande que el máximo (aunque traiga la versión y el título): no se guarda
        let web = servidor(json_version(v), pagina_con(v, MAXIMO_PAGINA), 2);
        let carpeta = carpeta_prueba("grande-html");
        let (r, avisos) = buscar_en(&web, &carpeta, "2026-01-01 00:00:00", ESTA_APP);
        assert!(matches!(r, Ok(ref n) if !n.hay_algo()), "{r:?}");
        assert!(avisos.is_empty());
        assert!(!carpeta.exists(), "no escribe nada");
    }

    #[test]
    fn sin_internet_no_hace_nada() {
        // puerto 9 en 127.0.0.1: nadie responde
        let carpeta = carpeta_prueba("sin-red");
        let (r, avisos) = buscar_en(
            "http://127.0.0.1:9/",
            &carpeta,
            "2026-01-01 00:00:00",
            ESTA_APP,
        );
        assert!(r.is_err());
        assert!(avisos.is_empty(), "sin avisos ni ventanas");
        assert!(!carpeta.exists(), "no escribe nada");
    }
}
