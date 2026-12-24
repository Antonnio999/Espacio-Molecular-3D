// Fase 7A (OA 20, “Fórmula empírica y molecular”): la 7.ª pestaña de Estequiometría con clics reales, por porcentajes
// y por combustión, solapes con el panel abierto y oculto, letreros legibles y los 3 hitos.
//   node tools/probar-clics.mjs --guion=formula --salida=formula --tamanos=1366x768,1920x1080   (antes: node ../tools/build.mjs)
//   Celular acostado: FORMULA=chico node tools/probar-clics.mjs --guion=formula --salida=formula-chico --tamanos=844x390
import { ayudantes } from './guion-comun.mjs';

const PARTES = (process.env.FORMULA || 'porcentajes,combustion,hitos').split(',');

export async function correr(h) {
  const { c, js, esperar, log, comprobar, clic, mouseFuera, panel, captura, solapes, ir } = h;
  const { vida, seccion, jugar, rapido, responder, revisar } = ayudantes(h);
  const dicho = () => js(`(()=>{const l=[]; __em3d.scene.traverseVisible(o=>{ if(o.isSprite && o.userData.dice) l.push(o.userData.dice.replace(/\\n/g,' ')); }); return l.join(' | ');})()`);
  const dice = async (t) => { const d = await dicho(); comprobar(d.includes(t), `letrero: “${t}”${d.includes(t) ? '' : ` (se ve: ${d.slice(0, 500)})`}`); };
  const avance = () => js(`(()=>{const e=document.getElementById('modoAvance'); return e.hidden ? '' : e.textContent;})()`);
  const tecla = async (key, code, vk) => { for (const type of ['keyDown', 'keyUp']) await c.enviar('Input.dispatchKeyEvent', { type, key, code, windowsVirtualKeyCode: vk }); };
  async function unidades(n) {
    await js(`document.querySelector('#barra input[type=range][aria-label="Unidades"]').focus()`);
    await tecla('Home', 'Home', 36);
    for (let i = 1; i < n; i++) await tecla('ArrowRight', 'ArrowRight', 39);
    await js(`document.activeElement.blur()`);
    await esperar(700);
  }
  const por = async (k) => clic('#barra .segb', `×${k}`, { pausa: 800 });
  const siguiente = async () => clic('#barra .carrusel .cr-f[aria-label="Siguiente"]', '', { pausa: 900 });
  async function escribirFormula(t) {
    const sel = '#panel input[aria-label="Fórmula empírica"]';
    await clic(sel, '', { pausa: 150 });
    await js(`document.querySelector(${JSON.stringify(sel)}).select()`);
    await c.enviar('Input.insertText', { text: t });
    await clic('#panel button', 'Comprobar', { pausa: 300 });
  }
  const abrir = async () => { await ir('estequiometria-formula', 2000); await panel('abierto'); };
  // calcula y elige el multiplicador que corresponde
  async function caso(id, k, formula, n, molecular, nombre) {
    comprobar((await vida('caso()')) === id, `caso ${await vida('caso()')} (${id})`);
    await jugar(1000);
    await por(k);
    comprobar((await vida('formula()')) === formula && (await vida('mult()')) === k, `${id}: ${await vida('formula()')} con ×${await vida('mult()')}`);
    const d = await dicho();
    comprobar(/Fórmula empírica/.test(d), `${id}: aparece la fórmula (${d.slice(0, 200)})`);
    if (n) {
      await unidades(n);
      comprobar((await vida('molecular()')) === molecular, `${id}: molecular ${await vida('molecular()')} (${molecular})`);
      await dice('Molecular:');
    }
    await revisar(nombre || `formula-${id}`);
  }

  async function porcentajes() {
    log('\n== Fórmula: por porcentajes ==');
    await abrir();
    comprobar((await seccion()) === 'estequiometria-formula', `se abre ${await seccion()}`);
    await clic('#secciones .hito b', 'Fotosíntesis', { pausa: 1500 });
    await clic('#secciones .hito b', 'Fórmula', { pausa: 1500 });
    comprobar((await seccion()) === 'estequiometria-formula', 'se llega desde la pestaña');
    await revisar('formula-inicio');
    await rapido();
    await escribirFormula('FeO2');
    comprobar((await vida('diag()')) === 'redondeoForzado', `“FeO2”: ${await vida('diag()')}`);
    await escribirFormula('Fe4O6');
    comprobar((await vida('diag()')) === 'sinSimplificar', `“Fe4O6”: ${await vida('diag()')}`);
    await escribirFormula('Fe2O3');
    comprobar((await vida('diag()')) === 'bien', `“Fe2O3”: ${await vida('diag()')}`);
    // a medio camino
    await clic('#barra .rp-paso[aria-label="Paso 2"]', '', { pausa: 700 });
    await clic('#barra .baccion', '', { pausa: 300 }); await mouseFuera();
    await revisar('formula-paso2');
    await jugar(1000);
    await responder('Porque la fórmula cuenta átomos, no gramos');
    await dice('O 1,50'); await dice('mol ÷ menor');
    await por(3);
    comprobar((await dicho()).includes('Óxido rojo'), 'con ×3 todavía no hay fórmula');
    await revisar('formula-mal');
    await por(4);
    comprobar((await js(`document.getElementById('panel').textContent`)).includes('se puede simplificar'), '×4 pide el menor');
    await por(2);
    await dice('Fórmula empírica: Fe₂O₃');
    comprobar((await vida('esferas()')) === '2 3', `esferas ${await vida('esferas()')}`);
    await responder('Multiplicar todo por 2: Fe₂O₃');
    await revisar('formula-hematita');
    await siguiente(); await caso('magnetita', 3, 'Fe3O4', 0);
    await siguiente(); await caso('propano', 3, 'C3H8', 1, 'C3H8');
    await siguiente(); await caso('aromatico', 4, 'C4H5', 2, 'C8H10');
    await siguiente(); await caso('muestra', 5, 'C5H6', 0);
    await siguiente(); await caso('fosforo', 2, 'P2O5', 2, 'P4O10');
    await siguiente();
    await jugar(1000); await por(1);
    await unidades(3); await revisar('formula-uva-3');
    comprobar((await vida('molecular()')) === '', 'con 3 unidades todavía no');
    await unidades(6);
    comprobar((await vida('molecular()')) === 'C6H12O6', `glucosa: ${await vida('molecular()')}`);
    await dice('Molecular: C₆H₁₂O₆');
    await responder('La masa molar: dice cuántas unidades tiene la molécula');
    await revisar('formula-uva');
    await siguiente(); await caso('vinagre', 1, 'CH2O', 2, 'C2H4O2');
  }

  async function combustion() {
    log('\n== Fórmula: por combustión ==');
    await abrir();
    await clic('#barra .segb', 'Combustión', { pausa: 900 });
    comprobar((await vida('caso()')) === 'alcohol', `combustión abre ${await vida('caso()')}`);
    await revisar('formula-comb-inicio');
    await clic('#barra .baccion', '', { pausa: 1800 }); await mouseFuera();
    await clic('#barra .baccion', '', { pausa: 300 }); await mouseFuera();
    await revisar('formula-comb-arde');
    await jugar(1000);
    await dice('CO₂ 6,16 g'); await dice('H₂O 3,78 g'); await dice('O 1,12 g (resto)');
    await por(1);
    await dice('Fórmula empírica: C₂H₆O');
    await revisar('formula-alcohol');
    await rapido();
    await siguiente(); await caso('encendedor', 2, 'C2H5', 2, 'C4H10');
    await clic('#barra .segb', 'Porcentajes', { pausa: 900 });
    comprobar((await vida('caso()')) === 'hematita', `porcentajes abre ${await vida('caso()')}`);
  }

  async function hitos() {
    log('\n== Hitos ==');
    comprobar((await avance()) === '✓ 3 de 3', `hitos: ${await avance()}`);
    await h.abrirPagina();
    await ir('estequiometria-formula', 1500);
    comprobar((await avance()) === '✓ 3 de 3', `tras recargar: ${await avance()}`);
  }

  async function chico() {
    log('\n== Celular acostado ==');
    await ir('estequiometria-formula', 2200);
    const rev = async (n) => { const s = await solapes(); comprobar(!s.length, `${n}: sin controles cruzados${s.length ? `: ${s.join(' · ')}` : ''}`); await captura(`chico_${n}`); };
    await rev('inicio');
    await jugar(1000); await por(2);
    await rev('empirica');
    await siguiente(); await siguiente(); await jugar(1000); await por(3); await unidades(1);
    await rev('molecular');
    await panel('oculto'); await esperar(900);
    await rev('oculto');
    await panel('abierto');
  }

  const TODO = { porcentajes, combustion, hitos, chico };
  for (const p of PARTES) await TODO[p]();
}
