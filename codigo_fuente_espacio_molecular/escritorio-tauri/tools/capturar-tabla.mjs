// Capturas y números de la Tabla periódica 3D (colores de las casillas): sirve para comparar el antes y el después.
// Recorre todas las opciones de "Colorear por", cada relieve, los átomos a escala, una ficha abierta y las paletas
// de la app. En cada captura mide, sobre la imagen, el color real de la cara de arriba de cada casilla visible:
//   - contraste (WCAG) entre ese color y la tinta de los textos de la casilla,
//   - viveza (croma CIELAB promedio),
//   - qué tan distintas se ven las categorías entre sí (ΔE2000 mínimo entre dos categorías).
// Solo para verificación: no forma parte de la app ni del instalador.
//
// En un navegador sin ventana (no aparece nada en la pantalla), con el archivo suelto:
//   node tools/capturar-tabla.mjs --html=..\dist\Espacio_Molecular_3D.html --salida=verificacion\tabla\despues-navegador
// En la app de escritorio (compilación de medición; abre su ventana ~1 minuto, nunca la trae al frente):
//   node tools/capturar-tabla.mjs --exe=src-tauri\target\release\espacio-molecular-3d.exe --salida=verificacion\tabla\despues-tauri
// Opciones: --navegador=edge|chrome (edge por defecto) · --ancho=1366 --alto=768 · --temas=no
import { spawn, execFileSync } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';
import { pathToFileURL } from 'node:url';
import { Cdp, esperar, JS_VISIBLE, jsIr } from './cdp.mjs';
import { leerPng } from './png.mjs';

const arg = Object.fromEntries(process.argv.slice(2).map((a) => { const m = a.match(/^--([^=]+)=(.*)$/); return m ? [m[1], m[2]] : [a.replace(/^--/, ''), 'si']; }));
const HTML = arg.html ? path.resolve(arg.html) : null, EXE = arg.exe ? path.resolve(arg.exe) : null;
const SALIDA = arg.salida ? path.resolve(arg.salida) : null;
const ANCHO = Number(arg.ancho || 1920), ALTO = Number(arg.alto || 1080);
if ((!HTML || !fs.existsSync(HTML)) === (!EXE || !fs.existsSync(EXE)) || !SALIDA) {
  console.error('Uso: (--html=<archivo.html> | --exe=<.exe>) --salida=<carpeta> [--navegador=edge|chrome] [--ancho= --alto=] [--temas=no]');
  process.exit(2);
}
const permitida = path.resolve('verificacion', '.datos-medicion') + path.sep;
const DATOS = path.join(permitida, `tabla-${HTML ? 'navegador' : 'tauri'}`);
fs.rmSync(DATOS, { recursive: true, force: true });
fs.mkdirSync(DATOS, { recursive: true });
fs.mkdirSync(SALIDA, { recursive: true });

const NAVEGADORES = {
  edge: ['C:\\Program Files (x86)\\Microsoft\\Edge\\Application\\msedge.exe', 'C:\\Program Files\\Microsoft\\Edge\\Application\\msedge.exe'],
  chrome: ['C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe', path.join(process.env.LOCALAPPDATA || '', 'Google\\Chrome\\Application\\chrome.exe')],
};
let hijo, PUERTO;
if (HTML) {
  const nav = NAVEGADORES[arg.navegador || 'edge'].find((r) => fs.existsSync(r));
  if (!nav) { console.error('No encontré el navegador', arg.navegador || 'edge'); process.exit(2); }
  PUERTO = 9231;
  // sin ventana, perfil aparte (dentro de verificacion\.datos-medicion), con la tarjeta de video
  hijo = spawn(nav, ['--headless=new', `--remote-debugging-port=${PUERTO}`, `--user-data-dir=${DATOS}`, `--window-size=${ANCHO},${ALTO}`,
    '--no-first-run', '--no-default-browser-check', '--disable-extensions', '--mute-audio', '--ignore-gpu-blocklist', '--enable-gpu', '--hide-scrollbars',
    pathToFileURL(HTML).href], { stdio: 'ignore' });
} else {
  PUERTO = 9223;
  hijo = spawn(EXE, [], { stdio: 'ignore', env: { ...process.env, EM3D_DATOS: DATOS, EM3D_WEB: 'http://127.0.0.1:9/', EM3D_PUERTO_DEPURACION: String(PUERTO), EM3D_SIN_OCLUSION: 'CalculateNativeWinOcclusion' } });
}

/* ---------- colores ---------- */
const lin = (v) => { v /= 255; return v <= 0.04045 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4; };
const luminancia = ([r, g, b]) => 0.2126 * lin(r) + 0.7152 * lin(g) + 0.0722 * lin(b);
const contraste = (a, b) => { const x = luminancia(a), y = luminancia(b); return (Math.max(x, y) + 0.05) / (Math.min(x, y) + 0.05); };
function lab([r, g, b]) {
  const R = lin(r), G = lin(g), B = lin(b);
  const f = (t) => (t > 216 / 24389 ? Math.cbrt(t) : (24389 / 27 * t + 16) / 116);
  const x = f((0.4124 * R + 0.3576 * G + 0.1805 * B) / 0.95047), y = f(0.2126 * R + 0.7152 * G + 0.0722 * B), z = f((0.0193 * R + 0.1192 * G + 0.9505 * B) / 1.08883);
  return [116 * y - 16, 500 * (x - y), 200 * (y - z)];
}
function de2000(a, b) {
  const [L1, a1, b1] = a, [L2, a2, b2] = b, rad = Math.PI / 180;
  const C1 = Math.hypot(a1, b1), C2 = Math.hypot(a2, b2), Cm = (C1 + C2) / 2, G = 0.5 * (1 - Math.sqrt(Cm ** 7 / (Cm ** 7 + 25 ** 7)));
  const ap1 = (1 + G) * a1, ap2 = (1 + G) * a2, Cp1 = Math.hypot(ap1, b1), Cp2 = Math.hypot(ap2, b2);
  const hp = (x, y) => { if (!x && !y) return 0; const h = Math.atan2(y, x) / rad; return h < 0 ? h + 360 : h; };
  const hp1 = hp(ap1, b1), hp2 = hp(ap2, b2), dL = L2 - L1, dC = Cp2 - Cp1;
  let dh = 0; if (Cp1 * Cp2) { dh = hp2 - hp1; if (dh > 180) dh -= 360; else if (dh < -180) dh += 360; }
  const dH = 2 * Math.sqrt(Cp1 * Cp2) * Math.sin(dh * rad / 2), Lm = (L1 + L2) / 2, Cpm = (Cp1 + Cp2) / 2;
  let hm = hp1 + hp2; if (Cp1 * Cp2) hm = Math.abs(hp1 - hp2) <= 180 ? hm / 2 : (hm < 360 ? (hm + 360) / 2 : (hm - 360) / 2);
  const T = 1 - 0.17 * Math.cos((hm - 30) * rad) + 0.24 * Math.cos(2 * hm * rad) + 0.32 * Math.cos((3 * hm + 6) * rad) - 0.2 * Math.cos((4 * hm - 63) * rad);
  const SL = 1 + 0.015 * (Lm - 50) ** 2 / Math.sqrt(20 + (Lm - 50) ** 2), SC = 1 + 0.045 * Cpm, SH = 1 + 0.015 * Cpm * T;
  const RT = -2 * Math.sqrt(Cpm ** 7 / (Cpm ** 7 + 25 ** 7)) * Math.sin(60 * Math.exp(-(((hm - 275) / 25) ** 2)) * rad);
  return Math.sqrt((dL / SL) ** 2 + (dC / SC) ** 2 + (dH / SH) ** 2 + RT * (dC / SC) * (dH / SH));
}
const hex = (c) => '#' + c.map((v) => Math.round(v).toString(16).padStart(2, '0')).join('').toUpperCase();
const mediana = (xs) => { const o = [...xs].sort((a, b) => a - b); return o.length ? o[o.length >> 1] : null; };

/* ---------- dentro de la página ---------- */
// Punto de cada casilla visible donde no hay texto (esquina de arriba a la derecha de la tapa) y la tinta de sus textos
const JS_PUNTOS = `(()=>{
  const app=__em3d, T=app.THREE, cam=app.camera, r=app.renderer.domElement.getBoundingClientRect();
  const cuerpos=[], todos=[];
  app.scene.traverse(o=>{ if(o.isMesh&&o.visible){ todos.push(o); if(o.userData.el&&o.material&&o.material.isMeshStandardMaterial) cuerpos.push(o);} });
  const rc=new T.Raycaster(), res=[];
  // relieve elegido: las casillas sin dato quedan grises y bajas (no cuentan para comparar categorías)
  const rel=([...document.querySelectorAll('.segb[aria-pressed="true"]')].map(b=>b.dataset.v).find(v=>['rc','en','ae','ie','m','d'].includes(v)))||null;
  for (const c of cuerpos) {
    const e=c.userData.el; if(!e) continue;
    const p=new T.Vector3(c.position.x+0.34, c.position.y+c.scale.y+0.002, c.position.z-0.34);
    const q=p.clone().project(cam); if (q.z>1||Math.abs(q.x)>0.98||Math.abs(q.y)>0.98) continue;
    rc.setFromCamera(new T.Vector2(q.x,q.y), cam);
    const hit=rc.intersectObjects(todos,false)[0];
    if(!hit||hit.object.userData.el!==e) continue;
    res.push({ s:e.s, sinDato: !!rel && (e[rel]===null||e[rel]===undefined), serie:e.serie, est:e.est, b:e.b, clase:e.clase, x:r.left+(q.x+1)/2*r.width, y:r.top+(1-q.y)/2*r.height,
      tinta: c.userData.tinta || null });
  }
  return res;
})()`;
const jsBoton = (sel) => `(()=>{const b=[...document.querySelectorAll(${JSON.stringify(sel)})].find(x=>x.offsetParent!==null); if(!b) return false; b.click(); return true;})()`;
const jsBotonTexto = (sel, t) => `(()=>{const b=[...document.querySelectorAll(${JSON.stringify(sel)})].find(x=>x.offsetParent!==null&&x.textContent.trim().startsWith(${JSON.stringify(t)})); if(!b) return false; b.click(); return true;})()`;
const jsTema = (nombre) => `(async()=>{
  document.getElementById('btnAjustes').click(); await new Promise(z=>setTimeout(z,400));
  const b=[...document.querySelectorAll('.tema-b')].find(x=>x.querySelector('b')?.textContent.trim()===${JSON.stringify(nombre)});
  if(!b) throw new Error('no encontré la paleta ${nombre}');
  b.click(); await new Promise(z=>setTimeout(z,600));
  document.getElementById('cerrarAjustes').click(); return true;})()`;

const res = { origen: HTML || EXE, ventana: `${ANCHO}x${ALTO}`, fecha: new Date().toISOString(), capturas: [], errores: [] };
let c = null, actual = 'arranque';
async function medir(archivo, por) {
  await esperar(1600); // que terminen de subir o bajar las casillas
  const puntos = await c.eval(JS_PUNTOS);
  await c.captura(path.join(SALIDA, archivo));
  const img = leerPng(path.join(SALIDA, archivo));
  const escala = img.ancho / (await c.eval('innerWidth'));
  const muestras = [];
  for (const p of puntos) {
    const cx = Math.round(p.x * escala), cy = Math.round(p.y * escala), t = [0, 0, 0];
    let n = 0;
    for (let dy = -1; dy <= 1; dy++) for (let dx = -1; dx <= 1; dx++) {
      const x = cx + dx, y = cy + dy; if (x < 0 || y < 0 || x >= img.ancho || y >= img.alto) continue;
      const i = 4 * (y * img.ancho + x); t[0] += img.rgba[i]; t[1] += img.rgba[i + 1]; t[2] += img.rgba[i + 2]; n++;
    }
    if (!n) continue;
    const col = t.map((v) => v / n), tinta = p.tinta ? [1, 3, 5].map((k) => parseInt(p.tinta.slice(k, k + 2), 16)) : [0x17, 0x20, 0x2E];
    muestras.push({ ...p, col, con: contraste(col, tinta), lab: lab(col) });
  }
  const fila = { archivo, casillasMedidas: muestras.length };
  if (muestras.length) {
    const cons = muestras.map((m) => m.con), peor = muestras.reduce((a, b) => (b.con < a.con ? b : a));
    fila.contrasteMin = +peor.con.toFixed(2); fila.contrastePeor = `${peor.s} ${hex(peor.col)}`;
    fila.contrasteMediana = +mediana(cons).toFixed(2);
    fila.casillasBajo45 = muestras.filter((m) => m.con < 4.5).map((m) => m.s);
    fila.cromaPromedio = +(muestras.reduce((s, m) => s + Math.hypot(m.lab[1], m.lab[2]), 0) / muestras.length).toFixed(1);
  }
  if (por && muestras.length) { // color típico de cada categoría y la pareja de categorías que más se parecen
    const cats = {};
    for (const m of muestras) if (!m.sinDato) (cats[m[por]] ||= []).push(m);
    const tipico = Object.fromEntries(Object.entries(cats).map(([k, ms]) => {
      const L = ms.map((m) => m.lab); return [k, [0, 1, 2].map((i) => mediana(L.map((l) => l[i])))];
    }));
    const col = Object.fromEntries(Object.entries(cats).map(([k, ms]) => [k, hex([0, 1, 2].map((i) => mediana(ms.map((m) => m.col[i]))))]));
    let min = Infinity, par = null; const ks = Object.keys(tipico);
    for (let i = 0; i < ks.length; i++) for (let j = i + 1; j < ks.length; j++) { const d = de2000(tipico[ks[i]], tipico[ks[j]]); if (d < min) { min = d; par = `${ks[i]} / ${ks[j]}`; } }
    fila.categorias = col;
    if (ks.length > 1) { fila.deltaEMin = +min.toFixed(1); fila.parecidas = par; }
  }
  res.capturas.push(fila);
  console.log(archivo, JSON.stringify({ c: fila.contrasteMin, med: fila.contrasteMediana, croma: fila.cromaPromedio, dE: fila.deltaEMin, par: fila.parecidas, n: fila.casillasMedidas }));
}

try {
  let ws = null;
  const fin = performance.now() + 60000;
  while (!ws && performance.now() < fin) {
    try {
      const lista = await (await fetch(`http://127.0.0.1:${PUERTO}/json/list`)).json();
      const p = lista.find((t) => t.type === 'page' && (HTML ? t.url.startsWith('file:') : /index\.html/.test(t.url)));
      if (p) ws = p.webSocketDebuggerUrl;
    } catch { /* todavía no abre el puerto */ }
    if (!ws) await esperar(100);
  }
  if (!ws) throw new Error('No apareció la página en el puerto de depuración');
  c = await Cdp.conectar(ws);
  c.on('Runtime.exceptionThrown', (e) => res.errores.push({ en: actual, tipo: 'excepción', texto: (e.exceptionDetails.exception?.description || e.exceptionDetails.text || '').slice(0, 300) }));
  c.on('Runtime.consoleAPICalled', (e) => { if (['error', 'warning', 'assert'].includes(e.type)) res.errores.push({ en: actual, tipo: e.type, texto: e.args.map((a) => a.value ?? a.description ?? '').join(' ').slice(0, 300) }); });
  c.on('Log.entryAdded', (e) => { if (['error', 'warning'].includes(e.entry.level)) res.errores.push({ en: actual, tipo: `log-${e.entry.level}`, texto: `${e.entry.text} ${e.entry.url || ''}`.slice(0, 300) }); });
  await c.enviar('Runtime.enable');
  await c.enviar('Log.enable');
  if (HTML) await c.enviar('Emulation.setDeviceMetricsOverride', { width: ANCHO, height: ALTO, deviceScaleFactor: 1, mobile: false });
  while (!(await c.eval(JS_VISIBLE).catch(() => false))) await esperar(50);
  await esperar(1500);
  res.tarjeta = await c.eval('({gpu:__em3d.gpu, sinTarjeta:__em3d.sinTarjeta, ventana:innerWidth+"x"+innerHeight, version:(document.body.innerText.match(/versión [0-9.]+/)||[null])[0]})');
  console.log('tarjeta:', JSON.stringify(res.tarjeta));
  await c.eval(`(()=>{__em3d.calidad.poner('alta'); return true;})()`);
  actual = 'tabla';
  await c.eval(jsIr('Tabla periódica', 'Tabla periódica 3D'));
  const COLOR = [['serie', '01-familia', 'serie'], ['est', '02-estado', 'est'], ['b', '03-bloque', 'b'], ['clase', '04-metal-no-metal', 'clase'], ['valor', '05-propiedad', null]];
  for (const [v, nombre, por] of COLOR) {
    actual = nombre;
    if (!(await c.eval(jsBoton(`.segb[data-v="${v}"]`)))) { if (v !== 'valor') console.log('  no encontré la opción', v); continue; }
    await medir(`${nombre}.png`, por);
  }
  await c.eval(jsBoton('.segb[data-v="serie"]'));
  const RELIEVE = [['rc', '10-radio-atomico'], ['en', '11-electronegatividad'], ['ae', '12-afinidad-electronica'], ['ie', '13-energia-de-ionizacion'], ['m', '14-masa-atomica'], ['d', '15-densidad']];
  for (const [v, nombre] of RELIEVE) {
    actual = nombre;
    if (!(await c.eval(jsBoton(`.segb[data-v="${v}"]`)))) { console.log('  no encontré el relieve', v); continue; }
    await medir(`${nombre}.png`, null);
  }
  actual = '16-relieve-con-familia';
  await c.eval(jsBoton('.segb[data-v="en"]')); await c.eval(jsBoton('.segb[data-v="serie"]'));
  await medir('16-electronegatividad-con-familia.png', 'serie');
  await c.eval(jsBoton('.segb[data-v="ninguna"]')); await c.eval(jsBoton('.segb[data-v="serie"]'));
  actual = '20-atomos-a-escala';
  await c.eval(jsBotonTexto('.interr', 'Mostrar átomos a escala'));
  await medir('20-atomos-a-escala.png', 'serie');
  await c.eval(jsBotonTexto('.interr', 'Mostrar átomos a escala'));
  actual = '21-ficha';
  await c.eval(`(()=>{const b=document.getElementById('buscarEl'); b.value='Fe'; b.dispatchEvent(new Event('input')); return true;})()`);
  await esperar(1200);
  await medir('21-ficha-hierro.png', null);
  await c.eval(`(()=>{const b=document.getElementById('buscarEl'); b.value=''; return true;})()`);
  if (arg.temas !== 'no') {
    for (const [nombre, archivo] of [['Noche', '30-paleta-noche'], ['Pizarra', '31-paleta-pizarra'], ['Papel', '32-paleta-papel'], ['Alto contraste', '33-paleta-alto-contraste'], ['Colores seguros', '34-paleta-colores-seguros']]) {
      actual = archivo;
      await c.eval(jsTema(nombre));
      await esperar(1500);
      await medir(`${archivo}.png`, 'serie');
      if (nombre === 'Colores seguros') {
        await c.eval(jsBoton('.segb[data-v="en"]'));
        await medir('35-paleta-colores-seguros-electronegatividad.png', null);
        await c.eval(jsBoton('.segb[data-v="ninguna"]')); await c.eval(jsBoton('.segb[data-v="serie"]'));
      }
    }
    await c.eval(jsTema('Laboratorio claro'));
  }
} finally {
  if (c) c.cerrar();
  try { execFileSync('taskkill', ['/PID', String(hijo.pid), '/T', '/F'], { stdio: 'ignore' }); } catch { /* ya cerrado */ }
}
fs.writeFileSync(path.join(SALIDA, 'resultados.json'), JSON.stringify(res, null, 2));
console.log(`${res.capturas.length} capturas · ${res.errores.length} errores o avisos en la consola`);
res.errores.slice(0, 10).forEach((e) => console.log('  consola:', JSON.stringify(e)));
