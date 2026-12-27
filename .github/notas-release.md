## Espacio Molecular 3D {VERSION}: edición liviana para Windows, Mac y Linux

Simulador de química en 3D para Ciencias Naturales. Funciona sin internet, no pide cuentas y no guarda datos de los estudiantes.

Esta es la **versión nueva recomendada** (hecha con Tauri). El instalador de Windows pesa cerca de **2 MB** (el anterior pesaba ~105 MB) y la app abre más rápido.

### Novedades de la {VERSION} (escenas rediseñadas, sonido y más fluidez)

- **Sonido opcional:** parte apagado y se activa con el botón del parlante o la tecla U; la app recuerda la elección. Se genera en el momento, sin archivos ni internet, y respeta lo que ocurre: disolver no hace burbujas, oxidarse casi no suena, la fermentación burbujea porque libera CO₂ y con el imán quieto el generador queda en silencio.
- **Panel «Leer» a su medida:** el borde se arrastra para agrandarlo o achicarlo y, llevándolo a la izquierda, se cierra. Una pestaña lo trae de vuelta.
- **Acercarse de verdad:** la cámara llega hasta lo que se apunta, y las letras, los átomos y los enlaces se ven nítidos de cerca. Los letreros siguen pegados a lo que nombran y, en los gráficos, lo sólido tapa las cifras que quedan detrás.
- **Escenas rediseñadas:** *Litio*, *La Tierra y los seres vivos*, *Recursos de Chile* (regiones pintadas, sin ciudades fijas) y los ciclos del *carbono* y del *nitrógeno*. También el laboratorio, las centrales eléctricas y los experimentos históricos.
- **Figuras humanas:** un hombre y una mujer de proporciones naturales; se cambia de uno a otro con el botón ♂/♀ al pie de la escena.
- **Enlace químico:** formación de enlaces paso a paso con 19 ejemplos, desde H₂ hasta ternarios como HCN, CH₃OH, H₂CO₃ y NaOH; *Octeto y dueto* se elige en la tabla de la escena; en *Geometría* y *Polaridad*, los ángulos y las flechas siguen a la molécula. La *Tabla periódica 3D* tiene casillas más grandes y colores más equilibrados.
- **Experimentos:** los *Globos* se toman con la mano, cuelgan con peso y chocan sin atravesarse; en *Metales alcalinos* cada vaso lleva su propia reacción y su ficha; *La casa* muestra los nombres al pasar o con «Mostrar nombres», y *Calor* tiene la escala de la lupa despejada.
- **Celular:** las listas largas de ejemplos se deslizan y parten en lo elegido, y en el Modo docente los letreros se leen de lejos.
- **Más estable y fluida:** se corrigieron pérdidas de memoria de video en las escenas con fuego y vapor, las escenas grandes piden menos trabajo de cerca y las moléculas de *Estados de la materia* chocan sin meterse unas en otras.

### También es nuevo si viene de la 1.3.0 (Modo docente 2.0 y pantalla nueva, 1.4.0)

- **Modo docente 2.0:** el modelo ocupa casi toda la pantalla y abajo quedan los momentos de la sección. Se recorren con Av Pág y Re Pág o con el control remoto. F2 y F4 abren el mismo modo.
- **Pregunta para proyectar:** aparece sin alternativas ni respuesta, para dar tiempo de pensar. La respuesta sale recién con «Mostrar respuesta».
- **Pantalla más despejada:** botones en un riel angosto, controles en una sola fila y lo secundario guardado en «Capas».
- **Celular:** botones más grandes para el dedo y recuadros que se abren de a uno, con el celular vertical o acostado.
- **Explicaciones más precisas:** en el enlace iónico se ve primero el paso del electrón, después los iones y recién entonces la atracción. «Límites del modelo» llega a 20 temas más.
- **Nombres nuevos:** «Preset de clase» ahora es «Clase guardada», y «Guía para el docente», «Ideas para la clase». Las clases guardadas con la 1.3.0 se abren igual.
- Desde la 1.3.0: letreros sin caja, escenas más grandes, avisos de a uno y celular acostado ordenado.
- Desde la 1.2.0: letreros que no se pisan, cámara que gira 360°, botón «Preguntas», mapa de Chile con las 16 regiones y circuitos con clic directo.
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
