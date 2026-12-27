// ¿Se puede leer cada texto en la pantalla? Mide, en píxeles, el tamaño de la letra (no el del recuadro) de cada texto 3D que está
// a la vista, y el de los textos de la página, con la hoja «Leer» cerrada, abierta y en Modo docente. Edge sin ventana, sobre el
// archivo suelto (correr build.mjs antes).
//
//   node tools/medir-letras.mjs                                  (La Tierra y los seres vivos, y Elementos traza, en los dos celulares)
//   node tools/medir-letras.mjs --solo=vida-recursos --tamanos=390x844,844x390,1366x768 --minimo=12
//   --estados=cerrado,abierto,docente   --archivo=…   --salida=letras   (carpeta de las capturas, en verificacion\)
//   --botones=Agua,Aire                 (además mide después de apretar cada uno de esos botones, por su texto o su nombre accesible)
//
// Termina mal (código 1) si algún texto a la vista queda bajo el mínimo o si hay errores de consola.
import fs from 'node:fs';
import path from 'node:path';
import { esperar } from './cdp.mjs';
import { abrirEdge } from './edge.mjs';

const AQUI = path.resolve(import.meta.dirname, '..');
const arg = (n, d) => { const a = process.argv.find((x) => x.startsWith(`--${n}=`)); return a ? a.slice(n.length + 3) : d; };
const SOLO = arg('solo', 'vida-tierra,vida-traza').split(','), TAMANOS = arg('tamanos', '390x844,844x390').split(',').map((t) => t.split('x').map(Number));
const ESTADOS = arg('estados', 'cerrado,abierto,docente').split(','), MINIMO = Number(arg('minimo', '12')), BOTONES = arg('botones', '').split(',').filter(Boolean);
const SALIDA = path.join(AQUI, 'verificacion', arg('salida', 'letras'));
fs.mkdirSync(SALIDA, { recursive: true });

// letra: alto de la letra (el «tam» con que se dibujó, llevado a la pantalla). Solo lo que se ve: ni apagado ni fuera de la pantalla
const JS = `(()=>{
  const a = __em3d, W = innerWidth, H = innerHeight, L = [], cam = a.camera, r0 = a.renderer.domElement.getBoundingClientRect(), v = cam.position.clone(), e = cam.position.clone();
  cam.updateMatrixWorld();
  a.scene.traverseVisible((o) => {
    if (!o.isSprite || !o.userData.letra || !o.material.sizeAttenuation || !(o.material.opacity > 0.3)) return;
    o.getWorldPosition(v); o.getWorldScale(e);
    const prof = -v.clone().applyMatrix4(cam.matrixWorldInverse).z; if (prof <= cam.near) return;
    const ppu = r0.height / (2 * prof * Math.tan(cam.fov * Math.PI / 360)); v.project(cam);
    const x = r0.left + (v.x + 1) / 2 * r0.width, y = r0.top + (1 - v.y) / 2 * r0.height;
    if (x < 0 || x > W || y < 0 || y > H) return;
    L.push({ t: String(o.userData.dice).trim(), px: Math.round(10 * e.y * ppu * o.userData.letra) / 10, x: Math.round(x), y: Math.round(y), tipo: '3D' });
  });
  const ve = (n) => { const q = n.getBoundingClientRect(); return q.width > 1 && q.height > 1 && q.bottom > 0 && q.top < H && q.right > 0 && q.left < W && n.checkVisibility({ visibilityProperty: true, opacityProperty: true }); };
  for (const n of document.querySelectorAll('body *')) {
    if (n.closest('svg, script, style, canvas') || !ve(n) || ![...n.childNodes].some((k) => k.nodeType === 3 && k.textContent.trim())) continue;
    const z = n.offsetHeight ? n.getBoundingClientRect().height / n.offsetHeight : 1;
    L.push({ t: n.textContent.trim().replace(/\\s+/g, ' ').slice(0, 30), px: Math.round(10 * parseFloat(getComputedStyle(n).fontSize) * z) / 10, tipo: 'página' });
  }
  for (const n of document.querySelectorAll('svg text')) if (ve(n) && n.textContent.trim()) {
    const m = n.getScreenCTM(); L.push({ t: n.textContent.trim().slice(0, 30), px: Math.round(10 * parseFloat(getComputedStyle(n).fontSize) * Math.hypot(m.a, m.b)) / 10, tipo: 'dibujo' });
  }
  return L;
})()`;

const nav = await abrirEdge({ aqui: AQUI, pagina: path.resolve(AQUI, '..', arg('archivo', 'dist/Espacio_Molecular_3D.html')), puerto: Number(arg('puerto', '9339')), prefijo: 'letras', tactil: true });
const { c } = nav;
let malas = 0;
for (const T of TAMANOS) {
  await nav.tam(T);
  for (const s of SOLO) for (const estado of ESTADOS) {
    await nav.docente(estado === 'docente');
    await nav.ir('inicio-tarjetas', 200); await nav.ir(s, 900);
    await c.eval(`(()=>{ const a = __em3d, q = ${JSON.stringify({ cerrado: 'cerrado', abierto: 'completo' })}[${JSON.stringify(estado)}]; if (q && a.panelTamano() !== q) a.panelEn(q); a.despertar && a.despertar(2500); })()`);
    for (const b of [null, ...BOTONES]) {
      if (b && !(await c.eval(`(()=>{ const x = [...document.querySelectorAll('button')].find((q) => [q.textContent.trim(), q.getAttribute('aria-label')].includes(${JSON.stringify(b)}) && q.getBoundingClientRect().width); if (x) x.click(); __em3d.despertar(2500); return !!x; })()`))) continue;
      await nav.quieta(2500, 1700);
      const L = await c.eval(JS), chicas = L.filter((x) => x.px < MINIMO), en3d = L.filter((x) => x.tipo === '3D');
      await c.captura(path.join(SALIDA, `${s}_${T.join('x')}_${estado}${b ? `_${BOTONES.indexOf(b)}-${b}` : ''}.png`));
      if (chicas.length) malas++;
      console.log(`${chicas.length ? 'CHICA' : 'ok   '} ${s} ${T.join('×')} ${estado}${b ? ` · ${b}` : ''}: ${en3d.length} textos 3D, el más chico ${Math.min(...en3d.map((x) => x.px))} px`);
      for (const k of ['3D', 'página', 'dibujo']) { const q = chicas.filter((x) => x.tipo === k); if (q.length) console.log(`        ${k}: ${q.slice(0, 24).map((x) => `«${x.t}» ${x.px}`).join(' · ')}`); }
    }
  }
}
await nav.docente(false);
console.log(`\nVistas con letra bajo ${MINIMO} px: ${malas} · errores de consola: ${nav.errores.length}`);
nav.errores.slice(0, 10).forEach((e) => console.log(e));
await esperar(100);
nav.terminar(malas || nav.errores.length ? 1 : 0);
