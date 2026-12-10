// Sin ventana de consola en el ejecutable de producción
#![cfg_attr(not(debug_assertions), windows_subsystem = "windows")]

fn main() {
    if let Err(e) = espacio_molecular_3d::run() {
        eprintln!("Espacio Molecular 3D no pudo abrirse: {e}");
        std::process::exit(1);
    }
}
