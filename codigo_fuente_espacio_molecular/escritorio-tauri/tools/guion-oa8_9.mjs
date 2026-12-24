// Fase 6B (8.° básico, Física OA 8 “Electrizar y riesgos” y OA 9 “Generar electricidad”): las seis pestañas con
// clics reales, acceso desde el mapa, el buscador y el inicio, solapes con el panel abierto y oculto, letreros
// legibles dentro de la zona libre y los 14 hitos. El celular acostado se revisa aparte:
//   node tools/verificar-v2.mjs --tamanos=844x390 --salida=chico
//   node tools/probar-clics.mjs --guion=oa8_9 --salida=oa8_9 --tamanos=1366x768,1920x1080  (antes: node ../tools/build.mjs)
//   OA=acceso,electroscopio,riesgos,pila,panel,generador,matriz (variable de entorno)
import { ayudantes } from './guion-comun.mjs';

const TODAS = 'acceso,electroscopio,riesgos,pila,panel,generador,matriz';
const PARTES = (process.env.OA || TODAS).split(',');
const MODO = { electroscopio: 'cargas', riesgos: 'cargas', pila: 'generacion', panel: 'generacion', generador: 'generacion', matriz: 'generacion' };
const HITOS = { electroscopio: 3, riesgos: 3, pila: 2, panel: 2, generador: 2, matriz: 2 };

export async function correr(h) {
  const { c, js, esperar, log, comprobar, clic, clicEn, mouseFuera, panel, captura, solapes, ir } = h;
  const ay = ayudantes(h);
  const { foto, vida, seccion, anuncio, jugar, rapido, responder, enPantalla } = ay;
  const { revisar } = ay;
  const avance = () => js(`(()=>{const e=document.getElementById('modoAvance'); return e.hidden ? '' : e.textContent;})()`);
  const hitos = async (sub) => comprobar((await avance()) === `✓ ${HITOS[sub]} de ${HITOS[sub]}`, `${sub}: ${await avance()} hitos`);
  const abrir = async (sub, pausa = 2200) => { await ir(`${MODO[sub]}-${sub}`, pausa); await panel('abierto'); };
  const siguiente = async (pausa = 1100) => { await clic('#barra .carrusel .cr-f[aria-label="Siguiente"]', '', { pausa }); await mouseFuera(); };
  const boton = async (texto, pausa = 700) => { await clic('#barra .segb', texto, { pausa }); await mouseFuera(); };
  // salta a un paso y lo deja quieto cerca del final, para revisarlo
  // Fase 10A: elegir un paso deja la animación en pausa; para ver el paso «cerca del final» se la echa a andar un rato y se la detiene
  const enPaso = async (n, ms = 1300) => { await clic(`#barra .rp-paso[data-paso="${n}"]`, '', { pausa: 120 }); await clic('#barra .baccion', '', { pausa: ms }); await clic('#barra .baccion', '', { pausa: 200 }); await mouseFuera(); };
  const velocidad = async (v) => { for (let k = 0; k < 6 && (await js(`document.querySelector('#barra .rp-vel').textContent`)) !== v; k++) await rapido(); };
  const alTerminar = async (pausa = 900) => { await velocidad('×2'); await jugar(pausa); await velocidad('×1'); };
  const tecla = async (key, code, vk) => { for (const type of ['keyDown', 'keyUp']) await c.enviar('Input.dispatchKeyEvent', { type, key, code, windowsVirtualKeyCode: vk }); };
  async function mover(etiqueta, valor) {
    // 1.4.0: si el deslizador está guardado en «Capas», se abre y al final se cierra
    const enCapas = await js(`!!document.querySelector('#barra .ventanita[hidden] input[type=range][aria-label=${JSON.stringify(etiqueta)}]')`);
    if (enCapas) await clic('#barra .capas-b', '', { pausa: 200 });
    const pasos = await js(`(()=>{const r=document.querySelector('#barra input[type=range][aria-label=${JSON.stringify(etiqueta)}]'); r.focus(); return Math.round((${valor} - +r.min) / +r.step);})()`);
    await tecla('Home', 'Home', 36);
    for (let i = 0; i < pasos; i++) await tecla('ArrowRight', 'ArrowRight', 39);
    await js(`document.activeElement.blur()`);
    await esperar(400);
    if (enCapas) await clic('#barra .capas-b', '', { pausa: 250 });
  }

  async function acceso() {
    log('\n== Acceso desde el mapa, el buscador y el inicio ==');
    const rutas = [
      ['OA 8Fuerzas eléctricas', 'El electroscopio', 'cargas-electroscopio', 'mapa8'],
      ['OA 9Generación de electricidad', 'La matriz de Chile', 'generacion-matriz', 'mapa9'],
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
    for (const [palabra, oa] of [['pararrayos', 'OA 8'], ['electroscopio', 'OA 8'], ['fotovoltaico', 'OA 9'], ['pila', 'OA 9'], ['hidroelectrica', 'OA 9'], ['OA 9', 'OA 9']]) {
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
    await clic('.tarjeta', 'Electrizar y riesgos', { pausa: 2000 });
    comprobar((await seccion()) === 'cargas-electroscopio', `la tarjeta abre ${await seccion()}`);
    for (const [t, id] of [['Riesgos', 'riesgos'], ['Electroscopio', 'electroscopio']]) {
      await clic('#secciones .hito b', t, { pausa: 1700 });
      comprobar((await seccion()) === `cargas-${id}`, `la pestaña abre ${await seccion()}`);
    }
    await ir('inicio-tarjetas', 1500);
    await clic('.tarjeta', 'Generar electricidad', { pausa: 2000 });
    comprobar((await seccion()) === 'generacion-pila', `la tarjeta abre ${await seccion()}`);
    for (const [t, id] of [['Panel solar', 'panel'], ['Centrales', 'generador'], ['Chile', 'matriz'], ['Pilas', 'pila']]) {
      await clic('#secciones .hito b', t, { pausa: 1700 });
      comprobar((await seccion()) === `generacion-${id}`, `la pestaña abre ${await seccion()}`);
    }
  }

  async function electroscopio() {
    log('\n== El electroscopio ==');
    await abrir('electroscopio');
    await revisar('electro-neutro');
    const MET = { acercar: ['Solo acercar', 3], contacto: ['Por contacto', 4], induccion: ['Por inducción', 5] };
    const RESP = { acercar: 'La carga total no cambió', contacto: 'Del mismo signo', induccion: 'De signo contrario' };
    for (const [mat, nombre] of [['plastico', 'Plástico (−)'], ['vidrio', 'Vidrio (+)']]) {
      await boton(nombre);
      const signo = mat === 'plastico' ? 1 : -1; // electrones de más que deja el contacto
      for (const [id, [t, n]] of Object.entries(MET)) {
        await boton(t);
        comprobar((await vida('metodo()')) === id && (await vida('varilla()')) === mat, `${id} con ${mat}`);
        for (let p = 2; p <= n; p++) {
          await enPaso(p, 2000);
          if (mat === 'plastico' || (id === 'induccion' && p > 2)) await revisar(`electro-${id}-${mat}-${p}`);
        }
        await alTerminar(1200);
        const total = await vida('total()'), ang = await vida('angulo()'), hojas = await vida('hojas()');
        if (id === 'acercar') comprobar(total === 0 && ang === 0, `acercar (${mat}): vuelve a quedar neutro y cerrado (${total}, ${ang}°)`);
        if (id === 'contacto') comprobar(Math.sign(total) === signo && ang > 15, `contacto (${mat}): queda cargado como la varilla (${total}, hojas ${hojas}, ${ang}°)`);
        if (id === 'induccion') comprobar(Math.sign(total) === -signo && ang > 15, `inducción (${mat}): queda de signo contrario (${total}, hojas ${hojas}, ${ang}°)`);
        if (mat === 'plastico') { comprobar((await ay.hayPregunta()), `${id}: al final sale la pregunta`); await revisar(`electro-${id}-final`); await responder(RESP[id]); }
      }
    }
    await hitos('electroscopio');
  }

  async function riesgos() {
    log('\n== Riesgos eléctricos ==');
    await abrir('riesgos');
    await revisar('riesgos-inicio');
    // tormenta: sin y con pararrayos
    for (const [op, texto] of [['sin', 'Sin pararrayos'], ['con', 'Con pararrayos']]) {
      await boton(texto);
      comprobar((await vida('opcion()')) === op, `tormenta ${texto}`);
      for (const p of [2, 3, 4]) { await enPaso(p, p === 3 ? 700 : 2000); await revisar(`rayo-${op}-${p}`); }
      await alTerminar();
      comprobar((await vida('fuego()')) === (op === 'sin'), `${op} pararrayos: ${op === 'sin' ? 'el techo se quema' : 'no hay fuego'}`);
      if (op === 'sin') await responder('Entrar a una casa');
    }
    await siguiente();
    comprobar((await vida('riesgo()')) === 'auto', 'auto');
    for (const p of [1, 2, 3]) { await enPaso(p, 1700); await revisar(`auto-${p}`); }
    await alTerminar();
    await responder('La carrocería de metal');
    await siguiente();
    comprobar((await vida('riesgo()')) === 'bencina', 'bencinera');
    for (const [op, texto] of [['sin', 'Sin descargarse'], ['con', 'Toca el metal primero']]) {
      await boton(texto);
      for (const p of [1, 2, 3]) { await enPaso(p, 2200); await revisar(`bencina-${op}-${p}`); }
      await alTerminar();
      comprobar((await vida('fuego()')) === (op === 'sin'), `${op}: ${op === 'sin' ? 'la chispa enciende los vapores' : 'sin chispa ni fuego'}`);
      await revisar(`bencina-${op}-final`);
      if (op === 'sin') await responder('Tocar una parte metálica');
    }
    await hitos('riesgos');
  }

  async function pila() {
    log('\n== Pilas y baterías ==');
    await abrir('pila');
    const V = { daniell: 1.1, limon: 0.9, limones: 3.6 };
    for (const [i, id] of ['daniell', 'limon', 'limones'].entries()) {
      if (i) await siguiente(1600);
      comprobar((await vida('pila()')) === id && Math.abs((await vida('voltaje()')) - V[id]) < 0.01, `${id}: ${V[id]} V`);
      await revisar(`pila-${id}-inicio`);
      for (const p of [2, 3]) { await enPaso(p, 2600); await revisar(`pila-${id}-${p}`); }
      await alTerminar();
      comprobar((await vida('enciende()')) === (id === 'limones'), `${id}: ${id === 'limones' ? 'enciende el LED' : 'no enciende el LED'}`);
      if (id === 'daniell') await responder('De una reacción química');
      if (id === 'limones') await responder('Porque en serie');
    }
    await hitos('pila');
  }

  async function panelSolar() {
    log('\n== Panel fotovoltaico ==');
    await abrir('panel');
    await revisar('panel-amanecer');
    await mover('Hora del día', 13);
    comprobar(Math.abs((await vida('potencia()')) - 400) < 1, `a las 13:00: ${Math.round(await vida('potencia()'))} W`);
    await revisar('panel-mediodia');
    await clic('#barra .interr', 'Nublado', { pausa: 600 }); await mouseFuera();
    comprobar(Math.abs((await vida('potencia()')) - 100) < 1, `nublado: ${Math.round(await vida('potencia()'))} W`);
    await revisar('panel-nublado');
    await clic('#barra .interr', 'Nublado', { pausa: 600 }); await mouseFuera();
    await mover('Hora del día', 17.5);
    await revisar('panel-tarde');
    await clic('#barra .rp-b[aria-label="Volver al principio"]', '', { pausa: 300 });
    await alTerminar(1200);
    comprobar((await vida('potencia()')) === 0, 'a las 20:00 no produce');
    await revisar('panel-noche');
    await responder('La luz del Sol');
    await esperar(3800);
    await responder('No produce');
    await hitos('panel');
  }

  async function generador() {
    log('\n== Generador y centrales ==');
    await abrir('generador');
    await revisar('generador-inicio');
    for (const [i, id] of ['hidro', 'eolica', 'termica', 'nuclear', 'geotermica'].entries()) {
      if (i) await siguiente(1500);
      comprobar((await vida('central()')) === id, `central ${id}`);
      await clic('#barra .baccion', '', { pausa: 2600 }); await mouseFuera();
      await clic('#barra .baccion', '', { pausa: 300 }); await mouseFuera();
      await revisar(`generador-${id}`);
      if (id === 'termica') { await clic('#barra .baccion', '', { pausa: 2400 }); await mouseFuera(); await responder('Algo hace girar'); await clic('#barra .baccion', '', { pausa: 300 }); }
    }
    await mover('Vueltas por segundo', 3);
    comprobar((await vida('maximo()')) === 100, 'con 3 vueltas por segundo, voltaje máximo');
    await clic('#barra .baccion', '', { pausa: 2000 }); await mouseFuera(); await clic('#barra .baccion', '', { pausa: 300 }); await mouseFuera();
    await revisar('generador-rapido');
    await mover('Vueltas por segundo', 0);
    await clic('#barra .baccion', '', { pausa: 2600 }); await mouseFuera();
    comprobar((await vida('voltaje()')) === 0 && (await vida('maximo()')) === 0, 'quieto: 0 de voltaje');
    await revisar('generador-quieto');
    await responder('Es cero');
    await hitos('generador');
  }

  async function matriz() {
    log('\n== La matriz de Chile ==');
    await abrir('matriz');
    comprobar((await vida('barras()')) === 9, '9 fuentes');
    await revisar('matriz-todas');
    await boton('Renovables');
    comprobar((await vida('visibles()')) === 5, `renovables: ${await vida('visibles()')} barras`);
    await revisar('matriz-renovables');
    await responder('Cerca de dos de cada tres');
    await boton('Fósiles');
    comprobar((await vida('visibles()')) === 3, `fósiles: ${await vida('visibles()')} barras`);
    await revisar('matriz-fosiles');
    await boton('Todas');
    // se toca la barra del carbón (la tercera, contando desde la izquierda)
    await clicEn(...await enPantalla(-3.2, -1.5, 0.5)); await esperar(700); await mouseFuera();
    comprobar((await vida('fuente()')) === 'carbon', `al tocar la barra se elige ${await vida('fuente()')}`);
    await revisar('matriz-carbon');
    await responder('Al quemarlo');
    for (let i = 0; i < 4; i++) await siguiente(600);
    await revisar('matriz-otra');
    await hitos('matriz');
  }

  const fn = { acceso, electroscopio, riesgos, pila, panel: panelSolar, generador, matriz };
  for (const p of PARTES) await fn[p]();
  await captura('fin');
}
