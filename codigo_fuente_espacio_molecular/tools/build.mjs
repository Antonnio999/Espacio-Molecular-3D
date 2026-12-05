// Empaqueta la aplicación en un solo archivo HTML (funciona sin internet)
import * as esbuild from 'esbuild';
import fs from 'node:fs';
import path from 'node:path';

const raiz = path.resolve(path.dirname(new URL(import.meta.url).pathname), '..');
const r = await esbuild.build({
  entryPoints: [path.join(raiz, 'src/main.js')],
  loader: { '.png': 'dataurl' },
  bundle: true, format: 'iife', minify: true, target: 'es2020', write: false, legalComments: 'none',
  banner: { js: '/*! Espacio Molecular 3D · © 2026 Sebastián Ramírez · Todos los derechos reservados. Prohibida su reproducción, distribución o modificación sin autorización del autor. */' },
});
let js = r.outputFiles[0].text.replace(/<\/script/gi, '<\\/script');

const dirF = path.join(raiz, 'fuentes');
const fuentes = [600, 700, 800, 900].map(w => {
  const b = fs.readFileSync(path.join(dirF, `nunito-latin-${w}-normal.woff2`)).toString('base64');
  return `@font-face{font-family:'Nunito';font-style:normal;font-display:swap;font-weight:${w};src:url(data:font/woff2;base64,${b}) format('woff2');}`;
}).join('\n');

const plantilla = fs.readFileSync(path.join(raiz, 'src/plantilla.html'), 'utf8');
const pagina = plantilla.replace('/*FUENTES*/', () => fuentes).replace('/*APP*/', () => js);
fs.mkdirSync(path.join(raiz, 'dist'), { recursive: true });
fs.writeFileSync(path.join(raiz, 'dist/artefacto.html'), pagina);

const finCabeza = pagina.indexOf('</style>') + '</style>'.length;
const cabeza = pagina.slice(0, finCabeza);
const cuerpo = pagina.slice(finCabeza);
const local = `<!doctype html>\n<html lang="es">\n<head>\n<meta charset="utf-8">\n<meta name="viewport" content="width=device-width, initial-scale=1, viewport-fit=cover">\n${cabeza}\n</head>\n<body>${cuerpo}\n</body>\n</html>\n`;
fs.writeFileSync(path.join(raiz, 'dist/Espacio_Molecular_3D.html'), local);
console.log('listo', (local.length / 1024).toFixed(0) + ' KB', r.warnings.length ? r.warnings : '');
