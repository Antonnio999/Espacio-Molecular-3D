// Fase 9A (notación matemática configurable): al cambiar una opción de «Notación de los cálculos» en Ajustes solo debe
// cambiar el texto de los bloques `.nm-bloque`. La escena, el reproductor, los deslizadores, lo que se escribió en un
// campo y el foco del teclado no se tocan (regla crítica 4.3.3 del plan). Con probar-clics.mjs (Edge sin pantalla):
//   node tools/probar-clics.mjs --guion=notacion --salida=notacion --tamanos=1366x768,1920x1080,844x390
import fs from 'node:fs';
import path from 'node:path';

// valor que se aprieta en Ajustes (data-v de cada botón) y el rótulo del grupo
const OPCIONES = [
  ['numero', 'Número del resultado', ['irreducible', 'equivalente', 'decimal']],
  ['cifras', 'Cifras significativas', ['2', '3', '4', 'estandar']],
  ['division', 'División', ['barra', 'dospuntos', 'obelo', 'inverso', 'fraccion']],
  ['resta', 'Resta', ['opuesto', 'clasica']],
  ['unidades', 'Análisis dimensional', ['separada', 'integrada']],
];
// secciones con cálculo del estudiante: lo que hay que preparar y qué se puede mover en ellas
const SECCIONES = [
  { id: 'estequiometria-mol', nombre: 'Estequiometría · El mol (Convertir)', antes: (h) => h.clic('.segb', 'Convertir'), deslizador: true },
  { id: 'estequiometria-formula', nombre: 'Estequiometría · Fórmula empírica', reproductor: true, campo: true, deslizador: true },
  { id: 'estequiometria-rendimiento', nombre: 'Estequiometría · Rendimiento', reproductor: true },
  { id: 'conservacion-asado', nombre: 'Conservación de la masa · El asado', reproductor: true, deslizador: true },
  { id: 'experimentos-temperatura', nombre: 'Calor · Equilibrio térmico', reproductor: true },
  { id: 'circuitos-circuito', nombre: 'Circuitos' },
];

export async function correr(h) {
  const { c, js, esperar, log, falla, comprobar, clic, ir, solapes, captura, errores, panel, controlesSala } = h;
  const [W] = h.tam;
  const DIR = path.resolve(import.meta.dirname, '..', 'verificacion', 'notacion');
  fs.mkdirSync(DIR, { recursive: true });
  const foto = (n) => captura(`${n}_${W}`);

  async function escape() {
    const base = { key: 'Escape', code: 'Escape', windowsVirtualKeyCode: 27 };
    await c.enviar('Input.dispatchKeyEvent', { type: 'rawKeyDown', ...base });
    await c.enviar('Input.dispatchKeyEvent', { type: 'keyUp', ...base });
    await esperar(350);
  }
  // apretar una opción de Ajustes sin mover el foco (HTMLElement.click no lo cambia): es lo que hace un clic en la ventana
  const opcion = (rotulo, v) => js(`(()=>{
    const p = [...document.querySelectorAll('#ajustesCuerpo p.ptxt')].find((e) => e.textContent.trim() === ${JSON.stringify(rotulo)});
    const b = p && p.nextElementSibling && p.nextElementSibling.querySelector('.segb[data-v=${JSON.stringify(v)}]');
    if (!b) return false;
    b.click(); return true;
  })()`);
  const bloques = () => js(`[...document.querySelectorAll('.nm-bloque')].filter((e) => !e.hidden && e.getBoundingClientRect().width > 0).map((e) => e.innerText.replace(/\\s+/g, ' ').trim()).join(' || ')`);
  const cuantosBloques = () => js(`[...document.querySelectorAll('.nm-bloque')].filter((e) => !e.hidden && e.getBoundingClientRect().width > 0).length`);

  // lo que no debe cambiar al cambiar la notación
  const leer = () => js(`(()=>{
    const vis = (e) => e.getBoundingClientRect().width > 0 && !e.closest('[hidden]');
    const rango = [...document.querySelectorAll('input[type=range]')].find((e) => vis(e) && !e.closest('#ajustes'));
    const campo = [...document.querySelectorAll('#panel input[type=text]')].find(vis);
    const rep = document.querySelector('#barra .baccion');
    const a = document.activeElement;
    const avance = rep ? (parseFloat((/scaleX\\(([\\d.]+)\\)/.exec(rep.querySelector('.ba-rel').style.transform) || [0, 0])[1]) || 0) : null;
    return {
      deslizador: rango ? rango.value : null,
      campo: campo ? campo.value : null, cursor: campo ? campo.selectionStart : null,
      foco: a ? (a.tagName + '|' + (a.getAttribute('aria-label') || '') + '|' + a.className) : '',
      reproductor: rep ? { avance, estado: rep.dataset.estado } : null,
      seccion: __em3d.modoId + '/' + __em3d.subId,
      marcas: { rango: !!rango && rango.__nm === 1 && rango.isConnected, campo: !!campo && campo.__nm === 1 && campo.isConnected, rep: !!rep && rep.__nm === 1 && rep.isConnected },
    };
  })()`);
  const marcar = () => js(`(()=>{
    const vis = (e) => e.getBoundingClientRect().width > 0 && !e.closest('[hidden]');
    const rango = [...document.querySelectorAll('input[type=range]')].find((e) => vis(e) && !e.closest('#ajustes'));
    const campo = [...document.querySelectorAll('#panel input[type=text]')].find(vis);
    const rep = document.querySelector('#barra .baccion');
    [rango, campo, rep].forEach((e) => { if (e) e.__nm = 1; });
  })()`);

  // cada tamaño parte sin nada guardado y con la ventana de Ajustes ya armada
  await js(`localStorage.clear()`);
  await h.abrirPagina();
  async function armarAjustes() {
    await clic('#btnAjustes', '', { pausa: 500 });
    comprobar(await js(`!!document.querySelector('#ajustesCuerpo .segb[data-v="inverso"]')`), 'Ajustes tiene el grupo «Notación de los cálculos» con sus opciones');
    comprobar(await js(`[...document.querySelectorAll('#ajustesCuerpo h3')].some((e) => e.textContent === 'Notación de los cálculos')`), 'título del grupo «Notación de los cálculos»');
    await clic('.aj-t', 'Clase', { pausa: 200 }); // la notación está en esa categoría
    comprobar((await cuantosBloques()) >= 1, 'el ejemplo de Ajustes es un bloque de notación');
    await escape();
  }
  await ir('estequiometria-mol', 1500);
  await armarAjustes();

  for (const S of SECCIONES) {
    log(`\n· ${S.nombre}`);
    await ir(S.id, 1600);
    await panel('abierto'); // en un celular acostado el recuadro parte plegado
    if (S.antes) await S.antes(h);
    await esperar(500);

    // estado de la sección: deslizador movido, reproductor en marcha, texto a medio escribir con el foco en el campo
    if (S.deslizador) {
      await js(`(()=>{const r=[...document.querySelectorAll('input[type=range]')].find((e)=>e.getBoundingClientRect().width>0 && !e.closest('[hidden]')); if(!r) return; const mn=+r.min, mx=+r.max; r.value=String(mn+(mx-mn)*0.6); r.dispatchEvent(new Event('input',{bubbles:true})); r.dispatchEvent(new Event('change',{bubbles:true}));})()`);
      await esperar(400);
    }
    if (S.reproductor) { await clic('#barra .baccion', '', { pausa: 900 }); await panel('abierto'); } // al reproducir, «Leer» se achica a resumen
    if (S.campo) {
      await js(`(()=>{const e=[...document.querySelectorAll('#panel input[type=text]')].find((x)=>x.getBoundingClientRect().width>0); e.focus();})()`);
      await c.enviar('Input.insertText', { text: '2,0' });
      await esperar(200);
    }
    // en la fórmula empírica los cálculos aparecen cuando el reproductor llega al paso de los mol
    for (let i = 0; i < 40 && !(await cuantosBloques()); i++) await esperar(500);
    comprobar((await cuantosBloques()) >= 1, `${S.nombre}: hay al menos un bloque de cálculo a la vista`);
    await marcar();
    const antes = await leer();
    const textoAntes = await bloques();
    if (S.campo) comprobar(antes.campo === '2,0', `${S.nombre}: el campo tiene lo escrito (“${antes.campo}”)`);
    await foto(`${S.id}_inicio`);

    const distintos = {};
    for (const [clave, rotulo, valores] of OPCIONES) {
      distintos[clave] = new Set([textoAntes]);
      for (const v of valores) {
        const hecho = await opcion(rotulo, v);
        if (!hecho) { falla(`${S.nombre}: no está el botón «${rotulo}» = ${v} en Ajustes`); continue; }
        await esperar(220);
        const ahora = await leer();
        const t = await bloques();
        distintos[clave].add(t);
        const quien = `${S.nombre} · ${clave}=${v}`;
        comprobar(ahora.seccion === antes.seccion, `${quien}: sigue en la misma sección`);
        comprobar(ahora.marcas.rango === (antes.deslizador !== null) && ahora.marcas.campo === (antes.campo !== null) && ahora.marcas.rep === (antes.reproductor !== null),
          `${quien}: el deslizador, el campo y el reproductor son los mismos elementos (no se rehicieron)`);
        comprobar(ahora.deslizador === antes.deslizador, `${quien}: deslizador intacto (${ahora.deslizador})`);
        comprobar(ahora.campo === antes.campo && ahora.cursor === antes.cursor, `${quien}: lo escrito y el cursor intactos`);
        comprobar(ahora.foco === antes.foco, `${quien}: el foco no se movió (${ahora.foco.slice(0, 30)})`);
        if (antes.reproductor) {
          comprobar(ahora.reproductor.avance + 0.001 >= antes.reproductor.avance && !(antes.reproductor.avance > 0.05 && ahora.reproductor.avance === 0),
            `${quien}: el reproductor no se reinició (${antes.reproductor.avance.toFixed(3)} → ${ahora.reproductor.avance.toFixed(3)})`);
        }
        if (v === 'inverso') comprobar(/⁻¹|−1/.test(t), `${quien}: el cálculo usa el inverso multiplicativo (⁻¹)`);
        if (v === 'separada') comprobar(await js(`!!document.querySelector('.nm-bloque .nm-pasos, .nm-bloque .nm-unidad')`), `${quien}: el análisis dimensional aparece separado`);
        if (v === 'irreducible' || v === 'equivalente') comprobar(!/[a-zA-Z]{12,}/.test(t), `${quien}: el texto es legible`);
        const vacios = await js(`[...document.querySelectorAll('.nm-bloque')].filter((e) => !e.hidden && e.getBoundingClientRect().width > 0 && !e.textContent.trim()).length`);
        comprobar(!vacios, `${quien}: ningún bloque queda vacío`);
        const s = await solapes();
        comprobar(!s.length, `${quien}: sin solapes${s.length ? `: ${s.join(' · ')}` : ''}`);
      }
      if (clave !== 'resta') comprobar(distintos[clave].size >= 2, `${S.nombre}: la opción «${clave}» sí cambia el texto de algún bloque`);
    }
    // por último, una opción de cada tipo de golpe, para mirar cómo queda
    await opcion('División', 'inverso'); await opcion('Análisis dimensional', 'separada'); await esperar(300);
    await foto(`${S.id}_inverso-separada`);
    await opcion('División', 'fraccion'); await opcion('Análisis dimensional', 'integrada'); await esperar(200);
    const final = await bloques();
    if (!S.reproductor && !S.deslizador) comprobar(final === textoAntes, `${S.nombre}: con los valores por defecto vuelve a verse lo de antes`);
  }

  /* ---------- las otras dos secciones con bloques: La casa (boleta) y la pila de limones (OA 8/9) ---------- */
  log('\n· La casa y la pila de limones');
  await ir('circuitos-casa', 1800);
  await panel('abierto');
  if (!(await js(`!!document.querySelector('.bo[open]')`))) await clic('.bo summary', 'Boleta del mes', { pausa: 600 }); // la boleta viene plegada
  const casa = await bloques();
  comprobar(/kWh/.test(casa) && /30/.test(casa), `La casa: la boleta muestra el cálculo de kWh (“${casa.slice(0, 70)}”)`);
  await opcion('División', 'inverso'); await opcion('Resta', 'opuesto'); await esperar(300);
  comprobar(/⁻¹|−1/.test(await bloques()), 'La casa: con el inverso multiplicativo la boleta también cambia');
  let s = await solapes();
  comprobar(!s.length, `La casa con inverso: sin solapes${s.length ? `: ${s.join(' · ')}` : ''}`);
  await foto('casa-inverso');
  await opcion('División', 'fraccion'); await opcion('Resta', 'clasica');
  await ir('generacion-pila', 1800);
  await panel('abierto');
  comprobar((await cuantosBloques()) === 0, 'Pila: con la pila de zinc y cobre no hay bloque de cálculo');
  await clic('.cr-f', 'Siguiente', { pausa: 500 }); await clic('.cr-f', 'Siguiente', { pausa: 900 });
  const pila = await bloques();
  comprobar(/3,6/.test(pila) && /0,9/.test(pila), `Pila de 4 limones: el voltaje en serie se escribe con la notación (“${pila.slice(0, 60)}”)`);
  await opcion('Cifras significativas', '3'); await esperar(300);
  comprobar(/3,60/.test(await bloques()), 'Pila de 4 limones: con 3 cifras significativas sale 3,60 V');
  await opcion('Cifras significativas', 'estandar');
  s = await solapes();
  comprobar(!s.length, `Pila: sin solapes${s.length ? `: ${s.join(' · ')}` : ''}`);
  await foto('pila-limones');

  /* ---------- por la ventana de Ajustes con clics reales, y lo guardado ---------- */
  log('\n· Ajustes con clics reales');
  await ir('estequiometria-mol', 1500);
  await panel('abierto');
  await clic('.segb', 'Convertir');
  await esperar(500);
  const base = await bloques();
  await clic('#btnAjustes', '', { pausa: 500 });
  await clic('#ajustesCuerpo .segb', 'Inverso multiplicativo (a · b⁻¹)', { pausa: 500 });
  const conInverso = await bloques();
  comprobar(base !== conInverso && /⁻¹|−1/.test(conInverso), 'clic real en «Inverso multiplicativo»: el cálculo de la sección cambió a a · b⁻¹');
  await clic('#ajustesCuerpo .segb', 'Fracción irreducible', { pausa: 400 });
  await clic('#ajustesCuerpo .segb', '3', { pausa: 400 });
  const guardado = await js(`JSON.parse(localStorage.getItem('em3d-ajustes') || '{}').notacion || null`);
  comprobar(guardado && guardado.division === 'inverso' && guardado.numero === 'irreducible' && guardado.cifras === 3 && guardado.resta === 'clasica' && guardado.unidades === 'integrada',
    `lo elegido se guarda en app.ajustes.notacion con las 5 claves (${JSON.stringify(guardado)})`);
  const aviso = await js(`(document.getElementById('anuncio')?.innerText || '') + (document.getElementById('estadoPanel')?.innerText || '')`);
  log(`  (aviso al cambiar: “${String(aviso).replace(/\s+/g, ' ').trim().slice(0, 60)}”)`);
  await foto('ajustes-notacion');
  await escape();

  await h.abrirPagina();
  await ir('estequiometria-mol', 1500);
  await panel('abierto');
  await clic('.segb', 'Convertir');
  await esperar(500);
  const recargado = await bloques();
  comprobar(/⁻¹|−1/.test(recargado), 'al volver a abrir la página se conserva la notación elegida');

  // un archivo guardado a mano con valores que no existen: se usa la notación de base, sin error
  await js(`localStorage.setItem('em3d-ajustes', JSON.stringify({ notacion: { division: 'raro', cifras: 7, numero: 5, loco: 1 }, tema: 'claro', v: 2 }))`);
  await h.abrirPagina();
  await ir('estequiometria-mol', 1500);
  await panel('abierto');
  await clic('.segb', 'Convertir');
  await esperar(500);
  comprobar(await js(`!!document.querySelector('.nm-bloque .nm-frac')`), 'opciones guardadas inválidas: se usa la notación de base (fracción vertical), sin error');

  // vuelve a lo normal
  await js(`localStorage.clear()`);
  await h.abrirPagina();

  /* ---------- Modo docente con sus controles a la vista: el proyector más justo, con la notación más ancha ---------- */
  if (W === 1366) {
    log('\n· Modo docente');
    const F4 = { key: 'F4', code: 'F4', windowsVirtualKeyCode: 115 };
    const tecla = async () => { await c.enviar('Input.dispatchKeyEvent', { type: 'rawKeyDown', ...F4 }); await c.enviar('Input.dispatchKeyEvent', { type: 'keyUp', ...F4 }); await esperar(1200); };
    await ir('estequiometria-mol', 1500);
    await clic('#btnAjustes', '', { pausa: 500 }); await escape();
    await tecla(); await escape(); // F4 ofrece «Elegir la clase»: Esc la cierra y deja el modo
    comprobar(await js(`document.getElementById('app').classList.contains('docente')`), 'F4 activa el modo docente');
    for (const modo of [['division', 'División', 'inverso'], ['unidades', 'Análisis dimensional', 'separada'], ['numero', 'Número del resultado', 'equivalente']]) {
      await opcion(modo[1], modo[2]);
      for (const sec of ['estequiometria-mol', 'estequiometria-formula', 'estequiometria-rendimiento', 'conservacion-asado', 'experimentos-temperatura', 'circuitos-circuito', 'circuitos-casa']) {
        await ir(sec, 1500);
        await controlesSala();
        if (sec === 'estequiometria-mol') await clic('.segb', 'Convertir', { pausa: 600 });
        if (sec === 'estequiometria-formula') await clic('#barra .baccion', '', { pausa: 5500 });
        let x = await solapes();
        if (x.length) { await esperar(1200); x = await solapes(); }
        comprobar(!x.length, `docente · ${sec} · ${modo[0]}=${modo[2]}: sin solapes${x.length ? `: ${x.join(' · ')}` : ''}`);
        if (sec === 'estequiometria-rendimiento') await foto(`docente-${modo[0]}-${sec}`);
      }
      await opcion(modo[1], { division: 'fraccion', unidades: 'integrada', numero: 'decimal' }[modo[0]]);
    }
    await tecla();
    comprobar(!(await js(`document.getElementById('app').classList.contains('docente')`)), 'F4 sale del modo docente');
  }
  await js(`localStorage.clear()`);
  await h.abrirPagina();
  log(`\nErrores de consola hasta aquí: ${errores.length}`);
  fs.writeFileSync(path.join(DIR, `resumen-${W}.txt`), `errores: ${errores.length}\n`);
}
