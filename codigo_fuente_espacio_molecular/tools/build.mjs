// Empaqueta la aplicación en un solo archivo HTML (funciona sin internet)
import * as esbuild from 'esbuild';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const raiz = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
// número de versión que se muestra en Ajustes: el de la app de escritorio (escritorio-tauri/src-tauri/tauri.conf.json),
// que también da nombre al instalador. Si esa carpeta no está, el de package.json.
const confTauri = path.join(raiz, 'escritorio-tauri/src-tauri/tauri.conf.json');
const VERSION_APP = JSON.parse(fs.readFileSync(fs.existsSync(confTauri) ? confTauri : path.join(raiz, 'package.json'), 'utf8')).version;
const r = await esbuild.build({
  entryPoints: [path.join(raiz, 'src/main.js')],
  loader: { '.png': 'dataurl' },
  bundle: true, format: 'iife', minify: true, target: 'es2020', write: false, legalComments: 'none',
  define: { EM3D_VERSION: JSON.stringify(VERSION_APP) },
  banner: { js: '/*! Espacio Molecular 3D · © 2026 Sebastián Ramírez · Todos los derechos reservados. Prohibida su reproducción, distribución o modificación sin autorización del autor. */' },
});
let js = r.outputFiles[0].text.replace(/<\/script/gi, '<\\/script');

const dirF = path.join(raiz, 'fuentes');
const fuentes = [600, 700, 800, 900].map(w => {
  const b = fs.readFileSync(path.join(dirF, `nunito-latin-${w}-normal.woff2`)).toString('base64');
  return `@font-face{font-family:'Nunito';font-style:normal;font-display:swap;font-weight:${w};src:url(data:font/woff2;base64,${b}) format('woff2');}`;
}).join('\n');

const plantilla = fs.readFileSync(path.join(raiz, 'src/plantilla.html'), 'utf8');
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
fs.writeFileSync(path.join(raiz, 'dist/Espacio_Molecular_3D.html'), local);

// Versión web instalable (GitHub Pages): manifiesto, íconos y un service worker para abrir sin barra del navegador y sin internet
const dirWeb = path.join(raiz, 'dist/web');
fs.rmSync(dirWeb, { recursive: true, force: true });
fs.mkdirSync(path.join(dirWeb, 'iconos'), { recursive: true });
const cabezaWeb = [
  '<link rel="manifest" href="manifest.webmanifest">',
  '<meta name="theme-color" content="#1443B0">',
  '<meta name="description" content="Simulador de química en 3D para Ciencias Naturales de 8.° básico. Funciona en el computador y en el celular, sin cuenta.">',
  '<link rel="apple-touch-icon" href="iconos/apple-touch-icon.png">',
  '<meta name="mobile-web-app-capable" content="yes">',
  '<meta name="apple-mobile-web-app-capable" content="yes">',
  '<meta name="apple-mobile-web-app-status-bar-style" content="default">',
  '<meta name="apple-mobile-web-app-title" content="Espacio Molecular">',
].join('\n');
const web = local.replace('<meta name="viewport"', cabezaWeb + '\n<meta name="viewport"');
fs.writeFileSync(path.join(dirWeb, 'index.html'), web);
const version = (await import('node:crypto')).createHash('sha256').update(web).digest('hex').slice(0, 12);
fs.writeFileSync(path.join(dirWeb, 'sw.js'), fs.readFileSync(path.join(raiz, 'web/sw.plantilla.js'), 'utf8').replace('__VERSION__', version));
fs.copyFileSync(path.join(raiz, 'web/manifest.webmanifest'), path.join(dirWeb, 'manifest.webmanifest'));
for (const f of fs.readdirSync(path.join(raiz, 'web/iconos'))) fs.copyFileSync(path.join(raiz, 'web/iconos', f), path.join(dirWeb, 'iconos', f));
fs.writeFileSync(path.join(dirWeb, 'version.json'), JSON.stringify({ version: VERSION }) + '\n');

// App de escritorio (Electron): la misma página, guardada dentro de la carpeta escritorio/app
const dirEsc = path.join(raiz, 'escritorio/app');
fs.mkdirSync(dirEsc, { recursive: true });
fs.writeFileSync(path.join(dirEsc, 'index.html'), local);
fs.copyFileSync(path.join(raiz, 'exe/icono.ico'), path.join(dirEsc, 'icono.ico'));
console.log('versión', VERSION, '· app', VERSION_APP);
console.log('listo', (local.length / 1024).toFixed(0) + ' KB', r.warnings.length ? r.warnings : '');
