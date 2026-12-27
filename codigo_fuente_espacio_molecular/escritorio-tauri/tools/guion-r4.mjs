// Bloque R4 de AUDITORIA_REPARACION_111.md: Circuitos y La casa, con clics reales sobre la escena y la interfaz.
//   node tools/probar-clics.mjs --guion=r4 --salida=r4          (antes: node ../tools/build.mjs)
//   R4=circuito,casa,situaciones,boleta,giro,vistas  (variable de entorno) para correr solo algunas partes

const PARTES = (process.env.R4 || 'circuito,casa,situaciones,boleta,giro,vistas').split(',');

// dónde está cada cosa de la casa (casa.js)
const APARATO = { inc: [-1.4, 2.4], led: [0.2, -0.45], tv: [-2.55, -2.15], estufa: [0.25, -2.65], hervidor: [2.7, -1.6], micro: [5, -1.65], refri: [7.45, -1.55], lavadora: [5, 1.5] };
const PALANCA = { general: [-6.85, 1.5], dif: [-6.85, 0.6], luz: [-6.85, -0.3], enchufes: [-6.85, -1.2], cocina: [-6.85, -2.1] }; // 1.4.1: el tablero quedó más cerca (la casa se ve más grande)
const NOMBRE = { inc: 'Incandescente', led: 'LED', tv: 'Televisor', estufa: 'Estufa', hervidor: 'Hervidor', micro: 'Microondas', refri: 'Refrigerador', lavadora: 'Lavadora' };

export async function correr(h) {
  const { c, js, esperar, log, comprobar, clic, clicEn, arrastrar, mouseFuera, panel, captura, solapes, ir, ponerTam, tam } = h;

  const letreros = () => js(`(()=>{const o=[]; __em3d.scene.traverseVisible(x=>{ if (x.userData.texto) o.push(x.userData.texto); }); return o;})()`);
  const hay = async (re) => (await letreros()).some((t) => re.test(t));
  const enPantalla = (x, y, z = 0) => js(`(()=>{const q=__em3d.camera.position.clone().set(${x},${y},${z}).project(__em3d.camera); const r=__em3d.renderer.domElement.getBoundingClientRect(); return [r.left+(q.x+1)/2*r.width, r.top+(1-q.y)/2*r.height];})()`);
  // clic de verdad sobre un objeto de la escena: antes se comprueba que nada de la interfaz lo tape
  async function tocar3D(x, y, z = 0.4, { pausa = 500, nombre = '' } = {}) {
    const [sx, sy] = await enPantalla(x, y, z);
    const libre = await js(`(()=>{const e=document.elementFromPoint(${sx}, ${sy}); return e === __em3d.renderer.domElement ? '' : (e ? (e.id || e.closest('[id]')?.id || e.className || e.tagName).toString() : 'fuera de la pantalla');})()`);
    if (libre) { comprobar(false, `TAPADO en la escena: ${nombre} (encima está ${libre})`); return false; }
    await clicEn(sx, sy);
    await esperar(pausa);
    return true;
  }
  const aparato = (id, o) => tocar3D(...APARATO[id], 0.6, { nombre: id, ...o });
  const palanca = (id, o) => tocar3D(...PALANCA[id], -0.6, { nombre: `palanca ${id}`, ...o });

  const tablero = () => js(`(()=>{const p=document.querySelector('.pd-casa'); if (!p) return null;
    const filas={}; const ids=['general','dif','luz','enchufes','cocina'];
    [...p.querySelectorAll('.tb-fila')].forEach((f,i)=>{ filas[ids[i]] = { valor: f.querySelector('b').textContent, abajo: !f.querySelector('em').hidden, mal: f.classList.contains('mal') }; });
    const t=p.querySelector('.tb-tarjeta'), dd=[...t.querySelectorAll('dd')].map(e=>e.textContent);
    return { potencia: p.querySelector('.tb-pot b').textContent, filas, titulo: t.querySelector('h3').textContent, que: dd[0], porque: dd[1], como: dd[2], mal: t.classList.contains('mal') };
  })()`);
  // Fase 10A: la pregunta de cierre vive en la caja del botón «Preguntas» (cartelP); el cartel de arriba (cartel) es solo guía o aviso
  const cartel = () => js(`(()=>{const a=document.getElementById('anuncio'); if (!a || a.hidden || !a.getBoundingClientRect().width) return {visible:false, texto:''};
    return { visible:true, tipo:a.dataset.tipo, texto:a.textContent.replace(/\\s+/g,' ') };})()`);
  const cartelP = () => js(`(()=>{const c=document.getElementById('preguntasCaja'); const abierta=c && !c.hidden && c.getBoundingClientRect().width>0;
    if (!abierta && !__em3d.anuncio.hayPregunta()) return { visible:false, tipo:null, texto:'' };
    if (!abierta) __em3d.anuncio.abrirPreguntas(true); const t=c.textContent.replace(/\\s+/g,' '); if (!abierta) __em3d.anuncio.cerrarPreguntas();
    return { visible:true, tipo:'pregunta', texto:t };})()`);
  const respCaja = async (texto, sel = '.btn') => { await js(`__em3d.anuncio.abrirPreguntas(true)`); await esperar(300); await clic(`#preguntasCaja ${sel}`, texto, { pausa: 700 }); };
  const cerrarCaja = () => js(`__em3d.anuncio.cerrarPreguntas()`);
  const prendido = async (id) => (await letreros()).includes(`● ${NOMBRE[id]}`);
  const botonVisible = (t) => js(`[...document.querySelectorAll('#barra button, #panel button')].some(b => b.textContent.trim() === ${JSON.stringify(t)} && b.getBoundingClientRect().width > 0)`);
  const abajo = (t) => Object.entries(t.filas).filter(([, f]) => f.abajo).map(([k]) => k).join() || 'ninguna';
  async function entrarCasa(estado = 'abierto') {
    await ir('tabla-tabla3d', 300);
    await ir('circuitos-casa', 2200);
    await panel(estado);
    await mouseFuera();
    await esperar(900);
  }
  const terminado = async (tope = 25000) => {
    const t0 = Date.now();
    while ((await js(`document.querySelector('#barra .baccion')?.dataset.estado`)) !== 'hecho' && Date.now() - t0 < tope) await esperar(200);
    await esperar(600);
  };

  /* ---------- R4.1 circuitos en serie y en paralelo ---------- */
  async function circuito() {
    log('\n== Circuitos (R4.1) ==');
    await ir('circuitos-circuito', 2200);
    comprobar(await hay(/^Cada ampolleta recibe 3 V de 6 V$/), 'serie con 2: “Cada ampolleta recibe 3 V de 6 V”');
    comprobar(!(await hay(/corta el camino/)), 'circuito cerrado: sin el aviso de corte');
    const mueven = async () => {
      const foto = () => js(`(()=>{const o=[]; __em3d.scene.traverseVisible(x=>{ if (x.isMesh && x.scale.x === 0.1) o.push(x.position.x.toFixed(2)+','+x.position.y.toFixed(2)); }); return o.join();})()`);
      const a = await foto(); await esperar(500); return a !== (await foto());
    };
    comprobar(await mueven(), 'los electrones se mueven');
    await captura('circuito-serie');
    await tocar3D(-4.6, -2.45, 0, { pausa: 900, nombre: 'interruptor' });
    comprobar((await hay(/^Aquí se corta el camino$/)) && (await hay(/^Sin corriente/)), 'interruptor abierto: “Aquí se corta el camino” y sin voltaje');
    comprobar(!(await mueven()), 'abierto: los electrones quedan quietos');
    await captura('circuito-interruptor-abierto');
    await tocar3D(-4.6, -2.45, 0, { pausa: 700, nombre: 'interruptor' });
    await tocar3D(-2, 3.45, 0.2, { pausa: 1200, nombre: 'ampolleta A1' });
    comprobar(await hay(/^Aquí se corta el camino$/), 'serie sin una ampolleta: el aviso aparece en el portalámparas');
    comprobar(!(await mueven()), 'serie cortada: los electrones quedan quietos');
    // la ampolleta suelta sube y no debe chocar con el multímetro
    const [, suelta] = await enPantalla(-2, 2.6 + 0.75 + 0.95 + 0.62, 0.2);
    const medidor = await js(`__em3d.letreros.medir().find(l => l.t.startsWith('Multímetro'))`);
    comprobar(suelta > medidor.y + medidor.h / 2, `la ampolleta suelta queda ${Math.round(suelta - medidor.y - medidor.h / 2)} px bajo el multímetro`);
    await captura('circuito-serie-suelta');
    await tocar3D(-2, 4.1, 0.2, { pausa: 800, nombre: 'ampolleta suelta' });
    comprobar(!(await hay(/corta el camino/)), 'al volver a ponerla se quita el aviso');
    await clic('#barra .segb', 'Paralelo', { pausa: 900 });
    comprobar(await hay(/^Cada ampolleta recibe los 6 V$/), 'paralelo: “Cada ampolleta recibe los 6 V”');
    await tocar3D(-2.7, 0.25, 0.2, { pausa: 900, nombre: 'ampolleta en paralelo' });
    comprobar(!(await hay(/corta el camino/)) && (await mueven()), 'paralelo con una suelta: la otra sigue y no se anuncia un corte total');
    await captura('circuito-paralelo-suelta');
    await panel('oculto');
    for (let i = 0; i < 3; i++) await clic('#barra button', '+ Ampolleta', { pausa: 500 });
    const a = await cartel();
    comprobar(a.visible && /Caben 4/.test(a.texto), 'con el recuadro oculto, al pasar de 4 sale “Caben 4 ampolletas”');
    await panel('abierto');
  }

  /* ---------- cada aparato y cada palanca, con el recuadro abierto y oculto ---------- */
  async function casa() {
    for (const estado of ['abierto', 'oculto']) {
      log(`\n== La casa: aparatos y palancas (recuadro ${estado}) ==`);
      await entrarCasa(estado);
      for (const id of Object.keys(APARATO)) {
        const antes = await prendido(id);
        await aparato(id);
        const despues = await prendido(id);
        await aparato(id);
        comprobar(antes !== despues && (await prendido(id)) === antes, `${id}: se enciende y se apaga (${(await tablero()).potencia})`);
      }
      await aparato('led'); await aparato('tv');
      for (const id of Object.keys(PALANCA)) {
        await palanca(id, { pausa: 700 });
        const t = await tablero();
        const sinLuz = id === 'general' || id === 'dif' ? !(await prendido('led')) && !(await prendido('tv')) && !(await prendido('refri'))
          : id === 'luz' ? !(await prendido('led')) && (await prendido('tv'))
            : id === 'enchufes' ? !(await prendido('tv')) && (await prendido('led')) : !(await prendido('refri')) && (await prendido('led'));
        comprobar(t.filas[id].abajo && abajo(t) === id && sinLuz, `palanca ${id}: baja y corta lo suyo (abajo: ${abajo(t)}, ${t.potencia})`);
        await palanca(id, { pausa: 700 });
        comprobar(abajo(await tablero()) === 'ninguna' && (await prendido('refri')), `palanca ${id}: al subirla vuelve la luz`);
      }
      await palanca('general'); await aparato('hervidor', { pausa: 300 });
      const a = await cartel();
      comprobar(a.visible && /sin luz/.test(a.texto), 'sin luz, encender un aparato lo explica');
      await palanca('general');
      await aparato('hervidor'); await aparato('tv'); await aparato('led');

      log(`— sobrecarga a mano (recuadro ${estado})`);
      await aparato('led'); await aparato('hervidor'); await aparato('micro', { pausa: 5000 });
      let t = await tablero();
      comprobar(t.filas.cocina.valor === '15,2 de 16 A' && abajo(t) === 'ninguna', `con 3 aparatos en la cocina: ${t.filas.cocina.valor}, no salta`);
      await aparato('lavadora', { pausa: 1600 });
      t = await tablero();
      comprobar(t.filas.cocina.valor === '17,5 de 16 A' && abajo(t) === 'ninguna' && (await hay(/^⚠ Cable caliente: 17,5 A$/)), `con la lavadora: ${t.filas.cocina.valor}, el cable se calienta antes de saltar`);
      await captura(`casa-caliente-${estado}`);
      await esperar(2800);
      t = await tablero();
      comprobar(abajo(t) === 'cocina' && (await prendido('led')), `salta solo la cocina y la luz sigue (abajo: ${abajo(t)})`);
      comprobar(t.titulo === 'Saltó el automático' && /17,5 A/.test(t.que), `la tarjeta dice: “${t.titulo}: ${t.que.slice(0, 60)}…”`);
      let q = await cartel();
      comprobar(q.visible && /saltó el automático/i.test(q.texto), `y el cartel avisa: “${q.texto.slice(0, 70)}…”`);
      await captura(`casa-salto-${estado}`);
      await palanca('cocina', { pausa: 5000 });
      t = await tablero();
      q = await cartel();
      comprobar(abajo(t) === 'cocina' && t.titulo === 'Volvió a saltar' && /sin apagar nada/.test(t.que), `subir la palanca sin apagar nada: vuelve a saltar (“${t.titulo}”)`);
      comprobar(q.visible && /Volvió a saltar/.test(q.texto), `y lo explica: “${q.texto.slice(0, 80)}…”`);
      await captura(`casa-volvio-${estado}`);
      await aparato('lavadora'); await palanca('cocina', { pausa: 4500 });
      t = await tablero();
      comprobar(abajo(t) === 'ninguna' && (await prendido('hervidor')), `apagando la lavadora, la palanca se queda arriba (${t.filas.cocina.valor})`);
      // la pregunta de cierre
      await esperar(3500);
      // Fase 10A: las preguntas pendientes se juntan en el botón «Preguntas»: se abre la caja y se va a la que corresponde
      const hayQ = await js(`(()=>{ __em3d.anuncio.abrirPreguntas(true); const c = document.getElementById('preguntasCaja'), t = () => c.querySelector('.pq-cuerpo').textContent;
        for (const b of [...c.querySelectorAll('.pq-num')]) { if (/saltó el automático/.test(t())) break; b.click(); } return /saltó el automático/.test(t()); })()`);
      comprobar(hayQ, 'sale la pregunta “¿Por qué saltó el automático?”');
      await respCaja('Pasaba demasiada corriente');
      comprobar(/✓/.test((await cartelP()).texto), 'respuesta correcta');
      await cerrarCaja();
    }
    await panel('abierto');
  }

  /* ---------- las tres situaciones guiadas ---------- */
  async function situaciones() {
    for (const estado of ['abierto', 'oculto']) {
      log(`\n== Las 3 situaciones (recuadro ${estado}) ==`);
      await entrarCasa(estado);
      // sobrecarga
      await clic('#barra .baccion', 'Ver la sobrecarga', { pausa: 2000 });
      let t = await tablero();
      comprobar(t.titulo === 'Todavía aguanta' && t.filas.cocina.valor === '15,2 de 16 A', `sobrecarga, paso 1: ${t.filas.cocina.valor} (“${t.titulo}”)`);
      await esperar(3500);
      t = await tablero();
      comprobar(t.titulo === 'El cable se calienta' && abajo(t) === 'ninguna', 'paso 2: el cable se calienta');
      await terminado();
      t = await tablero();
      comprobar(abajo(t) === 'cocina' && t.titulo === 'Saltó el automático' && (await prendido('led')), `paso 3: salta solo la cocina (abajo: ${abajo(t)})`);
      await captura(`sit-sobrecarga-${estado}`);
      await palanca('cocina', { pausa: 5200 });
      t = await tablero();
      comprobar(abajo(t) === 'cocina' && t.titulo === 'Volvió a saltar', `al subir la palanca sin apagar nada: “${t.titulo}”`);

      // cortocircuito
      await clic('#barra .segb', 'Cortocircuito', { pausa: 900 });
      comprobar(abajo(await tablero()) === 'ninguna', 'al elegir Cortocircuito la casa vuelve a partir');
      await clic('#barra .baccion', 'Ver el cortocircuito', { pausa: 3700 });
      t = await tablero();
      comprobar(abajo(t) === 'enchufes' && (await hay(/Falla aquí/)), `los cables se tocan: corta el automático de enchufes al instante (abajo: ${abajo(t)})`);
      await captura(`sit-corto-${estado}`);
      await terminado();
      await palanca('enchufes', { pausa: 900 });
      t = await tablero();
      comprobar(abajo(t) === 'enchufes' && /Volvió a saltar/.test(t.titulo), `sin reparar, al subir la palanca: “${t.titulo}”`);
      comprobar(/falla sigue/.test((await cartel()).texto), 'y el cartel lo explica');
      await clic('#barra button', 'Reparar la falla', { pausa: 700 });
      await palanca('enchufes', { pausa: 1200 });
      t = await tablero();
      comprobar(abajo(t) === 'ninguna' && (await prendido('estufa')) && !(await hay(/Falla aquí/)), 'reparada la falla, la palanca se queda arriba');
      comprobar(!(await botonVisible('Reparar la falla')), 'y el botón “Reparar la falla” desaparece');

      // fuga a tierra
      await clic('#barra .segb', 'Fuga a tierra', { pausa: 900 });
      await clic('#barra .baccion', 'Ver la fuga', { pausa: 1500 });
      t = await tablero();
      comprobar(t.titulo === 'Todo normal' && (await hay(/^Van 9,1 A · vuelven 9,1 A$/)), 'paso 1: van 9,1 A y vuelven 9,1 A');
      await captura(`sit-fuga1-${estado}`);
      await esperar(3500);
      t = await tablero();
      comprobar(/carcasa/.test(t.titulo) && abajo(t) === 'ninguna', `paso 2: ${t.titulo}, nada salta todavía`);
      await captura(`sit-fuga2-${estado}`);
      await esperar(3500);
      t = await tablero();
      comprobar(t.titulo === 'Con cable de tierra' && abajo(t) === 'dif', `paso 3: con tierra corta el diferencial (abajo: ${abajo(t)})`);
      await captura(`sit-fuga3-${estado}`);
      await esperar(2500);
      t = await tablero();
      comprobar(/9,20 A y vuelven 9,09 A/.test(t.que) && t.filas.dif.valor === 'fuga 0,11 A', `paso 4: “${t.que}”`);
      { const c = await cartel(); comprobar(!/cortó/.test(c.visto) || abajo(t) === 'dif', `paso 4: no queda el aviso del paso anterior [${c.tipo}: ${c.texto}]`); }
      await captura(`sit-fuga4-persona-${estado}`);
      await terminado();
      t = await tablero();
      comprobar(abajo(t) === 'dif' && t.titulo === 'El diferencial cortó', `corta el diferencial y no el automático (abajo: ${abajo(t)})`);
      await captura(`sit-fuga4-cortado-${estado}`);
      await clic('#barra .interr', '¿Y sin diferencial?', { pausa: 2500 });
      t = await tablero();
      comprobar(t.titulo === 'Sin diferencial: peligro' && abajo(t) === 'ninguna' && (await hay(/^⚠ Peligro$/)) && (await hay(/^Sin diferencial$/)),
        `sin diferencial: nada corta y queda el peligro (${t.filas.cocina.valor})`);
      comprobar(/NO salta/.test(t.porque), `“${t.porque}”`);
      { const c = await cartel(); comprobar(!/diferencial cortó/.test(c.visto), `sin diferencial: no queda el aviso de que cortó [${c.tipo}: ${c.texto}]`); }
      await captura(`sit-fuga-sin-dif-${estado}`);
      await clic('#barra .interr', '¿Y sin diferencial?', { pausa: 1200 });
      t = await tablero();
      comprobar(abajo(t) === 'dif', 'al quitar el interruptor vuelve a cortar el diferencial');
      // seguir a mano: la falla sigue hasta repararla
      await terminado(8000);
      await palanca('dif', { pausa: 900 });
      t = await tablero();
      comprobar(abajo(t) === 'dif' && /falla sigue/.test(t.titulo), `sin reparar, al subir el diferencial: “${t.titulo}”`);
      await clic('#barra button', 'Reparar la falla', { pausa: 700 });
      await palanca('dif', { pausa: 1200 });
      t = await tablero();
      comprobar(abajo(t) === 'ninguna' && (await prendido('hervidor')), 'reparado, el diferencial se queda arriba');
      // pausa, pasos y volver al principio
      await clic('#barra .segb', 'Fuga a tierra', { pausa: 700 });
      await clic('#barra .rp-paso[data-paso="4"]', '', { pausa: 900 }); // Fase 10A: elegir un paso ya deja la escena en pausa (antes había que pulsar «Ver la fuga» para detenerla)
      const a = (await tablero()).titulo;
      await esperar(2500);
      comprobar((await tablero()).titulo === a, `en pausa la escena se queda quieta (“${a}”)`);
      await clic('#barra .rp-b', '', { n: 0, pausa: 900 });
      t = await tablero();
      comprobar(t.titulo === 'Fuga a tierra' && abajo(t) === 'ninguna', 'el botón de volver deja la casa como al principio');
    }
    await panel('abierto');
  }

  /* ---------- la boleta ---------- */
  async function boleta() {
    log('\n== Boleta del mes ==');
    await entrarCasa();
    await clic('#panel summary', 'Boleta del mes', { pausa: 600 });
    const ver = () => js(`({ orden: [...document.querySelectorAll('#panel .bo-fila')].map(f => +f.querySelector('.bo-kwh').textContent.replace(' kWh','').replace(',','.')),
      formula: document.querySelector('#panel .bo-formula').textContent.replace(/\\s+/g,' '), frase: document.querySelector('#panel .bo-frase').textContent,
      total: [...document.querySelectorAll('#panel .bo .ley')].map(e => e.innerText.replace(/\\s+/g,' ')).join(' · ') })`);
    let b = await ver();
    comprobar(b.orden.length === 8 && b.orden.every((x, i) => !i || b.orden[i - 1] >= x), `8 aparatos ordenados por gasto: ${b.orden.join(' · ')}`);
    comprobar(b.formula === 'Hervidor2.000 W · 0,5 h · 30 días1.000 = 30 kWh', b.formula);
    comprobar(/El hervidor tiene más potencia, pero el refrigerador gasta más: 45 kWh contra 30/.test(b.frase), b.frase);
    await captura('boleta');
    await clic('#panel .bo-nom', 'Televisor', { pausa: 400 });
    comprobar((await ver()).formula.startsWith('Televisor100 W · 4 h'), (await ver()).formula);
    await clic('#panel button[aria-label="Más horas: Televisor"]', '', { pausa: 400 });
    comprobar((await ver()).formula === 'Televisor100 W · 5 h · 30 días1.000 = 15 kWh', (await ver()).formula);
    await clic('#panel button[aria-label="Menos horas: Hervidor"]', '', { pausa: 400 });
    comprobar((await ver()).formula.startsWith('Hervidor2.000 W · 0 h'), (await ver()).formula);
    await clic('#panel button[aria-label="Más horas: Hervidor"]', '', { pausa: 400 });
    const antes = (await ver()).total;
    await js(`(()=>{const e=document.querySelector('#panel .bo input[type=number]'); e.value=300; e.dispatchEvent(new Event('input',{bubbles:true}))})()`);
    await esperar(400);
    b = await ver();
    comprobar(b.total !== antes, `a $300 el kWh: ${b.total}`);
    // el disco del medidor gira según la potencia
    const disco = () => js(`(()=>{let r=0; __em3d.scene.traverseVisible(o=>{ if (o.geometry && o.geometry.type==='CylinderGeometry' && o.geometry.parameters.radiusTop===0.42) r=o.rotation.y; }); return r;})()`);
    const giro = async () => { const a = await disco(); await esperar(1500); return (await disco()) - a; };
    if (tam[0] <= 900) await panel('oculto'); // en celular «Leer» tapa la casa
    const lento = await giro();
    await aparato('estufa');
    const rapido = await giro();
    comprobar(lento > 0 && rapido > lento * 3, `el disco del medidor gira más rápido con la estufa (${lento.toFixed(2)} → ${rapido.toFixed(2)} rad en 1,5 s)`);
  }

  /* ---------- girar hasta los topes, arrastrando de verdad ---------- */
  async function giro() {
    log('\n== Giro hasta los topes ==');
    await entrarCasa();
    for (const id of ['led', 'hervidor', 'tv', 'lavadora']) await aparato(id);
    let previo = 0;
    for (const [nombre, dx] of [['derecha', -1], ['izquierda', 1]]) {
      // se arrastra desde un lugar libre de la escena, sobre el techo
      const [x, y] = await enPantalla(0, 4.6, 0);
      const largo = Math.min(420, tam[0] * 0.4); // en un celular 420 px se salen de la pantalla
      for (let i = 0; i < (largo < 420 ? 2 : 3); i++) await arrastrar([x, y - 40], [x + dx * largo, y - 40], { pausa: 300 });
      await esperar(1200);
      const g = await js(`Math.round(Math.atan2(__em3d.camera.position.x - __em3d.controls.target.x, __em3d.camera.position.z - __em3d.controls.target.z) * 180 / Math.PI)`);
      // Fase 10A: el giro es libre (360°); el tope de ±75° de antes ya no existe
      comprobar(nombre === 'derecha' ? Math.abs(g) > 76 : Math.abs(g - previo) > 40, `hacia la ${nombre} el giro pasa del tope de antes y llega a ${g}°`);
      previo = g;
      await mouseFuera(); await esperar(500);
      await captura(`giro-${nombre}`);
    }
  }

  /* ---------- capturas y solapes a dos tamaños ---------- */
  async function vistas() {
    log('\n== Vistas a 1366×768 y 1920×1080 ==');
    for (const tam of [[1366, 768], [1920, 1080]]) {
      await ponerTam(tam);
      for (const seccion of ['circuitos-circuito', 'circuitos-casa']) {
        await ir('tabla-tabla3d', 300);
        await ir(seccion, 2000);
        if (seccion === 'circuitos-casa') for (const id of ['led', 'inc', 'tv', 'hervidor']) await aparato(id, { pausa: 250 });
        for (const estado of ['abierto', 'oculto']) {
          await panel(estado);
          await mouseFuera();
          await esperar(1500);
          const sol = await solapes();
          const L = await js(`__em3d.letreros.medir()`);
          const vis = L.filter((l) => l.op > 0.1);
          const chicos = vis.filter((l) => l.h < 11.95);
          const apagados = L.filter((l) => l.op <= 0.5).map((l) => l.t);
          const libre = await js(`__em3d.areaLibre()`);
          const fuera = vis.filter((l) => l.x < libre.x0 || l.x > libre.x1 || l.y > libre.y1).map((l) => l.t);
          comprobar(!sol.length && !chicos.length && !apagados.length && !fuera.length,
            `${tam[0]} ${seccion} · ${estado}: ${sol.length ? sol.join(' | ') : '0 solapes'}${chicos.length ? ` · bajo 12 px: ${chicos.map((l) => l.t).join(', ')}` : ''}${apagados.length ? ` · apagados: ${apagados.join(', ')}` : ''}${fuera.length ? ` · fuera de la zona libre: ${fuera.join(', ')}` : ''} · ${vis.length} textos, el menor ${Math.min(...vis.map((l) => l.h)).toFixed(1)} px`);
          await captura(`vista-${tam[0]}-${seccion.split('-')[1]}-${estado}`);
        }
        await panel('abierto');
      }
    }
    await ponerTam([1366, 768]);
  }

  const TAREAS = { circuito, casa, situaciones, boleta, giro, vistas };
  for (const p of PARTES) await TAREAS[p]();
}
