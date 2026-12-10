//! Errores de la app con tipos explícitos (sin `unwrap`, `expect` ni `panic!`).

/// Error de la app. Se puede enviar a la página como texto cuando falla un comando.
#[derive(Debug, thiserror::Error)]
pub enum ErrorApp {
    /// Error que informa Tauri (ventana, webview, rutas del sistema, etc.).
    #[error("error de Tauri: {0}")]
    Tauri(#[from] tauri::Error),
    /// Falta la ventana principal en tauri.conf.json.
    #[error("falta la configuración de la ventana principal en tauri.conf.json")]
    SinConfiguracionDeVentana,
    /// Sin conexión o respuesta inválida al buscar una versión nueva (no se muestra: la app sigue igual).
    #[error("no se pudo buscar la versión nueva: {0}")]
    Red(#[from] reqwest::Error),
    /// No se pudo leer o escribir un archivo.
    #[error("no se pudo usar el archivo: {0}")]
    Archivo(#[from] std::io::Error),
    /// La página pidió guardar un archivo con datos que no corresponden (sin contenido o con una extensión rara).
    #[error("el pedido para guardar el archivo no es válido")]
    PedidoInvalido,
}

impl serde::Serialize for ErrorApp {
    fn serialize<S: serde::Serializer>(&self, s: S) -> Result<S::Ok, S::Error> {
        s.serialize_str(&self.to_string())
    }
}
