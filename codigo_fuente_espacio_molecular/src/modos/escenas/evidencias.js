// OA 17 · Panel de evidencias: seis situaciones de la casa y del colegio. Se mira lo que pasa, se marcan las pistas
// (gas, color, sólido nuevo, calor o luz, olor) y se decide si hubo una reacción química o un cambio físico.
import * as THREE from 'three';
import { h, seccion, reproductor, carrusel, ponerTexto, IC } from '../../ui.js';
import { texto, liberarGrupo, crearClickeables, miniAtomos } from '../comun.js';
import { taller, cierre, v3 } from './taller.js';
import { montar, enTramo, vaso, fuego, nube, azar } from './reac_comun.js';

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
const MONTAJES = {
  bicarbonato(tl) {
    const v = vaso(tl, 0, PISO, 1.5, 3.2);
    const cuchara = new THREE.Group(); tl.raiz.add(cuchara);
    const metal = tl.mat({ color: '#AEB6C2', metalness: 0.7, roughness: 0.3 });
    tl.caja(1.9, 0.1, 0.28, metal, 1.25, 0, 0, cuchara);
    tl.cil(0.5, 0.18, metal, 0, 0, 0, cuchara);
    const polvo = tl.mat({ color: '#FFFFFF', roughness: 0.95 });
    const monton = tl.bola(0.4, polvo, 0, 0.14, 0, cuchara); monton.scale.y = 0.2;
    const caen = nube(tl, 26, polvo), burbujas = nube(tl, 60, tl.mat({ color: '#FFFFFF', roughness: 0.2, transparent: true, opacity: 0.85 }));
    tl.cartel('Vinagre', 0.42, -2.55, PISO + 0.8, 0.6);
    tl.cartel('Bicarbonato', 0.42, 3.4, 2.05, 0);
    const grados = tl.cartel('Termómetro: 21 °C', 0.42, 3.1, PISO + 0.8, 0.6);
    return (k, t) => {
      const acerca = enTramo(k, 0, 0.25);
      cuchara.position.set(2.6 - 2.3 * acerca, 1.55, 0); cuchara.rotation.z = -0.75 * enTramo(k, 0.2, 0.32);
      monton.visible = k < 0.28;
      caen.poner((i) => {
        const q = (k - 0.24 - azar(i) * 0.1) / 0.1;
        return q < 0 || q > 1 ? null : [0.1 + (azar(i, 2) - 0.5) * 0.7, 1.4 - 2.4 * q * q, (azar(i, 3) - 0.5) * 0.6, 0.07];
      });
      const sube = enTramo(k, 0.32, 0.6), fin = enTramo(k, 0.75, 1);
      v.liquido(0.42 + 0.3 * sube * (1 - 0.6 * fin), '#E8D9A0', 0.45);
      const tope = PISO + 3.2 * (0.42 + 0.3 * sube);
      burbujas.poner((i) => {
        if (k < 0.33 || (i / 60) > 1 - 0.75 * fin) return null;
        const q = (t * (0.6 + azar(i)) + azar(i, 2)) % 1, a = azar(i, 3) * 6.28, r = Math.sqrt(azar(i, 4)) * 1.3;
        return [Math.cos(a) * r, PISO + 0.2 + (tope - PISO) * q, Math.sin(a) * r, 0.07 + 0.1 * q * sube];
      });
      tl.escribir(grados, `Termómetro: ${Math.round(21 - 4 * enTramo(k, 0.35, 0.8))} °C`);
    };
  },
  cobre(tl) {
    const v = vaso(tl, 0, PISO, 1.6, 3.2);
    const clavo = new THREE.Group(); tl.raiz.add(clavo);
    const hierro = tl.mat({ color: '#8A93A6', metalness: 0.75, roughness: 0.35 });
    const cobre = tl.mat({ color: '#B4602C', metalness: 0.6, roughness: 0.55, transparent: true, opacity: 0 });
    tl.cil(0.16, 3, hierro, 0, 0, 0, clavo);
    tl.cil(0.42, 0.14, hierro, 0, 1.55, 0, clavo);
    tl.cil(0, 0.45, hierro, 0, -1.72, 0, clavo, { rb: 0.16 }).rotation.z = Math.PI;
    const capa = tl.cil(0.21, 2.2, cobre, 0, -0.4, 0, clavo);
    const granos = nube(tl, 44, cobre, clavo);
    tl.cartel('Sulfato de cobre', 0.42, -3.2, PISO + 1.1, 0.6);
    tl.cartel('Clavo de hierro', 0.42, 3, 1.7, 0);
    return (k) => {
      clavo.position.set(0.1, 2.3 - 2.3 * enTramo(k, 0.02, 0.3), 0);
      const q = enTramo(k, 0.32, 0.95);
      cobre.opacity = q; capa.visible = q > 0.02; capa.scale.x = capa.scale.z = 0.8 + 0.35 * q;
      granos.poner((i) => (azar(i) > q ? null : [Math.cos(i * 2.4) * 0.22, -1.5 + 2.2 * azar(i, 2), Math.sin(i * 2.4) * 0.22, 0.06 + 0.07 * azar(i, 3) * q]));
      v.liquido(0.72, new THREE.Color('#1F7BE0').lerp(new THREE.Color('#8FC9BE'), q), 0.55 - 0.15 * q);
    };
  },
  cal(tl) {
    const v = vaso(tl, 0, PISO, 1.6, 3.2);
    const pajita = tl.mat({ color: '#E0571F', roughness: 0.6 });
    tl.varilla(v3(0.3, PISO + 0.8, 0), v3(2.6, 2.3, 0), 0.11, pajita);
    const burbujas = nube(tl, 30, tl.mat({ color: '#FFFFFF', transparent: true, opacity: 0.85 }));
    const solido = nube(tl, 70, tl.mat({ color: '#FFFFFF', roughness: 0.9 }));
    tl.cartel('Agua de cal', 0.42, -3, PISO + 1.1, 0.6);
    tl.cartel('Pajita: aliento con CO₂', 0.42, 3.9, 2.6, 0);
    return (k, t) => {
      const q = enTramo(k, 0.3, 0.8);
      v.liquido(0.7, new THREE.Color('#BFE0F5').lerp(new THREE.Color('#FFFFFF'), q), 0.25 + 0.5 * q);
      burbujas.poner((i) => {
        if (k < 0.1 || k > 0.82) return null;
        const f = (t * 0.9 + i / 30) % 1;
        return [0.3 + (azar(i) - 0.5) * 0.9 * f, PISO + 0.8 + 1.4 * f, (azar(i, 2) - 0.5) * 0.9 * f, 0.07 + 0.07 * f];
      });
      const baja = enTramo(k, 0.55, 1);
      solido.poner((i) => {
        if (azar(i) > q) return null;
        const a = azar(i, 2) * 6.28, r = Math.sqrt(azar(i, 3)) * 1.35;
        return [Math.cos(a) * r, PISO + 0.14 + (0.2 + 1.9 * azar(i, 4)) * (1 - baja) + 0.14 * azar(i, 5), Math.sin(a) * r, 0.08];
      });
    };
  },
  papel(tl) {
    const loza = tl.mat({ color: '#D9DEE7', roughness: 0.4 });
    tl.cil(2.2, 0.16, loza, 0, PISO + 0.08, 0);
    const hojaM = tl.mat({ color: '#FFFFFF', roughness: 0.9, side: THREE.DoubleSide });
    const hoja = tl.caja(2.2, 2.6, 0.05, hojaM, 0, PISO + 1.5, 0);
    const llama = fuego(tl, ['#E8401C', '#FF8A1F', '#FFD34D'], 0.7, PISO + 0.3, 0.35, 1.1);
    const humo = nube(tl, 30, tl.mat({ color: '#8A93A3', transparent: true, opacity: 0.45, roughness: 1, depthWrite: false }));
    const ceniza = nube(tl, 40, tl.mat({ color: '#6E7480', roughness: 1 }));
    tl.cartel('Papel', 0.42, -2.6, PISO + 1.6, 0.4);
    return (k, t) => {
      const q = enTramo(k, 0.25, 0.85);
      hojaM.color.set('#FFFFFF').lerp(new THREE.Color('#17181C'), enTramo(k, 0.22, 0.6));
      const alto = 2.6 * (1 - 0.88 * q);
      hoja.scale.set(1 - 0.35 * q, alto / 2.6, 1); hoja.position.y = PISO + 0.2 + alto / 2;
      llama.vivir(t, enTramo(k, 0.12, 0.3) * (1 - enTramo(k, 0.8, 0.95)));
      llama.g.position.y = PISO + 0.3 + 0.2 * alto;
      humo.poner((i) => {
        if (k < 0.3 || k > 0.95) return null;
        const f = (t * 0.35 + azar(i)) % 1;
        return [(azar(i, 2) - 0.5) * 2.2 * f + 0.4, PISO + 1.2 + 3 * f, (azar(i, 3) - 0.5), 0.1 + 0.28 * f];
      });
      ceniza.poner((i) => (azar(i) > q ? null : [(azar(i, 2) - 0.5) * 2.6, PISO + 0.24, (azar(i, 3) - 0.5) * 1.4, 0.08 + 0.09 * azar(i, 4)]));
    };
  },
  hervir(tl) {
    const placa = tl.mat({ color: '#3A4558', roughness: 0.6, emissive: new THREE.Color('#FF4D1F'), emissiveIntensity: 0 });
    tl.cil(1.9, 0.35, placa, 0, PISO + 0.17, 0);
    const v = vaso(tl, 0, PISO + 0.38, 1.4, 2.9);
    const burbujas = nube(tl, 40, tl.mat({ color: '#FFFFFF', transparent: true, opacity: 0.85 }));
    const vapor = nube(tl, 34, tl.mat({ color: '#E8EEF6', transparent: true, opacity: 0.55, depthWrite: false }));
    tl.cartel('Agua', 0.42, -2.3, PISO + 1.4, 0.6);
    tl.cartel('Cocinilla', 0.42, 3, PISO + 0.25, 0.8);
    const grados = tl.cartel('Termómetro: 20 °C', 0.42, 3.4, PISO + 1.6, 0.4);
    return (k, t) => {
      const q = enTramo(k, 0.05, 0.6);
      placa.emissiveIntensity = 0.9 * enTramo(k, 0, 0.2);
      v.liquido(0.65 - 0.16 * enTramo(k, 0.6, 1), '#4C9BE0', 0.45);
      burbujas.poner((i) => {
        if (i / 40 > enTramo(k, 0.3, 0.7)) return null;
        const f = (t * (0.7 + azar(i)) + azar(i, 2)) % 1, a = azar(i, 3) * 6.28, r = Math.sqrt(azar(i, 4));
        return [Math.cos(a) * r, PISO + 0.55 + 1.5 * f, Math.sin(a) * r, 0.05 + 0.13 * f];
      });
      vapor.poner((i) => {
        if (k < 0.45) return null;
        const f = (t * 0.3 + azar(i)) % 1;
        return [(azar(i, 2) - 0.5) * (1.6 + 2 * f), PISO + 2.6 + 2.2 * f, (azar(i, 3) - 0.5), 0.1 + 0.3 * f];
      });
      tl.escribir(grados, `Termómetro: ${Math.round(20 + 80 * q)} °C`);
    };
  },
  hielo(tl) {
    const v = vaso(tl, 0, PISO, 1.7, 3.2);
    const m = tl.mat({ color: '#DDF2FF', transparent: true, opacity: 0.75, roughness: 0.08 });
    const cubos = [[-0.6, 0, 0.2], [0.55, 0.05, -0.3], [0.05, 0.8, 0.25], [-0.15, 0.2, -0.75]].map(([x, y, z], i) => {
      const c = tl.caja(0.95, 0.95, 0.95, m, x, PISO + 0.6 + y, z); c.rotation.set(0.3 * i, 0.7 * i, 0.15); c.userData.y = y;
      return c;
    });
    tl.cartel('Hielo', 0.42, -2.7, PISO + 1.3, 0.6);
    const grados = tl.cartel('Sala a 22 °C', 0.42, 3, PISO + 1.3, 0.6);
    return (k) => {
      const q = enTramo(k, 0.1, 0.92);
      cubos.forEach((c) => { c.scale.setScalar(Math.max(0.001, 1 - q)); c.visible = q < 0.98; c.position.y = PISO + 0.6 + c.userData.y - 0.45 * q; });
      v.liquido(0.45 * q, '#6FB4EC', 0.45);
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
  const tarjetas = PISTAS.map(([id, nombre], i) => {
    const g = new THREE.Group(); g.position.set((i - 2) * 3.05, 2.8, 0); tl.raiz.add(g);
    const m = tl.mat({ color: TONOS.libre, roughness: 0.6 });
    tl.caja(2.85, 0.86, 0.14, m, 0, 0, -0.1, g);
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
