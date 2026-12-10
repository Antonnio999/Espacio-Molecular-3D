//! Los únicos comandos que la página puede llamar: los mismos tres canales que tenía Electron, más
//! "Guardar como" con el diálogo del sistema (Plan B de la Fase 2, ver archivo.rs; en macOS y Linux también).
//! Son `async` para no tocar la ventana desde un comando síncrono (en Windows eso puede trabar la app).

use crate::archivo::{self, Pedido, UltimaCarpeta};
use crate::{ventana, ErrorApp};
use tauri::ipc::{InvokeBody, Request};
use tauri::{AppHandle, Manager, WebviewWindow};

/// Muestra el diálogo "Guardar como" del sistema (encima de la ventana de la app) y escribe, de forma segura, el
/// archivo que la persona eligió. Devuelve "dialogo" si se guardó o "cancelado" si cerró el diálogo sin guardar.
#[tauri::command]
pub async fn guardar_archivo(
    window: WebviewWindow,
    request: Request<'_>,
) -> Result<&'static str, ErrorApp> {
    let InvokeBody::Raw(datos) = request.body() else {
        return Err(ErrorApp::PedidoInvalido);
    };
    let encabezado = |clave: &str| {
        request
            .headers()
            .get(clave)
            .and_then(|v| v.to_str().ok())
            .map(archivo::decodificar)
            .unwrap_or_default()
    };
    let pedido = Pedido::nuevo(
        &encabezado(archivo::ENCABEZADO_NOMBRE),
        &encabezado(archivo::ENCABEZADO_DESCRIPCION),
        &encabezado(archivo::ENCABEZADO_EXTENSION),
    )?;
    let ultima = window.try_state::<UltimaCarpeta>();
    let inicio = ultima
        .as_ref()
        .and_then(|u| u.inicial(window.path().document_dir().ok()));
    let mut dialogo = rfd::AsyncFileDialog::new()
        .set_parent(&window)
        .set_file_name(pedido.nombre_sugerido())
        .add_filter(pedido.descripcion, &[pedido.extension.as_str()]);
    if let Some(carpeta) = inicio {
        dialogo = dialogo.set_directory(carpeta);
    }
    let Some(destino) = dialogo.save_file().await else {
        return Ok("cancelado");
    };
    archivo::escribir_seguro(destino.path(), datos)?;
    if let Some(u) = ultima {
        u.recordar(destino.path());
    }
    Ok("dialogo")
}

/// Alterna la pantalla completa de la VENTANA y devuelve el estado nuevo (Electron: 'em3d:pantalla-completa').
#[tauri::command]
pub async fn pantalla_completa(window: WebviewWindow) -> Result<bool, ErrorApp> {
    let nuevo = !window.is_fullscreen()?;
    window.set_fullscreen(nuevo)?;
    ventana::avisar_pantalla(&window, nuevo);
    Ok(nuevo)
}

/// Dice si la ventana está en pantalla completa (Electron: 'em3d:estado').
#[tauri::command]
pub async fn estado(window: WebviewWindow) -> Result<bool, ErrorApp> {
    Ok(window.is_fullscreen()?)
}

/// Cierra la app (Electron: 'em3d:cerrar' → app.quit()).
#[tauri::command]
pub async fn cerrar(app: AppHandle) {
    app.exit(0);
}
