// OA 15 · La Tierra y los seres vivos: los mismos elementos, en proporciones distintas.
// Barras pareadas (porcentaje en masa): el ser humano, siempre a la izquierda, y al lado lo que se elige: la corteza, el agua o el aire.
// 1.4.1: a cada lado del gráfico, sobre su propio pedestal y sin tocarlo, están la persona (mujer u hombre) y un trozo de lo que se
// compara (tierra_piezas.js). En un celular vertical los dos pedestales van arriba del gráfico.
// Las cifras van siempre encima de su barra. Si las de una pareja quedan a la misma altura, la de la barra más alta sube un renglón.
import * as THREE from 'three';
import { h, segmentado, botonFigura } from '../../ui.js';
import { texto } from '../comun.js';
import { pareja } from '../../personas.js';
import { crearPaisaje, terreno, bloque, unir } from '../../paisaje.js';
import { corteza, mar, cielo, pedestal, PEDESTAL, ANCHO as LARGO_PIEZA, FONDO, ALTO as ALTO_PIEZA } from './tierra_piezas.js';
import { cierre, cajaDe, v3, esAlta, esBaja, altaLibre, porForma } from './taller.js';
import { montar, atomo, enTramo } from './reac_comun.js';
import { rotulo, escribir } from './estequio_comun.js';
import { ELEMENTOS_BARRA, COMPOSICION, valorBarra } from './atomos_datos.js';
import { sonido } from '../../sonido.js';
import { pisa } from '../../letreros_calc.js';

const COLOR = { corteza: '#8A5A2E', oceano: '#1F5FB0', aire: '#4C7586', cuerpo: '#B8343A' };
const LUGARES = [['corteza', 'Corteza'], ['oceano', 'Agua'], ['aire', 'Aire']];
const NOMBRE = { corteza: 'Corteza terrestre', oceano: 'Agua del océano', aire: 'Aire' };
const IDEA = {
  corteza: 'En la corteza abundan el <b>oxígeno</b>, el <b>silicio</b> y los metales: forman rocas y minerales. Hay muy poco carbono.',
  oceano: 'El agua del océano es casi toda <b>H₂O</b>: oxígeno e hidrógeno. Lo que falta para llegar a 100 son las sales disueltas.',
  aire: 'El aire es sobre todo <b>N₂</b> y <b>O₂</b>. El carbono está como CO₂, en muy poca cantidad.',
};
export const cifraPct = (v) => (v === 0 ? '0 %' : v < 0.1 ? '<0,1 %' : `${v < 10 ? v.toFixed(1).replace('.', ',') : Math.round(v)} %`);
// en un celular las cifras y el eje van sin el signo: lo dice el título («% en masa»), y así caben con letra de 12 px o más
export const cifraCorta = (v) => cifraPct(v).replace(' %', '');
// lo que se pueden agrandar las cifras y los rótulos de esta escena (lo normal es 1,9 veces): en un celular la cámara queda lejos, y con
// «Leer» abierto, más. Los rótulos no pasan de lo que ya usa el Modo docente ahí
const AGRANDA_CIFRA = 3.4, AGRANDA_ROTULO = 2.8;
const CORRIDO = 0.5; // «Ser humano», en un celular acostado: así la letra grande del Modo docente cabe sin saltar sobre los átomos
const BASE = -2.5, ALTO = 5.4, TOPE = 90, PASO = 2.2, ANCHO = 0.85, DESV = 0.5, ALTO_CIFRA = 0.42, PISO = 0.34, MARCAS = [0, 20, 40, 60, 80];
const X_EJE = -10.3, NOMBRE_ELEMENTO = { O: 'Oxígeno', C: 'Carbono', H: 'Hidrógeno', N: 'Nitrógeno', Si: 'Silicio', Al: 'Aluminio', Fe: 'Hierro', Ca: 'Calcio' };
export const alturaBarra = (v) => (v <= 0 ? 0.001 : Math.max(0.04, (v / TOPE) * ALTO));
// PISO: la cifra de una barra casi vacía no se apoya en la base clara, queda sobre el fondo y así contrasta en todos los temas
const sobreBarra = (h, alto) => BASE + Math.max(h + 0.08, PISO) + alto / 2;

/**
 * Dónde van las dos cifras de una pareja: encima de su barra. alto: alto que ocupa una cifra; anchos: lo que miden; separa: distancia
 * entre las dos. Si se pisan, la de la barra más alta sube lo justo para dejar libre a la otra.
 * juntas (celular, donde no caben una al lado de la otra): si una barra es baja, las dos van centradas sobre la más alta, la
 * del ser humano arriba (apilar: así, siempre). Devuelve { y: [izquierda, derecha], dx: [izquierda, derecha] }, con dx desde el centro
 * de la pareja
 */
export function lugarCifras([a, b], { alto = ALTO_CIFRA, anchos = [1, 1], separa = 2 * DESV, juntas = false, apilar = false } = {}) {
  const sobre = (h) => sobreBarra(h, alto), y = [sobre(a), sobre(b)], falta = alto - Math.abs(y[0] - y[1]);
  if (juntas && (apilar || Math.min(a, b) < alto * 1.5 || falta > 0)) return { y: [sobre(Math.max(a, b)) + alto, sobre(Math.max(a, b))], dx: [0, 0] };
  if (falta > 0 && separa < (anchos[0] + anchos[1]) / 2) y[a > b ? 0 : 1] += falta;
  // un texto ancho al lado de una barra más alta se corre hacia afuera, lo justo para no taparla
  const corre = (i, otra) => (otra > y[i] - alto / 2 - BASE ? Math.max(0, anchos[i] / 2 - (separa - ANCHO / 2)) : 0);
  return { y, dx: [-separa / 2 - corre(0, b), separa / 2 + corre(1, a)] };
}
/**
 * Las cifras de todas las parejas a la vez: si en un celular una alcanza a la de la pareja de al lado, las dos suyas se ponen una sobre
 * otra, encima de su barra más alta. Y si todavía alguna toca a otra (en Modo docente la letra es más grande), se reparten de izquierda
 * a derecha: cada una sobre su barra o, si ahí toca a otra, un renglón más arriba. Sin esto una de las dos se apagaba.
 * parejas: [{ x, altos, anchos }]
 */
export function lugaresCifras(parejas, { alto = ALTO_CIFRA, juntas = false } = {}) {
  const L = parejas.map((p) => lugarCifras(p.altos, { alto, anchos: p.anchos, juntas }));
  const caja = (n, i) => ({ x: parejas[n].x + L[n].dx[i] - parejas[n].anchos[i] / 2, y: L[n].y[i] - alto / 2, w: parejas[n].anchos[i], h: alto });
  const seTocan = (n) => [0, 1].some((i) => [0, 1].some((j) => pisa(caja(n, i), caja(n + 1, j), 0.08)));
  if (juntas) for (let n = 0; n < L.length - 1; n++) if (seTocan(n)) {
    // se apila la que todavía no lo está; la de la barra más alta, primero
    const suelta = [n, n + 1].filter((k) => L[k].dx[0] !== L[k].dx[1]).sort((p, q) => Math.max(...parejas[q].altos) - Math.max(...parejas[p].altos));
    for (const k of suelta) { L[k] = lugarCifras(parejas[k].altos, { alto, anchos: parejas[k].anchos, juntas, apilar: true }); if (!seTocan(n)) break; }
  }
  if (!L.some((l, n) => n < L.length - 1 && seTocan(n))) return L;
  const listas = [];
  parejas.forEach((p, n) => [0, 1].forEach((i) => {
    if (L[n].dx[0] !== L[n].dx[1]) L[n].y[i] = sobreBarra(p.altos[i], alto);
    for (let choca; (choca = listas.find((c) => pisa(caja(n, i), c, 0.1)));) L[n].y[i] = choca.y + alto * 1.5;
    listas.push(caja(n, i));
  }));
  return L;
}
// los pedestales: [lugar en ancho, lugar en vertical]. De lado, fuera del gráfico; en un celular vertical, arriba de él
const LADO = { persona: [[-13.75, BASE, 0], [-5.6, 11.2, 0]], pieza: [[13, BASE, 0], [5.4, 11.2, 0]] };
const ESTIRA = 1.75; // en vertical sobra alto: las barras crecen más, todas por igual, y el eje con ellas

/* ---------- las barras de un color, con canto, en una sola malla ---------- */
// subir(i, alto): corre las puntas de la barra i, así el bisel no se deforma al crecer
function barras(K, padre, m, xs) {
  const una = bloque(ANCHO, 1, ANCHO, 0.05), n = una.attributes.position.count, y0 = Array.from({ length: n }, (_, i) => una.attributes.position.getY(i));
  const o = K.malla(unir(xs.map((x) => ({ geo: una.clone(), tono: '#FFFFFF', en: [x, 0, 0] }))), { en: [0, BASE, 0], material: m, padre }), P = o.geometry.attributes.position, altos = xs.map(() => null);
  una.dispose();
  const cajas = xs.map((x) => ({ en: o, caja: new THREE.Box3(new THREE.Vector3(x - ANCHO / 2, 0, -ANCHO / 2), new THREE.Vector3(x + ANCHO / 2, 0, ANCHO / 2)) }));
  return {
    malla: o, cajas, // cajas: lo que cada barra tapa de lo que le queda detrás (letreros.js)
    subir(i, alto) {
      cajas[i].caja.max.y = alto;
      if (altos[i] !== null && Math.abs(alto - altos[i]) < 1e-4) return;
      altos[i] = alto; const k = Math.min(1, alto / 0.16);
      y0.forEach((v, j) => P.setY(i * n + j, v > 0 ? alto - (0.5 - v) * k : (0.5 + v) * k));
      P.needsUpdate = true; o.geometry.boundingBox = o.geometry.boundingSphere = null; // al tocar se vuelven a medir
    },
  };
}

// una cifra del gráfico: no es un letrero que se corra, solo se agranda si queda chica
const esCifra = (s) => { s.userData.letrero = false; s.userData.minPx = 23; s.userData.agranda = AGRANDA_CIFRA; return s; };

export function escenaTierra(app, grupo) {
  let apretado = false; // celular acostado con «Leer» abierto (ver medirPantalla)
  const DIR = [0, 0.12, 1], caja = () => (esAlta(app) ? cajaDe(-11.4, -4.9, 10.6, 18.2) : apretado ? cajaDe(-15.3, -6, 15.5, 6.1) : cajaDe(-15.3, -4.5, 15.5, 4.6)), tl = montar(app, grupo, caja(), DIR, 35);
  const K = crearPaisaje(app);
  const fin = cierre(app, 'vida/tierra', [
    { id: 'oxigeno', q: '¿Qué elemento es muy abundante en la corteza y también en el ser humano?', op: ['El oxígeno', 'El carbono', 'El silicio'], ok: 0,
      si: 'Está en el agua, en las rocas y en casi todas las moléculas de los seres vivos.', no: 'Compare las dos barras de cada elemento: ¿cuál es alta en las dos?' },
    { id: 'carbono', q: 'El carbono es cerca del 18 % del cuerpo. ¿Cuánto hay en la corteza?', op: ['Muy poco, menos de 0,1 %', 'Lo mismo que en el cuerpo', 'Más de la mitad'], ok: 0,
      si: 'Los seres vivos concentran el carbono: lo sacan del aire y se lo pasan unos a otros.', no: 'Elija “Corteza” y mire la barra café del carbono (la de la derecha).' },
  ], { unaVez: true });

  const mats = { cuerpo: tl.mat({ color: COLOR.cuerpo, roughness: 0.5 }), lugar: tl.mat({ color: COLOR.corteza, roughness: 0.5 }) };
  // la base del gráfico, sola; eje vertical cada 20 % y líneas de guía tenues
  K.malla(terreno({ ancho: 21, fondo: 1.9, radio: 0.4, bisel: 0.05, celda: 4, xs: [-10.4, 10.4], zs: [-0.85, 0.85], relieve: () => BASE - 0.002, tono: '#C3C8D1', capas: [[BASE - 0.16, '#8E97A6']] }), { en: [0.05, 0, -0.2], material: K.suelo(), padre: tl.raiz }).raycast = () => {};
  const matGuia = tl.mat({ color: '#8C9BB8', transparent: true, opacity: 0.35, roughness: 1 });
  const eje = new THREE.Group(); eje.position.y = BASE; tl.raiz.add(eje); // el eje y sus guías se estiran juntos
  tl.caja(0.04, ALTO + 0.1, 0.04, tl.mat({ color: '#5B667A' }), X_EJE, (ALTO + 0.1) / 2, -0.55, eje);
  const guias = [], marcas = [];
  MARCAS.forEach((m) => {
    const y = BASE + (m / TOPE) * ALTO;
    if (m) guias.push({ geo: new THREE.BoxGeometry(10.2 - X_EJE, 0.015, 0.02), tono: '#FFFFFF', en: [(10.2 + X_EJE) / 2, y - BASE, -0.55] });
    // las marcas del eje no son letreros que se corran: quedan siempre junto a su línea (solo se agrandan si son muy chicas)
    const mk = rotulo(tl, `${m} %`, X_EJE - 0.12, y, { alto: 0.34, lado: 'der', z: 0 });
    marcas.push([mk, y - BASE, m]);
  });
  tl.malla(tl.guardar(unir(guias)), matGuia, 0, 0, 0, eje);
  // las barras: el ser humano a la izquierda de cada pareja y lo que se compara a la derecha
  const enX = ELEMENTOS_BARRA.map((_, i) => (i - 4) * PASO), dosBarras = [barras(K, tl.raiz, mats.cuerpo, enX.map((x) => x - DESV)), barras(K, tl.raiz, mats.lugar, enX.map((x) => x + DESV))];
  const pies = []; // el elemento de cada pareja, bajo sus barras
  const columnas = ELEMENTOS_BARRA.map((el, i) => {
    const x = enX[i];
    if (el === 'otros') pies.push(rotulo(tl, 'otros', x, BASE - 0.75, { prio: 2 }));
    else { const at = atomo(el, 0.42); at.position.set(x, BASE - 0.75, 0.72); tl.raiz.add(at); pies.push(at); }
    const cifra = (dx, color) => { const s = rotulo(tl, ' ', x + dx, 0, { alto: ALTO_CIFRA, prio: 2, z: ANCHO / 2 + 0.05, extra: { color: '#FFFFFF', fondo: color, borde: color } }); return esCifra(s); };
    return { el, x, cifras: [cifra(-DESV, COLOR.cuerpo), cifra(DESV, COLOR.corteza)], de: [0, 0], ahora: [0, 0] };
  });
  const titulo = rotulo(tl, ' ', 0, 4.05, { prio: 3 });
  titulo.userData.agranda = AGRANDA_ROTULO; pies[pies.length - 1].userData.agranda = AGRANDA_CIFRA; // «otros»

  // a los lados: la persona y un trozo de lo que se compara, cada uno en su pedestal, con su nombre abajo
  let lugar = 'corteza';
  const lados = {}, nombres = {}, pedestales = [], GIRO = -0.32;
  for (const [k, color] of [['persona', COLOR.cuerpo], ['pieza', COLOR.corteza]]) {
    const g = lados[k] = new THREE.Group(); tl.raiz.add(g); const base = K.malla(pedestal(k === 'persona'), { padre: g }); base.rotation.y = k === 'pieza' ? GIRO : 0; pedestales.push(base);
    nombres[k] = rotulo(tl, ' ', 0, -0.95, { prio: 3, z: 1.6, padre: g, extra: { color: '#FFFFFF', fondo: color, borde: color } });
    nombres[k].userData.agranda = AGRANDA_ROTULO;
  }
  escribir(tl, nombres.persona, 'Ser humano\n(barra izquierda)');
  const quien = pareja(K, { alto: 5.2 }); quien.g.position.y = PEDESTAL; lados.persona.add(quien.g);
  const piezas = { corteza: new THREE.Group(), oceano: mar(K).g, aire: cielo(K).g }; K.malla(corteza(), { padre: piezas.corteza });
  for (const g of Object.values(piezas)) { g.position.y = PEDESTAL; g.rotation.y = GIRO; g.visible = false; lados.pieza.add(g); }
  lados.persona.rotation.y = 0.12;
  // barras, pedestales, persona y trozo de planeta son macizos: mirando de lado o desde atrás tapan las cifras y los nombres de atrás
  const cajaPieza = { en: piezas.corteza, caja: new THREE.Box3(v3(-LARGO_PIEZA / 2, 0, -FONDO / 2), v3(LARGO_PIEZA / 2, ALTO_PIEZA, FONDO / 2)) };
  const macizos = [...dosBarras.flatMap((b) => b.cajas), ...pedestales, quien.g, cajaPieza];
  app.letreros.solidos = () => { cajaPieza.en = piezas[lugar]; return macizos; };

  // en un celular vertical los pedestales suben y el gráfico queda abajo, con todo el ancho para sus cifras
  let alta = false, estira = 1;
  const repartir = porForma(app, [[titulo, [0, 4.05], [0, 17.7]]], () => app.encuadrarLibre(caja(), v3(...DIR)), (v) => {
    alta = v; estira = v ? ESTIRA : 1; eje.scale.y = estira; marcas.forEach(([m, y]) => { m.position.y = BASE + y * estira; });
    for (const k in lados) lados[k].position.set(...LADO[k][v ? 1 : 0]);
    apretado = false; for (const k in nombres) nombres[k].position.set(k === 'persona' && !v && esBaja(app) ? CORRIDO : 0, v ? -1.35 : -0.95, 1.6);
  }); repartir();

  // celular: no caben dos cifras una al lado de la otra. Van una sobre otra y sin el signo, y los átomos de abajo crecen para que se
  // lea su símbolo (con «Leer» abierto en vertical, más: ahí la cámara queda más lejos)
  let juntas = null, radioPie = 0;
  const ponerMarcas = () => marcas.forEach(([s, , m]) => { escribir(tl, s, juntas ? `${m} ` : `${m} % `); esCifra(s); }); // con 15 de mínimo quedaban en 9 px
  const ponerCifras = () => columnas.forEach((c) => c.cifras.forEach((s, i) => { escribir(tl, s, (juntas ? cifraCorta : cifraPct)(valorBarra(i ? lugar : 'cuerpo', c.el))); esCifra(s); }));
  const medirPantalla = () => {
    const j = alta || esBaja(app), r = alta ? (altaLibre(app) ? 0.62 : 0.78) : j ? 0.6 : 0.42;
    if (r !== radioPie) { radioPie = r; pies.forEach((p) => { p.position.y = BASE - (alta ? 0.5 + r : j ? 0.85 : 0.75); if (!p.isSprite) p.scale.setScalar(r); else p.position.x = enX[enX.length - 1] + (alta ? 0.5 : 0); }); }
    if (j !== juntas) { juntas = j; ponerMarcas(); ponerCifras(); if (!alta) nombres.persona.position.x = j ? CORRIDO : 0; }
    // acostado y con «Leer» abierto, los nombres quedan más anchos que su pedestal y caerían sobre los átomos de al lado: pasan bajo la
    // fila de átomos (ahí el alto sobra), y el título sube para dejarle lugar a las cifras apiladas
    const a = !alta && j && !!app.libreCfg && app.libreCfg.ancho < 620;
    if (a !== apretado) {
      apretado = a; app.cambiarEncuadre(caja());
      if (!alta) { titulo.position.y = a ? 5.6 : 4.05; nombres.persona.position.set(a ? 1.3 : j ? CORRIDO : 0, a ? -2.5 : -0.95, 1.6); nombres.pieza.position.set(a ? -1.2 : 0, a ? -2.5 : -0.95, 1.6); }
    }
  };

  let t = 0, listo = false, ladoMarcas = 1;
  const idea = h('p', { class: 'ptxt', html: IDEA.corteza });
  app.panel.append(
    texto('¿De qué elementos están hechos el planeta y nuestro cuerpo? Porcentaje <b>en masa</b>: de cada 100 g, cuántos son de ese elemento.'),
    h('div', { 'data-dock': '' }, h('span', { class: 'dk-t' }, 'Ser humano y…'), segmentado(LUGARES, lugar, (v) => poner(v))),
    idea,
    texto('En el ser humano, <b>O, C, H y N</b> suman cerca del 96 %: son los principales <b>bioelementos</b>. Cifras redondeadas.', 'suave'),
    texto('Toque una barra para leer sus dos cifras.', 'suave'));

  botonFigura(app, quien.quien(), (v) => { quien.poner(v); app.despertar(400); });

  function poner(v) {
    lugar = v; t = 0; listo = false; medirPantalla();
    columnas.forEach((c) => { c.de = [...c.ahora]; });
    mats.lugar.color.set(COLOR[v]);
    Object.entries(piezas).forEach(([k, g]) => { g.visible = k === v; });
    const extra = { color: '#FFFFFF', fondo: COLOR[v], borde: COLOR[v] };
    for (const s of [nombres.pieza, ...columnas.map((c) => c.cifras[1])]) { s.userData.extra = extra; s.userData.texto = null; }
    escribir(tl, nombres.pieza, `${NOMBRE[v]}\n(barra derecha)`);
    ponerCifras();
    escribir(tl, titulo, `Ser humano y ${NOMBRE[v].toLowerCase()}: % en masa`);
    idea.innerHTML = IDEA[v];
    fin.decir(`El <b>ser humano</b> y ${{ corteza: 'la <b>corteza terrestre</b>', oceano: 'el <b>agua del océano</b>', aire: 'el <b>aire</b>' }[v]}: ¿qué elementos se repiten?`);
    if (app.despertar) app.despertar(1500);
  }
  poner(lugar);
  app.extra.vida = { lugar: () => lugar, valor: (el) => valorBarra(lugar, el), listo: () => listo, quien: quien.quien, pasoBarras: PASO };
  app.ambiente.usar(); // la superficie del agua

  return {
    actualizar(dt) {
      repartir(); medirPantalla();
      // mirando desde atrás, las marcas del eje pasan al otro lado de su línea: siempre hacia afuera del gráfico
      const lado = app.camera.position.z < tl.raiz.position.z ? 0 : 1;
      if (lado !== ladoMarcas) { ladoMarcas = lado; marcas.forEach(([m]) => { m.center.x = lado; if (m.userData.lt) m.userData.lt.centro.x = lado; }); }
      t += Math.min(dt, 1 / 20);
      const k = enTramo(t, 0, 0.9);
      let alto = 0;
      const parejas = columnas.map((c, n) => {
        const metas = [valorBarra('cuerpo', c.el), valorBarra(lugar, c.el)];
        const altos = metas.map((v, i) => { c.ahora[i] = c.de[i] + (v - c.de[i]) * k; return alturaBarra(c.ahora[i]) * estira; });
        dosBarras.forEach((m, i) => m.subir(n, altos[i]));
        // el tamaño que la cifra tiene de verdad ahora (de lejos se agranda para poder leerse), así nunca se pisan
        alto = Math.max(alto, ...c.cifras.map((s) => s.scale.y * 0.92));
        return { x: c.x, altos, anchos: c.cifras.map((s) => s.scale.x) };
      });
      lugaresCifras(parejas, { alto, juntas }).forEach((l, n) => { const c = columnas[n]; c.cifras.forEach((s, i) => { s.position.x = c.x + l.dx[i]; s.position.y = l.y[i]; }); });
      if (!listo && t > 2.2) { listo = true; fin.preguntar(lugar === 'corteza' ? 'oxigeno' : 'carbono'); }
    },
    alTocar(ray) {
      const hit = ray.intersectObjects(dosBarras.map((m) => m.malla), false)[0];
      if (!hit) return false;
      const i = hit.object === dosBarras[0].malla ? 0 : 1, c = columnas[Math.max(0, Math.min(columnas.length - 1, Math.round((hit.point.x + (i ? -DESV : DESV)) / PASO) + 4))];
      sonido.tocar('nota', { x: columnas.indexOf(c) / Math.max(1, columnas.length - 1) });
      fin.decir(`<b>${c.el === 'otros' ? 'Otros elementos' : NOMBRE_ELEMENTO[c.el]}</b>: ${cifraPct(valorBarra('cuerpo', c.el))} del ser humano y ${cifraPct(valorBarra(lugar, c.el))} ${{ corteza: 'de la corteza', oceano: 'del agua del océano', aire: 'del aire' }[lugar]}.`);
      app.despertar(1200);
      return true;
    },
    caja,
    salir() { app.ambiente.soltar(); tl.salir(); K.dispose(); fin.quitar(); },
  };
}
