// Imita el sitio publicado (GitHub Pages) en este computador, para probar la actualización sin internet.
// Solo escucha en 127.0.0.1 (nadie más puede entrar) y solo entrega archivos de la carpeta indicada.
//
//   node tools/servidor-local.mjs --carpeta=../dist/web --puerto=8765
//   node tools/servidor-local.mjs --carpeta=../dist/web --puerto=8765 --simular-version="2099-01-01 00:00:00"
//   node tools/servidor-local.mjs --carpeta=../dist/web --puerto=8765 --simular-app=9.9.9
//
// Con --simular-version, version.json e index.html dicen esa versión (como si se hubiera publicado una página más nueva).
// Con --simular-app, version.json dice que hay una versión oficial de la app más nueva (botón "Actualizar a vX.Y.Z").
// Los archivos de la carpeta nunca se modifican: el cambio es solo en lo que se entrega.
// La app se abre con:  $env:EM3D_WEB = "http://127.0.0.1:8765/"
import http from 'node:http';
import fs from 'node:fs';
import path from 'node:path';

const arg = Object.fromEntries(process.argv.slice(2).map((a) => { const m = a.match(/^--([^=]+)=(.*)$/); return m ? [m[1], m[2]] : [a, '']; }));
const carpeta = path.resolve(arg.carpeta || '../dist/web');
const puerto = Number(arg.puerto || 8765);
const simular = arg['simular-version'] || '';
const simularApp = arg['simular-app'] || '';
const tipos = { '.html': 'text/html; charset=utf-8', '.json': 'application/json', '.js': 'text/javascript', '.webmanifest': 'application/manifest+json', '.png': 'image/png', '.svg': 'image/svg+xml' };
const pedidos = [];

const servidor = http.createServer((req, res) => {
  const url = new URL(req.url, 'http://127.0.0.1');
  pedidos.push(`${new Date().toISOString()} ${req.method} ${url.pathname}${url.search}`);
  console.log(pedidos[pedidos.length - 1]);
  if (req.method !== 'GET') { res.writeHead(405).end(); return; }
  const rel = decodeURIComponent(url.pathname).replace(/^\/+/, '') || 'index.html';
  const archivo = path.resolve(carpeta, rel);
  if (!archivo.startsWith(carpeta + path.sep) || !fs.existsSync(archivo) || !fs.statSync(archivo).isFile()) { res.writeHead(404).end(); return; }
  let datos = fs.readFileSync(archivo);
  if ((simular || simularApp) && rel === 'version.json') {
    let info = {};
    try { info = JSON.parse(datos.toString('utf8')); } catch { /* version.json antiguo o roto: se arma de nuevo */ }
    if (simular) info.version = simular;
    if (simularApp) info.version_app = simularApp;
    datos = Buffer.from(JSON.stringify(info));
  }
  if (simular && rel === 'index.html') datos = Buffer.from(datos.toString('utf8').replace(/(<meta name="em3d-version" content=")[^"]+(">)/, `$1${simular}$2`));
  res.writeHead(200, { 'Content-Type': tipos[path.extname(archivo)] || 'application/octet-stream', 'Cache-Control': 'no-store' });
  res.end(datos);
});
servidor.listen(puerto, '127.0.0.1', () => console.log(`listo: http://127.0.0.1:${puerto}/ → ${carpeta}${simular ? ` (simulando ${simular})` : ''}${simularApp ? ` (simulando la app ${simularApp})` : ''}`));
