// Pantalla de inicio (1.5.0): nada se sale de su tarjeta, con el avance más largo posible en cada una y con cada letra de «Lectura».
//
//   node tools/probar-clics.mjs --guion=portada --tamanos=390x844,844x390,360x740,1366x768,1920x1080 --salida=portada
const LETRAS = [['normal', {}], ['espacio', { lectura: 'espacio' }], ['grande', { lectura: 'grande' }], ['docente', {}], ['menús grandes', {}]];

const VISTAS = ['materia/estados', 'entorno/universo', 'vida/tierra', 'modelos/cuatro', 'atomo/armar', 'tabla/tabla3d', 'sustancias/zoom', 'enlace/formacion', 'fuerzas/geometria', 'experimentos/electrica', 'cargas/electroscopio', 'circuitos/circuito', 'generacion/pila', 'cotidianas/evidencias', 'reacciones', 'conservacion/asado', 'nomenclatura/fabrica', 'estequiometria/mol'];

// lo que sobresale de cada tarjeta (texto de verdad, no cajas) y lo que se corta
const JS_TARJETAS = `(() => {
  const out = [], n = document.querySelectorAll('.tarjeta').length;
  for (const t of document.querySelectorAll('.tarjeta')) {
    if (!t.getClientRects().length) continue;
    const c = t.getBoundingClientRect(), nom = t.querySelector('b').textContent;
    const w = document.createTreeWalker(t, NodeFilter.SHOW_TEXT);
    while (w.nextNode()) {
      const x = w.currentNode; if (!x.textContent.trim() || !x.parentElement.getClientRects().length) continue;
      const g = document.createRange(); g.selectNodeContents(x);
      for (const r of g.getClientRects()) { const d = Math.max(c.left - r.left, r.right - c.right, c.top - r.top, r.bottom - c.bottom); if (d > 0) out.push(nom + ': «' + x.textContent + '» sale ' + d.toFixed(1) + ' px'); }
    }
  }
  const p = document.getElementById('portada'), av = document.querySelectorAll('.tj-av').length;
  const ancha = p.scrollWidth > p.clientWidth + 1 ? [...p.querySelectorAll('*')].filter((e) => e.getClientRects().length && e.getBoundingClientRect().right > p.querySelector('.pt-caja').getBoundingClientRect().right + 1).map((e) => (e.className || e.tagName) + ' ' + Math.round(e.getBoundingClientRect().right - p.querySelector('.pt-caja').getBoundingClientRect().right)).slice(0, 6) : [];
  return { out: [...new Set(out)], n, av, lado: p.scrollWidth - p.clientWidth, ancha };
})()`;

export async function correr({ js, comprobar, esperar, abrirPagina, solapes, captura, tam, donde, docente }) {
  const medida = tam.join('x');
  for (const [nombre, acceso] of LETRAS) {
    donde(`portada:${nombre}`);
    await js(`(() => { for (const k of ['em3d-accesibilidad', 'em3d-ajustes']) localStorage.removeItem(k);
      ${Object.keys(acceso).length ? `localStorage.setItem('em3d-accesibilidad', JSON.stringify(${JSON.stringify({ v: 1, ...acceso })}));` : ''}
      ${nombre === 'menús grandes' ? `localStorage.setItem('em3d-ajustes', JSON.stringify({ v: 2, escala: 'grande' }));` : ''} })()`);
    // una parte vista de cada módulo: es el avance más largo que se escribe («1 de 11 partes vistas»)
    await js(`localStorage.setItem('em3d-progreso', JSON.stringify(Object.fromEntries(${JSON.stringify(VISTAS)}.map((k) => [k, { v: 1, h: {}, n: 0 }]))))`);
    await abrirPagina(); await esperar(200);
    if (nombre === 'docente') await docente(true);
    await esperar(500);
    const m = await js(JS_TARJETAS), s = await solapes();
    comprobar(!m.out.length && m.lado <= 1 && m.av >= 15, `${medida} ${nombre}: ${m.n} tarjetas, ${m.av} con avance, nada se sale${m.out.length ? `: ${m.out.slice(0, 4).join(' · ')}` : ''}${m.lado > 1 ? ` (la pantalla se corre ${m.lado} px: ${m.ancha.join(', ')})` : ''}`);
    comprobar(!s.length, `${medida} ${nombre}: nada encimado${s.length ? `: ${s.join(' · ')}` : ''}`);
    await captura(`${nombre.replace(/\s/g, '-')}_${medida}`);
    if (nombre === 'docente') await docente(false);
  }
  await js(`for (const k of ['em3d-accesibilidad', 'em3d-ajustes', 'em3d-progreso']) localStorage.removeItem(k)`);
}
