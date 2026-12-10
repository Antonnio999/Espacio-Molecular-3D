//! Espacio Molecular 3D · aplicación de escritorio para Windows, macOS y Linux (Tauri v2).
//! © 2026 Sebastián Ramírez · Todos los derechos reservados.
//!
//! Usa el motor web del sistema (WebView2 en Windows, WKWebView en macOS, WebKitGTK en Linux) en lugar de traer
//! uno propio como Electron. La página es la misma de la web y del archivo suelto: un solo frontend para todo.

mod actualizacion;
mod archivo;
mod comandos;
mod error;
#[cfg(target_os = "macos")]
mod menu_mac;
mod pagina;
mod protocolo;
mod ventana;

pub use error::ErrorApp;

use tauri::Manager;

/// Arranca la app. Devuelve un error en vez de caerse.
pub fn run() -> Result<(), ErrorApp> {
    #[cfg(target_os = "linux")]
    ventana::preparar_webkitgtk();

    let constructor = tauri::Builder::default()
        // va primero: si la app ya estaba abierta, solo se trae al frente esa ventana
        .plugin(tauri_plugin_single_instance::init(
            |app, _args, _carpeta| ventana::traer_al_frente(app),
        ))
        // solo desde Rust (enlaces a internet → navegador del sistema). Sin su script en la página: los enlaces
        // los decide ventana.rs, igual que 'will-navigate' y setWindowOpenHandler en Electron.
        .plugin(
            tauri_plugin_opener::Builder::new()
                .open_js_links_on_click(false)
                .build(),
        )
        .register_uri_scheme_protocol(protocolo::ESQUEMA, protocolo::responder);
    // macOS: menú propio en español (Copiar, Pegar, Seleccionar todo… y Salir con ⌘Q, que guarda antes de cerrar)
    #[cfg(target_os = "macos")]
    let constructor = constructor
        .menu(menu_mac::crear)
        .on_menu_event(menu_mac::al_elegir);
    constructor
        .invoke_handler(tauri::generate_handler![
            comandos::pantalla_completa,
            comandos::estado,
            comandos::cerrar,
            comandos::guardar_archivo,
            comandos::aplicar_actualizacion
        ])
        .setup(|app| {
            let datos = ventana::carpeta_datos(app.handle())?;
            let carpeta_nueva = datos.join(pagina::CARPETA_NUEVA);
            // la versión más nueva que haya en el computador: la del instalador o una descargada después
            let elegida = pagina::elegir(pagina::leer_descargada(&carpeta_nueva));
            let version = elegida.version.clone();
            // versión de este ejecutable (tauri.conf.json): la que muestra la pantalla de inicio
            let version_app = app.package_info().version.to_string();
            app.manage(pagina::Servida::nueva(elegida));
            app.manage(archivo::UltimaCarpeta::default());
            app.manage(actualizacion::EstadoNovedad::default());
            ventana::crear(app.handle(), &datos, &version_app)?;
            actualizacion::iniciar(app.handle().clone(), carpeta_nueva, version, version_app);
            Ok(())
        })
        .on_window_event(ventana::al_evento)
        .run(tauri::generate_context!())?;
    Ok(())
}
