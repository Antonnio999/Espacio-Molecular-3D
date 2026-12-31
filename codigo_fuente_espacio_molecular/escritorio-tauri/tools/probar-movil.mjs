// La app en un teléfono (1.7.0): pantalla densa, dedos de verdad (Input.dispatchTouchEvent) y Edge sin ventana, siempre en silencio.
//
//   node tools/probar-movil.mjs --partes=medidas,capturas                     cuánto queda libre para el 3D y una imagen de cada sección
//   node tools/probar-movil.mjs --archivo="../../Espacio Molecular 3D versión 1.6.0.html" --etapa=antes --partes=capturas
//   node tools/probar-movil.mjs --equipos=iphone,android,grande,acostado --partes=nitidez,hojas,toques,fugas
//
// Equipos: iphone 390×844 (×3) · iphone2 390×844 (×2) · grande 430×932 (×3) · android 360×800 (×3) · acostado 844×390 (×3).
// Informe y capturas en verificacion\<salida>\ (fuera de git). Sale con código 1 si algo falla.
import fs from 'node:fs';
import path from 'node:path';
import { esperar } from './cdp.mjs';
import { abrirEdge, SECCIONES, JS_SOLAPES, JS_MEDIR, parteDe } from './edge.mjs';

const AQUI = path.resolve(import.meta.dirname, '..'), FUENTE = path.resolve(AQUI, '..');
const arg = (n, d) => { const a = process.argv.find((x) => x.startsWith(`--${n}=`)); return a ? a.slice(n.length + 3) : d; };
const SALIDA = path.join(AQUI, 'verificacion', arg('salida', 'movil')), ETAPA = arg('etapa', 'despues');
const PAGINA = path.resolve(FUENTE, arg('archivo', 'dist/Espacio_Molecular_3D.html'));
const IPHONE = { userAgent: 'Mozilla/5.0 (iPhone; CPU iPhone OS 18_3 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/18.3 Mobile/15E148 Safari/604.1', platform: 'iPhone' };
const ANDROID = { userAgent: 'Mozilla/5.0 (Linux; Android 15; Pixel 9) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0.0.0 Mobile Safari/537.36', platform: 'Linux armv81' };
const EQUIPOS = {
  iphone: { t: [390, 844], dpr: 3, agente: IPHONE }, iphone2: { t: [390, 844], dpr: 2, agente: IPHONE }, grande: { t: [430, 932], dpr: 3, agente: ANDROID },
  android: { t: [360, 800], dpr: 3, agente: ANDROID }, acostado: { t: [844, 390], dpr: 3, agente: ANDROID }, acostadoi: { t: [844, 390], dpr: 3, agente: IPHONE },
};
const CUALES = arg('equipos', 'iphone,grande,android,acostado').split(',');
for (const e of CUALES) if (!EQUIPOS[e]) { console.error(`No existe el equipo «${e}»`); process.exit(2); }
let cual, EQ, W, H, NOMBRE;
const PARTES = arg('partes', 'medidas').split(',');
const TODAS = arg('solo', 'enlace-formacion,libre,reacciones');
const SECS = TODAS === 'todas' ? parteDe(SECCIONES.filter((s) => !s.startsWith('inicio')), arg('parte', '')) : TODAS.split(',');
fs.mkdirSync(SALIDA, { recursive: true });
const informe = []; let fallas = 0;
const log = (s) => { console.log(s); informe.push(s); };
const ver = (ok, s) => { if (ok) log(`  ✓ ${s}`); else { fallas++; log(`  FALLA: ${s}`); } return !!ok; };

const nav = await abrirEdge({ aqui: AQUI, pagina: PAGINA, puerto: Number(arg('puerto', '9338')), prefijo: 'movil', tactil: true });
const { c, errores, tam, ir, quieta, terminar } = nav, js = (x) => c.eval(x);

/* ---------- dedos ---------- */
const dedo = (type, ...p) => c.enviar('Input.dispatchTouchEvent', { type, touchPoints: p.map(([x, y], id) => ({ x, y, id, radiusX: 8, radiusY: 8, force: 0.6 })) });
async function tocar(x, y, ms = 60) { await dedo('touchStart', [x, y]); await esperar(ms); await dedo('touchEnd'); await esperar(380); }
async function arrastrar(a, b, pasos = 12, ms = 16) {
  await dedo('touchStart', a);
  for (let i = 1; i <= pasos; i++) { await dedo('touchMove', [a[0] + (b[0] - a[0]) * i / pasos, a[1] + (b[1] - a[1]) * i / pasos]); await esperar(ms); }
  await dedo('touchEnd'); await esperar(420);
}
async function pellizcar([x, y], de, a, pasos = 12) {
  const p = (r) => [[x - r, y], [x + r, y]];
  await dedo('touchStart', p(de)[0]); await esperar(20); await dedo('touchStart', ...p(de));
  for (let i = 1; i <= pasos; i++) { await dedo('touchMove', ...p(de + (a - de) * i / pasos)); await esperar(16); }
  await dedo('touchEnd', p(a)[0]); await esperar(20); await dedo('touchEnd'); await esperar(420);
}
const medio = (sel) => js(`(()=>{const e=[...document.querySelectorAll(${JSON.stringify(sel)})].find(e=>e.getClientRects().length&&getComputedStyle(e).visibility!=='hidden');if(!e)return null;const r=e.getBoundingClientRect(),x=r.left+r.width/2,y=r.top+r.height/2,a=document.elementFromPoint(x,y);return {x,y,w:r.width,h:r.height,top:r.top,bottom:r.bottom,libre:!!a&&(a===e||e.contains(a))}})()`);
async function apretar(sel) { const p = await medio(sel); if (!p) throw new Error(`No está a la vista: ${sel}`); if (!p.libre) throw new Error(`Algo tapa: ${sel}`); await tocar(p.x, p.y); return p; }

/* ---------- cuánto queda para el 3D ---------- */
// La franja más alta de la pantalla sin nada de la interfaz encima (una fila cuenta como libre si está tapada en menos de un 12 %)
const JS_FRANJA = JS_MEDIR().replace(/const por=[\s\S]*$/, `let mejor=[0,0],ini=-1;
  for(let y=0;y<=ch;y++){let n=0;if(y<ch)for(let x=0;x<cw;x++)n+=g[y*cw+x];const libre=y<ch&&n/cw<0.12;if(libre&&ini<0)ini=y;if(!libre&&ini>=0){if(y-ini>mejor[1]-mejor[0])mejor=[ini,y];ini=-1;}}
  return {alto:Math.round(1000*Math.min(H,(mejor[1]-mejor[0])*P)/H)/10,y0:mejor[0]*P,y1:Math.min(H,mejor[1]*P),area:Math.round(1000*(1-g.reduce((a,b)=>a+b,0)/g.length))/10};
})()`);
const foto = async (n) => { await c.captura(path.join(SALIDA, `${ETAPA}-${n}-${NOMBRE}.png`)); };
// la sección abierta, con la cámara en su lugar y los textos ya afinados
const lista = async (s, ms = 350) => { await ir(s, ms); await quieta(2500, 450); };

const PARTE = {
  async capturas() { for (const s of SECS) { await lista(s); await foto(s); } },
  async medidas() {
    const tabla = [];
    for (const s of SECS) {
      await lista(s);
      const m = await js(JS_FRANJA), sol = await js(JS_SOLAPES);
      tabla.push([s, m.alto, m.area]);
      log(`  ${s.padEnd(28)} alto libre ${String(m.alto).padStart(5)} %   área libre ${String(m.area).padStart(5)} %${sol.length ? `   SOLAPES: ${sol.join(' · ')}` : ''}`);
      if (sol.length) fallas++;
      if (process.argv.includes('--fotos')) await foto(s);
    }
    fs.writeFileSync(path.join(SALIDA, `medidas-${ETAPA}-${NOMBRE}.json`), JSON.stringify(tabla));
  },
};

/* ---------- Bloque 1: nitidez ---------- */
// el metano de la captura que mandó la persona, ya unido
const metano = async () => { await lista('enlace-formacion'); await js(`__em3d.carrusel.elegir('CH₄')`); await esperar(3800); await quieta(1500, 300); };
const JS_LIENZO = `(()=>{const a=__em3d,g=a.renderer.getContext(),c=a.renderer.domElement,L=document.getElementById('lienzo');return {razon:a.renderer.getPixelRatio(),max:a.calidad.max,min:a.calidad.min,suave:g.getContextAttributes().antialias,muestras:g.getParameter(g.SAMPLES),w:c.width,h:c.height,cw:L.clientWidth,ch:L.clientHeight,geo:a.renderer.info.memory.geometries,tex:a.renderer.info.memory.textures,prog:a.renderer.info.programs.length}})()`;
const calza = (l) => Math.abs(l.w - l.cw * l.razon) <= 1 && Math.abs(l.h - l.ch * l.razon) <= 1;
PARTE.fotos = async () => { await metano(); await foto('metano'); for (const s of ['libre', 'experimentos-electrica', 'reacciones']) { await lista(s); await foto(s); } };
PARTE.nitidez = async () => {
  await metano();
  const l = await js(JS_LIENZO), espera = Math.min(EQ.dpr, EQ.agente === IPHONE ? 2 : 2.5);
  ver(Math.abs(l.max - espera) < 0.02 && l.razon >= 1.5, `nitidez ${l.razon} (tope ${l.max}, piso ${l.min}) en una pantalla ×${EQ.dpr}`);
  ver(l.suave && l.muestras >= 4, `bordes suavizados con ${l.muestras} muestras`);
  ver(calza(l), `el lienzo mide justo lo que se ve: ${l.w}×${l.h} para ${l.cw}×${l.ch}`);
  log(`  memoria del dibujo: ${(l.w * l.h * (4 + 4 * 8) / 1048576).toFixed(0)} MB (imagen y ${l.muestras} muestras con profundidad) · ${l.geo} formas · ${l.tex} texturas`);
  // cuánto demora un cuadro, esperando de verdad a la tarjeta de video
  const ms = await js(`(async()=>{const a=__em3d,g=a.renderer.getContext(),px=new Uint8Array(4),T=[];for(let i=0;i<40;i++){const t=performance.now();a.renderer.render(a.scene,a.camera);g.readPixels(0,0,1,1,g.RGBA,g.UNSIGNED_BYTE,px);T.push(performance.now()-t);await new Promise(r=>setTimeout(r,4))}T.sort((x,y)=>x-y);return T[20]})()`);
  ver(ms < 12, `un cuadro toma ${ms.toFixed(1)} ms en este computador`);
  // girar el teléfono y esconder la barra del navegador: el lienzo sigue calzando, sin recargar
  for (const [w, h] of [[H, W], [W, H - 56], [W, H]]) {
    await c.enviar('Emulation.setDeviceMetricsOverride', { width: w, height: h, screenWidth: w, screenHeight: h, deviceScaleFactor: EQ.dpr, mobile: true }); await esperar(500);
    const g = await js(JS_LIENZO); ver(g.cw === w && g.ch === h && calza(g), `al pasar a ${w}×${h}: lienzo ${g.w}×${g.h}`);
  }
  // el sistema le quita la tarjeta de video a la página (al cambiar de app en el iPhone) y se la devuelve
  await js(`window.__pierde=__em3d.renderer.getContext().getExtension('WEBGL_lose_context'); __pierde.loseContext()`); await esperar(500);
  ver(await js('__em3d.sinContexto === true'), 'sin la tarjeta de video, la app espera sin caerse');
  await js('__pierde.restoreContext()'); await esperar(1500);
  const v = await js(JS_LIENZO), pinta = await js(`(()=>{const a=__em3d,g=a.renderer.getContext(),n=a.renderer.domElement,px=new Uint8Array(4*n.width);a.renderer.render(a.scene,a.camera);let k=0;for(let y=0;y<n.height;y+=40){g.readPixels(0,y,n.width,1,g.RGBA,g.UNSIGNED_BYTE,px);for(let i=3;i<px.length;i+=4)if(px[i]>200)k++}return k})()`);
  ver(!(await js('__em3d.sinContexto')) && pinta > 200, `al volver, la escena se dibuja otra vez (${pinta} puntos pintados)`);
  ver(v.razon === 1.5 && calza(v), `y sigue con 1,5 por si faltaba memoria (${v.razon})`);
  const av = errores.filter((e) => /Context (Lost|Restored)/i.test(e)); for (const e of av) errores.splice(errores.indexOf(e), 1); // three.js lo anuncia en la consola: aquí es a propósito
  // «Ahorro»: menos píxeles de inmediato y, al abrir de nuevo, sin suavizado
  await js(`(()=>{const a=__em3d;a.ajustes.calidad='baja';localStorage.setItem('em3d-ajustes',JSON.stringify(a.ajustes))})()`); await nav.abrirPagina();
  const b = await js(JS_LIENZO); ver(b.razon === 1.25 && !b.suave, `«Ahorro»: ${b.razon} y sin suavizado`);
  await js(`localStorage.removeItem('em3d-ajustes')`); await nav.abrirPagina();
};

for (cual of CUALES) {
  EQ = EQUIPOS[cual]; [W, H] = EQ.t; NOMBRE = `${cual}-${W}x${H}@${EQ.dpr}`;
  log(`\n===== ${NOMBRE} · ${ETAPA} =====`);
  errores.length = 0;
  try {
    await tam(EQ.t, EQ);
    for (const p of PARTES) { if (!PARTE[p]) throw new Error(`No existe la parte «${p}»`); log(`· ${p}`); await PARTE[p](); }
  } catch (e) { fallas++; log(`  FALLA: ${e.stack || e}`); await foto('error').catch(() => {}); }
  if (errores.length) { fallas += errores.length; log(`Errores de consola (${errores.length}):`); [...new Set(errores)].slice(0, 12).forEach((e) => log(`  ${e}`)); } else log('Errores de consola: 0');
}
log(fallas ? `\n${fallas} fallas` : '\nSin fallas');
fs.writeFileSync(path.join(SALIDA, `informe-${ETAPA}-${PARTES.join('_')}-${CUALES.join('_')}.txt`), informe.join('\n'));
await terminar(fallas ? 1 : 0);
