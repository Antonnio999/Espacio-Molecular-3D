// OA 19 · ¿Binario o ternario?: 17 modelos CPK que se llevan a su canasto (arrastrando, o tocando el modelo y después
// el canasto). Primero por cuántos elementos distintos tienen; en la segunda ronda, por familia.
import * as THREE from 'three';
import { h, boton } from '../../ui.js';
import { MOLECULAS } from '../../data/moleculas.js';
import { texto } from '../comun.js';
import { cierre, cajaDe, v3 } from './taller.js';
import { montar } from './reac_comun.js';
import { rotulo, escribir } from './estequio_comun.js';
import { txFormula, leerFormula } from './estequio_calc.js';
import { combinarIones, ionCation } from './nomenclatura_calc.js';
import { modelo, molecula as geoDe, oxoacidoGeo, geoIon, zigzag } from './nom_geometria.js';
import { dibujarModelo, leyendaCPK, nombreElemento } from './nom_comun.js';

const ion = (c, a) => () => modelo(combinarIones(c, a));
const mol = (f, familia) => () => ({ tipo: 'molecula', ...geoDe(f, familia) });
const etanol = () => { const m = MOLECULAS.find((x) => x.k === 'etanol'); return { tipo: 'molecula', at: m.at, b: m.b }; };
// NaHSO₄: el ion sodio y el ion hidrogenosulfato
const bisulfato = () => {
  const gc = geoIon(ionCation('Na1')), g = oxoacidoGeo('S', 4, 1), ga = { at: g.at.map(([s, x, y, z]) => [s, -x, y, z]), b: g.b, R: 1.9, poli: true }; // el H, lejos del sodio
  const l = zigzag(gc, ga, 1, 1);
  return { tipo: 'iones', iones: l.map((p) => ({ ...p, q: p.esCat ? 1 : -1, ion: null, geo: p.esCat ? gc : ga })) };
};

export const MUESTRAS = [
  { id: 'Li2O', geo: ion('Li1', 'O'), fam: 'oxido' }, { id: 'BaCl2', geo: ion('Ba2', 'Cl'), fam: 'sal' }, { id: 'Cl2O7', geo: mol('Cl2O7'), fam: 'oxido' },
  { id: 'KH', geo: ion('K1', 'H'), fam: 'hidr' }, { id: 'HBr', geo: mol('HBr'), fam: 'hidr', tx: 'HBr(ac)' }, { id: 'CS2', geo: mol('CS2'), fam: 'otro' },
  { id: 'KOH', geo: ion('K1', 'OH'), fam: 'base' }, { id: 'Fe(OH)2', geo: ion('Fe2', 'OH'), fam: 'base' }, { id: 'HNO2', geo: mol('HNO2', 'oxoácido'), fam: 'acido' },
  { id: 'NaClO', geo: ion('Na1', 'ClO'), fam: 'sal' }, { id: 'CaSO4', geo: ion('Ca2', 'SO4'), fam: 'sal' }, { id: 'CuCl', geo: ion('Cu1', 'Cl'), fam: 'sal' },
  { id: 'NH4Cl', geo: ion('NH4', 'Cl'), fam: 'sal' }, { id: 'NaHSO4', geo: bisulfato, fam: null }, { id: 'C2H5OH', geo: etanol, fam: null, organico: true },
  { id: 'Na2O2', geo: ion('Na1', 'O2'), fam: 'oxido' }, { id: 'SnO2', geo: ion('Sn4', 'O'), fam: 'oxido' },
];
export function claseDe(m) {
  if (m.organico) return 'otro';
  const n = Object.keys(leerFormula(m.id)).length;
  return n === 2 ? 'bin' : n === 3 ? 'ter' : 'otro';
}
export const RONDAS = [
  { canastos: [['bin', 'Binario'], ['ter', 'Ternario'], ['otro', 'Ni binario ni\nternario u orgánico']], de: claseDe, cuales: () => MUESTRAS },
  { canastos: [['oxido', 'Óxido o\nperóxido'], ['hidr', 'Hidruro o\nhidrácido'], ['base', 'Hidróxido'], ['acido', 'Oxoácido'], ['sal', 'Sal'], ['otro', 'Otro\ncovalente']], de: (m) => m.fam, cuales: () => MUESTRAS.filter((m) => m.fam) },
];
const PISTA = {
  bin: 'tiene 2 elementos distintos', ter: 'tiene 3 elementos distintos',
  oxido: 'es un óxido o un peróxido: oxígeno con otro elemento', hidr: 'es hidrógeno con un solo elemento más', base: 'lleva el grupo OH⁻ junto a un metal',
  acido: 'es un ácido con hidrógeno, un no metal y oxígeno', sal: 'es una sal: un catión con el anión de un ácido', cov: 'no es de ninguna de las otras familias',
};

export function escenaClasificar(app, grupo) {
  const caja = cajaDe(-7.4, -3.95, 7.4, 3.8);
  const tl = montar(app, grupo, caja, [0, 0.06, 1], 25);
  const fin = cierre(app, 'nomenclatura/clasificar', [
    { id: 'clases', q: '¿Qué se cuenta para decir que un compuesto es binario o ternario?', op: ['Cuántos elementos distintos tiene', 'Cuántos átomos tiene', 'Cuántas moléculas hay'], ok: 0, si: 'Na₂O tiene 3 átomos, pero solo 2 elementos: es binario.', no: 'Piense en el Na₂O: tiene 3 átomos y es binario.' },
    { id: 'familias', q: '¿Qué tienen en común los hidróxidos?', op: ['Un metal unido al grupo OH⁻', 'Hidrógeno sin oxígeno', 'Un no metal con oxígeno'], ok: 0, si: 'KOH y Fe(OH)₂: el metal como catión y el OH⁻ como anión.', no: 'Mire los modelos de KOH y Fe(OH)₂.' },
  ], { unaVez: true });

  let ronda = 0, items = [], canastos = [], elegido = null, arrastre = null, buenos = 0, malos = 0;
  const colorCanasto = tl.mat({ color: '#D9E2EE', roughness: 0.85 }), colorVivo = tl.mat({ color: '#1E6BFF', roughness: 0.6 });
  const marco = tl.mat({ color: '#F59E0B', roughness: 0.5 });
  let capa = new THREE.Group(); tl.raiz.add(capa);
  const titulo = rotulo(tl, ' ', 0, 3.55, { prio: 3, alto: 0.55 });
  const aviso = h('p', { class: 'nota-estado', role: 'status' });
  const marcador = h('span', { class: 'dk-t' });
  const botones = h('div', { 'data-dock': '', 'data-junto': '', class: 'nom-canastos' });
  const bOtra = boton('Segunda ronda ›', () => poner(ronda === 0 ? 1 : 0), 'primario');
  const bReiniciar = boton('Empezar de nuevo', () => poner(ronda));
  app.panel.append(
    texto('Arrastre cada modelo a su canasto, o tóquelo y después toque el canasto.'),
    h('div', { 'data-dock': '' }, marcador, bReiniciar, bOtra),
    botones,
    aviso,
    h('div', { 'data-quedar': '' }, leyendaCPK(['H', 'O', 'C', 'N', 'S', 'Cl', 'Br', 'Li', 'Na', 'K', 'Ca', 'Ba', 'Fe', 'Cu', 'Sn'])),
    texto('Binario: 2 elementos distintos. Ternario: 3. El NH₄Cl tiene nitrógeno, hidrógeno y cloro: es ternario.', 'suave'),
    texto('En los compuestos iónicos se dibuja la proporción de iones; el sólido es una red.', 'suave'));

  const nota = (tipo, t) => { aviso.dataset.tipo = tipo; aviso.innerHTML = `<span class="ne-ico" aria-hidden="true"></span><span class="ne-txt">${t}</span>`; };

  function dibujarItem(m) {
    const g = new THREE.Group(); capa.add(g);
    const d = m.geo();
    const puntos = d.tipo === 'molecula' ? d.at.map((a) => [a[1], a[2], 0.45]) : d.iones.flatMap((i) => [[i.x, i.y, i.geo.R]]);
    const ancho = (k) => Math.max(...puntos.map((p) => p[k] + p[2])) - Math.min(...puntos.map((p) => p[k] - p[2]));
    const modeloG = new THREE.Group(); g.add(modeloG);
    dibujarModelo(tl, modeloG, d, { escala: Math.min(0.5, 1.45 / ancho(0), 0.95 / ancho(1)), instanciar: false, simbolos: false });
    // una placa invisible para tocar y arrastrar con comodidad, y el marco del elegido
    const zona = tl.caja(1.65, 1.5, 0.1, tl.basico({ visible: false }), 0, -0.1, 0.6, g);
    const sel = new THREE.Group(); g.add(sel); sel.visible = false;
    for (const [w, alto, x, y] of [[1.7, 0.07, 0, 0.68], [1.7, 0.07, 0, -0.92], [0.07, 1.6, -0.82, -0.12], [0.07, 1.6, 0.82, -0.12]]) tl.caja(w, alto, 0.06, marco, x, y, 0.2, sel);
    const nombre = rotulo(tl, m.tx || txFormula(m.id), 0, -0.68, { padre: g, z: 0.8, alto: 0.4, prio: 2 });
    return { m, g, modeloG, zona, sel, nombre, casa: v3(), puesto: null };
  }
  function poner(r) {
    ronda = r; elegido = null; arrastre = null; buenos = 0; malos = 0;
    tl.raiz.remove(capa); capa.traverse((o) => { if (o.isSprite) o.material.dispose(); }); capa = new THREE.Group(); tl.raiz.add(capa);
    const R = RONDAS[r], n = R.canastos.length, ancho = 14.6 / n;
    canastos = R.canastos.map(([id, t], i) => {
      const x = (i - (n - 1) / 2) * ancho;
      const piso = tl.caja(ancho - 0.18, 2.85, 0.12, colorCanasto, x, -2.47, -0.5, capa);
      const rot = rotulo(tl, t, x, -0.48, { padre: capa, prio: 2, alto: t.includes('\n') ? 0.86 : 0.48 });
      return { id, t: t.replace('\n', ' '), x, ancho, piso, rot, dentro: [] };
    });
    const lista = R.cuales();
    const porFila = Math.ceil(lista.length / 2), paso = 14.2 / porFila;
    // mezcla fija: la misma en cada vuelta, pero sin ordenar por familia
    const orden = lista.map((m, i) => [(i * 5 + 3) % lista.length, m]).sort((a, b) => a[0] - b[0]).map((x) => x[1]);
    items = orden.map((m, i) => {
      const q = dibujarItem(m);
      const fila = Math.floor(i / porFila), enFila = Math.min(porFila, orden.length - fila * porFila);
      q.casa.set((i % porFila - (enFila - 1) / 2) * paso, fila ? 1.05 : 2.45, 0);
      q.g.position.copy(q.casa);
      return q;
    });
    botones.replaceChildren(h('span', { class: 'dk-t' }, 'Va en:'), ...canastos.map((c) => { const b = boton(c.t.replace('Ni binario ni ternario u orgánico', 'Otro'), () => colocar(elegido, c), '', c.t); b.dataset.canasto = c.id; return b; }));
    escribir(tl, titulo, r ? 'Ronda 2: ¿de qué familia es?' : 'Ronda 1: ¿binario, ternario u otro?');
    bOtra.textContent = r ? 'Volver a la ronda 1' : 'Segunda ronda ›';
    nota('info', r ? 'Lleve cada compuesto a su familia.' : 'Cuente los elementos <b>distintos</b> de cada fórmula.');
    fin.decir(r ? 'Ahora clasifique por <b>familia</b>.' : `Clasifique los ${MUESTRAS.length} modelos en los <b>3 canastos</b>.`);
    pintar();
    app.despertar(600);
  }
  function pintar() {
    for (const q of items) q.sel.visible = q === elegido;
    marcador.textContent = `${buenos} de ${items.length}`;
    botones.querySelectorAll('button').forEach((b) => { b.disabled = !elegido; });
    for (const c of canastos) c.piso.material = colorCanasto;
  }
  function elegir(q) {
    if (!q || q.puesto) return;
    elegido = elegido === q ? null : q;
    if (elegido) nota('info', `Elegido: <b>${elegido.nombre.userData.texto}</b> (${Object.keys(leerFormula(q.m.id)).map(nombreElemento).join(', ')}). Ahora toque su canasto.`);
    pintar(); app.despertar(300);
  }
  // dentro del canasto queda solo la fórmula, en columnas
  function acomodar(q, c) {
    const columnas = Math.max(1, Math.floor((c.ancho - 0.2) / 1.5));
    const i = c.dentro.length, fila = Math.floor(i / columnas);
    q.modeloG.visible = q.sel.visible = false;
    q.nombre.position.set(0, 0, 0.8);
    q.g.position.set(c.x + (i % columnas - (columnas - 1) / 2) * 1.5, -1.4 - fila * 0.53, 0.1);
    c.dentro.push(q);
  }
  function colocar(q, c) {
    if (!q || q.puesto) return;
    const bueno = RONDAS[ronda].de(q.m);
    const nombre = q.nombre.userData.texto;
    if (c.id === bueno) {
      q.puesto = c.id; acomodar(q, c); buenos++; elegido = null;
      nota('ok', `✓ ${nombre} va en “${c.t}”.`);
    } else {
      malos++; q.g.position.copy(q.casa);
      const n = Object.keys(leerFormula(q.m.id)).length;
      nota('alerta', ronda === 0
        ? (q.m.organico ? `${nombre} tiene una cadena de carbono con hidrógeno: es un compuesto orgánico.` : n >= 4 ? `Cuente otra vez: ${nombre} tiene ${n} elementos distintos.` : `Todavía no: ${nombre} ${PISTA[bueno]}.`)
        : `Todavía no: ${nombre} ${PISTA[bueno === 'otro' ? 'cov' : bueno]}.`);
    }
    pintar();
    if (buenos === items.length) {
      nota('ok', `✓ Todos en su canasto${malos ? ` (${malos} intentos fallidos)` : ' a la primera'}.`);
      fin.preguntar(ronda ? 'familias' : 'clases');
    }
    app.despertar(600);
  }
  const plano = new THREE.Plane(v3(0, 0, 1), -0.6);
  const enPlano = (ray) => ray.ray.intersectPlane(plano, v3());
  const itemEn = (ray) => {
    const hit = ray.intersectObjects(items.filter((q) => !q.puesto).map((q) => q.zona), false)[0];
    return hit ? items.find((q) => q.zona === hit.object) : null;
  };
  const canastoEn = (p) => (p && p.y < -0.25 ? canastos.find((c) => Math.abs(p.x - c.x) <= c.ancho / 2) : null);

  poner(0);
  app.ganchos.ronda = (r) => poner(r);
  app.extra.vida = {
    ronda: () => ronda, buenos: () => buenos, malos: () => malos, total: () => items.length, elegido: () => elegido?.m.id || null,
    pendientes: () => items.filter((q) => !q.puesto).map((q) => ({ id: q.m.id, x: q.g.position.x, y: q.g.position.y, destino: RONDAS[ronda].de(q.m) })),
    canasto: (id) => { const c = canastos.find((x) => x.id === id); return c ? { x: c.x, y: -2.9 } : null; },
  };
  return {
    caja: () => caja,
    actualizar() {},
    alPresionar(ray) {
      const q = itemEn(ray);
      if (!q) return false;
      arrastre = { q, ini: enPlano(ray), movio: false };
      return true;
    },
    alArrastrar(ray) {
      if (!arrastre) return;
      const p = enPlano(ray);
      if (!p) return;
      if (!arrastre.movio && p.distanceTo(arrastre.ini) < 0.25) return;
      arrastre.movio = true;
      arrastre.q.g.position.set(p.x, p.y, 0.5);
      const sobre = canastoEn(p);
      for (const c of canastos) c.piso.material = c === sobre ? colorVivo : colorCanasto;
      app.despertar(200);
    },
    alSoltar(ray) {
      if (!arrastre) return;
      const { q, movio } = arrastre; arrastre = null;
      if (!movio) return elegir(q);
      const c = canastoEn(enPlano(ray));
      if (c) colocar(q, c); else { q.g.position.copy(q.casa); pintar(); app.despertar(300); }
    },
    alTocar(ray) {
      const hit = ray.intersectObjects(canastos.map((c) => c.piso), false)[0];
      if (!hit || !elegido) return;
      colocar(elegido, canastos.find((c) => c.piso === hit.object));
    },
    alPasar(ray) { return itemEn(ray) ? true : elegido && ray.intersectObjects(canastos.map((c) => c.piso), false).length ? 'pointer' : false; },
    salir() { fin.quitar(); tl.salir(); },
  };
}
