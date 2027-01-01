// Fase 5B (OA 20, “Estequiometría”): las seis pestañas con clics reales, acceso desde el mapa y el buscador,
// solapes con el panel abierto y oculto, letreros legibles dentro de la zona libre y los 16 hitos.
//   node tools/probar-clics.mjs --guion=oa20 --salida=oa20 --tamanos=1366x768,1920x1080   (antes: node ../tools/build.mjs)
//   OA20=acceso,mol,molar,proporciones,limitante,rendimiento,fotosintesis,todas (variable de entorno)
//   Celular acostado: OA20=chico node tools/probar-clics.mjs --guion=oa20 --salida=oa20-chico --tamanos=844x390
import { ayudantes } from './guion-comun.mjs';

const TODAS = 'acceso,mol,molar,proporciones,limitante,rendimiento,fotosintesis,todas';
const PARTES = (process.env.OA20 || TODAS).split(',');
const SUBS = ['mol', 'molar', 'proporciones', 'limitante', 'rendimiento', 'fotosintesis'];
const PESTANA = { mol: 'El mol', molar: 'Masa molar', proporciones: 'Proporciones', limitante: 'Limitante', rendimiento: 'Rendimiento', fotosintesis: 'Fotosíntesis' };
const HITOS = { mol: 3, molar: 3, proporciones: 2, limitante: 3, rendimiento: 2, fotosintesis: 3 };

export async function correr(h) {
  const { c, js, esperar, log, comprobar, clic, mouseFuera, panel, captura, solapes, ir } = h;
  const { foto, tocar, vida, seccion, anuncio, jugar, rapido, responder, revisar } = ayudantes(h);
  // lo que dicen los letreros que se ven
  const dicho = () => js(`(()=>{const l=[]; __em3d.scene.traverseVisible(o=>{ if(o.isSprite && o.userData.dice) l.push(o.userData.dice.replace(/\\n/g,' ')); }); return l.join(' | ');})()`);
  const dice = async (t, nombre) => { const d = await dicho(); comprobar(d.includes(t), `${nombre || 'letrero'}: “${t}”${d.includes(t) ? '' : ` (se ve: ${d.slice(0, 400)})`}`); };
  const cerca = (a, b, nombre, d = 0.005) => comprobar(Math.abs(a - b) <= d, `${nombre}: ${(+a).toFixed(3)} (debe ser ${b})`);
  const avance = () => js(`(()=>{const e=document.getElementById('modoAvance'); return e.hidden ? '' : e.textContent;})()`);
  const hitos = async (sub) => comprobar((await avance()) === `✓ ${HITOS[sub]} de ${HITOS[sub]}`, `${sub}: ${await avance()} hitos`);
  const tecla = async (key, code, vk) => { for (const type of ['keyDown', 'keyUp']) await c.enviar('Input.dispatchKeyEvent', { type, key, code, windowsVirtualKeyCode: vk }); };
  // un deslizador se mueve con el teclado, como lo haría una persona: Inicio y flechas
  async function mover(etiqueta, valor) {
    // 1.4.0: si el deslizador está guardado en «Capas», se abre y al final se cierra
    const enCapas = await js(`!!document.querySelector('#barra .ventanita[hidden] input[type=range][aria-label=${JSON.stringify(etiqueta)}]')`);
    if (enCapas) await clic('#barra .capas-b', '', { pausa: 200 });
    const pasos = await js(`(()=>{const r=document.querySelector('#barra input[type=range][aria-label=${JSON.stringify(etiqueta)}]'); r.focus(); return Math.round((${valor} - +r.min) / +r.step);})()`);
    await tecla('Home', 'Home', 36);
    for (let i = 0; i < pasos; i++) await tecla('ArrowRight', 'ArrowRight', 39);
    await js(`document.activeElement.blur()`);
    await esperar(250);
    if (enCapas) await clic('#barra .capas-b', '', { pausa: 250 });
  }
  async function escribir(texto) {
    await panel('abierto'); // 1.4.0: al abrir las preguntas «Leer» queda en resumen
    await clic('#panel .est-resp input', '', { pausa: 150 });
    await js(`document.querySelector('#panel .est-resp input').select()`);
    if (texto) await c.enviar('Input.insertText', { text: texto });
    await clic('#panel .est-resp button', 'Comprobar', { pausa: 300 });
    return js(`document.querySelector('#panel .est-resp .nota-estado').dataset.diag`);
  }
  const abrir = async (sub, pausa = 2000) => { await ir(`estequiometria-${sub}`, pausa); await panel('abierto'); };
  const parte = async (nombre) => { await clic('#barra .segb', nombre, { pausa: 1500 }); };
  const siguiente = async (veces = 1) => { for (let i = 0; i < veces; i++) await clic('#barra .carrusel .cr-f[aria-label="Siguiente"]', '', { pausa: 500 }); };
  const boton = async (texto, pausa = 500) => { await clic('#barra .btn', texto, { pausa }); };

  async function acceso() {
    log('\n== Acceso desde el mapa, el buscador y el inicio ==');
    await ir('inicio-mapa', 1800);
    await clic('.mp-oa', 'OA 20Relaciones cuantitativas (estequiometría)', { pausa: 700 });
    const n = await js(`document.querySelectorAll('.mp-sec').length`);
    comprobar(n === 10, `el mapa muestra ${n} secciones en OA 20`);
    const s = await solapes(); comprobar(!s.length, `mapa sin solapes ${s.join(' · ')}`);
    await foto('acceso-mapa');
    await clic('.mp-sec', 'Reactivo limitante', { pausa: 1800 });
    comprobar((await seccion()) === 'estequiometria-limitante', `desde el mapa se llega a ${await seccion()}`);

    await ir('inicio-tarjetas', 1500);
    for (const palabra of ['reactivo limitante', 'limitnte', 'avogrado']) {
      await js(`(()=>{const e=document.querySelector('.pt-buscar'); e.value=''; e.focus(); e.dispatchEvent(new Event('input'));})()`);
      await c.enviar('Input.insertText', { text: palabra });
      await esperar(600);
      const chips = await js(`[...document.querySelectorAll('.pt-res .chip')].map(e=>e.textContent)`);
      comprobar(chips.some((t) => t.includes('OA 20')), `buscar “${palabra}” ofrece OA 20 (${chips.join(' | ')})`);
    }
    await foto('acceso-buscador');
    await js(`(()=>{const e=document.querySelector('.pt-buscar'); e.value=''; e.dispatchEvent(new Event('input'));})()`);
    await ir('inicio-tarjetas', 1500);
    const s2 = await solapes(); comprobar(!s2.length, `inicio sin solapes ${s2.join(' · ')}`);
    await foto('acceso-inicio');
    await clic('.tarjeta', 'Estequiometría', { pausa: 2000 });
    comprobar((await seccion()) === 'estequiometria-mol', `la tarjeta abre ${await seccion()}`);
    for (const sub of [...SUBS.slice(1), 'mol']) {
      await clic('#secciones .hito b', PESTANA[sub], { pausa: 1600 });
      comprobar((await seccion()) === `estequiometria-${sub}`, `la pestaña abre ${await seccion()}`);
    }
    await revisar('acceso-mol');
  }

  async function mol() {
    log('\n== El mol ==');
    await abrir('mol');
    await rapido(); await jugar(900);
    await dice('12 huevos'); await dice('500 hojas'); await dice('6,022 × 10²³ partículas en cada una');
    // centros de las 6 muestras, igual que las arma la escena
    const LADOS = [12.011 / 2.26, 18.015 / 0.997, 58.44 / 2.165, 342.297 / 1.587, 26.982 / 2.7, 63.546 / 8.96].map((v) => Math.cbrt(v) * 0.62);
    let x = -(LADOS.reduce((a, l) => a + l, 0) + 0.72 * 5) / 2;
    const centros = LADOS.map((l) => { const cx = x + l / 2; x += l + 0.72; return [cx, -2.5 + l / 2, l / 2]; });
    await tocar(...centros[3], 900);
    comprobar((await vida('elegida()')) === 'C12H22O11', `se eligió ${await vida('elegida()')}`);
    await dice('342,30 g');
    await foto('mol-azucar');
    await revisar('mol-docena-azucar');
    await esperar(900); // que la cámara termine de acomodarse
    await tocar(...centros[5], 900);
    comprobar((await vida('elegida()')) === 'Cu', `se eligió ${await vida('elegida()')}`);
    await dice('63,55 g');
    await revisar('mol-docena');
    await responder('La cantidad de partículas');

    await parte('Convertir');
    await dice('18,02 g'); await dice('6,022 × 10²³');
    await revisar('mol-convertir');
    await mover('Mol', 0);
    comprobar((await vida('gramos()')) === 0, 'con 0 mol, 0 g');
    await dice('Balanza 0,00 g'); await dice('Cantidad 0,000 mol'); await dice('Moléculas 0');
    await foto('mol-cero');
    await mover('Mol', 0.5); await dice('9,01 g'); await dice('3,011 × 10²³');
    await mover('Mol', 2.5); await dice('45,04 g'); await dice('1,506 × 10²⁴');
    await responder('Cerca de 2 mol (1,998)');
    await mover('Mol', 1);
    await clic('#barra .interr', 'Contar átomos', { pausa: 700 });
    await dice('1 mol de moléculas = 3 mol de átomos (2 de H y 1 de O)');
    await responder('2 mol');
    await revisar('mol-atomos');
    // la muestra que más abulta, con 3 mol
    await siguiente(2); await mover('Mol', 3);
    comprobar((await vida('elegida()')) === 'C12H22O11', `carrusel: ${await vida('elegida()')}`);
    await revisar('mol-azucar-3');
    await hitos('mol');
  }

  // dónde está cada elemento en la tabla chica
  const FICHA = Object.fromEntries(['H', 'C', 'N', 'O', 'Na', 'Al', 'S', 'Cl', 'Ca'].map((s, i) => [s, [-6.15 + (i % 3) * 1.95, 1.95 - Math.floor(i / 3) * 1.95, 0]]));
  async function poner(s, n) { await tocar(...FICHA[s], 400); await boton(String(n), 500); await mouseFuera(); }
  async function molar() {
    log('\n== Masa molar ==');
    await abrir('molar');
    await revisar('molar-inicio');
    await poner('H', 2); await poner('O', 1);
    await esperar(1200);
    comprobar((await vida('completo()')) === true, 'el agua queda completa');
    await dice('18,02 g/mol');
    await responder('Un mol de agua tiene una masa de 18,02 g');
    await revisar('molar-agua');
    await tocar(...FICHA.Na, 600);
    comprobar((await anuncio()).includes('no tiene sodio'), `aviso: ${await anuncio()}`);
    await siguiente(5); await esperar(400);
    comprobar((await vida('objetivo()')) === 'Ca(OH)2', `carrusel: ${await vida('objetivo()')}`);
    await poner('O', 1);
    comprobar((await anuncio()).includes('multiplica todo'), `aviso del paréntesis: ${await anuncio()}`);
    await boton('2', 600); await mouseFuera();
    await poner('Ca', 1); await poner('H', 2);
    await esperar(1200);
    await dice('74,09 g/mol');
    await responder('12');
    await revisar('molar-cal');
    await siguiente(1); await poner('C', 6); await poner('H', 12); await poner('O', 6);
    await esperar(1200);
    await dice('180,16 g/mol');
    comprobar((await vida('porcentajes()')) === 'C 40,0 H 6,7 O 53,3', `composición: ${await vida('porcentajes()')}`);
    await responder('El oxígeno');
    await revisar('molar-glucosa');
    await siguiente(1); await poner('Al', 2); await poner('S', 3); await poner('O', 12);
    await esperar(1200);
    await dice('342,13 g/mol');
    await revisar('molar-sulfato');
    await hitos('molar');
  }

  async function proporciones() {
    log('\n== Proporciones ==');
    await abrir('proporciones');
    await revisar('prop-mol-inicio');
    await clic('#barra .segb', '4', { pausa: 700 });
    await rapido(); await jugar(900);
    await dice('4 mol N₂'); await dice('12 mol H₂'); await dice('8 mol NH₃');
    await responder('12 mol');
    await revisar('prop-mol');
    await siguiente(1); await jugar(700); await dice('4 mol H₂SO₄'); await revisar('prop-mol-acido');
    await siguiente(1); await jugar(700); await dice('8 mol H₂O'); await revisar('prop-mol-agua');
    await siguiente(1);

    await parte('En gramos');
    comprobar((await vida('gramos()')) === 14, `parte con ${await vida('gramos()')} g de N₂`);
    await revisar('prop-gramos-inicio');
    await rapido(); await jugar(900);
    cerca(await vida('producto()'), 17.031, 'NH₃ con 14 g de N₂', 0.02);
    await dice('17,02 g');
    await responder('El doble');
    await revisar('prop-gramos');
    for (const [t, diag] of [['28', 'gramosConCoef'], ['abc', 'ilegible'], ['17', 'bien']]) comprobar((await escribir(t)) === diag, `respuesta “${t}”: ${diag}`);
    await foto('prop-respuesta');
    await mover('Gramos de N₂', 28); await jugar(700);
    await dice('34,04 g');
    await foto('prop-referencia');
    await siguiente(1); await esperar(500);
    const curvas = await js(`[...document.querySelectorAll('#graficoVivo .gv-curva')].map(e=>e.getAttribute('d')||'').join('')`);
    comprobar(curvas === '', 'al cambiar de reacción el gráfico queda limpio');
    await mover('Gramos de SO₃', 0);
    await clic('#barra .baccion', '', { pausa: 700 });
    comprobar((await anuncio()).includes('Ponga algo de reactivo') && (await vida('t()')) === 0, `con 0 g avisa: ${await anuncio()}`);
    await mover('Gramos de SO₃', 100); await jugar(700);
    await revisar('prop-gramos-acido');
    await hitos('proporciones');
  }

  async function limitante() {
    log('\n== Reactivo limitante ==');
    await abrir('limitante');
    await revisar('lim-receta-inicio');
    await rapido(); await jugar(900);
    await dice('4 completos · sobran 2 panes');
    await responder('Las vienesas: alcanzan para menos veces');
    await revisar('lim-receta');
    await js('__em3d.extra.vida.poner({ pan: 4, vienesa: 12 })'); // ya no sobra nada
    await jugar(700); await dice('8 completos · no sobra nada'); await foto('lim-receta-exacta');

    await parte('Moléculas');
    await revisar('lim-mol-inicio');
    await rapido(); await jugar(900);
    await dice('3 N₂ + 6 H₂ → 4 NH₃ · sobra 1 N₂');
    await responder('Queda sin reaccionar');
    await revisar('lim-mol');
    await clic('#barra .segb', '1', { pausa: 300 }); await clic('#barra .segb', '9', { pausa: 500 });
    await jugar(700); await dice('1 N₂ + 9 H₂ → 2 NH₃ · sobran 6 H₂'); await revisar('lim-mol-sobran6');
    await clic('#barra .segb', '2', { pausa: 300 }); await clic('#barra .segb', '6', { pausa: 500 });
    await jugar(700); await dice('No sobra nada'); await foto('lim-mol-exacta');
    await clic('#barra .segb', '0', { pausa: 700 });
    await dice('Sin nitrógeno no hay reacción'); await foto('lim-mol-cero');
    await clic('#barra .segb', '4', { pausa: 300 }); await clic('#barra .segb', '12', { pausa: 500 });
    await jugar(700); await revisar('lim-mol-lleno');

    await parte('En gramos');
    const caso = async (nombre, estado, limita, nh3, sN, sH, total) => {
      const L = (await vida('limita()')).join('+'), s = await vida('sobra()'), m = await vida('masa()');
      comprobar((await vida('estado()')) === estado && L === limita, `${nombre}: ${await vida('estado()')}, limita ${L || '—'}`);
      cerca(await vida('forma()'), nh3, `${nombre}, NH₃`); cerca(s.N2, sN, `${nombre}, sobra N₂`); cerca(s.H2, sH, `${nombre}, sobra H₂`);
      cerca(m[0], total, `${nombre}, masa antes`); cerca(m[1], total, `${nombre}, masa después`);
    };
    await caso('28 y 3', 'sobra', 'H2', 16.899, 14.101, 0, 31);
    await revisar('lim-gramos-inicio');
    await rapido(); await jugar(900);
    await dice('Se forman 16,90 g de NH₃ · sobran 14,10 g de N₂');
    await responder('El N₂');
    await revisar('lim-gramos');
    await mover('N₂', 14); await mover('H₂', 6); await caso('14 y 6', 'sobra', 'N2', 17.022, 0, 2.978, 20);
    await mover('N₂', 10); await mover('H₂', 10); await caso('10 y 10', 'sobra', 'N2', 12.159, 0, 7.841, 20);
    await jugar(700); await revisar('lim-gramos-10-10');
    await boton('Proporción exacta', 600); await caso('exacta', 'exacta', '', 34.062, 0, 0, 34.062);
    await jugar(700); await dice('Los dos se acaban al mismo tiempo'); await revisar('lim-gramos-exacta');
    await mover('N₂', 28); await mover('H₂', 6); await caso('28 y 6', 'casi', 'H2', 33.79, 0.21, 0, 34);
    await jugar(700); await dice('Están casi en proporción exacta'); await revisar('lim-gramos-casi');
    await mover('N₂', 0); await caso('0 y 6', 'nada', 'N2', 0, 0, 6, 6);
    await dice('Falta nitrógeno: no hay reacción.');
    await mover('H₂', 0); await dice('Ponga algo en la balanza.'); await revisar('lim-gramos-cero');
    await hitos('limitante');
  }

  async function rendimiento() {
    log('\n== Rendimiento ==');
    await abrir('rendimiento');
    await revisar('rend-inicio');
    await rapido();
    const CASOS = [['Con cuidado', 'Bien seco', 90.4, 'posible'], ['Se pierde un poco', 'Bien seco', 78.6, 'posible'], ['Con cuidado', 'Todavía húmedo', 113.9, 'imposible'], ['Se pierde un poco', 'Todavía húmedo', 102.2, 'imposible']];
    for (const [f, s, pct, estado] of CASOS) {
      await clic('#barra .segb', f, { pausa: 300 }); await clic('#barra .segb', s, { pausa: 500 });
      await jugar(900);
      const nombre = `${f}, ${s}`;
      cerca(await vida('porcentaje()'), pct, nombre, 0.05);
      comprobar((await vida('estado()')) === estado, `${nombre}: ${await vida('estado()')}`);
      const d = await dicho();
      comprobar(d.includes('Imposible') === (estado === 'imposible'), `${nombre}: ${estado === 'imposible' ? 'dice' : 'no dice'} “Imposible”`);
      await dice(`Rendimiento: ${String(pct.toFixed(1)).replace('.', ',')} %`);
      await revisar(`rend-${estado}-${String(pct).replace('.', '_')}`);
      if (pct === 90.4) { // con la pregunta sin contestar, repetir un paso la quita
        comprobar(await js(`__em3d.anuncio.hayPregunta()`), 'al terminar sale la pregunta');
        await clic('#barra .rp-paso[data-paso="2"]', '', { pausa: 900 }); await mouseFuera();
        comprobar(!(await js(`__em3d.anuncio.hayPregunta()`)), 'al repetir un paso no queda la pregunta pegada');
      }
      if (pct === 78.6) await responder('Cerca de 78 %');
      if (pct === 113.9) await responder('El cobre estaba húmedo');
    }
    // una pregunta acertada no vuelve a salir al cambiar de opción
    await clic('#barra .segb', 'Con cuidado', { pausa: 300 }); await clic('#barra .segb', 'Bien seco', { pausa: 500 });
    await jugar(900);
    comprobar(!(await js(`__em3d.anuncio.hayPregunta()`)), 'la pregunta ya acertada no vuelve a salir');
    // volver a “Disolver” y pausar: el líquido está azul y todavía no hay cobre
    await clic('#barra .rp-paso[data-paso="2"]', '', { pausa: 1100 });
    await clic('#barra .baccion', '', { pausa: 500 }); await mouseFuera();
    comprobar((await vida('paso()')) === 1 && (await vida('liquido()')) === 'azul' && (await vida('cobre()')) === 0, `al volver: paso ${(await vida('paso()')) + 1}, líquido ${await vida('liquido()')}, ${await vida('cobre()')} granos de cobre`);
    await foto('rend-volver');
    await clic('#barra .rp-paso[data-paso="4"]', '', { pausa: 900 }); await foto('rend-filtrar');
    await clic('#barra .rp-paso[data-paso="5"]', '', { pausa: 1200 }); await foto('rend-secar');
    await clic('#barra .baccion', '', { pausa: 300 });
    await hitos('rendimiento');
  }

  async function fotosintesis() {
    log('\n== Fotosíntesis ==');
    await abrir('fotosintesis');
    await revisar('foto-inicio');
    await rapido();
    const nota = () => js(`[...document.querySelectorAll('#panel p')].some(p => !p.hidden && p.textContent.startsWith('Si suma los números'))`);
    const caso = async (n, co2, agua, glu, o2, total, respuesta) => {
      if (n > 1) await clic('#barra .segb', `${n} mol`, { pausa: 700 });
      await jugar(900);
      for (const [t, v] of [['CO₂', co2], ['Agua', agua], ['Glucosa', glu], ['O₂', o2]]) await dice(`${v} g`, t);
      await dice(`Entra ${total} g`); await dice(`Sale ${total} g`);
      cerca(await vida('entra()'), await vida('sale()'), `${n} mol: entra = sale`, 1e-9);
      comprobar(await nota(), `${n} mol: aparece la nota del redondeo`);
      await revisar(`foto-${n}mol`);
      await responder(respuesta);
    };
    await caso(1, '44,01', '18,02', '30,03', '32,00', '62,02', 'Del CO₂ del aire y del agua');
    await caso(3, '132,03', '54,05', '90,08', '95,99', '186,07', 'El agua');
    await caso(6, '264,05', '108,09', '180,16', '191,99', '372,14', '372 g');
    comprobar((await escribir('30')) === 'bien', 'glucosa: 30 g está bien');
    await clic('#panel .est-resp button', 'Otro ejercicio', { pausa: 300 });
    comprobar((await escribir('132')) === 'bien', 'CO₂: 132 g está bien');
    await foto('foto-respuesta');
    await hitos('fotosintesis');
  }

  async function todas() {
    log('\n== Cambiar de pestaña en plena animación y recargar ==');
    const limpio = async (que) => {
      const e = await js(`({ graf: !!document.getElementById('graficoVivo'), preg: !!__em3d.anuncio.hayPregunta() })`);
      comprobar(!e.graf && !e.preg, `${que}: sin gráfico ni pregunta huérfanos (${e.graf ? 'hay gráfico' : ''}${e.preg ? ' hay pregunta' : ''})`);
    };
    for (const [sub, p] of [['mol'], ['molar'], ['proporciones', 'En gramos'], ['limitante', 'En gramos'], ['rendimiento'], ['fotosintesis']]) {
      await abrir(sub);
      if (p) await parte(p);
      if (sub !== 'molar') await clic('#barra .baccion', '', { pausa: 800 });
      const otra = sub === 'mol' ? 'molar' : 'mol';
      await clic('#secciones .hito b', PESTANA[otra], { pausa: 1500 });
      await limpio(`${sub} → ${otra}`);
      await clic('#secciones .hito b', PESTANA[sub], { pausa: 1500 });
      comprobar((await seccion()) === `estequiometria-${sub}`, `vuelve a ${await seccion()}`);
    }
    await ir('moleculas', 1500); await limpio('al salir de Estequiometría');
    await h.abrirPagina();
    for (const sub of SUBS) { await ir(`estequiometria-${sub}`, 1200); await hitos(sub); }
  }

  async function chico() {
    log('\n== Celular acostado ==');
    for (const sub of SUBS) {
      await ir(`estequiometria-${sub}`, 2200);
      const s = await solapes();
      comprobar(!s.length, `${sub}: sin controles cruzados${s.length ? `: ${s.join(' · ')}` : ''}`);
      await captura(`chico_${sub}`);
    }
  }

  const TODO = { acceso, mol, molar, proporciones, limitante, rendimiento, fotosintesis, todas, chico };
  for (const p of PARTES) await TODO[p]();
}
