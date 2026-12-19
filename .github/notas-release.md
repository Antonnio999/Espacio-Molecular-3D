## Espacio Molecular 3D {VERSION}: edición liviana para Windows, Mac y Linux

Simulador de química en 3D para Ciencias Naturales. Funciona sin internet, no pide cuentas y no guarda datos de los estudiantes.

Esta es la **versión nueva recomendada** (hecha con Tauri). El instalador de Windows pesa cerca de **2 MB** (el anterior pesaba ~105 MB) y la app abre más rápido.

### Novedades de la {VERSION} (calidad 3D y uso en clase)

- **Letreros 3D** que no se pisan ni se salen de la pantalla; cámara que gira 360°.
- **Botón «Preguntas»**: las preguntas esperan ahí, ya no se abren solas ni mueven la cámara. En *Metales alcalinos* predecir es opcional (sin vasos bloqueados).
- **Tema 1:** más moléculas C-H-O-N, *Elementos y vida*, ciclo del carbono, mapa de Chile con las 16 regiones (BCN), *Arma la tabla* con tabla completa y tres niveles.
- **Temas 3 y 4:** lupa en *Del vaso al átomo*, enlaces del ozono, octeto con volumen, *¿Qué enlace se forma?* con 16 ejemplos, arcos de ángulo en Geometría y Polaridad.
- **Experimentos, Física y Circuitos:** globo con cargas en 3D, llama, calor sincronizado con el gráfico, electroscopio con varilla, riesgos eléctricos, circuitos con clic directo y *La casa* con cables reales.
- Memoria de sesión (solo mientras la app está abierta), mejor contraste en las 6 paletas, mejoras en Mac y celular.
- Desde la 1.1.0: app liviana para **Windows, Mac y Linux**, tabla periódica 3D con colores nuevos y "Guardar como" nativo.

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

**Mac sin instalar nada:** abra la web https://antonnio999.github.io/Espacio-Molecular-3D/ en Safari y use *Archivo → Añadir al Dock* (macOS Sonoma 14 o más nuevo). **Sin conexión:** descargue `Espacio_Molecular_3D_{VERSION}.html` y ábralo con doble clic.

### La versión anterior (Electron 1.0.0 / 1.0.2)

El instalador anterior ("Instalar Espacio Molecular 3D 1.0.0.exe", solo Windows) **sigue disponible en los mismos enlaces de siempre** y sigue funcionando. Se mantiene como respaldo y para no romper enlaces antiguos. Las novedades salen desde la {VERSION} en esta edición liviana.

---

© 2026 Sebastián Ramírez. Todos los derechos reservados. Se puede usar en clases con autorización del autor.
