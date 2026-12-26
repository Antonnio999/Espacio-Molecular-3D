// OA 17 · Panel de evidencias: seis situaciones de la casa y del colegio. Se mira lo que pasa, se marcan las pistas
// (gas, color, sólido nuevo, calor o luz, olor) y se decide si hubo una reacción química o un cambio físico.
import * as THREE from 'three';
import { h, seccion, reproductor, carrusel, ponerTexto, IC } from '../../ui.js';
import { texto, liberarGrupo, crearClickeables, miniAtomos } from '../comun.js';
import { taller, cierre, v3 } from './taller.js';
import { montar, enTramo, vaso, fuego, nube, azar } from './reac_comun.js';
import { mesa, torno, juntar, cajita, manga, cristales, geoClavo, burbujas as burbujasDe, velo, humo, termometro, enLiquido, ORDEN_DENTRO } from '../../piezas.js';
import { sonido } from '../../sonido.js';
import { crearRitmo, crearCruce } from '../../sonido_app.js';

export const PISTAS = [['gas', 'Gas'], ['color', 'Cambio de color'], ['solido', 'Sólido nuevo'], ['calor', 'Calor o luz'], ['olor', 'Olor nuevo']];
const PASOS = [{ t: 'Antes', dur: 2.5 }, { t: 'Algo ocurre', dur: 3.5 }, { t: 'Resultado', dur: 2.5 }];
const PISO = -2.3;

export const CASOS = [
  { id: 'bicarbonato', n: 'Vinagre + bicarbonato', mini: ['C', 'O'], verbo: 'Echar', quimica: true, ve: ['gas', 'calor'],
    antes: 'Vinagre en un vaso y bicarbonato en la cuchara.',
    despues: 'Salen muchas burbujas y el vaso se enfría un poco.',
    si: 'El gas es CO₂, que antes no estaba: es una reacción química.',
    ec: 'NaHCO₃ + CH₃COOH → CH₃COONa + CO₂ + H₂O' },
  { id: 'cobre', n: 'Clavo en sulfato de cobre', mini: ['Fe', 'Cu'], verbo: 'Sumergir', quimica: true, ve: ['color', 'solido'],
    antes: 'Un clavo de hierro y una disolución azul de sulfato de cobre.',
    despues: 'El clavo queda cubierto de cobre rojizo y el azul se apaga (toma unos minutos).',
    si: 'Apareció cobre sólido y la disolución cambió: es una reacción química.',
    ec: 'Fe + CuSO₄ → FeSO₄ + Cu' },
  { id: 'cal', n: 'Soplar en agua de cal', mini: ['Ca', 'O'], verbo: 'Soplar', quimica: true, ve: ['color', 'solido'],
    antes: 'Agua de cal transparente y una pajita.',
    despues: 'El líquido se pone blanco: aparecen granitos sólidos que bajan al fondo (un precipitado).',
    si: 'El CO₂ del aliento forma carbonato de calcio, un sólido nuevo: es una reacción química.',
    ec: 'Ca(OH)₂ + CO₂ → CaCO₃ + H₂O' },
  { id: 'papel', n: 'Quemar un papel', mini: ['C', 'H'], verbo: 'Encender', quimica: true, ve: ['gas', 'color', 'solido', 'calor', 'olor'],
    antes: 'Una hoja de papel (sobre todo celulosa) y aire.',
    despues: 'Hay llama y humo, el papel se pone negro, huele a quemado y queda ceniza.',
    si: 'La celulosa y el oxígeno forman CO₂, agua y ceniza: es una reacción química (una combustión).',
    ec: 'papel + O₂ → CO₂ + H₂O + ceniza + energía' },
  { id: 'hervir', n: 'Hervir agua', mini: ['O', 'H'], verbo: 'Calentar', quimica: false, ve: ['gas'],
    antes: 'Agua en un vaso sobre una cocinilla.',
    despues: 'Salen burbujas y vapor. Las burbujas son agua en estado gaseoso.',
    si: 'Hay gas, pero sigue siendo H₂O: es un cambio de estado, no una reacción.',
    ec: 'H₂O(l) → H₂O(g)' },
  { id: 'hielo', n: 'Derretir hielo', mini: ['H', 'O'], verbo: 'Dejar al aire', quimica: false, ve: [],
    antes: 'Cubos de hielo en un vaso, en una sala tibia.',
    despues: 'El hielo se derrite y queda agua. No aparece ninguna sustancia nueva.',
    si: 'Sigue siendo agua (H₂O), solo que en otro estado: no apareció ninguna sustancia nueva. Por eso es un cambio físico.',
    ec: 'H₂O(s) → H₂O(l)' },
];

/* ---------- el montaje de cada caso: dibujar(k de 0 a 1, reloj) ---------- */
const VINAGRE = '#EAD9A0', AGUA = '#A9D3F0';
// granos parados en el fondo redondo del vaso, sin salirse
const enDisco = (i, r, k = 2) => { const a = azar(i, k) * 6.28, q = r * Math.sqrt(azar(i, k + 1)); return [Math.cos(a) * q, Math.sin(a) * q]; };
const MONTAJES = {
  bicarbonato(tl) {
    const v = vaso(tl, 0, PISO, 1.5, 3.2);
    const cuchara = new THREE.Group(); tl.raiz.add(cuchara);
    const plato = torno([[0, -0.2], [0.26, -0.16], [0.44, -0.04], [0.5, 0.05], [0.47, 0.06], [0.41, -0.01], [0.24, -0.12], [0, -0.15]], 28);
    tl.malla(tl.guardar(juntar([[plato, [0, 0, 0], [0, 0, 0], [1.15, 1, 0.9]], [manga([[0.5, 0.03, 0], [0.8, 0.12, 0], [1.3, 0.16, 0], [1.8, 0.12, 0]], 0.075, 8), [0, 0, 0], [0, 0, 0], [1, 0.7, 1.5]]])), tl.mat({ color: '#AEB6C2', metalness: 0.7, roughness: 0.3 }), 0, 0, 0, cuchara);
    const polvo = tl.mat({ color: '#FFFFFF', roughness: 0.95 });
    const monton = tl.bola(0.4, polvo, 0, 0.0, 0, cuchara); monton.scale.y = 0.2;
    const caen = nube(tl, 40, polvo), gas = burbujasDe(tl, { n: 70, radio: 1.2, r: 0.1, puntos: 16 }); // CO₂
    const tubo = termometro(tl, { x: 0.75, y: PISO + 0.24, z: 0.2, r: 0.085, alto: 3.9 }); tubo.g.rotation.z = -0.15;
    tl.cartel('Vinagre', 0.42, -2.55, PISO + 0.8, 0.6);
    tl.cartel('Bicarbonato', 0.42, 3.4, 2.05, 0);
    const grados = tl.cartel('Termómetro: 21 °C', 0.42, 3.4, PISO + 0.8, 0.6);
    return (k, t) => {
      const acerca = enTramo(k, 0, 0.25);
      cuchara.position.set(2.6 - 2.5 * acerca, 1.55, 0); cuchara.rotation.z = 0.5 * enTramo(k, 0.2, 0.32);
      monton.visible = k < 0.28;
      caen.poner((i) => {
        const q = (k - 0.24 - azar(i) * 0.1) / 0.1;
        return q < 0 || q > 1 ? null : [-0.35 + (azar(i, 2) - 0.5) * 0.6, 1.4 - 2.4 * q * q, (azar(i, 3) - 0.5) * 0.6, 0.05];
      });
      const sube = enTramo(k, 0.32, 0.6), fin = enTramo(k, 0.75, 1), nivel = 0.42 + 0.3 * sube * (1 - 0.6 * fin);
      v.liquido(nivel, VINAGRE, 0.38);
      gas.poner(t, PISO + 0.2, PISO + 3.2 * nivel, sube * (1 - 0.8 * fin));
      const T = 21 - 4 * enTramo(k, 0.35, 0.8); tubo.poner((T + 10) / 120);
      tl.escribir(grados, `Termómetro: ${Math.round(T)} °C`);
    };
  },
  cobre(tl) {
    const v = vaso(tl, 0, PISO, 1.6, 3.2);
    const clavo = new THREE.Group(); tl.raiz.add(clavo); clavo.rotation.z = -0.1;
    const cobre = tl.mat({ color: '#B4602C', metalness: 0.45, roughness: 0.7, transparent: true, opacity: 0 });
    tl.malla(tl.guardar(geoClavo()), tl.mat({ color: '#8A93A6', metalness: 0.7, roughness: 0.35 }), 0, 0, 0, clavo);
    const capa = tl.cil(0.16, 2.2, cobre, 0, -0.3, 0, clavo); capa.renderOrder = 2.4;
    const granos = cristales(tl, { tipo: 'grano', n: 200, material: tl.mat({ color: '#B4602C', metalness: 0.45, roughness: 0.7, flatShading: true }), enAgua: true, padre: clavo });
    tl.cartel('Sulfato de cobre', 0.42, -3.2, PISO + 1.1, 0.6);
    tl.cartel('Clavo de hierro', 0.42, 3, 1.7, 0);
    const azul = new THREE.Color('#1F7BE0'), palido = new THREE.Color('#8FC9BE'), tono = new THREE.Color();
    return (k) => {
      clavo.position.set(0.1, 2.3 - 2.55 * enTramo(k, 0.02, 0.3), 0);
      const q = enTramo(k, 0.32, 0.95);
      cobre.opacity = q; capa.visible = q > 0.02;
      granos.poner((i) => (azar(i) > q ? null : [Math.cos(i * 2.4) * 0.17, -1.5 + 2.3 * azar(i, 2), Math.sin(i * 2.4) * 0.17, 0.035 + 0.05 * azar(i, 3) * q]));
      v.liquido(0.72, tono.copy(azul).lerp(palido, q), 0.4 - 0.06 * q);
    };
  },
  cal(tl) {
    const v = vaso(tl, 0, PISO, 1.6, 3.2);
    // la pajita es un tubo: se ve la boca por donde se sopla
    tl.malla(tl.guardar(new THREE.LatheGeometry([[0.075, -1.92], [0.11, -1.92], [0.11, 1.92], [0.075, 1.92], [0.075, -1.92]].map(([x, y]) => new THREE.Vector2(x, y)), 16)), tl.mat({ color: '#D9824A', roughness: 0.6 }), 1.45, PISO + 2.7, 0).rotation.z = -0.64;
    const aliento = burbujasDe(tl, { n: 34, radio: 0.28, r: 0.09, puntos: 6, x: 0.35 });
    const solido = nube(tl, 150, tl.mat({ color: '#FFFFFF', roughness: 0.9 }));
    tl.cartel('Agua de cal', 0.42, -3, PISO + 1.1, 0.6);
    tl.cartel('Pajita: aliento con CO₂', 0.42, 4.7, 1.55, 0);
    const claro = new THREE.Color('#C3E0F3'), blanco = new THREE.Color('#FFFFFF'), tono = new THREE.Color();
    return (k, t) => {
      const q = enTramo(k, 0.3, 0.8);
      v.liquido(0.7, tono.copy(claro).lerp(blanco, q), 0.3 + 0.1 * q); // lo blanco son los granitos del precipitado
      aliento.poner(t, PISO + 1.15, PISO + 3.2 * 0.7, k < 0.1 || k > 0.82 ? 0 : 1);
      const baja = enTramo(k, 0.55, 1);
      solido.poner((i) => {
        if (azar(i) > q) return null;
        const [x, z] = enDisco(i, 1.32);
        return [x, PISO + 0.2 + (0.2 + 1.75 * azar(i, 4)) * (1 - baja) + 0.16 * azar(i, 5), z, 0.06];
      });
    };
  },
  papel(tl) {
    tl.malla(tl.guardar(torno([[0, 0], [1.5, 0], [2.05, 0.14], [2.25, 0.3], [2.3, 0.31], [2.24, 0.34], [2.02, 0.2], [1.46, 0.07], [0, 0.07]])), tl.mat({ color: '#CDD4DF', roughness: 0.4 }), 0, PISO, 0);
    // una hoja de verdad: delgada y apenas curvada
    const forma = tl.guardar(new THREE.PlaneGeometry(2.2, 2.6, 14, 12)), P = forma.attributes.position;
    for (let i = 0; i < P.count; i++) P.setZ(i, 0.16 * Math.cos(P.getX(i) * 1.5) + 0.12 * Math.sin(P.getY(i) * 1.1 + 0.6));
    forma.computeVertexNormals();
    const hojaM = tl.mat({ color: '#FFFFFF', roughness: 0.9, side: THREE.DoubleSide }), hoja = tl.malla(forma, hojaM, 0, PISO + 1.5, 0);
    const llama = fuego(tl, ['#E8401C', '#FF8A1F', '#FFD34D'], 0.7, PISO + 0.3, 0.35, 1.1);
    const sale = humo(tl, { x: 0.3, y: PISO + 1.3, ancho: 1.1, alto: 3.3, r: 0.34 });
    const ceniza = cristales(tl, { tipo: 'grano', n: 70, material: tl.mat({ color: '#6E7480', roughness: 1, flatShading: true }) });
    tl.cartel('Papel', 0.42, -2.6, PISO + 1.6, 0.4);
    const blanco = new THREE.Color('#FFFFFF'), negro = new THREE.Color('#17181C');
    return (k, t) => {
      const q = enTramo(k, 0.25, 0.85);
      hojaM.color.copy(blanco).lerp(negro, enTramo(k, 0.22, 0.6));
      const alto = 2.6 * (1 - 0.88 * q);
      hoja.scale.set(1 - 0.35 * q, alto / 2.6, 1 + q); hoja.position.y = PISO + 0.12 + alto / 2;
      llama.vivir(t, enTramo(k, 0.12, 0.3) * (1 - enTramo(k, 0.8, 0.95)));
      llama.g.position.y = PISO + 0.3 + 0.2 * alto;
      sale.vivir(t, enTramo(k, 0.26, 0.4) * (1 - enTramo(k, 0.85, 0.97)));
      ceniza.poner((i) => { if (azar(i) > q) return null; const [x, z] = enDisco(i, 1.35); return [x, PISO + 0.11 + 0.05 * azar(i, 6), z * 0.8, 0.07 + 0.08 * azar(i, 5)]; });
    };
  },
  hervir(tl) {
    // la cocinilla: el disco se pone rojo solo cuando está encendida
    tl.malla(tl.guardar(juntar([[torno([[0, 0], [1.8, 0], [1.95, 0.06], [1.95, 0.24], [1.86, 0.3], [0, 0.3]])], [new THREE.CylinderGeometry(0.16, 0.18, 0.1, 16), [1.3, 0.16, 1.42], [Math.PI / 2, 0, 0.74]]])), tl.mat({ color: '#7D8899', metalness: 0.4, roughness: 0.45 }), 0, PISO, 0);
    const placa = tl.mat({ color: '#4A5568', roughness: 0.6, emissive: new THREE.Color('#E03A08'), emissiveIntensity: 0 }), FRIA = new THREE.Color('#4A5568'), ROJA = new THREE.Color('#C8431A');
    tl.cil(1.5, 0.08, placa, 0, PISO + 0.33, 0);
    const v = vaso(tl, 0, PISO + 0.38, 1.4, 2.9);
    const gas = burbujasDe(tl, { n: 60, radio: 1.1, r: 0.11, puntos: 12 }), vapor = velo(tl, { y: PISO + 3, ancho: 1.8, alto: 2, r: 0.5 });
    const tubo = termometro(tl, { x: 0.7, y: PISO + 0.62, z: 0.2, r: 0.085, alto: 3.5 }); tubo.g.rotation.z = -0.13;
    tl.cartel('Agua', 0.42, -2.3, PISO + 1.4, 0.6);
    tl.cartel('Cocinilla', 0.42, 3, PISO + 0.25, 0.8);
    const grados = tl.cartel('Termómetro: 20 °C', 0.42, 3.4, PISO + 1.6, 0.4);
    return (k, t) => {
      const T = 20 + 80 * enTramo(k, 0.05, 0.6), nivel = 0.65 - 0.16 * enTramo(k, 0.6, 1);
      const rojo = enTramo(k, 0, 0.2); placa.emissiveIntensity = 0.8 * rojo; placa.color.copy(FRIA).lerp(ROJA, rojo);
      v.liquido(nivel, AGUA, 0.38);
      gas.poner(t, PISO + 0.6, PISO + 0.38 + 2.9 * nivel, enTramo(k, 0.44, 0.66)); // agua en estado gaseoso: aparecen cerca de los 100 °C
      vapor.vivir(t, enTramo(k, 0.5, 0.7));
      tubo.poner((T + 10) / 120);
      tl.escribir(grados, `Termómetro: ${Math.round(T)} °C`);
    };
  },
  hielo(tl) {
    const v = vaso(tl, 0, PISO, 1.7, 3.2);
    const m = enLiquido(tl.mat({ color: '#D3EAFA', opacity: 0.72, roughness: 0.08 })), geo = tl.guardar(cajita(0.95, 0.95, 0.95, 0.14));
    const cubos = [[-0.6, 0, 0.2], [0.55, 0.05, -0.3], [0.05, 0.8, 0.25], [-0.15, 0.2, -0.75]].map(([x, y, z], i) => {
      const c = tl.malla(geo, m, x, PISO + 0.66 + y, z); c.rotation.set(0.3 * i, 0.7 * i, 0.15); c.userData.y = y; c.renderOrder = ORDEN_DENTRO;
      return c;
    });
    tl.cartel('Hielo', 0.42, -2.7, PISO + 1.3, 0.6);
    const grados = tl.cartel('Sala a 22 °C', 0.42, 3, PISO + 1.3, 0.6);
    return (k) => {
      const q = enTramo(k, 0.1, 0.92);
      cubos.forEach((c) => { c.scale.setScalar(Math.max(0.001, 1 - q)); c.visible = q < 0.98; c.position.y = PISO + 0.66 + c.userData.y - 0.2 * q; });
      v.liquido(0.4 * q, AGUA, 0.38);
      tl.escribir(grados, 'Sala a 22 °C');
    };
  },
};

export function escenaEvidencias(app, grupo) {
  const tl = montar(app, grupo, new THREE.Box3(v3(-7.7, -3.3, -1), v3(7.7, 4.1, 1)));
  const fin = cierre(app, 'cotidianas/evidencias', CASOS.map((c) => ({
    id: c.id, q: `${c.n}: ¿hubo una reacción química?`, op: ['Sí, se formó una sustancia nueva', 'No, es la misma sustancia'], ok: c.quimica ? 0 : 1,
    si: c.si, no: c.quimica ? 'Fíjese en lo que hay al final y que no estaba al comienzo.' : 'Pregúntese si la sustancia del final es otra, o la misma en otro estado.',
  })));
  const clics = crearClickeables(app);
  const marcas = Object.fromEntries(CASOS.map((c) => [c.id, new Set()]));
  let caso = CASOS[0], est = null, sub = null, tls = null, juzgado = null, reloj = 0, ultimoPaso = -2;

  /* ---------- el panel de evidencias: cinco tarjetas que se marcan tocándolas ---------- */
  tl.cartel('Panel de evidencias: toque las pistas que observe', 0.46, 0, 3.75, 0);
  const TONOS = { libre: '#C9D1DE', marcada: '#1E6BFF', bien: '#1F8A4C', mal: '#C8323C', falto: '#C98A00' };
  mesa(tl, { ancho: 9.4, fondo: 3.8, alto: 0.3, y: PISO, apoyos: [[0, 0, 1.8]] });
  const placa = tl.guardar(cajita(2.85, 0.86, 0.16, 0.07));
  const tarjetas = PISTAS.map(([id, nombre], i) => {
    const g = new THREE.Group(); g.position.set((i - 2) * 3.05, 2.8, 0); tl.raiz.add(g);
    const m = tl.mat({ color: TONOS.libre, roughness: 0.6 });
    tl.malla(placa, m, 0, 0, -0.1, g);
    const rot = tl.cartel(nombre, 0.46, 0, 0, 0.15, {}, g);
    clics.agregar(g, { nombre: `Marcar “${nombre}”`, punto: null, alClic: () => {
      const s = marcas[caso.id];
      if (s.has(id)) s.delete(id); else s.add(id);
      juzgado = null; pintarTarjetas();
    } });
    return { id, nombre, g, m, rot, estado: 'libre' };
  });
  function pintarTarjetas() {
    const s = marcas[caso.id], acabo = !!juzgado;
    tarjetas.forEach((t) => {
      const marcada = s.has(t.id), estaba = caso.ve.includes(t.id);
      t.estado = !acabo ? (marcada ? 'marcada' : 'libre') : marcada ? (estaba ? 'bien' : 'mal') : estaba ? 'falto' : 'libre';
      t.m.color.set(TONOS[t.estado]);
      tl.escribir(t.rot, { libre: t.nombre, marcada: `✓ ${t.nombre}`, bien: `✓ ${t.nombre}`, mal: `✗ ${t.nombre}`, falto: `Faltó: ${t.nombre}` }[t.estado]);
    });
  }

  const rep = reproductor({ pasos: PASOS, accion: { texto: CASOS[0].verbo, icono: IC.play } });
  const car = carrusel(app, { etiqueta: 'Situación', valor: caso.id, unidad: 'situaciones', alCambiar: (id) => poner(id),
    items: CASOS.map((c) => ({ id: c.id, t: c.n, mini: miniAtomos(c.mini) })) });
  const queHay = h('p', { class: 'ptxt' }), ec = h('p', { class: 'ptxt suave' });
  app.panel.append(
    texto('Una <b>reacción química</b> forma sustancias nuevas. Las pistas ayudan, pero no bastan: hay que preguntarse si al final hay algo que antes no estaba.'),
    h('div', { 'data-dock': '' }, car, rep),
    seccion('Lo que se ve', queHay, ec),
    texto('Marque las pistas en el panel de arriba y, al terminar, decida.', 'suave'));

  function contar(e) {
    ponerTexto(queHay, e.fin ? caso.despues : caso.antes);
    ec.hidden = !e.fin;
    ponerTexto(ec, caso.ec);
  }
  // cada caso suena solo mientras ocurre (el paso del medio), con k de 0 a 1
  const ritmo = crearRitmo(), cruza = crearCruce();
  function oir(e, dt) {
    const k = e.paso === 1 ? e.k : -1, pasa = (p) => cruza(`${caso.id}${p}`, e.paso + e.k, 1 + p);
    const empieza = pasa(0.02), medio = pasa(0.55);
    if (!e.andando || k < 0) return;
    if (caso.id === 'bicarbonato') { if (empieza) sonido.tocar('vidrio'); sonido.mantener('burbujas', 0.75 * Math.min(1, k * 8) * (1 - 0.7 * k)); }
    else if (caso.id === 'cobre') { if (empieza) sonido.tocar('gota'); if (medio) sonido.tocar('cristal'); }
    else if (caso.id === 'cal') { if (k < 0.7) sonido.mantener('burbujas', 0.35); if (medio) sonido.tocar('cristal'); } // el aire soplado sí burbujea
    else if (caso.id === 'papel') { if (empieza) sonido.tocar('chispa:chica'); sonido.mantener('llama', 0.65 * (1 - 0.6 * k)); }
    else if (caso.id === 'hervir') { sonido.mantener('llama', 0.3); if (k > 0.3) sonido.mantener('burbujas', 0.6 * Math.min(1, (k - 0.3) * 3)); }
    else if (caso.id === 'hielo' && ritmo(dt, 0.9)) sonido.tocar('gota', { x: 0.7, nivel: 0.7 });
  }
  function poner(id) {
    caso = CASOS.find((c) => c.id === id);
    if (est) { liberarGrupo(app, sub); tls.salir(); }
    sub = new THREE.Group(); tl.raiz.add(sub); tls = taller(sub);
    est = MONTAJES[id](tls);
    juzgado = null; ultimoPaso = -2;
    rep.configurar(PASOS, { texto: caso.verbo, icono: IC.play });
    fin.decir(`<b>${caso.n}.</b> Apriete <b>${caso.verbo}</b> y marque las pistas que observe.`);
    pintarTarjetas();
    car.poner(id);
  }
  poner(caso.id);
  app.extra.vida = { caso: () => caso.id, marcadas: () => [...marcas[caso.id]], estados: () => tarjetas.map((t) => t.estado), t: () => rep.estado().t };

  return {
    actualizar(dt, t) {
      dt = Math.min(dt, 1 / 20);
      const e = rep.actualizar(dt);
      reloj += dt;
      est(e.total ? e.t / e.total : 0, reloj);
      oir(e, dt);
      if (e.fin && !juzgado) { juzgado = true; pintarTarjetas(); contar(e); fin.preguntar(caso.id); }
      else if (!e.fin && juzgado) { juzgado = null; pintarTarjetas(); contar(e); }
      if (e.paso !== ultimoPaso) { ultimoPaso = e.paso; contar(e); }
      clics.actualizar(dt, t);
    },
    alPasar: (ray) => clics.alPasar(ray),
    alTocar: (ray) => clics.alTocar(ray),
    caja: () => new THREE.Box3(v3(-7.7, -3.3, -1), v3(7.7, 4.1, 1)),
    salir() { clics.limpiar(); if (sub) { liberarGrupo(app, sub); tls.salir(); } tl.salir(); fin.quitar(); },
  };
}
