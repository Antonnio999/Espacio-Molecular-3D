// Fase 5A (OA 17, “Reacciones en la vida diaria”): cada sección nueva con clics reales, acceso desde el mapa y el
// buscador, solapes con el panel abierto y oculto, y letreros legibles dentro de la zona libre.
//   node tools/probar-clics.mjs --guion=oa17 --salida=oa17 --tamanos=1366x768,1920x1080   (antes: node ../tools/build.mjs)
//   OA17=acceso,evidencias,fermentacion,combustion,oxidacion,rapidez,tipos,neutralizacion,atmosfera (variable de entorno)

const TODAS = 'acceso,evidencias,fermentacion,combustion,oxidacion,rapidez,tipos,neutralizacion,atmosfera';
const PARTES = (process.env.OA17 || TODAS).split(',');

export async function correr(h) {
  const { c, js, esperar, log, comprobar, falla, clic, clicEn, mouseFuera, panel, captura, solapes, ir, tam } = h;
  const W = tam[0];
  const foto = (n) => captura(`${n}_${W}`);
  const enPantalla = (x, y, z = 0) => js(`(()=>{const a=__em3d, q=a.camera.position.clone().set(${x},${y},${z}).project(a.camera), r=a.renderer.domElement.getBoundingClientRect(); return [r.left+(q.x+1)/2*r.width, r.top+(1-q.y)/2*r.height];})()`);
  const tocar = async (x, y, z = 0, pausa = 500) => { await clicEn(...await enPantalla(x, y, z)); await esperar(pausa); await mouseFuera(); };
  const vida = (expr) => js(`__em3d.extra.vida.${expr}`);
  const seccion = () => js(`__em3d.modoId + '-' + __em3d.subId`);
  const anuncio = () => js(`(()=>{const e=document.getElementById('anuncio'); return !e || e.hidden ? '' : e.innerText.replace(/\\s+/g,' ').trim();})()`);
  const jugar = async (pausaFinal = 700) => {
    await clic('#barra .baccion', '', { pausa: 100 });
    await mouseFuera();
    const ok = await js(`new Promise((ok)=>{const t0=performance.now(); const f=()=>{ const b=document.querySelector('#barra .baccion'); if (b && b.dataset.estado==='hecho') ok(true); else if (performance.now()-t0>60000) ok(false); else requestAnimationFrame(f); }; f();})`);
    if (!ok) falla('la animación no llegó al final');
    await esperar(pausaFinal);
  };
  const rapido = () => clic('#barra .rp-vel', '', { pausa: 150 }); // ×2: la prueba no espera de más
  const responder = async (texto) => {
    await clic('#anuncio button', texto, { pausa: 500 });
    comprobar((await anuncio()).includes('✓'), `pregunta respondida: “${texto}”`);
    await mouseFuera();
  };
  // letreros y símbolos a la vista: tamaño de letra en la pantalla y si quedan dentro de lo que no tapan los recuadros
  const letreros = () => js(`(()=>{
    const a = __em3d, H = a.renderer.domElement.clientHeight, Wc = a.renderer.domElement.clientWidth, k = Math.tan(a.camera.fov * Math.PI / 360);
    const libre = a.areaLibre(), chicos = [], fuera = []; let n = 0, menor = 99;
    const p = a.camera.position.clone(), s = a.camera.position.clone();
    a.camera.updateMatrixWorld();
    a.scene.traverseVisible((o) => {
      if (!o.isSprite || !(o.userData.letrero || o.userData.minPx) || o.material.opacity < 0.5) return;
      o.getWorldPosition(p); o.getWorldScale(s);
      const prof = -p.clone().applyMatrix4(a.camera.matrixWorldInverse).z; if (prof <= 0) return;
      const ppu = H / (2 * prof * k), img = o.material.map.image, tam = img.height === 106 ? 72 : 46;
      const px = s.y * ppu * tam / img.height, dice = (o.userData.dice || '').replace(/\\n/g, ' ');
      n++; menor = Math.min(menor, px);
      if (px < 12.9) chicos.push(dice + ' (' + px.toFixed(1) + ' px)');
      if (!o.userData.letrero) return;
      p.project(a.camera);
      const x = (p.x + 1) / 2 * Wc, y = (1 - p.y) / 2 * H, w = s.x * ppu, al = s.y * ppu;
      const x0 = x - o.center.x * w, y0 = y - (1 - o.center.y) * al;
      // margen: un letrero puede asomar un poco en el borde de la zona libre sin meterse bajo un recuadro
      if (x0 < libre.x0 - 10 || x0 + w > libre.x1 + 10 || y0 < libre.y0 - 30 || y0 + al > libre.y1 + 10) fuera.push(dice + ' [' + Math.round(x0) + ',' + Math.round(y0) + ' ' + Math.round(w) + '×' + Math.round(al) + ']');
    });
    return { n, menor: +menor.toFixed(1), chicos, fuera };
  })()`);
  // captura + solapes + letreros, con el panel abierto y oculto
  async function revisar(nombre) {
    for (const estado of ['abierto', 'oculto']) {
      await panel(estado); await esperar(1300); await mouseFuera(); await esperar(300);
      const s = await solapes();
      comprobar(!s.length, `${nombre} [${estado}] sin solapes${s.length ? `: ${s.join(' · ')}` : ''}`);
      const L = await letreros();
      comprobar(!L.chicos.length, `${nombre} [${estado}] letreros de 13 px o más (${L.n}, el menor ${L.menor})${L.chicos.length ? `: ${[...new Set(L.chicos)].slice(0, 6).join(' · ')}` : ''}`);
      comprobar(!L.fuera.length, `${nombre} [${estado}] letreros dentro de la zona libre${L.fuera.length ? `: ${L.fuera.slice(0, 6).join(' · ')}` : ''}`);
      await foto(`${nombre}-${estado}`);
    }
    await panel('abierto'); await esperar(500);
  }

  /* ---------- acceso: mapa del currículum, buscador y tarjeta ---------- */
  async function acceso() {
    log('\n== Acceso desde el mapa, el buscador y el inicio ==');
    await ir('inicio-mapa', 1800);
    await clic('.mp-oa', 'OA 17Reacciones en la vida diaria', { pausa: 700 });
    const n = await js(`document.querySelectorAll('.mp-sec').length`);
    comprobar(n === 9, `el mapa muestra ${n} secciones en OA 17`);
    const s = await solapes(); comprobar(!s.length, `mapa sin solapes ${s.join(' · ')}`);
    await foto('acceso-mapa');
    await clic('.mp-sec', 'Oxidación', { pausa: 1800 });
    comprobar((await seccion()) === 'cotidianas-oxidacion', `desde el mapa se llega a ${await seccion()}`);

    await ir('inicio-tarjetas', 1500);
    for (const palabra of ['fermentacion', 'lluvia acida', 'neutralisacion']) {
      await js(`(()=>{const e=document.querySelector('.pt-buscar'); e.value=''; e.focus(); e.dispatchEvent(new Event('input'));})()`);
      await c.enviar('Input.insertText', { text: palabra });
      await esperar(600);
      const chips = await js(`[...document.querySelectorAll('.pt-res .chip')].map(e=>e.textContent)`);
      comprobar(chips.some((t) => t.includes('OA 17')), `buscar “${palabra}” ofrece OA 17 (${chips.join(' | ')})`);
    }
    await foto('acceso-buscador');
    await clic('.pt-res .chip', 'OA 17', { pausa: 900 });
    await clic('.mp-sec', 'Tipos de reacción', { pausa: 1800 });
    comprobar((await seccion()) === 'cotidianas-tipos', `desde el buscador se llega a ${await seccion()}`);

    await ir('inicio-tarjetas', 1500);
    await js(`(()=>{const e=document.querySelector('.pt-buscar'); e.value=''; e.dispatchEvent(new Event('input'));})()`);
    await ir('inicio-tarjetas', 1500);
    const s2 = await solapes(); comprobar(!s2.length, `inicio sin solapes ${s2.join(' · ')}`);
    await foto('acceso-inicio');
    await clic('.tarjeta', 'Reacciones en la vida diaria', { pausa: 1800 });
    comprobar((await seccion()) === 'cotidianas-evidencias', `la tarjeta abre ${await seccion()}`);
    // las pestañas de abajo cambian de sección
    await clic('#barra .hito b', 'Combustión', { pausa: 1500 });
    comprobar((await seccion()) === 'cotidianas-combustion', `la pestaña abre ${await seccion()}`);
  }

  /* ---------- evidencias ---------- */
  async function evidencias() {
    log('\n== Panel de evidencias ==');
    await ir('cotidianas-evidencias', 2000); await panel('abierto');
    await revisar('evidencias-inicio');
    await tocar(-6.1, 2.8, 0.2); await tocar(-3.05, 2.8, 0.2); // gas y color
    comprobar((await vida('marcadas()')).join() === 'gas,color', `tarjetas marcadas: ${await vida('marcadas()')}`);
    await rapido(); await jugar(1200);
    const e = await vida('estados()');
    comprobar(e[0] === 'bien' && e[1] === 'mal' && e[3] === 'falto', `corrección: ${e.join(',')}`);
    await foto('evidencias-bicarbonato-fin');
    await responder('Sí, se formó');
    const CASOS = ['cobre', 'cal', 'papel', 'hervir', 'hielo'];
    for (const id of CASOS) {
      await clic('#barra .carrusel .cr-f[aria-label="Siguiente"]', '', { pausa: 900 });
      comprobar((await vida('caso()')) === id, `carrusel: ${await vida('caso()')}`);
      await clic('#barra .baccion', '', { pausa: 2000 }); await mouseFuera(); await foto(`evidencias-${id}-medio`);
      await js(`new Promise((ok)=>{const f=()=>{ if (document.querySelector('#barra .baccion').dataset.estado==='hecho') ok(true); else requestAnimationFrame(f); }; f();})`);
      await esperar(900);
      await responder(['hervir', 'hielo'].includes(id) ? 'No, es la misma' : 'Sí, se formó');
      await foto(`evidencias-${id}-fin`);
    }
    await revisar('evidencias-hielo-fin');
  }

  /* ---------- fermentación ---------- */
  async function fermentacion() {
    log('\n== Fermentación ==');
    await ir('cotidianas-fermentacion', 2200); await panel('abierto');
    await tocar(-5.7, -1.2, 1);
    comprobar((await vida('prediccion()')) === 'tibia', `predicción: ${await vida('prediccion()')}`);
    await rapido(); await jugar(900);
    const r = await vida('radios()');
    comprobar(r[0] > r[1] && r[1] > r[3] - 0.01 && r[0] > 1 && r[2] < 0.4, `radios de los globos: ${r.join(' · ')}`);
    await revisar('fermentacion-globo');
    await responder('El calor mató');
    await clic('#barra .segb', 'El pan', { pausa: 1500 });
    await rapido(); await jugar(900);
    comprobar((await vida('alto()')) > 2.8, `la masa creció: ${await vida('alto()')}`);
    await revisar('fermentacion-pan');
    await responder('Por el gas CO₂');
    await clic('#barra .segb', 'Por dentro', { pausa: 1500 });
    await clic('#barra .baccion', '', { pausa: 4000 }); await mouseFuera(); await foto('fermentacion-dentro-medio');
    await js(`new Promise((ok)=>{const f=()=>{ if (document.querySelector('#barra .baccion').dataset.estado==='hecho') ok(true); else requestAnimationFrame(f); }; f();})`);
    await esperar(900);
    await revisar('fermentacion-dentro');
    await responder('Se reordenaron');
  }

  /* ---------- combustión ---------- */
  async function combustion() {
    log('\n== Combustión ==');
    await ir('cotidianas-combustion', 2200); await panel('abierto');
    await rapido(); await jugar(600);
    await revisar('combustion-completa');
    const azul = await vida('color()');
    await clic('#barra .segb', 'Poco', { pausa: 900 });
    comprobar((await vida('aire()')) === 'poco' && (await vida('color()')) !== azul, `la llama cambia de color: ${azul} → ${await vida('color()')}`);
    await jugar(900);
    await revisar('combustion-poco');
    await responder('Cuando falta oxígeno');
    await clic('#barra .segb', 'Muy poco', { pausa: 900 });
    await jugar(600); await foto('combustion-hollin');
    await clic('#barra .segb', 'El motor', { pausa: 1600 });
    const y0 = await vida('piston()');
    await clic('#barra .baccion', '', { pausa: 7200 }); await mouseFuera();
    await foto('combustion-motor-explosion');
    comprobar((await vida('piston()')) !== y0, 'el pistón se mueve');
    await js(`new Promise((ok)=>{const f=()=>{ if (document.querySelector('#barra .baccion').dataset.estado==='hecho') ok(true); else requestAnimationFrame(f); }; f();})`);
    await esperar(900);
    await revisar('combustion-motor');
    await responder('Los gases calientes');
    await clic('#barra .interr', 'Convertidor', { pausa: 500 });
    comprobar((await vida('cat()')) === false, 'se puede sacar el convertidor catalítico');
    await foto('combustion-motor-sin-convertidor');
    await clic('#barra .segb', 'El calefactor', { pausa: 1600 });
    await rapido(); await jugar(900);
    const co = await vida('co()');
    comprobar(co > 0.45, `pieza cerrada: el CO sube (${co})`);
    await revisar('combustion-calefactor-cerrado');
    await responder('No se ve ni se huele');
    await clic('#barra .interr', 'Abrir la ventana', { pausa: 700 });
    await jugar(900);
    comprobar((await vida('co()')) < 0.15, `ventana abierta: CO bajo (${await vida('co()')})`);
    await foto('combustion-calefactor-abierto');
  }

  /* ---------- oxidación ---------- */
  async function oxidacion() {
    log('\n== Oxidación ==');
    await ir('cotidianas-oxidacion', 2200); await panel('abierto');
    await tocar(4.3, -1, 0.85);
    comprobar((await vida('prediccion()')) === 'ambos', `predicción: ${await vida('prediccion()')}`);
    await rapido(); await jugar(900);
    const o = await vida('oxido()');
    comprobar(o[0] === 0 && o[1] === 0 && o[2] === 1, `herrumbre por tubo: ${o.join(' · ')}`);
    await revisar('oxidacion-clavos');
    await responder('Agua y oxígeno');
    await clic('#barra .segb', 'Cómo protegerlo', { pausa: 1600 });
    await rapido(); await jugar(900);
    const p = await vida('oxido()');
    comprobar(p[0] === 1 && p[1] === 0 && p[3] === 0, `protecciones: ${p.join(' · ')}`);
    await revisar('oxidacion-proteger');
    await responder('La capa impide');
  }

  /* ---------- rapidez ---------- */
  async function rapidez() {
    log('\n== Rapidez y choques ==');
    await ir('cotidianas-rapidez', 2200); await panel('abierto');
    await rapido(); await jugar(900);
    const lento = await vida('productos()');
    await revisar('rapidez-templada');
    await responder('Cuando hay más choques');
    await clic('#barra .segb', 'Caliente', { pausa: 600 });
    await clic('#barra .segb', 'Muchas', { pausa: 600 });
    comprobar((await vida('anterior()')) === lento, `queda la curva anterior para comparar (${await vida('anterior()')} productos)`);
    await jugar(900);
    const rap = await vida('productos()');
    comprobar(rap > lento, `caliente y con muchas partículas: ${rap} productos contra ${lento}`);
    await foto('rapidez-caliente');
    await clic('#barra .interr', 'Catalizador', { pausa: 600 });
    await jugar(900);
    await responder('Facilita que los choques');
    // mirar el gráfico en pausa
    const r = await js(`(()=>{const b=document.querySelector('#graficoVivo .gv-svg').getBoundingClientRect(); return [b.left + b.width * 0.4, b.top + b.height * 0.5];})()`);
    await c.enviar('Input.dispatchMouseEvent', { type: 'mouseMoved', x: r[0] - 3, y: r[1] });
    await c.enviar('Input.dispatchMouseEvent', { type: 'mouseMoved', x: r[0], y: r[1] });
    await esperar(500);
    comprobar((await vida('t()')) < 15, `el mouse sobre el gráfico muestra ese instante (t = ${(await vida('t()')).toFixed(1)} s)`);
    await mouseFuera(); await esperar(400);
    await clic('#barra .segb', 'Superficie', { pausa: 1600 });
    await rapido(); await jugar(900);
    const entero = await vida('productos()');
    await clic('#barra .segb', 'Molido', { pausa: 600 });
    await jugar(900);
    const molido = await vida('productos()');
    comprobar(molido > entero, `molido ${molido} contra entero ${entero}`);
    await revisar('rapidez-molido');
    await responder('Porque tiene más superficie');
  }

  /* ---------- tipos ---------- */
  async function tipos() {
    log('\n== Tipos de reacción ==');
    await ir('cotidianas-tipos', 2200); await panel('abierto');
    const CASOS = [['sintesis', 'Síntesis'], ['descomposicion', 'Descomposición'], ['sustitucion', 'Sustitución'], ['doble', 'Doble sustitución']];
    for (const [i, [id, resp]] of CASOS.entries()) {
      if (i) await clic('#barra .carrusel .cr-f[aria-label="Siguiente"]', '', { pausa: 1000 });
      comprobar((await vida('tipo()')) === id, `tipo: ${await vida('tipo()')}`);
      await rapido().catch(() => {});
      await clic('#barra .baccion', '', { pausa: 1900 }); await mouseFuera(); await foto(`tipos-${id}-medio`);
      await js(`new Promise((ok)=>{const f=()=>{ if (document.querySelector('#barra .baccion').dataset.estado==='hecho') ok(true); else requestAnimationFrame(f); }; f();})`);
      await esperar(900);
      await revisar(`tipos-${id}`);
      await responder(resp);
    }
  }

  /* ---------- neutralización ---------- */
  async function neutralizacion() {
    log('\n== Ácidos, bases y neutralización ==');
    await ir('cotidianas-neutralizacion', 2200); await panel('abierto');
    await tocar(-6, -1, 1, 1100); // el primer vaso, tocándolo
    comprobar((await vida('probados()')) === 1, 'al tocar el vaso de limón se le echa repollo');
    for (let i = 0; i < 5; i++) await clic('#barra button', 'Echar en el siguiente vaso', { pausa: 900 });
    const col = await vida('colores()');
    comprobar(col.join() === 'rojo,rojo,morado,azul,verde,amarillo verdoso', `colores: ${col.join(', ')}`);
    await revisar('neutralizacion-repollo');
    await responder('Queda rojo');
    await clic('#barra .segb', 'Neutralizar', { pausa: 1800 });
    comprobar((await vida('ph()')) === 2, `parte en pH ${await vida('ph()')}`);
    await foto('neutralizacion-acido');
    for (let i = 0; i < 4; i++) await clic('#barra button', '+ Gota de base', { pausa: 700 });
    await foto('neutralizacion-mitad');
    for (let i = 0; i < 4; i++) await clic('#barra button', '+ Gota de base', { pausa: 700 });
    await esperar(2200);
    comprobar((await vida('neto()')) === 0 && (await vida('ph()')) === 7 && (await vida('aguas()')) === 8, `neutralizado: pH ${await vida('ph()')}, ${await vida('aguas()')} moléculas de agua`);
    await revisar('neutralizacion-neutro');
    await responder('Agua y sal');
    // el gotero de la base también se toca en la escena
    await tocar(2.1, 3.1, 0.3, 1800);
    comprobar((await vida('neto()')) === -1, `una gota más (tocando el gotero): neto ${await vida('neto()')}, pH ${await vida('ph()')}`);
    await foto('neutralizacion-base');
    await clic('#barra button', '↺ Vaciar', { pausa: 900 });
    comprobar((await vida('neto()')) === 8 && (await vida('gotas()')) === 0, 'vaciar deja el vaso como al principio');
  }

  /* ---------- atmósfera ---------- */
  async function atmosfera() {
    log('\n== Atmósfera ==');
    await ir('cotidianas-atmosfera', 2200); await panel('abierto');
    await revisar('atmosfera-invernadero');
    await clic('#barra .segb', 'Sin gases', { pausa: 700 });
    comprobar((await vida('gases()')) === 0, 'sin gases no quedan moléculas de CO₂');
    await foto('atmosfera-sin-gases');
    await clic('#barra .segb', 'El doble', { pausa: 700 });
    comprobar((await vida('gases()')) === 16, `el doble de CO₂: ${await vida('gases()')} moléculas`);
    await responder('Atrapa parte del calor');
    await clic('#barra .segb', 'Lluvia ácida', { pausa: 1600 });
    await clic('#barra .baccion', '', { pausa: 5000 }); await mouseFuera(); await foto('atmosfera-nubes');
    await js(`new Promise((ok)=>{const f=()=>{ if (document.querySelector('#barra .baccion').dataset.estado==='hecho') ok(true); else requestAnimationFrame(f); }; f();})`);
    await esperar(900);
    comprobar((await vida('lago()')) === 'Lago: pH 4,6', (await vida('lago()')));
    await revisar('atmosfera-lluvia');
    await responder('De gases como');
    await clic('#barra .interr', 'Poner filtros', { pausa: 500 });
    await rapido(); await jugar(900);
    comprobar((await vida('lago()')) === 'Lago: pH 6,8', `con filtros, ${await vida('lago()')}`);
    await foto('atmosfera-filtros');
    await clic('#barra .segb', 'Esmog', { pausa: 3000 });
    await revisar('atmosfera-invierno');
    await clic('#barra .segb', 'Verano', { pausa: 3000 });
    comprobar((await vida('ozono()')) > 3, `en verano aparece ozono (${await vida('ozono()')})`);
    await revisar('atmosfera-verano');
    await clic('#barra .segb', 'Con viento', { pausa: 1500 });
    await responder('La inversión térmica');
    await foto('atmosfera-viento');
  }

  const TODO = { acceso, evidencias, fermentacion, combustion, oxidacion, rapidez, tipos, neutralizacion, atmosfera };
  for (const p of PARTES) await TODO[p]();
}
