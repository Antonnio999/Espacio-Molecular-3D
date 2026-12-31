// Un solo símbolo por átomo (1.6.0). Con «Colores de los átomos: con señas», la app escribe el símbolo sobre cada esfera; si la esfera ya trae el
// suyo (un ion con su carga, por ejemplo), no se repite encima: se veían «Cl» y «Cl⁻» juntos en la planta del litio.
//
//   ION=litio node tools/probar-clics.mjs --guion=iones --tamanos=1366x768,390x844 --salida=iones
//   ION=todas ION_PARTE=1/4 node tools/probar-clics.mjs --guion=iones --salida=iones1   (las 92 secciones, con cada opción de su barra)
//   A pedido: ION=capturas (la planta y la batería, con y sin señas; ION_NOMBRE e ION_COLOR)
import { SECCIONES, parteDe } from './edge.mjs';

const PARTES = {}, A_PEDIDO = ['todas', 'capturas'];
// las señas dibujadas cuyo centro queda sobre el de otro letrero corto a la vista, con lo que dice ese letrero
const DOBLES = `(()=>{ const a = __em3d, V = a.THREE.Vector3, p = new V(), s = new V(), M = a.camera.matrixWorld.clone(), out = [], textos = [];
  a.scene.updateMatrixWorld(); a.camera.updateMatrixWorld(); const F = a.camera.projectionMatrix.elements[5] * a.vista.h / 2;
  const pant = (v) => { const q = v.clone().applyMatrix4(a.camera.matrixWorldInverse), prof = -q.z; v.project(a.camera); return { x: (v.x + 1) / 2 * a.vista.w, y: (1 - v.y) / 2 * a.vista.h, prof }; };
  a.scene.traverseVisible((o) => { if (!o.isSprite || !o.userData.dice || o.userData.dice.length > 6 || o.material.opacity < 0.15) return; const q = pant(o.getWorldPosition(p)); if (q.prof <= 0) return; o.getWorldScale(s); textos.push({ dice: o.userData.dice, ...q, h: s.y * F / q.prof }); });
  a.scene.traverseVisible((o) => { if (!o.isInstancedMesh || !o.userData.derivado || o.renderOrder !== 4) return; const A = o.instanceMatrix.array;
    for (let i = 0; i < o.count; i++) { p.set(A[i * 16 + 12], A[i * 16 + 13], A[i * 16 + 14]); const al = Math.hypot(A[i * 16 + 4], A[i * 16 + 5], A[i * 16 + 6]), q = pant(p), h = al * F / q.prof;
      const t = textos.find((t) => Math.abs(t.prof - q.prof) < 1.2 && Math.hypot(t.x - q.x, t.y - q.y) < 0.5 * Math.max(h, t.h)); if (t) out.push(t.dice); } });
  const c = {}; out.forEach((d) => { c[d] = (c[d] || 0) + 1; }); return Object.entries(c).map(([d, n]) => d + '×' + n); })()`;
const SENAS = (js, v) => js(`(()=>{ const k = 'em3d-accesibilidad', p = JSON.parse(localStorage.getItem(k) || '{}'); p.color = '${v}'; localStorage.setItem(k, JSON.stringify(p)); })()`);

export async function correr(h) {
  const pedidas = (process.env.ION || '').split(',').filter(Boolean), [W, H] = h.tam, m = `${W}x${H}`;
  for (const [n, f] of Object.entries(PARTES)) {
    if (pedidas.length ? !pedidas.includes(n) : A_PEDIDO.includes(n)) continue;
    h.log(`— ${n}`); h.donde(`iones:${n}`); const antes = h.errores.length;
    await f({ ...h, W, H, m, bien: (v, t) => h.comprobar(v, `${m}: ${t}`), colores: async (v) => { await SENAS(h.js, v); await h.abrirPagina(); } });
    h.comprobar(h.errores.length === antes, `${m}: ${n}: sin errores de consola${h.errores.length > antes ? `: ${h.errores.slice(antes).join(' | ')}` : ''}`);
  }
}

// La planta: un símbolo por ion, con su carga. La batería: el celular siempre a la vista, el cargador solo al cargar, y los Li⁺ legibles también de lejos
PARTES.litio = async ({ js, ir, esperar, clic, bien, panel, colores }) => {
  const letras = (t) => js(`(()=>{ const a = __em3d, V = a.THREE.Vector3, p = new V(), s = new V(), F = a.camera.projectionMatrix.elements[5] * a.vista.h / 2, l = []; a.scene.updateMatrixWorld();
    a.scene.traverseVisible((o) => { if (!o.isSprite || o.userData.dice !== '${t}') return; o.getWorldPosition(p).applyMatrix4(a.camera.matrixWorldInverse); o.getWorldScale(s); l.push([+(s.y * F / -p.z).toFixed(1), +o.material.opacity.toFixed(2)]); }); return l; })()`);
  const mira = () => js(`(()=>{ const a = __em3d, ve = (n) => { const o = a.scene.getObjectByName(n); let v = !!o; for (let x = o; x; x = x.parent) v = v && x.visible; return v; }; let t = ''; a.scene.traverseVisible((o) => { if (o.isSprite && /^Carga: /.test(o.userData.dice || '')) t = o.userData.dice; });
    const c = a.scene.getObjectByName('celular'); let en = false; if (c) { const p = c.getWorldPosition(new a.THREE.Vector3()).project(a.camera); en = Math.abs(p.x) < 1 && Math.abs(p.y) < 1; } return { cel: ve('celular') && en, car: ve('cargador'), n: parseInt(t.replace(/\\D/g, ''), 10) }; })()`);
  for (const c of ['senas', 'siempre']) {
    await colores(c); await ir('entorno-litio', 900); await panel('oculto');
    await clic('#barra .segb', '2 · Planta', { pausa: 900 }); const dobles = await js(DOBLES), solos = [...await letras('Cl'), ...await letras('Na')];
    bien(!dobles.length && !solos.length, `${c}: planta con un solo símbolo por ion${dobles.length ? `: ${dobles.join(', ')}` : ''}`);
    for (const t of ['Cl⁻', 'Na⁺', 'Li⁺']) bien((await letras(t)).length > 0, `${c}: se lee ${t}`);
    await clic('#barra button', 'Mezclar', { pausa: 1200 }); bien(!(await js(DOBLES)).length, `${c}: al mezclar tampoco se repiten`);
    await clic('#barra .segb', '3 · Batería', { pausa: 900 }); let e = await mira(); bien(e.cel && !e.car, `${c}: batería: el celular está a la vista y sin cargador`); bien(!(await js(DOBLES)).length, `${c}: batería sin símbolos repetidos`);
    await clic('#barra .rp-lit', '', { pausa: 400 }); const sube = []; for (let i = 0; i < 8; i++) { sube.push(await mira()); await esperar(250); }
    bien(sube.every((x) => x.cel), `${c}: cargando: el celular no desaparece nunca`); bien(sube.every((x) => x.car), `${c}: cargando: enchufado al cargador`);
    bien(sube.every((x, i) => !i || x.n >= sube[i - 1].n) && sube[7].n > sube[0].n + 20, `${c}: el porcentaje sube a la vista (${sube.map((x) => x.n).join(' ')})`);
    await esperar(3500); e = await mira(); bien(e.n === 100 && e.cel && e.car, `${c}: llega a 100 % con el celular a la vista`);
    await clic('#barra button', 'Usar el celular', { pausa: 900 }); const baja = []; for (let i = 0; i < 6; i++) { baja.push(await mira()); await esperar(250); }
    bien(baja.every((x) => x.cel && !x.car) && baja[5].n < baja[0].n, `${c}: al usarlo se descarga, a la vista y sin cargador (${baja.map((x) => x.n).join(' ')})`);
    await clic('#barra button', 'Detener', { pausa: 300 }); const cerca = await letras('Li⁺');
    await js(`(()=>{ const a = __em3d, v = a.camera.position.clone().sub(a.controls.target).multiplyScalar(1.5); a.camera.position.copy(a.controls.target).add(v); a.controls.update(); a.despertar(900); })()`); await esperar(900); const lejos = await letras('Li⁺');
    bien(cerca.length > 3 && lejos.length === cerca.length && lejos.every(([h, o]) => o > 0.9 && h > 7), `${c}: al alejar la cámara siguen los ${lejos.length} Li⁺ (alto mínimo ${Math.min(...lejos.map((x) => x[0]))} px; antes ${Math.min(...cerca.map((x) => x[0]))})`);
  }
};

PARTES.todas = async ({ js, ir, esperar, bien, log, colores }) => {
  await colores('senas');
  const malas = [], lista = parteDe(SECCIONES.filter((s) => !s.startsWith('inicio')), process.env.ION_PARTE || '');
  for (const s of lista) {
    await ir(s, 900);
    const mirar = async (donde) => { const d = await js(DOBLES); if (d.length) { malas.push(`${s}${donde}`); log(`  ${s}${donde}: ${d.join(', ')}`); } };
    await mirar('');
    const ops = await js(`[...document.querySelectorAll('#barra .segb, #arribaCentro .segb')].filter((b) => b.getClientRects().length && !b.disabled && b.getAttribute('aria-pressed') !== 'true').map((b) => b.textContent.trim())`);
    for (const o of ops) { await js(`(()=>{ const b = [...document.querySelectorAll('#barra .segb, #arribaCentro .segb')].find((b) => b.textContent.trim() === ${JSON.stringify(o)}); if (b) b.click(); })()`); await esperar(650); await mirar(` › ${o}`); }
  }
  bien(!malas.length, `${lista.length} secciones con señas: ningún símbolo repetido${malas.length ? ` (${malas.length} con repetidos)` : ''}`);
  await colores('siempre');
};

// la planta y la batería, para mirarlas. ION_NOMBRE: con qué nombre se guardan
PARTES.capturas = async ({ js, ir, esperar, clic, captura, panel, colores, m }) => {
  const n = process.env.ION_NOMBRE || 'despues', rueda = (k) => js(`(()=>{ const a = __em3d, v = a.camera.position.clone().sub(a.controls.target).multiplyScalar(${k}); a.camera.position.copy(a.controls.target).add(v); a.controls.update(); a.despertar(600); })()`);
  for (const c of (process.env.ION_COLOR || 'siempre,senas').split(',')) {
    await colores(c); await ir('entorno-litio', 900); await panel('oculto');
    await clic('#barra .segb', '2 · Planta', { pausa: 1500 }); await captura(`${n}-planta-${c}-${m}`);
    await clic('#barra button', 'Mezclar', { pausa: 1500 }); await captura(`${n}-planta-mezclando-${c}-${m}`);
    await clic('#barra .segb', '3 · Batería', { pausa: 1500 }); await captura(`${n}-bateria-${c}-${m}`);
    await clic('#barra .rp-lit', '', { pausa: 1700 }); await captura(`${n}-bateria-cargando-${c}-${m}`);
    await esperar(4000); await captura(`${n}-bateria-cargada-${c}-${m}`);
    await clic('#barra button', 'Usar el celular', { pausa: 1800 }); await captura(`${n}-bateria-usando-${c}-${m}`);
    await clic('#barra button', 'Detener', { pausa: 300 }); await rueda(1.35); await esperar(700); await captura(`${n}-bateria-lejos-${c}-${m}`);
  }
  await colores('siempre');
};
