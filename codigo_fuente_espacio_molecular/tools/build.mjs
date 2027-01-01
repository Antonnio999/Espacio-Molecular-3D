// Empaqueta la aplicación en un solo archivo HTML (funciona sin internet)
import * as esbuild from 'esbuild';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const raiz = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
// el aviso de uso, el mismo que muestra la app (se lee así porque src/ no se marca como módulo y Node avisaría cada vez)
const { DERECHOS, AVISO_USO, AVISO_PERMISO } = await import(`data:text/javascript,${encodeURIComponent(fs.readFileSync(path.join(raiz, 'src/aviso_uso.js'), 'utf8'))}`);
// número de versión oficial (el de la pantalla de inicio, Ajustes y version.json): el de la app de escritorio
// (escritorio-tauri/src-tauri/tauri.conf.json), que también da nombre al instalador. Si esa carpeta no está, el de package.json.
const confTauri = path.join(raiz, 'escritorio-tauri/src-tauri/tauri.conf.json');
const VERSION_APP = JSON.parse(fs.readFileSync(fs.existsSync(confTauri) ? confTauri : path.join(raiz, 'package.json'), 'utf8')).version;
if (!/^\d+\.\d+\.\d+$/.test(VERSION_APP)) throw new Error(`La versión de tauri.conf.json debe ser mayor.menor.parche (ej. 1.2.0), no "${VERSION_APP}"`);
// la misma versión en los 3 archivos de la app de escritorio: si alguno quedó atrás, se avisa y no se arma nada
if (fs.existsSync(confTauri)) {
  const otras = {
    'escritorio-tauri/src-tauri/Cargo.toml': (/^version\s*=\s*"([^"]+)"/m.exec(fs.readFileSync(path.join(raiz, 'escritorio-tauri/src-tauri/Cargo.toml'), 'utf8')) || [])[1],
    'escritorio-tauri/package.json': JSON.parse(fs.readFileSync(path.join(raiz, 'escritorio-tauri/package.json'), 'utf8')).version,
  };
  for (const [archivo, v] of Object.entries(otras)) {
    if (v !== VERSION_APP) throw new Error(`Versiones distintas: tauri.conf.json dice ${VERSION_APP} y ${archivo} dice ${v}. Deben ser iguales.`);
  }
}
// página oficial de descargas (la abre el botón "Actualizar a vX.Y.Z" de la pantalla de inicio)
const URL_DESCARGA = 'https://github.com/antonnio999/Espacio-Molecular-3D/releases/latest';
const r = await esbuild.build({
  entryPoints: [path.join(raiz, 'src/main.js')],
  loader: { '.png': 'dataurl' },
  bundle: true, format: 'iife', minify: true, target: 'es2020', write: false, legalComments: 'none',
  define: { EM3D_VERSION: JSON.stringify(VERSION_APP) },
  banner: { js: `/*! Espacio Molecular 3D · ${DERECHOS} ${AVISO_USO} ${AVISO_PERMISO} */` },
});
let js = r.outputFiles[0].text.replace(/<\/script/gi, '<\\/script');

const dirF = path.join(raiz, 'fuentes');
// Nunito es la letra de la app; Atkinson Hyperlegible Next, la «Más legible» de Ajustes → Accesibilidad. Créditos en fuentes/LICENCIAS.txt
const letra = (familia, archivo, pesos) => pesos.map((w) => {
  const b = fs.readFileSync(path.join(dirF, `${archivo}-latin-${w}-normal.woff2`)).toString('base64');
  return `@font-face{font-family:'${familia}';font-style:normal;font-display:swap;font-weight:${w};src:url(data:font/woff2;base64,${b}) format('woff2');}`;
});
const fuentes = ['/* Nunito y Atkinson Hyperlegible Next: SIL Open Font License 1.1, openfontlicense.org */',
  ...letra('Nunito', 'nunito', [600, 700, 800, 900]), ...letra('Atkinson Hyperlegible Next', 'atkinson-hyperlegible-next', [400, 700])].join('\n');

// El CSS de src/plantilla.html se queda legible: al compilar se le quitan los comentarios y los espacios que sobran (cerca de 50 KB).
// Lo hace esbuild, que entiende las comillas, los espacios de calc() y los de los selectores. Va solo `minifyWhitespace`: el `minify`
// completo además junta y reescribe reglas, y eso sí podría cambiar cómo se ve algo.
const conCss = fs.readFileSync(path.join(raiz, 'src/plantilla.html'), 'utf8');
const estilo = /(<style>\r?\n\/\*FUENTES\*\/)([\s\S]*?)(<\/style>)/.exec(conCss);
if (!estilo) throw new Error('No se encontró el CSS de src/plantilla.html: tiene que partir con <style> y /*FUENTES*/');
const css = await esbuild.transform(estilo[2], { loader: 'css', minifyWhitespace: true, legalComments: 'none' });
if (css.warnings.length) throw new Error(`CSS de src/plantilla.html: ${css.warnings.map((w) => `${w.text} (${w.location?.lineText || ''})`).join(' · ')}`);
const plantilla = conCss.replace(estilo[0], () => `${estilo[1]}\n${css.code.trim()}\n${estilo[3]}`);
// versión: fecha y hora de esta compilación (la app de escritorio la compara para saber si hay una más nueva)
const VERSION = new Date().toISOString().slice(0, 19).replace('T', ' ');
const pagina = plantilla.replace('/*FUENTES*/', () => fuentes).replace('/*APP*/', () => js)
  .replace('<title>Espacio Molecular 3D</title>', `<title>Espacio Molecular 3D</title>\n<meta name="em3d-version" content="${VERSION}">`);
fs.mkdirSync(path.join(raiz, 'dist'), { recursive: true });
fs.writeFileSync(path.join(raiz, 'dist/artefacto.html'), pagina);

const finCabeza = pagina.indexOf('</style>') + '</style>'.length;
const cabeza = pagina.slice(0, finCabeza);
const cuerpo = pagina.slice(finCabeza);
const local = `<!doctype html>\n<html lang="es">\n<head>\n<meta charset="utf-8">\n<meta name="viewport" content="width=device-width, initial-scale=1, viewport-fit=cover">\n${cabeza}\n</head>\n<body>${cuerpo}\n</body>\n</html>\n`;
// Presupuesto de peso, en bytes de verdad: avisa al pasar el objetivo y se detiene al pasar el techo. El techo queda bajo los
// 32 MiB de MAXIMO_PAGINA (actualizacion.rs): una página más grande no la aceptarían las apps ya instaladas.
const PESO_OBJETIVO = 10e6, PESO_TECHO = 30e6, peso = Buffer.byteLength(local);
const enMB = (b) => `${(b / 1e6).toFixed(2).replace('.', ',')} MB`;
if (peso > PESO_TECHO) { console.error(`No se armó nada: el HTML pesa ${enMB(peso)} y el techo es ${enMB(PESO_TECHO)}.`); process.exit(1); }
if (peso > PESO_OBJETIVO) console.warn(`AVISO: el HTML pesa ${enMB(peso)} y el objetivo es ${enMB(PESO_OBJETIVO)}.`);
fs.writeFileSync(path.join(raiz, 'dist/Espacio_Molecular_3D.html'), local);

// Versión web instalable (GitHub Pages): manifiesto, íconos y un service worker para abrir sin barra del navegador y sin internet
const dirWeb = path.join(raiz, 'dist/web');
fs.rmSync(dirWeb, { recursive: true, force: true });
fs.mkdirSync(path.join(dirWeb, 'iconos'), { recursive: true });
const cabezaWeb = [
  '<link rel="manifest" href="manifest.webmanifest">',
  '<meta name="theme-color" content="#1443B0">',
  '<meta name="description" content="Simulador de química en 3D para Ciencias Naturales. Funciona en el computador y en el celular, sin cuenta.">',
  '<link rel="apple-touch-icon" href="iconos/apple-touch-icon.png">',
  '<meta name="mobile-web-app-capable" content="yes">',
  '<meta name="apple-mobile-web-app-capable" content="yes">',
  '<meta name="apple-mobile-web-app-status-bar-style" content="default">',
  '<meta name="apple-mobile-web-app-title" content="Espacio Molecular">',
  // si la versión recién guardada no alcanza a partir, se lo dice al service worker y la próxima vez abre la anterior
  `<script>addEventListener('error',function(){var s=navigator.serviceWorker,m=document.querySelector('meta[name="em3d-version"]');if(m&&s&&s.controller&&!window.__em3dAbrio)s.controller.postMessage({tipo:'fallo',fecha:m.content})})</script>`,
].join('\n');
const web = local.replace('<meta name="viewport"', cabezaWeb + '\n<meta name="viewport"');
fs.writeFileSync(path.join(dirWeb, 'index.html'), web);
const version = (await import('node:crypto')).createHash('sha256').update(web).digest('hex').slice(0, 12);
fs.writeFileSync(path.join(dirWeb, 'sw.js'), fs.readFileSync(path.join(raiz, 'web/sw.plantilla.js'), 'utf8')
  .replaceAll('__VERSION__', version).replace('__FECHA__', VERSION).replace('__APP__', VERSION_APP).replace('__PESO__', String(Buffer.byteLength(web))));
fs.copyFileSync(path.join(raiz, 'web/manifest.webmanifest'), path.join(dirWeb, 'manifest.webmanifest'));
// capturas que muestra el navegador al ofrecer la instalación: solo van en la web y no se guardan para usar sin internet
fs.cpSync(path.join(raiz, 'web/capturas'), path.join(dirWeb, 'capturas'), { recursive: true });
for (const f of fs.readdirSync(path.join(raiz, 'web/iconos'))) fs.copyFileSync(path.join(raiz, 'web/iconos', f), path.join(dirWeb, 'iconos', f));
// version.json: archivo liviano que leen todas las ediciones para saber si hay algo nuevo (sin la API de GitHub,
// así no hay límite de consultas aunque un colegio entero comparta la misma dirección de internet).
//   version      fecha y hora de este armado: Electron 1.0.x y Tauri 1.1.0 ya instalados lo comparan como texto para
//                descargar la página nueva. NUNCA cambiar su formato (si no, esas apps dejarían de actualizarse).
//   version_app  versión oficial de la app (mayor.menor.parche): el botón "Actualizar a vX.Y.Z".
fs.writeFileSync(path.join(dirWeb, 'version.json'), JSON.stringify({ version: VERSION, version_app: VERSION_APP, fecha: VERSION.slice(0, 10), url_descarga: URL_DESCARGA }) + '\n');

// App de escritorio (Electron): la misma página, guardada dentro de la carpeta escritorio/app
const dirEsc = path.join(raiz, 'escritorio/app');
fs.mkdirSync(dirEsc, { recursive: true });
fs.writeFileSync(path.join(dirEsc, 'index.html'), local);
fs.copyFileSync(path.join(raiz, 'exe/icono.ico'), path.join(dirEsc, 'icono.ico'));
console.log('versión', VERSION, '· app', VERSION_APP);
console.log('listo', `${peso.toLocaleString('es-CL')} bytes (${enMB(peso)} de ${enMB(PESO_TECHO)})`, r.warnings.length ? r.warnings : '');
