//! Protocolo propio `em3d`: entrega la página de la app siempre desde el mismo origen.
//!
//! En Windows, WebView2 ve `em3d://localhost/...` como `http://em3d.localhost/...` (con `useHttpsScheme: false`,
//! que NUNCA debe cambiar). Ese origen fijo es el que guarda el laboratorio, los ajustes y el progreso
//! (`localStorage`): si cambiara, se perdería todo lo guardado.
//! En macOS (WKWebView) y Linux (WebKitGTK) el origen es `em3d://localhost`, tal cual. Cada sistema guarda lo
//! suyo en su propio computador, así que los dos orígenes nunca se mezclan.
//!
//! Entrega la página elegida (`pagina.rs`): la que vino en el ejecutable o una versión más nueva descargada
//! (al abrir o con el botón "Usar la versión descargada"). Las dos salen por este mismo protocolo, así que el
//! origen no cambia al actualizarse.

use std::borrow::Cow;
use tauri::http::{header, HeaderValue, Request, Response, StatusCode};
use tauri::Manager;

use crate::pagina::{Servida, HTML_INCLUIDO};

/// Nombre del protocolo propio.
pub const ESQUEMA: &str = "em3d";
/// Nombre del host que ve WebView2 en Windows (`http://em3d.localhost`).
pub const HOST: &str = "em3d.localhost";
/// Origen de la página en Windows.
pub const ORIGEN_WINDOWS: &str = "http://em3d.localhost";
/// Origen de la página en macOS y Linux.
pub const ORIGEN_MAC_LINUX: &str = "em3d://localhost";

/// Política de seguridad de contenido (CSP) de la página.
/// La página es un solo HTML con scripts y estilos en línea, fuentes e imágenes `data:` y capturas `blob:`.
/// `ipc:` (macOS y Linux: `ipc://localhost`) y `http://ipc.localhost` (Windows) son el canal de Tauri hacia los
/// comandos propios. `'self'` es el origen de la página en cada sistema (ver arriba).
/// No permite `eval`, objetos, marcos ni formularios, ni conectarse a internet desde la página.
pub const CSP: &str = "default-src 'self'; script-src 'self' 'unsafe-inline'; style-src 'self' 'unsafe-inline'; \
img-src 'self' data: blob:; font-src 'self' data:; connect-src 'self' ipc: http://ipc.localhost; \
media-src 'self' data: blob:; worker-src 'self' blob:; object-src 'none'; base-uri 'none'; form-action 'none'; frame-src 'none'";

/// Atiende cada pedido de la página al protocolo `em3d`.
pub fn responder<R: tauri::Runtime>(
    contexto: tauri::UriSchemeContext<'_, R>,
    pedido: Request<Vec<u8>>,
) -> Response<Cow<'static, [u8]>> {
    let html = contexto
        .app_handle()
        .try_state::<Servida>()
        .map(|p| p.html())
        .unwrap_or(HTML_INCLUIDO);
    respuesta_para(pedido.uri().path(), html)
}

/// Solo existe la página (`/` o `/index.html`); cualquier otra ruta no existe (404).
fn respuesta_para(ruta: &str, html: &'static [u8]) -> Response<Cow<'static, [u8]>> {
    match ruta {
        "/" | "/index.html" => pagina(html),
        _ => vacia(StatusCode::NOT_FOUND),
    }
}

fn pagina(html: &'static [u8]) -> Response<Cow<'static, [u8]>> {
    let mut r = Response::new(Cow::Borrowed(html));
    let h = r.headers_mut();
    h.insert(
        header::CONTENT_TYPE,
        HeaderValue::from_static("text/html; charset=utf-8"),
    );
    h.insert(
        header::CONTENT_SECURITY_POLICY,
        HeaderValue::from_static(CSP),
    );
    h.insert(header::CACHE_CONTROL, HeaderValue::from_static("no-store"));
    h.insert(
        header::X_CONTENT_TYPE_OPTIONS,
        HeaderValue::from_static("nosniff"),
    );
    r
}

fn vacia(estado: StatusCode) -> Response<Cow<'static, [u8]>> {
    let mut r = Response::new(Cow::Borrowed(&[][..]));
    *r.status_mut() = estado;
    r
}

#[cfg(test)]
mod pruebas {
    use super::*;

    fn texto(r: &Response<Cow<'static, [u8]>>) -> String {
        String::from_utf8_lossy(r.body()).into_owned()
    }

    #[test]
    fn entrega_la_pagina_en_la_raiz_y_en_index() {
        for ruta in ["/", "/index.html"] {
            let r = respuesta_para(ruta, HTML_INCLUIDO);
            assert_eq!(r.status(), StatusCode::OK, "ruta {ruta}");
            assert_eq!(
                r.headers()
                    .get(header::CONTENT_TYPE)
                    .and_then(|v| v.to_str().ok()),
                Some("text/html; charset=utf-8")
            );
            assert_eq!(
                r.headers()
                    .get(header::CONTENT_SECURITY_POLICY)
                    .and_then(|v| v.to_str().ok()),
                Some(CSP)
            );
            assert_eq!(
                r.headers()
                    .get(header::CACHE_CONTROL)
                    .and_then(|v| v.to_str().ok()),
                Some("no-store")
            );
        }
    }

    #[test]
    fn cualquier_otra_ruta_no_existe() {
        for ruta in [
            "/manifest.webmanifest",
            "/sw.js",
            "/../secreto",
            "/index.html/x",
            "/iconos/icono-192.png",
        ] {
            let r = respuesta_para(ruta, HTML_INCLUIDO);
            assert_eq!(r.status(), StatusCode::NOT_FOUND, "ruta {ruta}");
            assert!(r.body().is_empty());
        }
    }

    #[test]
    fn la_pagina_incluida_es_la_de_escritorio() {
        let html = texto(&respuesta_para("/", HTML_INCLUIDO));
        assert!(
            html.len() > 500_000,
            "la página armada pesa más de 500 000 caracteres"
        );
        assert!(html.contains("<title>Espacio Molecular 3D</title>"));
        assert!(html.contains("<meta name=\"em3d-version\" content=\""));
        // la variante de escritorio NO trae el manifiesto de la web (así no aparece "Instalar como app")
        // (el JS sí menciona `link[rel="manifest"]` porque lo busca: se revisa la etiqueta misma)
        assert!(!html.contains("<link rel=\"manifest\""));
    }

    #[test]
    fn la_csp_permite_el_canal_de_tauri_en_los_tres_sistemas() {
        assert!(CSP.contains("connect-src 'self' ipc: http://ipc.localhost;"));
        assert!(ORIGEN_WINDOWS.ends_with(HOST));
        assert_eq!(ORIGEN_MAC_LINUX, format!("{ESQUEMA}://localhost"));
    }

    #[test]
    fn la_csp_no_permite_eval_ni_conexiones_externas() {
        assert!(!CSP.contains("unsafe-eval"));
        assert!(!CSP.contains("https:"));
        assert!(CSP.contains("object-src 'none'"));
        assert!(CSP.contains("font-src 'self' data:"));
        assert!(CSP.contains("img-src 'self' data: blob:"));
    }
}
