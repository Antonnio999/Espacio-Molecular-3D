// Los cuatro elementos de Empédocles y Aristóteles frente a lo que hoy sabemos de la materia (piloto de la v2.0).
// Cuatro situaciones (calentar agua, quemar madera, oxidar un clavo y disolver sal), cada una en dos miradas.
// Cada escena se dibuja según el instante que pide el reproductor: así se puede pausar, repetir, saltar de paso
// y ver las dos miradas al mismo tiempo.
import * as THREE from 'three';
import { h, seccion, boton, segmentado, interruptor, controlesPantalla, sepDock, carrusel, reproductor, menuCapas, franja, ponerRelato, IC } from '../../ui.js';
import { GEO, matColor, matElemento, cambiarTexto, spriteSimbolo, ponerCilindro } from '../../graficos.js';
import { texto, lista, letrero, crearClickeables } from '../comun.js';
import { definirHitos, hito, tieneHito } from '../../progreso.js';
import { respuestaOculta, botonMostrar } from '../../docente.js';
import { suave, miniMolecula, bolita, vidrio, conFondo, agua } from './util.js';
import { sonido } from '../../sonido.js';

const R = 4.2; // distancia del centro a cada elemento del cuadrado
const ORDEN = ['fuego', 'aire', 'agua', 'tierra'];
const POS = {
  fuego: new THREE.Vector3(0, R, 0), aire: new THREE.Vector3(-R, 0, 0),
  agua: new THREE.Vector3(0, -R, 0), tierra: new THREE.Vector3(R, 0, 0),
};
const NOMBRES = {
  antigua: { fuego: 'Fuego · caliente y seco', aire: 'Aire · caliente y húmedo', agua: 'Agua · fría y húmeda', tierra: 'Tierra · fría y seca' },
  actual: { fuego: 'Fuego: combustión (reacción)', aire: 'Aire: mezcla de N₂, O₂, Ar…', agua: 'Agua: compuesto H₂O', tierra: 'Tierra: mezcla de minerales' },
};
const CUALIDADES = [['Caliente', 'fuego', 'aire'], ['Húmedo', 'aire', 'agua'], ['Frío', 'agua', 'tierra'], ['Seco', 'tierra', 'fuego']];
const HITOS = 'modelos/cuatro';

const ic = (d) => `<svg viewBox="0 0 24 24" aria-hidden="true">${d}</svg>`;
const ICONO_ANTIGUA = ic('<path d="M3 21h18M5 18h14M7 18V8M12 18V8M17 18V8M4 8h16L12 3z"/>');
const ICONO_ACTUAL = ic('<circle cx="12" cy="12" r="1.8"/><ellipse cx="12" cy="12" rx="9.5" ry="3.8"/><ellipse cx="12" cy="12" rx="9.5" ry="3.8" transform="rotate(60 12 12)"/><ellipse cx="12" cy="12" rx="9.5" ry="3.8" transform="rotate(120 12 12)"/>');
const ICONO_LLAMA = ic('<path d="M12 3c1 4 6 6 6 11a6 6 0 0 1-12 0c0-2.5 1.2-4 2.4-5 .1 2 1 3 2.1 3C12 12 10 8 12 3z"/>');
const ICONO_GOTA = ic('<path d="M12 3.5c3 4.2 6 7.3 6 10.7a6 6 0 0 1-12 0c0-3.4 3-6.5 6-10.7z"/>');

// miniaturas del carrusel (con estilo en línea para que no las pinte el CSS de los íconos)
const mini = (d) => `<svg viewBox="0 0 48 48" aria-hidden="true">${d}</svg>`;
const P = (d, fill, stroke = 'none', ancho = 0) => `<path d="${d}" style="fill:${fill};stroke:${stroke};stroke-width:${ancho}"/>`;
const MINI = {
  agua: mini(P('M24 5c6 8 11 13.5 11 20a11 11 0 0 1-22 0c0-6.5 5-12 11-20z', '#2F86DE') + P('M24 46c-5 0-7-3-7-6 3 1.5 3-1 4-4 1 3 3 3 4 0 3 2.5 6 4 6 6.5 0 2-3 3.5-7 3.5z', '#FF8A1F')),
  madera: mini(P('M7 32h30a5 5 0 0 1 0 12H7a5 5 0 0 1 0-12z', '#7A5532') + P('M37 32a5 6 0 1 1 0 12 5 6 0 1 1 0-12z', '#C9A27A') + P('M22 4c2 8 10 10 10 18a10 9 0 0 1-20 0c0-4 2-6 4-8 0 3 2 4 3 4 2-3 0-8 3-14z', '#F2611D') + P('M22 18c1 4 5 5 5 9a5 5 0 0 1-10 0c0-3 3-4 5-9z', '#FFD34D')),
  clavo: mini(P('M9 9l8-5 4 6-8 5z', '#8A93A6') + P('M14 11l6-4 20 29 1 9-7-6z', '#8A93A6') + P('M26 25l6-4 6 9-6 4z', '#A4501E')),
  sal: mini(P('M10 20h14v14H10z', '#FFFFFF', '#8A93A6', 2) + P('M26 26h12v12H26z', '#FFFFFF', '#8A93A6', 2) + P('M20 7h11v11H20z', '#FFFFFF', '#8A93A6', 2) + P('M6 41c6-3 11 3 18 0s12-3 18 0', 'none', '#2F86DE', 3)),
};

export const SIT = {
  agua: {
    t: 'Calentar agua', verbo: 'Calentar', icono: ICONO_LLAMA, nueva: false,
    pasos: ['El agua', 'Se calienta', 'Se va'],
    si: 'Sigue siendo H₂O: solo cambió de estado, de líquido a vapor.',
    pista: 'Mire la mirada actual: las moléculas siguen siendo H₂O.',
    antigua: {
      pasos: ['El agua es <b>fría y húmeda</b>.', 'El fuego le cambia lo <b>frío</b> por <b>caliente</b>.', 'Caliente y húmeda: según Aristóteles, ya es <b>aire</b>.'],
      detalle: 'Aristóteles enseñaba que cada elemento tiene dos cualidades. Si una cambia, el elemento se convierte en otro: al agua (fría y húmeda) le basta cambiar frío por caliente para ser aire (caliente y húmedo).',
    },
    actual: {
      pasos: ['El agua son moléculas de <b>H₂O</b> juntas y en movimiento.', 'Al calentar, las moléculas se mueven <b>más rápido</b>.', 'Se separan y forman vapor. <b>Siguen siendo H₂O</b>: es un cambio de estado.'],
      detalle: 'El calor entrega energía a las moléculas. Algunas logran separarse de las demás y pasan al aire como vapor. Cada molécula sigue teniendo 2 átomos de H y 1 de O. Al enfriar el vapor, vuelve a ser agua líquida.',
    },
  },
  madera: {
    t: 'Quemar madera', verbo: 'Quemar', icono: ICONO_LLAMA, nueva: true,
    pasos: ['La madera', 'Prende', 'Se quema'],
    si: 'Se formaron CO₂ y agua, que antes no estaban: es un cambio químico.',
    pista: 'Fíjese en la mirada actual: salen CO₂ y H₂O, que antes no estaban.',
    antigua: {
      pasos: ['La madera sería una <b>mezcla</b> de los cuatro elementos.', 'El fuego la empieza a <b>separar</b>.', 'Salen fuego, aire (humo) y agua (savia); las cenizas son <b>tierra</b>.'],
      detalle: 'Quemar madera parecía la mejor prueba de la teoría: se ven llamas y humo, a veces hierve la savia y al final quedan cenizas.',
    },
    actual: {
      pasos: ['La madera es sobre todo <b>celulosa</b> (C, H y O). En el aire hay O₂.', 'Con calor, el <b>oxígeno</b> reacciona con la madera.', 'Los átomos se reordenan: se forman <b>CO₂ y H₂O</b> y se libera energía.'],
      detalle: 'Es una combustión, un cambio químico. Los átomos de la madera y del oxígeno no desaparecen: se reorganizan en otras moléculas. Las cenizas son los minerales que tenía el árbol.',
      ecuacion: 'madera + O₂ → CO₂ + H₂O + cenizas + energía',
    },
  },
  clavo: {
    t: 'Oxidar un clavo', verbo: 'Oxidar', icono: ICONO_GOTA, nueva: true,
    pasos: ['El clavo', 'Con aire y agua', 'Herrumbre'],
    si: 'La herrumbre es una sustancia distinta del hierro: es un cambio químico (lento).',
    pista: 'La herrumbre es café, quebradiza y tiene oxígeno: ya no es hierro.',
    antigua: {
      pasos: ['Para Aristóteles, un metal era sobre todo <b>agua endurecida</b>.', 'Con la humedad, el clavo va perdiendo su brillo.', 'Queda un polvo café: parece volverse <b>tierra</b>.'],
      detalle: 'Aristóteles pensaba que los metales se formaban bajo la tierra a partir de vapores húmedos que se endurecían. Aquí seguimos sus ideas para imaginar cómo se habría explicado el óxido.',
    },
    actual: {
      pasos: ['El clavo es <b>hierro</b>: átomos de Fe ordenados. Alrededor hay O₂ y agua.', 'El oxígeno y el agua reaccionan con la superficie (tarda días).', 'Se forma <b>herrumbre</b>, un óxido de hierro: una sustancia nueva.'],
      detalle: 'El hierro, el oxígeno y el agua forman óxido de hierro hidratado, Fe₂O₃·nH₂O (la n indica que la cantidad de agua varía). La herrumbre es quebradiza y se desprende, así que el clavo se sigue gastando.',
      ecuacion: '4 Fe + 3 O₂ + 2n H₂O → 2 Fe₂O₃·nH₂O',
    },
  },
  sal: {
    t: 'Disolver sal', verbo: 'Disolver', icono: ICONO_GOTA, nueva: false,
    pasos: ['La sal', 'En el agua', 'Disuelta'],
    si: 'Los iones Na⁺ y Cl⁻ siguen ahí. Al evaporar el agua, vuelve la sal.',
    pista: 'La sal no se transformó: sus iones solo se separaron en el agua.',
    antigua: {
      pasos: ['La sal es seca y áspera: se parece a la <b>tierra</b>.', 'En el agua, los granos se van deshaciendo.', 'Ya no se ve: parece haberse vuelto <b>agua</b>.'],
      detalle: 'Para quien solo puede mirar, la sal desaparece, aunque basta probar el agua para notar que algo de ella sigue ahí. Esta explicación sigue las ideas antiguas.',
    },
    actual: {
      pasos: ['La sal es <b>NaCl</b>: iones Na⁺ y Cl⁻ ordenados en un cristal.', 'El agua rodea los iones: su O mira al Na⁺ y sus H miran al Cl⁻.', 'Los iones se separan. Es la <b>misma sal</b>, ahora disuelta.'],
      detalle: 'Disolver es mezclar: no crea sustancias nuevas. Si el agua se evapora, los iones vuelven a juntarse y la sal reaparece.',
      ecuacion: 'NaCl(s) → Na⁺(ac) + Cl⁻(ac)',
    },
  },
};
const IDS = Object.keys(SIT);

// números “al azar” repetibles: cada escena se arma siempre igual
function azar(semilla) {
  let a = semilla >>> 0;
  const f = () => { a = (a + 0x6D2B79F5) >>> 0; let t = a; t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
  f.entre = (x, y) => x + f() * (y - x);
  return f;
}
const V = (x, y, z = 0) => new THREE.Vector3(x, y, z);
const tramo = (k, desde, hasta) => suave((k - desde) / (hasta - desde));

export function escenaCuatro(app, grupo) {
  const st = { sit: null, vista: 'antigua', comparar: false, cual: true, nombres: true, ecuacion: true, resp: {}, marca: {} };
  const raiz = new THREE.Group(); grupo.add(raiz);
  const des = [];
  const propio = (x) => { des.push(x); return x; };
  const mat = (o) => propio(new THREE.MeshStandardMaterial(o));
  const clics = crearClickeables(app);

  /* ---------- piezas que se repiten ---------- */
  const matLlama = ['#E8401C', '#FF8A1F', '#FFD34D'].map(c => mat({ color: c, emissive: new THREE.Color(c), emissiveIntensity: 0.7, transparent: true, opacity: 0.92, roughness: 0.6 }));
  function llama(escala = 1) {
    const g = new THREE.Group();
    const lenguas = [[0, 1.0, 0, 0, 0], [1, 0.74, 0, -0.06, 0.2], [2, 0.46, 0, -0.1, 0.4], [0, 0.55, -0.55, -0.2, 0], [1, 0.5, 0.55, -0.22, 0]].map(([m, e, x, y, z]) => {
      const l = new THREE.Group();
      const b = new THREE.Mesh(GEO.esfera, matLlama[m]); b.scale.setScalar(0.5 * e); l.add(b);
      const p = new THREE.Mesh(GEO.cono, matLlama[m]); p.scale.set(0.47 * e, 1.25 * e, 0.47 * e); p.position.y = 0.6 * e; l.add(p);
      l.position.set(x, y, z); g.add(l); return l;
    });
    g.scale.setScalar(escala);
    g.userData.vivir = (reloj, fuerza = 1) => {
      g.visible = fuerza > 0.02;
      g.scale.setScalar(escala * Math.max(0.001, fuerza));
      lenguas.forEach((l, i) => { l.scale.y = 1 + 0.12 * Math.sin(reloj * 9 + i * 2); l.rotation.z = 0.07 * Math.sin(reloj * 5 + i); });
    };
    return g;
  }
  const matGota = mat({ color: '#2F86DE', roughness: 0.08, metalness: 0.1, transparent: true, opacity: 0.9 });
  function gota() {
    const g = new THREE.Group();
    const bola = new THREE.Mesh(GEO.esfera, matGota); bola.scale.setScalar(0.95); bola.position.y = -0.3; g.add(bola);
    const punta = new THREE.Mesh(GEO.cono, matGota); punta.scale.set(0.82, 1.25, 0.82); punta.position.y = 0.78; g.add(punta);
    return g;
  }
  const matCorteza = mat({ color: '#6B4A2E', roughness: 0.95 }), matMadera = mat({ color: '#C9A27A', roughness: 0.8 });
  function leno(largo = 2.2, radio = 0.4, corteza = matCorteza) {
    const g = new THREE.Group();
    const tronco = new THREE.Mesh(GEO.cil, corteza); tronco.scale.set(radio, largo, radio); tronco.rotation.z = Math.PI / 2; g.add(tronco);
    [-1, 1].forEach(s => {
      const tapa = new THREE.Mesh(GEO.cil, matMadera); tapa.scale.set(radio * 0.86, 0.06, radio * 0.86); tapa.rotation.z = Math.PI / 2; tapa.position.x = s * largo / 2; g.add(tapa);
      const centro = new THREE.Mesh(GEO.cil, corteza); centro.scale.set(radio * 0.34, 0.08, radio * 0.34); centro.rotation.z = Math.PI / 2; centro.position.x = s * largo / 2; g.add(centro);
    });
    g.userData.tronco = tronco;
    return g;
  }
  const geoRoca = propio(new THREE.DodecahedronGeometry(1, 0));
  function rocas() {
    const g = new THREE.Group();
    [['#8A6440', 0.95, 0, -0.2], ['#A27C55', 0.6, 0.85, -0.45], ['#6F5236', 0.55, -0.85, -0.5]].forEach(([c, s, x, y], i) => {
      const m = new THREE.Mesh(geoRoca, mat({ color: c, roughness: 1, flatShading: true })); m.scale.setScalar(s); m.position.set(x, y, 0); m.rotation.set(0.7 * i, 1.3 * i, 0.2); g.add(m);
    });
    const matPasto = mat({ color: '#4E9A3A', roughness: 0.8 });
    for (let i = 0; i < 7; i++) { const p = new THREE.Mesh(GEO.cono, matPasto); p.scale.set(0.08, 0.6, 0.08); p.position.set(-0.6 + i * 0.2, 0.72 + (i % 3) * 0.04, 0.2); p.rotation.z = (i - 3) * 0.08; g.add(p); }
    return g;
  }
  const matAire = mat({ color: '#9FC6E8', transparent: true, opacity: 0.8, roughness: 0.3 });
  function remolinos() {
    const g = new THREE.Group();
    [[0.9, 0.4], [0.6, -0.15], [0.75, -0.65]].forEach(([r, y], i) => {
      const geo = propio(new THREE.TorusGeometry(r, 0.07, 8, 40, Math.PI * 1.5));
      const m = new THREE.Mesh(geo, matAire); m.position.set(i === 1 ? 0.5 : -0.2, y, 0); m.rotation.z = i * 1.3; g.add(m);
    });
    return g;
  }
  const geoVaso = propio(new THREE.CylinderGeometry(1.2, 1.2, 1.9, 40, 1, true));
  const geoBorde = propio(new THREE.TorusGeometry(1.2, 0.035, 8, 60));
  const geoFondo = propio(new THREE.CircleGeometry(1.2, 40));
  const matVidrio = propio(vidrio()), matBordeVidrio = mat({ color: '#AFC4DA', roughness: 0.15, metalness: 0.2 });
  function vaso() {
    const g = new THREE.Group();
    const pared = conFondo(new THREE.Mesh(geoVaso, matVidrio)); g.add(pared);
    const borde = new THREE.Mesh(geoBorde, matBordeVidrio); borde.rotation.x = Math.PI / 2; borde.position.y = 0.95; g.add(borde);
    const base = borde.clone(); base.position.y = -0.95; g.add(base);
    const fondo = conFondo(new THREE.Mesh(geoFondo, matVidrio)); fondo.rotation.x = -Math.PI / 2; fondo.position.y = -0.95; g.add(fondo);
    return g;
  }
  // molécula de agua con forma conocida (el O al centro y los H hacia +x), para orientarla alrededor de los iones
  const MEDIO = THREE.MathUtils.degToRad(52.25);
  function aguaOrientable() {
    const g = new THREE.Group();
    const o = new THREE.Mesh(GEO.esfera, matElemento('O')); o.scale.setScalar(0.2); g.add(o);
    [-1, 1].forEach(s => {
      const hh = new THREE.Mesh(GEO.esfera, matElemento('H')); hh.scale.setScalar(0.12); hh.position.set(Math.cos(MEDIO) * 0.27, s * Math.sin(MEDIO) * 0.27, 0); g.add(hh);
    });
    return g;
  }
  const etiqueta = (t, alto, y, extra = {}) => { const s = letrero(t, alto, extra); s.position.set(0, y, 0); return s; };
  const poner = (s, t, extra = {}) => { if (s.userData.t !== t) { s.userData.t = t; cambiarTexto(s, t, { color: '#17202E', fondo: 'rgba(255,255,255,0.96)', borde: '#D5DBE5', tam: 46, peso: 800, padding: 18, ...extra }); } };

  /* ---------- el cuadrado de Aristóteles ---------- */
  const cuadro = new THREE.Group(); raiz.add(cuadro);
  const matLinea = matColor('#B5BFCE');
  ORDEN.forEach((a, i) => { const c = new THREE.Mesh(GEO.cil, matLinea); ponerCilindro(c, POS[a], POS[ORDEN[(i + 1) % 4]], 0.05); cuadro.add(c); });
  const etqCual = CUALIDADES.map(([t, a, b]) => {
    const s = letrero(t, 0.6, { color: '#5B3FA0', borde: '#CDBFEA' });
    s.position.copy(POS[a]).add(POS[b]).multiplyScalar(0.5); s.userData.ancla = s.position.clone(); s.position.multiplyScalar(1.12); cuadro.add(s); return s;
  });
  const iconos = {};
  {
    const fuego = new THREE.Group();
    const ll = llama(1.1); ll.position.y = -0.1; fuego.add(ll);
    [-0.5, 0.5].forEach(s => { const l = new THREE.Mesh(GEO.cil, matCorteza); l.scale.set(0.16, 1.9, 0.16); l.rotation.z = Math.PI / 2 + s * 0.5; l.position.set(0, -0.85, 0.3); fuego.add(l); });
    fuego.userData.llama = ll;
    iconos.fuego = fuego; iconos.aire = remolinos(); iconos.agua = gota(); iconos.tierra = rocas();
  }
  ORDEN.forEach(k => { iconos[k].position.copy(POS[k]); cuadro.add(iconos[k]); });
  // mirada actual: las sustancias reales de cada “elemento”
  const modernos = {};
  {
    const r = azar(11);
    const conjunto = (l) => { const g = new THREE.Group(); l.forEach(([obj, x, y, z = 0]) => { obj.position.set(x, y, z); obj.rotation.set(r.entre(-0.6, 0.6), r.entre(0, 3), r.entre(-0.4, 0.4)); g.add(obj); }); return g; };
    modernos.agua = conjunto([[miniMolecula('h2o', 0.5), -0.7, 0.3], [miniMolecula('h2o', 0.5), 0.7, 0.35], [miniMolecula('h2o', 0.5), 0, -0.5]]);
    modernos.aire = conjunto([[miniMolecula('n2', 0.45), -0.8, 0.7], [miniMolecula('n2', 0.45), 0.6, 0.75], [miniMolecula('n2', 0.45), -0.45, -0.15], [miniMolecula('n2', 0.45), 0.85, -0.45],
      [miniMolecula('o2', 0.45), 0.2, 0.2], [bolita('Ar', 0.24), -1.0, -0.75], [miniMolecula('co2', 0.4), 0.1, -1.0]]);
    const sio = new THREE.Group();
    [[0, 0, 0, 'Si', 0.4], [0.62, 0.3, 0, 'O', 0.3], [-0.62, 0.3, 0, 'O', 0.3], [0, -0.45, 0.45, 'O', 0.3], [0, -0.3, -0.55, 'O', 0.3]].forEach(([x, y, z, s, rr]) => { const b = bolita(s, rr); b.position.set(x, y, z); sio.add(b); });
    sio.scale.setScalar(0.75);
    modernos.tierra = conjunto([[miniMolecula('caco3', 0.45), -0.7, 0.3], [sio, 0.75, -0.2], [bolita('Fe', 0.24), -0.2, -0.85], [bolita('Al', 0.24), 0.5, 0.85]]);
    modernos.fuego = conjunto([[miniMolecula('ch4', 0.42), -0.95, 0.35], [miniMolecula('o2', 0.42), 0, 0.85], [miniMolecula('co2', 0.4), 0.9, -0.1], [miniMolecula('h2o', 0.42), 0, -0.7]]);
  }
  ORDEN.forEach(k => { modernos[k].position.copy(POS[k]); cuadro.add(modernos[k]); });
  const etqNom = {};
  ORDEN.forEach(k => {
    const s = letrero(NOMBRES.antigua[k], 0.56); s.userData.prio = 1;
    if (k === 'fuego' || k === 'agua') { s.center.set(0, 0.5); s.position.copy(POS[k]).add(V(k === 'fuego' ? 1.15 : 1.25, k === 'fuego' ? 0.55 : -0.3)); }
    else s.position.copy(POS[k]).add(V(0, -1.65));
    cuadro.add(s); etqNom[k] = s;
  });

  /* ---------- antes de elegir: la gota y el leño para tocar ---------- */
  const inicio = new THREE.Group(); raiz.add(inicio);
  {
    const gw = gota(); gw.scale.setScalar(0.85); gw.position.set(-1.3, -0.1, 0); inicio.add(gw);
    const gl = new THREE.Group(); gl.add(leno(1.7, 0.42)); gl.position.set(1.3, -0.35, 0); inicio.add(gl);
    const a = letrero('Calentar agua', 0.5); a.position.set(-1.35, 1.65, 0); a.userData.ancla = V(-1.3, 1.1, 0); inicio.add(a);
    const b = letrero('Quemar madera', 0.5); b.position.set(1.35, 1.65, 0); b.userData.ancla = V(1.3, 0.1, 0.4); inicio.add(b);
    clics.agregar(gw, { nombre: 'Calentar agua', alClic: () => elegir('agua', true), punto: [0.75, 0.45, 0.9], tam: 0.6 });
    clics.agregar(gl, { nombre: 'Quemar madera', alClic: () => elegir('madera', true), punto: [0.6, 0.8, 0.6], tam: 0.6 });
  }
  clics.agregar(iconos.agua, { nombre: 'Calentar agua', alClic: () => elegir('agua', true), punto: null });
  clics.agregar(iconos.fuego, { nombre: 'Quemar madera', alClic: () => elegir('madera', true), punto: null });

  /* ---------- escenas de cada situación ---------- */
  const escenas = new Map(); // “situación|mirada|con íconos propios” → escena
  const alternar = () => (rep.estado().andando ? rep.pausar() : rep.reproducir());
  const tocable = (obj, sit) => clics.agregar(obj, { nombre: `${SIT[sit].t}: pausar o seguir`, alClic: alternar, punto: null });

  // destino de las “transformaciones” en la mirada antigua: las esquinas del cuadrado o, al comparar, íconos pequeños
  const DESTINOS = {
    agua: { aire: V(2.15, 1.35) }, madera: { fuego: V(-2.35, 1.4), aire: V(2.35, 1.4), agua: V(-2.35, -1.85), tierra: V(2.35, -1.85) },
    clavo: { tierra: V(2.15, -1.85) }, sal: { agua: V(2.2, 1.35) },
  };
  function destinos(sit, g, propios) {
    if (!propios) return POS;
    const d = DESTINOS[sit];
    Object.entries(d).forEach(([k, p]) => {
      const i = { fuego: () => llama(1), aire: remolinos, agua: gota, tierra: rocas }[k]();
      i.scale.setScalar(0.42); i.position.copy(p); g.add(i);
      const s = letrero(k, 0.4); s.position.set(p.x, p.y - 0.72, 0); g.add(s);
    });
    return d;
  }

  const CREAR = {
    agua: {
      antigua(g, propios) {
        const D = destinos('agua', g, propios), r = azar(3);
        const olla = new THREE.Group(); olla.position.y = -0.35; g.add(olla);
        olla.add(vaso());
        const liquido = new THREE.Mesh(GEO.cil, propio(agua('#3D8FE0', 0.6))); olla.add(liquido);
        const fuegoB = llama(0.75); fuegoB.position.set(0, -1.7, 0); g.add(fuegoB);
        const mg = mat({ color: '#2F86DE', roughness: 0.1, transparent: true, opacity: 0.92 }), mv = mat({ color: '#FFFFFF', roughness: 1, transparent: true, opacity: 0.88 });
        const burbujas = Array.from({ length: 12 }, (_, i) => {
          const m = new THREE.Mesh(GEO.esfera, mg); g.add(m);
          return { m, desde: V(r.entre(-0.7, 0.7), -0.2, r.entre(-0.4, 0.4)), hasta: D.aire.clone().add(V(r.entre(-0.55, 0.55), r.entre(-0.45, 0.45), r.entre(-0.3, 0.3))), demora: i * 0.055 };
        });
        tocable(olla, 'agua');
        return {
          eq: null,
          tag: ['frío + húmedo = agua', 'lo frío pasa a caliente', 'caliente + húmedo = aire'],
          dib(a1, a2, reloj, e) {
            fuegoB.userData.vivir(reloj, e.paso >= 1 ? tramo(e.paso === 1 ? e.k : 1, 0, 0.25) : 0);
            const alto = 1.35 - 0.85 * a2;
            liquido.scale.set(1.12, alto, 1.12); liquido.position.y = -0.92 + alto / 2;
            burbujas.forEach(b => {
              const k = tramo(a2, b.demora, b.demora + 0.34);
              b.m.visible = a2 > b.demora;
              b.m.position.lerpVectors(b.desde, b.hasta, k);
              b.m.position.y += Math.sin(k * Math.PI) * 0.5;
              b.m.material = k > 0.4 ? mv : mg;
              b.m.scale.setScalar(0.16 + 0.12 * k);
            });
          },
        };
      },
      actual(g) {
        const r = azar(5);
        const olla = new THREE.Group(); olla.position.y = -0.65; g.add(olla); olla.add(vaso());
        const fuegoB = llama(0.75); fuegoB.position.set(0, -2.05, 0); g.add(fuegoB);
        const mols = Array.from({ length: 14 }, (_, i) => {
          const m = miniMolecula('h2o', 0.42); g.add(m);
          const piso = i < 5 ? 0 : i < 10 ? 1 : 2, j = i < 5 ? i : i < 10 ? i - 5 : i - 10, n = piso < 2 ? 5 : 4;
          const ang = (j / n) * Math.PI * 2 + piso * 0.65;
          const casa = V(Math.cos(ang) * 0.72 + r.entre(-0.1, 0.1), -1.3 + piso * 0.42, Math.sin(ang) * 0.72);
          const sale = i >= 6; // las de arriba son las que se van
          const lejos = V(-2.35 + ((i - 6) % 4) * 1.55 + r.entre(-0.2, 0.2), 0.85 + Math.floor((i - 6) / 4) * 0.95 + r.entre(-0.15, 0.15), r.entre(-0.5, 0.5));
          return { m, casa, sale, lejos, demora: sale ? (13 - i) * 0.07 : 0, f: r.entre(0, 6), rx: r.entre(0, 3), ry: r.entre(0, 3) };
        });
        tocable(olla, 'agua');
        return {
          eq: null,
          tag: ['líquido: moléculas H₂O juntas', 'las moléculas se aceleran', 'vapor: sigue siendo H₂O'],
          dib(a1, a2, reloj, e) {
            fuegoB.userData.vivir(reloj, e.paso >= 1 ? tramo(e.paso === 1 ? e.k : 1, 0, 0.25) : 0);
            const agita = 1 + 2.6 * a1;
            mols.forEach(q => {
              const k = q.sale ? tramo(a2, q.demora, q.demora + 0.45) : 0;
              const w = reloj * (2.2 + 5 * a1) + q.f, amp = 0.035 * agita * (1 + k);
              q.m.position.lerpVectors(q.casa, q.lejos, k).add(V(Math.sin(w) * amp, Math.cos(w * 1.3) * amp, Math.sin(w * 0.7) * amp));
              q.m.rotation.set(q.rx + Math.sin(w * 0.5) * 0.4 * agita, q.ry + reloj * 0.4 * agita, 0);
            });
          },
        };
      },
    },
    madera: {
      antigua(g, propios) {
        const D = destinos('madera', g, propios), r = azar(7);
        const base = new THREE.Group(); base.position.y = -0.85; g.add(base);
        const cort = mat({ color: '#6B4A2E', roughness: 0.95 });
        const tr = leno(2.3, 0.42, cort); base.add(tr);
        const fl = llama(1.05); fl.position.set(0, -0.15, 0.35); g.add(fl);
        const mats = {
          fuego: matLlama[1], aire: mat({ color: '#B9C0CC', transparent: true, opacity: 0.8, roughness: 1 }),
          agua: matGota, tierra: mat({ color: '#6D6A66', roughness: 1 }),
        };
        const bolas = [];
        ORDEN.forEach((dest, j) => {
          for (let i = 0; i < 6; i++) {
            const m = new THREE.Mesh(GEO.esferaB, mats[dest]); m.scale.setScalar(dest === 'aire' ? 0.24 : 0.15); g.add(m);
            bolas.push({ m, desde: V(r.entre(-0.8, 0.8), -0.5, r.entre(-0.2, 0.2)), hasta: D[dest].clone().add(V(r.entre(-0.5, 0.5), r.entre(-0.45, 0.45), 0.45)), demora: i * 0.1 + j * 0.025 });
          }
        });
        tocable(base, 'madera');
        return {
          eq: null,
          tag: ['madera: mezcla de los cuatro', 'el fuego la va separando', 'fuego, aire, agua y tierra'],
          dib(a1, a2, reloj, e) {
            const prende = e.paso >= 1 ? tramo(e.paso === 1 ? e.k : 1, 0, 0.6) : 0;
            fl.userData.vivir(reloj, prende * (1 - tramo(a2, 0.75, 1)));
            tr.scale.set(1 - 0.35 * a2, 1 - 0.45 * a2, 1 - 0.35 * a2);
            cort.color.set('#6B4A2E').lerp(new THREE.Color('#5E5B57'), a2);
            bolas.forEach(b => {
              const k = tramo(a2, b.demora, b.demora + 0.4);
              b.m.visible = a2 > b.demora;
              b.m.position.lerpVectors(b.desde, b.hasta, k);
              b.m.position.y += Math.sin(k * Math.PI) * 0.5;
            });
          },
        };
      },
      actual(g) {
        const r = azar(13);
        const base = new THREE.Group(); base.position.y = -1.35; g.add(base);
        const cort = mat({ color: '#6B4A2E', roughness: 0.95 });
        const tr = leno(2.5, 0.42, cort); base.add(tr);
        const fl = llama(0.95); fl.position.set(0, -0.75, 0.45); g.add(fl);
        const oxig = [V(-2.4, 0.5), V(-1.25, 1.45), V(0.1, 0.9), V(1.35, 1.5), V(2.45, 0.45)].map((p, i) => {
          const m = miniMolecula('o2', 0.5); g.add(m);
          return { m, casa: p, meta: V(-1 + i * 0.5, -0.85, 0.35), demora: i * 0.08, f: r.entre(0, 6) };
        });
        const prod = ['co2', 'h2o', 'co2', 'h2o', 'co2', 'h2o'].map((c, i) => {
          const m = miniMolecula(c, 0.5); g.add(m);
          const lejos = V(-2.45 + i * 0.98 + r.entre(-0.15, 0.15), 0.55 + (i % 3) * 0.6 + r.entre(-0.1, 0.1), r.entre(-0.5, 0.5));
          return { m, desde: V(-0.9 + i * 0.36, -0.85, 0.2), lejos, demora: i * 0.09, f: r.entre(0, 6) };
        });
        const ceniza = mat({ color: '#6D6A66', roughness: 1 });
        const cen = Array.from({ length: 9 }, () => { const m = new THREE.Mesh(GEO.esferaB, ceniza); m.position.set(r.entre(-1.2, 1.2), r.entre(-1.9, -1.75), r.entre(-0.3, 0.4)); g.add(m); return { m, s: r.entre(0.09, 0.17) }; });
        tocable(base, 'madera');
        return {
          eq: SIT.madera.actual.ecuacion,
          tag: ['madera + oxígeno del aire', 'empieza la combustión', 'se forman CO₂ y H₂O'],
          dib(a1, a2, reloj, e) {
            const prende = e.paso >= 1 ? tramo(e.paso === 1 ? e.k : 1, 0.3, 0.9) : 0;
            fl.userData.vivir(reloj, prende * (1 - tramo(a2, 0.85, 1) * 0.8));
            tr.scale.set(1 - 0.3 * a2, 1 - 0.35 * a2, 1 - 0.3 * a2);
            cort.color.set('#6B4A2E').lerp(new THREE.Color('#4A4642'), a2);
            oxig.forEach(q => {
              const k = tramo(a1, q.demora, q.demora + 0.6);
              q.m.position.lerpVectors(q.casa, q.meta, k).add(V(Math.sin(reloj * 1.7 + q.f) * 0.09 * (1 - k), Math.cos(reloj * 2.1 + q.f) * 0.09 * (1 - k)));
              q.m.rotation.set(0, reloj * 0.8 + q.f, q.f);
              q.m.visible = k < 0.98;
            });
            prod.forEach(q => {
              const k = tramo(a2, q.demora, q.demora + 0.45);
              q.m.visible = a2 > q.demora;
              q.m.position.lerpVectors(q.desde, q.lejos, k).add(V(Math.sin(reloj * 1.5 + q.f) * 0.08 * k, Math.cos(reloj * 1.9 + q.f) * 0.08 * k));
              q.m.rotation.set(0, reloj + q.f, 0.3 * Math.sin(q.f));
            });
            cen.forEach(c => { c.m.scale.setScalar(c.s * Math.max(0.001, tramo(a2, 0.2, 0.9))); c.m.visible = a2 > 0.2; });
          },
        };
      },
    },
    clavo: {
      antigua(g, propios) {
        const D = destinos('clavo', g, propios), r = azar(17);
        const clavo = new THREE.Group(); clavo.position.y = -0.35; clavo.rotation.z = -0.55; g.add(clavo);
        const metal = mat({ color: '#A9B2C3', roughness: 0.3, metalness: 0.75 });
        const caña = new THREE.Mesh(GEO.cil, metal); caña.scale.set(0.2, 2.5, 0.2); clavo.add(caña);
        const cabeza = new THREE.Mesh(GEO.cil, metal); cabeza.scale.set(0.5, 0.16, 0.5); cabeza.position.y = 1.32; clavo.add(cabeza);
        const punta = new THREE.Mesh(GEO.cono, metal); punta.scale.set(0.2, 0.55, 0.2); punta.rotation.x = Math.PI; punta.position.y = -1.52; clavo.add(punta);
        const oxido = mat({ color: '#A4501E', roughness: 1 });
        const manchas = Array.from({ length: 22 }, () => {
          const m = new THREE.Mesh(geoRoca, oxido), a = r.entre(0, Math.PI * 2);
          m.position.set(Math.cos(a) * 0.19, r.entre(-1.15, 1.15), Math.sin(a) * 0.19); m.rotation.set(r.entre(0, 3), r.entre(0, 3), 0); clavo.add(m);
          return { m, s: r.entre(0.07, 0.14), demora: r.entre(0, 0.55) };
        });
        const gotas = [V(-1.55, 0.85), V(-1.15, -0.55), V(0.95, 0.75), V(1.35, -0.1), V(-0.2, 1.45)].map((p, i) => { const q = gota(); q.scale.setScalar(0.17); q.position.copy(p); g.add(q); return { q, p, f: i * 1.3 }; });
        const polvo = Array.from({ length: 14 }, (_, i) => {
          const m = new THREE.Mesh(geoRoca, oxido); m.scale.setScalar(r.entre(0.07, 0.12)); g.add(m);
          return { m, desde: V(r.entre(-0.8, 0.8), r.entre(-1.1, 0.4), 0.25), hasta: D.tierra.clone().add(V(r.entre(-0.5, 0.5), r.entre(-0.35, 0.35), 0.4)), demora: i * 0.045 };
        });
        tocable(clavo, 'clavo');
        return {
          eq: null,
          tag: ['metal: “agua endurecida”', 'la humedad le quita el brillo', 'parece volverse tierra'],
          dib(a1, a2, reloj) {
            metal.color.set('#A9B2C3').lerp(new THREE.Color('#8A6A55'), a1 * 0.6 + a2 * 0.4);
            metal.metalness = 0.75 - 0.6 * a1;
            manchas.forEach(x => { const k = tramo(a1 * 0.7 + a2 * 0.3, x.demora, x.demora + 0.4); x.m.visible = k > 0.02; x.m.scale.setScalar(x.s * Math.max(0.001, k)); });
            gotas.forEach(x => { x.q.visible = a1 > 0.05; x.q.position.set(x.p.x, x.p.y + Math.sin(reloj * 2 + x.f) * 0.08, x.p.z); });
            polvo.forEach(x => { const k = tramo(a2, x.demora, x.demora + 0.4); x.m.visible = a2 > x.demora; x.m.position.lerpVectors(x.desde, x.hasta, k); });
          },
        };
      },
      actual(g) {
        const r = azar(19);
        const bloque = new THREE.Group(); bloque.position.y = -1.15; g.add(bloque);
        const matFe = mat({ color: '#9AA6BC', roughness: 0.3, metalness: 0.45 });
        const matOx = mat({ color: '#9C4A1C', roughness: 0.9 });
        const hierro = [];
        for (let fila = 0; fila < 3; fila++) for (let col = 0; col < 7; col++) for (let prof = 0; prof < 2; prof++) {
          const m = new THREE.Mesh(GEO.esfera, matFe); m.scale.setScalar(0.27); bloque.add(m);
          const casa = V((col - 3) * 0.54, (fila - 1) * 0.5, prof * 0.52 - 0.26);
          const suelto = casa.clone().add(V(r.entre(-0.13, 0.13), r.entre(0.02, 0.28), r.entre(-0.1, 0.1)));
          m.position.copy(casa);
          hierro.push({ m, casa, suelto, arriba: fila === 2, demora: r.entre(0, 0.5) });
        }
        const oxig = [V(-2.15, 0.85), V(0.1, 1.35), V(2.15, 0.9)].map((p, i) => { const m = miniMolecula('o2', 0.5); g.add(m); return { m, casa: p, meta: V((i - 1) * 1.35, -0.2, 0.35), f: r.entre(0, 6), demora: i * 0.1 }; });
        const aguas = [V(-1.25, 1.55), V(-0.65, 0.5), V(0.95, 0.6), V(1.5, 1.65)].map((p, i) => { const m = miniMolecula('h2o', 0.45); g.add(m); return { m, casa: p, meta: V((i - 1.5) * 0.95, -0.25, 0.42), f: r.entre(0, 6), demora: 0.05 + i * 0.08 }; });
        const enRed = Array.from({ length: 11 }, (_, i) => {
          const m = new THREE.Mesh(GEO.esfera, matElemento('O')); bloque.add(m);
          m.position.set(-1.6 + i * 0.32 + r.entre(-0.08, 0.08), 0.68 + (i % 2) * 0.22, r.entre(0.1, 0.5));
          return { m, demora: r.entre(0.05, 0.55) };
        });
        const donde = letrero('superficie del clavo (muy ampliada)', 0.4); donde.position.set(0, -2.25, 0); g.add(donde);
        tocable(bloque, 'clavo');
        return {
          eq: SIT.clavo.actual.ecuacion,
          tag: ['hierro, oxígeno y agua', 'reaccionan en la superficie', 'herrumbre: Fe₂O₃·nH₂O'],
          dib(a1, a2, reloj) {
            donde.visible = !st.ecuacion || a2 < 0.02;
            [...oxig, ...aguas].forEach(q => {
              const k = tramo(a1, q.demora, q.demora + 0.6);
              q.m.position.lerpVectors(q.casa, q.meta, k).add(V(Math.sin(reloj * 1.6 + q.f) * 0.1 * (1 - k), Math.cos(reloj * 2 + q.f) * 0.1 * (1 - k)));
              q.m.rotation.set(0, reloj * 0.6 * (1 - k) + q.f, q.f * (1 - k));
              q.m.visible = a2 < 0.45;
            });
            hierro.forEach(x => {
              const k = x.arriba ? tramo(a2, x.demora, x.demora + 0.4) : 0;
              x.m.material = k > 0.5 ? matOx : matFe;
              x.m.position.lerpVectors(x.casa, x.suelto, k);
            });
            enRed.forEach(x => { const k = tramo(a2, x.demora, x.demora + 0.35); x.m.visible = k > 0.02; x.m.scale.setScalar(0.2 * Math.max(0.001, k)); });
          },
        };
      },
    },
    sal: {
      antigua(g, propios) {
        const D = destinos('sal', g, propios), r = azar(23);
        const olla = new THREE.Group(); olla.position.y = -0.55; g.add(olla); olla.add(vaso());
        const liquido = new THREE.Mesh(GEO.cil, propio(agua('#3D8FE0', 0.5))); liquido.scale.set(1.12, 1.45, 1.12); liquido.position.y = -0.2; olla.add(liquido);
        const blanco = mat({ color: '#F4F6FA', roughness: 0.35, emissive: new THREE.Color('#5A6070'), emissiveIntensity: 0.25 });
        const geoGrano = propio(new THREE.BoxGeometry(1, 1, 1));
        const granos = Array.from({ length: 11 }, (_, i) => {
          const m = new THREE.Mesh(geoGrano, blanco); g.add(m);
          return { m, desde: V(r.entre(-0.55, 0.55), 0.85 + r.entre(-0.2, 0.35), r.entre(-0.3, 0.3)), hasta: V(r.entre(-0.75, 0.75), -1.3 + r.entre(0, 0.2), r.entre(-0.5, 0.5)), s: r.entre(0.2, 0.32), demora: i * 0.05, gi: r.entre(0, 3) };
        });
        const brillos = Array.from({ length: 8 }, (_, i) => {
          const m = new THREE.Mesh(GEO.esferaB, matGota); m.scale.setScalar(0.11); g.add(m);
          return { m, desde: V(r.entre(-0.7, 0.7), -0.9, 0.4), hasta: D.agua.clone().add(V(r.entre(-0.45, 0.45), r.entre(-0.35, 0.35), 0.45)), demora: 0.25 + i * 0.05 };
        });
        tocable(olla, 'sal');
        return {
          eq: null,
          tag: ['sal: seca, como la tierra', 'los granos se deshacen', '¿se volvió agua?'],
          dib(a1, a2) {
            granos.forEach(x => {
              const k = tramo(a1, x.demora, x.demora + 0.45);
              x.m.position.lerpVectors(x.desde, x.hasta, k);
              x.m.rotation.set(x.gi + k * 2, x.gi * 2 + k, 0);
              const queda = 1 - tramo(a2, x.demora, x.demora + 0.4);
              x.m.scale.setScalar(x.s * (1 - 0.35 * tramo(a1, 0.6, 1)) * Math.max(0.001, queda));
              x.m.visible = queda > 0.03;
            });
            brillos.forEach(x => { const k = tramo(a2, x.demora, x.demora + 0.35); x.m.visible = k > 0.02 && k < 0.99; x.m.position.lerpVectors(x.desde, x.hasta, k); });
          },
        };
      },
      actual(g) {
        const r = azar(29);
        const cristal = new THREE.Group(); cristal.position.y = -0.15; g.add(cristal);
        const iones = [], X = V(1, 0, 0), H1 = V(Math.cos(MEDIO), Math.sin(MEDIO), 0);
        for (let i = 0; i < 2; i++) for (let j = 0; j < 2; j++) for (let k = 0; k < 2; k++) {
          const na = (i + j + k) % 2 === 0;
          const casa = V((i - 0.5) * 0.78, (j - 0.5) * 0.78, (k - 0.5) * 0.78);
          // se separan en abanico: cuatro hacia los lados de arriba y cuatro hacia los de abajo
          const lejos = V((i - 0.5) * 2 * (k ? 1.25 : 2.35), (j - 0.5) * 2 * (k ? 1.55 : 0.75), (k - 0.5) * 0.9);
          const nodo = new THREE.Group(); nodo.position.copy(casa); cristal.add(nodo);
          const ion = new THREE.Mesh(GEO.esfera, matElemento(na ? 'Na' : 'Cl')); ion.scale.setScalar(na ? 0.27 : 0.4); nodo.add(ion);
          const sig = spriteSimbolo(na ? 'Na⁺' : 'Cl⁻', na ? 0.32 : 0.36); sig.material.depthTest = false; sig.renderOrder = 12; nodo.add(sig);
          // dos moléculas de agua por ion, hacia afuera del cristal
          const fuera = casa.clone().normalize();
          const lado = new THREE.Vector3().crossVectors(fuera, V(0, 1, 0)).normalize();
          const aguas = [1, -1].map(s => {
            const dir = fuera.clone().multiplyScalar(0.45).addScaledVector(lado, s * 0.9).normalize();
            const m = aguaOrientable(); cristal.add(m);
            const q = new THREE.Quaternion().setFromUnitVectors(na ? X : H1, na ? dir : dir.clone().negate());
            const libre = V(r.entre(-2.9, 2.9), r.entre(-1.5, 1.9), r.entre(-0.9, 0.9));
            if (libre.length() < 1.5) libre.setLength(1.7 + r() * 0.5);
            return { m, dir, q, q0: new THREE.Quaternion().setFromEuler(new THREE.Euler(r.entre(0, 6), r.entre(0, 6), 0)), libre, d: na ? 0.56 : 0.78, f: r.entre(0, 6) };
          });
          iones.push({ nodo, casa, lejos, aguas, demora: (j ? 0 : 0.2) + r.entre(0, 0.15) });
        }
        tocable(cristal, 'sal');
        return {
          eq: SIT.sal.actual.ecuacion,
          tag: ['cristal de sal, NaCl', 'el agua rodea los iones', 'iones disueltos en agua'],
          dib(a1, a2, reloj) {
            iones.forEach(x => {
              const k = tramo(a2, x.demora, x.demora + 0.6);
              x.nodo.position.lerpVectors(x.casa, x.lejos, k);
              x.aguas.forEach(w => {
                const c = tramo(a1, 0, 0.9);
                const cerca = x.nodo.position.clone().addScaledVector(w.dir, w.d);
                const vaiven = V(Math.sin(reloj * 1.8 + w.f) * 0.07, Math.cos(reloj * 2.2 + w.f) * 0.07);
                w.m.position.lerpVectors(w.libre, cerca, c).addScaledVector(vaiven, 1 - c * 0.7);
                w.m.quaternion.slerpQuaternions(w.q0, w.q, c);
              });
            });
          },
        };
      },
    },
  };

  const cabecera = { antigua: 'Mirada antigua', actual: 'Mirada actual' };
  function escena(sit, vista, propios) {
    const k = `${sit}|${vista}|${propios}`;
    let es = escenas.get(k);
    if (es) return es;
    const g = new THREE.Group(); g.visible = false; raiz.add(g);
    es = CREAR[sit][vista](g, propios);
    es.g = g;
    es.rot = etiqueta(es.tag[0], vista === 'antigua' && !propios ? 0.58 : 0.5, vista === 'antigua' && !propios ? 1.7 : 2.6, { color: '#B4411A', borde: '#F1C7B4' }); es.rot.userData.prio = 2; g.add(es.rot);
    if (es.eq) { es.ecu = etiqueta(es.eq, 0.44, -2.75); es.ecu.userData.prio = 1; g.add(es.ecu); }
    es.cab = etiqueta(cabecera[vista], 0.55, 3.45, { color: '#1E5AA8', borde: '#BBD3F5' }); es.cab.userData.prio = 3; g.add(es.cab);
    escenas.set(k, es);
    return es;
  }
  // separador para la vista comparada
  const divisor = new THREE.Mesh(GEO.cil, matLinea); divisor.scale.set(0.025, 6.2, 0.025); divisor.position.set(0, 0.35, 0); raiz.add(divisor);

  let visibles = []; // [escena, lado]  lado: -1 izquierda, 0 centro, 1 derecha
  function armar() {
    escenas.forEach(es => { es.g.visible = false; });
    visibles = [];
    if (st.sit) {
      if (st.comparar) visibles = [[escena(st.sit, 'antigua', true), -1], [escena(st.sit, 'actual', false), 1]];
      else visibles = [[escena(st.sit, st.vista, false), 0]];
    }
    visibles.forEach(([es, lado]) => { es.g.visible = true; es.g.position.set(0, 0, 0); es.cab.visible = lado !== 0; });
    divisor.visible = st.comparar && !!st.sit;
    const verCuadro = !st.comparar && (st.vista === 'antigua' || !st.sit);
    cuadro.visible = verCuadro;
    inicio.visible = !st.sit;
    ORDEN.forEach(k => { iconos[k].visible = st.vista === 'antigua'; modernos[k].visible = st.vista === 'actual'; });
    etqCual.forEach(s => { s.visible = st.cual && st.vista === 'antigua'; });
    ORDEN.forEach(k => { poner(etqNom[k], NOMBRES[st.vista][k]); etqNom[k].visible = st.nombres; });
    dibujar(rep.estado(), reloj);
  }

  const caja = (x, y0, y1) => new THREE.Box3(V(-x, y0, -0.5), V(x, y1, 0.5));
  const cajaActual = () => (st.comparar ? caja(6.9, -3.2, 3.85) : cuadro.visible ? caja(6.4, -5.5, 5.6) : caja(3.6, -3.1, 3.05));
  const DIR = V(0, 0.08, 1);
  const encuadrar = () => app.encuadrarLibre(cajaActual(), DIR);

  /* ---------- controles ---------- */
  const car = carrusel(app, {
    items: IDS.map(id => ({ id, t: SIT[id].t, mini: MINI[id] })), valor: null, etiqueta: 'Situaciones', vacio: 'Elija una situación', unidad: 'situaciones',
    alCambiar: (id) => elegir(id, false),
  });
  const textos = franja();
  let listo = false;
  const rep = reproductor({
    pasos: SIT.agua.pasos.map(t => ({ t, dur: 3.6 })), accion: { texto: 'Calentar', icono: ICONO_LLAMA },
    alCambiar: (e) => {
      if (!listo) return;
      if (!st.sit) { if (e.andando) queueMicrotask(() => elegir('agua', true)); return; }
      contar(e);
    },
  });
  const comparar = interruptor('Comparar lado a lado', false, (v) => {
    st.comparar = v;
    if (v && !st.sit) { elegir('agua', false); return; }
    selector.poner(v ? '' : st.vista);
    armar(); encuadrar(); contar(rep.estado());
  }, 'Ver la mirada antigua y la actual al mismo tiempo');
  const capas = menuCapas(app, [
    { id: 'cual', t: 'Cualidades', v: true, alCambiar: (v) => { st.cual = v; armar(); } },
    { id: 'nom', t: 'Nombres de los elementos', v: true, alCambiar: (v) => { st.nombres = v; armar(); } },
    { id: 'ec', t: 'Ecuación', v: true, alCambiar: (v) => { st.ecuacion = v; armar(); } },
  ]);
  const selector = segmentado([['antigua', `${ICONO_ANTIGUA}<span>Mirada antigua</span>`], ['actual', `${ICONO_ACTUAL}<span>Mirada actual</span>`]], st.vista, (v) => {
    st.vista = v;
    if (st.comparar) { st.comparar = false; comparar.poner(false); }
    selector.poner(v);
    armar(); encuadrar(); contar(rep.estado());
  }, 'selector-grande');
  selector.setAttribute('aria-label', 'Mirada');
  selector.querySelectorAll('.segb').forEach(b => { b.title = b.textContent; b.setAttribute('aria-label', b.textContent); });

  /* ---------- subtítulo y pregunta de cierre ---------- */
  function contar(e) {
    if (!st.sit) {
      textos.poner(st.vista === 'antigua'
        ? { html: 'Para Empédocles y Aristóteles, todo estaba hecho de <b>fuego, aire, agua y tierra</b>. Toque la <b>gota</b> o el <b>leño</b>.', detalle: 'Cada elemento tenía dos cualidades. Si una cambiaba, un elemento se transformaba en otro.' }
        : { html: 'Hoy sabemos que <b>ninguno de los cuatro</b> es un elemento químico.', detalle: 'Un elemento químico está formado por un solo tipo de átomo, como el oxígeno o el hierro. El agua es un compuesto, el aire y la tierra son mezclas, y el fuego es algo que les pasa a las sustancias al reaccionar.' });
      return;
    }
    if (e.fin) { preguntar(); return; }
    const S = SIT[st.sit], n = `<b>Paso ${e.paso + 1} de 3.</b> `;
    if (st.comparar) textos.poner({ html: `<b>Antes:</b> ${S.antigua.pasos[e.paso]}<br><b>Hoy:</b> ${S.actual.pasos[e.paso]}`, detalle: `<p><b>Antes.</b> ${S.antigua.detalle}</p><p><b>Hoy.</b> ${S.actual.detalle}</p>` });
    else textos.poner({ html: n + S[st.vista].pasos[e.paso] + (e.nuevo ? ` Apriete <b>${S.verbo}</b>.` : ''), detalle: S[st.vista].detalle });
  }
  let preguntaPuesta = '', par = null;
  function preguntar() {
    const id = st.sit, S = SIT[id], r = st.resp[id];
    // modo docente: tocar solo marca; la respuesta sale con “Mostrar respuesta”
    const oculta = respuestaOculta(app) && !r;
    const clave = `${id}|${r || ''}|${oculta ? st.marca[id] : ''}`;
    if (preguntaPuesta === clave && textos.querySelector('.preg')) return;
    preguntaPuesta = clave;
    const anotar = (ok) => { sonido.tocar(ok ? 'acierto' : 'aviso'); st.resp[id] = ok ? 'ok' : 'no'; if (ok) { hito(HITOS, id); car.marcar(id, true); } };
    const responder = (si) => {
      if (respuestaOculta(app)) { st.marca[id] = si; delete st.resp[id]; } else anotar(si === S.nueva);
      preguntar();
    };
    const mostrar = () => { if (st.marca[id] === S.nueva) anotar(true); else st.resp[id] = 'vista'; preguntar(); };
    const bien = r === 'ok' || r === 'vista';
    const opcion = (t, valor) => {
      const b = boton(t, () => responder(valor), bien && S.nueva === valor ? 'primario' : '');
      if (oculta && st.marca[id] === valor) b.dataset.elegida = '';
      return b;
    };
    const cont = h('div', { class: 'preg' },
      h('b', {}, 'Con lo que hoy sabemos: ¿apareció una sustancia nueva?'),
      opcion('Sí', true), opcion('No', false),
      oculta ? h('div', { class: 'preg-fila' }, botonMostrar(mostrar)) : r ? h('div', { class: 'preg-fila' },
        h('p', { class: `preg-res ${bien ? 'ok' : 'no'}`, html: r === 'ok' ? `✓ ${S.nueva ? 'Sí' : 'No'}. ${S.si}` : r === 'vista' ? `Respuesta: <b>${S.nueva ? 'Sí' : 'No'}</b>. ${S.si}` : `Todavía no. ${S.pista}` }),
        bien ? boton('Siguiente ▶', () => elegir(IDS[(IDS.indexOf(id) + 1) % IDS.length], false), '', 'Ir a la situación siguiente') : null) : null);
    textos.contenido(cont);
  }

  function elegir(id, andar) {
    st.sit = id;
    if (par) par.poner('experimento');
    preguntaPuesta = '';
    car.poner(id);
    rep.configurar(SIT[id].pasos.map(t => ({ t, dur: 3.6 })), { texto: SIT[id].verbo, icono: SIT[id].icono });
    selector.poner(st.comparar ? '' : st.vista);
    armar(); encuadrar(); contar(rep.estado());
    if (andar) rep.reproducir();
  }
  function volver() {
    st.sit = null; st.comparar = false; comparar.poner(false);
    if (par) par.poner('modelo');
    car.poner(null);
    rep.configurar(SIT.agua.pasos.map(t => ({ t, dur: 3.6 })), { texto: 'Calentar', icono: ICONO_LLAMA });
    selector.poner(st.vista);
    armar(); encuadrar(); contar(rep.estado());
  }

  /* ---------- dibujo de cada cuadro ---------- */
  let reloj = 0;
  const derecha = new THREE.Vector3();
  function dibujar(e, t) {
    const a1 = e.paso >= 2 ? 1 : e.paso === 1 ? e.k : 0;
    const a2 = e.paso === 2 ? e.k : 0;
    if (visibles.some(([, lado]) => lado)) {
      derecha.set(1, 0, 0).applyQuaternion(app.camera.quaternion); derecha.y = 0; derecha.normalize();
    }
    visibles.forEach(([es, lado]) => {
      if (lado) es.g.position.copy(derecha).multiplyScalar(lado * 3.65);
      es.dib(a1, a2, t, e);
      poner(es.rot, es.tag[e.paso], { color: '#B4411A', borde: '#F1C7B4' });
      if (es.ecu) es.ecu.visible = st.ecuacion && e.paso === 2;
    });
  }

  /* ---------- panel ---------- */
  app.panel.append(
    texto('Hace unos 2500 años, <b>Empédocles</b> propuso que todo estaba hecho de <b>fuego, aire, agua y tierra</b>, y <b>Aristóteles</b> les dio cualidades: caliente o frío, seco o húmedo.'),
    seccion('Qué hacer', texto('Elija una situación, apriete el botón y mire los tres pasos en las dos miradas. Al final, responda la pregunta.')),
    seccion('Para conversar', lista([
      'En la mirada antigua, ¿qué cualidad cambia cuando el agua “se convierte” en aire?',
      '¿Por qué hoy decimos que el agua no es un elemento? (Pista: está formada por hidrógeno y oxígeno.)',
      'El fuego, ¿es una sustancia o algo que les pasa a las sustancias?',
      '¿Cómo podría recuperar la sal que disolvió en el agua?',
    ])),
    boton('Volver a los cuatro elementos', volver),
  );
  // el mismo par que en los demás modelos: el modelo de los antiguos o las experiencias para ponerlo a prueba
  par = segmentado([['experimento', 'Experimento'], ['modelo', 'Modelo']], 'modelo', (v) => { if (v === 'modelo') volver(); else if (!st.sit) elegir('agua', false); }, 'par-vista');
  par.setAttribute('aria-label', 'Experimento o modelo');
  const fila = h('div', { class: 'fila-centro', 'data-reserva': true }, par, selector);
  app.centro.append(fila);
  controlesPantalla(app, car, sepDock(), rep, sepDock(), comparar, capas);
  ponerRelato(textos);
  definirHitos(HITOS, IDS.length);
  IDS.forEach(id => { if (tieneHito(HITOS, id)) car.marcar(id, true); });
  listo = true;
  armar(); contar(rep.estado()); encuadrar();

  // cuando los selectores de arriba cambian de alto, cambia el espacio libre: se ajusta el acercamiento sin cambiar el ángulo
  let altoCentro = 0;
  const observador = new ResizeObserver(() => {
    const alto = fila.offsetHeight;
    if (alto === altoCentro) return;
    const primero = !altoCentro; altoCentro = alto;
    if (primero || !app.libreCfg) return;
    app.encuadrarLibre(cajaActual(), app.camera.position.clone().sub(app.controls.target));
    app.libreCfg.dir = DIR;
  });
  observador.observe(fila);

  return {
    actualizar(dt, t) {
      reloj += dt;
      const e = rep.actualizar(dt);
      dibujar(e, reloj);
      if (cuadro.visible) {
        iconos.fuego.userData.llama.userData.vivir(reloj);
        iconos.aire.rotation.z = Math.sin(reloj * 0.8) * 0.15; iconos.aire.children.forEach((c, i) => { c.rotation.z += dt * (0.6 + i * 0.3); });
        ORDEN.forEach((k, i) => { modernos[k].children.forEach((c, j) => { c.rotation.y += dt * 0.4; c.position.y += Math.sin(reloj * 1.5 + i + j) * 0.002; }); });
      }
      clics.actualizar(dt, t);
    },
    salir() { observador.disconnect(); clics.limpiar(); des.forEach(x => x.dispose()); },
    caja: cajaActual,
    alTocar(ray) { return clics.alTocar(ray); },
    alPasar(ray) { return clics.alPasar(ray); },
  };
}
