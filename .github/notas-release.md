## Espacio Molecular 3D {VERSION}: edición liviana para Windows, Mac y Linux

Simulador de química en 3D para Ciencias Naturales. Funciona sin internet, no pide cuentas y no guarda datos de los estudiantes.

Esta es la **versión nueva recomendada** (hecha con Tauri). El instalador de Windows pesa cerca de **2,5 MB** (el anterior pesaba ~105 MB) y la app abre más rápido.

### Novedades en v{VERSION}

- **Para docentes (tecla O):** 24 fichas de una plana para 12 OA de Física y Química. Cada una trae lo que conviene saber antes, lo que suelen creer los estudiantes, tres preguntas y la clase en cinco pasos (5E), de 45 o 90 minutos. Se copian, se imprimen y admiten sus propias notas.
- **Secuencia de clase:** «Dar esta clase» proyecta los cinco pasos con sus minutos. También puede armar la suya con las escenas que quiera, ordenarla, imprimirla y guardarla en un archivo.
- **Preguntas para el curso:** 356 preguntas nuevas en el Modo docente, con pista y con la respuesta guardada hasta que se pide. Un editor permite escribir las suyas y llevarlas en un archivo a otro computador.
- **Pizarra sobre el 3D (tecla Y):** lápiz, resaltador, flecha, círculo y goma para rayar encima del modelo. Lo dibujado se selecciona, se mueve, se agranda y se gira, y la barra se deja donde acomode.
- **Crear lámina:** la escena sale como imagen PNG para una guía, una prueba o una presentación, con fondo blanco, del tema o transparente. Puede llevar los nombres, o números con su pauta aparte.
- **La web, sin internet:** basta abrirla una vez con conexión. Avisa cuando está «✓ Lista para usar sin internet», se instala como app en el computador o en el celular, y una versión nueva espera a que usted la acepte.
- **Compartir lo que se arma:** en el *Laboratorio libre*, el código QR y el enlace (tecla Q) llevan la molécula armada, con sus átomos, sus enlaces y su forma.
- **Fuerzas eléctricas:** globos nuevos, con las cargas + y − sobre la goma y un movimiento más natural, y el interruptor «Ver campo eléctrico», que dibuja las líneas de + a −.
- **Mapa de Chile:** «Más información» cuenta qué pasa hoy en Tarapacá, Antofagasta y O’Higgins con el agua, la minería y el aire, con preguntas para investigar y 19 referencias en formato APA 7.
- **Botón de la casa y Ajustes en 6 pestañas:** se vuelve al inicio de un toque sin perder nada, y cada ajuste está en su grupo: Apariencia, Lectura y voz, Movimiento y 3D, Teclado, Clase y La app.
- **Laboratorio libre más cómodo:** al tocar un átomo la vista no se mueve y aparece una ficha corta. Lo armado lleva nombre solo si coincide con una sustancia del catálogo; si no, se muestra su fórmula.
- **Correcciones:** los símbolos no parpadean al acercarse, los enlaces no se enciman, cada ion del litio lleva un solo símbolo, el celular de la batería se ve mientras se carga, y en *Reacciones y ecuaciones* la barra ya no parpadea al cambiar los coeficientes.

Las opciones de lectura, voz, color y movimiento toman en cuenta criterios del Decreto 83 (Ministerio de Educación, 2015) y del Diseño Universal para el Aprendizaje, como ampliar la letra, usar contrastes, escuchar los textos y regular la velocidad de las animaciones. Son un apoyo para la clase: no son una certificación ni reemplazan las adecuaciones que decide cada establecimiento. El decreto rige para educación parvularia y básica.

Si viene de la 1.5.0, se conservan su avance, lo que construyó, el cuaderno, la clase guardada y los ajustes. Si viene de una versión anterior a la 1.5.0, también son nuevos el buscador (Ctrl + K), *Interrogar al curso* (tecla I), el código QR de cada vista (tecla Q), la lectura cómoda, la lectura en voz alta y los colores de los átomos para daltonismo.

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
