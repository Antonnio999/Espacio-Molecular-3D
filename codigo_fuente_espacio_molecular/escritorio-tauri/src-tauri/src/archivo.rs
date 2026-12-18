//! "Guardar como" con el diálogo de Windows (Plan B aprobado en la Fase 2).
//!
//! El diálogo que abre WebView2 para `showSaveFilePicker` se titula "Advertencia: este sitio puede ver las
//! modificaciones que realices", y Electron muestra "Guardar como". Por eso la app de escritorio guarda con el
//! diálogo normal de Windows desde Rust: la página manda los bytes del archivo tal cual y, en los encabezados del
//! pedido, el nombre sugerido, la descripción del tipo y la extensión (codificados como `encodeURIComponent`).
//! La persona elige dónde guardar; la app solo escribe en el archivo que ella eligió.
//!
//! En macOS (WKWebView) y Linux (WebKitGTK) la página no tiene `showSaveFilePicker`: ahí este mismo comando abre el
//! diálogo del sistema (el de macOS o el de GTK), con el mismo motor (`rfd`) que usa tauri-plugin-dialog.

use std::ffi::OsString;
use std::fs::{self, OpenOptions};
use std::io::{self, Write};
use std::path::{Path, PathBuf};
use std::sync::Mutex;

use crate::ErrorApp;

/// Carpeta donde se guardó la última vez (mientras la app está abierta). La primera vez el diálogo parte en
/// Documentos, como el de Electron; sin esto, Windows partiría en la carpeta desde donde se abrió la app (la de
/// instalación) y un archivo podría quedar escondido ahí.
#[derive(Default)]
pub struct UltimaCarpeta(Mutex<Option<PathBuf>>);

impl UltimaCarpeta {
    /// La carpeta para abrir el diálogo: la última usada si todavía existe; si no, `documentos`.
    pub fn inicial(&self, documentos: Option<PathBuf>) -> Option<PathBuf> {
        self.0
            .lock()
            .ok()
            .and_then(|u| u.clone())
            .filter(|c| c.is_dir())
            .or(documentos)
    }

    /// Recuerda la carpeta del archivo recién guardado.
    pub fn recordar(&self, archivo: &Path) {
        if let (Ok(mut u), Some(padre)) = (self.0.lock(), archivo.parent()) {
            *u = Some(padre.to_path_buf());
        }
    }
}

/// Encabezados del pedido (los pone `window.escritorio.guardarArchivo` en puente.js).
pub const ENCABEZADO_NOMBRE: &str = "em3d-nombre";
pub const ENCABEZADO_DESCRIPCION: &str = "em3d-descripcion";
pub const ENCABEZADO_EXTENSION: &str = "em3d-ext";

const NOMBRE_POR_DEFECTO: &str = "Espacio Molecular 3D";
const LARGO_MAXIMO_NOMBRE: usize = 150;
const LARGO_MAXIMO_DESCRIPCION: usize = 100;
const LARGO_MAXIMO_EXTENSION: usize = 10;

/// Lo que se le pasa al diálogo de Windows, ya revisado.
#[derive(Debug, PartialEq, Eq)]
pub struct Pedido {
    /// Nombre sugerido SIN la extensión (Windows la agrega sola, como en el diálogo de Chromium).
    pub nombre: String,
    /// Descripción del tipo de archivo (por ejemplo, "Imagen PNG").
    pub descripcion: String,
    /// Extensión sin punto (por ejemplo, "png").
    pub extension: String,
}

impl Pedido {
    /// Revisa los datos que manda la página. La extensión debe ser corta y solo de letras y números.
    pub fn nuevo(nombre: &str, descripcion: &str, extension: &str) -> Result<Self, ErrorApp> {
        let extension = extension
            .trim()
            .trim_start_matches('.')
            .to_ascii_lowercase();
        if extension.is_empty()
            || extension.len() > LARGO_MAXIMO_EXTENSION
            || !extension.chars().all(|c| c.is_ascii_alphanumeric())
        {
            return Err(ErrorApp::PedidoInvalido);
        }
        let mut nombre = nombre_valido(nombre);
        // si el nombre ya trae la extensión, se saca (Windows la agrega sola según el tipo elegido)
        let letras: Vec<char> = nombre.chars().collect();
        let sufijo: Vec<char> = format!(".{extension}").chars().collect();
        if let Some(corte) = letras.len().checked_sub(sufijo.len()) {
            let la_trae = letras.get(corte..).is_some_and(|fin| {
                fin.iter()
                    .zip(&sufijo)
                    .all(|(a, b)| a.to_ascii_lowercase() == *b)
            });
            if la_trae {
                nombre = letras.iter().take(corte).collect::<String>();
                nombre = nombre.trim_end_matches(['.', ' ']).to_owned();
            }
        }
        if nombre.is_empty() {
            nombre = NOMBRE_POR_DEFECTO.to_owned();
        }
        let descripcion: String = descripcion
            .chars()
            .filter(|c| !c.is_control())
            .take(LARGO_MAXIMO_DESCRIPCION)
            .collect::<String>()
            .trim()
            .to_owned();
        let descripcion = if descripcion.is_empty() {
            extension.to_uppercase()
        } else {
            descripcion
        };
        Ok(Self {
            nombre,
            descripcion,
            extension,
        })
    }
}

impl Pedido {
    /// Nombre que se sugiere en el diálogo. Windows agrega solo la extensión del tipo elegido (como Chromium);
    /// el diálogo de GTK (Linux) no lo hace, así que fuera de Windows se sugiere el nombre con su extensión.
    pub fn nombre_sugerido(&self) -> String {
        if cfg!(windows) {
            self.nombre.clone()
        } else {
            format!("{}.{}", self.nombre, self.extension)
        }
    }
}

/// Escribe el archivo de forma segura: primero en un archivo temporal en la misma carpeta y, cuando está completo y
/// guardado en el disco, lo pone en su lugar de una sola vez. Si algo falla (disco lleno, pendrive que se sacó), el
/// archivo que ya existía queda intacto y no queda un archivo a medias.
pub fn escribir_seguro(destino: &Path, datos: &[u8]) -> io::Result<()> {
    let nombre = destino.file_name().ok_or_else(|| {
        io::Error::new(io::ErrorKind::InvalidInput, "falta el nombre del archivo")
    })?;
    let carpeta = destino
        .parent()
        .filter(|c| !c.as_os_str().is_empty())
        .unwrap_or_else(|| Path::new("."));
    let mut temporal = OsString::from(".");
    temporal.push(nombre);
    temporal.push(format!(".{}.em3d-temporal", std::process::id()));
    let temporal = carpeta.join(temporal);
    let _ = fs::remove_file(&temporal); // uno que haya quedado de una vez anterior
    let resultado = escribir_y_mover(&temporal, destino, datos);
    if resultado.is_err() {
        let _ = fs::remove_file(&temporal);
    }
    resultado
}

fn escribir_y_mover(temporal: &Path, destino: &Path, datos: &[u8]) -> io::Result<()> {
    let mut f = OpenOptions::new()
        .write(true)
        .create_new(true)
        .open(temporal)?;
    f.write_all(datos)?;
    f.sync_all()?;
    drop(f);
    fs::rename(temporal, destino)
}

/// Nombre de archivo válido en Windows: sin `< > : " / \ | ? *` ni caracteres de control, sin espacios ni puntos
/// al final y de largo razonable. Las tildes se conservan (el diálogo de Windows las acepta).
fn nombre_valido(n: &str) -> String {
    let limpio: String = n
        .chars()
        .filter(|c| {
            !c.is_control() && !matches!(c, '<' | '>' | ':' | '"' | '/' | '\\' | '|' | '?' | '*')
        })
        .take(LARGO_MAXIMO_NOMBRE)
        .collect();
    limpio
        .split_whitespace()
        .collect::<Vec<_>>()
        .join(" ")
        .trim_end_matches(['.', ' '])
        .to_owned()
}

/// Deshace `encodeURIComponent` (los encabezados HTTP solo llevan letras sin tilde). Un `%` mal formado queda tal cual.
pub fn decodificar(s: &str) -> String {
    let mut bytes = Vec::with_capacity(s.len());
    let mut resto = s.bytes();
    while let Some(b) = resto.next() {
        if b != b'%' {
            bytes.push(b);
            continue;
        }
        let mut vista = resto.clone();
        match (
            vista.next().and_then(valor_hex),
            vista.next().and_then(valor_hex),
        ) {
            (Some(alto), Some(bajo)) => {
                bytes.push(alto * 16 + bajo);
                resto = vista;
            }
            _ => bytes.push(b),
        }
    }
    String::from_utf8_lossy(&bytes).into_owned()
}

fn valor_hex(b: u8) -> Option<u8> {
    char::from(b)
        .to_digit(16)
        .and_then(|d| u8::try_from(d).ok())
}

#[cfg(test)]
mod pruebas {
    use super::*;

    #[test]
    fn deshace_encode_uri_component() {
        assert_eq!(
            decodificar("Construcci%C3%B3n%202026-12-10%2000.34.em3d.json"),
            "Construcción 2026-12-10 00.34.em3d.json"
        );
        assert_eq!(decodificar("Imagen%20PNG"), "Imagen PNG");
        assert_eq!(decodificar("100%"), "100%");
        assert_eq!(decodificar("%zz%4"), "%zz%4");
        assert_eq!(decodificar(""), "");
    }

    #[test]
    fn el_nombre_queda_sin_extension_como_en_chromium() {
        let p = Pedido::nuevo(
            "Construcción 2026-12-10 00.34.em3d.json",
            "Construcción de Espacio Molecular 3D",
            ".json",
        );
        assert_eq!(
            p.ok(),
            Some(Pedido {
                nombre: "Construcción 2026-12-10 00.34.em3d".into(),
                descripcion: "Construcción de Espacio Molecular 3D".into(),
                extension: "json".into(),
            })
        );
        let png = Pedido::nuevo(
            "Laboratorio libre 2026-12-10 00.34.PNG",
            "Imagen PNG",
            ".png",
        );
        assert_eq!(
            png.ok().map(|p| p.nombre),
            Some("Laboratorio libre 2026-12-10 00.34".into())
        );
    }

    #[test]
    fn la_extension_vale_con_punto_o_sin_punto() {
        // la página manda ".png", ".csv" y ".json" (src/almacen.js → guardarComo): el punto inicial se quita aquí
        for ext in [".json", "json", ".JSON", ".csv", ".png", " .png "] {
            let p = Pedido::nuevo("Preset de clase 2026-12-18 10.00", "Preset de clase", ext);
            assert!(p.is_ok(), "{ext:?} debería aceptarse");
        }
        let con_punto = Pedido::nuevo("Preset", "Preset de clase", ".json").map(|p| p.extension);
        let sin_punto = Pedido::nuevo("Preset", "Preset de clase", "json").map(|p| p.extension);
        assert_eq!(con_punto.ok(), Some("json".to_owned()));
        assert_eq!(sin_punto.ok(), Some("json".to_owned()));
    }

    #[test]
    fn limpia_nombres_peligrosos_o_vacios() {
        let p = Pedido::nuevo("..\\..\\Windows\\a<b>:c|d?*.png", "", "png");
        assert_eq!(
            p.ok().map(|p| (p.nombre, p.descripcion)),
            Some(("....Windowsabcd".into(), "PNG".into()))
        );
        let vacio = Pedido::nuevo("  ?*  ", "x", "png");
        assert_eq!(
            vacio.ok().map(|p| p.nombre),
            Some(NOMBRE_POR_DEFECTO.into())
        );
        let largo = Pedido::nuevo(&"a".repeat(500), "x", "png");
        assert_eq!(
            largo.ok().map(|p| p.nombre.chars().count()),
            Some(LARGO_MAXIMO_NOMBRE)
        );
    }

    #[test]
    fn el_dialogo_parte_en_documentos_y_despues_en_la_ultima_carpeta() {
        let documentos = Some(PathBuf::from("C:\\Documentos"));
        let u = UltimaCarpeta::default();
        assert_eq!(u.inicial(documentos.clone()), documentos);
        // una carpeta que existe (la de este proyecto)
        let aqui = PathBuf::from(env!("CARGO_MANIFEST_DIR"));
        u.recordar(&aqui.join("archivo.png"));
        assert_eq!(u.inicial(documentos.clone()), Some(aqui.clone()));
        // si la carpeta ya no existe (un pendrive que se sacó), vuelve a Documentos
        u.recordar(&aqui.join("no-existe").join("archivo.png"));
        assert_eq!(u.inicial(documentos.clone()), documentos);
    }

    #[test]
    fn el_nombre_sugerido_lleva_la_extension_fuera_de_windows() {
        let p = Pedido::nuevo("Construcción.em3d.json", "x", "json");
        let sugerido = p.ok().map(|p| p.nombre_sugerido());
        if cfg!(windows) {
            assert_eq!(sugerido.as_deref(), Some("Construcción.em3d"));
        } else {
            assert_eq!(sugerido.as_deref(), Some("Construcción.em3d.json"));
        }
    }

    /// Carpeta de prueba dentro de `target` (nunca fuera del proyecto).
    fn carpeta_de_prueba(nombre: &str) -> PathBuf {
        let c = PathBuf::from(env!("CARGO_MANIFEST_DIR"))
            .join("target")
            .join("pruebas-archivo")
            .join(nombre);
        let _ = fs::remove_dir_all(&c);
        if let Err(e) = fs::create_dir_all(&c) {
            unreachable!("no se pudo crear {}: {e}", c.display());
        }
        c
    }

    #[test]
    fn escribe_y_reemplaza_sin_dejar_temporales() {
        let c = carpeta_de_prueba("escribe");
        let destino = c.join("Construcción 1.em3d.json");
        assert!(escribir_seguro(&destino, b"primera").is_ok());
        assert_eq!(fs::read(&destino).ok().as_deref(), Some(&b"primera"[..]));
        assert!(escribir_seguro(&destino, b"segunda, mas larga").is_ok());
        assert_eq!(
            fs::read(&destino).ok().as_deref(),
            Some(&b"segunda, mas larga"[..])
        );
        let archivos = fs::read_dir(&c).map(|d| d.count()).unwrap_or(0);
        assert_eq!(archivos, 1, "solo debe quedar el archivo guardado");
        let _ = fs::remove_dir_all(&c);
    }

    #[test]
    fn si_falla_no_deja_nada_a_medias() {
        let c = carpeta_de_prueba("falla");
        // la "carpeta" de destino es un archivo: no se puede escribir dentro
        let falso = c.join("no-es-carpeta");
        assert!(fs::write(&falso, b"x").is_ok());
        assert!(escribir_seguro(&falso.join("a.png"), b"datos").is_err());
        assert_eq!(fs::read(&falso).ok().as_deref(), Some(&b"x"[..]));
        let archivos = fs::read_dir(&c).map(|d| d.count()).unwrap_or(0);
        assert_eq!(archivos, 1);
        let _ = fs::remove_dir_all(&c);
    }

    #[test]
    fn rechaza_extensiones_raras() {
        for ext in ["", ".", "exe;bat", "png/../x", "abcdefghijk", "ñ"] {
            assert!(
                Pedido::nuevo("x", "x", ext).is_err(),
                "{ext:?} debería rechazarse"
            );
        }
    }
}
