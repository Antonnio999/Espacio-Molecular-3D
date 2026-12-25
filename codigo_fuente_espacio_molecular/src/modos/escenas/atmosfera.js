// OA 17 · Las reacciones y la atmósfera: efecto invernadero, lluvia ácida y esmog.
import * as THREE from 'three';
import { h, seccion, segmentado, interruptor, reproductor, ponerTexto, IC } from '../../ui.js';
import { texto, lista } from '../comun.js';
import { cierre, conPartes, cajaDe, v3 } from './taller.js';
import { enTramo, molecula, nube, azar } from './reac_comun.js';
import { ecuacion } from './reac_datos.js';

const PISO = -3;

// temperatura media aproximada de la superficie según los gases de efecto invernadero
export const AIRES = {
  sin: { t: 'Sin gases de invernadero', ppm: 0, temp: -18, n: 0, atrapa: 0 },
  antes: { t: 'Como en 1850', ppm: 280, temp: 13.8, n: 7, atrapa: 0.45 },
  hoy: { t: 'Hoy', ppm: 420, temp: 15, n: 11, atrapa: 0.6 },
  doble: { t: 'Con el doble de 1850', ppm: 560, temp: 17, n: 16, atrapa: 0.78 },
};

function invernadero(app, fin) {
  return (tl, zona) => {
    tl.caja(17, 0.7, 2.6, tl.mat({ color: '#4E9A3A', roughness: 0.95 }), 0, PISO - 0.35, 0);
    tl.caja(5, 0.72, 2.62, tl.mat({ color: '#2F6BD0', roughness: 0.3 }), 4.4, PISO - 0.34, 0);
    const solM = tl.mat({ color: '#FFD23F', emissive: new THREE.Color('#FFB300'), emissiveIntensity: 0.8 });
    tl.bola(0.9, solM, -7.2, 3, 0);
    tl.cartel('Sol', 0.48, -7.2, 1.7, 0.6);
    const amarillo = tl.mat({ color: '#FFC21A', emissive: new THREE.Color('#E8A000'), emissiveIntensity: 0.6 });
    const rojo = tl.mat({ color: '#E5484D', emissive: new THREE.Color('#C01F2F'), emissiveIntensity: 0.55 });
    const luz = nube(tl, 16, amarillo), calor = nube(tl, 18, rojo);
    const gases = Array.from({ length: 16 }, (_, i) => {
      const m = molecula('co2', 0.52, true); tl.raiz.add(m);
      m.position.set(-5.2 + (i % 8) * 1.7 + (i > 7 ? 0.85 : 0), 0.1 + (i > 7 ? 1.25 : 0) + 0.3 * azar(i), (azar(i, 2) - 0.5));
      return m;
    });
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
      caja: () => cajaDe(-8.4, PISO - 1.9, 8.4, 3.9, 1.3),
      actualizar() {
        const a = AIRES[id], t = app.ambiente.t;
        gases.forEach((m) => { m.visible = false; });
        orden.slice(0, a.n).forEach((i) => { gases[i].visible = true; gases[i].rotation.z = 0.25 * Math.sin(t * 2 + i); });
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
    tl.caja(17.6, 0.6, 2.8, tl.mat({ color: '#8FA37A', roughness: 0.95 }), 0, PISO - 0.3, 0);
    // fábrica con chimenea
    const ladrillo = tl.mat({ color: '#A4593C', roughness: 0.9 });
    tl.caja(2.6, 1.7, 1.6, ladrillo, -6.8, PISO + 0.85, 0);
    tl.cil(0.4, 3, tl.mat({ color: '#8A93A3' }), -6.2, PISO + 3.1, 0);
    const filtro = tl.caja(1.1, 0.8, 1.1, tl.mat({ color: '#2E8B57', roughness: 0.5 }), -6.2, PISO + 3.6, 0);
    const filtroT = tl.cartel('Filtro', 0.4, -7.7, PISO + 3.6, 0.3);
    // nube
    const nubeM = tl.mat({ color: '#B9C0CC', roughness: 1 });
    [[-1.4, 2.7, 0.85], [-0.4, 3, 1.05], [0.8, 2.75, 0.9], [1.8, 2.6, 0.65], [-2.2, 2.55, 0.6]].forEach(([x, y, r]) => tl.bola(r, nubeM, x, y, -0.4));
    // estatua de mármol, lago y árboles
    const marmol = tl.mat({ color: '#F4F2EC', roughness: 0.45 });
    tl.caja(1.2, 0.5, 1, marmol, 1.6, PISO + 0.25, 0);
    const cuerpo = tl.cil(0.3, 1.3, marmol, 1.6, PISO + 1.15, 0, undefined, { rb: 0.45 });
    const cabeza = tl.bola(0.34, marmol, 1.6, PISO + 2.1, 0);
    const migas = nube(tl, 26, marmol);
    tl.caja(2.8, 0.62, 2.82, tl.mat({ color: '#2F6BD0', roughness: 0.2 }), 4.6, PISO - 0.28, 0);
    const hoja = tl.mat({ color: '#2E7D32', roughness: 0.9 }), tronco = tl.mat({ color: '#6B4A2E' });
    [6.9, 8].forEach((x) => { tl.cil(0.13, 0.8, tronco, x, PISO + 0.4, 0); tl.cil(0, 1.6, hoja, x, PISO + 1.6, 0, undefined, { rb: 0.6 }); });
    tl.cartel('Fundición o central', 0.5, -6.6, PISO - 1.02, 1);
    tl.cartel('Estatua de mármol', 0.5, 1.6, PISO - 1, 1);
    const lago = tl.cartel('Lago: pH 6,8', 0.5, 4.6, PISO - 1, 1);
    const fase = tl.cartel(' ', 0.46, 4.6, 3.55, 0);
    const ec = tl.cartel(' ', 0.5, 2.6, 1.3, 0.6);
    const gases = [...Array.from({ length: 7 }, () => 'so2'), ...Array.from({ length: 3 }, () => 'no2')].map((k) => { const m = molecula(k, 0.3, true); tl.raiz.add(m); return m; });
    const gotas = nube(tl, 46, tl.mat({ color: '#B7C23A', roughness: 0.1, transparent: true, opacity: 0.9 }));
    const gotasM = gotas.bolas[0].material;
    const verde = new THREE.Color('#2E7D32'), seco = new THREE.Color('#9A8A3C');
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
          m.position.set(-6.2, PISO + 4.7, 0).lerp(v3(-2 + 0.45 * i, 2.4 + 0.5 * Math.sin(i * 2), 0.6 + 0.3 * azar(i)), q);
          m.rotation.z = t + i;
        });
        const acida = !conFiltro;
        gotasM.color.set(acida && mezcla > 0.5 ? '#B7C23A' : '#4C9BE0');
        gotas.poner((i) => {
          if (e.t < 6.5 || e.fin) return null;
          const f = (t * 0.7 + azar(i)) % 1;
          return [-1.6 + azar(i, 2) * 10.2, 2.2 - (2.2 - PISO - 0.1) * f, (azar(i, 3) - 0.5) * 1.8, 0.07];
        });
        const dano = acida ? llueve : 0;
        cuerpo.scale.set(1 - 0.28 * dano, 1, 1 - 0.28 * dano); cabeza.scale.setScalar(0.34 * (1 - 0.3 * dano));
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
    tl.caja(17.6, 0.5, 2.8, tl.mat({ color: '#7A8190', roughness: 0.95 }), 0, PISO - 0.25, 0);
    // cordillera
    const roca = tl.mat({ color: '#8C7A6B', roughness: 1, flatShading: true }), nieve = tl.mat({ color: '#FFFFFF', roughness: 0.8 });
    [[4.2, 3.6, 2], [6.4, 4.6, 2.4], [8, 3.4, 1.7]].forEach(([x, alto, r]) => { tl.cil(0, alto, roca, x, PISO + alto / 2, -1.6, undefined, { rb: r }); tl.cil(0, alto * 0.26, nieve, x, PISO + alto * 0.87, -1.58, undefined, { rb: r * 0.27 }); });
    // edificios y autos
    const muro = tl.mat({ color: '#C9D1DE', roughness: 0.8 }), vent = tl.mat({ color: '#5B667A' });
    [[-6.8, 2.2], [-5.4, 1.4], [-4, 2.7], [-2.5, 1.7], [0.9, 2.1], [2.2, 1.3]].forEach(([x, alto]) => {
      tl.caja(1.1, alto, 0.9, muro, x, PISO + alto / 2, -0.7);
      for (let y = 0.4; y < alto - 0.2; y += 0.55) tl.caja(0.7, 0.22, 0.05, vent, x, PISO + y, -0.23);
    });
    const autos = [-5, -1.2, 2.6].map((x, i) => {
      const g = new THREE.Group(); g.position.set(x, PISO + 0.3, 0.8); tl.raiz.add(g);
      const m = tl.mat({ color: ['#E5484D', '#1D5FD6', '#F2A100'][i], roughness: 0.4 });
      tl.caja(1.3, 0.36, 0.7, m, 0, 0.1, 0, g); tl.caja(0.7, 0.32, 0.66, m, -0.05, 0.42, 0, g);
      const rueda = tl.mat({ color: '#17202E' });
      [-0.42, 0.42].forEach((d) => { const r = tl.cil(0.2, 0.75, rueda, d, -0.08, 0, g); r.rotation.x = Math.PI / 2; });
      return g;
    });
    const sol = tl.bola(0.7, tl.mat({ color: '#FFD23F', emissive: new THREE.Color('#FFB300'), emissiveIntensity: 0.8 }), -7.6, 3.2, 0);
    const tapa = tl.caja(17, 0.5, 2.6, tl.mat({ color: '#F08A24', transparent: true, opacity: 0.28, depthWrite: false }), 0, 1.45, 0); tapa.renderOrder = 4;
    const capaT = tl.cartel('Capa de aire tibio (tapa)', 0.5, -3.6, 2.15, 0.6);
    const bruma = tl.mat({ color: '#B08A55', transparent: true, opacity: 0, depthWrite: false });
    tl.caja(17, 4, 2.4, bruma, 0, PISO + 2.1, 0).renderOrder = 3;
    const polvo = nube(tl, 90, tl.mat({ color: '#5B5248', roughness: 1 }));
    const no2 = Array.from({ length: 6 }, () => { const m = molecula('no2', 0.52, true); tl.raiz.add(m); return m; });
    const o3 = Array.from({ length: 7 }, () => { const m = molecula('o3', 0.52, true); tl.raiz.add(m); return m; });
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
      caja: () => cajaDe(-8.8, PISO - 0.6, 8.8, 4, 1.4),
      actualizar(dt) {
        dt = Math.min(dt, 1 / 20); nivel = Math.min(1, nivel + dt * 0.35);
        const a = AMBIENTES[id], t = app.ambiente.t;
        tapa.visible = capaT.visible = a.capa;
        sol.visible = id !== 'invierno';
        sol.scale.setScalar(id === 'verano' ? 0.8 : 0.55);
        ec.visible = id === 'verano';
        const meta = a.capa ? 0.3 : id === 'verano' ? 0.1 : 0.02;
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
