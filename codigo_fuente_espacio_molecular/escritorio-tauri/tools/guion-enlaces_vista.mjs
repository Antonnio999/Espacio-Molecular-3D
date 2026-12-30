// Enlace químico sin nada encimado (1.6.0): Formación de enlaces y las otras siete secciones. Ningún símbolo se pinta sobre un átomo que está
// más adelante, no hay dos símbolos en un mismo átomo, los núcleos no quedan metidos uno en otro y al cambiar de ejemplo no sobra nada.
//
//   ENV=formacion,repetir,secciones node tools/probar-clics.mjs --guion=enlaces_vista --tamanos=1366x768 --salida=fix-zoom-enlaces
//   A pedido: ENV=capturas ENV_NOMBRE=antes
const PARTES = {}, A_PEDIDO = ['capturas'], Q = JSON.stringify;
const SECCIONES = ['octeto', 'prediccion', 'covalente', 'ionico', 'metalico', 'redes', 'propiedades'];
export async function correr(h) {
  const pedidas = (process.env.ENV || '').split(',').filter(Boolean), m = h.tam.join('x');
  for (const [n, f] of Object.entries(PARTES)) {
    if (pedidas.length ? !pedidas.includes(n) : A_PEDIDO.includes(n)) continue;
    h.log(`— ${n}`); h.donde(`enlaces:${n}`); const antes = h.errores.length;
    await f({ ...h, m }); h.comprobar(h.errores.length === antes, `${n}: sin errores de consola`);
  }
}
// un símbolo está encimado si se dibuja aunque una esfera maciza ajena quede delante de él: se ve sobre otro átomo
export const ENCIMADOS = `(()=>{ const a = __em3d, V = a.THREE.Vector3, p = new V(), q = new V(), e = new V(), sim = [], bolas = [], H = a.vista.h, F = a.camera.projectionMatrix.elements[5] * H / 2; a.camera.updateMatrixWorld(); a.scene.updateMatrixWorld();
  const pon = (c, r, o) => { q.copy(c).applyMatrix4(a.camera.matrixWorldInverse); if (-q.z < .1) return null; const k = F / -q.z; return { x: q.x * k, y: q.y * k, r: r * k, prof: -q.z, o }; };
  a.scene.traverseVisible((o) => {
    if (o.isSprite && !o.userData.letrero && o.userData.dice && o.material.opacity > .2 && /^[A-Z][a-z]?([⁺⁻⁰¹²³⁴-⁹]*)$/.test(o.userData.dice)) { o.getWorldPosition(p); o.getWorldScale(e); const s = pon(p, e.y / 2, o); if (s) sim.push({ ...s, dice: o.userData.dice, dt: o.material.depthTest, id: o.id }); }
    else if (o.isMesh && !o.isInstancedMesh && !o.userData.derivado && o.geometry.type === 'SphereGeometry' && !(o.material.transparent && o.material.opacity < .6)) { o.getWorldPosition(p); o.getWorldScale(e); const s = pon(p, e.x * o.geometry.parameters.radius, o); if (s && e.x > .15) bolas.push(s); } });
  const out = [];
  for (const s of sim) { if (s.dt) continue; for (const b of bolas) if (b.prof < s.prof - .3 && Math.hypot(b.x - s.x, b.y - s.y) < b.r + s.r * .3) { out.push(s.dice + ' pintado sobre un átomo de adelante'); break; } }
  // dos símbolos en el mismo lugar
  for (let i = 0; i < sim.length; i++) for (let j = i + 1; j < sim.length; j++) if (Math.hypot(sim[i].x - sim[j].x, sim[i].y - sim[j].y) < .5 * Math.min(sim[i].r, sim[j].r) && Math.abs(sim[i].prof - sim[j].prof) < .25) out.push(sim[i].dice + ' y ' + sim[j].dice + ' en el mismo lugar');
  return { simbolos: sim.length, bolas: bolas.length, out }; })()`;
const girar = async (h, [g, e]) => { await h.js(`(()=>{const a=__em3d,t=a.controls.target,d=a.camera.position.distanceTo(t),g=${g}*Math.PI/180,e=${e}*Math.PI/180;a.camera.position.set(t.x+Math.sin(g)*Math.cos(e)*d,t.y+Math.sin(e)*d,t.z+Math.cos(g)*Math.cos(e)*d);a.controls.update();a.despertar(500);})()`); await h.esperar(170); };
const ANG = [[0, 5], [70, 10], [90, 0], [160, 25], [-60, -20]];
const NUCLEOS = `(()=>{const L=__em3d.extra.formacion.atomos();let m=9,q='';for(let i=0;i<L.length;i++)for(let j=i+1;j<L.length;j++){const d=L[i].p.distanceTo(L[j].p)-L[i].nucleo.scale.x-L[j].nucleo.scale.x;if(d<m){m=d;q=L[i].s+'–'+L[j].s;}}return {m:+m.toFixed(2),q,n:L.length};})()`;

PARTES.formacion = async (h) => { // todos los ejemplos, mirados desde cinco lados
  const { js, ir, esperar, comprobar, m } = h; await ir('enlace-formacion', 900); await h.panel('oculto');
  const ids = await js(`__em3d.carrusel.items.map(e=>e.id)`), malos = [];
  h.log(`  ejemplos: ${ids.join(' ')}`);
  for (const f of ids) {
    await js(`__em3d.carrusel.elegir(${Q(f)})`); await esperar(1050);
    for (const g of ANG) { await girar(h, g); const r = await js(ENCIMADOS); if (r.out.length) malos.push(`${f} (${g}): ${r.out.join('; ')}`); }
    const n = await js(NUCLEOS); if (n.m < 0) malos.push(`${f}: núcleos metidos ${n.q} ${n.m}`);
  }
  comprobar(!malos.length, `${m}: ejemplos desde cinco lados, sin símbolos ni núcleos encimados${malos.length ? ` — ${malos.slice(0, 6).join(' | ')}` : ''}`);
};
PARTES.repetir = async (h) => { // dejar un átomo justo donde ya hay otro, con la tecla y un clic
  const { c, js, ir, esperar, comprobar, m } = h; await ir('enlace-formacion', 900); await h.panel('oculto'); await esperar(500);
  const donde = await js(`(()=>{const a=__em3d,x=a.extra.formacion.atomos()[1],v=x.p.clone().project(a.camera);return [Math.round((v.x+1)/2*innerWidth),Math.round((1-v.y)/2*innerHeight)];})()`);
  for (let i = 0; i < 3; i++) {
    await js(`[...document.querySelectorAll('.pal-b')].find(b=>b.dataset.s===${Q(['C', 'Ne', 'Cl'][i])}).click()`); await esperar(120);
    await h.clicEn(...donde); await esperar(i ? 200 : 60);
    const n = await js(NUCLEOS); comprobar(n.n === 3 + i && n.m > -0.02, `${m}: ${['un carbono', 'un neón', 'otro cloro'][i]} dejado sobre el cloro no queda metido en él (${n.q}: ${n.m})`);
  }
  await esperar(1500); const n = await js(NUCLEOS), r = await js(ENCIMADOS); comprobar(n.m > 0 && !r.out.length, `${m}: y un rato después siguen separados (${n.q}: ${n.m}; ${r.out.join('; ') || 'nada encimado'})`);
  if (process.env.ENV_NOMBRE) await h.captura(`${process.env.ENV_NOMBRE}-formacion-mismo-lugar-${m}`);
};
PARTES.secciones = async (h) => {
  const { js, ir, esperar, comprobar, m } = h;
  for (const s of SECCIONES) { await ir(`enlace-${s}`, 1500); await h.panel('oculto'); await esperar(400); const malos = [];
    for (const g of ANG) { await girar(h, g); const r = await js(ENCIMADOS); if (r.out.length) malos.push(`(${g}) ${[...new Set(r.out)].slice(0, 3).join('; ')}`); }
    comprobar(!malos.length, `${m}: ${s}: nada encimado desde cinco lados${malos.length ? ` — ${malos.join(' | ')}` : ''}`); }
};
PARTES.capturas = async (h) => {
  const { js, ir, esperar, captura, m } = h, nom = process.env.ENV_NOMBRE || 'despues'; await ir('enlace-formacion', 900); await h.panel('oculto');
  for (const [f, g] of [['CH₄', [35, 20]], ['H₂O', [70, 10]], ['NaOH', [80, 5]], ['Metal', [70, 10]]]) { await js(`__em3d.carrusel.elegir(${Q(f)})`); await esperar(2200); await girar(h, g); await captura(`${nom}-formacion-${f}-${g[0]}-${m}`); }
  for (const s of SECCIONES) { await ir(`enlace-${s}`, 1600); await h.panel('oculto'); await esperar(500); await captura(`${nom}-${s}-0-${m}`); await girar(h, [70, 10]); await captura(`${nom}-${s}-70-${m}`); }
};
