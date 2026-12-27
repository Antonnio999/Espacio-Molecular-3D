// Dibuja las imágenes del instalador NSIS con el ícono y los colores de Espacio Molecular 3D:
//   src-tauri/windows/lateral.bmp     164 × 314 (páginas de bienvenida y final: sidebarImage)
//   src-tauri/windows/encabezado.bmp  150 ×  57 (encabezado de las demás páginas: headerImage)
// NSIS pide BMP de 24 bits con esas medidas exactas. Se dibujan en Edge sin ventana (no aparece nada en la pantalla)
// a partir de exe/icono.svg, la fuente Nunito de la app y la paleta de la Tabla periódica, y se guarda una copia en
// PNG para revisarlas. Solo hay que volver a correrlo si cambia el diseño:
//   node tools/imagenes-instalador.mjs [--vista=verificacion\bloque1\instalador]
import { spawn, execFileSync } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';
import { pathToFileURL, fileURLToPath } from 'node:url';
import { Cdp, esperar } from './cdp.mjs';
import { leerPng } from './png.mjs';

const aqui = path.dirname(fileURLToPath(import.meta.url));
const tauri = path.resolve(aqui, '..'), raiz = path.resolve(tauri, '..');
const arg = Object.fromEntries(process.argv.slice(2).map((a) => { const m = a.match(/^--([^=]+)=(.*)$/); return m ? [m[1], m[2]] : [a.replace(/^--/, ''), 'si']; }));
const VISTA = arg.vista ? path.resolve(arg.vista) : null;
const { PALETA, TINTA } = await import(pathToFileURL(path.join(raiz, 'src/modos/paleta_tabla.js')).href);

const svg = fs.readFileSync(path.join(raiz, 'exe/icono.svg'), 'utf8');
const icono = `data:image/svg+xml;base64,${Buffer.from(svg).toString('base64')}`;
const fuente = (w) => `@font-face{font-family:'Nunito';font-weight:${w};src:url(${pathToFileURL(path.join(raiz, `fuentes/nunito-latin-${w}-normal.woff2`)).href}) format('woff2');}`;
// trocito de la tabla periódica con los colores de "Familia"
const S = PALETA.serie;
const casillas = [['Li', S['Metal alcalino']], ['Be', S['Metal alcalinotérreo']], ['B', S.Metaloide], ['C', S['No metal']], ['N', S['No metal']],
  ['Na', S['Metal alcalino']], ['Mg', S['Metal alcalinotérreo']], ['Al', S['Metal del bloque p']], ['Si', S.Metaloide], ['Cl', S['Halógeno']]];
// moléculas de fondo (círculos unidos), muy suaves
const red = [[18, 40, 7], [44, 22, 5], [146, 60, 6], [128, 88, 4], [150, 196, 5], [16, 206, 6], [34, 186, 4]];
const enlaces = [[0, 1], [2, 3], [4, 6], [5, 6]];
const html = `<!doctype html><html><head><meta charset="utf-8"><style>
${[700, 800, 900].map(fuente).join('\n')}
*{margin:0;padding:0;box-sizing:border-box} body{background:#fff;font-family:Nunito,sans-serif}
#lateral{position:absolute;left:0;top:0;width:164px;height:314px;overflow:hidden;background:linear-gradient(180deg,#3D85FF 0%,#2563EB 48%,#1443B0 100%)}
#lateral .brillo{position:absolute;left:-40px;top:-60px;width:244px;height:200px;background:radial-gradient(closest-side,rgba(255,255,255,0.22),rgba(255,255,255,0))}
#lateral img{position:absolute;left:30px;top:30px;width:104px;height:104px;filter:drop-shadow(0 6px 10px rgba(8,28,80,0.35))}
#lateral .nombre{position:absolute;left:0;right:0;top:146px;text-align:center;color:#fff;font-weight:900;font-size:20px;line-height:1.08;letter-spacing:0.2px;text-shadow:0 1px 2px rgba(8,28,80,0.3)}
#lateral .nombre b{color:#BFD7FF}
#lateral .lema{position:absolute;left:10px;right:10px;top:200px;text-align:center;color:rgba(255,255,255,0.86);font-weight:800;font-size:10.5px;line-height:1.25}
#lateral .tabla{position:absolute;left:14px;top:240px;display:grid;grid-template-columns:repeat(5,24px);gap:4px}
#lateral .tabla span{width:24px;height:24px;border-radius:5px;display:grid;place-items:center;font-weight:900;font-size:11px;color:${TINTA};box-shadow:0 2px 0 rgba(8,28,80,0.28)}
#encabezado{position:absolute;left:200px;top:0;width:150px;height:57px;overflow:hidden;background:#fff;display:flex;align-items:center;gap:7px;padding-left:7px}
#encabezado img{width:42px;height:42px}
#encabezado .nombre{font-weight:900;font-size:13.5px;line-height:1.05;color:${TINTA}}
#encabezado .nombre b{color:#1E6BFF}
</style></head><body>
<div id="lateral"><div class="brillo"></div>
<svg width="164" height="314" style="position:absolute;left:0;top:0">${enlaces.map(([a, b]) => `<line x1="${red[a][0]}" y1="${red[a][1]}" x2="${red[b][0]}" y2="${red[b][1]}" stroke="#fff" stroke-opacity="0.14" stroke-width="2.5"/>`).join('')}${red.map(([x, y, r]) => `<circle cx="${x}" cy="${y}" r="${r}" fill="#fff" fill-opacity="0.16"/>`).join('')}</svg>
<img src="${icono}" alt="">
<div class="nombre">Espacio<br>Molecular <b>3D</b></div>
<div class="lema">Simulador de química<br>Ciencias Naturales</div>
<div class="tabla">${casillas.map(([s, c]) => `<span style="background:${c}">${s}</span>`).join('')}</div>
</div>
<div id="encabezado"><img src="${icono}" alt=""><div class="nombre">Espacio<br>Molecular <b>3D</b></div></div>
</body></html>`;

const trabajo = path.join(tauri, 'verificacion', '.datos-medicion', 'imagenes-instalador');
fs.rmSync(trabajo, { recursive: true, force: true });
fs.mkdirSync(trabajo, { recursive: true });
const pagina = path.join(trabajo, 'diseno.html');
fs.writeFileSync(pagina, html);

/** Guarda { ancho, alto, rgba } como BMP de 24 bits (filas de abajo hacia arriba, cada una rellenada a 4 bytes). */
function escribirBmp(archivo, { ancho, alto, rgba }) {
  const fila = Math.ceil((ancho * 3) / 4) * 4, b = Buffer.alloc(54 + fila * alto);
  b.write('BM', 0, 'latin1'); b.writeUInt32LE(b.length, 2); b.writeUInt32LE(54, 10);
  b.writeUInt32LE(40, 14); b.writeInt32LE(ancho, 18); b.writeInt32LE(alto, 22); b.writeUInt16LE(1, 26); b.writeUInt16LE(24, 28);
  b.writeUInt32LE(0, 30); b.writeUInt32LE(fila * alto, 34); b.writeInt32LE(2835, 38); b.writeInt32LE(2835, 42);
  for (let y = 0; y < alto; y++) {
    const o = 54 + (alto - 1 - y) * fila;
    for (let x = 0; x < ancho; x++) { const i = 4 * (y * ancho + x); b[o + 3 * x] = rgba[i + 2]; b[o + 3 * x + 1] = rgba[i + 1]; b[o + 3 * x + 2] = rgba[i]; }
  }
  fs.writeFileSync(archivo, b);
}

const nav = ['C:\\Program Files (x86)\\Microsoft\\Edge\\Application\\msedge.exe', 'C:\\Program Files\\Microsoft\\Edge\\Application\\msedge.exe'].find((r) => fs.existsSync(r));
if (!nav) { console.error('No encontré Edge'); process.exit(2); }
const PUERTO = 9234;
const hijo = spawn(nav, ['--headless=new', `--remote-debugging-port=${PUERTO}`, `--user-data-dir=${path.join(trabajo, 'perfil')}`, '--window-size=400,400',
  '--no-first-run', '--no-default-browser-check', '--disable-extensions', '--mute-audio', '--hide-scrollbars', '--force-color-profile=srgb', pathToFileURL(pagina).href], { stdio: 'ignore' });
let c = null;
try {
  let ws = null;
  const fin = performance.now() + 30000;
  while (!ws && performance.now() < fin) {
    try { const p = (await (await fetch(`http://127.0.0.1:${PUERTO}/json/list`)).json()).find((t) => t.type === 'page' && t.url.startsWith('file:')); if (p) ws = p.webSocketDebuggerUrl; } catch { /* todavía no */ }
    if (!ws) await esperar(100);
  }
  if (!ws) throw new Error('No abrió Edge');
  c = await Cdp.conectar(ws);
  await c.enviar('Emulation.setDeviceMetricsOverride', { width: 400, height: 400, deviceScaleFactor: 1, mobile: false });
  await c.eval('document.fonts.ready.then(()=>Promise.all([...document.images].map(i=>i.decode()))).then(()=>true)');
  await esperar(300);
  for (const [id, x, ancho, alto, nombre] of [['lateral', 0, 164, 314, 'lateral'], ['encabezado', 200, 150, 57, 'encabezado']]) {
    const r = await c.enviar('Page.captureScreenshot', { format: 'png', clip: { x, y: 0, width: ancho, height: alto, scale: 1 } });
    const png = path.join(trabajo, `${nombre}.png`);
    fs.writeFileSync(png, Buffer.from(r.data, 'base64'));
    const img = leerPng(png);
    if (img.ancho !== ancho || img.alto !== alto) throw new Error(`${id}: salió de ${img.ancho}×${img.alto}, no de ${ancho}×${alto}`);
    escribirBmp(path.join(tauri, 'src-tauri', 'windows', `${nombre}.bmp`), img);
    if (VISTA) { fs.mkdirSync(VISTA, { recursive: true }); fs.copyFileSync(png, path.join(VISTA, `${nombre}.png`)); }
    console.log(`${nombre}.bmp ${ancho}×${alto} listo`);
  }
} finally {
  if (c) c.cerrar();
  try { execFileSync('taskkill', ['/PID', String(hijo.pid), '/T', '/F'], { stdio: 'ignore' }); } catch { /* ya cerrado */ }
}
