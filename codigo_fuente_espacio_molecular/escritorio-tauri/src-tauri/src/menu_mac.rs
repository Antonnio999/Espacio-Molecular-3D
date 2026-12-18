//! Menú de la app en macOS (solo se compila en macOS).
//!
//! En macOS los atajos de edición (⌘C, ⌘V, ⌘A, ⌘X, ⌘Z) funcionan solo si están en el menú de la app; sin él, no se
//! podría copiar ni pegar en los buscadores. Tauri trae un menú por defecto en inglés cuyo "Quit" cierra la app
//! de inmediato, sin dejar que la página guarde lo construido; este menú, en español, lo reemplaza:
//!   · Espacio Molecular 3D: Ocultar (⌘H), Ocultar otras (⌥⌘H), Mostrar todo y Salir (⌘Q)
//!   · Edición: Deshacer, Rehacer, Cortar, Copiar, Pegar y Seleccionar todo (en un campo de texto, ⌘Z lo atiende macOS; fuera de
//!     los campos la página lo toma y llama a `preventDefault`, así que el menú no deshace una segunda vez)
//!   · Ver: Pantalla completa (⌃⌘F, el atajo estándar de macOS; F11 allí muestra el escritorio)
//!   · Ventana: Minimizar (⌘M)
//! "Salir" cierra la ventana igual que su botón rojo: la página guarda y después la app se cierra
//! (ver `ventana::al_evento`).

use tauri::menu::{Menu, MenuEvent, MenuItem, PredefinedMenuItem, Submenu};
use tauri::{AppHandle, Manager, Runtime};

use crate::ventana;

/// Identificador del elemento "Salir".
const SALIR: &str = "salir";

/// Arma el menú (lo llama Tauri al crear la app).
pub fn crear<R: Runtime>(app: &AppHandle<R>) -> tauri::Result<Menu<R>> {
    let nombre = app.package_info().name.clone();
    let ocultar = format!("Ocultar {nombre}");
    let salir = format!("Salir de {nombre}");
    let aplicacion = Submenu::with_items(
        app,
        &nombre,
        true,
        &[
            &PredefinedMenuItem::hide(app, Some(ocultar.as_str()))?,
            &PredefinedMenuItem::hide_others(app, Some("Ocultar otras"))?,
            &PredefinedMenuItem::show_all(app, Some("Mostrar todo"))?,
            &PredefinedMenuItem::separator(app)?,
            &MenuItem::with_id(app, SALIR, salir, true, Some("CmdOrCtrl+Q"))?,
        ],
    )?;
    let edicion = Submenu::with_items(
        app,
        "Edición",
        true,
        &[
            &PredefinedMenuItem::undo(app, Some("Deshacer"))?,
            &PredefinedMenuItem::redo(app, Some("Rehacer"))?,
            &PredefinedMenuItem::separator(app)?,
            &PredefinedMenuItem::cut(app, Some("Cortar"))?,
            &PredefinedMenuItem::copy(app, Some("Copiar"))?,
            &PredefinedMenuItem::paste(app, Some("Pegar"))?,
            &PredefinedMenuItem::select_all(app, Some("Seleccionar todo"))?,
        ],
    )?;
    // El atajo de pantalla completa (⌃⌘F) lo pone macOS al elemento predefinido. No se declara aquí ningún otro acelerador:
    // ⌥R, ⌥T, ⌥I, ⌥←, ⌥→ y ⌘S los maneja la página (src/main.js) y un acelerador del menú se los quitaría.
    let ver = Submenu::with_items(
        app,
        "Ver",
        true,
        &[&PredefinedMenuItem::fullscreen(
            app,
            Some("Pantalla completa"),
        )?],
    )?;
    let ventana_menu = Submenu::with_items(
        app,
        "Ventana",
        true,
        &[&PredefinedMenuItem::minimize(app, Some("Minimizar"))?],
    )?;
    Menu::with_items(app, &[&aplicacion, &edicion, &ver, &ventana_menu])
}

/// Al elegir un elemento propio del menú (los predefinidos los atiende macOS).
pub fn al_elegir<R: Runtime>(app: &AppHandle<R>, evento: MenuEvent) {
    if evento.id() == SALIR {
        match app.get_webview_window(ventana::ETIQUETA) {
            // como el botón rojo: avisa a la ventana que se quiere cerrar (CloseRequested) y la página guarda
            Some(w) => {
                if w.close().is_err() {
                    app.exit(0);
                }
            }
            None => app.exit(0),
        }
    }
}
