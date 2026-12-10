fn main() {
    // Solo estos cinco comandos existen para la página; capabilities/principal.json los permite uno por uno.
    let atributos =
        tauri_build::Attributes::new().app_manifest(tauri_build::AppManifest::new().commands(&[
            "pantalla_completa",
            "estado",
            "cerrar",
            "guardar_archivo",
            "aplicar_actualizacion",
        ]));
    if let Err(e) = tauri_build::try_build(atributos) {
        eprintln!("tauri-build falló: {e:#}");
        std::process::exit(1);
    }
}
