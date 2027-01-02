## Espacio Molecular 3D {VERSION}: edición liviana para Windows, Mac y Linux

Simulador de química en 3D para Ciencias Naturales. Funciona sin internet, no pide cuentas y no guarda datos de los estudiantes.

Esta es la **versión nueva recomendada** (hecha con Tauri). El instalador de Windows pesa cerca de **2,6 MB** (el anterior pesaba ~105 MB) y la app abre más rápido.

### Novedades en v{VERSION}

- **El celular, más nítido y más simple:** la imagen se adapta a cada teléfono y los bordes ya no se ven dentados. La escena ocupa cerca de dos tercios de la pantalla, los controles esperan en hojas que se abren y se cierran de un toque, un roce no abre nada y el botón «Atrás» cierra primero lo que está abierto.
- **Once escenas nuevas para 1.° medio:** el quemador de la cocina, el hierro en la costa y en la altura, la papa y la espuma, el matraz que «pierde» masa, el balanceo vivo de ecuaciones, la mesa de equilibrio de cargas, la caja de pigmentos, la balanza de 1 mol, el globo que deja de crecer, el reactor de agua y amoníaco, y del completo a las moléculas.
- **De lo que se ve a la ecuación:** cada escena parte con una situación conocida. Después suma una lupa con las moléculas y, al final, la ecuación. Los errores más comunes también se pueden mostrar en la escena, con su explicación.
- **Evidencias del cambio químico:** los seis casos de siempre ahora traen balanza, temperatura, gas, lupa y un registro a favor y en contra.
- **39 retos formativos** en tres niveles (reconocer, relacionar y resolver), con pistas y datos que cambian en cada intento. No piden nombre ni ponen nota: la app recuerda solo el nivel y los últimos datos usados, en ese mismo equipo.
- **Más apoyo para docentes:** ya son 29 fichas de una plana. Si la sección tiene retos, el reverso de la hoja explica qué mide cada uno.
- **384 preguntas para el curso:** las 28 nuevas van al final de su sección, así los guiones guardados con la 1.6.0 siguen sirviendo tal como están.
- **Menú más claro:** los módulos de 1.° medio tienen su propio grupo.
- **Correcciones:** salir muy rápido de una escena ya no da error, los avisos del celular no mueven los botones, y en una ventana chica los medidores y la escena ya no quedan debajo del panel «Retos».

Las opciones de lectura, voz, color y movimiento toman en cuenta criterios del Decreto 83 (Ministerio de Educación, 2015) y del Diseño Universal para el Aprendizaje, como ampliar la letra, usar contrastes, escuchar los textos y regular la velocidad de las animaciones. Son un apoyo para la clase: no son una certificación ni reemplazan las adecuaciones que decide cada establecimiento. El decreto rige para educación parvularia y básica.

Si viene de la 1.6.0, se conservan su avance, lo que construyó, el cuaderno, la clase guardada, sus preguntas y los ajustes, y los enlaces y códigos QR ya impresos siguen abriendo su escena. Si viene de una versión anterior a la 1.6.0, también son nuevos *Para docentes* (tecla O), la *Secuencia de clase*, la pizarra sobre el 3D (tecla Y), *Crear lámina* y la web sin internet.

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
