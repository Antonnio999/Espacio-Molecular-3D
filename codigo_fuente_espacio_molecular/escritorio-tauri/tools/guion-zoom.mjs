// Zoom máximo sostenido (1.6.0): con la rueda se llega hasta el tope sobre un átomo y se anota, en cada cuadro dibujado, el tamaño con que
// salió cada símbolo. Con la cámara quieta ninguno cambia de tamaño ni parpadea; al acercarse, el símbolo crece parejo con su esfera; y la
// cámara nunca queda dentro de una esfera ni pegada a ella.
//
//   node tools/probar-clics.mjs --guion=zoom --tamanos=1366x768 --salida=zoom
//   ZOOM=vida-tierra ZOOM_NOMBRE=antes node tools/probar-clics.mjs --guion=zoom   (con ZOOM_NOMBRE guarda capturas; ZOOM_MIDE=1 solo mide)
const SECCIONES = (process.env.ZOOM || 'vida-tierra,enlace-covalente,fuerzas-geometria,cotidianas-combustion,entorno-chon').split(',');
const NOMBRE = process.env.ZOOM_NOMBRE || '', SOLO_MIDE = !!process.env.ZOOM_MIDE;

// anota cada dibujo: el alto en píxeles de cada símbolo pegado a su esfera, el radio de esa esfera y su opacidad
const DUENO = `window.__dueno = (o) => { if (!o.isSprite || o.userData.letrero) return null; if (o.parent && o.parent.isMesh && o.parent.geometry.type === 'SphereGeometry') return o.parent; const m = __em3d.interaccion.mundo, a = m && m.atomos.find((x) => x.lab === o); return a ? a.mesh : null; }`;
const ANOTAR = `(()=>{ const a = __em3d, r = a.renderer; if (window.__zoom) return; const orig = r.render.bind(r); window.__zoom = { on: false, cuadros: [] };
  const V = a.THREE.Vector3, p = new V(), q = new V(), s = new V();
  r.render = (sc, cam) => { orig(sc, cam); if (!window.__zoom.on || sc !== a.scene) return;
    const F = cam.projectionMatrix.elements[5] * a.vista.h / 2, L = {}, C = p.setFromMatrixPosition(cam.matrixWorld).clone();
    sc.traverseVisible((o) => { const b = window.__dueno(o); if (!b) return;
      const e = o.modelViewMatrix.elements; /* con lo que de verdad se dibujó */ q.set(e[12], e[13], e[14]); const prof = -q.z; if (prof <= 0) return;
      q.applyMatrix4(cam.projectionMatrix); if (Math.abs(q.x) > 1.1 || Math.abs(q.y) > 1.1) return;
      const m = b.matrixWorld.elements, R = Math.hypot(m[0], m[1], m[2]), d = s.set(m[12], m[13], m[14]).distanceTo(C);
      L[o.id] = [Math.hypot(e[4], e[5], e[6]) * F / prof, d > R ? F * R / Math.sqrt(d * d - R * R) : 0, o.material.opacity, d / R]; });
    window.__zoom.cuadros.push({ t: performance.now(), L }); };
})()`;
const ATOMO = `(()=>{ const a = __em3d, V = a.THREE.Vector3, p = new V(), l = a.areaLibre(), mx = (l.x0 + l.x1) / 2, my = (l.y0 + l.y1) / 2; let m = null; a.camera.updateMatrixWorld();
  a.scene.traverseVisible((o) => { const b = window.__dueno(o); if (!b) return; b.getWorldPosition(p).project(a.camera);
    const X = (p.x + 1) / 2 * innerWidth, Y = (1 - p.y) / 2 * innerHeight, d = Math.hypot(X - mx, Y - my); if (document.elementFromPoint(X, Y) !== a.renderer.domElement) return; if (!m || d < m.d) m = { x: Math.round(X), y: Math.round(Y), d, dice: o.userData.dice }; });
  return m; })()`;
// la esfera más cercana a la cámara, en radios desde su centro
const CERCA = `(()=>{ const a = __em3d, V = a.THREE.Vector3, p = new V(), e = new V(); let m = 1e9; a.scene.traverseVisible((o) => { if (!o.isMesh || o.isInstancedMesh || o.userData.derivado || o.geometry.type !== 'SphereGeometry' || (o.material.transparent && o.material.opacity < 0.5) || o.material.side === 1) return;
  o.getWorldScale(e); const r = e.x * o.geometry.parameters.radius; if (r > 8 || r < 0.05 || Math.abs(e.y - e.x) > 0.02 * e.x || Math.abs(e.z - e.x) > 0.02 * e.x) return; /* una nube estirada no es un átomo */ m = Math.min(m, a.camera.position.distanceTo(o.getWorldPosition(p)) / r); }); return +m.toFixed(3); })()`;

export async function correr(h) {
  const { c, js, ir, tam, esperar, log, comprobar, captura, panel, mouseFuera } = h, m = tam.join('x');
  const juntar = async (hacer) => { await js(`(__zoom.cuadros.length = 0, __zoom.on = true)`); await hacer(); const r = await js(`(()=>{ __zoom.on = false; return __zoom.cuadros; })()`); return r; };
  for (const s of SECCIONES) {
    h.donde(`zoom:${s}`); await ir(s, 1200); await panel('oculto'); await esperar(500); await js(DUENO); await js(ANOTAR);
    let at = await js(ATOMO);
    if (!at) { log(`  (${s}: no hay símbolos sobre esferas a la vista)`); continue; }
    if (NOMBRE) await captura(`${NOMBRE}-${s}-lejos-${m}`);
    const rueda = async (n, dy = -120) => { for (let i = 0; i < n; i++) { await c.enviar('Input.dispatchMouseEvent', { type: 'mouseWheel', x: at.x, y: at.y, deltaX: 0, deltaY: dy }); await js('__em3d.despertar(400)'); await esperar(28); } };
    await c.enviar('Input.dispatchMouseEvent', { type: 'mouseMoved', x: at.x, y: at.y });
    // 1. acercándose: de un cuadro al siguiente el símbolo no cambia más que su propia esfera (con holgura)
    const va = await juntar(() => rueda(46)); let salto = 0, ds = '';
    for (let i = 1; i < va.length; i++) for (const id in va[i].L) { const A = va[i - 1].L[id], B = va[i].L[id]; if (!A || !A[1] || !B[1]) continue; const k = Math.abs(Math.log((B[0] / A[0]) / (B[1] / A[1]))); if (k > salto) { salto = k; ds = `${A[0].toFixed(0)}→${B[0].toFixed(0)} px con la esfera ${A[1].toFixed(0)}→${B[1].toFixed(0)}`; } }
    // 2. en el tope, con la cámara quieta y la app dibujando
    await esperar(700);
    const quieto = await juntar(async () => { for (let i = 0; i < 8; i++) { await js('__em3d.despertar(300)'); await esperar(130); } });
    let vaiven = 1, dv = '', apaga = 0;
    const porId = {}; for (const q of quieto) for (const id in q.L) (porId[id] = porId[id] || []).push(q.L[id]);
    for (const id in porId) { const t = porId[id].map((x) => x[1] ? x[0] / x[1] * 100 : x[0]), k = Math.max(1, ...t.slice(1).map((x, i) => Math.max(x / t[i], t[i] / x))); if (k > vaiven) { vaiven = k; dv = `${Math.min(...t).toFixed(0)}–${Math.max(...t).toFixed(0)} % de su esfera`; } const o = porId[id].map((x) => x[2]); apaga = Math.max(apaga, Math.max(...o) - Math.min(...o)); }
    if (NOMBRE) { await captura(`${NOMBRE}-${s}-tope-a-${m}`); await esperar(170); await captura(`${NOMBRE}-${s}-tope-b-${m}`); }
    const cerca = await js(CERCA), porte = Object.values((quieto[quieto.length - 1] || { L: {} }).L).filter((x) => x[1]).map((x) => (x[0] / x[1] / 2).toFixed(2));
    // 3. girando en el tope
    const gira = await juntar(async () => { await js(`__em3d.controls.autoRotate = true; __em3d.controls.autoRotateSpeed = 6`); for (let i = 0; i < 9; i++) { await js('__em3d.despertar(300)'); await esperar(110); } await js(`__em3d.controls.autoRotate = false`); });
    let giro = 0; for (let i = 1; i < gira.length; i++) for (const id in gira[i].L) { const A = gira[i - 1].L[id], B = gira[i].L[id]; if (A && A[1] && B[1]) giro = Math.max(giro, Math.abs(Math.log((B[0] / A[0]) / (B[1] / A[1])))); }
    log(`  ${s} (${at.dice}): al acercarse, salto máx. ×${Math.exp(salto).toFixed(3)} (${ds}) · quieta: ×${vaiven.toFixed(3)} ${dv} en ${quieto.length} cuadros · girando ×${Math.exp(giro).toFixed(3)} · cámara a ${cerca} radios · símbolo/esfera ${porte.slice(0, 4).join(' ')}`);
    if (!SOLO_MIDE) {
      comprobar(quieto.length > 10 && vaiven < 1.01 && apaga < 0.02, `${m}: ${s}: en el tope y sin mover la cámara, ningún símbolo salta de tamaño de un cuadro a otro`);
      comprobar(salto < 0.1 && giro < 0.1, `${m}: ${s}: al acercarse y al girar, el símbolo crece parejo con su esfera`);
      comprobar(cerca > 1.05, `${m}: ${s}: la cámara no entra en ninguna esfera (la más cercana, a ${cerca} radios de su centro)`);
    }
    // 4. media vuelta en el tope, arrastrando: tampoco así entra en una esfera
    let dentro = 9; if (!SOLO_MIDE) for (let i = 0; i < 12; i++) { await js(`(()=>{const a=__em3d,v=a.camera.position.clone().sub(a.controls.target).applyAxisAngle(a.camera.up.clone().set(0,1,0),Math.PI/6);a.camera.position.copy(a.controls.target).add(v);a.controls.update();a.despertar(200);})()`); await esperar(60); dentro = Math.min(dentro, await js(CERCA)); }
    if (!SOLO_MIDE) comprobar(dentro > 1.1, `${m}: ${s}: dando la vuelta entera en el tope, la cámara no entra en ninguna esfera (lo más cerca, ${dentro} radios)`);
    // 5. y al volver queda como al principio
    await rueda(30, 240); await esperar(300);
    if (!SOLO_MIDE) { const v = await js(`(()=>{const a=__em3d; return a.camera.position.distanceTo(a.controls.target);})()`); comprobar(v > 3, `${m}: ${s}: se puede volver a alejar (${v.toFixed(1)})`); }
  }
  await mouseFuera();
}
