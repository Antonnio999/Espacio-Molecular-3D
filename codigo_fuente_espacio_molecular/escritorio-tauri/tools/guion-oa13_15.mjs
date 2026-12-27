// Fase 6A (8.° básico, Química OA 13 “Átomos y sustancias” y OA 15 “Elementos y vida”): las nueve pestañas con clics
// reales, acceso desde el mapa, el buscador y el inicio, solapes con el panel abierto y oculto, letreros legibles
// dentro de la zona libre y los 23 hitos.
//   node tools/probar-clics.mjs --guion=oa13_15 --salida=oa13_15 --tamanos=1366x768,1920x1080  (antes: node ../tools/build.mjs)
//   OA=acceso,zoom,clasificar,alotropos,tierra,carbono,nitrogeno,cadenas,traza,recursos (variable de entorno)
import { ayudantes } from './guion-comun.mjs';

const TODAS = 'acceso,zoom,clasificar,alotropos,tierra,carbono,nitrogeno,cadenas,traza,recursos';
const PARTES = (process.env.OA || TODAS).split(',');
const MODO = { zoom: 'sustancias', clasificar: 'sustancias', alotropos: 'sustancias', tierra: 'vida', carbono: 'vida', nitrogeno: 'vida', cadenas: 'vida', traza: 'vida', recursos: 'vida' };
const HITOS = { zoom: 4, clasificar: 4, alotropos: 3, tierra: 2, carbono: 2, nitrogeno: 2, cadenas: 2, traza: 2, recursos: 2 };

export async function correr(h) {
  const { c, js, esperar, log, comprobar, clic, mouseFuera, panel, captura, solapes, ir } = h;
  const { foto, tocar, vida, seccion, anuncio, hayPregunta, jugar, rapido, responder, revisar } = ayudantes(h);
  const dicho = () => js(`(()=>{const l=[]; __em3d.scene.traverseVisible(o=>{ if(o.isSprite && o.userData.dice) l.push(o.userData.dice.replace(/\\n/g,' ')); }); return l.join(' | ');})()`);
  const dice = async (t, nombre) => { const d = await dicho(); comprobar(d.includes(t), `${nombre}: “${t}”${d.includes(t) ? '' : ` (se ve: ${d.slice(0, 400)})`}`); };
  const avance = () => js(`(()=>{const e=document.getElementById('modoAvance'); return e.hidden ? '' : e.textContent;})()`);
  const hitos = async (sub) => comprobar((await avance()) === `✓ ${HITOS[sub]} de ${HITOS[sub]}`, `${sub}: ${await avance()} hitos`);
  const abrir = async (sub, pausa = 2200) => { await ir(`${MODO[sub]}-${sub}`, pausa); await panel('abierto'); };
  const siguiente = async (pausa = 900) => { await clic('#barra .carrusel .cr-f[aria-label="Siguiente"]', '', { pausa }); await mouseFuera(); };
  const parte = async (nombre) => { await clic('#barra .segb', nombre, { pausa: 1800 }); await mouseFuera(); };
  // salta a un paso y lo deja quieto a la mitad, para revisarlo
  // Fase 10A: elegir un paso deja la animación en pausa; para ver el paso «cerca del final» se la echa a andar un rato y se la detiene
  const enPaso = async (n, ms = 1300) => { await clic(`#barra .rp-paso[data-paso="${n}"]`, '', { pausa: 120 }); await clic('#barra .baccion', '', { pausa: ms }); await clic('#barra .baccion', '', { pausa: 200 }); await mouseFuera(); };
  const tecla = async (key, code, vk) => { for (const type of ['keyDown', 'keyUp']) await c.enviar('Input.dispatchKeyEvent', { type, key, code, windowsVirtualKeyCode: vk }); };
  async function mover(etiqueta, valor) {
    // 1.4.0: si el deslizador está guardado en «Capas», se abre y al final se cierra
    const enCapas = await js(`!!document.querySelector('#barra .ventanita[hidden] input[type=range][aria-label=${JSON.stringify(etiqueta)}]')`);
    if (enCapas) await clic('#barra .capas-b', '', { pausa: 200 });
    const pasos = await js(`(()=>{const r=document.querySelector('#barra input[type=range][aria-label=${JSON.stringify(etiqueta)}]'); r.focus(); return Math.round((${valor} - +r.min) / +r.step);})()`);
    await tecla('Home', 'Home', 36);
    for (let i = 0; i < pasos; i++) await tecla('ArrowRight', 'ArrowRight', 39);
    await js(`document.activeElement.blur()`);
    await esperar(300);
    if (enCapas) await clic('#barra .capas-b', '', { pausa: 250 });
  }

  async function acceso() {
    log('\n== Acceso desde el mapa, el buscador y el inicio ==');
    const rutas = [
      ['OA 13Átomos que forman sustancias', 'Del vaso al átomo', 'sustancias-zoom', 'mapa13'],
      ['OA 15Elementos en el entorno y seres vivos', 'Elementos traza', 'vida-traza', 'mapa15'],
    ];
    for (const [oa, sec, destino, nombre] of rutas) {
      await ir('inicio-mapa', 1800);
      await clic('.mp-oa', oa, { pausa: 900 });
      const s = await solapes(); comprobar(!s.length, `${nombre}: mapa sin solapes ${s.join(' · ')}`);
      await foto(`acceso-${nombre}`);
      await clic('.mp-sec', sec, { pausa: 2000 });
      comprobar((await seccion()) === destino, `desde el mapa se llega a ${await seccion()}`);
    }
    await ir('inicio-tarjetas', 1500);
    for (const [palabra, oa] of [['diamante', 'OA 13'], ['alotrpos', 'OA 13'], ['salitre', 'OA 15'], ['nitrogeno', 'OA 15'], ['bocio', 'OA 15'], ['OA 13', 'OA 13']]) {
      await js(`(()=>{const e=document.querySelector('.pt-buscar'); e.value=''; e.focus(); e.dispatchEvent(new Event('input'));})()`);
      await c.enviar('Input.insertText', { text: palabra });
      await esperar(600);
      const chips = await js(`[...document.querySelectorAll('.pt-res .chip')].map(e=>e.textContent)`);
      comprobar(chips.some((t) => t.includes(oa)), `buscar “${palabra}” ofrece ${oa} (${chips.join(' | ')})`);
    }
    await foto('acceso-buscador');
    await js(`(()=>{const e=document.querySelector('.pt-buscar'); e.value=''; e.dispatchEvent(new Event('input'));})()`);
    await ir('inicio-tarjetas', 1500);
    const s2 = await solapes(); comprobar(!s2.length, `inicio sin solapes ${s2.join(' · ')}`);
    await foto('acceso-inicio');
    await clic('.tarjeta', 'Átomos y sustancias', { pausa: 2000 });
    comprobar((await seccion()) === 'sustancias-zoom', `la tarjeta abre ${await seccion()}`);
    for (const [t, id] of [['¿Qué es?', 'clasificar'], ['Alótropos', 'alotropos'], ['Del vaso al átomo', 'zoom']]) {
      await clic('#secciones .hito b', t, { pausa: 1700 });
      comprobar((await seccion()) === `sustancias-${id}`, `la pestaña abre ${await seccion()}`);
    }
    await ir('inicio-tarjetas', 1500);
    await clic('.tarjeta', 'Elementos y vida', { pausa: 2000 });
    comprobar((await seccion()) === 'vida-tierra', `la tarjeta abre ${await seccion()}`);
    for (const [t, id] of [['Carbono', 'carbono'], ['Nitrógeno', 'nitrogeno'], ['C y Si', 'cadenas'], ['Traza', 'traza'], ['Chile', 'recursos'], ['Tierra y vida', 'tierra']]) {
      await clic('#secciones .hito b', t, { pausa: 1700 });
      comprobar((await seccion()) === `vida-${id}`, `la pestaña abre ${await seccion()}`);
    }
  }

  async function zoom() {
    log('\n== Del vaso al átomo ==');
    await abrir('zoom');
    const R = {
      agua: 'Nada: espacio vacío', oxigeno: 'No: sus moléculas son de un solo elemento', sal: 'No: es una red de iones', cobre: 'No: eso aparece con muchísimos',
    };
    for (const [i, id] of ['agua', 'oxigeno', 'sal', 'cobre'].entries()) {
      if (i) await siguiente();
      comprobar((await vida('sustancia()')) === id, `muestra ${id}`);
      await revisar(`zoom-${id}-1`);
      for (const n of [2, 3, 4]) {
        await enPaso(n);
        comprobar((await vida('paso()')) === n - 1, `${id}: paso ${n}`);
        await revisar(`zoom-${id}-${n}`);
      }
      await clic('#barra .rp-paso[data-paso="5"]', '', { pausa: 100 }); await clic('#barra .baccion', '', { pausa: 60 }); // Fase 10A: elegir un paso deja en pausa
      await rapido(); await mouseFuera(); await esperar(2600);
      comprobar((await hayPregunta()), `${id}: al final sale la pregunta`);
      await revisar(`zoom-${id}-5`);
      await responder(R[id]);
      // la velocidad vuelve a ×1 para que los saltos de paso caigan a la mitad
      for (let k = 0; k < 6 && (await js(`document.querySelector('#barra .rp-vel').textContent`)) !== '×1'; k++) await rapido();
    }
    await hitos('zoom');
  }

  async function clasificar() {
    log('\n== ¿Elemento, compuesto o mezcla? ==');
    await abrir('clasificar');
    const CLASE = { elemento: 'Elemento', compuesto: 'Compuesto', mezcla: 'Mezcla' };
    const PART = { atomos: 'Átomos sueltos', moleculas: 'Moléculas', redatomos: 'Red de átomos', rediones: 'Red de iones' };
    await revisar('clasificar-inicio');
    await clic('#barra .acciones button', 'Mezcla', { pausa: 400 });
    comprobar((await js(`document.querySelector('#panelCuerpo .nota-estado').dataset.tipo`)) === 'alerta', 'una respuesta mala da una pista y no avanza');
    for (let i = 0; i < 10; i++) {
      const id = await vida('muestra()'), clase = await vida('clase()'), part = await vida('part()');
      await clic('#barra .acciones button', CLASE[clase], { pausa: 500 });
      if (part) await clic('#barra .acciones button', PART[part], { pausa: 600 });
      await mouseFuera();
      comprobar((await vida('hechas()')) === i + 1, `muestra ${i + 1} (${id}) clasificada`);
      await revisar(`clasificar-${String(i + 1).padStart(2, '0')}-${id}`);
      if (id === 'oxigeno') { await responder('No: los dos átomos son de oxígeno'); await responder('No: una molécula puede ser de un solo elemento'); }
      if (id === 'sal') await responder('Ninguna: es una red de iones');
      if (i < 9) { await clic('#barra .acciones button', 'Siguiente muestra', { pausa: 700 }); await mouseFuera(); }
    }
    await hitos('clasificar');
  }

  async function alotropos() {
    log('\n== Alótropos ==');
    await abrir('alotropos');
    await revisar('ozono-inicio');
    await enPaso(2, 1500);
    comprobar(await vida('suelto()'), 'con la luz UV se suelta un átomo de oxígeno');
    await revisar('ozono-separado');
    await rapido(); await clic('#barra .baccion', '', { pausa: 100 }); await mouseFuera(); await esperar(5200);
    comprobar(!(await vida('suelto()')), 'al final vuelve a formarse el ozono');
    await revisar('ozono-final');
    await responder('No: es un elemento');
    await parte('Carbono');
    const CONDUCE = { diamante: 'No', grafito: 'Sí', grafeno: 'Sí, muy bien', fulereno: 'Muy poco' };
    for (const [i, id] of ['diamante', 'grafito', 'grafeno', 'fulereno'].entries()) {
      if (i) await siguiente();
      comprobar((await vida('forma()')) === id, `forma ${id}`);
      comprobar((await vida('conduce()')) === CONDUCE[id], `${id} conduce: ${CONDUCE[id]}`);
      if (id === 'fulereno') comprobar((await vida('atomos()')) === 60, 'el fulereno tiene 60 átomos');
      await revisar(`carbono-${id}`);
      await enPaso(1, 2000);
      await revisar(`carbono-${id}-empuje`);
      await clic('#barra .baccion', '', { pausa: 100 }); await mouseFuera(); await esperar(id === 'diamante' ? 7000 : 3500);
      await revisar(`carbono-${id}-corriente`);
      if (id === 'diamante') await responder('Solo átomos de carbono');
      if (id === 'grafito') await responder('Sus láminas');
    }
    await hitos('alotropos');
  }

  // hombre o mujer: el botón ♂/♀ al pie de la escena, fuera de la barra
  async function figura(quien = null) {
    const ve = () => js(`(()=>{ const b = document.getElementById('btnFigura'); if (!b) return null; const s = [...b.querySelectorAll('svg')].filter((x) => x.getBoundingClientRect().width > 0); return { figura: b.dataset.figura, simbolos: s.map((x) => x.dataset.de).join(), nombre: b.getAttribute('aria-label'), titulo: b.title, texto: b.textContent.trim() }; })()`);
    comprobar(!(await js(`[...document.querySelectorAll('#barra .segb')].some((b) => /Hombre|Mujer/.test(b.textContent))`)), 'la barra ya no lleva «Hombre / Mujer»');
    await panel('oculto'); await esperar(400); // en el celular vertical, con «Leer» abierto el botón se guarda
    const a = await ve();
    comprobar(!!a && a.figura === 'mujer' && a.simbolos === 'mujer' && !a.texto && /mujer/.test(a.nombre) && a.titulo === a.nombre, 'el botón de figura muestra solo su símbolo y dice qué hace');
    for (const v of ['hombre', 'mujer']) {
      await clic('#btnFigura'); const b = await ve();
      comprobar(b.figura === v && b.simbolos === v && (!quien || (await quien()) === v), `un clic y la figura es ${v}`);
    }
    await panel('abierto');
  }

  async function tierra() {
    log('\n== La Tierra y los seres vivos ==');
    await abrir('tierra', 3500);
    await dice('46 %', 'corteza, oxígeno');
    await dice('65 %', 'cuerpo, oxígeno');
    await revisar('tierra-corteza');
    await responder('El oxígeno');
    await parte('Agua'); await esperar(1800);
    comprobar((await vida('lugar()')) === 'oceano', 'cambia al agua del océano');
    await figura(() => vida('quien()'));
    await revisar('tierra-oceano');
    await responder('Muy poco');
    await parte('Aire'); await esperar(1500);
    await dice('76 %', 'aire, nitrógeno');
    await revisar('tierra-aire');
    await hitos('tierra');
  }

  async function carbono() {
    log('\n== Ciclo del carbono ==');
    await abrir('carbono');
    await revisar('carbono-ciclo-inicio');
    await tocar(-4.6, 0.2, 0.6, 700);
    const titulo = await js(`(()=>{const f=document.getElementById('ficha'); return f.hidden ? '' : f.querySelector('h2').textContent;})()`);
    comprobar(titulo === 'Plantas y algas', `al tocar el árbol sale su ficha (${titulo})`);
    await foto('carbono-ficha');
    await clic('#ficha .cerrar', '', { pausa: 300 });
    for (const n of [1, 3, 5, 6, 7]) {
      await enPaso(n, 2000);
      comprobar((await vida('paso()')) === n - 1, `paso ${n} del carbono`);
      await revisar(`carbono-paso${n}`);
    }
    await clic('#barra .rp-paso[data-paso="7"]', '', { pausa: 100 }); await clic('#barra .baccion', '', { pausa: 60 }); await rapido(); await mouseFuera(); await esperar(2800);
    await responder('La fotosíntesis');
    await parte('El aire cambia');
    await revisar('carbono-aire-1750');
    await rapido(); await jugar(900);
    comprobar((await vida('moleculas()')) === 43, `en 2024 hay ${await vida('moleculas()')} moléculas dibujadas`);
    await dice('425 ppm', 'año 2024');
    await revisar('carbono-aire-2024');
    await responder('De quemar');
    await hitos('carbono');
  }

  async function nitrogeno() {
    log('\n== Ciclo del nitrógeno ==');
    await abrir('nitrogeno');
    await revisar('nitrogeno-inicio');
    const QUIEN = { 1: 'nh4', 2: 'no2m', 3: 'no3', 5: 'N', 6: 'no3' };
    for (const n of [1, 2, 3, 4, 5, 6]) {
      await enPaso(n, n === 1 ? 3400 : 2100);
      comprobar((await vida('paso()')) === n - 1, `paso ${n} del nitrógeno (especie ${await vida('especie()')}${QUIEN[n] ? '' : ''})`);
      await revisar(`nitrogeno-paso${n}`);
    }
    await clic('#barra .rp-paso[data-paso="6"]', '', { pausa: 100 }); await clic('#barra .baccion', '', { pausa: 60 }); await rapido(); await mouseFuera(); await esperar(3200);
    comprobar((await vida('especie()')) === 'n2', 'al final vuelve a ser N₂');
    await revisar('nitrogeno-final');
    await responder('Sus dos átomos');
    await esperar(8500);
    await responder('Bacterias');
    await hitos('nitrogeno');
  }

  async function cadenas() {
    log('\n== Carbono y silicio ==');
    await abrir('cadenas');
    for (const [i, id] of ['butano', 'isobutano', 'ciclohexano', 'eteno', 'etino'].entries()) {
      if (i) await siguiente();
      comprobar((await vida('forma()')) === id, `cadena ${id}`);
      await revisar(`cadenas-${id}`);
    }
    await responder('Forma 4 enlaces');
    await parte('Carbono o silicio');
    for (const n of [1, 2, 3, 4]) {
      if (n > 1) { await clic('#barra .segb', String(n), { pausa: 1200 }); await mouseFuera(); }
      comprobar((await vida('n()')) === n, `cadenas de ${n}`);
      await revisar(`silicio-${n}`);
    }
    await enPaso(2, 1100);
    await revisar('silicio-ardiendo');
    await clic('#barra .baccion', '', { pausa: 100 }); await mouseFuera(); await esperar(3500);
    comprobar((await vida('sio2()')) && !(await vida('silano()')), 'el silano termina como SiO₂');
    await revisar('silicio-final');
    await responder('SiO₂');
    await hitos('cadenas');
  }

  async function traza() {
    log('\n== Elementos traza ==');
    await abrir('traza');
    await figura();
    for (const [i, id] of ['Fe', 'I', 'F', 'Zn'].entries()) {
      if (i) await siguiente();
      comprobar((await vida('elemento()')) === id, `elemento ${id}`);
      await revisar(`traza-${id}-justo`);
      await mover('Cantidad', 90);
      comprobar((await vida('zona()')) === 'mucho', `${id}: de más`);
      await revisar(`traza-${id}-mucho`);
      await mover('Cantidad', 8);
      comprobar((await vida('zona()')) === 'poco', `${id}: falta`);
      await esperar(1600);
      await revisar(`traza-${id}-poco`);
      if (id === 'Fe') await responder('El cuerpo lo necesita');
      if (id === 'I') await responder('Para que la tiroides');
    }
    await hitos('traza');
  }

  async function recursos() {
    log('\n== Recursos de Chile ==');
    await abrir('recursos');
    const PINES = { cobre: 3, litio: 1, salitre: 2, yodo: 2 };
    for (const [i, id] of ['cobre', 'litio', 'salitre', 'yodo'].entries()) {
      if (i) await siguiente();
      comprobar((await vida('recurso()')) === id && (await vida('pines()')) === PINES[id], `recurso ${id} con ${PINES[id]} lugares en el mapa`);
      await revisar(`recursos-${id}`);
      await rapido(); await jugar(900);
      await revisar(`recursos-${id}-uso`);
      for (let k = 0; k < 6 && (await js(`document.querySelector('#barra .rp-vel').textContent`)) !== '×1'; k++) await rapido();
      if (id === 'salitre') await responder('No: es un compuesto');
      if (id === 'yodo') await responder('Del caliche');
    }
    await hitos('recursos');
    await siguiente(); // del yodo vuelve al cobre
    await siguiente();
    await panel('abierto'); // desde la 1.4.0, abrir «Preguntas» cierra la explicación
    await clic('#panel .acciones button', 'Ver litio', { pausa: 2500 });
    comprobar((await seccion()) === 'entorno-litio', `el botón lleva a ${await seccion()}`);
  }

  const fn = { acceso, zoom, clasificar, alotropos, tierra, carbono, nitrogeno, cadenas, traza, recursos };
  for (const p of PARTES) await fn[p]();
  await captura('fin');
}
