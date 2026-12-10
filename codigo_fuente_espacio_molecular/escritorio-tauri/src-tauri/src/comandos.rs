//! Los únicos comandos que la página puede llamar: los mismos tres canales que tenía Electron, más
//! "Guardar como" con el diálogo del sistema (Plan B de la Fase 2, ver archivo.rs; en macOS y Linux también) y
//! "Usar la versión descargada" (botón de la pantalla de inicio).
//! Son `async` para no tocar la ventana desde un comando síncrono (en Windows eso puede trabar la app).

use crate::actualizacion::EstadoNovedad;
use crate::archivo::{self, Pedido, UltimaCarpeta};
use crate::pagina::{self, Servida};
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

/// Empieza a usar la página más nueva que ya se descargó (`actualizacion.rs`), sin cerrar la app: desde ahora el
/// protocolo `em3d` entrega esa y la página se recarga sola (mismo origen: lo guardado no cambia).
/// No recibe nada de la página: solo vuelve a leer y revisar el archivo descargado en la carpeta de la app.
/// Devuelve `false` si no hay una página descargada más nueva que la que se está usando.
#[tauri::command]
pub async fn aplicar_actualizacion(app: AppHandle) -> Result<bool, ErrorApp> {
    let Some(servida) = app.try_state::<Servida>() else {
        return Ok(false);
    };
    let carpeta = ventana::carpeta_datos(&app)?.join(pagina::CARPETA_NUEVA);
    let Some(nueva) = pagina::leer_descargada(&carpeta)
        .and_then(|html| pagina::mas_nueva_que(html, &servida.version()))
    else {
        return Ok(false);
    };
    let cambio = servida.usar(nueva);
    if cambio {
        if let Some(n) = app.try_state::<EstadoNovedad>() {
            n.marcar_aplicada();
        }
    }
    Ok(cambio)
}

/// Cierra la app (Electron: 'em3d:cerrar' → app.quit()).
#[tauri::command]
pub async fn cerrar(app: AppHandle) {
    app.exit(0);
}
