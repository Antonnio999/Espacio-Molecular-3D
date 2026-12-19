# Espacio Molecular 3D

Simulador de química en 3D para Ciencias Naturales.

Funciona en el computador, la tableta y el celular. Funciona sin internet una vez instalada, no pide cuenta y no guarda datos de los estudiantes.

**Abrir en el navegador (sin instalar nada):** https://antonnio999.github.io/Espacio-Molecular-3D/

## Descargas: ¿qué archivo es para mi computador?

Versión actual: **1.2.0** (edición liviana, hecha con Tauri). Todos los archivos están en la página del **[Release v1.2.0](https://github.com/antonnio999/Espacio-Molecular-3D/releases/tag/v1.2.0)**. Descargue solo el de su sistema:

| Sistema | Versión | Archivo | Notas |
|---|---|---|---|
| 🪟 **Windows 10 / 11** (recomendada) | 1.2.0 | [`Espacio-Molecular-3D_1.2.0_Windows_Instalador.exe`](https://github.com/antonnio999/Espacio-Molecular-3D/releases/download/v1.2.0/Espacio-Molecular-3D_1.2.0_Windows_Instalador.exe) | ~2 MB. Usa WebView2, que ya viene en Windows. No pide permisos de administrador. |
| 🍎 **Mac con chip Apple (M1, M2, M3, M4) o Intel** | 1.2.0 | [`Espacio-Molecular-3D_1.2.0_macOS-Universal_AppleSilicon-e-Intel.dmg`](https://github.com/antonnio999/Espacio-Molecular-3D/releases/download/v1.2.0/Espacio-Molecular-3D_1.2.0_macOS-Universal_AppleSilicon-e-Intel.dmg) | Un solo archivo "universal" para todos los Mac. La primera vez se abre con clic derecho → Abrir (ver abajo). |
| 🐧 **Linux** (casi cualquier distribución) | 1.2.0 | [`Espacio-Molecular-3D_1.2.0_Linux_x86-64.AppImage`](https://github.com/antonnio999/Espacio-Molecular-3D/releases/download/v1.2.0/Espacio-Molecular-3D_1.2.0_Linux_x86-64.AppImage) | No se instala: se le da permiso de ejecución y se abre con doble clic. |
| 🐧 **Ubuntu, Debian, Linux Mint** | 1.2.0 | [`Espacio-Molecular-3D_1.2.0_Linux_Ubuntu-Debian-Mint_amd64.deb`](https://github.com/antonnio999/Espacio-Molecular-3D/releases/download/v1.2.0/Espacio-Molecular-3D_1.2.0_Linux_Ubuntu-Debian-Mint_amd64.deb) | Se instala con doble clic, como cualquier programa. |
| 🌐 **Web / app instalable (PWA)** | siempre la última | https://antonnio999.github.io/Espacio-Molecular-3D/ | Computador, tableta y celular. Se puede instalar como app desde el navegador (ver abajo). |
| 📄 **Archivo suelto, sin instalar** | 1.2.0 | [`Espacio_Molecular_3D_1.2.0.html`](https://github.com/antonnio999/Espacio-Molecular-3D/releases/download/v1.2.0/Espacio_Molecular_3D_1.2.0.html) | Se abre con doble clic en cualquier navegador. Sirve para pendrives y salas sin internet. |
| 🗄️ Windows, versión anterior (Electron) | 1.0.0 / 1.0.2 | `Instalar Espacio Molecular 3D 1.0.0.exe` (enlace de OneDrive y código QR de siempre) | Se mantiene como respaldo. Las novedades salen desde la 1.1.0. |

### Novedades de la 1.2.0 (Fase 10: calidad 3D y uso en clase)

- **Letreros 3D** que no se pisan ni se salen de la pantalla, y cámara que gira 360°.
- **Botón «Preguntas»**: las preguntas de cada sección esperan ahí; ya no se abren solas ni mueven la cámara. En *Metales alcalinos* ya no hay vasos bloqueados: predecir es opcional.
- **Tema 1:** más moléculas C-H-O-N, *Elementos y vida*, ciclo del carbono, mapa de Chile con las 16 regiones (datos de la BCN), *Arma la tabla* con tabla completa y tres niveles.
- **Temas 3 y 4:** lupa en *Del vaso al átomo*, O₂ como sustancia simple, enlaces del ozono, octeto con volumen, *¿Qué enlace se forma?* con 16 ejemplos, y arcos de ángulo en Geometría y Polaridad.
- **Experimentos, Física y Circuitos:** globo con arrastre y cargas en 3D, llama, calor sincronizado con el gráfico, electroscopio con varilla, riesgos eléctricos, clic directo en circuitos y *La casa* con cables reales.
- Memoria de sesión (solo mientras la app está abierta), mejor contraste en las 6 paletas y mejoras en Mac y celular.

### ¿Cómo la uso?

- **Windows:** descargue el `.exe` y ábralo (ver «Primera vez» más abajo). Se instala solo para su usuario.
- **Mac:** descargue el `.dmg` desde el Release. *Sin instalar:* abra la web en **Safari** y use **Archivo → Añadir al Dock** (macOS Sonoma 14 o más nuevo), o en Chrome/Edge el botón «Instalar como app». Con el archivo `.html` también se puede usar sin instalar nada.
- **Navegador, sin conexión:** descargue `Espacio_Molecular_3D_1.2.0.html` y ábralo con doble clic; todo va dentro de ese archivo. La web instalada como app también funciona sin internet después de abrirla una vez con conexión.

### Primera vez en cada sistema

**Windows:** si aparece "Windows protegió su PC", apriete **Más información** y luego **Ejecutar de todas formas** (sale porque el instalador no está firmado). Si estaba instalada la versión anterior, el instalador la quita sola. Lo construido en el Laboratorio libre no pasa solo: antes de instalar, guárdelo en la versión anterior con *Laboratorio libre > Acciones > Guardar construcción…* y ábralo en la nueva con *Abrir construcción…*.

**Mac (2 pasos):**
1. Abra el `.dmg` y arrastre **Espacio Molecular 3D** a **Aplicaciones**.
2. La primera vez, en Aplicaciones haga **clic derecho** (o Control + clic) sobre la app → **Abrir** → **Abrir**. Desde la segunda vez se abre normal.

Hace falta porque la app no está firmada con una cuenta de Apple. En macOS 15 o más nuevo, si no aparece el botón "Abrir": *Ajustes del Sistema > Privacidad y seguridad* → al final, **Abrir igualmente**.

**Linux:**
- `.AppImage`: clic derecho → *Propiedades* → *Permisos* → "Permitir ejecutar como programa" (o `chmod +x` en la terminal) y doble clic.
- `.deb`: doble clic, o en la terminal `sudo apt install ./Espacio-Molecular-3D_1.2.0_Linux_Ubuntu-Debian-Mint_amd64.deb`.

### Instalarla desde el navegador (PWA)

Se puede instalar la versión web para abrirla desde un ícono, en su propia ventana (sin la barra del navegador) y sin internet:

- **Computador con Chrome o Edge:** botón "Instalar como app" en la pantalla de inicio, o el ícono de instalar en la barra de direcciones.
- **Celular Android (Chrome):** botón "Instalar como app" o menú ⋮ → *Instalar aplicación*.
- **iPhone o iPad (Safari):** botón Compartir → *Agregar a pantalla de inicio*.

La versión web y las apps de escritorio se actualizan solas cuando se abren con internet.

## Versión anterior en Electron (1.0.0 / 1.0.2)

La primera app de escritorio para Windows se hizo con Electron (instalador de ~105 MB, "Instalar Espacio Molecular 3D 1.0.0.exe"; por dentro es la 1.0.2). **Se mantiene intacta**, con el mismo enlace y el mismo código QR, para no romper los enlaces que ya se compartieron. Su código está en [`codigo_fuente_espacio_molecular/escritorio/`](codigo_fuente_espacio_molecular/escritorio/) y el estado exacto de esa versión quedó guardado en la etiqueta [`respaldo-electron-1.0.2`](https://github.com/antonnio999/Espacio-Molecular-3D/tree/respaldo-electron-1.0.2).

Desde la **1.1.0**, todas las actualizaciones salen en la edición liviana (Tauri), que además funciona en Mac y Linux.

## Para quien modifica la aplicación

- Código fuente: [`codigo_fuente_espacio_molecular/`](codigo_fuente_espacio_molecular/) (frontend único en `src/`, app de escritorio en `escritorio-tauri/`).
- Esta raíz del repositorio es el sitio de GitHub Pages (`index.html`, `sw.js`, `version.json`, `manifest.webmanifest`, `iconos/`): se genera con `node tools/build.mjs` y se copia desde `codigo_fuente_espacio_molecular/dist/web/`.
- Los instaladores de Windows, macOS y Linux los compila GitHub Actions ([`compilar-escritorio.yml`](.github/workflows/compilar-escritorio.yml)) al subir una etiqueta `vX.Y.Z`.

---

© 2026 Sebastián Ramírez. Todos los derechos reservados.
Se puede usar en clases con autorización del autor. No se permite copiar, distribuir, vender, modificar ni presentar como propia esta aplicación o su código sin su permiso por escrito.
