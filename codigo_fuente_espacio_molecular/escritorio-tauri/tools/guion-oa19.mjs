// Fase 7B (OA 19, “Compuestos y nomenclatura”): las seis pestañas con clics reales, acceso desde el mapa y el buscador,
// solapes con el panel abierto y oculto, letreros legibles dentro de la zona libre y los 14 hitos.
//   node tools/probar-clics.mjs --guion=oa19 --salida=oa19 --tamanos=1366x768,1920x1080   (antes: node ../tools/build.mjs)
//   OA19=acceso,fabrica,estados,formacion,clasificar,nombres,casa,todas (variable de entorno)
//   Celular acostado: OA19=chico node tools/probar-clics.mjs --guion=oa19 --salida=oa19-chico --tamanos=844x390
import { ayudantes } from './guion-comun.mjs';

const PARTES = (process.env.OA19 || 'acceso,fabrica,estados,formacion,clasificar,nombres,casa,todas').split(',');
const SUBS = ['fabrica', 'estados', 'formacion', 'clasificar', 'nombres', 'casa']; // «La caja de pigmentos» (1.7.0) tiene su guion: M1=c2, en guion-m1-cargas.mjs
const PESTANA = { fabrica: 'Fábrica', estados: 'Estados', formacion: 'Árbol', clasificar: '¿Binario?', nombres: 'Nombres', casa: 'En la casa' };
const HITOS = { fabrica: 2, estados: 2, formacion: 3, clasificar: 2, nombres: 3, casa: 2 };

export async function correr(h) {
  const { c, js, esperar, log, comprobar, clic, mouseFuera, panel, captura, solapes, arrastrar, ir } = h;
  const { foto, enPantalla, tocar, vida, seccion, anuncio, jugar, rapido, responder, revisar } = ayudantes(h);
  const dicho = () => js(`(()=>{const l=[]; __em3d.scene.traverseVisible(o=>{ if(o.isSprite && o.userData.dice) l.push(o.userData.dice.replace(/\\n/g,' ')); }); return l.join(' | ');})()`);
  const dice = async (t, nombre) => { const d = await dicho(); comprobar(d.includes(t), `${nombre || 'letrero'}: “${t}”${d.includes(t) ? '' : ` (se ve: ${d.slice(0, 500)})`}`); };
  const tablon = () => js(`(()=>{const e=document.querySelector('.nom-base'); return !e || e.hidden ? '' : e.innerText.replace(/\\s+/g,' ').trim();})()`);
  const enTablon = async (t) => { const d = await tablon(); comprobar(d.toLowerCase().includes(t.toLowerCase()), `tablero: “${t}”${d.toLowerCase().includes(t.toLowerCase()) ? '' : ` (dice: ${d.slice(0, 300)})`}`); };
  const nota = () => js(`[...document.querySelectorAll('#panel .nota-estado')].filter(e => !e.hidden).map(e => e.textContent).join(' | ')`);
  const es = async (expr, valor, nombre) => { const v = await vida(expr); comprobar(v === valor, `${nombre}: ${JSON.stringify(v)} (debe ser ${JSON.stringify(valor)})`); };
  const avance = () => js(`(()=>{const e=document.getElementById('modoAvance'); return e.hidden ? '' : e.textContent;})()`);
  const hitos = async (sub) => comprobar((await avance()) === `✓ ${HITOS[sub]} de ${HITOS[sub]}`, `${sub}: ${await avance()} hitos`);
  const abrir = async (sub, pausa = 2000) => { await ir(`nomenclatura-${sub}`, pausa); await panel('abierto'); };
  const seg = async (texto, pausa = 700) => { await clic('#barra .segb', texto, { pausa }); await mouseFuera(); };
  const boton = async (texto, pausa = 700) => { await clic('#barra button', texto, { pausa }); await mouseFuera(); };
  const siguiente = async () => { await clic('#barra .carrusel .cr-f[aria-label="Siguiente"]', '', { pausa: 900 }); await mouseFuera(); };
  async function escribir(texto) {
    await clic('#barra .nom-resp', '', { pausa: 120 });
    await js(`document.querySelector('#barra .nom-resp').select()`);
    await c.enviar('Input.insertText', { text: texto });
    await boton('Comprobar', 350);
  }

  async function acceso() {
    log('\n== Acceso desde el mapa, el buscador y el inicio ==');
    await ir('inicio-mapa', 1800);
    await clic('.mp-oa', 'OA 19Formación de compuestos', { pausa: 700 });
    const n = await js(`document.querySelectorAll('.mp-sec').length`);
    comprobar(n === 10, `el mapa muestra ${n} secciones en OA 19`);
    const s = await solapes(); comprobar(!s.length, `mapa sin solapes ${s.join(' · ')}`);
    await foto('acceso-mapa');
    await clic('.mp-sec', 'Practicar nombres', { pausa: 1800 });
    comprobar((await seccion()) === 'nomenclatura-nombres', `desde el mapa se llega a ${await seccion()}`);
    await ir('inicio-tarjetas', 1500);
    for (const palabra of ['nomenclatura', 'hipoclorito', 'salitre', 'oxoacido', 'nomenclaturq', 'oa 19']) {
      await js(`(()=>{const e=document.querySelector('.pt-buscar'); e.value=''; e.focus(); e.dispatchEvent(new Event('input'));})()`);
      await c.enviar('Input.insertText', { text: palabra });
      await esperar(600);
      const chips = await js(`[...document.querySelectorAll('.pt-res .chip')].map(e=>e.textContent)`);
      comprobar(chips.some((t) => t.includes('OA 19')), `buscar “${palabra}” ofrece OA 19 (${chips.join(' | ')})`);
    }
    await js(`(()=>{const e=document.querySelector('.pt-buscar'); e.value=''; e.dispatchEvent(new Event('input'));})()`);
    await ir('inicio-tarjetas', 1500);
    await clic('.tarjeta', 'Compuestos y nomenclatura', { pausa: 2000 });
    comprobar((await seccion()) === 'nomenclatura-fabrica', `la tarjeta abre ${await seccion()}`);
    for (const sub of [...SUBS.slice(1), 'fabrica']) {
      await clic('#secciones .hito b', PESTANA[sub], { pausa: 1600 });
      comprobar((await seccion()) === `nomenclatura-${sub}`, `la pestaña abre ${await seccion()}`);
    }
  }

  // si la proporción ya es la justa, “Completar solo” está apagado
  const completar = async (pausa = 900) => {
    if (!(await js(`[...document.querySelectorAll('#barra button')].find((b) => b.textContent === 'Completar solo').disabled`))) await boton('Completar solo', pausa);
  };
  const tarjeta = async (lado, id) => { await clic(`#panel .nom-ion[data-ion="${id}"]`, '', { n: 0, pausa: 900 }); await mouseFuera(); };
  async function abrirDetalle(t) {
    const abierto = await js(`[...document.querySelectorAll('#panel details')].find(d => d.querySelector('summary').textContent.includes(${JSON.stringify(t)})).open`);
    if (!abierto) await clic('#panel summary', t, { pausa: 250 });
  }
  async function fabrica() {
    log('\n== Fábrica ==');
    await abrir('fabrica'); // la mesa de cargas (1.7.0) tiene su propio guion (M1=c1): aquí van los nombres, las moléculas y los hitos
    await es('listo()', false, 'parte sin completar');
    await revisar('fabrica-inicio');
    await seg('La mesa', 900); await boton('Completar solo', 4200);
    await es('formula()', 'Al2O3', 'aluminio y óxido'); await es('neta()', 0, 'carga neta');
    await enTablon('óxido de aluminio'); await enTablon('trióxido de dialuminio'); await enTablon('2 × (+3) + 3 × (−2) = 0');
    await responder('Para que la carga neta sea 0');
    await revisar('fabrica-alumina');
    await clic('#barra .interr', 'Fuerzas eléctricas', { pausa: 900 }); await mouseFuera();
    await revisar('fabrica-fuerzas');
    await clic('#barra .interr', 'Ocultar nombres', { pausa: 400 }); await mouseFuera();
    await enTablon('¿cómo se llama?');
    await clic('#barra .interr', 'Ocultar nombres', { pausa: 400 }); await mouseFuera();

    await tarjeta('cat', 'Na1'); await tarjeta('an', 'Cl');
    await es('formula()', 'NaCl', 'sodio y cloruro'); await enTablon('cloruro de sodio');
    await revisar('fabrica-sal');
    await tarjeta('cat', 'Fe3'); await tarjeta('an', 'SO4');
    await revisar('fabrica-suelto');
    await boton('Completar solo', 4200);
    await es('formula()', 'Fe2(SO4)3', 'sulfato de hierro');
    await enTablon('sulfato férrico'); await enTablon('sulfato de hierro(III)');
    await responder('Iónico entre los iones');
    await revisar('fabrica-ternario');
    // sumando a mano
    await tarjeta('cat', 'Mg2'); await tarjeta('an', 'N');
    await boton('Vaciar', 400);
    for (let i = 0; i < 3; i++) await clic('.kp button', '+', { n: 0, pausa: 300 });
    await es('listo()', false, '3 Mg sin nitruro');
    for (let i = 0; i < 2; i++) await clic('.kp button', '+', { n: 1, pausa: 300 }); await esperar(3200);
    await es('formula()', 'Mg3N2', 'nitruro de magnesio'); await enTablon('dinitruro de trimagnesio');
    await revisar('fabrica-mg3n2');
    await abrirDetalle('Moléculas: no van a la mesa');
    await tarjeta('cat', 'H1'); await tarjeta('an', 'Cl'); await completar();
    await enTablon('cloruro de hidrógeno');
    await seg('Disuelto en agua', 900);
    await enTablon('ácido clorhídrico'); await dice('H₃O⁺');
    await revisar('fabrica-hcl-agua');
    await tarjeta('cat', 'C4'); await tarjeta('an', 'O'); await completar();
    await es('formula()', 'CO2', 'carbono y óxido'); await enTablon('dióxido de carbono');
    await dice('δ+'); await dice('δ−');
    await revisar('fabrica-co2');
    await tarjeta('cat', 'Si4'); await completar();
    await es('formula()', 'SiO2', 'silicio y óxido'); await dice('Trozo de una red');
    await revisar('fabrica-silice');
    await tarjeta('cat', 'NH4'); await tarjeta('an', 'O'); await completar();
    comprobar((await vida('porque()')).length > 10, `amonio con óxido no se forma: ${await vida('porque()')}`);
    await revisar('fabrica-no-se-forma');
    await hitos('fabrica');
  }

  async function estados() {
    log('\n== Estados de oxidación ==');
    await abrir('estados');
    await revisar('estados-escalera');
    await seg('+7', 900);
    await es('paso()', 7, 'peldaño'); await enTablon('perclorato de sodio');
    await responder('+7');
    await seg('Ácido'); await enTablon('ácido perclórico');
    await revisar('estados-mas7');
    await seg('−1'); await enTablon('ácido clorhídrico');
    await seg('0'); await enTablon('Cl₂');
    await revisar('estados-cero');
    await seg('Deducir', 1500);
    await es('parte()', 'deducir', 'parte');
    await revisar('estados-deducir');
    await escribir('2');
    await es('resuelto()', false, 'un número malo no resuelve');
    comprobar((await nota()).includes('Sobra carga'), `mensaje: ${await nota()}`);
    await revisar('estados-inclinada');
    await escribir('+6'); await es('resuelto()', true, 'S +6');
    await responder('0');
    await revisar('estados-S');
    const total = 13;
    for (let i = 1; i < total; i++) {
      await boton('Otro ›', 500);
      const f = await vida('formula()'), v = await vida('bueno()');
      const texto = f === 'Fe3O4' ? '8/3' : v > 0 ? `+${v}` : String(v).replace('-', '−');
      await escribir(texto);
      comprobar((await vida('resuelto()')) === true, `${f}: ${texto}`);
      if (f === 'Al2(SO4)3' || f === 'Fe3O4' || f === 'OF2') await revisar(`estados-${f.replace(/[()]/g, '')}`);
    }
    await hitos('estados');
  }

  async function formacion() {
    log('\n== Árbol de formación ==');
    await abrir('formacion');
    await revisar('arbol-inicio');
    await rapido();
    await jugar(900);
    await responder('un hidróxido');
    await dice('2 Na₂SO₄'.slice(2)); await dice('→');
    // tocar un compuesto lo agranda al centro; tocándolo otra vez se vuelve al árbol
    await tocar(-1.9, 0.55, 0.3, 700); await enTablon('Na₂O'); await es('grande()', true, 'modelo grande');
    await tocar(0, -0.15, 0.3, 700); await es('grande()', false, 'vuelve al árbol');
    await tocar(1.9, 0.55, 0.3, 700); await enTablon('hidróxido de sodio'); await revisar('arbol-grande');
    await tocar(0, -0.15, 0.3, 700); await es('grande()', false, 'vuelve al árbol');
    await revisar('arbol-sodio');
    const irA = async (el) => { for (let i = 0; i < 10 && (await vida('elemento()')) !== el; i++) await siguiente(); await es('elemento()', el, 'elemento'); };
    await irA('Fe'); await jugar(900); await dice('Fe(OH)₃'); await revisar('arbol-hierro');
    // la sal de hierro, en grande, con sus iones escritos
    await tocar(5.7, 0.55, 0.3, 900); await es('grande()', true, 'Fe₂(SO₄)₃ en grande'); await enTablon('2 Fe³⁺ + 3 SO₄²⁻'); await revisar('arbol-hierro-grande');
    await tocar(0, -0.15, 0.3, 700); await es('grande()', false, 'vuelve al árbol');
    await irA('C'); await revisar('arbol-carbono-inicio'); await jugar(900);
    await responder('un oxoácido'); await dice('H₂CO₃'); await revisar('arbol-carbono');
    await irA('P'); await jugar(900); await dice('Na₃PO₄'); await revisar('arbol-fosforo');
    await irA('Cl'); await jugar(900); await dice('NaClO'); await revisar('arbol-cloro');
    await seg('Con hidrógeno', 900); await es('ruta()', 'hidracido', 'ruta'); await jugar(900);
    await responder('El hidrácido no tiene oxígeno'); await dice('HCl(ac)'); await revisar('arbol-hidracido');
    await irA('Na'); await seg('Con hidrógeno', 900); await jugar(900); await dice('NaH'); await revisar('arbol-hidruro');
    await hitos('formacion');
  }

  const mundo = (p) => enPantalla(p.x, p.y, 0.6);
  async function clasificarRonda(nombre, conBoton) {
    const lista = await vida('pendientes()');
    for (const [i, m] of lista.entries()) {
      const ahora = (await vida('pendientes()')).find((q) => q.id === m.id);
      if (conBoton && i % 3 === 0) {
        const antes = await vida('elegido()');
        await tocar(ahora.x, ahora.y, 0.6, 300);
        if (antes === m.id || (await vida('elegido()')) !== m.id) { comprobar(false, `${m.id}: no quedó elegido (${await vida('elegido()')})`); continue; }
        await clic(`#barra button[data-canasto="${m.destino}"]`, '', { pausa: 350 });
      } else if (conBoton && i % 3 === 1) {
        // tocar el modelo y después el canasto
        await tocar(ahora.x, ahora.y, 0.6, 300);
        const k = await vida(`canasto(${JSON.stringify(m.destino)})`);
        await tocar(k.x, k.y, 0, 400);
      } else {
        const k = await vida(`canasto(${JSON.stringify(m.destino)})`);
        await arrastrar(await mundo(ahora), await mundo(k), { pausa: 400 });
        await mouseFuera();
      }
      comprobar(!(await vida('pendientes()')).some((q) => q.id === m.id), `${m.id} → ${m.destino}`);
      if (i === 7) await revisar(`${nombre}-mitad`);
    }
  }
  async function clasificar() {
    log('\n== ¿Binario o ternario? ==');
    await abrir('clasificar');
    await es('total()', 17, 'modelos');
    await revisar('clasificar-inicio');
    // primero un error
    const amonio = (await vida('pendientes()')).find((q) => q.id === 'NH4Cl');
    const otro = await vida(`canasto('otro')`);
    await arrastrar(await mundo(amonio), await mundo(otro), { pausa: 500 }); await mouseFuera();
    await es('malos()', 1, 'un intento fallido');
    comprobar((await nota()).includes('3 elementos'), `mensaje: ${await nota()}`);
    await clasificarRonda('clasificar-1', true);
    await es('buenos()', 17, 'ronda 1 completa');
    await responder('Cuántos elementos distintos');
    await revisar('clasificar-1-fin');
    await boton('Segunda ronda', 1200);
    await es('ronda()', 1, 'ronda'); await es('total()', 15, 'modelos de la ronda 2');
    await revisar('clasificar-2-inicio');
    await clasificarRonda('clasificar-2', false);
    await es('buenos()', 15, 'ronda 2 completa');
    await responder('Un metal unido al grupo OH');
    await revisar('clasificar-2-fin');
    await hitos('clasificar');
  }

  async function ronda(captura1) {
    for (let k = 0; k < 10; k++) {
      await escribir(await vida('respuesta()'));
      comprobar((await vida('resuelto()')) === true, `ejercicio ${k + 1}: ${await vida('respuesta()')}`);
      if (k === 0 && captura1) await revisar(captura1);
      await boton(k === 9 ? 'Ver resultado' : 'Siguiente', 350);
    }
    await es('terminada()', true, 'ronda terminada');
  }
  async function nombres() {
    log('\n== Practicar nombres ==');
    await abrir('nombres');
    await revisar('nombres-inicio');
    await escribir('sulfato de nada');
    await es('resuelto()', false, 'una respuesta mala no resuelve');
    comprobar((await nota()).includes('Todavía no'), `mensaje: ${await nota()}`);
    await boton('Ver respuesta', 500);
    await es('resuelto()', true, 'se muestra la respuesta');
    await revisar('nombres-respuesta');
    await boton('Siguiente', 500);
    for (let k = 1; k < 10; k++) {
      await escribir(await vida('respuesta()'));
      comprobar((await vida('resuelto()')) === true, `ejercicio ${k + 1}: ${await vida('respuesta()')}`);
      await boton(k === 9 ? 'Ver resultado' : 'Siguiente', 350);
    }
    await es('aciertos()', 9, 'aciertos a la primera');
    await revisar('nombres-fin');
    for (const [boton2, nivel] of [['2 · Romanos', 1], ['3 · Ternarios', 2]]) {
      await clic('#panel .segb', boton2, { pausa: 900 }); await mouseFuera();
      await es('nivel()', nivel, 'nivel');
      await ronda(`nombres-nivel${nivel + 1}`);
    }
    await clic('#panel .segb', 'Nombre → fórmula', { pausa: 900 }); await mouseFuera();
    await es('sentido()', 'formula', 'sentido');
    await revisar('nombres-a-formula');
    await escribir('Xx');
    await es('resuelto()', false, 'una fórmula mala no resuelve');
    await escribir(await vida('respuesta()'));
    await es('resuelto()', true, 'la fórmula correcta');
    await revisar('nombres-formula-bien');
    await hitos('nombres');
  }

  async function casa() {
    log('\n== Compuestos de la casa ==');
    await abrir('casa');
    await revisar('casa-inicio');
    const ids = ['NaClO', 'NaNO3', 'NaHCO3', 'Na2CO3', 'CaCO3', 'NaF', 'H2O2', 'CaO', 'CaSO4', 'Fe2O3', 'CuSO4', 'SiO2'];
    const esperado = { NaClO: 'hipoclorito de sodio', NaNO3: 'nitrato de sodio', NaHCO3: 'bicarbonato de sodio', Na2CO3: 'carbonato de sodio', CaCO3: 'carbonato de calcio', NaF: 'fluoruro de sodio', H2O2: 'peróxido de hidrógeno', CaO: 'óxido de calcio', CaSO4: 'dihidratado', Fe2O3: 'óxido férrico', CuSO4: 'sulfato cúprico', SiO2: 'dióxido de silicio' };
    for (const id of ids) {
      const p = await vida(`lugar('${id}')`);
      await tocar(p.x, p.y, 0.46, 900);
      await es('actual()', id, 'frasco');
      await enTablon(esperado[id]);
      if (id === 'NaClO') await responder('Se libera cloro gaseoso');
      if (id === 'NaNO3') await responder('nitrato de sodio');
      await revisar(`casa-${id}`);
    }
    await es('vistos()', 12, 'frascos vistos');
    await siguiente();
    comprobar((await vida('actual()')) !== 'SiO2', `el carrusel cambia a ${await vida('actual()')}`);
    await hitos('casa');
  }

  async function todas() {
    log('\n== Cambiar de pestaña y recargar ==');
    for (const sub of SUBS) {
      await abrir(sub, 1500);
      if (sub === 'formacion') await clic('#barra .baccion', '', { pausa: 700 });
      const otra = sub === 'fabrica' ? 'casa' : 'fabrica';
      await clic('#secciones .hito b', PESTANA[otra], { pausa: 1500 });
      comprobar(!(await js(`!!__em3d.anuncio.hayPregunta()`)), `${sub} → ${otra}: sin pregunta huérfana`);
      comprobar(await js(`document.querySelectorAll('.nom-base').length <= 1 && document.querySelectorAll('.pista3d').length <= 1`), `${sub} → ${otra}: sin recuadros repetidos`);
      await clic('#secciones .hito b', PESTANA[sub], { pausa: 1500 });
      comprobar((await seccion()) === `nomenclatura-${sub}`, `vuelve a ${await seccion()}`);
    }
    await ir('estequiometria-mol', 1500);
    comprobar(await js(`!document.querySelector('.nom-base')`), 'al salir de la sección no queda el tablero');
    await h.abrirPagina();
    for (const sub of SUBS) { await ir(`nomenclatura-${sub}`, 1200); await hitos(sub); }
  }

  async function chico() {
    log('\n== Celular acostado ==');
    const hacer = {
      fabrica: () => boton('Completar solo', 1200),
      estados: () => seg('+7', 900),
      formacion: () => jugar(900),
      clasificar: async () => { const q = (await vida('pendientes()'))[0]; await tocar(q.x, q.y, 0.6, 500); },
      nombres: () => boton('Ver respuesta', 900),
      casa: async () => { const p = await vida(`lugar('NaClO')`); await tocar(p.x, p.y, 0.46, 900); },
    };
    for (const sub of SUBS) {
      await ir(`nomenclatura-${sub}`, 2200);
      const s = await solapes();
      comprobar(!s.length, `${sub}: sin controles cruzados${s.length ? `: ${s.join(' · ')}` : ''}`);
      await captura(`chico_${sub}`);
      await hacer[sub]();
      const s2 = await solapes();
      comprobar(!s2.length, `${sub} en uso: sin controles cruzados${s2.length ? `: ${s2.join(' · ')}` : ''}`);
      await captura(`chico_${sub}_final`);
      await panel('oculto'); await esperar(900);
      const s3 = await solapes();
      comprobar(!s3.length, `${sub} con el recuadro oculto: sin controles cruzados${s3.length ? `: ${s3.join(' · ')}` : ''}`);
      await captura(`chico_${sub}_oculto`);
      await panel('abierto');
    }
  }

  const TODO = { acceso, fabrica, estados, formacion, clasificar, nombres, casa, todas, chico };
  for (const p of PARTES) await TODO[p]();
}
