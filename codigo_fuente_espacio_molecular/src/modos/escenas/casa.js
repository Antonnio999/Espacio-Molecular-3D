// El circuito de la casa: tablero, automático, diferencial, consumo en kWh y boleta (Física OA 10)
import * as THREE from 'three';
import { h, seccion, boton, aviso } from '../../ui.js';
import { texto } from '../comun.js';
import { texturaSuave, vidrio } from './util.js';
import { taller, cierre, cajaDe, v3, dec } from './taller.js';
import { corriente, kwhMes, costo, LIMITE_AUTOMATICO, VOLTAJE_CASA } from './circuito_calc.js';

const pesos = (x) => `$${Math.round(x).toLocaleString('es-CL')}`;
const APARATOS = [
  { id: 'led', n: 'Ampolleta LED', c: 'LED', w: 9, horas: 5 }, { id: 'inc', n: 'Incandescente', w: 60, horas: 5 },
  { id: 'tv', n: 'Televisor', w: 100, horas: 4 }, { id: 'refri', n: 'Refrigerador', w: 150, horas: 10 },
  { id: 'hervidor', n: 'Hervidor', w: 2000, horas: 0.5 }, { id: 'estufa', n: 'Estufa eléctrica', c: 'Estufa', w: 1500, horas: 3 },
  { id: 'lavadora', n: 'Lavadora', w: 500, horas: 1 },
];

export function escenaCasa(app, grupo) {
  const tl = taller(grupo);
  app.limitarGiro(v3(0, 0, 1)); // la casa en corte se mira de frente: el giro tiene tope
  const st = { auto: true, dif: true, precio: 200, t: 0, chispa: 0, giro: 0, ambas: {}, preguntoLed: false };
  const ap = APARATOS.map(a => ({ ...a, on: a.id === 'refri' }));
  const de = (id) => ap.find(a => a.id === id);
  const fin = cierre(app, 'circuitos/casa', [
    { id: 'automatico', q: '¿Por qué saltó el automático?', op: ['Pasaba demasiada corriente por los cables', 'Faltaba voltaje', 'Había una ampolleta LED'], ok: 0,
      si: `Sobre ${LIMITE_AUTOMATICO} A los cables se calientan y pueden causar un incendio. Apague algo y suba la palanca.`, no: 'Mire la corriente total del panel antes de que saltara.' },
    { id: 'diferencial', q: '¿Qué detectó el diferencial?', op: ['Corriente que se escapa (una fuga), por ejemplo a través de una persona', 'Demasiados aparatos encendidos'], ok: 0,
      si: 'Corta en milisegundos cuando parte de la corriente no vuelve por el cable. Protege a las personas; la tierra lleva la fuga fuera de la carcasa.', no: 'El aparato mojado no sumó potencia: la corriente se fue por otro lado.' },
    { id: 'led', q: 'La LED y la incandescente dan casi la misma luz. ¿Cuál conviene?', op: ['La LED: convierte más energía en luz y menos en calor', 'La incandescente: usa menos potencia'], ok: 0,
      si: 'Misma luz con menos potencia: es más eficiente y gasta menos en la boleta.', no: 'Compare los watts de cada una y el costo mensual en el panel.' },
  ]);

  const muro = tl.mat({ color: '#F3E9D8', roughness: 0.95 });
  const oscuro = tl.mat({ color: '#2A3242', roughness: 0.5 });
  const blanco = tl.mat({ color: '#EEF1F5', roughness: 0.4 });
  const madera = tl.mat({ color: '#C9A27A', roughness: 0.8 });
  const gris = tl.mat({ color: '#9BA4B0', metalness: 0.6, roughness: 0.4 });
  tl.caja(15.6, 7.2, 0.3, muro, 0, 0.3, -1.6);
  tl.caja(15.8, 0.35, 3.6, madera, 0, -3.5, 0);
  const techo = tl.mat({ color: '#B8574A', roughness: 0.7 });
  tl.varilla(v3(-8.2, 3.9, -1.4), v3(0, 5.6, -1.4), 0.18, techo); tl.varilla(v3(0, 5.6, -1.4), v3(8.2, 3.9, -1.4), 0.18, techo);

  const halo = (x, y, z, color) => {
    const s = new THREE.Sprite(tl.guardar(new THREE.SpriteMaterial({ map: texturaSuave(), color, transparent: true, depthWrite: false })));
    s.position.set(x, y, z); s.visible = false; tl.raiz.add(s); return s;
  };
  // cada aparato: su dibujo, la zona que se toca, su letrero y lo que cambia al encenderlo
  const cosas = {};
  const pon = (id, x, y, ancho, alto, ylabel, armarlo) => {
    const g = new THREE.Group(); g.position.set(x, y, 0); tl.raiz.add(g);
    const efecto = armarlo(g);
    const toque = tl.caja(ancho, alto, 1.6, tl.basico({ transparent: true, opacity: 0, depthWrite: false }), 0, 0, 0, g);
    toque.userData.id = id;
    const rot = tl.cartel(`○ ${de(id).c || de(id).n}`, 0.42, x, ylabel, 1.1);
    cosas[id] = { g, toque, rot, efecto };
  };
  const lampara = (color) => (g) => {
    tl.cil(0.04, 1, oscuro, 0, 0.9, 0, g);
    const m = tl.mat({ color: '#FFFFFF', emissive: color, emissiveIntensity: 0, roughness: 0.2 });
    tl.bola(0.42, m, 0, 0, 0, g); tl.cil(0.2, 0.3, gris, 0, 0.42, 0, g);
    const s = halo(g.position.x, g.position.y, 0.5, color);
    return (on) => { m.emissiveIntensity = on ? 1.4 : 0; s.visible = on; s.scale.setScalar(2.6); };
  };
  pon('led', -2.6, 2.4, 1.4, 2, 1.55, lampara('#FFF1B0'));
  pon('inc', 1, 2.4, 1.4, 2, 1.55, lampara('#FFA51F'));
  pon('tv', -2.8, -1.3, 2.8, 2, -0.05, (g) => {
    tl.caja(2.8, 1.7, 0.18, oscuro, 0, 0, 0, g);
    const m = tl.mat({ color: '#10151F', emissive: '#3D8BFF', emissiveIntensity: 0 });
    tl.caja(2.55, 1.45, 0.05, m, 0, 0, 0.12, g);
    tl.caja(0.25, 0.5, 0.3, oscuro, 0, -1.05, 0, g); tl.caja(3.2, 0.25, 1.4, madera, 0, -1.4, 0, g);
    tl.caja(0.25, 0.6, 1, madera, -1.3, -1.8, 0, g); tl.caja(0.25, 0.6, 1, madera, 1.3, -1.8, 0, g);
    return (on, t) => { m.emissiveIntensity = on ? 0.8 + Math.sin(t * 7) * 0.12 : 0; };
  });
  pon('refri', 6.4, -1.2, 2, 4.4, 1.45, (g) => {
    tl.caja(1.9, 4.2, 1.3, blanco, 0, 0, 0, g);
    tl.caja(1.92, 0.07, 1.32, gris, 0, 0.7, 0, g);
    tl.caja(0.1, 0.9, 0.1, gris, -0.65, 1.3, 0.72, g); tl.caja(0.1, 1.3, 0.1, gris, -0.65, -0.3, 0.72, g);
    const m = tl.mat({ color: '#31C48D', emissive: '#31C48D', emissiveIntensity: 0 });
    tl.bola(0.09, m, 0.6, 1.75, 0.68, g);
    return (on) => { m.emissiveIntensity = on ? 1.5 : 0; };
  });
  tl.caja(3.4, 0.2, 1.4, gris, 1.2, -1.9, 0); tl.caja(3.4, 1.4, 1.3, blanco, 1.2, -2.7, -0.1);
  pon('hervidor', 0.3, -1.2, 1.3, 1.5, -0.05, (g) => {
    tl.cil(0.42, 1, tl.mat({ color: '#D8DEE8', metalness: 0.7, roughness: 0.25 }), 0, -0.1, 0, g, { rb: 0.55 });
    tl.toro(0.35, 0.07, oscuro, 0.5, 0, 0, g);
    const vapor = [0, 1, 2, 3].map(() => halo(0, 0, 0.4, '#C7D3E3'));
    return (on, t) => vapor.forEach((s, i) => {
      s.visible = on;
      const f = (t * 0.6 + i * 0.25) % 1;
      s.position.set(g.position.x - 0.2 + Math.sin(f * 5 + i) * 0.2, g.position.y + 0.5 + f * 1.3, 0.3);
      s.scale.setScalar(0.4 + f * 0.8); s.material.opacity = 0.7 * (1 - f);
    });
  });
  pon('lavadora', 2.3, -1.15, 1.6, 1.7, 0.5, (g) => {
    tl.caja(1.4, 1.3, 1.2, blanco, 0, 0, 0, g);
    const tambor = new THREE.Group(); tambor.position.z = 0.64; g.add(tambor);
    tl.toro(0.42, 0.09, gris, 0, 0, 0, tambor);
    tl.caja(0.7, 0.14, 0.05, tl.mat({ color: '#4C9BE0' }), 0, 0, 0, tambor);
    return (on, t) => { if (on) tambor.rotation.z = -t * 6; };
  });
  pon('estufa', 4.2, -2.5, 1.5, 1.8, -1.3, (g) => {
    tl.caja(1.3, 1.6, 0.6, oscuro, 0, 0, 0, g);
    const m = tl.mat({ color: '#5E6775', emissive: '#FF5A1F', emissiveIntensity: 0 });
    for (let i = 0; i < 3; i++) { const b = tl.cil(0.09, 1.05, m, 0, -0.4 + i * 0.4, 0.36, g); b.rotation.z = Math.PI / 2; }
    const s = halo(g.position.x, g.position.y, 0.9, '#FF7A2F');
    return (on) => { m.emissiveIntensity = on ? 1.3 : 0; s.visible = on; s.scale.setScalar(2.4); s.material.opacity = 0.5; };
  });

  // tablero eléctrico
  tl.caja(2.6, 4.2, 0.4, tl.mat({ color: '#D5DBE5', roughness: 0.5 }), -6.3, 0.2, -1.2);
  tl.cartel('Tablero', 0.42, -6.3, 2.75, 0);
  const vid = tl.guardar(vidrio());
  tl.bola(0.62, vid, -6.3, 1.45, -0.75);
  const disco = tl.cil(0.46, 0.07, gris, -6.3, 1.45, -0.75);
  tl.caja(0.2, 0.072, 0.12, tl.mat({ color: '#E5484D' }), 0.34, 0, 0, disco);
  const rotW = tl.cartel('0 W', 0.36, -6.3, 0.65, -0.4);
  const palanca = (x, color) => {
    tl.caja(0.8, 1.2, 0.2, oscuro, x, -0.55, -0.95);
    const p = new THREE.Group(); p.position.set(x, -0.55, -0.75); tl.raiz.add(p);
    tl.caja(0.32, 0.75, 0.2, tl.mat({ color, roughness: 0.4 }), 0, 0.2, 0, p);
    const toque = tl.caja(1, 1.6, 0.9, tl.basico({ transparent: true, opacity: 0, depthWrite: false }), x, -0.55, -0.8);
    return { p, toque };
  };
  const automatico = palanca(-6.85, '#1E6BFF'); automatico.toque.userData.id = '#auto';
  const diferencial = palanca(-5.75, '#E8822E'); diferencial.toque.userData.id = '#dif';
  const rotAuto = tl.cartel(`Automático ${LIMITE_AUTOMATICO} A`, 0.36, -6.6, -1.45, 0.2);
  const rotDif = tl.cartel('Diferencial', 0.36, -5.6, -2.05, 0.2);
  tl.varilla(v3(-6.3, -1.9, -1), v3(-6.3, -3.3, -1), 0.07, tl.mat({ color: '#2E9E4B' }));
  tl.cartel('Tierra', 0.36, -6.3, -2.75, 0.2, { color: '#14632B' });
  const chispa = halo(0.3, -0.7, 0.8, '#7FD4FF');

  const totalW = () => (st.auto && st.dif ? ap.filter(a => a.on).reduce((s, a) => s + a.w, 0) : 0);

  const ahora = h('div', { class: 'leyenda' });
  const cuerpo = h('tbody');
  const total = h('div', { class: 'leyenda' });
  const compara = h('p', { class: 'ptxt suave' });
  const precio = h('input', { class: 'buscar', type: 'number', min: '1', max: '1000', step: '10', value: String(st.precio), 'aria-label': 'Precio del kWh en pesos' });
  precio.addEventListener('input', () => { const v = +precio.value; if (v > 0) { st.precio = v; boleta(); } });
  app.panel.append(
    texto(`En la casa los aparatos van en <b>paralelo</b> a ${VOLTAJE_CASA} V. Tóquelos para encenderlos o apagarlos.`),
    seccion('Ahora', ahora),
    texto('● encendido · ○ apagado', 'suave'),
    h('div', { class: 'acciones' }, boton('Simular una fuga', () => fuga()), boton('Apagar todo', () => { ap.forEach(a => { a.on = false; }); cambio(); })),
    seccion('Boleta de un mes (30 días)',
      h('table', { class: 'tablita compacta' }, h('thead', {}, h('tr', {}, h('th', {}, 'Aparato'), h('th', {}, 'W'), h('th', {}, 'Horas al día'), h('th', {}, 'kWh'))), cuerpo),
      h('label', { class: 'ptxt' }, 'Precio por kWh ($, aproximado: cambie por el de su boleta)', precio), total),
    compara);

  function boleta() {
    cuerpo.innerHTML = '';
    let suma = 0;
    ap.forEach(a => {
      const k = kwhMes(a.w, a.horas); suma += k;
      const mover = (d) => { a.horas = Math.max(0, Math.min(24, a.horas + d)); boleta(); };
      cuerpo.append(h('tr', { 'data-id': a.id }, h('td', {}, a.n), h('td', {}, String(a.w)),
        h('td', {}, h('span', { class: 'horas' },
          h('button', { class: 'btn', 'aria-label': `Menos horas: ${a.n}`, onclick: () => mover(a.horas <= 1 ? -0.5 : -1) }, '−'),
          h('b', {}, dec(a.horas, a.horas % 1 ? 1 : 0)),
          h('button', { class: 'btn', 'aria-label': `Más horas: ${a.n}`, onclick: () => mover(a.horas < 1 ? 0.5 : 1) }, '+'))),
        h('td', {}, dec(k, 1))));
    });
    total.innerHTML = '';
    total.append(h('div', { class: 'ley' }, 'Energía del mes', h('b', {}, `${dec(suma, 1)} kWh`)), h('div', { class: 'ley' }, 'Total aproximado', h('b', {}, pesos(costo(suma, st.precio)))));
    const luz = (id) => costo(kwhMes(de(id).w, 5), st.precio);
    compara.textContent = `La misma luz 5 horas al día, en un mes: LED ${pesos(luz('led'))} · incandescente ${pesos(luz('inc'))}.`;
  }
  function pintar() {
    const W = totalW(), I = corriente(W);
    ahora.innerHTML = '';
    ahora.append(h('div', { class: 'ley' }, 'Potencia en uso', h('b', {}, `${W} W`)), h('div', { class: 'ley' }, 'Corriente total', h('b', {}, `${dec(I, 1)} A de ${LIMITE_AUTOMATICO} A`)));
    tl.escribir(rotW, `${W} W`);
    ap.forEach(a => tl.escribir(cosas[a.id].rot, `${a.on && st.auto && st.dif ? '●' : '○'} ${a.c || a.n}`));
    tl.escribir(rotAuto, st.auto ? `Automático ${LIMITE_AUTOMATICO} A` : '⚠ Automático abajo');
    tl.escribir(rotDif, st.dif ? 'Diferencial' : '⚠ Diferencial abajo');
  }
  function cambio() {
    if (st.auto && st.dif && corriente(totalW()) > LIMITE_AUTOMATICO) {
      const I = corriente(totalW());
      st.auto = false;
      aviso(`Se sumaron ${dec(I, 1)} A: el automático cortó la luz.`, 'info', 5000);
      fin.preguntar('automatico');
    }
    pintar();
  }
  function tocar(id) {
    if (id === '#auto') { st.auto = !st.auto; cambio(); return; }
    if (id === '#dif') { st.dif = !st.dif; cambio(); return; }
    const a = de(id);
    a.on = !a.on;
    if (a.on && (id === 'led' || id === 'inc')) st.ambas[id] = true;
    cambio();
    if (st.auto && st.dif && st.ambas.led && st.ambas.inc && !st.preguntoLed) { st.preguntoLed = true; fin.preguntar('led'); }
  }
  function fuga() {
    if (!st.dif || !st.auto) { aviso('La luz está cortada: suba las palancas del tablero.', 'info'); return; }
    st.chispa = 1.2; st.dif = false; pintar(); fin.preguntar('diferencial');
    aviso('Se mojó el hervidor y parte de la corriente se escapó: el diferencial cortó.', 'info', 5000);
  }

  boleta(); pintar();
  fin.decir('Encienda aparatos. Pruebe el <b>hervidor</b>, la <b>estufa</b> y la <b>lavadora</b> juntos, y compare las dos ampolletas.');
  const todo = () => cajaDe(-8.4, -3.8, 8.4, 5.8, 1.4);
  requestAnimationFrame(() => { if (tl.raiz.parent) app.encuadrarLibre(todo(), v3(0, 0.1, 1)); });

  const blancos = () => [automatico.toque, diferencial.toque, ...Object.values(cosas).map(c => c.toque)];
  const tocado = (ray) => { const hit = ray.intersectObjects(blancos(), false)[0]; return hit ? hit.object.userData.id : null; };
  return {
    caja: todo,
    alPasar: (ray) => tocado(ray) !== null,
    alTocar(ray) { const id = tocado(ray); if (id) tocar(id); },
    actualizar(dt) {
      st.t += dt;
      const W = totalW();
      ap.forEach(a => cosas[a.id].efecto(a.on && W > 0, st.t));
      st.giro += dt * Math.min(9, W / 350);
      disco.rotation.y = st.giro;
      automatico.p.rotation.x += ((st.auto ? -0.35 : 0.75) - automatico.p.rotation.x) * Math.min(1, dt * 14);
      diferencial.p.rotation.x += ((st.dif ? -0.35 : 0.75) - diferencial.p.rotation.x) * Math.min(1, dt * 14);
      st.chispa = Math.max(0, st.chispa - dt);
      chispa.visible = st.chispa > 0; chispa.scale.setScalar(1 + Math.sin(st.t * 40) * 0.4);
    },
    salir() { tl.salir(); fin.quitar(); },
  };
}
