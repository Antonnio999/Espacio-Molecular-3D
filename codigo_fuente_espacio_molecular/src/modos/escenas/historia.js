// Historia de la tabla periódica: Döbereiner, Chancourtois, Newlands, Mendeléyev y Moseley.
import * as THREE from 'three';
import { h, seccion, boton, segmentado, aviso, num } from '../../ui.js';
import { GEO, matColor, spriteTexto, cambiarTexto, ponerCilindro } from '../../graficos.js';
import { texto, lista, letrero, encuadrar, encuadrarVisible } from '../comun.js';
import { EL, ficha, liberarFicha, suave, colorDe } from './util.js';
import { sonido } from '../../sonido.js';

const ETAPAS = [
  ['dobereiner', 'Döbereiner · 1829'], ['chancourtois', 'Chancourtois · 1862'], ['newlands', 'Newlands · 1864'],
  ['mendeleyev', 'Mendeléyev · 1869'], ['moseley', 'Moseley · 1913'],
];
const OPT = { color: '#17202E', fondo: 'rgba(255,255,255,0.96)', borde: '#D5DBE5', tam: 46, peso: 800, padding: 18, depthTest: false, orden: 20 };
const masa = (s) => EL[s].m;
const m1 = (x) => num(x, 1);

export function escenaHistoria(app, grupo) {
  const st = { etapa: 'dobereiner', t: 0 };
  let g = new THREE.Group(); grupo.add(g);
  let act = null, tocar = null;
  const fichas = [];
  const des = [];
  const tarjeta = (s, abajo, opt = {}, tam = 1.6) => { const f = ficha(EL[s] ? String(EL[s].z) : '', s, abajo ?? m1(masa(s)), { borde: colorDe(s), ...opt }, tam); fichas.push(f); return f; };

  const cuerpo = h('div');
  const seg = segmentado(ETAPAS, st.etapa, (v) => ir(v), 'vertical');
  app.panel.append(
    texto('La tabla periódica no apareció de una vez. Durante casi un siglo, varios científicos buscaron un orden para los elementos que se iban descubriendo.'),
    seccion('Línea de tiempo', seg), cuerpo,
  );

  function limpiar() {
    grupo.remove(g);
    g.traverse(o => { if (o.isSprite) o.material.dispose(); if (o.userData.propio) { o.geometry.dispose(); o.material.dispose(); } });
    fichas.splice(0).forEach(liberarFicha);
    des.splice(0).forEach(x => x.dispose());
    g = new THREE.Group(); grupo.add(g);
    act = null; tocar = null; cuerpo.innerHTML = '';
  }

  function ir(e) {
    st.etapa = e; seg.poner(e); limpiar();
    app.limitarGiro(new THREE.Vector3(0, 0, 1)); // las tarjetas se leen de frente: el giro tiene tope
    ({ dobereiner, chancourtois, newlands, mendeleyev, moseley })[e]();
  }

  /* ---------- Döbereiner: triadas ---------- */
  function dobereiner() {
    const TRIADAS = [['Ca', 'Sr', 'Ba'], ['Li', 'Na', 'K'], ['Cl', 'Br', 'I'], ['S', 'Se', 'Te']];
    let barras = [], promBar = null, etq = null, k = 0;
    const chips = h('div', { class: 'chips' });
    const res = h('div', { class: 'resultado' });
    TRIADAS.forEach((tr, i) => { const b = h('button', { class: 'chip' + (i === 0 ? ' sel' : ''), onclick: () => { chips.querySelectorAll('.chip').forEach(x => x.classList.toggle('sel', x === b)); armar(tr); } }, tr.join(' · ')); chips.append(b); });
    cuerpo.append(
      texto('El químico alemán <b>Johann Döbereiner</b> notó que algunos elementos parecidos formaban grupos de tres, las <b>triadas</b>: la masa del elemento del medio era casi el promedio de las otras dos.'),
      seccion('Elija una triada', chips, h('div', { class: 'acciones' }, boton('Calcular el promedio', () => promedio(), 'primario')), res),
      texto('Solo encontró unas pocas triadas, pero fue la primera vez que alguien relacionó las propiedades de los elementos con su masa.', 'suave'));
    const ESC = 0.035;
    function armar(tr) {
      g.children.slice().forEach(c => { g.remove(c); if (c.isSprite) c.material.dispose(); });
      fichas.splice(0).forEach(liberarFicha);
      barras = []; promBar = null; k = 0;
      const matB = [matColor('#2B6FE0'), matColor('#2E8B57'), matColor('#E0571F')];
      tr.forEach((s, i) => {
        const x = (i - 1) * 3.4;
        const f = tarjeta(s, null, {}, 2); f.position.set(x, -2.6, 0.2); g.add(f);
        const alto = masa(s) * ESC;
        const b = new THREE.Mesh(GEO.cil, matB[i]); ponerCilindro(b, new THREE.Vector3(x, -1.4, 0), new THREE.Vector3(x, -1.4 + alto, 0), 0.55); g.add(b);
        const t = letrero(`${m1(masa(s))} u`, 0.5); t.position.set(x, -1.4 + alto + 0.55, 0); g.add(t);
        barras.push({ x, alto });
      });
      res.innerHTML = '';
      res.append(h('p', { html: `Masa de ${tr[1]}: <b>${m1(masa(tr[1]))}</b>` }));
      g.userData.tr = tr;
      encuadrar(app, [-4.4, -3.6, -0.6], [4.4, 4.2, 0.6], [0, 0.15, 1]);
    }
    function promedio() {
      const tr = g.userData.tr;
      const p = (masa(tr[0]) + masa(tr[2])) / 2;
      if (!promBar) {
        promBar = new THREE.Mesh(GEO.cil, new THREE.MeshStandardMaterial({ color: '#8E44AD', transparent: true, opacity: 0.55 })); promBar.userData.propio = false; des.push(promBar.material);
        g.add(promBar);
        etq = letrero('', 0.5, { color: '#6B2E8F', borde: '#D9C3E8' }); g.add(etq);
      }
      k = 0.001; g.userData.p = p;
      res.innerHTML = '';
      res.append(h('p', { html: `(${m1(masa(tr[0]))} + ${m1(masa(tr[2]))}) ÷ 2 = <b>${m1(p)}</b>` }), h('p', { html: `Masa real de ${tr[1]}: <b>${m1(masa(tr[1]))}</b>. ¡Muy parecidas!` }));
    }
    act = (dt) => {
      if (promBar && k > 0) {
        k = Math.min(1, k + dt * 0.8);
        const alto = g.userData.p * ESC * suave(k);
        ponerCilindro(promBar, new THREE.Vector3(0.75, -1.4, 0.3), new THREE.Vector3(0.75, -1.4 + Math.max(0.01, alto), 0.3), 0.3);
        cambiarTexto(etq, `Promedio: ${m1(g.userData.p * suave(k))}`, { ...OPT, color: '#6B2E8F', borde: '#D9C3E8' });
        etq.position.set(0.9, -1.4 + alto + 1.25, 0.3);
      }
    };
    armar(TRIADAS[0]);
  }

  /* ---------- Chancourtois: hélice telúrica ---------- */
  function chancourtois() {
    const LISTA = ['H', 'Li', 'Be', 'B', 'C', 'N', 'O', 'F', 'Na', 'Mg', 'Al', 'Si', 'P', 'S', 'Cl', 'K', 'Ca', 'Ti', 'Cr', 'Mn', 'Fe'];
    const R = 3.2, PASO_Y = 0.13; // 16 unidades de masa por vuelta
    const cil = new THREE.Mesh(new THREE.CylinderGeometry(R - 0.05, R - 0.05, 60 * PASO_Y + 1, 48, 1, true), new THREE.MeshStandardMaterial({ color: '#F4E9D2', transparent: true, opacity: 0.55, side: THREE.DoubleSide, depthWrite: false }));
    cil.userData.propio = true; cil.position.y = 30 * PASO_Y - 0.3; g.add(cil);
    const pts = []; for (let m = 0; m <= 58; m += 0.25) { const a = (m / 16) * Math.PI * 2; pts.push(new THREE.Vector3(Math.cos(a) * R, m * PASO_Y, Math.sin(a) * R)); }
    const tubo = new THREE.Mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts), 400, 0.04, 6), matColor('#A0763C')); tubo.userData.soloGeo = true; g.add(tubo);
    const giro = new THREE.Group(); g.add(giro); giro.add(cil, tubo);
    const fichasEl = {};
    LISTA.forEach(s => {
      const m = masa(s), a = (m / 16) * Math.PI * 2;
      const f = tarjeta(s, m1(m), {}, 1.2);
      f.position.set(Math.cos(a) * (R + 0.05), m * PASO_Y, Math.sin(a) * (R + 0.05));
      f.lookAt(new THREE.Vector3(Math.cos(a) * 10, m * PASO_Y, Math.sin(a) * 10));
      giro.add(f); fichasEl[s] = f;
    });
    const linea = new THREE.Mesh(GEO.cil, matColor('#E5484D', { emissive: new THREE.Color('#E5484D'), emissiveIntensity: 0.5 })); linea.visible = false; giro.add(linea);
    const FAM = { alc: ['Li', 'Na', 'K'], hal: ['F', 'Cl'], anf: ['O', 'S'], c: ['C', 'Si'] };
    const NOMF = { alc: 'Li, Na y K', hal: 'F y Cl', anf: 'O y S', c: 'C y Si' };
    const chips = h('div', { class: 'chips' });
    Object.entries(FAM).forEach(([k, l]) => { const b = h('button', { class: 'chip', onclick: () => { chips.querySelectorAll('.chip').forEach(x => x.classList.toggle('sel', x === b)); marcar(l); } }, NOMF[k]); chips.append(b); });
    function marcar(l) {
      Object.values(fichasEl).forEach(f => f.scale.setScalar(1));
      l.forEach(s => fichasEl[s].scale.setScalar(1.35));
      const ms = l.map(masa), a = (ms[0] / 16) * Math.PI * 2;
      linea.visible = true;
      ponerCilindro(linea, new THREE.Vector3(Math.cos(a) * (R + 0.3), Math.min(...ms) * PASO_Y - 0.8, Math.sin(a) * (R + 0.3)), new THREE.Vector3(Math.cos(a) * (R + 0.3), Math.max(...ms) * PASO_Y + 0.8, Math.sin(a) * (R + 0.3)), 0.06);
      st.girarA = a - Math.PI / 2; // dejar la línea de frente
      aviso(`${l.join(', ')} quedan uno sobre otro: sus masas se diferencian en unas 16 unidades y tienen propiedades parecidas.`, 'ok', 5000, { explica: true });
    }
    cuerpo.append(
      texto('El geólogo francés <b>Alexandre-Émile Béguyer de Chancourtois</b> escribió los elementos, ordenados por masa, sobre una hélice enrollada en un cilindro: cada vuelta corresponde a 16 unidades de masa. La llamó <b>hélice telúrica</b>.'),
      seccion('Marque una familia', chips),
      texto('Los elementos que quedan en una misma línea vertical tienen propiedades parecidas. Su trabajo pasó casi desapercibido, en parte porque lo publicó sin el dibujo.', 'suave'));
    st.girarA = null;
    act = (dt) => {
      if (st.girarA == null) giro.rotation.y += dt * 0.25;
      else { let d = st.girarA - giro.rotation.y; d = Math.atan2(Math.sin(d), Math.cos(d)); giro.rotation.y += d * Math.min(1, dt * 2.5); }
    };
    encuadrarVisible(app, g, [0, 0.25, 1]);
  }

  /* ---------- Newlands: ley de las octavas ---------- */
  function newlands() {
    const FILAS = [['H', 'Li', 'Be', 'B', 'C', 'N', 'O'], ['F', 'Na', 'Mg', 'Al', 'Si', 'P', 'S'], ['Cl', 'K', 'Ca', 'Cr', 'Ti', 'Mn', 'Fe']];
    const NOTAS = ['Do', 'Re', 'Mi', 'Fa', 'Sol', 'La', 'Si'];
    const FREC = [130.81, 146.83, 164.81, 174.61, 196.0, 220.0, 246.94];
    const teclas = [];
    const matT = matColor('#FFFFFF', { roughness: 0.35 });
    FILAS.forEach((fila, r) => fila.forEach((s, c) => {
      const x = (c - 3) * 1.9, y = 2.2 - r * 2.5;
      const tecla = new THREE.Mesh(new THREE.BoxGeometry(1.75, 2.25, 0.4), new THREE.MeshStandardMaterial({ color: '#FFFFFF', roughness: 0.35 }));
      tecla.userData.propio = true; tecla.position.set(x, y, -0.25); g.add(tecla);
      const f = tarjeta(s, NOTAS[c], {}, 1.45); f.position.set(x, y + 0.05, 0.0); g.add(f);
      const item = { tecla, f, s, c, r, brillo: 0 };
      tecla.userData.item = item; f.userData.item = item;
      teclas.push(item);
    }));
    const etqs = NOTAS.map((n, c) => { const t = letrero(n, 0.5, { color: '#8E44AD', borde: '#D9C3E8' }); t.position.set((c - 3) * 1.9, 4.2, 0); g.add(t); return t; });
    const PAREJAS = [['Li', 'Na', 'K'], ['F', 'Cl'], ['O', 'S']];
    const lineas = [];
    function tocarTecla(it) {
      it.brillo = 1; sonido.tocar('nota', { f: FREC[it.c] * Math.pow(2, it.r + 1) }); // la nota de verdad: cada ocho elementos se repite, una octava más arriba
    }
    const SIN = 'Active el sonido con el botón del parlante (tecla U) para oír las notas.';
    function escala() {
      if (!sonido.activo) aviso(SIN, 'info', 4000);
      teclas.forEach((it, i) => setTimeout(() => { if (g.children.includes(it.tecla)) tocarTecla(it); }, i * 260));
    }
    function familias() {
      lineas.forEach(l => { g.remove(l); });
      lineas.length = 0;
      PAREJAS.forEach(p => {
        const its = p.map(s => teclas.find(t => t.s === s));
        const a = its[0].f.position, b = its[its.length - 1].f.position;
        const l = new THREE.Mesh(GEO.cil, matColor('#E5484D', { emissive: new THREE.Color('#E5484D'), emissiveIntensity: 0.4 }));
        ponerCilindro(l, a.clone().setZ(0.25).add(new THREE.Vector3(0.82, 0, 0)), b.clone().setZ(0.25).add(new THREE.Vector3(0.82, 0, 0)), 0.06);
        g.add(l); lineas.push(l);
        its.forEach(it => { it.brillo = 1; });
      });
      aviso('Litio, sodio y potasio quedan en la misma columna, igual que flúor y cloro, y oxígeno y azufre: como en las notas musicales, cada ocho se repite el “sonido”.', 'ok', 6000, { explica: true });
    }
    cuerpo.append(
      texto('El químico inglés <b>John Newlands</b> ordenó los elementos por masa y notó que cada <b>ocho</b> elementos se repetían propiedades parecidas, como las notas de una escala musical. La llamó <b>ley de las octavas</b>.'),
      h('div', { class: 'acciones' }, boton('Tocar la escala', () => escala(), 'primario'), boton('Mostrar familias', () => familias())),
      texto('Toque una tecla para oír su nota. (En esa época no se conocían los gases nobles.)', 'suave'),
      texto('La regla falló después del calcio: el hierro quedaba en la misma columna que el oxígeno y el azufre, y no se parece a ellos. Por eso muchos científicos de su época se burlaron de la idea.', 'suave'));
    tocar = (ray) => {
      const hit = ray.intersectObjects(teclas.flatMap(t => [t.tecla, t.f]), false)[0];
      if (hit) { const it = hit.object.userData.item; tocarTecla(it); aviso(`${EL[it.s].n}: nota ${NOTAS[it.c]}${sonido.activo ? '' : `. ${SIN}`}`, 'info', sonido.activo ? 1500 : 3000); }
    };
    act = (dt) => {
      teclas.forEach(it => {
        it.brillo = Math.max(0, it.brillo - dt * 1.4);
        it.tecla.material.color.setRGB(1, 1 - it.brillo * 0.25, 1 - it.brillo * 0.6);
        it.tecla.position.z = -0.25 - it.brillo * 0.15; it.f.position.z = -it.brillo * 0.15;
      });
    };
    encuadrarVisible(app, g, [0, 0.1, 1]);
  }

  /* ---------- Mendeléyev: tabla con espacios vacíos ---------- */
  function mendeleyev() {
    const HUECOS = { Sc: { pred: 44, año: 1879, eka: 'eka-boro' }, Ga: { pred: 68, año: 1875, eka: 'eka-aluminio' }, Ge: { pred: 72, año: 1886, eka: 'eka-silicio' } };
    const conocidos = Object.values(EL).filter(e => e.z <= 36 && e.clase !== 'noble');
    const P = 1.15;
    const pos = (e) => new THREE.Vector3((e.x - 9.5) * P, (2.5 - e.y) * P * 1.05, 0);
    const huecos = [];
    conocidos.forEach(e => {
      if (HUECOS[e.s]) {
        const d = HUECOS[e.s];
        const f = ficha('?', `—=${d.pred}`, d.eka, { borde: '#E5484D', fondo: '#FFF4F2', resalta: true }, 1.05); fichas.push(f);
        f.position.copy(pos(e)); g.add(f);
        const real = tarjeta(e.s, `${m1(e.m)} · ${d.año}`, {}, 1.05); real.position.copy(pos(e)); real.visible = false; g.add(real);
        huecos.push({ f, real, e, d, k: 0 });
      } else { const f = tarjeta(e.s, m1(e.m), {}, 1.05); f.position.copy(pos(e)); g.add(f); }
    });
    const t1 = letrero('Elementos conocidos en 1869, ordenados por masa y por sus propiedades', 0.5); t1.position.set(0, 2.9, 0); g.add(t1);
    let descubrir = false, kD = 0;
    const comp = h('div');
    cuerpo.append(
      texto('El químico ruso <b>Dmitri Mendeléyev</b> ordenó los 63 elementos conocidos por masa atómica, pero puso juntos los que se parecían, aunque eso lo obligara a <b>dejar espacios vacíos</b>. Dijo que ahí había elementos aún no descubiertos y predijo sus propiedades.'),
      h('div', { class: 'acciones' }, boton('Descubrir los elementos que faltaban', () => { descubrir = true; kD = 0; aviso('Galio (1875), escandio (1879) y germanio (1886) llenaron los espacios, con propiedades muy parecidas a las predichas.', 'ok', 6000, { explica: true }); }, 'primario'), boton('Volver a 1869', () => { descubrir = false; huecos.forEach(hh => { hh.k = 0; }); })),
      seccion('Predicción del eka-silicio vs. germanio real', h('div', { class: 'tabla-env' }, h('table', { class: 'tablita' },
        h('thead', {}, h('tr', {}, h('th', {}, 'Propiedad'), h('th', {}, 'Predicho (1871)'), h('th', {}, 'Germanio (1886)'))),
        h('tbody', {},
          h('tr', {}, h('td', {}, 'Masa atómica'), h('td', {}, '72'), h('td', {}, '72,6')),
          h('tr', {}, h('td', {}, 'Densidad (g/cm³)'), h('td', {}, '5,5'), h('td', {}, '5,35')),
          h('tr', {}, h('td', {}, 'Óxido'), h('td', {}, 'EsO₂'), h('td', {}, 'GeO₂')),
          h('tr', {}, h('td', {}, 'Color'), h('td', {}, 'gris oscuro'), h('td', {}, 'gris claro')))))),
      comp,
      texto('Los gases nobles todavía no se conocían: cuando se descubrieron, se agregó una columna completa.', 'suave'));
    act = (dt) => {
      if (descubrir) kD += dt;
      huecos.forEach((hh, i) => {
        const obj = descubrir ? Math.min(1, Math.max(0, (kD - i * 0.6) * 1.5)) : 0;
        hh.k += (obj - hh.k) * Math.min(1, dt * 6);
        const giro = hh.k * Math.PI;
        hh.f.visible = giro < Math.PI / 2; hh.real.visible = !hh.f.visible;
        hh.f.rotation.y = giro; hh.real.rotation.y = giro - Math.PI;
      });
    };
    encuadrarVisible(app, g, [0, 0.05, 1]);
  }

  /* ---------- Moseley: el orden es por número atómico ---------- */
  function moseley() {
    const COL = [['O', 'S', 'Se', 'Te'], ['F', 'Cl', 'Br', 'I']];
    const cards = {};
    COL.forEach((c, i) => c.forEach((s, j) => {
      const f = tarjeta(s, `Z = ${EL[s].z} · ${m1(masa(s))} u`, {}, 1.7); g.add(f);
      cards[s] = { f, destino: new THREE.Vector3((i - 0.5) * 2.6, 2.6 - j * 2, 0) };
      f.position.copy(cards[s].destino);
    }));
    const tG = [letrero('Grupo 16', 0.5), letrero('Grupo 17', 0.5)]; tG[0].position.set(-1.3, 4.1, 0); tG[1].position.set(1.3, 4.1, 0); g.add(...tG);
    const cruz = letrero('', 0.5, { color: '#B4232C', borde: '#F2C1C4' }); cruz.position.set(0, -5.1, 0); g.add(cruz);
    let modo = 'z';
    function poner(m) {
      modo = m;
      const porMasa = m === 'masa';
      cards.Te.destino.set(porMasa ? 1.3 : -1.3, -3.4, 0);
      cards.I.destino.set(porMasa ? -1.3 : 1.3, -3.4, 0);
      cambiarTexto(cruz, porMasa ? '✗ El yodo quedaría con el oxígeno y el azufre' : '✓ Cada elemento queda con su familia', { ...OPT, color: porMasa ? '#B4232C' : '#1F7A3A', borde: porMasa ? '#F2C1C4' : '#BFE3C8' });
    }
    cuerpo.append(
      texto('Mendeléyev puso el <b>telurio</b> (127,6) antes que el <b>yodo</b> (126,9), aunque el telurio tiene más masa, porque el yodo se parece al cloro y al bromo. ¿Por qué ese “error” era correcto?'),
      seccion('Ordenar por', segmentado([['masa', 'Masa atómica'], ['z', 'Número atómico (Z)']], modo, (v) => { sonido.tocar(v === 'masa' ? 'aviso' : 'acierto'); poner(v); })),
      texto('En 1913, <b>Henry Moseley</b> usó rayos X para medir la carga del núcleo de cada elemento y demostró que el orden correcto es por <b>número atómico (Z)</b>, es decir, por la cantidad de protones. Así se ordena la tabla actual: la <b>ley periódica</b>.'),
      texto('Lo mismo pasa con argón y potasio, y con cobalto y níquel.', 'suave'));
    poner('z');
    act = (dt) => { Object.values(cards).forEach(c => c.f.position.lerp(c.destino, Math.min(1, dt * 4))); };
    encuadrarVisible(app, g, [0, 0.05, 1]);
  }

  ir(st.etapa);

  return {
    actualizar(dt, t) { st.t += dt; if (act) act(dt, t); },
    alTocar(ray) { return !!tocar && tocar(ray); },
    salir() { limpiar(); grupo.remove(g); },
    caja() { return new THREE.Box3().setFromObject(g); },
  };
}
