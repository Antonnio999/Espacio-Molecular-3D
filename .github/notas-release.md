## Espacio Molecular 3D {VERSION}: edición liviana para Windows, Mac y Linux

Simulador de química en 3D para Ciencias Naturales. Funciona sin internet, no pide cuentas y no guarda datos de los estudiantes.

Esta es la **versión nueva recomendada** (hecha con Tauri). El instalador de Windows pesa cerca de **2,4 MB** (el anterior pesaba ~105 MB) y la app abre más rápido.

### Novedades en v{VERSION}

- **Buscador de toda la app:** con Ctrl + K, la lupa o la tecla «/». Encuentra secciones, ejemplos, moléculas, elementos, palabras del glosario y OA, con o sin tildes, y abre el ejemplo exacto.
- **Interrogar al curso o practicar sin nombres:** la tecla I cambia los nombres, las fórmulas y las cifras por números, y se muestran de a uno.
- **Compartir esta vista:** la tecla Q muestra un código QR y un enlace que abren la misma escena, con su ejemplo, su paso y su cámara. También se puede imprimir una hoja con un ejemplo distinto para cada grupo. El código se arma sin internet; el celular que lo lee sí la necesita, porque abre la app en la web.
- **Leer a su manera:** letra más grande, más espacio entre letras y líneas, regla de lectura y una letra pensada para leer mejor (Atkinson Hyperlegible Next).
- **Escuchar los textos:** el botón «Escuchar» lee la explicación, las fichas y el glosario con las voces en español del equipo, sin internet.
- **Colores de los átomos:** además de los de siempre, hay unos que se distinguen mejor con daltonismo y otra opción que escribe el símbolo sobre cada átomo.
- **Movimiento a elección:** todo, suave o quieto. «Necesito calma» (tecla Pausa) deja la app quieta y en silencio de un toque.
- **Más fácil con el teclado:** la vista gira con Alt + flechas, y los atajos de una letra se pueden apagar o usar solo con Alt.
- **Celular y fluidez:** los textos de la portada caben en su tarjeta, *La Tierra y los seres vivos* se lee mejor en pantallas chicas y la red cristalina del cobre exige mucho menos al equipo.

Las opciones de lectura, voz, color y movimiento toman en cuenta criterios del Decreto 83 (Ministerio de Educación, 2015) y del Diseño Universal para el Aprendizaje, como ampliar la letra, usar contrastes, escuchar los textos y regular la velocidad de las animaciones. Son un apoyo para la clase: no son una certificación ni reemplazan las adecuaciones que decide cada establecimiento. El decreto rige para educación parvularia y básica.

Si viene de la 1.4.1, se conservan su avance, lo que construyó, el cuaderno, la clase guardada y los ajustes. Si viene de una versión anterior a la 1.4.1, también son nuevos el sonido opcional, el panel «Leer» que se agranda desde su borde, las escenas rediseñadas y el **Modo docente 2.0**.

El detalle de cada versión está en el [registro de cambios](https://github.com/antonnio999/Espacio-Molecular-3D/blob/v{VERSION}/CHANGELOG.md).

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

© 2026 Sebastián Ramírez. Todos los derechos reservados.

- **Uso gratuito permitido:** cualquier persona, docente, estudiante o establecimiento educacional puede, sin costo, usar la aplicación en clases y para estudiar, y descargar y compartir los archivos oficiales sin modificarlos, indicando siempre el nombre de la aplicación y a su autor.
- **No se permite sin permiso escrito del autor:** presentarla como propia o quitar los avisos de derechos; copiar, modificar, adaptar o traducir su código, o crear obras derivadas; venderla, cobrar por ella o usarla en un producto o servicio comercial; ni publicar versiones modificadas o con otro nombre.

El texto completo está en [LICENSE](https://github.com/antonnio999/Espacio-Molecular-3D/blob/main/LICENSE).
