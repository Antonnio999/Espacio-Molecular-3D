// OA 15 · La Tierra y los seres vivos: los mismos elementos, en proporciones distintas.
// Barras pareadas (porcentaje en masa) de la corteza, el océano o el aire junto a las del cuerpo humano.
// Fase 10B: eje vertical cada 20 % con guías, barras más separadas (PASO 2,2), cifras dentro de la barra (o encima si es baja) y
// sin choques (la más baja se esconde y se ve al tocar su barra), iconos 3D de contexto y una persona de proporciones correctas.
import * as THREE from 'three';
import { h, segmentado } from '../../ui.js';
import { texto } from '../comun.js';
import { crearPiezas } from '../../piezas.js';
import { cierre, cajaDe } from './taller.js';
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

/* ---------- persona: proporciones de un adulto de 1,8 m (se reusa en Riesgos) ----------
   P = crearPiezas(app) de quien la usa (la libera con P.dispose()). Devuelve { g, brazoI, brazoD, alto }: los brazos son grupos
   que giran en el hombro (rotation.x / rotation.z) y g queda apoyado en y = 0, mirando a +z. */
export function persona(P, { ropa = '#2F6B9A', pantalon = '#3D4A63', piel = '#E2B48C', pelo = '#3B2A20', alto = 1.8, sombra = true } = {}) {
  const s = alto / 1.8, g = new THREE.Group();
  const mp = (c) => P.mat.plastico(c);
  const capsula = (r, largo, mat, seg = 8) => new THREE.Mesh(P.guardar(new THREE.CapsuleGeometry(r * s, largo * s, 4, seg)), mat);
  const bola = (r, mat) => { const m = new THREE.Mesh(P.guardar(new THREE.SphereGeometry(1, 20, 14)), mat); m.scale.setScalar(r * s); return m; };
  const poner = (o, x, y, z, padre = g) => { o.position.set(x * s, y * s, z * s); padre.add(o); return o; };
  // piernas: muslo y pierna con rodilla, y el pie apoyado
  for (const lado of [-1, 1]) {
    const x = lado * 0.105;
    poner(capsula(0.078, 0.30, mp(pantalon)), x, 0.70, 0);    // muslo (centro a 0,70)
    poner(capsula(0.06, 0.30, mp(pantalon)), x, 0.30, 0);     // pierna
    const pie = P.caja(0.11 * s, 0.07 * s, 0.26 * s, 0.03 * s, mp('#26262B'));
    poner(pie, x, 0.035, 0.05);
  }
  // cadera y torso (caja redondeada), cuello y cabeza
  poner(P.caja(0.34 * s, 0.16 * s, 0.2 * s, 0.07 * s, mp(pantalon)), 0, 0.93, 0);
  poner(P.caja(0.42 * s, 0.56 * s, 0.22 * s, 0.1 * s, mp(ropa)), 0, 1.25, 0);
  poner(capsula(0.04, 0.05, mp(piel)), 0, 1.57, 0);
  const cabeza = poner(bola(0.115, mp(piel)), 0, 1.69, 0); cabeza.scale.set(0.108 * s, 0.125 * s, 0.115 * s);
  const cabello = poner(bola(0.12, mp(pelo)), 0, 1.72, -0.012); cabello.scale.set(0.115 * s, 0.115 * s, 0.118 * s);
  // brazos: hombro → brazo → antebrazo → mano, colgando con el codo apenas doblado
  const brazos = [-1, 1].map((lado) => {
    const hombro = new THREE.Group(); hombro.position.set(lado * 0.27 * s, 1.45 * s, 0); g.add(hombro);
    poner(bola(0.062, mp(ropa)), 0, 0, 0, hombro);
    poner(capsula(0.05, 0.22, mp(ropa)), 0, -0.19, 0, hombro);
    const codo = new THREE.Group(); codo.position.set(0, -0.36 * s, 0); codo.rotation.x = -0.12; hombro.add(codo);
    poner(capsula(0.042, 0.2, mp(piel)), 0, -0.16, 0, codo);
    poner(bola(0.048, mp(piel)), 0, -0.33, 0, codo);
    return hombro;
  });
  if (sombra) { const c = P.contacto(0.34 * s, 0.22 * s); g.add(c); }
  return { g, brazoI: brazos[0], brazoD: brazos[1], alto };
}

/* ---------- iconos de contexto: roca, gota de océano, nube ---------- */
function iconoLugar(P, v) {
  const g = new THREE.Group();
  if (v === 'corteza') {
    const roca = (r, x, y, z, c) => {
      const geo = P.guardar(new THREE.IcosahedronGeometry(r, 1)), p = geo.attributes.position;
      for (let i = 0; i < p.count; i++) { const k = 0.86 + 0.28 * Math.abs(Math.sin(i * 12.9898)); p.setXYZ(i, p.getX(i) * k, p.getY(i) * k * 0.82, p.getZ(i) * k); }
      geo.computeVertexNormals();
      const m = new THREE.Mesh(geo, P.guardar(new THREE.MeshStandardMaterial({ color: c, roughness: 0.9, flatShading: true })));
      m.position.set(x, y + r * 0.7, z); g.add(m);
    };
    roca(0.62, 0, 0, 0, '#8E8579'); roca(0.38, 0.72, 0, 0.1, '#A3978A'); roca(0.28, -0.6, 0, 0.3, '#7A7168');
  } else if (v === 'oceano') {
    const perfil = [[0, 0], [0.12, 0.02], [0.4, 0.16], [0.62, 0.42], [0.55, 0.78], [0.28, 1.12], [0.08, 1.36], [0, 1.42]].map(([x, y]) => new THREE.Vector2(x, y));
    const gota = new THREE.Mesh(P.guardar(new THREE.LatheGeometry(perfil, 28)), P.mat.agua('#1F5FB0'));
    gota.material.opacity = 0.85; g.add(gota);
  } else {
    const nube = P.mat.plastico('#DCE6EE');
    [[0, 0.35, 0, 0.42], [0.45, 0.28, 0.05, 0.34], [-0.42, 0.26, 0.05, 0.32], [0.1, 0.62, 0, 0.3]].forEach(([x, y, z, r]) => {
      const m = new THREE.Mesh(P.guardar(new THREE.SphereGeometry(r, 20, 14)), nube); m.position.set(x, y, z); g.add(m);
    });
  }
  return g;
}

export function escenaTierra(app, grupo) {
  const tl = montar(app, grupo, cajaDe(-11.4, -4.7, 11.4, 4.8), [0, 0.06, 1], 35);
  const P = crearPiezas(app);
  const fin = cierre(app, 'vida/tierra', [
    { id: 'oxigeno', q: '¿Qué elemento es muy abundante en la corteza y también en el ser humano?', op: ['El oxígeno', 'El carbono', 'El silicio'], ok: 0,
      si: 'Está en el agua, en las rocas y en casi todas las moléculas de los seres vivos.', no: 'Compare las dos barras de cada elemento: ¿cuál es alta en las dos?' },
    { id: 'carbono', q: 'El carbono es cerca del 18 % del cuerpo. ¿Cuánto hay en la corteza?', op: ['Muy poco, menos de 0,1 %', 'Lo mismo que en el cuerpo', 'Más de la mitad'], ok: 0,
      si: 'Los seres vivos concentran el carbono: lo sacan del aire y se lo pasan unos a otros.', no: 'Elija “Corteza” y mire la barra café del carbono.' },
  ], { unaVez: true });

  const mats = { cuerpo: tl.mat({ color: COLOR.cuerpo, roughness: 0.5 }), lugar: tl.mat({ color: COLOR.corteza, roughness: 0.5 }) };
  // base, eje vertical cada 20 % y líneas de guía tenues
  tl.caja(21.4, 0.08, 1.2, tl.mat({ color: '#8C9BB8' }), -0.1, BASE - 0.05, 0);
  const matGuia = tl.mat({ color: '#8C9BB8', transparent: true, opacity: 0.35, roughness: 1 });
  tl.caja(0.04, ALTO + 0.1, 0.04, tl.mat({ color: '#5B667A' }), X_EJE, BASE + (ALTO + 0.1) / 2, -0.55);
  MARCAS.forEach((m) => {
    const y = BASE + (m / TOPE) * ALTO;
    if (m) tl.caja(20.2, 0.015, 0.02, matGuia, -0.2, y, -0.55);
    // las marcas del eje no son letreros que se corran: quedan siempre junto a su línea (solo se agrandan si son muy chicas)
    const mk = rotulo(tl, `${m} %`, X_EJE - 0.12, y, { alto: 0.34, lado: 'der', z: 0 });
    mk.userData.letrero = false; mk.userData.minPx = 23; // con 15 quedaban en 9 px
  });
  const columnas = ELEMENTOS_BARRA.map((el, i) => {
    const x = (i - 4) * PASO;
    const a = tl.caja(ANCHO, 1, ANCHO, mats.lugar, x - DESV, BASE, 0), b = tl.caja(ANCHO, 1, ANCHO, mats.cuerpo, x + DESV, BASE, 0);
    a.userData.cifra = 0; b.userData.cifra = 1;
    if (el === 'otros') rotulo(tl, 'otros', x, BASE - 0.55, { prio: 2 });
    else { const at = atomo(el, 0.38); at.position.set(x, BASE - 0.55, 0); tl.raiz.add(at); }
    const eL = rotulo(tl, ' ', x - DESV, 0, { alto: ALTO_CIFRA, prio: 2, z: ANCHO / 2 + 0.05, extra: { color: '#FFFFFF', fondo: COLOR.corteza, borde: COLOR.corteza } });
    const eC = rotulo(tl, ' ', x + DESV, 0, { alto: ALTO_CIFRA, prio: 2, z: ANCHO / 2 + 0.05, extra: { color: '#FFFFFF', fondo: COLOR.cuerpo, borde: COLOR.cuerpo } });
    eL.userData.minPx = eC.userData.minPx = 23; // las cifras caben en su barra: no se agrandan de más
    return { el, x, a, b, eL, eC, de: [0, 0], ahora: [0, 0], forzada: [false, false] };
  });
  const titulo = rotulo(tl, ' ', 0, 3.45, { prio: 3 });
  const leyL = rotulo(tl, ' ', -3.7, -4.05, { prio: 3, extra: { color: '#FFFFFF', fondo: COLOR.corteza, borde: COLOR.corteza } });
  rotulo(tl, 'ser humano (barra derecha)', 3.7, -4.05, { prio: 3, extra: { color: '#FFFFFF', fondo: COLOR.cuerpo, borde: COLOR.cuerpo } });

  // iconos de contexto en las esquinas de arriba: el lugar (roca, gota o nube) a la izquierda y una persona a la derecha
  const iconos = {};
  for (const [v] of LUGARES) { const ic = iconoLugar(P, v); ic.position.set(-9.4, 2.2, 0); ic.scale.setScalar(1.05); ic.visible = false; tl.raiz.add(ic); iconos[v] = ic; }
  const per = persona(P, { alto: 1.9 });
  per.g.position.set(9.5, 2.0, 0); tl.raiz.add(per.g);
  // peanas: ni el icono ni la persona quedan flotando
  [-9.4, 9.5].forEach((x) => { const p = P.caja(2.3, 0.14, 1.5, 0.06, P.mat.plastico('#C9D1DE')); p.position.set(x, 1.93, 0); tl.raiz.add(p); });
  P.sombrear(tl.raiz);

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
      t += Math.min(dt, 1 / 20);
      const k = enTramo(t, 0, 0.9);
      columnas.forEach((c) => {
        const metas = [valorBarra(lugar, c.el), valorBarra('cuerpo', c.el)];
        const altos = metas.map((v, i) => { c.ahora[i] = c.de[i] + (v - c.de[i]) * k; return alturaBarra(c.ahora[i]); });
        [c.a, c.b].forEach((m, i) => { m.scale.y = altos[i]; m.position.y = BASE + altos[i] / 2; });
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
      const barras = columnas.flatMap((c) => [c.a, c.b]);
      const hit = ray.intersectObjects(barras, false)[0];
      if (!hit) return false;
      const c = columnas.find((q) => q.a === hit.object || q.b === hit.object), i = hit.object.userData.cifra;
      c.forzada[i] = !c.forzada[i];
      app.despertar(1200);
      return true;
    },
    caja: () => cajaDe(-11.4, -4.7, 11.4, 4.8),
    salir() { tl.salir(); P.dispose(); fin.quitar(); },
  };
}
