// OA 20 · Fórmula empírica y molecular: de la composición (en % o por combustión) a la fórmula. Se ve el camino:
// gramos → mol → dividir por el menor → multiplicar hasta que todos sean enteros → comparar con la masa molar.
import * as THREE from 'three';
import { h, seccion, boton, segmentado, carrusel, reproductor, ponerTexto, IC } from '../../ui.js';
import { bloqueCalculo, D, cociente } from '../../notacion_vista.js';
import { texto, miniAtomos } from '../comun.js';
import { colorDe } from '../../quimica.js';
import { cierre, cajaDe, v3 } from './taller.js';
import { montar, atomo, molecula, fuego, enTramo } from './reac_comun.js';
import {
  cifra, masaMolar, leerFormula, txFormula, formulaEmpirica, analisisCombustion, formulaMolecular,
  diagnosticoEmpirica, TOL_ENTERO,
} from './estequio_calc.js';
import { rotulo, escribir, deslizador, corto, COLOR_FUERTE } from './estequio_comun.js';
import { sonido } from '../../sonido.js';

// casos con datos inventados; `M` es la masa molar “medida” (g/mol), cuando se pide la molecular
export const CASOS = [
  { id: 'hematita', t: 'Óxido rojo de hierro', pct: [['Fe', 69.94], ['O', 30.06]] },
  { id: 'magnetita', t: 'Imán natural (magnetita)', pct: [['Fe', 72.36], ['O', 27.64]] },
  { id: 'propano', t: 'Gas de balón', pct: [['C', 81.71], ['H', 18.29]], M: 44.1 },
  { id: 'aromatico', t: 'Disolvente aromático', pct: [['C', 90.51], ['H', 9.49]], M: 106.2 },
  { id: 'muestra', t: 'Muestra de laboratorio', pct: [['C', 90.85], ['H', 9.15]] },
  { id: 'fosforo', t: 'Polvo que seca el aire', pct: [['P', 43.64], ['O', 56.36]], M: 283.9 },
  { id: 'uva', t: 'Azúcar de la uva', pct: [['C', 40.0], ['H', 6.71], ['O', 53.29]], M: 180.2 },
  { id: 'vinagre', t: 'Ácido del vinagre', pct: [['C', 40.0], ['H', 6.71], ['O', 53.29]], M: 60.1 },
  { id: 'alcohol', t: 'Alcohol de una botella', comb: { muestra: 3.22, co2: 6.16, h2o: 3.78 } },
  { id: 'encendedor', t: 'Gas de encendedor', comb: { muestra: 2.9, co2: 8.8, h2o: 4.5 }, M: 58.1 },
];
export const resolverCaso = (c) => (c.comb ? analisisCombustion(c.comb) : formulaEmpirica(c.pct.map(([s, v]) => ({ s, v }))));

const PISO = -2.3, ALTO_BLOQUE = 4.4, X_BLOQUE = -6.2, X_DER = 5.3, POR_FILA = 3, TOPE = 40, PASO_MAX = 0.6, ALTO_PILA = 5;
const MENSAJE = {
  sinSimplificar: 'Divida todos los subíndices por el mismo número: la empírica usa los enteros más chicos.',
  redondeoForzado: 'Un cociente como 1,5 no se redondea a 2: multiplique todos por el mismo número.',
  usoPorcentajes: 'Los gramos y los % no son cantidades de átomos: primero pase a mol.',
  elementos: 'Revise qué elementos tiene la muestra.',
  ilegible: 'Escriba los símbolos con mayúscula y el número después, por ejemplo C2H6O.',
  lejos: 'Todavía no. Pase a mol, divida por el menor y busque números enteros.',
};
const nombreCombustion = (c) => `${cifra(c.muestra)} g → CO₂ ${cifra(c.co2)} g y H₂O ${cifra(c.h2o)} g`;

export function escenaFormula(app, grupo) {
  const caja = cajaDe(-7.3, -3.7, 7.3, 3.5);
  const tl = montar(app, grupo, caja, [0, 0.12, 1], 40);
  const fin = cierre(app, 'estequiometria/formula', [
    { id: 'mol', q: '¿Por qué se pasan los gramos a mol antes de buscar la fórmula?', op: ['Porque la fórmula cuenta átomos, no gramos', 'Porque los gramos no se pueden dividir', 'Para que la suma dé 100'], ok: 0,
      si: 'Un mol siempre tiene la misma cantidad de átomos: así se comparan.', no: 'Piense qué cuentan los subíndices de una fórmula.' },
    { id: 'medio', q: 'Si sale Fe 1 : O 1,5, ¿qué se hace?', op: ['Multiplicar todo por 2: Fe₂O₃', 'Redondear 1,5 a 2: FeO₂', 'Escribir FeO₁,₅'], ok: 0,
      si: 'No existe medio átomo: se multiplica todo por el mismo número.', no: 'En una fórmula los subíndices son enteros y la proporción no puede cambiar.' },
    { id: 'molecular', q: 'El azúcar de la uva y el ácido del vinagre tienen la empírica CH₂O. ¿Qué los diferencia?', op: ['La masa molar: dice cuántas unidades tiene la molécula', 'El porcentaje de carbono', 'Nada: son la misma sustancia'], ok: 0,
      si: 'Glucosa C₆H₁₂O₆ son 6 unidades; ácido acético C₂H₄O₂ son 2.', no: 'Los porcentajes son iguales en los dos: mire la masa molar.' },
  ], { unaVez: true });

  let caso = CASOS[0], res = resolverCaso(caso), mult = null, unidades = 1, pasoVisto = -1, finVisto = false;

  /* ---------- el bloque de la muestra ---------- */
  const plato = tl.mat({ color: '#5B667A', metalness: 0.4, roughness: 0.35 });
  tl.caja(1.7, 0.16, 1.2, plato, X_BLOQUE, PISO - 0.1, 0);
  const macizas = []; app.letreros.solidos = macizas; // desde atrás, el bloque tapa las cifras
  const franjas = [0, 1, 2].map(() => { const m = tl.mat({ color: '#888888', roughness: 0.5 }); const o = tl.caja(1.1, 1, 0.85, m, X_BLOQUE, PISO, 0); macizas.push(o); return { o, m }; });
  const lFranja = [0, 1, 2].map(() => rotulo(tl, ' ', X_BLOQUE + 0.8, 0, { z: 0.6, lado: 'izq', prio: 2 }));
  const lBloque = rotulo(tl, ' ', X_BLOQUE, PISO - 0.65, { prio: 2 });
  // combustión: muestra que arde y los dos productos que se pesan
  const muestra = tl.cil(0.45, 0.5, tl.mat({ color: '#B9A27A', roughness: 0.9 }), X_BLOQUE, PISO + 0.25, 0);
  const llama = fuego(tl, ['#FF7A1A', '#FFB020', '#FF5320'], X_BLOQUE, PISO + 0.6, 0.2, 0.9);
  const humo = new THREE.Group(); tl.raiz.add(humo);
  const gases = ['co2', 'h2o', 'co2', 'h2o'].map((k) => { const m = molecula(k, 0.68); humo.add(m); return m; });
  const lCO2 = rotulo(tl, ' ', -6.0, 2.75, { prio: 2 });
  const lH2O = rotulo(tl, ' ', -3.7, 2.75, { prio: 2 });

  /* ---------- las pilas: una esfera por cada “parte” ---------- */
  const fantasmaMat = () => tl.mat({ color: '#888888', transparent: true, opacity: 0.3, depthWrite: false });
  const pilas = [0, 1, 2].map(() => {
    const m = tl.mat({ color: '#888888', roughness: 0.4 });
    const bolas = Array.from({ length: TOPE }, () => tl.bola(0.2, m, 0, 0, 0));
    const fm = fantasmaMat();
    return { m, bolas, fm, fantasma: tl.bola(0.2, fm, 0, 0, 0), rot: rotulo(tl, ' ', 0, PISO - 0.75, { prio: 3, alto: 0.96 }) };
  });
  const lTitulo = rotulo(tl, ' ', -0.2, 3.2, { prio: 3, extra: COLOR_FUERTE });
  const lPilas = rotulo(tl, ' ', -0.3, PISO + 1.6, { prio: 2 });

  /* ---------- la unidad empírica y la balanza de la masa molar ---------- */
  const lUnidad = rotulo(tl, ' ', X_DER, 2.75, { prio: 2 });
  let racimos = null; // se vuelve a armar con cada caso
  const balanza = new THREE.Group(); tl.raiz.add(balanza);
  const metal = tl.mat({ color: '#8A93A3', metalness: 0.5, roughness: 0.4 });
  tl.cil(0.1, 1.2, metal, X_DER, PISO + 0.35, 0, balanza);
  tl.caja(1.2, 0.16, 0.8, metal, X_DER, PISO - 0.2, 0, balanza);
  const EJE = PISO + 0.95, BRAZO = 1.45;
  const barra = tl.caja(BRAZO * 2, 0.1, 0.25, metal, X_DER, EJE, 0, balanza);
  const platoIzq = new THREE.Group(), platoDer = new THREE.Group(); balanza.add(platoIzq, platoDer);
  for (const g of [platoIzq, platoDer]) tl.caja(2.1, 0.08, 0.9, plato, 0, 0, 0, g);
  tl.caja(0.8, 0.8, 0.6, tl.mat({ color: '#C8953C', metalness: 0.5, roughness: 0.4 }), 0, 0.45, 0, platoDer);
  const lMedida = rotulo(tl, ' ', 0, 1.3, { padre: platoDer, prio: 2 });
  const lSuma = rotulo(tl, ' ', X_DER, PISO - 0.75, { prio: 2 });

  function liberarRacimos() {
    if (!racimos) return;
    racimos.g.traverse((o) => { if (o.isSprite) o.material.dispose(); });
    racimos.copias.forEach((c) => c.removeFromParent());
    racimos.g.removeFromParent();
    racimos = null;
  }
  // los átomos de una unidad en filas de a tres
  function racimo(r, sep, conSimbolo) {
    const g = new THREE.Group();
    const atomos = Object.entries(res.conteo).flatMap(([s, n]) => Array(n).fill(s));
    const filas = Math.ceil(atomos.length / 3);
    atomos.forEach((s, i) => {
      const a = atomo(s, r, conSimbolo);
      const enFila = Math.min(3, atomos.length - Math.floor(i / 3) * 3);
      a.position.set((i % 3 - (enFila - 1) / 2) * sep, ((filas - 1) / 2 - Math.floor(i / 3)) * sep, 0);
      g.add(a);
    });
    return g;
  }
  function armarRacimos() {
    liberarRacimos();
    const g = racimo(0.27, 0.57, true); g.position.set(X_DER, 1.75, 0); tl.raiz.add(g);
    const total = Object.values(res.conteo).reduce((a, n) => a + n, 0);
    const altoCopia = Math.ceil(total / 3) * 0.31 + 0.12;
    const copias = Array.from({ length: 7 }, (_, i) => {
      const c = racimo(0.165, 0.31, false);
      c.position.set(i % 2 ? 0.52 : -0.52, altoCopia / 2 + 0.05 + Math.floor(i / 2) * altoCopia, 0);
      platoIzq.add(c);
      return c;
    });
    lUnidad.position.y = 1.75 + ((Math.ceil(total / 3) - 1) / 2) * 0.57 + 0.68;
    racimos = { g, copias };
  }

  /* ---------- controles ---------- */
  const rep = reproductor({ pasos: [], accion: { texto: 'Calcular', icono: IC.play } });
  const car = carrusel(app, {
    etiqueta: 'Sustancia', valor: caso.id, unidad: 'casos', alCambiar: (id) => poner(id),
    items: CASOS.map((c) => ({
      id: c.id, t: c.t, sub: c.comb ? 'Por combustión' : c.pct.map(([s, v]) => `${s} ${cifra(v)} %`).join(' · '),
      mini: miniAtomos((c.comb ? ['C', 'H', 'O'] : c.pct.map(([s]) => s))),
    })),
  });
  const segModo = segmentado([['pct', 'Porcentajes'], ['comb', 'Combustión']], 'pct', (v) => poner(CASOS.find((c) => (v === 'comb') === !!c.comb).id));
  const segMult = segmentado([1, 2, 3, 4, 5, 6].map((k) => [String(k), `×${k}`]), null, (v) => { mult = +v; alElegir(); });
  const dockMult = h('div', { 'data-dock': '' }, h('span', { class: 'dk-t' }, 'Multiplicar por'), segMult);
  const desl = deslizador({ etiqueta: 'Unidades', min: 1, max: 7, paso: 1, valor: 1, texto: (v) => `${v}`, alCambiar: (v) => { unidades = v; alContar(); } });
  const estado = h('p', { class: 'nota-estado', role: 'status' });
  const cabeza = h('tr');
  const cuerpo = h('tbody');
  const ejemplos = h('div', {});
  let claveEjemplos = '';
  const enunciado = h('p', { class: 'ptxt' });
  const entrada = h('input', { type: 'text', class: 'buscar', autocomplete: 'off', autocapitalize: 'off', spellcheck: 'false', placeholder: 'por ejemplo, C2H6O', 'aria-label': 'Fórmula empírica' });
  const respuesta = h('p', { class: 'nota-estado', role: 'status', hidden: true });
  entrada.addEventListener('keydown', (e) => { if (e.key === 'Enter') { e.preventDefault(); revisar(); } e.stopPropagation(); });
  function revisar() {
    const dada = entrada.value.trim();
    const que = dada ? diagnosticoEmpirica(dada, res) : 'ilegible';
    respuesta.hidden = false;
    respuesta.dataset.tipo = que === 'bien' ? 'ok' : 'alerta';
    sonido.tocar(que === 'bien' ? 'acierto' : 'aviso');
    respuesta.dataset.diag = que;
    respuesta.innerHTML = `<span class="ne-ico" aria-hidden="true"></span><span class="ne-txt">${que === 'bien' ? `✓ Correcto: ${txFormula(res.formula)}.` : MENSAJE[que]}</span>`;
  }

  app.panel.append(
    texto('La <b>fórmula empírica</b> da la proporción más simple entre los átomos. La <b>molecular</b> dice cuántos hay de verdad en la molécula.'),
    h('div', { 'data-dock': '' }, segModo), h('div', { 'data-dock': '' }, car), h('div', { 'data-dock': '' }, rep), dockMult, desl,
    enunciado, estado,
    seccion('Las cuentas', h('div', { 'data-quedar': '' }, h('table', { class: 'tablita compacta' }, h('thead', {}, cabeza), cuerpo)), ejemplos),
    h('div', { 'data-quedar': '', class: 'psec est-resp' }, h('h3', { class: 'ptit' }, 'Calcule usted'),
      texto('Escriba la fórmula empírica de la muestra:'), entrada, boton('Comprobar', revisar, 'primario'), respuesta),
    h('details', { class: 'fe-mas', 'data-quedar': '' }, h('summary', {}, 'Ver más'),
      texto('La <b>composición porcentual</b> dice cuántos gramos de cada elemento hay en 100 g del compuesto. En la <b>combustión</b>, todo el C de la muestra sale como CO₂ y todo el H como H₂O; el O se obtiene restando.', 'suave'),
      texto('Datos inventados. Las masas atómicas son las de la Tabla periódica de la app.', 'suave')));

  const correcto = () => mult === res.k;
  const hayMolecular = () => correcto() && !!caso.M;
  const molecularLista = () => { if (!hayMolecular()) return null; const m = formulaMolecular(res.formula, caso.M); return m.ni === unidades ? m : null; };

  // gramos ÷ masa molar de cada elemento, con la notación elegida en Ajustes (solo se rehace si cambian los datos)
  function pintarEjemplos(conMol) {
    const clave = conMol ? res.pasos.map((p) => `${p.s}|${p.v}`).join(',') : '';
    if (clave === claveEjemplos) return;
    claveEjemplos = clave;
    ejemplos.replaceChildren(...(conMol ? res.pasos.map((p) => bloqueCalculo(cociente(D(p.v, 'g'), D(p.M, 'g/mol')), { d: 3, titulo: p.s })) : []));
  }

  function pintarTabla(e) {
    const conMol = !e.nuevo && (e.paso >= 1 || e.fin), conRazon = !e.nuevo && (e.paso >= 2 || e.fin);
    pintarEjemplos(conMol);
    cabeza.innerHTML = '';
    for (const t of ['', 'gramos', 'mol', '÷ menor', mult ? `× ${mult}` : '× ?']) cabeza.append(h('th', {}, t));
    cuerpo.innerHTML = '';
    res.pasos.forEach((p) => cuerpo.append(h('tr', {}, h('td', {}, h('b', {}, p.s)), h('td', {}, cifra(p.v, 2)), h('td', {}, conMol ? cifra(p.mol, 3) : '—'),
      h('td', {}, conRazon ? cifra(p.razon, 2) : '—'), h('td', {}, e.fin && mult ? cifra(p.razon * mult, 2) : '—'))));
  }

  function mensaje(e) {
    if (e.nuevo) return 'Apriete Calcular: las cuentas aparecen paso a paso.';
    if (!e.fin) {
      if (e.paso === 0) return caso.comb ? 'Al arder, todo el C sale como CO₂ y todo el H como H₂O. El O sale por diferencia.' : 'Se toman 100 g: cada % pasa a ser gramos.';
      return e.paso === 1 ? 'Gramos ÷ masa molar de cada elemento = mol.' : 'Se dividen todos los mol por el menor.';
    }
    if (!mult) return '¿Por cuánto hay que multiplicar para que todos queden enteros? Elija en la barra.';
    if (!correcto()) {
      const malo = res.pasos.find((p) => Math.abs(p.razon * mult - Math.round(p.razon * mult)) > TOL_ENTERO);
      return malo ? `×${mult} no basta: ${malo.s} queda en ${cifra(malo.razon * mult, 2)}.` : `Con ×${mult} salen enteros, pero se puede simplificar. Busque el menor.`;
    }
    if (!caso.M) return `Fórmula empírica: ${txFormula(res.formula)}.`;
    const m = molecularLista();
    if (m) return `Empírica ${txFormula(res.formula)} · molecular ${txFormula(m.formula)} (${m.ni} ${m.ni === 1 ? 'unidad' : 'unidades'}).`;
    return `Empírica ${txFormula(res.formula)}. La masa molar medida es ${cifra(caso.M, 1)} g/mol: ponga unidades hasta equilibrar la balanza.`;
  }

  function alElegir() {
    unidades = 1; desl.poner(1);
    pintar();
    if (!correcto()) { fin.decir('Mire las pilas y elija otro número en la barra.'); return; }
    fin.decir(caso.M ? 'Ahora agregue <b>unidades</b> hasta equilibrar la balanza.' : 'Fórmula encontrada. Siga con otra sustancia en la barra.');
    if (res.k > 1) fin.preguntar('medio');
  }
  function alContar() {
    pintar();
    // la pregunta compara la uva con el vinagre: solo sale en esos dos casos
    if (molecularLista() && (caso.id === 'uva' || caso.id === 'vinagre')) fin.preguntar('molecular');
  }

  function poner(id) {
    caso = CASOS.find((c) => c.id === id);
    res = resolverCaso(caso);
    mult = null; unidades = 1; pasoVisto = -1; finVisto = false;
    segModo.poner(caso.comb ? 'comb' : 'pct');
    segMult.poner(null);
    desl.poner(1);
    car.poner(id);
    entrada.value = ''; respuesta.hidden = true; respuesta.dataset.diag = '';
    enunciado.innerHTML = caso.comb
      ? `<b>${caso.t}</b>: ${cifra(caso.comb.muestra)} g arden y dan ${cifra(caso.comb.co2)} g de CO₂ y ${cifra(caso.comb.h2o)} g de H₂O.${caso.M ? ` Masa molar medida: ${cifra(caso.M, 1)} g/mol.` : ''}`
      : `<b>${caso.t}</b>: ${caso.pct.map(([s, v]) => `${s} ${cifra(v)} %`).join(', ')}.${caso.M ? ` Masa molar medida: ${cifra(caso.M, 1)} g/mol.` : ''}`;
    rep.configurar([{ t: caso.comb ? 'Quemar la muestra' : '100 g de muestra', dur: caso.comb ? 4 : 2 }, { t: 'Pasar a mol', dur: 2.5 }, { t: 'Dividir por el menor', dur: 2.5 }], { texto: 'Calcular', icono: IC.play });
    armarRacimos();
    // colores del bloque y de las pilas
    const n = res.pasos.length, xs = n === 3 ? [-2.6, -0.35, 1.9] : [-1.9, 0.9];
    pilas.forEach((p, i) => {
      const s = res.pasos[i]?.s;
      if (!s) return;
      const color = colorDe(s);
      p.m.color.set(color); p.fm.color.set(color); franjas[i].m.color.set(color);
      p.x = xs[i]; p.rot.position.x = xs[i];
    });
    fin.decir(`Averigüe la fórmula de: <b>${caso.t}</b>. Apriete <b>Calcular</b>.`);
    pintar();
  }

  function pintar() {
    const e = rep.estado();
    ponerTexto(estado, mensaje(e));
    estado.hidden = false;
    pintarTabla(e);
    // el control que toca usar ahora (primero el multiplicador, después las unidades) no se va a «Capas»
    dockMult.hidden = !e.fin; desl.hidden = !(e.fin && hayMolecular());
    dockMult.toggleAttribute('data-junto', desl.hidden);
    desl.toggleAttribute('data-junto', !desl.hidden);
  }

  // lugar de la esfera número i de una pila
  let lado = PASO_MAX; // las esferas se achican solo si la pila más alta no cabe
  const lugar = (p, i) => v3(p.x + ((i % POR_FILA) - 1) * lado, PISO + lado / 2 + Math.floor(i / POR_FILA) * lado, 0);

  poner(caso.id);
  app.extra.vida = {
    caso: () => caso.id, k: () => res.k, mult: () => mult, fin: () => rep.estado().fin, formula: () => res.formula,
    unidades: () => unidades, molecular: () => molecularLista()?.formula || '', diag: () => respuesta.dataset.diag || '',
    esferas: () => pilas.slice(0, res.pasos.length).map((p) => p.bolas.filter((b) => b.visible).length).join(' '),
  };

  return {
    caja: () => caja,
    actualizar(dt, t) {
      const e = rep.actualizar(Math.min(dt, 1 / 20));
      const clave = e.nuevo ? -1 : e.fin ? 3 : e.paso;
      if (clave !== pasoVisto) {
        pasoVisto = clave;
        pintar();
        if (e.fin && !finVisto) { finVisto = true; fin.decir('Elija en la barra por cuánto multiplicar.'); fin.preguntar('mol'); }
        if (!e.fin && finVisto) { finVisto = false; mult = null; segMult.poner(null); fin.ocultar(); pintar(); }
      }
      const paso = e.nuevo ? -1 : e.fin ? 3 : e.paso, k = e.fin ? 1 : e.k;
      const comb = !!caso.comb, nEl = res.pasos.length;

      // muestra que arde
      const quemando = comb && paso === 0;
      muestra.visible = comb && (paso === -1 || (paso === 0 && k < 0.6));
      if (muestra.visible) muestra.scale.setScalar(paso === 0 ? Math.max(0.15, 1 - k / 0.6) : 1);
      llama.vivir(t, quemando && k < 0.6 ? 1 : 0);
      humo.visible = quemando;
      gases.forEach((m, i) => {
        const s = Math.min(1, Math.max(0, (k - i * 0.1) / 0.45));
        m.visible = quemando && s > 0.01 && k < 0.85;
        const meta = v3(i % 2 ? -3.8 : -5.9, 1.0 + Math.floor(i / 2) * 0.75, 0.4);
        m.position.set(X_BLOQUE, PISO + 0.8, 0.4).lerp(meta, s);
        m.rotation.z = i + t * 0.5;
      });
      lCO2.visible = comb && (paso > 0 || (paso === 0 && k > 0.45));
      lH2O.visible = lCO2.visible;
      if (comb) { escribir(tl, lCO2, `CO₂ ${cifra(caso.comb.co2)} g`); escribir(tl, lH2O, `H₂O ${cifra(caso.comb.h2o)} g`); }

      // bloque: alto proporcional a la parte de cada elemento
      const total = res.pasos.reduce((a, p) => a + p.v, 0);
      const crece = !comb ? 1 : paso < 0 ? 0 : paso === 0 ? enTramo(k, 0.55, 1) : 1;
      let y = PISO, yRot = -9;
      franjas.forEach((f, i) => {
        const p = res.pasos[i];
        f.o.visible = i < nEl && crece > 0.01;
        lFranja[i].visible = f.o.visible && crece > 0.9;
        if (!p || !f.o.visible) return;
        const alto = (ALTO_BLOQUE * p.v / total) * crece;
        f.o.scale.y = alto; f.o.position.y = y + alto / 2;
        yRot = Math.max(y + alto / 2, yRot + 0.62);
        lFranja[i].position.y = yRot;
        y += alto;
        const enGramos = comb || paso >= 0;
        escribir(tl, lFranja[i], `${p.s} ${cifra(p.v, 2)} ${enGramos ? 'g' : '%'}${comb && p.s === 'O' ? ' (resto)' : ''}`);
      });
      escribir(tl, lBloque, comb ? `Muestra ${cifra(caso.comb.muestra)} g` : paso < 0 ? 'La muestra' : '100 g');

      // pilas de esferas
      const porK = e.fin && mult ? mult : 1;
      const brilla = e.fin && correcto();
      const masAlta = Math.ceil(Math.max(...res.pasos.map((p) => p.razon * porK)) / POR_FILA);
      lado = Math.min(PASO_MAX, ALTO_PILA / Math.max(1, masAlta));
      lPilas.visible = paso >= 1;
      lPilas.position.y = Math.min(2.5, PISO + Math.max(1, masAlta) * lado + 0.75); // justo sobre la pila más alta
      if (lPilas.visible) escribir(tl, lPilas, paso === 1 ? 'mol' : porK > 1 ? `(mol ÷ menor) × ${porK}` : 'mol ÷ menor');
      pilas.forEach((pl, i) => {
        const p = res.pasos[i];
        const ver = !!p && paso >= 1;
        pl.rot.visible = ver;
        const v = p ? p.razon * porK : 0;
        const casi = Math.abs(v - Math.round(v)) <= TOL_ENTERO;
        const enteras = casi ? Math.round(v) : Math.floor(v);
        const aparecen = !ver ? 0 : paso === 1 ? Math.ceil(enteras * enTramo(k, 0, 0.85)) : enteras;
        pl.bolas.forEach((b, j) => {
          b.visible = j < Math.min(TOPE, aparecen);
          if (b.visible) { b.position.copy(lugar(pl, j)); b.scale.setScalar(lado * 0.47); }
        });
        pl.fantasma.visible = ver && !casi && (paso >= 2);
        if (pl.fantasma.visible) { pl.fantasma.position.copy(lugar(pl, enteras)); pl.fantasma.scale.setScalar(lado * 0.47); }
        pl.m.emissive.set(brilla ? colorDe(p?.s || 'C') : '#000000');
        pl.m.emissiveIntensity = brilla ? 0.28 : 0;
        if (!ver) return;
        escribir(tl, pl.rot, `${p.s}\n${paso === 1 ? cifra(p.mol, 3) : porK > 1 ? corto(v, 2) : cifra(p.razon, 2)}`);
      });

      escribir(tl, lTitulo, brilla ? `Fórmula empírica: ${txFormula(res.formula)}` : caso.t);

      // unidad empírica y balanza
      racimos.g.visible = brilla;
      lUnidad.visible = brilla;
      const m = molecularLista();
      if (brilla) escribir(tl, lUnidad, m ? `Molecular: ${txFormula(m.formula)}` : `Unidad ${txFormula(res.formula)}`);
      balanza.visible = e.fin && hayMolecular();
      lMedida.visible = lSuma.visible = balanza.visible;
      if (balanza.visible) {
        const una = masaMolar(res.formula), suma = una * unidades, igual = !!m;
        const incl = igual ? 0 : suma < caso.M ? -0.13 : 0.13; // ángulo: baja el plato más pesado
        barra.rotation.z += (incl - barra.rotation.z) * Math.min(1, dt * 6);
        const a = barra.rotation.z;
        platoIzq.position.set(X_DER - Math.cos(a) * BRAZO, EJE - Math.sin(a) * BRAZO + 0.09, 0);
        platoDer.position.set(X_DER + Math.cos(a) * BRAZO, EJE + Math.sin(a) * BRAZO + 0.09, 0);
        racimos.copias.forEach((c, i) => { c.visible = i < unidades; });
        escribir(tl, lMedida, `${cifra(caso.M, 1)}`);
        escribir(tl, lSuma, `${unidades} × ${cifra(una, 2)} = ${cifra(suma, 1)} g/mol`);
      }
    },
    salir() { fin.quitar(); liberarRacimos(); gases.forEach((m) => m.traverse((o) => { if (o.isSprite) o.material.dispose(); })); tl.salir(); },
  };
}
