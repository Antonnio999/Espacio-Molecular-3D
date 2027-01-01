// OA 19 · Fábrica: se juntan cationes y aniones hasta que la carga neta es 0. Los compuestos de iones se arman en la mesa de equilibrio de cargas
// (mesa_cargas.js, 1.7.0); los que comparten electrones no van a la mesa y se ven aquí, ya armados. Las reglas están en nomenclatura_calc.js.
import * as THREE from 'three';
import { h, seccion, boton, segmentado, interruptor, ponerTexto } from '../../ui.js';
import { EL } from '../../quimica.js';
import { crearLotes } from '../../lotes.js';
import { texto, liberarGrupo } from '../comun.js';
import { cierre, taller, cajaDe, esAlta, v3 } from './taller.js';
import { montar, molecula } from './reac_comun.js';
import { rotulo, COLOR_FUERTE, COLOR_ROJO } from './estequio_comun.js';
import { txFormula } from './estequio_calc.js';
import { combinarIones, ionCation, ionAnion, NO_METALES_POSITIVOS, ErrorNomenclatura } from './nomenclatura_calc.js';
import { modelo, geoIon, esIonico } from './nom_geometria.js';
import { sonido } from '../../sonido.js';
import { dibujarIon, dibujarModelo, dibujarMolecula, rotuloCarga, tablonNombres, lineaMeta, tarjetaIon, leyendaCPK, textoCarga } from './nom_comun.js';
import { mesa, leerEscrita, leido, familiaEnPantalla, TOPE, CATIONES, CAT_VARIABLES, CAT_AVANZADOS, SIMPLES, VARIOS, MAS_ANIONES } from './mesa_calc.js';
import { mesaDeCargas, ERRORES } from './mesa_cargas.js';
import { crearCapas, botonCapas } from './kit_diorama.js';
import { perilla, cantidades } from './kit_medidor.js';

const Y_MODELO = -0.2;
const HALOGENOS = ['F', 'Cl', 'Br', 'I'];
const EXCEPCIONES = [
  ['H₂O', 'agua; IUPAC: oxidano'], ['NH₃', 'amoníaco; IUPAC: azano'], ['CH₄', 'metano'], ['PH₃', 'fosfina; IUPAC: fosfano'],
  ['SiH₄', 'silano (aquí el H queda con −1)'], ['H₂O₂', 'peróxido de hidrógeno: el O queda con −1 y no se simplifica'],
  ['OF₂', 'difluoruro de oxígeno: el O queda con +2, no es un óxido'], ['Hg₂Cl₂', 'el mercurio(I) va de a dos: Hg₂²⁺'],
];
const IONES = '<svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="7.5" cy="12" r="5"/><circle cx="17.5" cy="12" r="4"/><path d="M7.5 9.8v4.4M5.3 12h4.4M15.8 12h3.4"/></svg>';
// la mesa muestra a los dos en la misma carga: los que no son iones van aparte
const esMolecula = (id) => { const c = ionCation(id); return !c.metal && c.s !== 'NH4'; };
const MALES = { bien: '', 'sin-parentesis': 'Sin paréntesis, el número de abajo multiplica solo al átomo de al lado.', 'parentesis-de-mas': 'El paréntesis solo se usa cuando un ion de varios átomos se repite.', 'carga-sin-sumar': 'Con esa fórmula la carga no suma 0: mire hacia dónde se inclina la mesa.', 'sin-simplificar': 'La carga suma 0, pero se puede escribir con números más chicos.', 'otros-iones': 'Esa fórmula no es de estos dos iones.', ilegible: 'No se entiende la fórmula. Escríbala así: Ca(OH)2.', otro: 'Estos dos iones no forman un compuesto.' };

export function escenaFabrica(app, grupo) {
  const tl = montar(app, grupo, esAlta(app) ? cajaDe(-3.5, 0.4, 3.5, 8.6, 1) : cajaDe(1.5, -3.35, 7.5, 4, 1), [0, 0.12, 1], 40);
  const fin = cierre(app, 'nomenclatura/fabrica', [
    { id: 'alumina', q: '¿Por qué el óxido de aluminio es Al₂O₃ y no AlO?', op: ['Para que la carga neta sea 0: 2 × (+3) + 3 × (−2)', 'Porque el aluminio pesa más que el oxígeno', 'Porque el oxígeno siempre va de a tres'], ok: 0,
      si: 'Se necesitan 2 Al³⁺ (+6) por cada 3 O²⁻ (−6).', no: 'Mire la mesa: ¿cuánto suma un Al³⁺ con un O²⁻?' },
    { id: 'ternario', q: 'Este compuesto tiene un ion de varios átomos. ¿Qué enlaces hay?', op: ['Iónico entre los iones y covalente dentro del ion', 'Solo enlaces iónicos', 'Solo enlaces covalentes'], ok: 0,
      si: 'Los átomos del ion comparten electrones y el ion completo se atrae con el de carga opuesta.', no: 'Mire las varillas, que son los enlaces covalentes: ¿dónde hay y dónde no?' },
  ], { unaVez: true });

  let idCat = 'Al3', idAn = 'O', nC = 1, nA = 1, estado = 'g', verFuerzas = false, vista = 'sal', escrita = '';
  let res = null, porque = '', E = null, sub = null, tls = null, reloj = 9, crece = null, sono = '';
  const lotes = crearLotes(app, tl.raiz);
  const tablon = tablonNombres(app);
  const capas = crearCapas({ alCambiar() { M.ver(); M.encuadrar(); pintarTablon(); } });
  const M = mesaDeCargas(app, tl, { capas, estado: () => ({ cat: idCat, an: idAn, nC, nA }), alPedir(r) { idCat = r.cat; idAn = r.an; nC = r.nC; nA = r.nA; escrita = r.escrita || ''; irAMesa(); armar(); } });

  /* ---------- las dos bandejas de tarjetas ---------- */
  const tarjetas = [];
  const tarjeta = (lado, id) => { const b = tarjetaIon(lado === 'cat' ? ionCation(id) : ionAnion(id), () => elegir(lado, id)); tarjetas.push({ lado, id, b }); return b; };
  const rejilla = (lado, ids) => h('div', { class: 'nom-rejilla' }, ...ids.map((id) => tarjeta(lado, id)));
  const mas = (t, ...x) => h('details', { class: 'fe-mas' }, h('summary', {}, t), ...x), rot = (t) => h('p', { class: 'nom-rot' }, t);
  const aLaVista = ['Fe2', 'Fe3', 'Cu1', 'Cu2'];
  const bandejas = h('div', { class: 'nom-bandejas' },
    h('h3', { class: 'nom-rot' }, 'Iones simples'), rejilla('cat', [...CATIONES, ...aLaVista]), rejilla('an', SIMPLES),
    h('h3', { class: 'nom-rot' }, 'Iones de varios átomos'), h('div', { class: 'nom-rejilla' }, ...VARIOS.map((id) => tarjeta('an', id)), tarjeta('cat', 'NH4')),
    mas('Más aniones', rejilla('an', [...MAS_ANIONES, 'O2'])), mas('Más metales', rejilla('cat', [...CAT_VARIABLES.filter((c) => !aLaVista.includes(c)), ...CAT_AVANZADOS])));
  const casaB = h('div', { 'data-quedar': '' }, bandejas);

  /* ---------- cuántos de cada uno ---------- */
  const contador = (lado, que) => perilla({ etiqueta: que, nombre: `Cuántos ${que.toLowerCase()}`, min: 0, max: TOPE, paso: 1, valor: 1, texto: (v) => `${v} ${(lado === 'cat' ? ionCation(idCat) : ionAnion(idAn)).tx}`, menos: `Quitar un ${que.slice(0, -2).toLowerCase().replace('cation', 'catión').replace('anion', 'anión')}`, mas: `Agregar un ${que.slice(0, -2).toLowerCase().replace('cation', 'catión').replace('anion', 'anión')}`,
    alCambiar(v) { if (lado === 'cat') nC = v; else nA = v; escrita = ''; irAMesa(); sonido.tocar('agarrar:soltar'); armar(); } });
  const kC = contador('cat', 'Cationes'), kA = contador('an', 'Aniones'), C = cantidades([kC, kA], 'Cuántos iones');
  // en el celular no esperan en una hoja: de pie van sobre la barra y, acostado, al costado derecho
  const alojar = () => { const lado = app.compacto() && app.raiz.clientWidth > app.raiz.clientHeight; C.casa.className = `kp-casa kp-fija${lado ? ' kp-costado' : ''}`; if (lado) { if (C.casa.parentElement !== app.centro) app.centro.append(C.casa); } else if (C.casa.parentElement === app.centro) document.getElementById('barra').before(C.casa); };
  const bCompletar = boton('Completar solo', () => { const r = E.r || res; if (r) { nC = r.nC; nA = r.nA; escrita = ''; irAMesa(); armar('todo'); } }, 'primario');
  const bVaciar = boton('Vaciar', () => { nC = 0; nA = 0; escrita = ''; irAMesa(); armar(); });
  const iFuerzas = interruptor('Fuerzas eléctricas', false, (v) => { verFuerzas = v; if (esMolecula(idCat)) armar(); M.fuerzas(v); });
  const iOcultar = interruptor('Ocultar nombres', false, (v) => tablon.ocultar(v));
  const segVista = segmentado([['sal', 'La sal'], ['mesa', 'La mesa']], 'sal', (v) => { vista = v; if (v === 'mesa') capas.avanzar(1); else { if (esMolecula(idCat)) { idCat = 'Na1'; idAn = 'Cl'; nC = nA = 1; } capas.volver(); } armar(); M.encuadrar(); }); segVista.dataset.vistas = '';
  const segEstado = segmentado([['g', 'Gas puro'], ['ac', 'Disuelto en agua']], 'g', (v) => { estado = v; armar('todo'); });
  const dockEstado = h('div', { 'data-dock': '' }, segEstado);
  const aviso = h('p', { class: 'nota-estado', role: 'status' });
  const casilla = h('input', { type: 'text', class: 'nom-resp', maxlength: '14', autocomplete: 'off', 'aria-label': 'Fórmula para probar', placeholder: 'Ca(OH)2' }), dice = h('p', { class: 'ptxt', role: 'status' });
  const probar = () => {
    const t = casilla.value.trim(); if (!t) { casilla.focus(); return; }
    const { id, n } = leerEscrita(t, idCat, idAn); if (n) { [nC, nA] = n; escrita = id === 'sin-parentesis' ? t.replace(/\d/g, (d) => '₀₁₂₃₄₅₆₇₈₉'[+d]) : ''; if (escrita) { if (ionAnion(idAn).poli && nA > 1) nA = 1; else nC = 1; } irAMesa(); armar(); }
    ponerTexto(dice, id === 'bien' ? '✓ Está bien escrita.' : `▲ ${n && id === 'sin-parentesis' ? `Así escrito hay ${leido(t)}. ` : ''}${MALES[id]}`);
  };
  casilla.addEventListener('keydown', (e) => { if (e.key === 'Enter') { e.preventDefault(); probar(); } });
  const escribe = h('div', { class: 'nom-prueba' }, h('p', { class: 'nom-rot' }, 'Pruebe a escribir la fórmula de estos dos iones'), h('div', { class: 'kr-fila' }, casilla, boton('Probar', probar)), dice), casaE = h('div', {}, escribe);
  const masTexto = h('p', { class: 'ptxt suave' });
  const colores = h('div', { 'data-quedar': '' }), casaN = h('div', {}, M.nota);

  app.panel.append(
    texto('Elija un <b>catión</b> y un <b>anión</b> y sume hasta que la <b>mesa quede nivelada</b>: carga total 0.'),
    casaB,
    h('div', { 'data-dock': '' }, segVista, bCompletar, bVaciar),
    h('div', { 'data-dock': '' }, iFuerzas, iOcultar), dockEstado, h('div', { 'data-dock': '', 'data-guarda': '' }, botonCapas(capas, 'la sal')),
    aviso, casaN, casaE,
    seccion('¿Y el H₂O, el CO₂ y el HCl?', texto('Son <b>moléculas</b>: sus átomos comparten electrones, no hay iones que juntar. Por eso no van a la mesa.'),
      h('div', { 'data-quedar': '' }, boton('Verlos en el visor ›', () => app.irModo('nomenclatura', 'nombres')), mas('Moléculas: no van a la mesa', rot('Hidrógeno'), rejilla('cat', ['H1']), rot('No metales (estado positivo)'), rejilla('cat', Object.entries(NO_METALES_POSITIVOS).flatMap(([s, l]) => l.map((e) => `${s}${e}`)))))),
    seccion('Colores (CPK)', colores),
    h('details', { class: 'fe-mas', 'data-quedar': '' }, h('summary', {}, 'Excepciones'),
      h('ul', { class: 'plista' }, ...EXCEPCIONES.map(([f, t]) => h('li', {}, h('b', {}, f), `: ${t}`)))),
    h('details', { class: 'fe-mas', 'data-quedar': '' }, h('summary', {}, 'Ver más: IUPAC 2005'), masTexto),
    h('div', { 'data-quedar': '', style: { display: 'flex', gap: '8px', flexWrap: 'wrap' } },
      boton('Fuerzas eléctricas (8.°) ›', () => app.irModo('experimentos', 'electrica')), boton('Disolver y conducir ›', () => app.irModo('enlace', 'propiedades'))),
    texto('La mesa es una comparación. En un cristal de verdad no hay parejas sueltas: cada ion está rodeado de muchos del signo contrario, como se ve en «La sal». Los tamaños son aproximados.', 'suave'));

  /* ---------- acciones ---------- */
  function irAMesa() { if (vista !== 'mesa') { vista = 'mesa'; segVista.poner('mesa'); } capas.avanzar(1); }
  function elegir(lado, id) {
    const fue = esMolecula(idCat); escrita = '';
    if (vista === 'sal') { if (lado === 'cat') idCat = id; else idAn = id; nC = nA = 1; } else if (lado === 'cat') { if (idCat !== id) { idCat = id; nC = 1; if (!nA) nA = 1; } else if (nC < TOPE) nC++; } else if (idAn !== id) { idAn = id; nA = 1; if (!nC) nC = 1; } else if (nA < TOPE) nA++;
    if (fue && !esMolecula(idCat)) nC = nA = 1;
    estado = 'g'; segEstado.poner('g'); irAMesa(); sonido.tocar('agarrar:soltar');
    armar('todo');
  }
  const neta = () => nC * ionCation(idCat).carga + nA * ionAnion(idAn).carga;
  const completo = () => (esMolecula(idCat) ? !!res : E.lista);

  /* ---------- dibujo ---------- */
  function atomosCargados(x) { // δ+ y δ− según la electronegatividad, sumando cada enlace
    const q = x.at.map(() => 0);
    for (const [i, j] of x.b) {
      const d = (EL[x.at[j][0]].en ?? 0) - (EL[x.at[i][0]].en ?? 0);
      if (Math.abs(d) < 0.4) continue;
      q[i] += d; q[j] -= d;
    }
    return q;
  }
  function deltas(mol, m, escala) {
    atomosCargados(m).forEach((q, i) => {
      if (Math.abs(q) < 0.39) return;
      const p = mol.userData.pos[i];
      const fuera = v3(p.x, p.y, 0); if (fuera.lengthSq() < 0.04) fuera.set(0, -1, 0); fuera.setLength(0.62 * escala);
      rotulo(tls, q > 0 ? 'δ+' : 'δ−', p.x + fuera.x, p.y + fuera.y, { z: p.z + 0.6 * escala, padre: mol, prio: 1, alto: 0.46, extra: q > 0 ? COLOR_ROJO : COLOR_FUERTE });
    });
  }
  // hidrácido en agua: HCl, HBr y HI se separan en H₃O⁺ y el anión; HF y H₂S quedan casi enteros
  function disuelto(an) {
    const g = new THREE.Group(); g.position.set(0, Y_MODELO, 0); tls.raiz.add(g);
    const aguas = [[-4.6, 1.2], [-4.2, -1.3], [4.6, 1.1], [4.3, -1.4], [0, 1.8], [0.2, -1.9]];
    aguas.forEach(([x, y], i) => { const w = molecula('h2o', 0.75, false); w.position.set(x, y, -0.4); w.rotation.z = i * 1.3; g.add(w); });
    if (['Cl', 'Br', 'I'].includes(an.s)) {
      const hidronio = dibujarMolecula({ at: [['O', 0, 0, 0], ['H', 0, 0.96, 0.2], ['H', -0.86, -0.45, 0.2], ['H', 0.86, -0.45, 0.2]], b: [[0, 1, 1], [0, 2, 1], [0, 3, 1]] }, { instanciar: true });
      hidronio.position.set(-1.7, 0, 0); g.add(hidronio);
      rotuloCarga(tls, 1, 0, -1.25, hidronio);
      const x = dibujarIon(geoIon(an), { instanciar: true }); x.position.set(1.7, 0, 0); g.add(x);
      rotuloCarga(tls, -1, 0, -(geoIon(an).R + 0.4), x);
      rotulo(tls, `H₃O⁺ y ${an.tx}: se separan en el agua`, 0, -2.3, { padre: g, prio: 2 });
    } else {
      const m = dibujarMolecula(modelo(res), { instanciar: true, escala: 1.15 }); g.add(m);
      rotulo(tls, `Casi todo el ${txFormula(res.c.formula)} queda entero en el agua`, 0, -2.3, { padre: g, prio: 2 });
    }
  }
  // solo moléculas: los compuestos de iones se arman en la mesa
  function compuesto() {
    const m = modelo(res), g = new THREE.Group(); g.position.set(0, Y_MODELO, 0); tls.raiz.add(g);
    const xs = m.at.map((a) => a[1]), ys = m.at.map((a) => a[2]), w = Math.max(...xs) - Math.min(...xs) + 1.2, alto = Math.max(...ys) - Math.min(...ys) + 1.2, escala = Math.min(1.25, 8 / w, 4 / alto);
    const d = dibujarModelo(tls, g, m, { escala, instanciar: true });
    if (verFuerzas) deltas(d.g.userData.mol, m, escala);
    rotulo(tls, m.red ? 'Trozo de una red: no son moléculas sueltas' : 'Comparten electrones: no hay iones', 0, -2.5, { padre: g, prio: 2 });
    return d.g;
  }

  const CAJA_MOL = cajaDe(-4.6, -3.2, 4.6, 2.6, 1);
  let eraMol = false;
  // cambio: 'todo' (aparece el compuesto) o nada
  function armar(cambio) {
    if (sub) { liberarGrupo(app, sub); tls.salir(); sub = null; }
    crece = null;
    const cat = ionCation(idCat), an = ionAnion(idAn), mol = esMolecula(idCat);
    res = null; porque = '';
    try { res = combinarIones(idCat, idAn, estado); } catch (e) { if (!(e instanceof ErrorNomenclatura)) throw e; porque = e.message; }
    if (mol && res) { nC = res.nC; nA = res.nA; } // el visor las muestra ya armadas: no hay cargas que equilibrar
    E = mesa(idCat, idAn, nC, nA);
    const listo = completo(), hidracido = cat.s === 'H' && an.tipo === 'simple' && an.s !== 'N';
    if (!hidracido) estado = 'g';
    dockEstado.style.display = hidracido && listo ? '' : 'none';
    M.mostrar(!mol); C.ver(!mol && vista === 'mesa');
    if (mol) {
      sub = new THREE.Group(); tl.raiz.add(sub); tls = taller(sub);
      if (!listo) rotulo(tls, 'Esta pareja no forma una molécula estable', 0, 0, { prio: 3 }); else if (hidracido && estado === 'ac') disuelto(an); else { const g = compuesto(); if (cambio) crece = g; }
    } else M.poner(E, { escrita, de: vista });
    if (mol !== eraMol) { eraMol = mol; if (mol) app.cambiarEncuadre(CAJA_MOL); else M.encuadrar(); }
    reloj = 0;
    pintarPanel(cat, an, E.medidas.neta, listo);
    if (vista === 'sal' && !mol) fin.decir('¿Por qué la sal es <b>NaCl</b>, pero el óxido de aluminio es <b>Al₂O₃</b>? <span class="cel-no">Elija dos iones y averígüelo en la mesa.</span>');
    else if (listo) { fin.decir(`Se formó <b>${txFormula(res.c.formula)}</b>. Pruebe otra pareja de iones.`); if (res.c.formula === 'Al2O3') fin.preguntar('alumina'); else if (esIonico(res) && (cat.poli || an.poli)) fin.preguntar('ternario'); }
    else if (escrita) fin.decir(`${escrita} no es lo mismo que ${txFormula(E.simbolos.formula || res.c.formula)}: ${ERRORES['sin-parentesis'].explica.toLowerCase().replace('sin paréntesis, ', '')}`);
    else if (E.error && E.error !== 'inclinada') fin.decir(`${ERRORES[E.error].seVe} ${E.porque || ERRORES[E.error].corrige}`);
    else if (porque) fin.decir('Esa pareja no forma un compuesto estable. Elija otra.');
    else fin.decir('Sume iones hasta que la <b>mesa quede nivelada</b>.');
    app.despertar(900);
  }

  function pintarPanel(cat, an, q, listo) {
    kC.poner(nC); kA.poner(nA);
    bCompletar.disabled = !res || listo; bVaciar.disabled = !nC && !nA; bCompletar.hidden = bVaciar.hidden = esMolecula(idCat) || vista === 'sal';
    for (const t of tarjetas) t.b.setAttribute('aria-pressed', String(vista === 'mesa' && t.id === (t.lado === 'cat' ? idCat : idAn)));
    colores.replaceChildren(leyendaCPK([...new Set([...Object.keys(cat.conteo), ...Object.keys(an.conteo)])]));

    let tipo = 'info', t;
    if (vista === 'sal' && !esMolecula(idCat)) t = 'Por cada Na⁺ hay un Cl⁻: la carga total es 0.';
    else if (porque) { tipo = 'alerta'; t = porque; }
    else if (!nC && !nA) t = 'La mesa está vacía: agregue iones.';
    else if (!listo) t = q === 0 && nC ? `Está nivelada, pero se puede con menos: ${res.nC} y ${res.nA}.` : q > 0 ? `Sobra carga positiva (${textoCarga(q)}): agregue ${an.tx}.` : `Sobra carga negativa (${textoCarga(q)}): agregue ${cat.tx}.`;
    else { tipo = 'ok'; t = `✓ Carga total 0: se forma ${txFormula(res.c.formula)}.`; if (sono !== res.c.formula) sonido.tocar('enlace:completa'); }
    sono = listo ? res.c.formula : '';
    aviso.dataset.tipo = tipo;
    aviso.innerHTML = `<span class="ne-ico" aria-hidden="true"></span><span class="ne-txt">${t}</span>`;
    pintarTablon();
    const c = listo ? res.c : null;
    masTexto.innerHTML = !c ? 'Forme primero un compuesto.' : c.nombres.iupac2005 ? `IUPAC 2005: <b>${c.nombres.iupac2005}</b>. Las columnas de arriba usan la forma escolar, que es la más común en los textos.`
      : c.nombres.iupac ? `Nombre IUPAC propio: <b>${c.nombres.iupac}</b>.`
        : c.familia.startsWith('oxosal') ? 'La IUPAC 2005 nombra el anión como <b>tetraoxidosulfato</b>, con “oxido” en vez de “oxo”.'
          : 'En este compuesto el nombre sistemático ya es el recomendado por la IUPAC. La IUPAC también acepta el de Stock.';
  }
  // la fórmula y sus nombres son la última capa: llegan cuando la mesa se nivela
  function pintarTablon() {
    const c = E && completo() && (vista === 'mesa' || esMolecula(idCat)) ? res.c : null; tablon.el.hidden = !c;
    if (c) tablon.poner({ titulo: `<b>${txFormula(c.formula)}</b>${estado === 'ac' ? ' (ac)' : ''}`, nombres: c.nombres, meta: lineaMeta({ ...c, familia: familiaEnPantalla(c.familia) }, res, c.nota || notaDe(ionCation(idCat), ionAnion(idAn))) });
  }
  const notaDe = (cat, an) => (an.tipo === 'oxido' && !cat.metal && HALOGENOS.includes(cat.s) ? 'Muchos óxidos de halógenos son inestables o no se han aislado: sirven para nombrar.'
    : res && res.c.formula === 'NO2' ? 'En la realidad también se une de a dos (N₂O₄).' : res && res.c.formula === 'P2O5' ? 'La molécula real es P₄O₁₀.'
      : res && res.c.formula === 'SiO2' ? 'Es la arena: una red, no moléculas.' : '');

  app.atomos.poner({ titulo: 'Iones', nombre: 'Iones', icono: IONES, sinBarra: true, piezas: [[bandejas, casaB], [M.piezas[0][0], M.piezas[0][1]], [M.nota, casaN], [escribe, casaE]], alAcomodar: alojar, info: { titulo: 'Ver el cristal de cerca', alTocar: () => { app.cerrarHojas(); M.cerca(); } } });
  alojar(); armar(); capas.avisar();
  // un ion de aluminio y uno de óxido, todavía sin completar el compuesto
  app.ganchos.sueltos = () => { idCat = 'Al3'; idAn = 'O'; nC = nA = 1; estado = 'g'; escrita = ''; segEstado.poner('g'); irAMesa(); armar(); };
  // desde el buscador: un compuesto ya completo
  app.ganchos.compuesto = (cat, an) => {
    idCat = cat; idAn = an; nC = nA = 1; estado = 'g'; escrita = ''; segEstado.poner('g'); irAMesa(); armar();
    if (res) { nC = res.nC; nA = res.nA; armar('todo'); }
  };
  Object.assign(app.ganchos, { corriendo: M.corre, asienta: M.corre, completar: M.terminar }); // lo que se echó a andar termina, también con la pizarra encendida
  app.extra.vida = {
    parte: 'mesa', cat: () => idCat, an: () => idAn, nC: () => nC, nA: () => nA, neta: () => neta(), listo: () => completo(),
    formula: () => (completo() ? res.c.formula : ''), porque: () => porque, estado: () => estado, fuerzas: () => verFuerzas,
    nombres: () => (completo() ? res.c.nombres : null), vista: () => vista, error: () => E.error, mesa: M, capas, foto: M.esc.foto, errar: M.errar, retos: M.retos, quieta: M.quieta,
  };

  return {
    caja: () => (eraMol ? CAJA_MOL : M.caja()),
    actualizar(dt) {
      M.actualizar(dt);
      if (reloj > 1) return;
      reloj += Math.min(dt, 1 / 20);
      const k = Math.min(1, reloj / 0.55);
      if (crece) crece.scale.setScalar(0.7 + 0.3 * k * k * (3 - 2 * k));
    },
    salir() { M.quitar(); C.quitar(); app.atomos.quitar(); fin.quitar(); tablon.quitar(); if (sub) { liberarGrupo(app, sub); tls.salir(); } lotes.quitar(); tl.salir(); },
  };
}
