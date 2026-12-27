// Acercarse de verdad y verse nítido (1.4.1, bloque A): con la rueda sobre un átomo se llega hasta él, las letras no quedan pixeladas, el
// borde de las esferas se ve redondo, el símbolo no crece más que su esfera, y al volver a entrar no queda memoria de video ocupada de más.
// No mide tiempos.
//
//   node tools/probar-clics.mjs --guion=acercar --tamanos=1366x768 --salida=acercar
//   ACERCAR=enlace-covalente node tools/probar-clics.mjs --guion=acercar
const SECCIONES = (process.env.ACERCAR || 'enlace-covalente,enlace-ionico,fuerzas-geometria,materia-estados').split(',');
const VUELTAS = 24, VECES = +(process.env.ACERCAR_VECES || 3); // VECES: cuántas veces se recorren todas

const ATOMO = `(()=>{ const a = __em3d, V = a.THREE.Vector3, p = new V(), e = new V(), l = a.areaLibre(), mx = (l.x0 + l.x1) / 2, my = (l.y0 + l.y1) / 2; let m = null;
  a.camera.updateMatrixWorld();
  a.scene.traverseVisible((o) => { if (!o.isMesh || o.userData.derivado || o.geometry.type !== 'SphereGeometry' || (o.material.transparent && o.material.opacity < 0.5)) return;
    o.getWorldScale(e); if (e.x * o.geometry.parameters.radius < 0.2) return; o.getWorldPosition(p).project(a.camera);
    const X = (p.x + 1) / 2 * innerWidth, Y = (1 - p.y) / 2 * innerHeight, d = Math.hypot(X - mx, Y - my); if (!m || d < m[2]) m = [Math.round(X), Math.round(Y), d]; });
  return m; })()`;
// lo que se ve: la letra más estirada (píxeles de pantalla por píxel de su textura) y la esfera con el borde más quebrado (en píxeles)
const NITIDEZ = `(()=>{ const a = __em3d, V = a.THREE.Vector3, p = new V(), q = new V(), e = new V(), F = a.camera.projectionMatrix.elements[5] * a.renderer.domElement.height / 2, r = { estira: 0, quiebre: 0, letras: 0, bolas: 0 };
  a.camera.updateMatrixWorld();
  const dentro = (s) => { p.copy(s).project(a.camera); return Math.abs(p.x) < 1 && Math.abs(p.y) < 1 && p.z < 1; };
  const bola = (g, pos, esc) => { if (g.type !== 'SphereGeometry') return; const d = pos.distanceTo(a.camera.position), R = esc * g.parameters.radius; if (d <= R * 1.05 || !dentro(pos)) return; const px = R * F / d; if (px < 6) return;
    r.bolas++; const k = px * (1 - Math.cos(Math.PI / g.parameters.widthSegments)); if (k > r.quiebre) { r.quiebre = k; r.cual = g.parameters.widthSegments + ' lados, ' + Math.round(px) + ' px'; } };
  const M = new a.THREE.Matrix4();
  a.scene.traverseVisible((o) => {
    if (o.isSprite && o.userData.opt && o.material.opacity > 0.3) { o.getWorldPosition(q); if (!dentro(q)) return; o.getWorldScale(e); const prof = -p.copy(q).applyMatrix4(a.camera.matrixWorldInverse).z; r.letras++;
      const k = Math.hypot(o.matrixWorld.elements[4], o.matrixWorld.elements[5], o.matrixWorld.elements[6]) * F / prof / o.material.map.image.height; if (k > r.estira) { r.estira = k; r.texto = o.userData.dice; } }
    else if (o.isInstancedMesh) { for (let i = 0; i < o.count; i++) { if (o.userData.cerca && o.userData.cerca.lista.includes(i)) continue; M.fromArray(o.instanceMatrix.array, i * 16).premultiply(o.matrixWorld); bola(o.geometry, q.setFromMatrixPosition(M), M.getMaxScaleOnAxis()); } }
    else if (o.isMesh && !o.userData.molde) bola(o.geometry, o.getWorldPosition(q), o.getWorldScale(e).x); });
  return r; })()`;

export async function correr(h) {
  const { js, esperar, ir, comprobar, captura, tam, c: cdp, log } = h, medida = `${tam[0]}x${tam[1]}`;
  const raton = (type, x, y, extra) => cdp.enviar('Input.dispatchMouseEvent', { type, x, y, ...extra });
  const memoria = [];
  for (let vuelta = 0; vuelta < VECES; vuelta++) {
    for (const s of SECCIONES) {
      await ir(s, 700);
      const en = await js(ATOMO), donde = `${medida} · ${s}`, lejos = await js('__em3d.camera.position.distanceTo(__em3d.controls.target)');
      for (let i = 0; i < VUELTAS; i++) { await raton('mouseWheel', en[0], en[1], { deltaX: 0, deltaY: -120 }); await esperar(30); }
      await esperar(600);
      if (vuelta) continue;
      const radio = await js('__em3d.camera.position.distanceTo(__em3d.controls.target)'), min = await js('__em3d.controls.minDistance');
      comprobar(min <= 1 && radio < 0.34 * lejos, `${donde}: con ${VUELTAS} vueltas de rueda se llega cerca (de ${lejos.toFixed(1)} a ${radio.toFixed(2)}; tope ${min.toFixed(2)})`);
      await esperar(500);
      const n = await js(NITIDEZ);
      comprobar(n.estira < 1.35, `${donde}: ${n.letras} textos a la vista, ninguno pixelado (el más estirado, «${n.texto || ''}»: ${n.estira.toFixed(2)} veces)`);
      comprobar(n.quiebre < 0.75, `${donde}: ${n.bolas} esferas a la vista, todas de borde redondo (la peor se aparta ${n.quiebre.toFixed(2)} px: ${n.cual || '—'})`);
      await captura(`a3-${s}_${medida}`);
    }
    await ir('atomo-particulas', 700);
    memoria.push(await js('({ g: __em3d.renderer.info.memory.geometries, t: __em3d.renderer.info.memory.textures })'));
  }
  // los textos afinados se guardan para no rehacerlos, pero nunca más de 28 (cacheDens, en graficos.js): eso es lo único que puede crecer.
  // las formas finas compartidas (FINAS, en graficos.js) son 6 y se hacen la primera vez que algo se ve así de grande: con átomos que se
  // mueven solos, una puede aparecer recién en la segunda o tercera vuelta. Una fuga, en cambio, crece en todas
  const a = memoria[0], c = memoria.at(-1), siempre = memoria.every((m, i) => !i || m.g > memoria[i - 1].g);
  comprobar(!siempre && c.g <= a.g + 6 && c.t <= a.t + 28, `${medida}: al salir y volver a entrar no se acumula memoria de video (formas ${memoria.map((m) => m.g).join(' → ')}; texturas ${memoria.map((m) => m.t).join(' → ')})`);
  log('');
}
