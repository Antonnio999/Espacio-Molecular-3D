//! La ventana principal: igual que `crearVentana()` de escritorio/main.js (Electron).
//!
//! Funciona igual en Windows, macOS y Linux. Lo que es solo de Windows (los parámetros de WebView2 y ocultar el
//! contenido al minimizar) va marcado con `#[cfg(windows)]`; lo de Linux (WebKitGTK), con `target_os = "linux"`.
//! El origen de la página es `http://em3d.localhost` en Windows y `em3d://localhost` en macOS y Linux.

use std::path::{Path, PathBuf};
use std::sync::atomic::{AtomicBool, Ordering};
use std::sync::Arc;
use std::time::Duration;

use tauri::webview::{NewWindowResponse, PageLoadEvent};
#[cfg(windows)]
use tauri::Webview;
use tauri::{AppHandle, Manager, Url, WebviewWindow, WebviewWindowBuilder, Window, WindowEvent};
use tauri_plugin_opener::OpenerExt;

use crate::{actualizacion, protocolo, ErrorApp};

/// Etiqueta de la ventana principal (la misma de tauri.conf.json y capabilities/principal.json).
pub const ETIQUETA: &str = "main";

/// Script que se inyecta antes que la página: `window.escritorio`, bloqueo de atrás/adelante, etc.
const PUENTE: &str = include_str!("puente.js");
/// Marca del puente que se reemplaza por la versión de este ejecutable.
const MARCA_VERSION: &str = "__EM3D_VERSION_APP__";

/// El puente con la versión de este ejecutable (`window.escritorio.version`). Solo pasan letras, números y `.+-`:
/// queda dentro de un texto de JavaScript.
pub fn puente(version_app: &str) -> String {
    let limpia: String = version_app
        .chars()
        .filter(|c| c.is_ascii_alphanumeric() || matches!(c, '.' | '+' | '-'))
        .take(40)
        .collect();
    PUENTE.replace(MARCA_VERSION, &limpia)
}

/// Al cerrar con la X (o Alt+F4): la página guarda lo construido (su `pagehide`) y después pide cerrar.
/// Es lo mismo que hace `window.escritorio.cerrar()` del puente.
const GUARDAR_Y_CERRAR: &str =
    "(function(){try{window.dispatchEvent(new PageTransitionEvent('pagehide',{persisted:false}))}\
catch(e){try{window.dispatchEvent(new Event('pagehide'))}catch(_){}}\
try{window.__TAURI_INTERNALS__.invoke('cerrar')}catch(e){}})()";

/// Si la página no alcanza a responder (por ejemplo, si estuviera trabada), la app se cierra igual.
const RESPALDO_CIERRE: Duration = Duration::from_millis(1500);

/// Último estado de pantalla completa avisado a la página (para no avisar dos veces lo mismo).
#[derive(Default)]
pub struct EstadoPantalla(AtomicBool);

/// Ya se pidió cerrar (para no repetir el guardado si se aprieta la X dos veces).
#[derive(Default)]
pub struct Cerrando(AtomicBool);

/// El contenido está oculto porque la ventana está minimizada (solo Windows).
#[cfg(windows)]
#[derive(Default)]
pub struct ContenidoOculto(AtomicBool);

/// Crea la ventana con los mismos datos que Electron: 1366×820, mínimo 900×600, fondo #F3F6FA, título,
/// oculta hasta que la página carga y entonces se muestra maximizada (sin destello blanco).
pub fn crear(app: &AppHandle, datos: &Path, version_app: &str) -> Result<(), ErrorApp> {
    let cfg = app
        .config()
        .app
        .windows
        .iter()
        .find(|w| w.label == ETIQUETA)
        .ok_or(ErrorApp::SinConfiguracionDeVentana)?
        .clone();
    let datos = datos.to_path_buf();
    app.manage(EstadoPantalla::default());
    app.manage(Cerrando::default());
    #[cfg(windows)]
    app.manage(ContenidoOculto::default());

    let app_nav = app.clone();
    let app_nueva = app.clone();
    let mostrada = Arc::new(AtomicBool::new(false));

    // macOS no permite elegir la carpeta de datos (WKWebView usa la de la app); Windows y Linux sí
    let constructor = WebviewWindowBuilder::from_config(app, &cfg)?.data_directory(datos);
    // parámetros de Chromium: solo existen en WebView2 (Windows)
    #[cfg(windows)]
    let constructor = constructor.additional_browser_args(&argumentos_navegador(
        cfg.additional_browser_args.as_deref().unwrap_or_default(),
    ));
    constructor
        .initialization_script(puente(version_app))
        // la ventana solo muestra la app: nunca navega a otra página ni a un archivo soltado encima
        .on_navigation(move |url| {
            if es_propia(url) {
                return true;
            }
            abrir_afuera(&app_nav, url);
            false
        })
        // nunca ventanas nuevas; los enlaces a internet se abren en el navegador del sistema
        .on_new_window(move |url, _caracteristicas| {
            abrir_afuera(&app_nueva, &url);
            NewWindowResponse::Deny
        })
        // como 'ready-to-show' de Electron: se muestra (maximizada) recién cuando la página está lista
        .on_page_load(move |w, carga| {
            if matches!(carga.event(), PageLoadEvent::Finished) {
                if !mostrada.swap(true, Ordering::SeqCst) {
                    let _ = w.maximize();
                    let _ = w.show();
                    let _ = w.set_focus();
                }
                // si ya se sabe de una versión nueva (por ejemplo, después de recargar), la pantalla de inicio lo muestra
                actualizacion::reenviar(&w);
            }
        })
        .build()?;
    Ok(())
}

/// Eventos de la ventana. Si la pantalla completa cambia por fuera de los comandos (por ejemplo, si la página
/// pidiera la pantalla completa "de página"), se avisa igual a la página (Electron: 'enter/leave-full-screen').
pub fn al_evento(ventana: &Window, evento: &WindowEvent) {
    match evento {
        WindowEvent::Resized(tamano) => {
            if let Some(w) = ventana.app_handle().get_webview_window(ventana.label()) {
                if let Ok(v) = w.is_fullscreen() {
                    avisar_pantalla(&w, v);
                }
                // WebView2 no avisa a la página al minimizar; WKWebView (macOS) y WebKitGTK (Linux) sí lo hacen solos
                #[cfg(windows)]
                {
                    let minimizada = w
                        .is_minimized()
                        .unwrap_or(tamano.width == 0 && tamano.height == 0);
                    mostrar_contenido(&w, !minimizada);
                }
                #[cfg(not(windows))]
                let _ = tamano;
            }
        }
        // Cerrar siempre cierra (aunque la página tenga `beforeunload`), pero antes la página guarda.
        WindowEvent::CloseRequested { api, .. } => {
            let ya = ventana
                .try_state::<Cerrando>()
                .map(|c| c.0.swap(true, Ordering::SeqCst))
                .unwrap_or(true);
            if ya {
                return; // segunda vez: se deja cerrar de inmediato
            }
            api.prevent_close();
            if let Some(w) = ventana.app_handle().get_webview_window(ventana.label()) {
                let _ = w.eval(GUARDAR_Y_CERRAR);
            }
            let app = ventana.app_handle().clone();
            let _ = std::thread::Builder::new()
                .name("respaldo-cierre".into())
                .spawn(move || {
                    std::thread::sleep(RESPALDO_CIERRE);
                    app.exit(0);
                });
        }
        _ => {}
    }
}

/// Si la app ya estaba abierta y se abre de nuevo: se trae al frente esa ventana (y se restaura si estaba
/// minimizada), igual que `second-instance` de Electron.
pub fn traer_al_frente(app: &AppHandle) {
    if let Some(w) = app.get_webview_window(ETIQUETA) {
        if w.is_minimized().unwrap_or(false) {
            let _ = w.unminimize();
        }
        let _ = w.show();
        let _ = w.set_focus();
    }
}

/// Minimizada: se oculta el contenido (WebView2 avisa a la página `visibilitychange` → "hidden"; la página deja de
/// dibujar y el laboratorio se guarda), igual que en Electron al minimizar. Al restaurar se muestra de nuevo y
/// recupera el foco del teclado. Solo actúa cuando cambia. Solo Windows.
#[cfg(windows)]
fn mostrar_contenido(w: &WebviewWindow, visible: bool) {
    let cambio = w
        .try_state::<ContenidoOculto>()
        .map(|e| e.0.swap(!visible, Ordering::SeqCst) == visible)
        .unwrap_or(false);
    if !cambio {
        return;
    }
    let contenido: &Webview = w.as_ref();
    if visible {
        let _ = contenido.show();
        let _ = contenido.set_focus();
    } else {
        let _ = contenido.hide();
    }
}

/// Avisa a la página que la ventana entró o salió de pantalla completa (solo si cambió).
pub fn avisar_pantalla(w: &WebviewWindow, v: bool) {
    let cambio = w
        .try_state::<EstadoPantalla>()
        .map(|e| e.0.swap(v, Ordering::SeqCst) != v)
        .unwrap_or(true);
    if cambio {
        let _ = w.eval(format!(
            "window.__em3dPantalla && window.__em3dPantalla({v})"
        ));
    }
}

/// ¿La dirección es la propia app? Solo `http://em3d.localhost` (Windows, sin puerto), `em3d://localhost` (macOS y
/// Linux), esos mismos orígenes dentro de `blob:` (guardar imágenes) y `about:blank`.
pub fn es_propia(url: &Url) -> bool {
    match url.scheme() {
        "http" => url.host_str() == Some(protocolo::HOST) && url.port().is_none(),
        "em3d" => url.host_str() == Some("localhost") && url.port().is_none(),
        "blob" => [protocolo::ORIGEN_WINDOWS, protocolo::ORIGEN_MAC_LINUX]
            .iter()
            .any(|o| url.path().starts_with(&format!("{o}/"))),
        "about" => url.path() == "blank",
        _ => false,
    }
}

/// Las páginas de internet (http/https) se abren en el navegador del sistema. Cualquier otra cosa se ignora.
fn abrir_afuera(app: &AppHandle, url: &Url) {
    if matches!(url.scheme(), "http" | "https") && !es_propia(url) {
        let _ = app.opener().open_url(url.as_str(), None::<&str>);
    }
}

/// Carpeta de datos de la app: en Roaming, como Electron (`%APPDATA%\<identificador>`). Ahí WebView2 crea
/// `EBWebView` (localStorage, caché) y la actualización deja `version-nueva\index.html`. En desarrollo y en
/// medición se usa una subcarpeta aparte para no tocar lo guardado por la app instalada; ahí, además,
/// `EM3D_DATOS` puede indicar otra carpeta (las pruebas usan una dentro de la copia de trabajo, como Electron
/// con `--user-data-dir`). El ejecutable de producción no lee `EM3D_DATOS`.
pub fn carpeta_datos(app: &AppHandle) -> Result<PathBuf, ErrorApp> {
    if cfg!(any(debug_assertions, feature = "medicion")) {
        if let Some(d) = std::env::var_os("EM3D_DATOS").filter(|d| !d.is_empty()) {
            return Ok(PathBuf::from(d));
        }
    }
    let base = app.path().app_data_dir()?;
    Ok(if cfg!(feature = "medicion") {
        base.join("medicion")
    } else if cfg!(debug_assertions) {
        base.join("desarrollo")
    } else {
        base
    })
}

/// Linux: con el controlador propietario de NVIDIA, WebKitGTK (2.42 o más nuevo) puede dejar la ventana en blanco
/// al dibujar con DMA-BUF. En ese caso se usa el camino de dibujo anterior (WebGL sigue usando la tarjeta de video).
/// Solo si la persona no eligió otra cosa con la misma variable. Se llama al empezar, antes de crear la ventana.
#[cfg(target_os = "linux")]
pub fn preparar_webkitgtk() {
    const VARIABLE: &str = "WEBKIT_DISABLE_DMABUF_RENDERER";
    if std::env::var_os(VARIABLE).is_none() && Path::new("/proc/driver/nvidia/version").exists() {
        std::env::set_var(VARIABLE, "1");
    }
}

/// Parámetros de Chromium para WebView2 (los de tauri.conf.json: GPU + los que Tauri pone por defecto). Solo Windows.
/// Solo en desarrollo y en la compilación de medición (nunca en el instalador):
///   · se abre el puerto de depuración en 127.0.0.1 (`EM3D_PUERTO_DEPURACION`, por defecto 9223);
///   · `EM3D_SIN_OCLUSION` agrega una función a `--disable-features` (la medición desactiva en ambas apps
///     la detección de "ventana tapada", para que Chromium siga dibujando mientras se mide).
#[cfg(windows)]
fn argumentos_navegador(base: &str) -> String {
    if cfg!(any(debug_assertions, feature = "medicion")) {
        let puerto = std::env::var("EM3D_PUERTO_DEPURACION")
            .ok()
            .and_then(|p| p.parse::<u16>().ok())
            .unwrap_or(9223);
        let sin_oclusion = std::env::var("EM3D_SIN_OCLUSION").unwrap_or_default();
        format!(
            "{} --remote-debugging-port={puerto}",
            con_funcion_desactivada(base, &sin_oclusion)
        )
    } else {
        base.to_owned()
    }
}

/// Agrega `funcion` a la lista de `--disable-features=` (sin repetir el parámetro, que Chromium leería una sola vez).
/// Solo acepta nombres de funciones de Chromium (letras y números).
#[cfg(windows)]
fn con_funcion_desactivada(base: &str, funcion: &str) -> String {
    const CLAVE: &str = "--disable-features=";
    if funcion.is_empty() || !funcion.chars().all(|c| c.is_ascii_alphanumeric()) {
        return base.to_owned();
    }
    let partes: Vec<String> = base
        .split_whitespace()
        .map(|p| match p.strip_prefix(CLAVE) {
            Some(lista) => format!("{CLAVE}{lista},{funcion}"),
            None => p.to_owned(),
        })
        .collect();
    let mut s = partes.join(" ");
    if !s.contains(CLAVE) {
        s = format!("{s} {CLAVE}{funcion}");
    }
    s
}

#[cfg(test)]
mod pruebas {
    use super::*;

    fn u(s: &str) -> Url {
        match Url::parse(s) {
            Ok(u) => u,
            Err(e) => unreachable!("URL de prueba inválida {s}: {e}"),
        }
    }

    #[test]
    fn solo_la_app_es_propia() {
        for s in [
            "http://em3d.localhost/index.html?exe=1",
            "http://em3d.localhost/index.html?exe=1#libre",
            "http://em3d.localhost/",
            "em3d://localhost/index.html?exe=1",
            "em3d://localhost/index.html?exe=1#libre",
            "blob:http://em3d.localhost/0b6c3c5e-1d2a-4f00-9c1e-2b9a2c5c1d11",
            "blob:em3d://localhost/0b6c3c5e-1d2a-4f00-9c1e-2b9a2c5c1d11",
            "about:blank",
        ] {
            assert!(es_propia(&u(s)), "{s} debería ser propia");
        }
        for s in [
            "https://em3d.localhost/index.html",
            "http://em3d.localhost:8080/index.html",
            "http://otro.localhost/",
            "https://antonnio999.github.io/Espacio-Molecular-3D/",
            "file:///C:/Users/x/Desktop/archivo.json",
            "data:text/html,<b>x</b>",
            "blob:https://ejemplo.com/123",
            "blob:em3d://otro/123",
            "blob:http://em3d.localhost.ejemplo.com/123",
            "em3d://localhost:8080/index.html",
            "em3d://otro/index.html",
            "javascript:alert(1)",
        ] {
            assert!(!es_propia(&u(s)), "{s} NO debería ser propia");
        }
    }

    #[test]
    fn el_puente_lleva_la_version_de_este_ejecutable() {
        assert_eq!(PUENTE.matches(MARCA_VERSION).count(), 1);
        let p = puente("1.2.0");
        assert!(p.contains("'1.2.0'"));
        assert!(!p.contains(MARCA_VERSION));
        // nada que pueda salirse del texto de JavaScript
        let p = puente("1.2.0';alert(1);'\\\n</script>");
        assert!(
            p.contains("'1.2.0alert1script'"),
            "solo letras, números y . + -"
        );
    }

    #[cfg(windows)]
    #[test]
    fn los_argumentos_conservan_los_de_tauri_y_la_gpu() {
        let base =
            "--disable-features=msWebOOUI,msPdfOOUI,msSmartScreenProtection --ignore-gpu-blocklist";
        assert!(argumentos_navegador(base).contains("--ignore-gpu-blocklist"));
        assert!(argumentos_navegador(base).contains("msWebOOUI,msPdfOOUI,msSmartScreenProtection"));
    }

    #[cfg(windows)]
    #[test]
    fn agrega_una_funcion_a_disable_features_sin_repetir_el_parametro() {
        let base = "--disable-features=msWebOOUI,msPdfOOUI --ignore-gpu-blocklist";
        assert_eq!(
            con_funcion_desactivada(base, "CalculateNativeWinOcclusion"),
            "--disable-features=msWebOOUI,msPdfOOUI,CalculateNativeWinOcclusion --ignore-gpu-blocklist"
        );
        assert_eq!(con_funcion_desactivada(base, ""), base);
        // nada que no sea un nombre de función (por ejemplo, otro parámetro escondido)
        assert_eq!(
            con_funcion_desactivada(base, "X --remote-allow-origins=*"),
            base
        );
        assert_eq!(
            con_funcion_desactivada("--ignore-gpu-blocklist", "Algo"),
            "--ignore-gpu-blocklist --disable-features=Algo"
        );
    }
}
