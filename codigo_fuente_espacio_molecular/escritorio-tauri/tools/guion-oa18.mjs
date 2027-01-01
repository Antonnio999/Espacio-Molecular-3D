// Fase 7A (OA 18, “Conservación de la masa”): las tres pestañas con clics reales, acceso desde el mapa y el buscador,
// solapes con el panel abierto y oculto, letreros legibles dentro de la zona libre y los 9 hitos.
//   node tools/probar-clics.mjs --guion=oa18 --salida=oa18 --tamanos=1366x768,1920x1080   (antes: node ../tools/build.mjs)
//   OA18=acceso,abierto,asado,datos,todas (variable de entorno)
//   Celular acostado: OA18=chico node tools/probar-clics.mjs --guion=oa18 --salida=oa18-chico --tamanos=844x390
import { ayudantes } from './guion-comun.mjs';

const PARTES = (process.env.OA18 || 'acceso,abierto,asado,datos,todas').split(',');
const SUBS = ['abierto', 'asado', 'datos'];
const PESTANA = { abierto: 'Abierto o cerrado', asado: '¿Adónde fue la masa?', datos: 'Datos de laboratorio' };
const HITOS = { abierto: 3, asado: 2, datos: 4 };

export async function correr(h) {
  const { c, js, esperar, log, comprobar, clic, mouseFuera, panel, captura, solapes, ir } = h;
  const { foto, vida, seccion, anuncio, jugar, rapido, responder, revisar } = ayudantes(h);
  const dicho = () => js(`(()=>{const l=[]; __em3d.scene.traverseVisible(o=>{ if(o.isSprite && o.userData.dice) l.push(o.userData.dice.replace(/\\n/g,' ')); }); return l.join(' | ');})()`);
  // el resultado se dice una sola vez: en la frase de abajo y no otra vez como título sobre el montaje (1.7.0)
  const unaVez = async (t) => { const f = await anuncio(), d = await dicho(); comprobar(f.includes(t) && !d.includes(t), `la frase dice “${t}” y el 3D no lo repite${f.includes(t) && !d.includes(t) ? '' : ` (frase: ${f.slice(0, 160)} · 3D: ${d.slice(0, 300)})`}`); };
  const dice = async (t, nombre) => { const d = await dicho(); comprobar(d.includes(t), `${nombre || 'letrero'}: “${t}”${d.includes(t) ? '' : ` (se ve: ${d.slice(0, 500)})`}`); };
  const cerca = (a, b, nombre, d = 0.005) => comprobar(Math.abs(a - b) <= d, `${nombre}: ${(+a).toFixed(3)} (debe ser ${b})`);
  const avance = () => js(`(()=>{const e=document.getElementById('modoAvance'); return e.hidden ? '' : e.textContent;})()`);
  const hitos = async (sub) => comprobar((await avance()) === `✓ ${HITOS[sub]} de ${HITOS[sub]}`, `${sub}: ${await avance()} hitos`);
  const tecla = async (key, code, vk) => { for (const type of ['keyDown', 'keyUp']) await c.enviar('Input.dispatchKeyEvent', { type, key, code, windowsVirtualKeyCode: vk }); };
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
  const abrir = async (sub, pausa = 2000) => { await ir(`conservacion-${sub}`, pausa); await panel('abierto'); };
  // desde la 1.7.0 el recipiente va con las cantidades: sobre la barra en el PC y en la hoja «Medir» en el celular
  const seg = async (texto, pausa = 500) => {
    const oculto = await js(`(()=>{ const b = [...document.querySelectorAll('#hojaAtomos .segb')].find((x) => x.textContent.trim() === ${JSON.stringify(texto)}); return !!b && document.getElementById('hojaAtomos').hidden; })()`);
    if (oculto) await clic('#btnAtomos', '', { pausa: 400 });
    await clic('#barra .segb, .kp-sel .segb', texto, { pausa }); if (oculto) await js(`__em3d.atomos.abrir(false)`);
  };
  const siguiente = async () => clic('#barra .carrusel .cr-f[aria-label="Siguiente"]', '', { pausa: 900 });
  const capa = async (texto) => {
    await clic('#barra .capas-b', '', { pausa: 250 });
    await clic('#barra .capas-caja .interr', texto, { pausa: 300 });
    await clic('#barra .capas-b', '', { pausa: 250 });
    await mouseFuera();
  };

  async function acceso() {
    log('\n== Acceso desde el mapa, el buscador y el inicio ==');
    await ir('inicio-mapa', 1800);
    await clic('.mp-oa', 'OA 18Conservación de la materia', { pausa: 700 });
    const n = await js(`document.querySelectorAll('.mp-sec').length`);
    comprobar(n === 5, `el mapa muestra ${n} secciones en OA 18`);
    const s = await solapes(); comprobar(!s.length, `mapa sin solapes ${s.join(' · ')}`);
    await foto('acceso-mapa');
    await clic('.mp-sec', 'Datos de laboratorio', { pausa: 1800 });
    comprobar((await seccion()) === 'conservacion-datos', `desde el mapa se llega a ${await seccion()}`);
    await ir('inicio-tarjetas', 1500);
    for (const palabra of ['conservación de la masa', 'balanza', 'bicarbonatp', 'asado']) {
      await js(`(()=>{const e=document.querySelector('.pt-buscar'); e.value=''; e.focus(); e.dispatchEvent(new Event('input'));})()`);
      await c.enviar('Input.insertText', { text: palabra });
      await esperar(600);
      const chips = await js(`[...document.querySelectorAll('.pt-res .chip')].map(e=>e.textContent)`);
      comprobar(chips.some((t) => t.includes('OA 18')), `buscar “${palabra}” ofrece OA 18 (${chips.join(' | ')})`);
    }
    await js(`(()=>{const e=document.querySelector('.pt-buscar'); e.value=''; e.dispatchEvent(new Event('input'));})()`);
    await ir('inicio-tarjetas', 1500);
    await clic('.tarjeta', 'Conservación de la masa', { pausa: 2000 });
    comprobar((await seccion()) === 'conservacion-abierto', `la tarjeta abre ${await seccion()}`);
    for (const sub of [...SUBS.slice(1), 'abierto']) {
      await clic('#secciones .hito b', PESTANA[sub], { pausa: 1600 });
      comprobar((await seccion()) === `conservacion-${sub}`, `la pestaña abre ${await seccion()}`);
    }
  }

  async function abierto() {
    log('\n== Abierto o cerrado ==');
    await abrir('abierto');
    await revisar('abierto-inicio');
    await rapido();
    await seg('Baja');
    await jugar(900);
    cerca(await vida('lectura()'), 114.83, 'vinagre abierto');
    await dice('114,83 g'); await unaVez('La balanza marca 0,79 g menos'); await dice('Fuera O 6 C 3');
    const texPanel = await js(`document.getElementById('panel').textContent + ' ## ' + [...document.querySelectorAll('.nota-estado')].map((e) => e.textContent).join(' | ')`);
    comprobar(texPanel.includes('✓ acertó'), `la predicción “Baja” acierta${texPanel.includes('✓ acertó') ? '' : ` (${texPanel.slice(-300)})`}`);
    await responder('No: salió como CO₂');
    await revisar('abierto-bicarbonato');
    await seg('Con tapón', 900); await seg('Igual'); await jugar(900);
    cerca(await vida('lectura()'), 115.62, 'vinagre con tapón'); await unaVez('La masa no cambió');
    await responder('No, se conservó');
    await revisar('abierto-tapon');
    await seg('Con globo', 900); await jugar(900);
    cerca(await vida('lectura()'), 117.2, 'vinagre con globo'); await unaVez('0,52 g menos');
    await revisar('abierto-globo');
    await capa('Balanza en campana sin aire'); await jugar(900);
    cerca(await vida('lectura()'), 117.72, 'con campana sin aire'); await unaVez('La masa no cambió'); await dice('Campana sin aire');
    await revisar('abierto-campana');
    await capa('Balanza en campana sin aire');
    await capa('Termómetro'); await jugar(900); await dice('18 °C');
    await capa('Átomos dentro y fuera');
    comprobar(!(await dicho()).includes('Fuera C'), 'al apagar la capa no quedan los recuentos');
    await capa('Átomos dentro y fuera');
    await revisar('abierto-termometro');
    await capa('Termómetro');

    await siguiente();
    comprobar((await vida('reaccion()')) === 'herrumbre', `carrusel: ${await vida('reaccion()')}`);
    comprobar((await vida('recipiente()')) === 'abierto', 'con la virutilla se pasa a abierto');
    comprobar(await js(`document.querySelector('.segb[data-v="globo"]').disabled`), 'el globo queda desactivado');
    await jugar(900); cerca(await vida('lectura()'), 36.98, 'virutilla abierta'); await unaVez('0,86 g más');
    await revisar('abierto-virutilla');
    await mover('Hierro que arde', 50); await jugar(900); cerca(await vida('lectura()'), 36.55, 'con la mitad del hierro');
    await mover('Hierro que arde', 100);
    await seg('Con tapón', 900); await jugar(900);
    cerca(await vida('lectura()'), 36.12, 'virutilla tapada');
    await unaVez('La masa no cambió');
    await revisar('abierto-virutilla-tapon');

    await siguiente();
    comprobar((await vida('reaccion()')) === 'precipitado', `carrusel: ${await vida('reaccion()')}`);
    for (const r of ['Abierto', 'Con globo', 'Con tapón']) {
      await seg(r, 900); await jugar(900);
      comprobar((await vida('veredicto()')) === 'conserva', `precipitado ${r}: ${await vida('veredicto()')}`);
    }
    await seg('Abierto', 900); await jugar(900);
    await responder('No entró ni salió nada');
    await revisar('abierto-precipitado');
    await hitos('abierto');
  }

  async function asado() {
    log('\n== ¿Adónde fue la masa? ==');
    await abrir('asado');
    await revisar('asado-inicio');
    await rapido();
    await jugar(900);
    cerca(await vida('co2()'), 428.7, 'CO₂ de 117 g', 0.05);
    cerca(await vida('ahora()'), await vida('antes()'), 'antes = ahora', 1e-6);
    await dice('CO₂ 428,7 g'); await dice('Ceniza 3 g'); await dice('Antes 431,7 g'); await dice('Ahora 431,7 g'); await dice('Balanza de cocina 3 g');
    await responder('No pesa los gases');
    await revisar('asado-final');
    await mover('Carbón', 500); await mover('Ceniza', 5); await jugar(900);
    cerca(await vida('co2()'), 1740.4, '500 g con 5 % de ceniza', 0.2);
    await responder('El doble');
    await revisar('asado-500');
    await mover('Carbón', 50); await mover('Ceniza', 1); await jugar(900);
    await revisar('asado-50');
    // a la mitad del camino la suma sigue igual
    await clic('#barra .rp-b:not(.rp-vel)', '', { pausa: 1500 }); // un solo paso: no hay número que apretar, se vuelve al principio
    await clic('#barra .baccion', '', { pausa: 400 }); await mouseFuera();
    cerca(await vida('ahora()'), await vida('antes()'), 'a medias la suma no cambia', 1e-6);
    await revisar('asado-medio');
    await hitos('asado');
  }

  async function escribirEn(etiqueta, texto) {
    const sel = `#panel input[aria-label=${JSON.stringify(etiqueta)}]`;
    await clic(sel, '', { pausa: 150 });
    await js(`document.querySelector(${JSON.stringify(sel)}).select()`);
    await c.enviar('Input.insertText', { text: texto });
  }
  async function resolver(dm, pct, causa) {
    await escribirEn('Diferencia de masa en gramos', dm);
    await escribirEn('Porcentaje de diferencia', pct);
    await clic('#panel .cons-causas button', causa, { pausa: 300 });
    await clic('#panel button', 'Sí, se cumple', { pausa: 500 });
  }
  async function datos() {
    log('\n== Datos de laboratorio ==');
    await abrir('datos');
    await revisar('datos-inicio');
    // una respuesta mala primero
    await escribirEn('Diferencia de masa en gramos', '1');
    await clic('#panel button', 'Comprobar', { pausa: 300 });
    comprobar((await vida('listo()')) === false, 'una diferencia mala no resuelve el grupo');
    await resolver('0,01', '0,01', 'Error de la balanza');
    comprobar((await vida('listo()')) === true, 'grupo A resuelto');
    await seg('Grupo B', 700); await resolver('0,79', '0,68', 'El gas salió');
    comprobar((await vida('listo()')) === true, 'grupo B resuelto');
    await revisar('datos-B');
    await seg('Grupo C', 700); await resolver('0,52', '0,44', 'Empuje del aire');
    await revisar('datos-C');
    await seg('Grupo D', 700); await resolver('0,31', '0,27', 'Se fugó gas');
    comprobar((await vida('resueltos()')) === 4, `resueltos: ${await vida('resueltos()')}`);
    await revisar('datos-D');
    await hitos('datos');
    await clic('#panel button', 'Balanza de 0,001 g', { pausa: 2200 });
    comprobar((await seccion()) === 'conservacion-abierto', `la mejora abre ${await seccion()}`);
    comprobar((await vida('recipiente()')) === 'tapon' && (await vida('decimales()')) === 3, 'con tapón y 3 decimales');
    await dice('115,620 g');
    comprobar((await anuncio()).includes('Mejora'), `guía: ${await anuncio()}`);
    await revisar('datos-mejora');
  }

  async function todas() {
    log('\n== Cambiar de pestaña en plena animación y recargar ==');
    for (const sub of SUBS) {
      await abrir(sub);
      if (sub !== 'datos') await clic('#barra .baccion', '', { pausa: 800 });
      const otra = sub === 'abierto' ? 'asado' : 'abierto';
      await clic('#secciones .hito b', PESTANA[otra], { pausa: 1500 });
      const e = await js(`({ preg: !!__em3d.anuncio.hayPregunta() })`);
      comprobar(!e.preg, `${sub} → ${otra}: sin pregunta huérfana`);
      await clic('#secciones .hito b', PESTANA[sub], { pausa: 1500 });
      comprobar((await seccion()) === `conservacion-${sub}`, `vuelve a ${await seccion()}`);
    }
    await h.abrirPagina();
    for (const sub of SUBS) { await ir(`conservacion-${sub}`, 1200); await hitos(sub); }
  }

  async function chico() {
    log('\n== Celular acostado ==');
    for (const sub of SUBS) {
      await ir(`conservacion-${sub}`, 2200);
      const s = await solapes();
      comprobar(!s.length, `${sub}: sin controles cruzados${s.length ? `: ${s.join(' · ')}` : ''}`);
      await captura(`chico_${sub}`);
      if (sub !== 'datos') {
        await jugar(900);
        const s2 = await solapes();
        comprobar(!s2.length, `${sub} al final: sin controles cruzados${s2.length ? `: ${s2.join(' · ')}` : ''}`);
        await captura(`chico_${sub}_final`);
      }
      await panel('oculto'); await esperar(900);
      const s3 = await solapes();
      comprobar(!s3.length, `${sub} con el recuadro oculto: sin controles cruzados${s3.length ? `: ${s3.join(' · ')}` : ''}`);
      await captura(`chico_${sub}_oculto`);
      await panel('abierto');
    }
  }

  const TODO = { acceso, abierto, asado, datos, todas, chico };
  for (const p of PARTES) await TODO[p]();
}
