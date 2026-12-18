// OA 20 · El mol, la docena química: una docena, una resma y un mol (con 6 muestras a escala entre sí), y el
// camino gramos ↔ mol ↔ partículas.
import * as THREE from 'three';
import { h, seccion, reproductor, carrusel, interruptor, ponerTexto, IC } from '../../ui.js';
import { bloqueCalculo, ponerCalculo, D, cociente, producto } from '../../notacion_vista.js';
import { texto, miniAtomos, crearClickeables } from '../comun.js';
import { cierre, conPartes, cajaDe, v3 } from './taller.js';
import { nube, azar, vaso, enTramo } from './reac_comun.js';
import { cifra, cientifica, masaMolar, leerFormula, contarAtomos, masaDeMol, particulasDeMol, atomosDeMol, txFormula } from './estequio_calc.js';
import { MUESTRAS, volumenMolar } from './estequio_datos.js';
import { rotulo, escribir, estacion, flecha, deslizador, corto, COLOR_FUERTE } from './estequio_comun.js';
import { edicionLibre } from '../../edicion_libre.js';

const ESCALA = 0.62;       // lado en la escena = lado real en cm × 0,62 (para comparar los 6 cubos)
const ESCALA_BALANZA = 0.3; // en “Convertir” el cubo llega a 3 mol: se dibuja más chico
const CORTOS = { C: 'Carbono', H2O: 'Agua', NaCl: 'Sal', C12H22O11: 'Azúcar', Al: 'Aluminio', Cu: 'Cobre' };
const mayus = (t) => t[0].toUpperCase() + t.slice(1);
// los mol con los decimales que tienen: lo del deslizador (de 0,1 en 0,1) como siempre y, si se escribieron en «Editar datos», hasta 3
const molTxt = (x) => (Math.abs(x * 10 - Math.round(x * 10)) < 1e-9 ? x.toFixed(1) : String(+x.toFixed(3))).replace('.', ',');
const molCorto = (x) => molTxt(x).replace(/,0$/, '');
const atomosTexto = (f, n) => Object.entries(leerFormula(f)).map(([s, c]) => `${molCorto(c * n)} de ${s}`);
const unir = (l) => (l.length < 2 ? l.join('') : `${l.slice(0, -1).join(', ')} y ${l.at(-1)}`);

// cubo de una muestra: lado en unidades de la escena. El agua va dentro de un envase transparente
function cubo(tl, m, padre) {
  const g = new THREE.Group(); padre.add(g);
  const agua = m.f === 'H2O';
  const mat = tl.mat({ color: m.color, roughness: agua ? 0.1 : m.f === 'Cu' || m.f === 'Al' ? 0.3 : 0.75, metalness: m.f === 'Cu' || m.f === 'Al' ? 0.6 : 0.05, transparent: agua, opacity: agua ? 0.72 : 1 });
  const geo = tl.guardar(new THREE.BoxGeometry(1, 1, 1));
  const solido = tl.malla(geo, mat, 0, 0.5, 0, g);
  const linea = tl.guardar(new THREE.LineBasicMaterial({ color: agua ? '#2F6BD0' : '#5B667A' }));
  const bordes = new THREE.LineSegments(tl.guardar(new THREE.EdgesGeometry(geo)), linea);
  bordes.raycast = () => {}; // si no, la línea atrapa toques hasta a un cubo de distancia
  solido.add(bordes);
  let envase = null;
  if (agua) {
    envase = tl.malla(geo, tl.mat({ color: '#D8E8F5', transparent: true, opacity: 0.22, depthWrite: false }), 0, 0.53, 0, g);
    envase.scale.set(1.14, 1.12, 1.14); envase.renderOrder = 3;
    const aristas = new THREE.LineSegments(tl.guardar(new THREE.EdgesGeometry(geo)), tl.guardar(new THREE.LineBasicMaterial({ color: '#9FB6CF' })));
    aristas.raycast = () => {};
    envase.add(aristas);
  }
  return g;
}

function docena(app, fin) {
  return (tl, zona) => {
    const clics = crearClickeables(app);
    // una docena: bandeja inclinada con 12 huevos
    const bandeja = new THREE.Group(); bandeja.position.set(-4.9, 2.45, 0); bandeja.rotation.x = 0.55; tl.raiz.add(bandeja);
    tl.caja(3.5, 0.14, 1.35, tl.mat({ color: '#B98B5E', roughness: 0.9 }), 0, -0.2, 0, bandeja);
    const cascara = tl.mat({ color: '#F4DFC0', roughness: 0.6 });
    const huevos = Array.from({ length: 12 }, (_, i) => {
      const e = tl.bola(0.25, cascara, -1.4 + (i % 6) * 0.56, 0.1, i < 6 ? -0.32 : 0.32, bandeja);
      e.scale.set(0.24, 0.31, 0.24);
      return e;
    });
    // una resma: pila de 500 hojas (se dibujan 16 láminas)
    const hoja = tl.mat({ color: '#FFFFFF', roughness: 0.9 });
    const borde = tl.guardar(new THREE.LineBasicMaterial({ color: '#8A93A3' }));
    const geoHoja = tl.guardar(new THREE.BoxGeometry(2.4, 0.07, 1.4));
    const geoBorde = tl.guardar(new THREE.EdgesGeometry(geoHoja));
    const hojas = Array.from({ length: 16 }, (_, i) => {
      const l = tl.malla(geoHoja, hoja, 4.9 + (azar(i, 3) - 0.5) * 0.1, 2.05 + i * 0.062, 0);
      l.add(new THREE.LineSegments(geoBorde, borde));
      return l;
    });
    const lHuevos = rotulo(tl, '12 huevos', -4.9, 3.35, { prio: 2 });
    const lHojas = rotulo(tl, '500 hojas', 4.9, 3.35, { prio: 2 });
    const lMol = rotulo(tl, '6,022 × 10²³ partículas en cada una', 0, 2.15, { prio: 2, extra: COLOR_FUERTE });

    // un mol: las 6 muestras, con volúmenes a escala entre sí
    const lados = MUESTRAS.map((m) => Math.cbrt(volumenMolar(m)) * ESCALA);
    const hueco = 0.72;
    let x = -(lados.reduce((a, l) => a + l, 0) + hueco * (lados.length - 1)) / 2;
    let elegida = null;
    const PISO = -2.5;
    tl.caja(15, 0.2, 2.4, tl.mat({ color: '#C9D1DE', roughness: 0.8 }), 0, PISO - 0.12, 0);
    const muestras = MUESTRAS.map((m, i) => {
      const lado = lados[i], cx = x + lado / 2; x += lado + hueco;
      const g = cubo(tl, m, tl.raiz); g.position.set(cx, PISO, 0); g.scale.setScalar(lado);
      const l = rotulo(tl, CORTOS[m.f], cx, PISO - 0.6, { prio: 1 });
      clics.agregar(g, { nombre: `1 mol de ${m.n.toLowerCase()}`, punto: null, alClic: () => { elegida = elegida === m.f ? null : m.f; } });
      return { ...m, g, l, lado, x: cx };
    });

    const rep = reproductor({ pasos: [{ t: 'Una docena', dur: 3 }, { t: 'Una resma', dur: 3 }, { t: 'Un mol', dur: 4 }], accion: { texto: 'Contar', icono: IC.play } });
    const estado = h('p', { class: 'nota-estado', role: 'status' });
    zona.append(
      texto('Una <b>docena</b> son 12 cosas, una <b>resma</b> son 500 hojas y un <b>mol</b> son <b>6,022 × 10²³</b> partículas. Es una forma de contar.'),
      h('div', { 'data-dock': '' }, rep), estado,
      texto('Contando mil millones de partículas por segundo, un mol tomaría unos <b>19 millones de años</b>.'),
      texto('Los cubos tienen volúmenes aproximados a temperatura ambiente. Toque uno.', 'suave'));
    fin.decir('Apriete <b>Contar</b>. Después toque un cubo para ver su masa y su volumen.');
    let listo = false;
    app.extra.vida = { parte: 'docena', t: () => rep.estado().t, elegida: () => elegida, mol: () => 1, gramos: () => (elegida ? masaMolar(elegida) : null), particulas: () => particulasDeMol(1) };

    return {
      dir: v3(0, 0.12, 1),
      caja: () => cajaDe(-7.3, -3.9, 7.3, 3.5),
      alPasar: (ray) => clics.alPasar(ray),
      alTocar: (ray) => clics.alTocar(ray),
      actualizar(dt, ahora) {
        const e = rep.actualizar(Math.min(dt, 1 / 20));
        const cuantos = e.nuevo || e.paso > 0 ? 12 : Math.min(12, Math.floor(e.k * 14) + 1);
        huevos.forEach((o, i) => { o.visible = i < cuantos; });
        escribir(tl, lHuevos, `${cuantos} huevos`);
        const nHojas = e.paso === 0 ? 0 : e.paso === 1 ? Math.min(16, Math.ceil(e.k * 20)) : 16;
        hojas.forEach((l, i) => { l.visible = i < nHojas; });
        lHojas.visible = nHojas > 0;
        const q = e.paso === 2 ? enTramo(e.k, 0, 0.5) : 0;
        lMol.visible = q > 0.5;
        muestras.forEach((m) => {
          m.g.visible = q > 0.01;
          const sel = elegida === m.f;
          m.g.position.y = PISO + (sel ? 0.32 : 0);
          m.g.scale.setScalar(m.lado * Math.max(0.001, q));
          m.l.visible = q > 0.5;
          escribir(tl, m.l, sel ? `${CORTOS[m.f]}\n${cifra(masaMolar(m.f))} g · ${cifra(volumenMolar(m), 1)} cm³\n${m.que}` : CORTOS[m.f]);
          m.l.position.y = PISO - (sel ? 0.92 : 0.6);
          m.l.userData.prio = sel ? 3 : 1;
        });
        ponerTexto(estado, elegida ? `${muestras.find((m) => m.f === elegida).n}: 1 mol son ${cifra(masaMolar(elegida))} g, unos ${cifra(volumenMolar(muestras.find((m) => m.f === elegida)), 1)} cm³ y ${cientifica(particulasDeMol(1))} ${muestras.find((m) => m.f === elegida).que}.`
          : e.nuevo ? 'Todo listo para contar.' : e.fin ? 'Mismo número de partículas, distinta masa y distinto volumen.' : 'Contando…');
        estado.hidden = false;
        if (e.fin && !listo) { listo = true; fin.preguntar('misma'); }
        if (!e.fin) listo = false;
        clics.actualizar(dt, ahora);
      },
      salir() { clics.limpiar(); },
    };
  };
}

function convertir(app, fin) {
  return (tl, zona) => {
    let m = MUESTRAS[1], n = 1, contar = false, yaSolto = false;
    const Y = -1.0;
    const bal = estacion(tl, -5, Y, 'Balanza', { ancho: 3, bajo: true });
    const mol = estacion(tl, 0, Y, 'Cantidad', { ancho: 3, bajo: true });
    const part = estacion(tl, 5, Y, 'Partículas', { ancho: 3, bajo: true });
    // cubo en la balanza
    const cubos = MUESTRAS.map((x) => { const g = cubo(tl, x, tl.raiz); g.position.set(-5, Y + 0.08, 0); return g; });
    // frasco: el nivel marca cuántos mol hay (lleno = 3 mol)
    const frasco = vaso(tl, 0, Y + 0.08, 0.75, 2.2);
    // contador: puntitos en una caja, más puntos = más partículas
    tl.caja(2.2, 2.2, 0.12, tl.mat({ color: '#EAF0F8', roughness: 0.9 }), 5, Y + 1.2, -0.6);
    const puntos = nube(tl, 60, tl.mat({ color: '#2563D9', roughness: 0.35 }));

    flecha(tl, [-3.4, -0.45, 0], [-1.6, -0.45, 0], { doble: true });
    flecha(tl, [1.6, -0.45, 0], [3.4, -0.45, 0], { doble: true });
    rotulo(tl, '← × masa molar\n÷ masa molar →', -2.5, 0.35, { alto: 0.94 });
    rotulo(tl, '× Nₐ →\n← ÷ Nₐ', 2.5, 0.35, { alto: 0.94 });
    const titulo = rotulo(tl, ' ', 0, 2.75, { prio: 2, extra: COLOR_FUERTE });
    const frase = rotulo(tl, ' ', 0, -2.95, { prio: 2 });

    const car = carrusel(app, {
      etiqueta: 'Sustancia', valor: m.f, unidad: 'muestras', alCambiar: (id) => { m = MUESTRAS.find((x) => x.f === id); pintar(); },
      items: MUESTRAS.map((x) => ({ id: x.f, t: CORTOS[x.f], sub: `${cifra(masaMolar(x.f))} g/mol`, mini: miniAtomos(Object.entries(leerFormula(x.f)).flatMap(([s, c]) => Array(Math.min(2, c)).fill(s)).slice(0, 5)) })),
    });
    const desliza = deslizador({ etiqueta: 'Mol', min: 0, max: 3, paso: 0.1, valor: n, texto: (v) => (Math.abs(v * 10 - Math.round(v * 10)) < 1e-9 ? cifra(v, 1) : molTxt(v)), alCambiar: (v) => { n = v; pintar(); },
      alSoltar: () => { if (!yaSolto) { yaSolto = true; fin.preguntar('gramos'); } } });
    const sw = interruptor('Contar átomos', false, (v) => { contar = v; pintar(); if (v) fin.preguntar('atomos'); });
    const estado = h('p', { class: 'nota-estado', role: 'status' });
    // los dos cálculos de las flechas de la balanza, escritos con la notación que eligió el profesor (Ajustes)
    const bGramos = bloqueCalculo(null), bMol = bloqueCalculo(null);
    // «Editar datos»: los mol exactos (hasta 3 decimales) con el mismo cálculo de masa molar de la escena
    const editar = edicionLibre(app, {
      clave: 'estequiometria/mol', titulo: 'Editar datos: los mol',
      campos: [{ id: 'mol', etiqueta: 'Cantidad de sustancia', unidad: 'mol', min: 0, max: 3, decimales: 3 }],
      valores: () => ({ mol: n }),
      aplicar: (v) => { n = v.mol; desliza.poner(n); pintar(); },
      resultados: (v) => {
        const M = masaMolar(m.f), g = masaDeMol(v.mol, m.f);
        return { bloques: [{ expr: producto(D(molTxt(v.mol), 'mol'), D(M, 'g/mol')), d: 2, titulo: 'De mol a gramos' }, { expr: cociente(D(g, 'g'), D(M, 'g/mol')), d: 2, titulo: 'De gramos a mol' }],
          texto: `${molCorto(v.mol)} mol de ${m.n.toLowerCase()} (${txFormula(m.f)}) son ${cifra(g)} g.` };
      },
    });
    zona.append(
      texto('Para pasar de <b>mol</b> a <b>gramos</b> se multiplica por la <b>masa molar</b>; a <b>partículas</b>, por el número de Avogadro (<b>N<sub>A</sub> = 6,022 × 10²³</b>).'),
      h('div', { 'data-dock': '' }, car), desliza, h('div', { 'data-dock': '' }, sw), editar, estado,
      seccion('El cálculo', bGramos, bMol),
      h('details', { class: 'fe-mas', 'data-quedar': '' }, h('summary', {}, 'Saber más'), texto('El valor exacto de Avogadro es 6,02214076 × 10²³. Aquí se usa 6,022 × 10²³, como en el colegio.', 'suave')));

    function pintar() {
      const g = masaDeMol(n, m.f), N = particulasDeMol(n);
      cubos.forEach((c, i) => {
        const x = MUESTRAS[i];
        c.visible = x === m && n > 0;
        if (c.visible) c.scale.setScalar(Math.cbrt(n * volumenMolar(x)) * ESCALA_BALANZA);
      });
      frasco.liquido(n / 3, '#8CC4F0', 0.5);
      const np = Math.round(n * 20);
      puntos.poner((i) => (i < np ? [5 + (azar(i, 1) - 0.5) * 1.8, Y + 0.3 + azar(i, 2) * 1.8, (azar(i, 3) - 0.5) * 0.7, 0.09] : null));
      bal.poner(`${cifra(g)} g`);
      mol.poner(`${cifra(n, 3)} mol`);
      const total = contarAtomos(m.f);
      part.poner(contar ? cientifica(atomosDeMol(n, m.f)) : cientifica(N), contar ? 'Átomos' : mayus(m.que));
      escribir(tl, titulo, `${m.n}: ${cifra(masaMolar(m.f))} g por cada mol`);
      frase.visible = contar;
      escribir(tl, frase, `${molCorto(n)} mol de ${m.que} = ${molCorto(n * total)} mol de átomos${total > 1 ? ` (${unir(atomosTexto(m.f, n))})` : ''}`);
      const M = masaMolar(m.f);
      ponerCalculo(bGramos, producto(D(molTxt(n), 'mol'), D(M, 'g/mol')), { d: 2, titulo: 'De mol a gramos' });
      ponerCalculo(bMol, cociente(D(g, 'g'), D(M, 'g/mol')), { d: 2, titulo: 'De gramos a mol' });
      ponerTexto(estado, `${molCorto(n)} mol de ${m.n.toLowerCase()} (${txFormula(m.f)}) son ${cifra(g)} g y ${cientifica(N)} ${m.que}.`);
      estado.hidden = false;
    }
    pintar();
    fin.decir('Cambie la sustancia o los <b>mol</b> y mire cómo cambian los gramos y las partículas.');
    app.extra.vida = { parte: 'convertir', t: () => 0, elegida: () => m.f, mol: () => n, gramos: () => masaDeMol(n, m.f), particulas: () => particulasDeMol(n), contar: () => contar };

    return {
      dir: v3(0, 0.12, 1),
      caja: () => cajaDe(-7, -3.4, 7, 3.2),
    };
  };
}

export function escenaMol(app, grupo) {
  app.limitarGiro(v3(0, 0.12, 1), 45);
  const fin = cierre(app, 'estequiometria/mol', [
    { id: 'misma', q: 'Un mol de cobre y un mol de azúcar, ¿qué tienen igual?', op: ['La cantidad de partículas', 'La masa', 'El volumen'], ok: 0,
      si: 'Los dos tienen 6,022 × 10²³ partículas; la masa y el volumen son distintos.', no: 'Compare el tamaño de los cubos y sus masas. ¿Qué número se repite en todos?' },
    { id: 'gramos', q: '¿Cuántos mol hay en 36 g de agua?', op: ['Cerca de 2 mol (1,998)', '36 mol', 'Medio mol'], ok: 0,
      si: '36 g ÷ 18,02 g/mol = 1,998 mol.', no: 'Divida los gramos por la masa molar del agua (18,02 g/mol).' },
    { id: 'atomos', q: 'En 1 mol de agua, ¿cuántos mol de átomos de H hay?', op: ['2 mol', '1 mol', '18 mol'], ok: 0,
      si: 'Cada molécula H₂O tiene 2 átomos de H.', no: 'Mire la fórmula H₂O: el número pequeño dice cuántos átomos de H hay en cada molécula.' },
  ]);
  const esc = conPartes(app, grupo, [['docena', 'Docena química', docena(app, fin)], ['convertir', 'Convertir', convertir(app, fin)]], { titulo: 'El mol' });
  return { ...esc, salir() { esc.salir(); fin.quitar(); } };
}
