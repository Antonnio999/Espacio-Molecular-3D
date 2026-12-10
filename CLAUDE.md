# Espacio Molecular 3D: carpeta maestra oficial

Simulador de química en 3D para Ciencias Naturales de 8.° básico, de Sebastián Ramírez (Pedagogía en Ciencias Naturales,
Universidad de O'Higgins). Un solo frontend (`src/`) que se publica como web (GitHub Pages), archivo suelto `.html` y
app de escritorio Tauri v2 + Rust para Windows, macOS y Linux (desde la 1.1.0).

## Dónde se trabaja
- **Esta es la ÚNICA carpeta oficial de trabajo:** `C:\Users\Sebastian\Proyectos\Espacio-Molecular-3D`
  (clon de https://github.com/antonnio999/Espacio-Molecular-3D, rama `main`, fuera de OneDrive).
- La carpeta antigua `C:\Users\Sebastian\quimicatauri\Espacio Molecular 3D` quedó como historial de la migración
  (sus capturas y mediciones de las Fases 1–4 y el Bloque 1 están en su `escritorio-tauri\verificacion\`). No se trabaja ahí.
- Todo desarrollo nuevo va en `codigo_fuente_espacio_molecular\src\` (lo visible, para todos los destinos) y
  `codigo_fuente_espacio_molecular\escritorio-tauri\` (la app de escritorio). Se prueba primero en Windows, en este PC.
- **Nunca borrar, mover ni renombrar `codigo_fuente_espacio_molecular\escritorio\`** (app Electron 1.0.x). Queda como
  respaldo histórico. `tools/build.mjs` regenera `escritorio\app\` (generado, fuera de git): eso sí está permitido.
- **OneDrive:** el instalador Electron `Instalar Espacio Molecular 3D 1.0.0.exe` y todo lo que ya esté en la carpeta de
  distribución de OneDrive se quedan exactamente donde están y con el mismo nombre (hay un código QR que apunta ahí).
  En OneDrive solo se AGREGAN archivos nuevos, siempre preguntándole antes a Sebastián.
- La etiqueta `respaldo-electron-1.0.2` guarda el repositorio tal como estaba antes de la 1.1.0. No moverla ni borrarla.
- Subir a GitHub (commit, push, etiquetas) solo cuando Sebastián lo pida. Nunca `--force` en `main` ni en etiquetas publicadas.

## Cómo responder
- Siempre en español de Chile, con explicaciones simples: Sebastián no es programador profesional.
- Decir qué tiene que hacer él cuando haga falta (instalar, aprobar, probar).
- Al terminar un cambio: mostrar la verificación (pruebas, capturas, números) antes de publicar.

## Estructura
```
Espacio-Molecular-3D\                       raíz del repositorio = sitio de GitHub Pages (rama main, carpeta raíz)
  index.html, sw.js, version.json,          GENERADOS: copia de codigo_fuente_espacio_molecular\dist\web\ (no editar a mano)
  manifest.webmanifest, iconos\, .nojekyll
  README.md                                 portada del repositorio: tabla de descargas por sistema y versión
  CLAUDE.md, .gitignore, .gitattributes     (.gitattributes: "* -text", sin conversión de fin de línea en ningún sistema)
  .github\workflows\compilar-escritorio.yml compila Windows + macOS + Linux en GitHub Actions (a mano o con etiqueta v*)
  .github\notas-release.md                  texto del Release ({VERSION} se reemplaza solo); actualizar "Novedades" en cada versión
  codigo_fuente_espacio_molecular\
    src\, fuentes\, web\                    frontend único: web, archivo suelto, Electron y Tauri
    tools\build.mjs                         arma dist\ (web + archivo suelto) y escritorio\app\index.html
    tools\pruebas\                          pruebas sin navegador: colores-tabla.mjs (paleta de la Tabla), relajar.mjs (física)
    escritorio\                             Electron 1.0.x (respaldo histórico: NO TOCAR)
    exe\                                    lanzador portátil antiguo en C (fuera del alcance, no tocar)
    LEEME.txt                               guía para docentes (qué archivo descargar, teclas, modos)
    escritorio-tauri\
      package.json                          @tauri-apps/cli (versión exacta) y la versión de la app
      tools\armar.mjs                       build.mjs → app\index.html → tauri build → salida\Instalar Espacio Molecular 3D <versión>.exe
      tools\datos-exe.mjs                   datos del autor en el .exe de Windows (beforeBundleCommand)
      tools\servidor-local.mjs              imita GitHub Pages en 127.0.0.1 para probar la actualización
      tools\medir.mjs, probar-escritorio.mjs, recorrer.mjs, capturar-tabla.mjs, ...   pruebas y mediciones (escriben en verificacion\, fuera de git)
      app\, salida\, verificacion\          generados (fuera de git)
      src-tauri\
        Cargo.toml, tauri.conf.json (+ tauri.windows/macos/linux.conf.json), capabilities\, icons\, windows\ (instalador NSIS)
        src\main.rs, lib.rs, puente.js, protocolo.rs, ventana.rs, comandos.rs, error.rs, actualizacion.rs, pagina.rs,
            archivo.rs, menu_mac.rs (solo macOS)
```

## Comandos (PowerShell)
Desde `codigo_fuente_espacio_molecular`:
- Dependencias del frontend: `npm ci`
- Armar web + archivo suelto + escritorio: `node tools/build.mjs`
  (salidas: `dist\Espacio_Molecular_3D.html`, `dist\web\`, `escritorio\app\index.html`; la versión es la fecha y hora UTC)
- Prueba de la paleta de la Tabla periódica, 1 s: `node --no-warnings tools/pruebas/colores-tabla.mjs`
- Pruebas de la relajación (`src\mundo.js`), ~3 min: `node --no-warnings tools/pruebas/relajar.mjs`

Desde `codigo_fuente_espacio_molecular\escritorio-tauri`:
- Dependencias de Tauri: `npm ci`
- Copiar el HTML armado: `node tools/armar.mjs --solo-html` (siempre antes de compilar: el .exe lleva `app\index.html` dentro)
- Ejecutable para probar: `npx tauri build --no-bundle` → `src-tauri\target\release\Espacio Molecular 3D.exe`
- Instalador de Windows: `node tools/armar.mjs` → `salida\Instalar Espacio Molecular 3D <versión>.exe`
  (no instalarlo en este PC sin permiso de Sebastián: desinstala la versión Electron).
- Probar la web como en GitHub Pages: `node tools/servidor-local.mjs --carpeta=../dist/web --puerto=8765`

Desde `escritorio-tauri\src-tauri`: `cargo fmt --check`, `cargo clippy --all-targets -- -D warnings` (sin advertencias), `cargo test`.
Desarrollo: `cargo build` y abrir `target\debug\espacio-molecular-3d.exe`. Medición: `cargo build --release --features medicion`.

Si `cargo` no se encuentra: `$env:Path += ";$env:USERPROFILE\.cargo\bin"`.
GitHub CLI: `gh` (instalado con winget; sesión iniciada como antonnio999).

## Publicar una actualización (web + los 3 sistemas de una vez)
1. Desarrollar y probar en Windows: `node tools/build.mjs`, pruebas de `tools\pruebas\`, y la app con `npx tauri build --no-bundle`
   (o el instalador con `node tools/armar.mjs`).
2. Subir la versión (ej. `1.2.0`) en los 3 archivos, la misma en todos:
   `escritorio-tauri\src-tauri\tauri.conf.json`, `escritorio-tauri\src-tauri\Cargo.toml` y `escritorio-tauri\package.json`
   (Ajustes la toma sola al armar). Después `cargo build` en `src-tauri` para que se actualice `Cargo.lock`.
3. Actualizar textos: "Novedades" en `.github\notas-release.md`; versión y enlaces en `README.md` y en `LEEME.txt`
   (reemplazar `1.1.0` por la versión nueva en la tabla de descargas).
4. Regenerar la web: `node tools/build.mjs` y copiar `codigo_fuente_espacio_molecular\dist\web\{index.html, sw.js, version.json}`
   (y `manifest.webmanifest` / `iconos\` si cambiaron) a la raíz del repositorio. GitHub Pages publica la raíz de `main`.
   Las apps de escritorio ya instaladas (Tauri y Electron) descargan solas esa página nueva desde `version.json`.
5. Commit y push a `main`. Opcional: Actions → "Compilar app de escritorio" → Run workflow, para probar los 3 sistemas sin publicar.
6. Etiqueta: `git tag -a v1.2.0 -m "Espacio Molecular 3D 1.2.0"` y `git push origin v1.2.0`.
   GitHub Actions compila Windows, macOS (universal: Apple Silicon e Intel) y Linux (AppImage y .deb) y, si los 3 terminan
   bien, publica el Release `v1.2.0` con nombres claros (`Espacio-Molecular-3D_<versión>_<sistema>...`) y el `.html` suelto.
   La etiqueta debe coincidir con la versión de `tauri.conf.json` (si no, el Release no se publica).
7. Revisar el Release y, si Sebastián lo pide, agregar los archivos nuevos a OneDrive (solo agregar, nunca mover ni renombrar).

## Reglas de arquitectura
- Un solo frontend. Nada de copiar `src\` para Tauri. Lo propio de un sistema se pregunta con
  `window.__EM3D_ESCRITORIO__ === 'tauri'` o `navigator.platform`. Los cambios en `src\` deben dejar la web, el archivo suelto
  y Electron funcionando igual.
- Puente inyectado (`puente.js` vía `initialization_script`): `window.escritorio` con la forma de `escritorio/preload.js`
  (`pantallaCompleta()`, `estado()`, `alCambiar(fn)`, `cerrar()`) más `guardarArchivo(nombre, blob, descripcion, ext)` (solo Tauri;
  `src\almacen.js` lo usa si existe), `window.__EM3D_ESCRITORIO__ = 'tauri'`, bloqueo de botones atrás/adelante y del menú nativo.
- Origen estable: `http://em3d.localhost` en Windows (NUNCA cambiar: ahí está lo guardado por los docentes) y `em3d://localhost`
  en macOS/Linux. `useHttpsScheme: false` para siempre.
- Datos de la app (localStorage de WebView2) en `%APPDATA%\cl.sebastianramirez.espaciomolecular3d\EBWebView`. Desarrollo y
  medición usan `...\desarrollo\` y `...\medicion\`. Electron guarda en `%APPDATA%\Espacio Molecular 3D`: nunca escribir ahí.
- GPU (solo Windows): `additionalBrowserArgs` con `SkiaGraphite` desactivado y la tarjeta de video forzada (ver `tauri.conf.json`).
- Capabilities mínimas: solo los comandos propios (`pantalla_completa`, `estado`, `cerrar`, `guardar_archivo`). Sin `core:default`.
- La única conexión de la app es la búsqueda de actualizaciones (descarga `version.json` e `index.html` desde GitHub Pages;
  `EM3D_WEB` para probar en local). Sin telemetría ni cuentas. Versiones de dependencias fijadas exactas (`=x.y.z`).
- Cálculos de cada cuadro nunca por IPC. Rust/WASM solo con medición en la app y mejora ≥ 20 % que se note.
- macOS: menú propio en español (`menu_mac.rs`), firma "ad-hoc" (primera vez: clic derecho → Abrir).
  Linux: WebKitGTK; con NVIDIA se pone `WEBKIT_DISABLE_DMABUF_RENDERER=1`. En este PC solo se prueba Windows;
  macOS y Linux se prueban en GitHub Actions.

## Rust
- `unwrap_used`, `expect_used`, `panic` e `indexing_slicing` en `deny` y `unsafe_code = "forbid"` (`clippy.toml` los permite solo en pruebas).
- Errores con `thiserror` y un tipo serializable para los comandos. Comandos que tocan la ventana: siempre `async`.
- Comando nuevo: `comandos.rs` + `build.rs` + `capabilities\principal.json` + `puente.js`.
- `cargo fmt`, `cargo clippy --all-targets -- -D warnings` y `cargo test` limpios antes de cada commit.

## El PC de Sebastián
- Es su PC de uso diario (también juega). No traer ventanas al frente ni simular teclas o clics (el antitrampas lo detecta).
  Antes de medir o abrir ventanas de la app, revisar que el PC esté libre.
- Si el PC está en uso, compilar en prioridad baja: `$env:CARGO_BUILD_JOBS="4"; cmd /c "start /low /wait /b npx tauri build --no-bundle"`.

## No cambiar sin pedirlo
- Textos visibles, colores, tamaños y el aviso "© 2026 Sebastián Ramírez. Todos los derechos reservados."
