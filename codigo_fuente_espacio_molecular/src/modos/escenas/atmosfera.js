// OA 17 · Las reacciones y la atmósfera: efecto invernadero, lluvia ácida y esmog.
import * as THREE from 'three';
import { h, seccion, segmentado, interruptor, reproductor, ponerTexto, IC } from '../../ui.js';
import { texto, lista, decorado } from '../comun.js';
import { cierre, conPartes, cajaDe, v3 } from './taller.js';
import { enTramo, azar } from './reac_comun.js';
import { bolitas, moleculas } from './enjambre.js';
import { suave } from './util.js';
import { TONO, crearPaisaje, terreno, cordillera, arbol, nube, sol, fabrica, edificio, auto, bloque, unir, ruido } from '../../paisaje.js';
import { persona } from '../../personas.js';
import { ecuacion } from './reac_datos.js';

const PISO = -3, MIRA = v3(0, 0.2, 1);
// cada vista tiene su paisaje, que se suelta al cambiar a otra
const paisajeDe = (app, tl) => { const K = crearPaisaje(app); tl.guardar(K); return K; };
const f1 = ruido(8);
// campo con lomas al fondo y un lago hundido. lago: [x, z, medio ancho, medio fondo]; con: otras piezas quietas en la misma malla
function campo(K, tl, { lago, lomas = 0.6, pasto = TONO.pasto, oscuro = TONO.pastoOscuro, con = [] }) {
  const [lx, lz, la, lb] = lago, enLago = (x, z) => Math.hypot((x - lx) / la, (z - lz) / lb), CZ = -1;
  const claro = new THREE.Color(pasto), hondo = new THREE.Color(oscuro), arena = new THREE.Color(TONO.arena), fondo = new THREE.Color(TONO.tierra), m = new THREE.Color();
  const tierra = terreno({
    ancho: 17.4, fondo: 4.8, radio: 0.8, xs: [-1.18, -1, -0.8, 0.8, 1, 1.18].map((k) => lx + k * la), zs: [-1.18, -1, -0.8, 0.8, 1, 1.18].map((k) => lz + k * lb - CZ), semilla: 6,
    relieve: (x, z) => { const w = z + CZ, d = enLago(x, w); return PISO + (d < 1.2 ? -0.4 * suave((1.2 - d) / 0.45) : 0) + suave((-1 - w) / 1.7) * lomas * (1 + 0.55 * f1(x * 0.42, 2)) + 0.03 * f1(x * 0.9, w * 0.9) * Math.min(1, Math.max(0, d - 1.1)); },
    tono: (x, z) => { const w = z + CZ, d = enLago(x, w); m.copy(claro).lerp(hondo, Math.min(1, Math.max(0, 0.35 + 0.5 * f1(x * 0.5, w * 0.8) + suave((-1 - w) / 1.7) * 0.4))); if (d < 1.3) m.lerp(d < 0.9 ? fondo : arena, suave((1.3 - d) / 0.2)); return [m.r, m.g, m.b]; },
    capas: [[PISO - 0.42, TONO.tierra], [PISO - 0.85, TONO.roca]],
  });
  K.malla(unir([{ geo: tierra, en: [0, 0, CZ] }, ...con]), { material: K.suelo(), padre: tl.raiz }).raycast = () => {};
  K.agua({ en: [lx, PISO - 0.1, lz], forma: { contorno: (a) => 1.04 / Math.hypot(Math.cos(a) / la, Math.sin(a) / lb) }, padre: tl.raiz }).raycast = () => {};
}
const bosque = (lista, parte) => unir(lista.map(([x, z, e, semilla = 1, y = 0]) => ({ geo: arbol({ semilla, parte }), en: [x, PISO + y, z], escala: e })));

// temperatura media aproximada de la superficie según los gases de efecto invernadero
export const AIRES = {
  sin: { t: 'Sin gases de invernadero', ppm: 0, temp: -18, n: 0, atrapa: 0 },
  antes: { t: 'Como en 1850', ppm: 280, temp: 13.8, n: 7, atrapa: 0.45 },
  hoy: { t: 'Hoy', ppm: 420, temp: 15, n: 11, atrapa: 0.6 },
  doble: { t: 'Con el doble de 1850', ppm: 560, temp: 17, n: 16, atrapa: 0.78 },
};

function invernadero(app, fin) {
  return (tl, zona) => {
    const K = paisajeDe(app, tl);
    campo(K, tl, { lago: [4.4, 0.1, 2.5, 1], con: [{ geo: bosque([[-7.5, -1.9, 0.44, 1, 0.3], [-6.5, -2.4, 0.36, 5, 0.45], [-0.4, -2.2, 0.42, 9, 0.4], [0.7, -1.7, 0.34, 3, 0.2], [7.7, -2, 0.42, 7, 0.35]]) }] });
    K.velo({ ancho: 17, alto: 5.4, en: [0, PISO + 0.4, -3], opacidad: 0.24, padre: tl.raiz }); // una franja fina de aire, al fondo
    K.malla(sol({ r: 0.7 }), { en: [-7.2, 3.05, 0], padre: tl.raiz, material: K.guardar(new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.6, emissive: '#FFC23A', emissiveIntensity: 0.25 })) });
    tl.cartel('Sol', 0.48, -7.2, 1.7, 0.6);
    const amarillo = tl.mat({ color: '#FFC21A', emissive: new THREE.Color('#E8A000'), emissiveIntensity: 0.6 });
    const rojo = tl.mat({ color: '#E5484D', emissive: new THREE.Color('#C01F2F'), emissiveIntensity: 0.55 });
    const luz = bolitas(tl, 16, amarillo), calor = bolitas(tl, 18, rojo);
    const co2 = moleculas(tl, 'co2', 16, 0.52), gases = co2.lista;
    gases.forEach((m, i) => m.position.set(-5.2 + (i % 8) * 1.7 + (i > 7 ? 0.85 : 0), 0.1 + (i > 7 ? 1.25 : 0) + 0.3 * azar(i), (azar(i, 2) - 0.5)));
    const orden = [0, 9, 3, 12, 6, 14, 1, 10, 4, 13, 7, 8, 2, 11, 5, 15]; // así quedan repartidas cuando son pocas
    tl.cartel('☀ Luz del Sol (entra)', 0.45, -3.6, 3.5, 0.4, { color: '#8A5A00', fondo: '#FFF3CC', borde: '#E8C35A' });
    tl.cartel('Calor que sale del suelo ↑', 0.45, 4.6, 3.5, 0.4, { color: '#9A1C22', fondo: '#FFE5E6', borde: '#F0A3A7' });
    const temp = tl.cartel(' ', 0.62, -3.2, PISO - 1.35, 0.9);
    let id = 'hoy';
    const probados = new Set([id]);
    const dato = h('p', { class: 'nota-estado', role: 'status' });
    const poner = (v) => {
      id = v; probados.add(v);
      const a = AIRES[id];
      tl.escribir(temp, `Temperatura media: ${a.temp < 0 ? '−' : ''}${String(Math.abs(a.temp)).replace('.', ',')} °C`);
      ponerTexto(dato, id === 'sin' ? 'Sin efecto invernadero la Tierra estaría congelada.' : `${a.t}: unas ${a.ppm} partes de CO₂ por cada millón de aire.`);
      if (probados.size >= 3) fin.preguntar('inver');
    };
    zona.append(
      texto('El CO₂ de las <b>combustiones</b> se acumula en el aire. Deja pasar la luz del Sol. El suelo devuelve energía como calor, y el CO₂ <b>absorbe parte de esa energía y la reenvía en todas direcciones</b>, también hacia el suelo.'),
      seccion('CO₂ en el aire', segmentado(Object.entries(AIRES).map(([k]) => [k, { sin: 'Sin gases', antes: '1850', hoy: 'Hoy', doble: 'El doble' }[k]]), 'hoy', poner)),
      dato,
      lista(['El efecto invernadero es natural y necesario; el problema es que se está <b>reforzando</b>.', 'También lo hacen el vapor de agua y el metano. No es lo mismo que el agujero de la capa de ozono.']),
      texto('Valores redondeados. El efecto invernadero en sí no es una reacción química: el CO₂ sí se forma en reacciones.', 'suave'));
    fin.decir('Cambie la cantidad de CO₂ y mire cuánto calor vuelve al suelo.');
    poner('hoy');
    app.extra.vida = { parte: 'invernadero', aire: () => id, gases: () => gases.filter((m) => m.visible).length };
    return {
      dir: MIRA,
      caja: () => cajaDe(-8.4, PISO - 1.9, 8.4, 3.9, 1.3),
      actualizar() {
        const a = AIRES[id], t = app.ambiente.t;
        gases.forEach((m) => { m.visible = false; });
        orden.slice(0, a.n).forEach((i) => { gases[i].visible = true; gases[i].rotation.z = 0.25 * Math.sin(t * 2 + i); });
        co2.seguir();
        luz.poner((i) => {
          const f = (t * 0.28 + i / 16) % 1;
          return [-6.4 + 8.2 * f + (i % 4) * 1.1, 2.9 - 5.8 * f, ((i % 3) - 1) * 0.5, 0.13];
        });
        calor.poner((i) => {
          const f = (t * 0.22 + i / 18) % 1, x = -5.6 + ((i * 2.3) % 12);
          const atrapado = azar(i, 7) < a.atrapa;
          // sube hasta las moléculas de CO₂ y, si lo atrapan, vuelve hacia el suelo
          const y = atrapado ? (f < 0.5 ? PISO + 7 * f : PISO + 3.5 - 7 * (f - 0.5)) : PISO + 7 * f;
          return [x + (atrapado && f > 0.5 ? 1.2 * (f - 0.5) : 0), y, ((i % 3) - 1) * 0.55, 0.12];
        });
      },
    };
  };
}

function lluvia(app, fin) {
  return (tl, zona) => {
    const K = paisajeDe(app, tl);
    campo(K, tl, { lago: [4.5, 0.1, 1.5, 1], lomas: 0.45 });
    // fábrica con chimenea, y el filtro que se le pone en la boca
    const LX = -7, BOCA = v3(LX + 1.08 * 1.3, PISO + 2.72 * 1.3, -0.1);
    K.malla(fabrica(), { en: [LX, PISO, -0.1], escala: 1.3, padre: tl.raiz, brillo: true });
    const anillo = (r, alto, y, tono) => ({ geo: new THREE.CylinderGeometry(r, r, alto, 24), tono, en: [0, y, 0] });
    const filtro = K.malla(unir([anillo(0.46, 0.62, 0, '#4F8F74'), anillo(0.54, 0.08, 0.32, TONO.metalOscuro), anillo(0.54, 0.08, -0.32, TONO.metalOscuro), ...[-0.16, 0, 0.16].map((y) => anillo(0.48, 0.04, y, '#3C705A')), anillo(0.36, 0.2, 0.44, TONO.metal)]), { en: [BOCA.x, BOCA.y - 0.1, BOCA.z], padre: tl.raiz, brillo: true });
    const filtroT = tl.cartel('Filtro', 0.4, BOCA.x - 1.25, BOCA.y, 0.3);
    // nube
    const NUBE = { claro: '#DCE1E9', oscuro: '#A4AEBD' };
    K.malla(unir([{ geo: nube(NUBE), en: [-0.2, 2.05, -0.5], escala: 0.95 }, { geo: nube({ ...NUBE, semilla: 9 }), en: [5.4, 2, -0.7], escala: [1.15, 0.6, 0.9] }]), { padre: tl.raiz });
    // estatua de mármol en su pedestal, lago y árboles
    const MARMOL = '#F4F2EC', marmol = tl.mat({ color: MARMOL, roughness: 0.45 }), h0 = persona({ alto: 2 }); // el tono del mármol va encima de su ropa
    K.malla(unir([{ geo: bloque(1.3, 0.16, 1.1, 0.03), tono: '#E4E0D6', en: [1.6, PISO + 0.08, 0] }, { geo: bloque(1, 0.42, 0.82, 0.04), tono: MARMOL, en: [1.6, PISO + 0.36, 0] }, { geo: bloque(1.12, 0.09, 0.94, 0.025), tono: '#E4E0D6', en: [1.6, PISO + 0.6, 0] }]), { brillo: true, padre: tl.raiz });
    const estatua = K.malla(unir([{ geo: h0.cuerpo, tono: MARMOL }, { geo: h0.brazoI, tono: MARMOL, en: [-h0.hombro[0], h0.hombro[1], 0], giro: [0.1, 0, -0.12] }, { geo: h0.brazoD, tono: MARMOL, en: [h0.hombro[0], h0.hombro[1], 0], giro: [-1.9, 0, 0.15] }]), { en: [1.6, PISO + 0.64, 0], brillo: true, padre: tl.raiz });
    const migas = bolitas(tl, 26, marmol);
    // las copas se secan: su tono se multiplica por este otro
    const verde = new THREE.Color('#FFFFFF'), T0 = new THREE.Color(TONO.hoja), T1 = new THREE.Color('#A8925A'), seco = new THREE.Color(T1.r / T0.r, T1.g / T0.g, T1.b / T0.b);
    const ARBOLES = [[6.75, -0.5, 0.64, 1], [7.85, 0.2, 0.56, 5], [8, -1.6, 0.6, 9, 0.12], [6.3, -2, 0.52, 3, 0.25], [-3.7, -1.9, 0.5, 7, 0.22], [-2.7, -2.3, 0.42, 11, 0.32]];
    const hoja = K.guardar(new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.95 }));
    K.malla(bosque(ARBOLES, 'copa'), { material: hoja, padre: tl.raiz }).raycast = () => {}; K.malla(bosque(ARBOLES, 'tronco'), { padre: tl.raiz }).raycast = () => {};
    K.sombras([[LX + 0.1, PISO + 0.05, -0.1, 1.5, 0.7], [1.6, PISO + 0.05, 0, 0.8, 0.66], [6.75, PISO + 0.05, -0.5, 0.6, 0.4], [7.85, PISO + 0.05, 0.2, 0.5, 0.36]], tl.raiz);
    tl.cartel('Fundición o central', 0.5, -6.6, PISO - 1.02, 1);
    tl.cartel('Estatua de mármol', 0.5, 1.6, PISO - 1, 1);
    const lago = tl.cartel('Lago: pH 6,8', 0.5, 4.6, PISO - 1, 1);
    const fase = tl.cartel(' ', 0.46, 4.6, 3.55, 0);
    const ec = tl.cartel(' ', 0.5, 2.6, 1.3, 0.6);
    const so2 = moleculas(tl, 'so2', 7, 0.3), no2 = moleculas(tl, 'no2', 3, 0.3), gases = [...so2.lista, ...no2.lista];
    // la lluvia es transparente, sea ácida o no: el pH se lee en el dato, no en el color de las gotas
    const gotas = bolitas(tl, 46, tl.mat({ color: '#A9D3EE', roughness: 0.05, transparent: true, opacity: 0.62, depthWrite: false }));
    let conFiltro = false, listo = false;
    const rep = reproductor({ pasos: [{ t: 'Salen los gases', dur: 3 }, { t: 'Reaccionan en las nubes', dur: 3.5 }, { t: 'Llueve', dur: 4 }], accion: { texto: 'Echar a andar', icono: IC.play } });
    const estado = h('p', { class: 'nota-estado', role: 'status' });
    zona.append(
      texto('Al quemar carbón o petróleo, y al fundir minerales de cobre, salen <b>SO₂</b> y óxidos de nitrógeno. Con agua forman <b>ácidos</b>.'),
      h('div', { 'data-dock': '' }, rep, interruptor('Poner filtros', false, (v) => { conFiltro = v; rep.reiniciar(); })), estado,
      texto(`${ecuacion('trioxido')}<br>${ecuacion('sulfurico')}<br>${ecuacion('nitrico')}<br>Sobre el mármol (CaCO₃):<br>${ecuacion('marmol')}`),
      texto('En Chile las fundiciones de cobre deben capturar la mayor parte del SO₂ y suelen convertirlo en ácido sulfúrico para la minería. La lluvia limpia ya es un poco ácida (pH ≈ 5,6) por el CO₂.', 'suave'));
    fin.decir('Apriete <b>Echar a andar</b>. Después repita con filtros.');
    app.extra.vida = { parte: 'lluvia', filtro: () => conFiltro, lago: () => lago.userData.texto, t: () => rep.estado().t };
    return {
      dir: MIRA,
      caja: () => cajaDe(-8.8, PISO - 1.5, 8.8, 4, 1.4),
      actualizar(dt) {
        const e = rep.actualizar(Math.min(dt, 1 / 20)), t = e.t; // los gases y las gotas van con el reproductor: en pausa se detienen
        filtro.visible = filtroT.visible = conFiltro;
        const sale = enTramo(e.t, 0, 3), mezcla = enTramo(e.t, 3, 6.5), llueve = enTramo(e.t, 6.5, 10.5);
        gases.forEach((m, i) => {
          const fuga = !conFiltro || i === 0;
          const q = Math.max(0, Math.min(1, sale * 1.5 - i * 0.05));
          m.visible = !e.nuevo && fuga && q > 0 && mezcla < 0.6 + 0.04 * i;
          if (!m.visible) return;
          m.position.copy(BOCA).setY(BOCA.y + 0.35).lerp(v3(-2 + 0.45 * i, 2.4 + 0.5 * Math.sin(i * 2), 0.6 + 0.3 * azar(i)), q);
          m.rotation.z = t + i;
        });
        so2.seguir(); no2.seguir();
        const acida = !conFiltro;
        gotas.poner((i) => {
          if (e.t < 6.5 || e.fin) return null;
          const f = (t * 0.7 + azar(i)) % 1;
          return [-1.6 + azar(i, 2) * 10.2, 2.2 - (2.2 - PISO - 0.1) * f, (azar(i, 3) - 0.5) * 1.8, 0.06];
        }, 1.7);
        const dano = acida ? llueve : 0;
        estatua.scale.set(1 - 0.28 * dano, 1 - 0.05 * dano, 1 - 0.28 * dano);
        migas.poner((i) => (azar(i) > dano ? null : [1.6 + (azar(i, 2) - 0.5) * 2, PISO + 0.08, 0.4 + azar(i, 3) * 0.9, 0.05 + 0.05 * azar(i, 4)]));
        hoja.color.copy(verde).lerp(seco, dano);
        tl.escribir(lago, `Lago: pH ${String((6.8 - 2.2 * dano).toFixed(1)).replace('.', ',')}`);
        tl.escribir(fase, e.nuevo ? 'Aire limpio' : e.t < 3 ? 'Salen SO₂ y NO₂' : e.t < 6.5 ? 'En las nubes se forman ácidos' : acida ? 'Lluvia ácida' : 'Lluvia normal');
        ec.visible = !e.nuevo && e.t >= 3 && !e.fin && acida;
        tl.escribir(ec, e.t < 6.5 ? `${ecuacion('sulfurico')}` : 'CaCO₃ + H₂SO₄ → CaSO₄ + H₂O + CO₂');
        ponerTexto(estado, e.fin ? (acida ? 'La estatua se gastó, el lago se acidificó y los árboles se dañaron.' : 'Con filtros casi no salen gases ácidos: todo se mantiene.') : conFiltro ? 'El filtro atrapa la mayor parte del SO₂.' : 'Sin filtros, los gases llegan a las nubes.');
        estado.hidden = false;
        if (e.fin && !listo) { listo = true; fin.preguntar('acida'); }
        if (!e.fin) listo = false;
      },
    };
  };
}

const AMBIENTES = {
  invierno: { t: 'Invierno: inversión térmica', que: 'Una capa de aire más tibio queda arriba y hace de tapa: el humo y los gases se acumulan sobre la ciudad.', capa: true, polvo: 90, no2: 6, o3: 0 },
  verano: { t: 'Verano: mucho sol', que: 'La luz del Sol parte el NO₂ y con el oxígeno se forma ozono (O₃), irritante a nivel del suelo.', capa: false, polvo: 14, no2: 3, o3: 7 },
  viento: { t: 'Día con viento o después de la lluvia', que: 'El aire se mueve y se lleva los contaminantes.', capa: false, polvo: 8, no2: 1, o3: 0 },
};

function smog(app, fin) {
  return (tl, zona) => {
    const K = paisajeDe(app, tl), CZ = -1.2, CALLE = [0.35, 1.3];
    const RGB = (hex) => { const q = new THREE.Color(hex); return [q.r, q.g, q.b]; }, [asfalto, vereda, tierra] = ['#7A8190', '#B5B1A8', '#A39C8E'].map(RGB);
    K.malla(terreno({ ancho: 17.6, fondo: 5.4, radio: 0.7, celda: 0.9, zs: [CALLE[0], CALLE[0] - 0.06, CALLE[1], -1.35].map((z) => z - CZ), relieve: (x, z) => PISO + (z + CZ > CALLE[0] - 0.03 && z + CZ < CALLE[1] + 0.02 ? -0.05 : 0),
      tono: (x, z) => (z + CZ > CALLE[0] - 0.03 && z + CZ < CALLE[1] + 0.02 ? asfalto : z + CZ > -1.4 ? vereda : tierra), capas: [[PISO - 0.35, '#8D877C'], [PISO - 0.7, TONO.roca]] }), { en: [0, 0, CZ], material: K.suelo(), padre: tl.raiz }).raycast = () => {};
    // la cordillera cierra el valle por el fondo
    decorado(K.malla(cordillera({ ancho: 17, fondo: 2.5, nieve: 3, semilla: 14, tono: '#A98C77', sombra: '#86705F', picos: [[-7.4, 1.7, 5], [-4.8, 2.6, 6], [-1.8, 2.2, 6], [1, 3, 6.4], [3.8, 3.7, 6.4], [6.3, 4.7, 7], [8.1, 3.2, 4]] }), { en: [0, PISO - 0.05, -2.55], padre: tl.raiz }));
    // edificios, con sus ventanas y su techo; líneas de la calle, y autos
    const MUROS = ['#C9D1DE', '#D3C8B8', '#B7C0CB', '#CFC3BC'];
    K.malla(unir([...[[-7.9, 1.5], [-6.8, 2.3], [-5.4, 1.5], [-4, 2.8], [-2.6, 1.8], [-1.2, 1.2], [0.9, 2.2], [2.2, 1.4], [3.6, 1.8], [5.2, 1.1]].map(([x, alto], i) => ({ geo: edificio({ ancho: 1.05, alto, fondo: 0.9, tono: MUROS[i % 4], remate: i % 2 ? 'estanque' : 'caseta' }), en: [x, PISO, -0.7 - 0.12 * (i % 3)] })),
      ...Array.from({ length: 11 }, (_, i) => ({ geo: bloque(0.7, 0.012, 0.07, 0), tono: '#E8E6DF', en: [-7.6 + i * 1.52, PISO - 0.04, 0.83] }))]), { padre: tl.raiz }).raycast = () => {};
    const autos = [-5, -1.2, 2.6].map((x, i) => {
      const g = new THREE.Group(); g.position.set(x, PISO - 0.05, 0.8); tl.raiz.add(g);
      K.malla(auto({ tono: ['#5B7FA6', '#C2A06A', '#8E98A8'][i] }), { escala: 0.32, brillo: true, padre: g }); K.sombras([[0, 0.015, 0, 0.8, 0.34]], g);
      return g;
    });
    const elSol = K.malla(sol({ r: 0.9 }), { en: [-7.4, 3.1, 0], padre: tl.raiz, material: K.guardar(new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.6, emissive: '#FFC23A', emissiveIntensity: 0.25 })) });
    const tapa = tl.malla(K.guardar(bloque(17, 0.5, 3.4, 0.16)), tl.mat({ color: '#F08A24', transparent: true, opacity: 0.28, depthWrite: false }), 0, 1.45, -0.4); tapa.renderOrder = 4;
    const capaT = tl.cartel('Capa de aire tibio (tapa)', 0.5, -3.6, 2.15, 0.6);
    // el esmog se junta bajo la tapa: tres velos, más densos arriba
    const veloE = K.velo({ ancho: 17.4, alto: 4.6, planos: [-1.6, -0.1, 1.3], tono: '#B08A55', opacidad: 0, perfil: (u, v) => Math.min(1, v * 6, (1 - v) * 9) * (0.65 + 0.5 * v), en: [0, PISO, 0], padre: tl.raiz }), bruma = veloE.material; veloE.renderOrder = 3;
    const polvo = bolitas(tl, 90, tl.mat({ color: '#5B5248', roughness: 1 }));
    const humos = [moleculas(tl, 'no2', 6, 0.52), moleculas(tl, 'o3', 7, 0.52)], [no2, o3] = humos.map((m) => m.lista);
    const titulo = tl.cartel(' ', 0.54, 1.2, 3.45, 0);
    const ec = tl.cartel('NO₂ + luz → NO + O\nO + O₂ → O₃', 0.8, -4.3, 2.3, 0.6);
    let id = 'invierno', nivel = 0;
    const vistos = new Set([id]);
    const que = h('p', { class: 'ptxt' });
    const poner = (v) => {
      id = v; vistos.add(v); nivel = 0;
      const a = AMBIENTES[id];
      ponerTexto(que, a.que); tl.escribir(titulo, a.t);
      if (vistos.size >= 3) fin.preguntar('smog');
    };
    zona.append(
      texto('El <b>esmog</b> es la mezcla de contaminantes del aire de las ciudades: partículas, NO₂, CO y, con sol, <b>ozono</b>. Vienen sobre todo de <b>combustiones</b>.'),
      seccion('Situación', segmentado([['invierno', 'Invierno'], ['verano', 'Verano'], ['viento', 'Con viento']], 'invierno', poner)),
      que,
      lista(['En Santiago la cordillera encierra el aire; en el sur, la leña húmeda produce mucho material particulado.', 'El ozono es útil muy arriba (nos protege del Sol) y dañino a nivel del suelo.']));
    fin.decir('Compare el invierno, el verano y un día con viento.');
    poner('invierno');
    app.extra.vida = { parte: 'smog', ambiente: () => id, ozono: () => o3.filter((m) => m.visible).length };
    return {
      dir: MIRA,
      caja: () => cajaDe(-8.8, PISO - 0.6, 8.8, 4, 1.4),
      actualizar(dt) {
        dt = Math.min(dt, 1 / 20); nivel = Math.min(1, nivel + dt * 0.35);
        const a = AMBIENTES[id], t = app.ambiente.t;
        tapa.visible = capaT.visible = a.capa;
        elSol.visible = id !== 'invierno';
        elSol.scale.setScalar(id === 'verano' ? 0.8 : 0.55);
        ec.visible = id === 'verano';
        const meta = a.capa ? 0.5 : id === 'verano' ? 0.17 : 0.03;
        bruma.opacity += (meta * nivel - bruma.opacity) * Math.min(1, dt * 3);
        const techo = a.capa ? 3.9 : 6.2, viento = id === 'viento' ? 1.7 : 0.12;
        polvo.poner((i) => {
          if (i >= a.polvo * (0.3 + 0.7 * nivel)) return null;
          const x = ((azar(i) * 17 + t * viento * (0.6 + azar(i, 4))) % 17) - 8.5;
          return [x, PISO + 0.4 + azar(i, 2) * techo * (0.4 + 0.6 * nivel) + 0.1 * Math.sin(t + i), (azar(i, 3) - 0.5) * 2.2, 0.05 + 0.04 * azar(i, 5)];
        });
        const flotar = (l, n, y0, alto) => l.forEach((m, i) => {
          m.visible = i < n * nivel + 0.5 && n > 0;
          if (!m.visible) return;
          const x = -6.5 + ((i * 2.4 + t * viento) % 12.5);
          m.position.set(x, y0 + alto * azar(i, 8) + 0.15 * Math.sin(t * 1.3 + i), 1.1);
          m.rotation.z = t * 0.6 + i;
        });
        flotar(no2, a.no2, -1.6, 1.6);
        flotar(o3, a.o3, -0.3, 1.9);
        humos.forEach((m) => m.seguir());
        autos.forEach((c, i) => { c.position.x = ((i * 4.2 + t * 0.9) % 12.6) - 7.2; });
      },
    };
  };
}

export function escenaAtmosfera(app, grupo) {
  app.limitarGiro(v3(0, 0.12, 1), 45);
  app.ambiente.usar();
  const fin = cierre(app, 'cotidianas/atmosfera', [
    { id: 'inver', q: '¿Qué hace el CO₂ en el efecto invernadero?', op: ['Absorbe parte del calor que sale del suelo y devuelve una parte', 'Tapa la luz del Sol', 'Produce calor por sí solo'], ok: 0,
      si: 'Deja entrar la luz y reenvía el calor en todas direcciones: una parte vuelve al suelo.', no: 'Compare qué pasa con los puntos rojos al agregar CO₂.' },
    { id: 'acida', q: '¿De dónde salen los ácidos de la lluvia ácida?', op: ['De gases como SO₂ y NO₂ que reaccionan con agua', 'Del CO₂ que respiramos', 'De la sal del mar'], ok: 0,
      si: 'Por eso los filtros en chimeneas y los convertidores catalíticos ayudan.', no: 'Mire qué moléculas salen de la chimenea.' },
    { id: 'smog', q: '¿Por qué en invierno se junta más esmog en Santiago?', op: ['La inversión térmica y la cordillera no dejan escapar el aire', 'Porque el sol es más fuerte', 'Porque hay más viento'], ok: 0,
      si: 'El aire frío queda atrapado abajo con todo lo que se emite.', no: 'Mire la capa naranja del invierno.' },
  ]);
  const esc = conPartes(app, grupo, [['invernadero', 'Invernadero', invernadero(app, fin)], ['lluvia', 'Lluvia ácida', lluvia(app, fin)], ['smog', 'Esmog', smog(app, fin)]], { titulo: 'La atmósfera' });
  return { ...esc, salir() { app.ambiente.soltar(); esc.salir(); fin.quitar(); } };
}
