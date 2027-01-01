// OA 20 · Masa molar: se arma sumando los átomos de la fórmula, con las masas de la Tabla periódica. La columna de
// bloques es a la vez la suma y la composición porcentual. La otra vista, «En la balanza», es la de mol_balanza.js con la suma junto a su plato.
import * as THREE from 'three';
import { h, seccion, boton, carrusel, aviso, ponerTexto } from '../../ui.js';
import { texto, miniAtomos, crearClickeables } from '../comun.js';
import { colorDe } from '../../quimica.js';
import { ELEMENTOS } from '../../data/elementos.js';
import { cierre, conPartes, cajaDe, v3 } from './taller.js';
import { ficha, liberarFicha, suave } from './util.js';
import { balanzaDigital, cajita } from '../../piezas.js';
import { cifra, masaMolar, desglose, leerFormula, txFormula } from './estequio_calc.js';
import { OBJETIVOS, TABLA_CHICA } from './estequio_datos.js';
import { rotulo, escribir, COLOR_FUERTE } from './estequio_comun.js';
import { sonido } from '../../sonido.js';
import { balanzaDeMol } from './mol_balanza.js';
import { MOLARES } from './retos_m1.js';

const BASE_Y = -2.2, ALTO_TOTAL = 5, X_COL = 2.0;
const ELEM = Object.fromEntries(ELEMENTOS.map((e) => [e.s, e]));
// ¿el elemento está dentro de un paréntesis de la fórmula?
const enParentesis = (f, s) => [...f.matchAll(/\(([^)]*)\)/g)].some((m) => Object.keys(leerFormula(m[1])).includes(s));

export function escenaMolar(app, grupo) {
  const fin = cierre(app, 'estequiometria/molar', [
    { id: 'unidad', q: 'La masa molar del agua es 18,02 g/mol. ¿Qué significa?', op: ['Un mol de agua tiene una masa de 18,02 g', 'Una molécula tiene una masa de 18,02 g', 'Hay 18 átomos'], ok: 0,
      si: 'Es la masa de 6,022 × 10²³ moléculas de agua juntas.', no: 'g/mol se lee “gramos por cada mol”.', alAcertar: () => hechas.add('unidad') },
    { id: 'parentesis', q: 'En Al₂(SO₄)₃, ¿cuántos átomos de O hay?', op: ['12', '4', '7'], ok: 0,
      si: '4 átomos de O dentro del paréntesis × 3 = 12.', no: 'El 3 de afuera multiplica todo lo que está dentro del paréntesis.', alAcertar: () => hechas.add('parentesis') },
    { id: 'porcentaje', q: 'En la glucosa, ¿qué elemento aporta más masa?', op: ['El oxígeno', 'El hidrógeno, porque hay 12 átomos', 'El carbono'], ok: 0,
      si: 'El O aporta el 53,3 % de la masa: hay muchos O y cada uno pesa 16.', no: 'Mire los bloques: lo que importa es la masa, no solo cuántos átomos hay.', alAcertar: () => hechas.add('porcentaje') },
  ]);
  const hechas = new Set();
  const esc = conPartes(app, grupo, [['suma', 'La suma', laSuma(app, fin, hechas)], ['balanza', 'En la balanza', balanzaDeMol(app, fin, { seccion: 'estequiometria/molar', retos: MOLARES })]], { titulo: 'Masa molar' });
  return { ...esc, salir() { esc.salir(); fin.quitar(); } };
}

const laSuma = (app, fin, hechas) => (tl, zona) => {
  const clics = crearClickeables(app);
  // tabla chica: 9 elementos en 3 columnas, con su masa molar
  const fichas = TABLA_CHICA.map((s, i) => {
    const m = ficha(String(ELEM[s].z), s, cifra(ELEM[s].m, 3), { borde: '#8C9BB8' }, 1.75);
    m.position.set(-6.15 + (i % 3) * 1.95, 1.95 - Math.floor(i / 3) * 1.95, 0);
    tl.raiz.add(m); tl.guardar(m.geometry); tl.guardar(m.material);
    clics.agregar(m, { nombre: `${ELEM[s].n}: ${cifra(ELEM[s].m, 3)} g/mol`, punto: null, alClic: () => tocar(s) });
    return m;
  });
  rotulo(tl, 'Tabla chica · g/mol', -4.2, 3.25);

  // balanza con la columna de bloques
  balanzaDigital(tl, { x: X_COL, y: BASE_Y - 0.67, ancho: 2.6, alto: 0.5, hondo: 1.5, cuadrado: [2.3, 0.14, 1.35] });
  const titulo = rotulo(tl, ' ', X_COL, 3.35, { prio: 2, extra: COLOR_FUERTE });
  const suma = rotulo(tl, ' ', X_COL + 0.9, -3.35, { prio: 2 });

  let obj = OBJETIVOS[0], puestos = [], bloques = [], pendiente = null, sub = null, listo = false;
  const car = carrusel(app, {
    etiqueta: 'Compuesto', valor: obj.f, unidad: 'compuestos', alCambiar: (f) => poner(f),
    items: OBJETIVOS.map((o) => ({ id: o.f, t: txFormula(o.f), sub: o.n, mini: miniAtomos(Object.entries(leerFormula(o.f)).flatMap(([s, c]) => Array(Math.min(2, c)).fill(s)).slice(0, 5)) })),
  });
  const cuantosTit = h('span', { class: 'dk-t' });
  const botones = h('span', { style: { display: 'inline-flex', gap: '6px' } });
  const pregunta = h('div', { 'data-dock': '' }, cuantosTit, botones);
  const tabla = h('tbody');
  const tablaEl = h('div', { 'data-quedar': '' }, h('table', { class: 'tablita compacta' }, h('thead', {}, h('tr', {}, h('th', {}, 'Elemento'), h('th', {}, 'Átomos × masa'), h('th', {}, '% de la masa'))), tabla));
  const estado = h('p', { class: 'nota-estado', role: 'status' });
  zona.append(
    texto('La <b>masa molar</b> de un compuesto es la suma de las masas de todos sus átomos. Toque en la tabla chica cada elemento de la fórmula.'),
    h('div', { 'data-dock': '' }, car), pregunta, estado,
    seccion('La suma', tablaEl),
    h('details', { class: 'fe-mas', 'data-quedar': '' }, h('summary', {}, 'Saber más'), texto('La masa de <b>una</b> molécula se mide en u (18,015 u) y la de <b>un mol</b>, en gramos (18,015 g). Es el mismo número con distinta unidad.', 'suave')));

  const completo = () => puestos.length === Object.keys(leerFormula(obj.f)).length;
  const masa = () => desglose(obj.f).filter((d) => puestos.includes(d.s)).reduce((a, d) => a + d.total, 0);

  const soltar = (b) => { b.mat.dispose(); b.cuerpo.geometry.dispose(); };
  function poner(f) {
    obj = OBJETIVOS.find((o) => o.f === f);
    puestos = []; pendiente = null; listo = false;
    if (sub) { bloques.forEach(soltar); sub.g.removeFromParent(); sub.salir(); }
    bloques = [];
    const g = new THREE.Group(); tl.raiz.add(g);
    sub = { g, salir: () => { g.traverse((o) => { if (o.isSprite) o.material.dispose(); }); } };
    car.poner(f);
    escribir(tl, titulo, `${txFormula(f)} · ${obj.n}`);
    pintar();
    fin.decir(`Toque en la tabla chica cada elemento de <b>${txFormula(f)}</b> y diga cuántos átomos hay.`);
  }

  function tocar(s) {
    const cuenta = leerFormula(obj.f);
    if (!cuenta[s]) { aviso(`${txFormula(obj.f)} no tiene ${ELEM[s].n.toLowerCase()}.`, 'alerta'); return; }
    if (puestos.includes(s)) { aviso(`El ${ELEM[s].n.toLowerCase()} ya está en la columna.`); return; }
    pendiente = s; pintar();
  }

  function elegir(n) {
    const s = pendiente; if (!s) return;
    const correcto = leerFormula(obj.f)[s];
    if (n !== correcto) {
      sonido.tocar('aviso');
      aviso(enParentesis(obj.f, s) ? 'El número de afuera multiplica <b>todo</b> lo que está dentro del paréntesis.' : 'Mire el número pequeño a la derecha del símbolo. Si no hay número, es 1.', 'alerta');
      return;
    }
    pendiente = null;
    app.anuncio.quitarAviso(); // la advertencia anterior ya no corresponde
    puestos.push(s);
    sonido.tocar('acierto');
    agregarBloque(s);
    pintar();
  }

  function agregarBloque(s) {
    const d = desglose(obj.f).find((x) => x.s === s);
    const alto = ALTO_TOTAL * d.pct / 100;
    const abajo = BASE_Y + bloques.reduce((a, b) => a + b.alto, 0);
    const mat = new THREE.MeshStandardMaterial({ color: colorDe(s), roughness: 0.45 });
    // bloque con las aristas rebajadas; el alto es su parte de la masa total y una junta fina lo separa del siguiente
    const cuerpo = new THREE.Mesh(cajita(1.3, Math.max(0.02, alto - 0.02), 0.9, Math.min(0.06, alto * 0.25)), mat);
    sub.g.add(cuerpo);
    const l = rotulo(tl, `${s}: ${d.n} × ${cifra(d.m, 3)} = ${cifra(d.total, 3)}`, X_COL + 0.95, abajo + alto / 2, { padre: sub.g, lado: 'izq', prio: 2 });
    l.userData.ancla = v3(X_COL + 0.66, abajo + alto / 2, 0); // si el rótulo se corre, una línea fina lo une a su bloque
    bloques.push({ s, d, alto, abajo, cuerpo, mat, l, k: 0 });
    colocarRotulos();
  }
  app.letreros.solidos = () => bloques.map((b) => b.cuerpo); // desde atrás, la columna tapa sus cifras
  // los rótulos quedan a 0,6 o más uno del otro, sin salirse por arriba
  function colocarRotulos() {
    const ys = bloques.map((b) => b.abajo + b.alto / 2);
    for (let i = 1; i < ys.length; i++) ys[i] = Math.max(ys[i], ys[i - 1] + 0.62);
    for (let i = ys.length - 1; i >= 0; i--) ys[i] = Math.min(ys[i], 2.75 - (ys.length - 1 - i) * 0.62);
    bloques.forEach((b, i) => { b.l.position.y = ys[i]; });
  }

  function pintar() {
    const cuenta = leerFormula(obj.f);
    pregunta.style.display = pendiente ? '' : 'none';
    botones.innerHTML = '';
    if (pendiente) {
      cuantosTit.textContent = `¿Cuántos átomos de ${pendiente} hay en ${txFormula(obj.f)}?`;
      obj.op[pendiente].forEach((n) => botones.append(boton(String(n), () => elegir(n))));
    }
    const listoTodo = completo();
    bloques.forEach((b) => {
      tl.escribir(b.l, listoTodo ? `${b.s}: ${b.d.n} × ${cifra(b.d.m, 3)} = ${cifra(b.d.total, 3)} · ${cifra(b.d.pct, 1)} %` : `${b.s}: ${b.d.n} × ${cifra(b.d.m, 3)} = ${cifra(b.d.total, 3)}`);
    });
    tabla.innerHTML = '';
    puestos.forEach((s) => {
      const d = desglose(obj.f).find((x) => x.s === s);
      tabla.append(h('tr', {}, h('td', {}, ELEM[s].n), h('td', {}, `${d.n} × ${cifra(d.m, 3)} = ${cifra(d.total, 3)}`), h('td', {}, listoTodo ? `${cifra(d.pct, 1)} %` : '—')));
    });
    const m = masaMolar(obj.f);
    const terminos = desglose(obj.f).map((d) => cifra(d.total, 3)).join(' + ');
    if (listoTodo) escribir(tl, suma, `${terminos} = ${cifra(m, 3)}\nMasa molar: ${cifra(m)} g/mol`);
    else escribir(tl, suma, puestos.length ? `Van ${cifra(masa(), 3)} g de cada mol` : `Toque cada elemento de ${txFormula(obj.f)}`);
    ponerTexto(estado, listoTodo ? `Masa molar de ${txFormula(obj.f)}: ${cifra(m)} g/mol.` : pendiente ? `¿Cuántos átomos de ${pendiente} hay?` : `Faltan ${Object.keys(cuenta).length - puestos.length} elementos.`);
    estado.hidden = false;
  }

  poner(obj.f);
  app.ganchos.completa = (f) => { poner(f); Object.keys(leerFormula(f)).forEach((s) => { puestos.push(s); agregarBloque(s); }); pintar(); };
  app.extra.vida = {
    objetivo: () => obj.f, puestos: () => [...puestos], masa, completo,
    porcentajes: () => (completo() ? desglose(obj.f).map((d) => `${d.s} ${cifra(d.pct, 1)}`).join(' ') : ''),
  };

  return {
    dir: v3(0, 0.12, 1),
    actualizar(dt, ahora) {
      dt = Math.min(dt, 1 / 20);
      bloques.forEach((b) => {
        b.k = Math.min(1, b.k + dt * 1.6);
        const caida = (1 - suave(b.k)) * 2.2;
        b.cuerpo.position.set(X_COL, b.abajo + b.alto / 2 + caida, 0);
      });
      if (completo() && !listo && bloques.every((b) => b.k >= 1)) {
        listo = true;
        const f = obj.f;
        if ((f === 'Ca(OH)2' || f === 'Al2(SO4)3') && !hechas.has('parentesis')) fin.preguntar('parentesis');
        else if (f === 'C6H12O6' && !hechas.has('porcentaje')) fin.preguntar('porcentaje');
        else if (!hechas.has('unidad')) fin.preguntar('unidad');
      }
      clics.actualizar(dt, ahora);
    },
    alPasar: (ray) => clics.alPasar(ray),
    alTocar: (ray) => clics.alTocar(ray),
    caja: () => cajaDe(-7.3, -3.8, 7.3, 3.6),
    salir() {
      clics.limpiar(); delete app.ganchos.completa;
      fichas.forEach((m) => liberarFicha(m));
      bloques.forEach(soltar); if (sub) sub.salir();
    },
  };
};
