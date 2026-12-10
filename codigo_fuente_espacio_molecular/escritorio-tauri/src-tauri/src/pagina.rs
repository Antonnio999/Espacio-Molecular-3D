//! Qué página muestra la app: la que vino dentro del ejecutable o una más nueva descargada después
//! (igual que `archivoAUsar()` de Electron). Las dos se entregan por el mismo protocolo `em3d`,
//! así que el origen (y con él lo guardado en `localStorage`) nunca cambia al actualizarse.
//! La descargada se puede empezar a usar sin cerrar la app (botón "Usar la versión descargada" de la pantalla de
//! inicio): `Servida` cambia la página que se entrega y la página se recarga.

use std::path::Path;
use std::sync::RwLock;

/// La página armada por `tools/build.mjs` (variante de escritorio). La copia `tools/armar.mjs`.
pub static HTML_INCLUIDO: &[u8] = include_bytes!("../../app/index.html");

/// Carpeta (dentro de la carpeta de datos de la app) donde queda la versión descargada.
pub const CARPETA_NUEVA: &str = "version-nueva";
/// Nombre del archivo descargado.
pub const ARCHIVO: &str = "index.html";
/// Una página válida tiene más de 500 000 caracteres (igual que en Electron).
pub const LARGO_MINIMO: usize = 500_000;
/// Título que debe tener una página válida.
pub const TITULO: &str = "<title>Espacio Molecular 3D</title>";

/// La página elegida al abrir la app.
pub struct Pagina {
    /// El HTML que entrega el protocolo `em3d`.
    pub html: &'static [u8],
    /// Su versión (`<meta name="em3d-version" content="AAAA-MM-DD HH:MM:SS">`).
    pub version: String,
}

/// Versión escrita en `<meta name="em3d-version" content="…">` (misma regla que `versionDe()` de Electron).
pub fn version_de(html: &[u8]) -> Option<&str> {
    const INICIO: &[u8] = b"<meta name=\"em3d-version\" content=\"";
    let desde = buscar(html, INICIO)?.checked_add(INICIO.len())?;
    let resto = html.get(desde..)?;
    let fin = resto.iter().position(|&b| b == b'"')?;
    // Electron exige `">` justo después del valor
    if resto.get(fin.checked_add(1)?) != Some(&b'>') || fin == 0 {
        return None;
    }
    std::str::from_utf8(resto.get(..fin)?).ok()
}

/// Largo como lo cuenta JavaScript (`texto.length`, en unidades UTF-16), para usar el mismo límite que Electron.
pub fn largo_js(html: &[u8]) -> usize {
    String::from_utf8_lossy(html).encode_utf16().count()
}

/// Lee la versión descargada, si existe.
pub fn leer_descargada(carpeta: &Path) -> Option<Vec<u8>> {
    std::fs::read(carpeta.join(ARCHIVO)).ok()
}

/// Usa la descargada solo si es más nueva que la incluida y pesa más de 500 000 caracteres.
pub fn elegir(descargada: Option<Vec<u8>>) -> Pagina {
    let incluida = version_de(HTML_INCLUIDO).unwrap_or_default().to_owned();
    descargada
        .and_then(|html| mas_nueva_que(html, &incluida))
        .unwrap_or(Pagina {
            html: HTML_INCLUIDO,
            version: incluida,
        })
}

/// La página descargada, solo si es más nueva que `version` y pesa más de 500 000 caracteres.
pub fn mas_nueva_que(html: Vec<u8>, version: &str) -> Option<Pagina> {
    let nueva = version_de(&html)?.to_owned();
    if nueva.as_str() <= version || largo_js(&html) <= LARGO_MINIMO {
        return None;
    }
    // vive mientras la app esté abierta: se entrega sin copiarla en cada pedido
    let html: &'static [u8] = Box::leak(html.into_boxed_slice());
    Some(Pagina {
        html,
        version: nueva,
    })
}

/// La página que entrega el protocolo `em3d` en este momento.
pub struct Servida(RwLock<Pagina>);

impl Servida {
    /// Empieza con la página elegida al abrir.
    pub fn nueva(p: Pagina) -> Self {
        Self(RwLock::new(p))
    }

    /// El HTML que se entrega ahora.
    pub fn html(&self) -> &'static [u8] {
        self.0.read().map(|p| p.html).unwrap_or(HTML_INCLUIDO)
    }

    /// Su versión (`AAAA-MM-DD HH:MM:SS`).
    pub fn version(&self) -> String {
        self.0.read().map(|p| p.version.clone()).unwrap_or_default()
    }

    /// Cambia a `otra` solo si es más nueva que la que se entrega (se revisa de nuevo con el candado tomado).
    /// Devuelve `true` si cambió.
    pub fn usar(&self, otra: Pagina) -> bool {
        let Ok(mut actual) = self.0.write() else {
            return false;
        };
        if otra.version.as_str() <= actual.version.as_str() {
            return false;
        }
        *actual = otra;
        true
    }
}

fn buscar(texto: &[u8], aguja: &[u8]) -> Option<usize> {
    if aguja.is_empty() {
        return None;
    }
    texto.windows(aguja.len()).position(|w| w == aguja)
}

#[cfg(test)]
mod pruebas {
    use super::*;

    fn pagina_con(version: &str, relleno: usize) -> Vec<u8> {
        let mut s = format!(
            "<!DOCTYPE html><html><head><meta name=\"em3d-version\" content=\"{version}\">{TITULO}</head><body>"
        );
        s.push_str(&"x".repeat(relleno));
        s.push_str("</body></html>");
        s.into_bytes()
    }

    #[test]
    fn lee_la_version_del_meta() {
        assert_eq!(
            version_de(&pagina_con("2026-12-10 02:35:31", 0)),
            Some("2026-12-10 02:35:31")
        );
        assert_eq!(
            version_de(b"<meta name=\"em3d-version\" content=\"\">"),
            None
        );
        assert_eq!(
            version_de(b"<meta name=\"em3d-version\" content=\"2026\" >"),
            None
        );
        assert_eq!(version_de(b"sin meta"), None);
        assert!(version_de(HTML_INCLUIDO).is_some());
    }

    #[test]
    fn usa_la_descargada_solo_si_es_mas_nueva_y_completa() {
        let incluida = version_de(HTML_INCLUIDO).unwrap_or_default().to_owned();
        // más nueva y completa: se usa
        let p = elegir(Some(pagina_con("2999-01-01 00:00:00", LARGO_MINIMO)));
        assert_eq!(p.version, "2999-01-01 00:00:00");
        assert_ne!(p.html, HTML_INCLUIDO);
        // más nueva pero incompleta: no
        let p = elegir(Some(pagina_con("2999-01-01 00:00:00", 10)));
        assert_eq!(p.version, incluida);
        // más vieja: no
        let p = elegir(Some(pagina_con("2000-01-01 00:00:00", LARGO_MINIMO)));
        assert_eq!(p.html, HTML_INCLUIDO);
        // sin versión: no
        let p = elegir(Some(vec![b'x'; LARGO_MINIMO + 10]));
        assert_eq!(p.html, HTML_INCLUIDO);
        // no hay descargada
        assert_eq!(elegir(None).version, incluida);
    }

    #[test]
    fn cambia_a_la_descargada_solo_si_es_mas_nueva() {
        let s = Servida::nueva(elegir(None));
        let incluida = s.version();
        assert_eq!(s.html(), HTML_INCLUIDO);
        // incompleta o más vieja: no se usa
        assert!(mas_nueva_que(pagina_con("2999-01-01 00:00:00", 10), &incluida).is_none());
        assert!(mas_nueva_que(
            pagina_con("2000-01-01 00:00:00", LARGO_MINIMO + 1),
            &incluida
        )
        .is_none());
        assert!(mas_nueva_que(vec![b'x'; LARGO_MINIMO + 10], &incluida).is_none());
        // más nueva y completa: se entrega desde ahora
        let Some(p) = mas_nueva_que(
            pagina_con("2999-01-01 00:00:00", LARGO_MINIMO + 1),
            &incluida,
        ) else {
            unreachable!("debería servir");
        };
        assert!(s.usar(p));
        assert_eq!(s.version(), "2999-01-01 00:00:00");
        assert_ne!(s.html(), HTML_INCLUIDO);
        // la misma versión otra vez (o una más vieja): no cambia
        let Some(p) = mas_nueva_que(
            pagina_con("2999-01-01 00:00:00", LARGO_MINIMO + 1),
            &incluida,
        ) else {
            unreachable!("debería servir");
        };
        assert!(!s.usar(p));
        assert!(!s.usar(elegir(None)));
        assert_eq!(s.version(), "2999-01-01 00:00:00");
    }

    #[test]
    fn cuenta_el_largo_como_javascript() {
        assert_eq!(largo_js("año".as_bytes()), 3);
        assert_eq!(largo_js("🧪".as_bytes()), 2);
    }
}
