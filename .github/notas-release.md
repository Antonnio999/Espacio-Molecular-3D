## Espacio Molecular 3D {VERSION}: edición liviana para Windows, Mac y Linux

Simulador de química en 3D para Ciencias Naturales de 8.° básico. Funciona sin internet, no pide cuentas y no guarda datos de los estudiantes.

Esta es la **versión nueva recomendada** (hecha con Tauri). El instalador de Windows pesa cerca de **2 MB** (el anterior pesaba ~105 MB) y la app abre más rápido.

### Novedades

- App de escritorio nueva y liviana, ahora también para **Mac y Linux**.
- **Tabla periódica 3D** con colores nuevos, más fáciles de distinguir, y la opción *Colorear por → Propiedad*.
- Las moléculas grandes (etanol, benceno, glucosa…) ya no quedan temblando: se acomodan y quedan quietas, y el laboratorio va más fluido.
- Guardar imágenes y construcciones abre la ventana normal de "Guardar como" del computador.
- Ajustes muestra la versión de la app y parte en "60 parejos (gasta menos)".

### ¿Qué archivo descargo?

Los archivos están más abajo, en **Assets**. Descargue **solo uno**, el de su computador:

| Mi computador | Archivo que tengo que descargar |
|---|---|
| 🪟 **Windows 10 u 11** | `Espacio-Molecular-3D_{VERSION}_Windows_Instalador.exe` |
| 🍎 **Mac** (con chip Apple **M1, M2, M3, M4** o con procesador **Intel**) | `Espacio-Molecular-3D_{VERSION}_macOS-Universal_AppleSilicon-e-Intel.dmg` (un solo archivo sirve para todos los Mac) |
| 🐧 **Linux** (casi cualquier distribución) | `Espacio-Molecular-3D_{VERSION}_Linux_x86-64.AppImage` |
| 🐧 **Ubuntu, Debian o Linux Mint** | `Espacio-Molecular-3D_{VERSION}_Linux_Ubuntu-Debian-Mint_amd64.deb` (o el `.AppImage` de arriba) |
| 🌐 **Sin instalar nada** (cualquier navegador) | `Espacio_Molecular_3D_{VERSION}.html`: se abre con doble clic. O directo en la web: https://antonnio999.github.io/Espacio-Molecular-3D/ |

Los archivos "Source code (zip / tar.gz)" son el código fuente: no sirven para usar la app.

### Cómo instalarla

**Windows**
1. Abra `Espacio-Molecular-3D_{VERSION}_Windows_Instalador.exe`.
2. Si aparece "Windows protegió su PC", apriete **Más información** y luego **Ejecutar de todas formas** (sale porque el instalador no está firmado).

No pide permisos de administrador. Usa el motor web WebView2, que ya viene en Windows 10 y 11; si faltara, el instalador lo descarga una sola vez. Si estaba instalada la versión anterior (1.0.0), el instalador la quita sola. Lo construido en el Laboratorio libre no pasa solo: antes de instalar, guárdelo en la versión anterior con *Laboratorio libre > Acciones > Guardar construcción…* y ábralo en la nueva con *Abrir construcción…*.

**Mac**
1. Abra el `.dmg` y arrastre **Espacio Molecular 3D** a la carpeta **Aplicaciones**.
2. La primera vez, en Aplicaciones haga **clic derecho** (o Control + clic) sobre la app → **Abrir** → **Abrir**. Desde la segunda vez se abre normal.

Hace falta porque la app no está firmada con una cuenta de Apple. En macOS 15 o más nuevo, si no aparece el botón "Abrir": vaya a *Ajustes del Sistema > Privacidad y seguridad*, baje hasta el final y apriete **Abrir igualmente**.

**Linux**
- **AppImage** (sirve en casi todas las distribuciones): clic derecho sobre el archivo → *Propiedades* → *Permisos* → marcar "Permitir ejecutar como programa" (o en la terminal: `chmod +x Espacio-Molecular-3D_{VERSION}_Linux_x86-64.AppImage`) y luego doble clic.
- **.deb** (Ubuntu, Debian, Linux Mint): doble clic para abrirlo con el instalador de programas, o en la terminal: `sudo apt install ./Espacio-Molecular-3D_{VERSION}_Linux_Ubuntu-Debian-Mint_amd64.deb`.

### La versión anterior (Electron 1.0.0 / 1.0.2)

El instalador anterior ("Instalar Espacio Molecular 3D 1.0.0.exe", solo Windows) **sigue disponible en los mismos enlaces de siempre** y sigue funcionando. Se mantiene como respaldo y para no romper enlaces antiguos. Las novedades salen desde la {VERSION} en esta edición liviana.

---

© 2026 Sebastián Ramírez. Todos los derechos reservados. Se puede usar en clases con autorización del autor.
