// Bloque 1: hojas "antes | después" de la Tabla periódica 3D (salidas de capturar-tabla.mjs) y un resumen con los números.
//   node tools/comparar-tabla.mjs --antes=verificacion\tabla\antes --despues=verificacion\tabla\despues --salida=verificacion\tabla
// Arma cada hoja en Edge sin ventana (no aparece nada en la pantalla): a la izquierda antes, a la derecha después,
// con el contraste mínimo de la tinta, el colorido (croma) y la diferencia entre las categorías más parecidas (ΔE2000).
// Solo para verificación.
import { spawn, execFileSync } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';
import { pathToFileURL, fileURLToPath } from 'node:url';
import { Cdp, esperar } from './cdp.mjs';

const arg = Object.fromEntries(process.argv.slice(2).map((a) => { const m = a.match(/^--([^=]+)=(.*)$/); return m ? [m[1], m[2]] : [a, '']; }));
if (!arg.antes || !arg.despues || !arg.salida) { console.error('Uso: --antes=<carpeta> --despues=<carpeta> --salida=<carpeta>'); process.exit(2); }
const A = path.resolve(arg.antes), D = path.resolve(arg.despues), SALIDA = path.resolve(arg.salida);
const ra = JSON.parse(fs.readFileSync(path.join(A, 'resultados.json'), 'utf8'));
const rd = JSON.parse(fs.readFileSync(path.join(D, 'resultados.json'), 'utf8'));
const fila = (r, archivo) => r.capturas.find((x) => x.archivo === archivo) || null;
const HOJAS = path.join(SALIDA, 'comparacion');
fs.rmSync(HOJAS, { recursive: true, force: true });
fs.mkdirSync(HOJAS, { recursive: true });

const NOMBRES = {
  '01-familia': 'Colorear por familia', '02-estado': 'Colorear por estado a 25 °C', '03-bloque': 'Colorear por bloque',
  '04-metal-no-metal': 'Colorear por metal o no metal', '05-propiedad': 'Colorear por propiedad (nuevo)',
  '10-radio-atomico': 'Relieve: radio atómico', '11-electronegatividad': 'Relieve: electronegatividad',
  '12-afinidad-electronica': 'Relieve: afinidad electrónica', '13-energia-de-ionizacion': 'Relieve: energía de ionización',
  '14-masa-atomica': 'Relieve: masa atómica', '15-densidad': 'Relieve: densidad',
  '16-electronegatividad-con-familia': 'Relieve de electronegatividad con colores por familia', '20-atomos-a-escala': 'Átomos a escala',
  '21-ficha-hierro': 'Ficha del hierro', '30-paleta-noche': 'Paleta Noche', '31-paleta-pizarra': 'Paleta Pizarra',
  '32-paleta-papel': 'Paleta Papel', '33-paleta-alto-contraste': 'Paleta Alto contraste', '34-paleta-colores-seguros': 'Paleta Colores seguros',
  '35-paleta-colores-seguros-electronegatividad': 'Colores seguros con relieve de electronegatividad',
};
const dato = (f) => (f ? [
  `contraste mínimo ${String(f.contrasteMin).replace('.', ',')}:1`,
  `colorido (croma) ${String(f.cromaPromedio).replace('.', ',')}`,
  f.deltaEMin !== undefined ? `categorías más parecidas: ΔE ${String(f.deltaEMin).replace('.', ',')} (${f.parecidas})` : null,
].filter(Boolean).join(' · ') : 'esta opción no existía');
const esc = (t) => String(t).replace(/&/g, '&amp;').replace(/</g, '&lt;');

const archivos = rd.capturas.map((x) => x.archivo).filter((f) => fs.existsSync(path.join(D, f)));
const nav = ['C:\\Program Files (x86)\\Microsoft\\Edge\\Application\\msedge.exe', 'C:\\Program Files\\Microsoft\\Edge\\Application\\msedge.exe'].find((r) => fs.existsSync(r));
if (!nav) { console.error('No encontré Edge'); process.exit(2); }
const trabajo = path.join(path.dirname(fileURLToPath(import.meta.url)), '..', 'verificacion', '.datos-medicion', 'comparar-tabla');
fs.rmSync(trabajo, { recursive: true, force: true });
fs.mkdirSync(trabajo, { recursive: true });

const PUERTO = 9236, ANCHO = 1940;
const hijo = spawn(nav, ['--headless=new', `--remote-debugging-port=${PUERTO}`, `--user-data-dir=${path.join(trabajo, 'perfil')}`, '--no-first-run',
  '--no-default-browser-check', '--disable-extensions', '--mute-audio', '--hide-scrollbars', '--force-color-profile=srgb', '--allow-file-access-from-files', 'about:blank'], { stdio: 'ignore' });
let c = null;
try {
  let ws = null;
  const fin = performance.now() + 30000;
  while (!ws && performance.now() < fin) {
    try { const p = (await (await fetch(`http://127.0.0.1:${PUERTO}/json/list`)).json()).find((t) => t.type === 'page'); if (p) ws = p.webSocketDebuggerUrl; } catch { /* todavía no */ }
    if (!ws) await esperar(100);
  }
  if (!ws) throw new Error('No abrió Edge');
  c = await Cdp.conectar(ws);
  await c.enviar('Page.enable');
  for (const archivo of archivos) {
    const base = archivo.replace(/\.png$/, ''), fa = fila(ra, archivo), fd = fila(rd, archivo);
    const img = (dir) => (fs.existsSync(path.join(dir, archivo)) ? `<img src="${pathToFileURL(path.join(dir, archivo)).href}">` : '<div class="vacio">Esta opción no existía</div>');
    const html = `<!doctype html><meta charset="utf-8"><style>
      body{margin:0;background:#E9EDF3;font-family:Nunito,'Segoe UI',sans-serif;color:#17202E;width:${ANCHO}px}
      h1{margin:0;padding:14px 20px 4px;font-size:26px;font-weight:900} .col{display:inline-block;vertical-align:top;width:950px;margin:8px 0 14px 13px}
      h2{margin:0 0 4px;font-size:20px;font-weight:900} p{margin:0 0 8px;font-size:15px;font-weight:700;color:#4A5568;min-height:20px}
      img{width:950px;height:534px;display:block;border-radius:8px;box-shadow:0 2px 6px rgba(0,0,0,.18)}
      .vacio{width:950px;height:534px;display:grid;place-items:center;background:#fff;border-radius:8px;font-size:22px;font-weight:800;color:#8A94A6}
      </style><h1>${esc(NOMBRES[base] || base)}</h1>
      <div class="col"><h2>Antes</h2><p>${esc(dato(fa))}</p>${img(A)}</div><div class="col"><h2>Después</h2><p>${esc(dato(fd))}</p>${img(D)}</div>`;
    const pagina = path.join(trabajo, `${base}.html`);
    fs.writeFileSync(pagina, html);
    await c.enviar('Emulation.setDeviceMetricsOverride', { width: ANCHO, height: 680, deviceScaleFactor: 1, mobile: false });
    await c.enviar('Page.navigate', { url: pathToFileURL(pagina).href });
    await esperar(300);
    await c.eval('Promise.all([...document.images].map(i=>i.decode().catch(()=>null))).then(()=>true)');
    const alto = await c.eval('Math.ceil(document.documentElement.scrollHeight)');
    const r = await c.enviar('Page.captureScreenshot', { format: 'png', clip: { x: 0, y: 0, width: ANCHO, height: alto, scale: 1 } });
    fs.writeFileSync(path.join(HOJAS, archivo), Buffer.from(r.data, 'base64'));
  }
} finally {
  if (c) c.cerrar();
  try { execFileSync('taskkill', ['/PID', String(hijo.pid), '/T', '/F'], { stdio: 'ignore' }); } catch { /* ya cerrado */ }
}

// resumen con los números
const n = (v) => (v === undefined || v === null ? '—' : String(v).replace('.', ','));
const lineas = [
  '# Tabla periódica 3D: antes y después (Bloque 1)', '',
  'Capturas en Edge sin ventana, 1920×1080, con la misma tarjeta de video (AMD Radeon integrada) y la calidad "alta".',
  'Se mide el color real que queda en pantalla en la cara de arriba de cada casilla visible (no el color del código).', '',
  '- **Contraste mínimo**: entre la casilla y su texto (símbolo, número y nombre). Mínimo pedido: 4,5:1 (WCAG AA).',
  '- **Colorido (croma)**: 0 es gris; sobre 40 es un color vivo.',
  '- **ΔE2000 mínimo**: diferencia entre las dos categorías más parecidas. Bajo 3 casi no se distinguen; sobre 10 se ven claramente distintas.', '',
  `Hojas lado a lado: \`comparacion\\\` (antes a la izquierda, después a la derecha). Capturas sueltas: \`antes\\\` y \`despues\\\`.`, '',
  '| Vista | Contraste mín. antes | después | Croma antes | después | ΔE mín. antes | después |', '|---|---|---|---|---|---|---|',
  ...archivos.map((f) => { const a = fila(ra, f) || {}, d = fila(rd, f) || {}; return `| ${NOMBRES[f.replace(/\.png$/, '')] || f} | ${n(a.contrasteMin)} | ${n(d.contrasteMin)} | ${n(a.cromaPromedio)} | ${n(d.cromaPromedio)} | ${n(a.deltaEMin)} | ${n(d.deltaEMin)} |`; }),
  '', `Errores o avisos en la consola: antes ${ra.errores.length}, después ${rd.errores.length}.`, '',
];
fs.writeFileSync(path.join(SALIDA, 'RESUMEN.md'), lineas.join('\n'));
console.log(`${archivos.length} hojas en ${HOJAS}`);
