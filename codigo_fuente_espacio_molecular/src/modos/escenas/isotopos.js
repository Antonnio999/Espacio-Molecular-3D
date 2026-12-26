// Isótopos: mismo elemento (mismo Z), distinto número de neutrones (distinto A).
// Incluye una tabla con muchos ejemplos, una muestra de 100 átomos y el cálculo de la masa atómica promedio.
import * as THREE from 'three';
import { h, seccion, boton, aviso, sup, controlesPantalla, sepDock } from '../../ui.js';
import { GEO, matColor } from '../../graficos.js';
import { texto, lista, letrero, encuadrar } from '../comun.js';
import { nucleoInst, spriteNotacion, suave } from './util.js';
import { sonido } from '../../sonido.js';
import { seccionActual } from '../../sonido_app.js';

const COLORES = ['#2B6FE0', '#E0571F', '#2E8B57', '#8E44AD'];
// ab: abundancia natural en %. 0 = solo trazas o artificial.
const DATOS = {
  H: { titulo: 'Hidrógeno', s: 'H', Z: 1, masa: 1.008, iso: [
    { A: 1, nom: 'Protio', ab: 99.985, nota: 'Estable. Es casi todo el hidrógeno que existe.' },
    { A: 2, nom: 'Deuterio', ab: 0.015, nota: 'Estable. Forma el “agua pesada”, usada en algunos reactores nucleares.' },
    { A: 3, nom: 'Tritio', ab: 0, nota: 'Radiactivo (vida media: 12 años). Se usa en relojes y letreros que brillan en la oscuridad.' }] },
  He: { titulo: 'Helio', s: 'He', Z: 2, masa: 4.003, iso: [
    { A: 3, nom: 'Helio-3', ab: 0.0001, nota: 'Estable y muy escaso en la Tierra; abunda más en la superficie de la Luna.' },
    { A: 4, nom: 'Helio-4', ab: 99.9999, nota: 'Estable. Es el helio de los globos; se forma en el Sol.' }] },
  Li: { titulo: 'Litio', s: 'Li', Z: 3, masa: 6.94, iso: [
    { A: 6, nom: 'Litio-6', ab: 7.59, nota: 'Estable. Se usa en investigación nuclear.' },
    { A: 7, nom: 'Litio-7', ab: 92.41, nota: 'Estable. Es casi todo el litio de las baterías y del salar de Atacama.' }] },
  C: { titulo: 'Carbono', s: 'C', Z: 6, masa: 12.011, iso: [
    { A: 12, nom: 'Carbono-12', ab: 98.9, nota: 'Estable. Sirve de referencia para medir la masa de todos los átomos.' },
    { A: 13, nom: 'Carbono-13', ab: 1.1, nota: 'Estable. Se usa en un examen de aliento que detecta una bacteria del estómago.' },
    { A: 14, nom: 'Carbono-14', ab: 0, nota: 'Radiactivo (vida media: 5730 años). Permite saber la edad de restos de seres vivos de hasta unos 50 000 años.' }] },
  N: { titulo: 'Nitrógeno', s: 'N', Z: 7, masa: 14.007, iso: [
    { A: 14, nom: 'Nitrógeno-14', ab: 99.64, nota: 'Estable. Es casi todo el nitrógeno del aire.' },
    { A: 15, nom: 'Nitrógeno-15', ab: 0.36, nota: 'Estable. Se usa para seguir el camino de los fertilizantes en las plantas.' }] },
  O: { titulo: 'Oxígeno', s: 'O', Z: 8, masa: 15.999, iso: [
    { A: 16, nom: 'Oxígeno-16', ab: 99.76, nota: 'Estable. El más común.' },
    { A: 17, nom: 'Oxígeno-17', ab: 0.04, nota: 'Estable y muy escaso.' },
    { A: 18, nom: 'Oxígeno-18', ab: 0.2, nota: 'Estable. Su cantidad en el hielo antiguo de los polos permite estudiar el clima del pasado.' }] },
  Mg: { titulo: 'Magnesio', s: 'Mg', Z: 12, masa: 24.305, iso: [
    { A: 24, nom: 'Magnesio-24', ab: 78.99, nota: 'Estable.' },
    { A: 25, nom: 'Magnesio-25', ab: 10.0, nota: 'Estable.' },
    { A: 26, nom: 'Magnesio-26', ab: 11.01, nota: 'Estable. Con tres isótopos, el promedio queda en 24,3.' }] },
  Cl: { titulo: 'Cloro', s: 'Cl', Z: 17, masa: 35.45, iso: [
    { A: 35, nom: 'Cloro-35', ab: 75.8, nota: 'Estable. Tres de cada cuatro átomos de cloro.' },
    { A: 37, nom: 'Cloro-37', ab: 24.2, nota: 'Estable. Uno de cada cuatro átomos de cloro.' }] },
  K: { titulo: 'Potasio', s: 'K', Z: 19, masa: 39.098, iso: [
    { A: 39, nom: 'Potasio-39', ab: 93.26, nota: 'Estable.' },
    { A: 40, nom: 'Potasio-40', ab: 0.012, nota: 'Radiactivo y muy escaso. Está en alimentos como el plátano: es radiactividad natural, inofensiva en esas cantidades.' },
    { A: 41, nom: 'Potasio-41', ab: 6.73, nota: 'Estable.' }] },
  Fe: { titulo: 'Hierro', s: 'Fe', Z: 26, masa: 55.845, iso: [
    { A: 54, nom: 'Hierro-54', ab: 5.85, nota: 'Estable.' },
    { A: 56, nom: 'Hierro-56', ab: 91.75, nota: 'Estable. Es uno de los núcleos más estables que existen.' },
    { A: 57, nom: 'Hierro-57', ab: 2.12, nota: 'Estable.' },
    { A: 58, nom: 'Hierro-58', ab: 0.28, nota: 'Estable.' }] },
  Cu: { titulo: 'Cobre', s: 'Cu', Z: 29, masa: 63.546, iso: [
    { A: 63, nom: 'Cobre-63', ab: 69.15, nota: 'Estable. Siete de cada diez átomos del cobre chileno.' },
    { A: 65, nom: 'Cobre-65', ab: 30.85, nota: 'Estable.' }] },
  U: { titulo: 'Uranio', s: 'U', Z: 92, masa: 238.03, iso: [
    { A: 235, nom: 'Uranio-235', ab: 0.72, nota: 'Radiactivo. Es el combustible de las centrales nucleares (se “enriquece” hasta 3-5 %).' },
    { A: 238, nom: 'Uranio-238', ab: 99.27, nota: 'Radiactivo, pero muy lento (vida media: 4500 millones de años). Sirve para calcular la edad de las rocas.' }] },
  med: { titulo: 'Medicina y tecnología', medicina: true, iso: [
    { s: 'Tc', Z: 43, A: 99, m: true, nom: 'Tecnecio-99m', nota: 'Radiofármaco más usado: una cámara detecta su radiación y forma imágenes de huesos, corazón o riñones (gammagrafía). Vida media: 6 horas.' },
    { s: 'I', Z: 53, A: 131, nom: 'Yodo-131', nota: 'La tiroides acumula yodo; se usa para estudiarla y tratar algunas de sus enfermedades. Vida media: 8 días.' },
    { s: 'F', Z: 9, A: 18, nom: 'Flúor-18', nota: 'Muestra qué zonas del cuerpo usan más energía en la tomografía PET. Vida media: 110 minutos.' },
    { s: 'Co', Z: 27, A: 60, nom: 'Cobalto-60', nota: 'Su radiación se usa en radioterapia contra el cáncer y para esterilizar material médico. Vida media: 5 años.' }] },
};
const num = (x) => String(x).replace('.', ',');

export function escenaIsotopos(app, grupo) {
  const st = { el: 'Cl', t: 0, aparecer: 0 };
  const raiz = new THREE.Group(); grupo.add(raiz);
  let actual = new THREE.Group(); raiz.add(actual);
  const inst = [], texs = [];
  const geoPunto = new THREE.SphereGeometry(1, 14, 10);
  const muestra = COLORES.map(c => { const m = new THREE.InstancedMesh(geoPunto, matColor(c), 100); m.count = 0; raiz.add(m); return m; });

  /* panel: explicación, cálculo y la tabla con todos los ejemplos */
  const calc = h('div');
  const usos = h('div');
  const tbody = h('tbody');
  app.panel.append(
    texto('Los <b>isótopos</b> son átomos de un mismo elemento (igual <b>Z</b>, igual número de protones) con distinto número de <b>neutrones</b>, así que tienen distinto número másico (<b>A</b>).'),
    calc,
    seccion('Más ejemplos (toque una fila)', h('div', { class: 'tabla-env' }, h('table', { class: 'tablita compacta' },
      h('thead', {}, h('tr', {}, h('th', {}, 'Isótopo'), h('th', {}, 'p⁺'), h('th', {}, 'n⁰'), h('th', {}, 'En la naturaleza'))), tbody))),
    usos,
  );
  Object.entries(DATOS).forEach(([k, d]) => {
    d.iso.forEach(is => {
      const Z = is.Z ?? d.Z, S = is.s ?? d.s;
      const tr = h('tr', { class: 'fila-iso', style: { cursor: 'pointer' }, onclick: () => elegir(k) },
        h('td', { html: `<b>${sup(is.A)}${S}${is.m ? 'ᵐ' : ''}</b> <span class="suave">${is.nom}</span>` }), h('td', {}, String(Z)), h('td', {}, String(is.A - Z)),
        h('td', {}, d.medicina ? 'artificial' : is.ab ? `${num(is.ab)} %` : 'trazas'));
      tr.dataset.el = k; tbody.append(tr);
    });
  });
  const sel = h('select', { class: 'sel', 'aria-label': 'Elemento', onchange: (e) => elegir(e.target.value) },
    ...Object.entries(DATOS).map(([k, d]) => h('option', { value: k }, d.medicina ? 'Medicina y tecnología' : `${d.s} · ${d.titulo}`)));
  sel.style.width = 'auto';
  const btnMuestra = boton('Tomar 100 átomos al azar', () => tomarMuestra(), 'primario');
  controlesPantalla(app, sel, sepDock(), btnMuestra);

  function limpiarActual() {
    raiz.remove(actual);
    actual.traverse(o => { if (o.isSprite) o.material.dispose(); if (o.userData.propio) o.geometry.dispose(); });
    texs.splice(0).forEach(t => t.dispose());
    inst.splice(0).forEach(m => m.dispose());
    actual = new THREE.Group(); raiz.add(actual);
  }

  function elegir(k) {
    st.el = k; sel.value = k; sonido.tocar('nota', { x: DATOS[k].Z / 92 }); limpiarActual();
    tbody.querySelectorAll('tr').forEach(tr => { tr.style.background = tr.dataset.el === k ? 'var(--vivo-suave)' : ''; });
    const d = DATOS[k];
    const n = d.iso.length, sep = n > 3 ? 5.2 : 6.2;
    d.iso.forEach((is, i) => {
      const Z = is.Z ?? d.Z, S = is.s ?? d.s, N = is.A - Z;
      const nuc = nucleoInst(Z, N, Z > 50 ? 0.16 : 0.22);
      nuc.userData.inst.forEach(m => inst.push(m));
      const x = (i - (n - 1) / 2) * sep;
      nuc.position.set(x, 0.9, 0); nuc.userData.gira = true; actual.add(nuc);
      if (Z <= 6) { // órbita con los electrones (solo en átomos pequeños)
        const anillo = new THREE.Mesh(new THREE.TorusGeometry(nuc.userData.radio + 1.0, 0.02, 6, 64), matColor('#B9C3D3'));
        anillo.userData.propio = true; anillo.position.copy(nuc.position); actual.add(anillo);
        for (let j = 0; j < Z; j++) {
          const e = new THREE.Mesh(GEO.esferaB, matColor('#2B6FE0', { emissive: new THREE.Color('#2B6FE0'), emissiveIntensity: 0.5 })); e.scale.setScalar(0.13);
          e.userData.orb = { c: nuc.position.clone(), r: nuc.userData.radio + 1.0, f: (j / Z) * Math.PI * 2 }; actual.add(e);
        }
      }
      const color = d.medicina ? '#17202E' : COLORES[i];
      const notac = spriteNotacion(is.A, Z, S, 1.5, { carga: is.m ? 'm' : '', color }); notac.position.set(x, 4.3, 0); actual.add(notac); texs.push(notac.userData.tex);
      const t2 = letrero(is.nom, 0.68, { color }); t2.position.set(x, -1.65, 0); actual.add(t2);
      const t3 = letrero(`${Z} p⁺ · ${N} n⁰ · ${Z} e⁻`, 0.52, { color: '#3A4558', peso: 700 }); t3.position.set(x, -2.4, 0); actual.add(t3);
      if (!d.medicina) { const t4 = letrero(is.ab ? `${num(is.ab)} %` : 'solo trazas', 0.5, { color: '#5B667A', peso: 700 }); t4.position.set(x, -3.1, 0); actual.add(t4); }
    });
    usos.innerHTML = '';
    usos.append(seccion(d.medicina ? 'Para qué sirven' : `${d.titulo}: dónde aparecen`, lista(d.iso.map(is => `<b>${is.nom}</b>: ${is.nota}`))));
    btnMuestra.hidden = !!d.medicina;
    calc.innerHTML = '';
    if (d.medicina) {
      calc.append(texto('Estos isótopos se fabrican en reactores o aceleradores. Se usan en dosis muy pequeñas porque su radiación permite “ver” dentro del cuerpo o destruir células enfermas.', 'suave'));
      muestra.forEach(m => { m.count = 0; });
    } else {
      const suma = d.iso.reduce((a, is) => a + is.A * is.ab / 100, 0);
      const fr = (x) => String(+x.toFixed(5)).replace('.', ',');
      const terminos = d.iso.filter(is => is.ab).map(is => `${is.A} × ${fr(is.ab / 100)}`).join(' + ');
      calc.append(h('div', { class: 'resultado' },
        h('p', { html: `<b>Masa atómica del ${d.titulo.toLowerCase()}</b> (promedio según la abundancia):` }),
        h('p', { html: `${terminos} ≈ <b>${suma.toFixed(2).replace('.', ',')}</b>` }),
        h('p', { class: 'suave', html: `En la tabla periódica: <b>${num(d.masa)}</b> (se calcula con las masas exactas de cada isótopo).` })));
      tomarMuestra(true);
    }
    // todos los isótopos con sus letreros y, debajo, la muestra de 100 átomos
    const medio = Math.max((n - 1) / 2 * sep + 2.3, 5.5);
    encuadrar(app, [-medio, d.medicina ? -3.6 : -7.4, -1.3], [medio, 5, 0.9], [0, 0.12, 1]);
  }

  function tomarMuestra(silencio) {
    const d = DATOS[st.el];
    if (d.medicina) return;
    if (!silencio) for (let i = 0; i < 6; i++) setTimeout(() => { if (seccionActual() === 'atomo-isotopos') sonido.tocar('choque', { x: Math.random() }); }, i * 95); // la muestra que cae, solo si sigue en esta sección
    const cuenta = d.iso.map(() => 0);
    const lista_ = [];
    for (let i = 0; i < 100; i++) {
      let r = Math.random() * 100, k = 0;
      while (k < d.iso.length - 1 && r >= d.iso[k].ab) { r -= d.iso[k].ab; k++; }
      if (!d.iso[k].ab) k = d.iso.findIndex(x => x.ab);
      cuenta[k]++; lista_.push(k);
    }
    lista_.sort((a, b) => a - b); // ordenados por isótopo para ver la proporción
    const idx = d.iso.map(() => 0);
    const _m = new THREE.Matrix4(), _q = new THREE.Quaternion(), _s = new THREE.Vector3();
    lista_.forEach((k, i) => {
      _m.compose(new THREE.Vector3(-5.2 + (i % 20) * 0.55, -5.0 - Math.floor(i / 20) * 0.55, 0), _q, _s.setScalar(0.2));
      muestra[k].setMatrixAt(idx[k]++, _m);
    });
    muestra.forEach((m, k) => { m.count = idx[k] || 0; m.instanceMatrix.needsUpdate = true; });
    st.aparecer = 0;
    const prom = lista_.reduce((a, k) => a + d.iso[k].A, 0) / 100;
    if (!silencio) aviso(`En esta muestra: ${d.iso.map((is, k) => `${cuenta[k]} de ${is.nom}`).join(', ')}. Promedio: ${prom.toFixed(2).replace('.', ',')}.`, 'ok', 5000, { explica: true });
    if (!st.tMuestra) { st.tMuestra = letrero('Muestra de 100 átomos (cada punto es un átomo)', 0.52); raiz.add(st.tMuestra); }
    st.tMuestra.position.set(0, -4.25, 0);
  }

  elegir(st.el);

  return {
    actualizar(dt) {
      st.t += dt; st.aparecer = Math.min(1, st.aparecer + dt * 1.5);
      actual.children.forEach(c => {
        if (c.userData.gira) c.rotation.y += dt * 0.5;
        if (c.userData.orb) { const o = c.userData.orb; o.f += dt * 1.6; c.position.set(o.c.x + Math.cos(o.f) * o.r, o.c.y + Math.sin(o.f) * o.r, o.c.z); }
      });
      const sc = suave(st.aparecer), med = !!DATOS[st.el].medicina;
      muestra.forEach(m => { m.position.y = (1 - sc) * -0.6; m.visible = !med; });
      if (st.tMuestra) st.tMuestra.visible = !med;
    },
    salir() { limpiarActual(); muestra.forEach(m => m.dispose()); geoPunto.dispose(); },
    caja() { return new THREE.Box3().setFromObject(raiz); },
  };
}
