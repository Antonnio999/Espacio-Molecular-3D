// Letreros anclados y cámara fluida (1.4.1, bloque A): al acercar, girar y correr la vista los letreros siguen pegados a su punto de la
// escena; el que sale de la pantalla se apaga (nunca queda sujeto al borde), y mover la cámara no le pregunta medidas al navegador.
// No mide tiempos: cuenta. Así da lo mismo en cualquier computador, aunque esté ocupado.
//
//   node tools/probar-clics.mjs --guion=anclaje --salida=anclaje
//   ANCLAJE=entorno-litio,vida-tierra node tools/probar-clics.mjs --guion=anclaje      (solo esas secciones)
const SECCIONES = (process.env.ANCLAJE || 'entorno-litio,vida-tierra,vida-recursos,enlace-ionico,enlace-covalente').split(',');
const FOTOS = ['entorno-litio'];

// En cada cuadro anota, por letrero: a cuántos píxeles de su punto está corrido y si su punto se ve. Y cuenta las lecturas de medidas.
const VIGIA = `(()=>{
  const a = __em3d, V = a.THREE.Vector3, p = new V(), q = new V(), e = new V();
  const foto = () => { const W = innerWidth, H = innerHeight, tan = Math.tan(a.camera.fov * Math.PI / 360), o = [];
    a.camera.updateMatrixWorld();
    a.scene.traverseVisible((s) => { const lt = s.isSprite && s.userData.letrero && s.userData.lt; if (!lt) return;
      s.getWorldPosition(p); s.getWorldScale(e); q.copy(p).applyMatrix4(a.camera.matrixWorldInverse); const prof = -q.z; if (prof <= a.camera.near) { o.push({ s, t: s.userData.dice, op: 0, detras: s.material.opacity }); return; }
      p.project(a.camera); const k = H / (2 * prof * tan), w = e.x * k, h = e.y * k;
      o.push({ s, t: s.userData.dice, op: s.material.opacity, x: (p.x + 1) / 2 * W, y: (1 - p.y) / 2 * H, w, h, l: h / (s.userData.lineas || 1), dx: (lt.centro.x - s.center.x) * w, dy: (s.center.y - lt.centro.y) * h }); });
    return o; };
  const v = window.__vigia = { foto, cuadros: 0, lecturas: 0, conLectura: new Set(), quien: {}, lejos: {}, saltos: 0, sigue: false, antes: new Map() };
  const contar = (o, n) => { const d = Object.getOwnPropertyDescriptor(o, n), nota = () => { if (!v.sigue) return; v.lecturas++; v.conLectura.add(v.cuadros); const l = (new Error().stack.split('\\n')[3] || '').trim().replace(/\\(?file:.*\\/|\\)$/g, ''); v.quien[n + ' ' + l] = (v.quien[n + ' ' + l] || 0) + 1; };
    if (d.get) Object.defineProperty(o, n, { ...d, get() { nota(); return d.get.call(this); } }); else Object.defineProperty(o, n, { ...d, value: function (...x) { nota(); return d.value.apply(this, x); } }); };
  contar(Element.prototype, 'getBoundingClientRect'); contar(Element.prototype, 'getClientRects'); contar(window, 'getComputedStyle');
  for (const n of ['offsetWidth', 'offsetHeight', 'offsetLeft', 'offsetTop']) contar(HTMLElement.prototype, n);
  for (const n of ['clientWidth', 'clientHeight', 'scrollWidth', 'scrollHeight']) contar(Element.prototype, n);
  const mirar = () => { requestAnimationFrame(mirar); if (!v.sigue) return; v.cuadros++;
    for (const l of foto()) { const b = v.antes.get(l.s); if (l.op < 0.12) { v.antes.delete(l.s); continue; }
      // corrido más de una línea (o de 80 px) por más de un instante: despegado. Un salto es un cambio brusco de un cuadro al siguiente
      const d = Math.hypot(l.dx, l.dy); l.n = d > Math.max(80, 1.2 * l.h) ? (b ? b.n : 0) + 1 : 0;
      if (l.n > 24) v.lejos[l.t] = Math.max(v.lejos[l.t] || 0, Math.round(d));
      // al acercarse todo crece junto, también lo corrido que está: eso no es un salto (con el mismo texto se descuenta lo que creció el letrero)
      const mismo = b && b.t === l.t, kx = mismo ? l.w / b.w : 1, ky = mismo ? l.h / b.h : 1;
      if (b && Math.hypot(l.dx - b.dx * kx, l.dy - b.dy * ky) > 14) { v.saltos++; v.cual = b.t + ' → ' + l.t + ' ' + [b.dx, b.dy, b.w, b.h, b.op, l.dx, l.dy, l.w, l.h, l.op].map((n) => +n.toFixed(2)); }
      v.antes.set(l.s, l); } };
  requestAnimationFrame(mirar);
  // en quietud: letreros a la vista cuyo punto quedó fuera de la pantalla
  v.sueltosAhora = () => foto().filter((l) => l.op > 0.12 && (l.x < -2 || l.x > innerWidth + 2 || l.y < -2 || l.y > innerHeight + 2)).map((l) => l.t);
  v.partir = () => { Object.assign(v, { cuadros: 0, lecturas: 0, conLectura: new Set(), quien: {}, lejos: {}, saltos: 0, sigue: true }); v.antes.clear(); };
  v.parar = () => { v.sigue = false; const quien = Object.entries(v.quien).sort((x, y) => y[1] - x[1]).slice(0, 6); return { cuadros: v.cuadros, lecturas: v.lecturas, con: v.conLectura.size, quien, lejos: v.lejos, saltos: v.saltos, cual: v.cual }; };
  return true; })()`;

export async function correr(h) {
  const { js, comprobar, captura, solapes, ir, tam, esperar, c, log } = h;
  const [W, H] = tam, medida = `${W}x${H}`;
  const raton = (type, x, y, extra = {}) => c.enviar('Input.dispatchMouseEvent', { type, x, y, ...extra });
  const libre = () => js(`(()=>{const l=__em3d.areaLibre(); return [(l.x0+l.x1)/2, (l.y0+l.y1)/2].map(Math.round);})()`);
  // un arrastre largo sin soltar: va y vuelve en óvalo alrededor del centro
  async function arrastre(boton, [x, y], { pasos = 50, rx = 200, ry = 110 } = {}) {
    const buttons = boton === 'right' ? 2 : 1;
    await raton('mouseMoved', x, y); await raton('mousePressed', x, y, { button: boton, buttons, clickCount: 1 });
    for (let i = 1; i <= pasos; i++) { const t = i / pasos * Math.PI * 2; await raton('mouseMoved', Math.round(x + rx * Math.sin(t)), Math.round(y + ry * (1 - Math.cos(t)) / 2), { button: boton, buttons }); await esperar(16); }
    await raton('mouseReleased', x, y, { button: boton, buttons: 0, clickCount: 1 });
  }
  const rueda = async ([x, y], n, dy) => { for (let i = 0; i < n; i++) { await raton('mouseWheel', x, y, { deltaX: 0, deltaY: dy }); await esperar(45); } };
  let puesto = false;
  for (const s of SECCIONES) {
    await ir(s, 700);
    if (!puesto) { await js(VIGIA); puesto = true; }
    const m = await libre(), donde = `${medida} · ${s}`;
    const entrada = await solapes(), n0 = await js('__vigia.foto().filter((l) => l.op > 0.12).length');
    comprobar(!entrada.length, `${donde}: al entrar, ${n0} letreros y 0 encimados${entrada.length ? `: ${entrada.join(' · ')}` : ''}`);
    const parte = async (que, hacer) => {
      await js('__vigia.partir()'); await hacer(); await esperar(600); const r = await js('__vigia.parar()');
      const lejos = Object.entries(r.lejos).map(([t, d]) => `${t.replace(/\n/g, ' ')} (${d} px)`), sueltos = await js('__vigia.sueltosAhora()');
      comprobar(!lejos.length && !sueltos.length, `${donde}: ${que}, ningún letrero se despega${lejos.length ? ` · lejos de su punto: ${lejos.slice(0, 4).join(' · ')}` : ''}${sueltos.length ? ` · su punto no se ve: ${sueltos.slice(0, 4).join(' · ')}` : ''}`);
      comprobar(r.saltos === 0, `${donde}: ${que}, ninguno salta de un cuadro a otro (${r.saltos}${r.saltos ? `: ${r.cual}` : ''})`);
      // lo que pesa es en cuántos cuadros se le pregunta (no cuántas veces en uno). Un paso de la animación que cambia la barra o la frase sí mide
      const parteCon = r.con / Math.max(1, r.cuadros);
      comprobar(parteCon < 0.15, `${donde}: ${que}, casi no se le preguntan medidas al navegador (en ${r.con} de ${r.cuadros} cuadros; ${r.lecturas} lecturas)${parteCon >= 0.15 ? ` · ${r.quien.map(([q, k]) => `${q}: ${k}`).join(' | ')}` : ''}`);
    };
    await parte('acercando con la rueda', () => rueda([m[0] + 60, m[1] - 20], 14, -120));
    if (FOTOS.includes(s)) await captura(`a2-${s}-cerca_${medida}`);
    await parte('corriendo la vista con el botón derecho', () => arrastre('right', m, { pasos: 60 }));
    await parte('girando largo rato', () => arrastre('left', m, { pasos: 60 }));
    if (FOTOS.includes(s)) await captura(`a2-${s}-girado_${medida}`);
    await parte('alejando', () => rueda(m, 18, 120));
    // «Centrar vista» devuelve la vista del principio, otra vez sin nada encimado
    await js(`document.getElementById('btnCentrar').click()`); await esperar(1500);
    const fin = await solapes(), n1 = await js('__vigia.foto().filter((l) => l.op > 0.12).length');
    comprobar(!fin.length && n1 >= n0, `${donde}: al centrar vuelven los ${n0} letreros, 0 encimados (${n1})${fin.length ? `: ${fin.join(' · ')}` : ''}`);
  }
  log('');
}
