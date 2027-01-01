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
const lista = async (s, ms = 350) => { await ir(s, ms); if (s === 'reacciones') { await apretar('#arribaCentro .segb:nth-of-type(2)'); await esperar(500); } /* desde la 1.7.0 abre en «Qué pasa», sin moléculas sueltas */ await quieta(2500, 450); };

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

/* ---------- Bloque 2: hojas bajas y toques ---------- */
const VERT = () => H > W;
const camara = () => js(`(()=>{const c=__em3d.camera.position,t=__em3d.controls.target;return [c.x,c.y,c.z,t.x,t.y,t.z].map(v=>+v.toFixed(3))})()`);
const lejosDe = (a, b) => Math.hypot(...a.map((v, i) => v - b[i]));
// dónde se ve cada átomo, en puntos de pantalla
const JS_ATOMOS = `(()=>{const a=__em3d,L=a.renderer.domElement.getBoundingClientRect(),F=a.extra.formacion,l=F&&a.subActual!=='x'&&a.modoId==='enlace'?F.atomos():a.interaccion.mundo?a.interaccion.mundo.atomos:[];return l.map(x=>{const v=x.p.clone().project(a.camera);return {s:x.s,n:x.enl?x.enl.length:0,x:(v.x+1)/2*L.width,y:(1-v.y)/2*L.height}}).filter(p=>document.elementFromPoint(p.x,p.y)===a.renderer.domElement)})()`;
const atomos = () => js(JS_ATOMOS);
// con el modelo ya detenido: al cerrar una hoja vuelve a su lugar en medio segundo, y se tocaba donde el átomo estaba antes
const atomosQuietos = async () => { await quieta(2500, 150); return atomos(); };
const altoDe = (sel) => js(`(()=>{const e=[...document.querySelectorAll(${JSON.stringify(sel)})].find(e=>!e.hidden&&e.getClientRects().length);if(!e)return null;const r=e.getBoundingClientRect(),x=e.querySelector('.hoja-x')&&e.querySelector('.hoja-x').getBoundingClientRect();return {pct:Math.round(1000*r.height/innerHeight)/10,area:Math.round(1000*r.width*r.height/innerWidth/innerHeight)/10,top:r.top,bottom:r.bottom,x:r.left+r.width/2,w:r.width,equis:x?[x.width,x.height]:null}})()`);
const LIBRE = `(()=>{const a=__em3d,D=a.renderer.domElement,Y=[];for(let y=innerHeight*.08;y<innerHeight*.9;y+=9)for(let x=14;x<innerWidth-14;x+=13)if([[0,0],[0,18],[0,-18],[18,0],[-18,0]].every(([i,j])=>{const e=document.elementFromPoint(x+i,y+j);return e===D||!e}))Y.push([x,y]);const P=${JS_ATOMOS};const lejos=p=>Math.min(1e9,...P.map(q=>Math.hypot(q.x-p[0],q.y-p[1])));Y.sort((p,q)=>lejos(q)-lejos(p));return Y[0]||null})()`;
const punto = () => js(LIBRE); // un lugar vacío de la escena, lo más lejos posible de los átomos
const metaHoja = 45;
async function unaHoja(nombre, abrir, sel, { fotoDe = '' } = {}) {
  await abrir(); await esperar(350);
  const h = await altoDe(sel);
  if (!h) { ver(false, `${nombre}: no se abrió`); return; }
  const mide = VERT() ? h.pct : h.area;
  if (ETAPA === 'antes') { log(`  ${nombre}: ${h.pct} % del alto, ${h.area} % de la pantalla`); if (fotoDe) await foto(fotoDe); return; }
  ver(mide <= metaHoja, `${nombre}: ${h.pct} % del alto (${h.area} % de la pantalla)`);
  ver(h.equis && h.equis[0] >= 44 && h.equis[1] >= 44, `${nombre}: la × mide ${h.equis && h.equis.map(Math.round).join('×')}`);
  if (fotoDe) await foto(fotoDe);
  const sol = await js(JS_SOLAPES); ver(!sol.length, `${nombre}: sin solapes${sol.length ? `: ${sol.join(' · ')}` : ''}`);
  // las tres formas de volver a la escena, sin que se mueva nada de lo que había
  const antes = [await camara(), await atomos()].map((x) => JSON.stringify(x)), libre = async (como) => ver(!(await altoDe(sel)), `${nombre}: se cierra ${como}`);
  await apretar(`${sel} .hoja-x`); await libre('con la ×');
  await abrir(); await esperar(300); const p = await punto(); if (p) { await tocar(...p); await libre('tocando la escena'); } else ver(false, `${nombre}: no queda escena donde tocar`);
  if (VERT()) { await abrir(); await esperar(300); const q = await altoDe(sel); if (!q) { ver(false, `${nombre}: no volvió a abrirse ${JSON.stringify([await atomos(), await js('[__em3d.toque.corto(),__em3d.toque.dedos(),__em3d.toque.usado,__em3d.viajando]')])}`); return; } await arrastrar([q.x - q.w * 0.2, q.top + 10], [q.x - q.w * 0.2, q.top + 130]); await libre('deslizándola hacia abajo'); }
  await quieta(2500, 300);
  const luego = [await camara(), await atomos()].map((x) => JSON.stringify(x));
  return [antes, luego];
}
// lo mismo que mide «hojas», con la interfaz de la 1.6.0: solo para comparar
PARTE.antes = async () => {
  await metano(); const m = await js(JS_FRANJA); log(`  metano unido: alto libre ${m.alto} %   área libre ${m.area} %`); await foto('metano-cerrada');
  const mide = async (n, sel, f) => { await esperar(500); const h = await altoDe(sel); log(h ? `  ${n}: ${h.pct} % del alto` : `  ${n}: no se abrió`); if (f) await foto(f); };
  await mide('tarjeta fija', '.ficha-enlace'); await js(`document.getElementById('btnVolver').click()`); await mide('Leer', '#panel:not(.oculto)', 'metano-leer');
  for (const [s, el] of [['libre', 'O'], ['reacciones', 'O']]) { await lista(s); const l = await atomos(), a = l.find((x) => x.s === el && x.n > 0) || l[0]; await tocar(a.x, a.y); await mide(`${s}, tocar un átomo`, '#ficha', `${s}-ficha`); }
};
PARTE.hojas = async () => {
  // Formación de enlaces: el metano de la captura
  await metano();
  const m = await js(JS_FRANJA); log(`  metano unido, sin hojas: alto libre ${m.alto} %   área libre ${m.area} %`);
  await foto('metano-cerrada');
  if (ETAPA === 'antes') { const f = await altoDe('.ficha-enlace'); if (f) log(`  tarjeta fija: ${f.pct} % del alto`); }
  const cam0 = await camara(), n0 = (await atomos()).length;
  if (ETAPA !== 'antes') {
    await unaHoja('Átomos', () => apretar('#btnAtomos'), '#hojaAtomos', { fotoDe: 'metano-atomos' });
    await unaHoja('Info', () => apretar('#btnHoja'), '.panel-der:not(.oculto)', { fotoDe: 'metano-info' });
    await unaHoja('tocar un átomo', async () => { const a = (await atomosQuietos()).find((x) => x.s === 'C'); await tocar(a.x, a.y); }, '.panel-der:not(.oculto)', { fotoDe: 'metano-carbono' });
  }
  await unaHoja('Leer', () => apretar('#btnVolver'), '#panel:not(.oculto)', { fotoDe: 'metano-leer' });
  if (ETAPA !== 'antes') {
    ver(lejosDe(cam0, await camara()) < 0.05 && (await atomos()).length === n0, 'después de abrir y cerrar todo: los mismos átomos y la misma vista');
    // la persona giró y acercó la vista: abrir y cerrar cada hoja la deja tal cual
    const p = await punto(); await arrastrar(p, [p[0] + (p[0] > W / 2 ? -80 : 80), p[1] + 24]); await esperar(1200); await quieta(2500, 400); // el giro termina con un poco de inercia
    const suya = await camara();
    for (const [b, sel] of [['#btnAtomos', '#hojaAtomos'], ['#btnHoja', '.panel-der:not(.oculto)'], ['#btnVolver', '#panel:not(.oculto)']]) { await apretar(b); await esperar(300); await apretar(`${sel} .hoja-x`); await esperar(300); }
    await quieta(2500, 300); ver(lejosDe(suya, await camara()) < 0.05 && lejosDe(cam0, suya) > 0.3, 'con la vista girada por la persona, abrir y cerrar las hojas no la cambia');
    ver(await js(`__em3d.carrusel.valor==='CH₄' || /CH₄/.test(document.querySelector('.cr-c').textContent)`), 'y sigue puesto el mismo ejemplo');
    // agrandar para leer más, y achicar
    if (VERT()) {
      await apretar('#btnVolver'); await esperar(300); const h1 = await altoDe('#panel');
      await arrastrar([h1.x - 60, h1.top + 12], [h1.x - 60, h1.top - 90]); const h2 = await altoDe('#panel');
      ver(h2.pct > h1.pct + 15 && h2.pct < 78, `la hoja crece al subirla: de ${h1.pct} % a ${h2.pct} %`);
      await foto('metano-leer-alta');
      await arrastrar([h2.x - 60, h2.top + 12], [h2.x - 60, h2.top + 80]); const h3 = await altoDe('#panel');
      ver(h3 && Math.abs(h3.pct - h1.pct) < 2, 'y vuelve a su tamaño al bajarla'); await apretar('#panel .hoja-x');
    }
    // «Atrás» cierra la hoja y no saca de la sección
    await apretar('#btnAtomos'); await js('history.back()'); await esperar(500);
    ver(!(await altoDe('#hojaAtomos')) && (await js(`__em3d.modoId==='enlace' && location.hash==='#enlace-formacion'`)), '«Atrás» cierra la hoja y sigue en la misma sección');
    // un enlace pegado con la app abierta no es «Atrás»: abre lo suyo, y «Atrás» sigue sirviendo después
    for (const k of ['cotidianas-combustion', 'enlace-formacion', 'e1.cotidianas-combustion.iTKGVA', 'enlace-formacion']) { await js(`location.hash='#${k}'`); await esperar(900); ver(await js(`__em3d.modoId + '-' + __em3d.subId`) === k.split('.').slice(-2)[0], `pegar «#${k}» lo abre`); }
    await apretar('#btnAtomos'); await js('history.back()'); await esperar(500); ver(!(await altoDe('#hojaAtomos')) && await js(`__em3d.modoId==='enlace'`), 'y «Atrás» sigue cerrando la hoja');
  }
  // Laboratorio libre: la ficha de un átomo y «¿Qué construí?»
  await lista('libre');
  const toca = async () => { const a = (await atomosQuietos()).find((x) => x.s === 'O' && x.n > 0) || (await atomos())[0]; await tocar(a.x, a.y); };
  await unaHoja('Laboratorio, tocar un átomo', toca, '#ficha', { fotoDe: 'libre-ficha' });
  if (ETAPA !== 'antes') { await unaHoja('Laboratorio, Átomos', () => apretar('#btnAtomos'), '#hojaAtomos', { fotoDe: 'libre-atomos' }); await unaHoja('Laboratorio, Info', () => apretar('#btnInfo'), '#ficha'); }
  await lista('reacciones'); await unaHoja('Reacciones, Leer', () => apretar('#btnVolver'), '#panel:not(.oculto)');
  await unaHoja('Reacciones, tocar una molécula', async () => { const a = (await atomosQuietos()).find((x) => x.s === 'O'); await tocar(a.x, a.y); }, '#ficha', { fotoDe: 'reacciones-ficha' });
};
// abrir y cerrar muchas veces seguidas, con dedos y cerrando de las tres formas: ningún toque se puede perder
PARTE.insiste = async () => {
  await metano(); let malas = 0, n = 0;
  await js(`(()=>{window.__ev=[];for(const t of ['pointerdown','pointerup','pointercancel','click'])window.addEventListener(t,e=>{__ev.push([t,(e.target.id||e.target.className||e.target.tagName).toString().slice(0,24),Math.round(e.clientX),Math.round(e.clientY),Math.round(performance.now())]);if(__ev.length>14)__ev.shift()},true)})()`);
  for (let i = 0; i < 12; i++) for (const [b, sel] of [['#btnAtomos', '#hojaAtomos'], ['#btnHoja', '.panel-der:not(.oculto)'], ['#btnVolver', '#panel:not(.oculto)']]) {
    n++; await apretar(b); await esperar(120); const q = await altoDe(sel);
    if (!q) { malas++; log(`  ${n}: ${b} no abrió · ${JSON.stringify(await js('__ev'))}`); await js('__em3d.cerrarHojas()'); await esperar(300); continue; }
    if (i % 3 === 0) await apretar(`${sel} .hoja-x`); else if (i % 3 === 1 || !VERT()) { const p = await punto(); await tocar(...p); } else await arrastrar([q.x - q.w * 0.2, q.top + 10], [q.x - q.w * 0.2, q.top + 130]);
    await esperar(60); if (await altoDe(sel)) { malas++; log(`  ${n}: ${sel} no cerró (forma ${i % 3}) · ${JSON.stringify(await js('__ev'))}`); await js('__em3d.cerrarHojas()'); await esperar(300); }
  }
  ver(!malas, `${n} aperturas seguidas: ${malas} toques perdidos`);
};
PARTE.insisteAtomos = async () => {
  for (const [s, el, sel] of [['enlace-formacion', 'C', '.panel-der:not(.oculto)'], ['libre', 'O', '#ficha'], ['reacciones', 'O', '#ficha']]) {
    if (s === 'enlace-formacion') await metano(); else await lista(s);
    let malas = 0; const N = 12;
    for (let i = 0; i < N; i++) {
      const l = await atomosQuietos(), a = l.find((x) => x.s === el && x.n > 0) || l.find((x) => x.s === el);
      if (!a) { malas++; log(`  ${i}: no hay un ${el} a la vista`); await js('__em3d.cerrarHojas()'); await esperar(400); continue; }
      await tocar(a.x, a.y); await esperar(120); const q = await altoDe(sel);
      if (!q) { malas++; const d = (await atomos()).filter((x) => x.s === el); log(`  ${s} ${i}: tocar ${el} en ${Math.round(a.x)},${Math.round(a.y)} no abrió · ahora en ${d.map((x) => `${Math.round(x.x)},${Math.round(x.y)}`).join(' ')} · ${JSON.stringify(await js('[__em3d.toque.corto(),__em3d.toque.usado,__em3d.viajando]'))}`); await foto(`.falla-${s}-${i}`); await js('__em3d.cerrarHojas()'); await esperar(300); continue; }
      if (i % 3 === 0) await apretar(`${sel} .hoja-x`); else if (i % 3 === 1 || !VERT()) { const p = await punto(); if (p) await tocar(...p); } else await arrastrar([q.x - q.w * 0.2, q.top + 10], [q.x - q.w * 0.2, q.top + 130]);
      await esperar(60); if (await altoDe(sel)) { malas++; log(`  ${s} ${i}: no cerró (forma ${i % 3})`); await js('__em3d.cerrarHojas()'); await esperar(300); }
    }
    ver(!malas, `${s}: ${N} toques seguidos sobre un átomo, ${malas} perdidos`);
  }
};
PARTE.toques = async () => {
  const abierta = () => js(`!document.getElementById('ficha').hidden || !!document.querySelector('.panel-der:not(.oculto)')`), cierra = () => js('__em3d.cerrarHojas()');
  const zoom = () => js('__em3d.camera.position.distanceTo(__em3d.controls.target)');
  const cual = async (s) => { const l = await atomos(); return l.find((x) => x.s === s && x.n > 0) || l.find((x) => x.s === s); };
  for (const [sec, s] of [['enlace-formacion', 'C'], ['libre', 'O'], ['reacciones', 'O']]) {
    if (sec === 'enlace-formacion') await metano(); else await lista(sec);
    log(`  ${sec}`);
    const n = (await atomos()).length; let a = await cual(s);
    const d0 = await zoom(); await pellizcar([a.x, a.y], 26, 90);
    ver(!(await abierta()), 'un pellizco sobre un átomo no abre su ficha'); ver((await zoom()) < d0 * 0.92, `y sí acerca la vista (${d0.toFixed(1)} → ${(await zoom()).toFixed(1)})`);
    await js(`document.getElementById('btnCentrar').click()`); await quieta(2500, 400);
    a = await cual(s); await arrastrar([a.x, a.y], [a.x + 55, a.y - 40]); ver(!(await abierta()), 'arrastrar un átomo no abre su ficha');
    a = await cual(s); await tocar(a.x, a.y, 900); ver(!(await abierta()), 'dejar el dedo apoyado casi un segundo tampoco');
    const p = await punto(), c0 = await camara(); await arrastrar(p, [p[0] + (p[0] > W / 2 ? -110 : 110), p[1] + 20]); ver(!(await abierta()) && lejosDe(c0, await camara()) > 0.3, 'arrastrar en el vacío gira la vista y no abre nada');
    a = await cual(s); const pp = await punto(); await arrastrar([a.x, a.y], [a.x + 50, a.y + 30], 8, 12); void pp;
    a = await cual(s); await tocar(a.x, a.y); ver(await abierta(), 'un toque corto sí la abre'); await cierra();
    ver((await atomos()).length <= n && (await js(`(()=>{const F=__em3d.extra.formacion,m=__em3d.interaccion.mundo;return (m?m.atomos:F.atomos()).length})()`)) >= n, 'no se perdió ningún átomo');
  }
  // colocar y quitar esperan a que el dedo se levante
  await metano(); const cuenta = () => js('__em3d.extra.formacion.atomos().length'), c0 = await cuenta();
  await apretar('#btnAtomos'); await apretar('#hojaAtomos .hb-slot:nth-child(4)'); ver(await altoDe('#hojaAtomos'), 'al elegir un átomo la hoja sigue abierta, para poner varios');
  let p = await punto(); await arrastrar(p, [p[0] + 70, p[1] + 10]); ver((await cuenta()) === c0, 'con un átomo elegido, girar la vista no lo coloca');
  p = await punto(); await tocar(...p); ver((await cuenta()) === c0 + 1, 'un toque lo coloca');
  await js(`[...document.querySelectorAll('#hojaAtomos .segb')].find(b=>b.textContent==='Quitar').click()`); await cierra(); await esperar(300);
  ver(await js(`!document.querySelector('.pie-senal').hidden && /Quitar/.test(document.getElementById('btnAtomos').getAttribute('aria-label'))`), 'con «Quitar» puesto, el botón «Átomos» lo avisa');
  let a = await cual('H'); await arrastrar([a.x, a.y], [a.x + 60, a.y + 20]); ver((await cuenta()) === c0 + 1, 'con «Quitar», arrastrar desde un átomo no lo borra');
  a = await cual('H'); await tocar(a.x, a.y); ver((await cuenta()) === c0, 'un toque sí lo quita');
  // un dedo que resbala sobre la barra no aprieta nada
  const b = await medio('#btnVolver'); await arrastrar([b.x, b.y], [b.x + 22, b.y]); ver(!(await altoDe('#panel:not(.oculto)')), 'resbalar sobre «Leer» no lo abre');
  // y la escena no se mueve bajo la página: ni zoom de la página ni «tirar para recargar»
  const est = await js(`(()=>{const g=(e,k)=>getComputedStyle(e)[k],c=document.querySelector('#lienzo canvas');return {ta:g(c,'touchAction'),ob:g(document.body,'overscrollBehaviorY'),hoja:g(document.querySelector('.panel-cuerpo'),'overscrollBehaviorY'),us:g(c,'userSelect'),vp:document.querySelector('meta[name=viewport]').content,campo:Math.min(...[...document.querySelectorAll('#app input:not([type=range]):not([type=checkbox]):not([type=radio]):not([type=color]),#app select,#app textarea')].map(e=>parseFloat(g(e,'fontSize')))),alto:document.getElementById('app').offsetHeight===innerHeight}})()`);
  ver(est.ta === 'none' && est.ob === 'none' && est.hoja === 'contain' && est.us === 'none' && /viewport-fit=cover/.test(est.vp) && est.alto, `lienzo sin gestos del navegador, hojas contenidas y pantalla completa (${JSON.stringify(est)})`);
  await lista('libre'); await apretar('#btnAtomos'); ver((await js(`parseFloat(getComputedStyle(document.querySelector('.lb-campo')).fontSize)`)) >= 16 && est.campo >= 16, 'los campos de texto miden 16 px o más');
};
PARTE.fugas = async () => {
  const cuentas = () => js(`(async()=>{const i=__em3d.renderer.info.memory;return {geo:i.geometries,tex:i.textures,nodos:document.querySelectorAll('*').length}})()`);
  const vuelta = async () => { for (const s of ['enlace-formacion', 'libre', 'reacciones']) { await ir(s, 250); if (s !== 'reacciones') { await apretar('#btnAtomos'); await cierraTodo(); } await apretar('#btnVolver'); await cierraTodo(); } await ir('entorno-litio', 500); await quieta(1500, 300); };
  const cierraTodo = async () => { await js('__em3d.cerrarHojas()'); await esperar(120); };
  await vuelta(); await vuelta(); const a = await cuentas(); for (let i = 0; i < 4; i++) await vuelta(); const b = await cuentas();
  ver(b.geo <= a.geo + 2 && b.tex <= a.tex + 4 && b.nodos <= a.nodos + 12, `después de 4 vueltas más: formas ${a.geo}→${b.geo}, texturas ${a.tex}→${b.tex}, elementos de la página ${a.nodos}→${b.nodos}`);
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
