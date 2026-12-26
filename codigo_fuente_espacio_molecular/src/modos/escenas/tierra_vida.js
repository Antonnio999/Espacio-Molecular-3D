// OA 15 · La Tierra y los seres vivos: los mismos elementos, en proporciones distintas.
// Barras pareadas (porcentaje en masa) de la corteza, el océano o el aire junto a las del cuerpo humano.
// Fase 10B: eje vertical cada 20 % con guías, barras más separadas (PASO 2,2), cifras dentro de la barra (o encima si es baja) y
// sin choques (la más baja se esconde y se ve al tocar su barra), iconos 3D de contexto y una persona de proporciones correctas, sobre la grada de la derecha (ahí las barras son bajas).
import * as THREE from 'three';
import { h, segmentado } from '../../ui.js';
import { texto } from '../comun.js';
import { ponerPersona } from '../../personas.js';
import { crearPaisaje, nube, rocas, terreno, bloque, unir } from '../../paisaje.js';
import { cierre, cajaDe, v3, esAlta, porForma } from './taller.js';
import { montar, atomo, enTramo } from './reac_comun.js';
import { rotulo, escribir } from './estequio_comun.js';
import { ELEMENTOS_BARRA, COMPOSICION, valorBarra } from './atomos_datos.js';

const COLOR = { corteza: '#8A5A2E', oceano: '#1F5FB0', aire: '#4C7586', cuerpo: '#B8343A' };
const LUGARES = [['corteza', 'Corteza'], ['oceano', 'Océano'], ['aire', 'Aire']];
const IDEA = {
  corteza: 'En la corteza abundan el <b>oxígeno</b>, el <b>silicio</b> y los metales: forman rocas y minerales. Hay muy poco carbono.',
  oceano: 'El océano es sobre todo <b>agua</b>: oxígeno e hidrógeno. Lo que falta para llegar a 100 son las sales disueltas.',
  aire: 'El aire es sobre todo <b>N₂</b> y <b>O₂</b>. El carbono está como CO₂, en muy poca cantidad.',
};
export const cifraPct = (v) => (v === 0 ? '0 %' : v < 0.1 ? '<0,1 %' : `${v < 10 ? v.toFixed(1).replace('.', ',') : Math.round(v)} %`);
const BASE = -2.5, ALTO = 4.3, TOPE = 90, PASO = 2.2, ANCHO = 0.85, DESV = 0.5, ALTO_CIFRA = 0.42, MARCAS = [0, 20, 40, 60, 80];
const X_EJE = -10.3;
export const alturaBarra = (v) => (v <= 0 ? 0.001 : Math.max(0.04, (v / TOPE) * ALTO));

// Dónde va la cifra de una barra de alto `alto`: dentro (junto a la punta) si cabe y, si es baja, encima.
export function posicionCifra(alto) {
  const dentro = alto >= ALTO_CIFRA + 0.2;
  return { dentro, y: BASE + (dentro ? alto - ALTO_CIFRA / 2 - 0.03 : alto + ALTO_CIFRA / 2 + 0.06) };
}
// De dos cifras de la misma pareja que se pisan, cuál se esconde: la más baja. Devuelve 'izq', 'der' o null.
// a y b: { y, w } (centro y ancho en unidades de la escena); separacion: distancia horizontal entre sus centros.
export function cifraQueSobra(a, b, separacion) {
  const choca = Math.abs(a.y - b.y) < ALTO_CIFRA * 0.98 && separacion < (a.w + b.w) / 2;
  if (!choca) return null;
  return a.y <= b.y ? 'izq' : 'der';
}

/* ---------- iconos de contexto: roca, gota de océano, nube ---------- */
const GRADA = { x0: 1.3, x1: 10.3, y: -1.2, z: -2.15, fondo: 2.5 };
function iconoLugar(K, v) {
  const g = new THREE.Group();
  if (v === 'corteza') { K.malla(rocas(), { padre: g, escala: 2.1 }); K.sombras([[0, 0.02, 0, 2, 1.1]], g); }
  else if (v === 'oceano') {
    const perfil = new THREE.SplineCurve([[0, 0.02], [0.2, 0.035], [0.42, 0.13], [0.58, 0.34], [0.61, 0.56], [0.52, 0.8], [0.34, 1.04], [0.17, 1.26], [0.06, 1.42], [0, 1.5]].map(([x, y]) => new THREE.Vector2(x, y))).getPoints(36);
    perfil.forEach((p) => { p.x = Math.max(0, p.x); }); perfil[0].x = perfil[36].x = 0;
    const m = K.guardar(new THREE.MeshStandardMaterial({ color: '#2E86C8', transparent: true, opacity: 0.88, roughness: 0.08, envMapIntensity: 1.3 }));
    K.malla(new THREE.LatheGeometry(perfil, 40), { padre: g, escala: 2.1, material: m });
    K.malla(new THREE.LatheGeometry([[1.62, 0], [1.6, 0.03], [1.45, 0.06], [0, 0.07]].map(([x, y]) => new THREE.Vector2(x, y)), 40), { padre: g, material: m, escala: [1, 1, 0.62] }); // el charco donde se apoya
  } else { K.malla(nube(), { en: [0, 0.75, 0], escala: 0.86, padre: g }); K.sombras([[0, 0.02, 0, 1.9, 0.9]], g, 0.5); }
  return g;
}

/* ---------- las barras de un color, con canto, en una sola malla ---------- */
// subir(i, alto): corre las puntas de la barra i, así el bisel no se deforma al crecer
function barras(K, padre, m, xs) {
  const una = bloque(ANCHO, 1, ANCHO, 0.05), n = una.attributes.position.count, y0 = Array.from({ length: n }, (_, i) => una.attributes.position.getY(i));
  const o = K.malla(unir(xs.map((x) => ({ geo: una.clone(), tono: '#FFFFFF', en: [x, 0, 0] }))), { en: [0, BASE, 0], material: m, padre }), P = o.geometry.attributes.position, altos = xs.map(() => null);
  una.dispose();
  return {
    malla: o,
    subir(i, alto) {
      if (altos[i] !== null && Math.abs(alto - altos[i]) < 1e-4) return;
      altos[i] = alto; const k = Math.min(1, alto / 0.16);
      y0.forEach((v, j) => P.setY(i * n + j, v > 0 ? alto - (0.5 - v) * k : (0.5 + v) * k));
      P.needsUpdate = true; o.geometry.boundingBox = o.geometry.boundingSphere = null; // al tocar se vuelven a medir
    },
  };
}

export function escenaTierra(app, grupo) {
  const DIR = [0, 0.12, 1], caja = () => (esAlta(app) ? cajaDe(-11.4, -7.1, 10.6, 5.2) : cajaDe(-11.4, -4.7, 10.6, 4.1)), tl = montar(app, grupo, caja(), DIR, 35);
  const K = crearPaisaje(app);
  const fin = cierre(app, 'vida/tierra', [
    { id: 'oxigeno', q: '¿Qué elemento es muy abundante en la corteza y también en el ser humano?', op: ['El oxígeno', 'El carbono', 'El silicio'], ok: 0,
      si: 'Está en el agua, en las rocas y en casi todas las moléculas de los seres vivos.', no: 'Compare las dos barras de cada elemento: ¿cuál es alta en las dos?' },
    { id: 'carbono', q: 'El carbono es cerca del 18 % del cuerpo. ¿Cuánto hay en la corteza?', op: ['Muy poco, menos de 0,1 %', 'Lo mismo que en el cuerpo', 'Más de la mitad'], ok: 0,
      si: 'Los seres vivos concentran el carbono: lo sacan del aire y se lo pasan unos a otros.', no: 'Elija “Corteza” y mire la barra café del carbono.' },
  ], { unaVez: true });

  const mats = { cuerpo: tl.mat({ color: COLOR.cuerpo, roughness: 0.5 }), lugar: tl.mat({ color: COLOR.corteza, roughness: 0.5 }) };
  // una sola base para todo, con una grada atrás; eje vertical cada 20 % y líneas de guía tenues
  K.malla(terreno({ ancho: 21, fondo: 4.3, radio: 0.45, bisel: 0.05, celda: 4, xs: [-10.4, 10.4], zs: [-2.05, 2.05], relieve: () => BASE - 0.002, tono: '#B9BCC4', capas: [[BASE - 0.16, '#989DA8']] }), { en: [0.05, 0, -1.48], material: K.suelo(), padre: tl.raiz }).raycast = () => {};
  K.malla(unir([{ geo: bloque(GRADA.x1 - GRADA.x0, GRADA.y - BASE + 0.12, GRADA.fondo, 0.07), tono: '#C9CCD3', en: [(GRADA.x0 + GRADA.x1) / 2, (GRADA.y + BASE) / 2 - 0.06, GRADA.z] }]), { padre: tl.raiz }).raycast = () => {};
  const matGuia = tl.mat({ color: '#8C9BB8', transparent: true, opacity: 0.35, roughness: 1 });
  tl.caja(0.04, ALTO + 0.1, 0.04, tl.mat({ color: '#5B667A' }), X_EJE, BASE + (ALTO + 0.1) / 2, -0.55);
  const guias = [];
  MARCAS.forEach((m) => {
    const y = BASE + (m / TOPE) * ALTO;
    // de 40 % para arriba la guía llega hasta donde hay barras altas: más allá están la grada, el lugar y la persona
    if (m) { const fin_ = m < 40 ? 10 : GRADA.x0 - 0.15; guias.push({ geo: new THREE.BoxGeometry(fin_ - X_EJE, 0.015, 0.02), tono: '#FFFFFF', en: [(fin_ + X_EJE) / 2, y, -0.55] }); }
    // las marcas del eje no son letreros que se corran: quedan siempre junto a su línea (solo se agrandan si son muy chicas)
    const mk = rotulo(tl, `${m} %`, X_EJE - 0.12, y, { alto: 0.34, lado: 'der', z: 0 });
    mk.userData.letrero = false; mk.userData.minPx = 23; // con 15 quedaban en 9 px
  });
  tl.malla(tl.guardar(unir(guias)), matGuia);
  const enX = ELEMENTOS_BARRA.map((_, i) => (i - 4) * PASO), pareja = [barras(K, tl.raiz, mats.lugar, enX.map((x) => x - DESV)), barras(K, tl.raiz, mats.cuerpo, enX.map((x) => x + DESV))];
  const pies = []; // el elemento de cada pareja, bajo sus barras
  const columnas = ELEMENTOS_BARRA.map((el, i) => {
    const x = enX[i];
    if (el === 'otros') pies.push(rotulo(tl, 'otros', x, BASE - 0.6, { prio: 2 }));
    else { const at = atomo(el, 0.38); at.position.set(x, BASE - 0.6, 0.72); tl.raiz.add(at); pies.push(at); }
    const eL = rotulo(tl, ' ', x - DESV, 0, { alto: ALTO_CIFRA, prio: 2, z: ANCHO / 2 + 0.05, extra: { color: '#FFFFFF', fondo: COLOR.corteza, borde: COLOR.corteza } });
    const eC = rotulo(tl, ' ', x + DESV, 0, { alto: ALTO_CIFRA, prio: 2, z: ANCHO / 2 + 0.05, extra: { color: '#FFFFFF', fondo: COLOR.cuerpo, borde: COLOR.cuerpo } });
    eL.userData.minPx = eC.userData.minPx = 23; // las cifras caben en su barra: no se agrandan de más
    return { el, x, eL, eC, de: [0, 0], ahora: [0, 0], forzada: [false, false] };
  });
  const titulo = rotulo(tl, ' ', 0, 3.45, { prio: 3 });
  const leyL = rotulo(tl, ' ', -4.4, -4.05, { prio: 3, extra: { color: '#FFFFFF', fondo: COLOR.corteza, borde: COLOR.corteza } });
  const leyC = rotulo(tl, 'ser humano (barra derecha)', 4.3, -4.05, { prio: 3, extra: { color: '#FFFFFF', fondo: COLOR.cuerpo, borde: COLOR.cuerpo } });

  // en un celular vertical las cifras necesitan más lugar: el título sube y las leyendas bajan, una sobre otra
  const repartir = porForma(app, [[titulo, [0, 3.45], [0, 4.6]], [leyL, [-4.4, -4.05], [-0.4, -5.5]], [leyC, [4.3, -4.05], [-0.4, -6.65]]], () => app.encuadrarLibre(caja(), v3(...DIR)), (alta) => pies.forEach((p) => { p.position.y = BASE - (alta ? 1.5 : 0.6); if (!p.isSprite) p.scale.setScalar(alta ? 0.52 : 0.38); })); repartir();

  // arriba de la grada: el lugar (roca, gota o nube) y, al lado, una persona
  const iconos = {};
  for (const [v] of LUGARES) { const ic = iconoLugar(K, v); ic.position.set(4.1, GRADA.y, GRADA.z); ic.visible = false; tl.raiz.add(ic); iconos[v] = ic; }
  const per = ponerPersona(K, { alto: 3.8 });
  per.g.position.set(8.4, GRADA.y, GRADA.z + 0.1); tl.raiz.add(per.g);

  let lugar = 'corteza', t = 0, listo = false;
  const idea = h('p', { class: 'ptxt', html: IDEA.corteza });
  app.panel.append(
    texto('¿De qué elementos están hechos el planeta y nuestro cuerpo? Porcentaje <b>en masa</b>: de cada 100 g, cuántos son de ese elemento.'),
    h('div', { 'data-dock': '' }, h('span', { class: 'dk-t' }, 'Comparar con'), segmentado(LUGARES, lugar, (v) => poner(v))),
    idea,
    texto('En el ser humano, <b>O, C, H y N</b> suman cerca del 96 %: son los principales <b>bioelementos</b>. Cifras redondeadas.', 'suave'),
    texto('Si dos cifras se pisan, se esconde la más baja: toque su barra para verla.', 'suave'));

  function poner(v) {
    lugar = v; t = 0; listo = false;
    columnas.forEach((c) => { c.de = [...c.ahora]; c.forzada = [false, false]; });
    mats.lugar.color.set(COLOR[v]);
    Object.entries(iconos).forEach(([k, ic]) => { ic.visible = k === v; });
    const extra = { color: '#FFFFFF', fondo: COLOR[v], borde: COLOR[v] };
    leyL.userData.extra = extra; leyL.userData.texto = null;
    escribir(tl, leyL, `${COMPOSICION[v].n.toLowerCase()} (barra izquierda)`);
    columnas.forEach((c) => { c.eL.userData.extra = extra; c.eL.userData.texto = null; escribir(tl, c.eL, cifraPct(valorBarra(v, c.el))); escribir(tl, c.eC, cifraPct(valorBarra('cuerpo', c.el))); c.eL.userData.minPx = c.eC.userData.minPx = 23; });
    escribir(tl, titulo, `${COMPOSICION[v].n} y ser humano: % en masa`);
    idea.innerHTML = IDEA[v];
    fin.decir(`<b>${COMPOSICION[v].n}</b> comparada con el <b>ser humano</b>. ¿Qué elementos se repiten?`);
    if (app.despertar) app.despertar(1500);
  }
  poner(lugar);
  // cuántas cifras están escondidas ahora (para las pruebas) y qué barra se tocó
  const escondidas = () => columnas.reduce((n, c) => n + (c.eL.visible ? 0 : 1) + (c.eC.visible ? 0 : 1), 0);
  app.extra.vida = { lugar: () => lugar, valor: (el) => valorBarra(lugar, el), listo: () => listo, cifrasEscondidas: escondidas, pasoBarras: PASO };

  return {
    actualizar(dt) {
      repartir();
      t += Math.min(dt, 1 / 20);
      const k = enTramo(t, 0, 0.9);
      columnas.forEach((c, n) => {
        const metas = [valorBarra(lugar, c.el), valorBarra('cuerpo', c.el)];
        const altos = metas.map((v, i) => { c.ahora[i] = c.de[i] + (v - c.de[i]) * k; return alturaBarra(c.ahora[i]); });
        pareja.forEach((m, i) => m.subir(n, altos[i]));
        // cifras: dentro de la barra si cabe, encima si es baja; si se pisan, se esconde la más baja (salvo la que se tocó)
        const pos = altos.map((a) => posicionCifra(a)), cif = [c.eL, c.eC];
        cif.forEach((s, i) => { s.position.y = pos[i].y; });
        const w = cif.map((s) => s.userData.alto * s.userData.cuerpo * (s.material.map.userData.aspecto || 2));
        const sobra = cifraQueSobra({ y: pos[0].y, w: w[0] }, { y: pos[1].y, w: w[1] }, 2 * DESV);
        cif.forEach((s, i) => { s.visible = !(sobra === (i === 0 ? 'izq' : 'der')) || c.forzada[i]; });
        // si se muestra la que sobraba (porque se tocó), sube sobre la otra para no taparla
        if (sobra && c.forzada[sobra === 'izq' ? 0 : 1]) cif[sobra === 'izq' ? 0 : 1].position.y = Math.max(pos[0].y, pos[1].y) + ALTO_CIFRA + 0.05;
      });
      if (!listo && t > 2.2) { listo = true; fin.preguntar(lugar === 'corteza' ? 'oxigeno' : 'carbono'); }
    },
    alTocar(ray) {
      const hit = ray.intersectObjects(pareja.map((m) => m.malla), false)[0];
      if (!hit) return false;
      const i = hit.object === pareja[0].malla ? 0 : 1, c = columnas[Math.max(0, Math.min(columnas.length - 1, Math.round((hit.point.x + (i ? -DESV : DESV)) / PASO) + 4))];
      c.forzada[i] = !c.forzada[i];
      app.despertar(1200);
      return true;
    },
    caja,
    salir() { tl.salir(); K.dispose(); fin.quitar(); },
  };
}
