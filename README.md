# Espacio Molecular 3D

Simulador de química en 3D para Ciencias Naturales.

Funciona en el computador, la tableta y el celular. Funciona sin internet una vez instalada, no pide cuenta y no guarda datos de los estudiantes.

**Abrir en el navegador (sin instalar nada):** https://antonnio999.github.io/Espacio-Molecular-3D/

## Descargas: ¿qué archivo es para mi computador?

Versión actual: **1.4.1** (edición liviana, hecha con Tauri). Todos los archivos están en la página del **[Release v1.4.1](https://github.com/antonnio999/Espacio-Molecular-3D/releases/tag/v1.4.1)**. Descargue solo el de su sistema:

| Sistema | Versión | Archivo | Notas |
|---|---|---|---|
| 🪟 **Windows 10 / 11** (recomendada) | 1.4.1 | [`Espacio-Molecular-3D_1.4.1_Windows_Instalador.exe`](https://github.com/antonnio999/Espacio-Molecular-3D/releases/download/v1.4.1/Espacio-Molecular-3D_1.4.1_Windows_Instalador.exe) | ~2 MB. Usa WebView2, que ya viene en Windows. No pide permisos de administrador. |
| 🍎 **Mac con chip Apple (M1, M2, M3, M4) o Intel** | 1.4.1 | [`Espacio-Molecular-3D_1.4.1_macOS-Universal_AppleSilicon-e-Intel.dmg`](https://github.com/antonnio999/Espacio-Molecular-3D/releases/download/v1.4.1/Espacio-Molecular-3D_1.4.1_macOS-Universal_AppleSilicon-e-Intel.dmg) | Un solo archivo "universal" para todos los Mac. La primera vez se abre con clic derecho → Abrir (ver abajo). |
| 🐧 **Linux** (casi cualquier distribución) | 1.4.1 | [`Espacio-Molecular-3D_1.4.1_Linux_x86-64.AppImage`](https://github.com/antonnio999/Espacio-Molecular-3D/releases/download/v1.4.1/Espacio-Molecular-3D_1.4.1_Linux_x86-64.AppImage) | No se instala: se le da permiso de ejecución y se abre con doble clic. |
| 🐧 **Ubuntu, Debian, Linux Mint** | 1.4.1 | [`Espacio-Molecular-3D_1.4.1_Linux_Ubuntu-Debian-Mint_amd64.deb`](https://github.com/antonnio999/Espacio-Molecular-3D/releases/download/v1.4.1/Espacio-Molecular-3D_1.4.1_Linux_Ubuntu-Debian-Mint_amd64.deb) | Se instala con doble clic, como cualquier programa. |
| 🌐 **Web / app instalable (PWA)** | siempre la última | https://antonnio999.github.io/Espacio-Molecular-3D/ | Computador, tableta y celular. Se puede instalar como app desde el navegador (ver abajo). |
| 📄 **Archivo suelto, sin instalar** | 1.4.1 | [`Espacio_Molecular_3D_1.4.1.html`](https://github.com/antonnio999/Espacio-Molecular-3D/releases/download/v1.4.1/Espacio_Molecular_3D_1.4.1.html) | Se abre con doble clic en cualquier navegador. Sirve para pendrives y salas sin internet. |
| 🗄️ Windows, versión anterior (Electron) | 1.0.0 / 1.0.2 | `Instalar Espacio Molecular 3D 1.0.0.exe` (enlace de OneDrive y código QR de siempre) | Se mantiene como respaldo. Las novedades salen desde la 1.1.0. |

### Novedades de la 1.4.1 (escenas rediseñadas, sonido y más fluidez)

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

El detalle de cada versión está en el [registro de cambios](CHANGELOG.md).

### ¿Cómo la uso?

- **Windows:** descargue el `.exe` y ábralo (ver «Primera vez» más abajo). Se instala solo para su usuario.
- **Mac:** descargue el `.dmg` desde el Release. *Sin instalar:* abra la web en **Safari** y use **Archivo → Añadir al Dock** (macOS Sonoma 14 o más nuevo), o en Chrome/Edge el botón «Instalar como app». Con el archivo `.html` también se puede usar sin instalar nada.
- **Navegador, sin conexión:** descargue `Espacio_Molecular_3D_1.4.1.html` y ábralo con doble clic; todo va dentro de ese archivo. La web instalada como app también funciona sin internet después de abrirla una vez con conexión.

### Primera vez en cada sistema

**Windows:** si aparece "Windows protegió su PC", apriete **Más información** y luego **Ejecutar de todas formas** (sale porque el instalador no está firmado). Si estaba instalada la versión anterior, el instalador la quita sola. Lo construido en el Laboratorio libre no pasa solo: antes de instalar, guárdelo en la versión anterior con *Laboratorio libre > Acciones > Guardar construcción…* y ábralo en la nueva con *Abrir construcción…*.

**Mac (2 pasos):**
1. Abra el `.dmg` y arrastre **Espacio Molecular 3D** a **Aplicaciones**.
2. La primera vez, en Aplicaciones haga **clic derecho** (o Control + clic) sobre la app → **Abrir** → **Abrir**. Desde la segunda vez se abre normal.

Hace falta porque la app no está firmada con una cuenta de Apple. En macOS 15 o más nuevo, si no aparece el botón "Abrir": *Ajustes del Sistema > Privacidad y seguridad* → al final, **Abrir igualmente**.

**Linux:**
- `.AppImage`: clic derecho → *Propiedades* → *Permisos* → "Permitir ejecutar como programa" (o `chmod +x` en la terminal) y doble clic.
- `.deb`: doble clic, o en la terminal `sudo apt install ./Espacio-Molecular-3D_1.4.1_Linux_Ubuntu-Debian-Mint_amd64.deb`.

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
