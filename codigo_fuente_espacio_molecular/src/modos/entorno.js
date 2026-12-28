// Tema 1 · Elementos químicos en el entorno
import * as THREE from 'three';
import { crearChoques } from '../choques3d_calc.js';
import { h, aviso, seccion, interruptor, num, formulaHTML, carrusel, controlesPantalla, sepDock, boton } from '../ui.js';
import { EL, MOL, MOLECULAS, colorDe, radioCov } from '../quimica.js';
import { GEO, matElemento, matColor, spriteTexto, cambiarTexto, spriteSimbolo, alFrente, ponerCilindro } from '../graficos.js';
import { Mundo } from '../mundo.js';
import { crearLotes, molde } from '../lotes.js';
import { mostrarFichaMundo } from '../fichas.js';
import { agregarMoleculaEnVista } from '../panel_lab.js';
import { reiniciarUI, liberarGrupo, propia, texto, rnd, vista, encuadrar, reenviarEscena, guardaRespuesta } from './comun.js';
import { escenaLitio } from './escenas/litio.js';
import { porForma } from './escenas/taller.js';
import { tableroLugares } from './escenas/comparar_lugares.js';
import { sonido } from '../sonido.js';
import { crearRitmo, pulso, fondo } from '../sonido_app.js';
let esc = null, tablero = null, lotes = null;

const DATOS = {
  universo: {
    titulo: '¿De qué está hecho el universo?', base: 'De cada 100 átomos del universo', tipo: 'atomos',
    items: [['H', 92, '92 %'], ['He', 7.8, '7,8 %'], ['O', 0.06, '0,06 %'], ['C', 0.03, '0,03 %']],
    cuenta: { H: 92, He: 7, O: 1 },
    texto: 'Casi todo el universo es hidrógeno y helio, los elementos más simples. El oxígeno, el carbono y el resto se formaron después, dentro de las estrellas. Aquí se ven 100 átomos: en una muestra real, el oxígeno sería mucho más escaso que este único átomo.',
  },
  cuerpo: {
    titulo: '¿De qué está hecho el cuerpo humano?', base: 'De cada 100 átomos del cuerpo', tipo: 'atomos',
    items: [['H', 62, '62 %'], ['O', 24, '24 %'], ['C', 12, '12 %'], ['N', 1.1, '1,1 %'], ['Ca', 0.22, '0,22 %'], ['P', 0.22, '0,22 %']],
    cuenta: { H: 62, O: 24, C: 12, N: 1, Ca: 1 },
    texto: 'Contando átomos, el cuerpo es sobre todo hidrógeno y oxígeno, porque cerca del 60 % de nuestra masa es agua. El carbono forma el esqueleto de las biomoléculas. Solo cuatro elementos (C, H, O y N) suman más del 99 % de los átomos.',
  },
  aire: {
    titulo: '¿De qué está hecho el aire?', base: 'De cada 100 moléculas de aire seco', tipo: 'moleculas',
    items: [['N₂', 78.08, '78,08 %', 'N'], ['O₂', 20.95, '20,95 %', 'O'], ['Ar', 0.93, '0,93 %', 'Ar'], ['CO₂', 0.04, '0,04 %', 'C']],
    cuenta: { n2: 78, o2: 21, Ar: 1 },
    texto: 'El aire es una mezcla. Casi 4 de cada 5 moléculas son de nitrógeno (N₂) y 1 de cada 5 es de oxígeno (O₂). Para ver una sola molécula de dióxido de carbono habría que juntar unas 2500 moléculas de aire.',
  },
  corteza: {
    titulo: '¿De qué está hecha la corteza terrestre?', base: 'De cada 100 g de corteza terrestre', tipo: 'barras',
    items: [['O', 46.1], ['Si', 28.2], ['Al', 8.2], ['Fe', 5.6], ['Ca', 4.2], ['Na', 2.4], ['Mg', 2.3], ['K', 2.1]],
    texto: 'En las rocas el oxígeno está combinado con silicio y metales, formando minerales como el cuarzo (SiO₂). Por eso, aunque lo respiramos como gas, el oxígeno es casi la mitad de la masa de la corteza.',
  },
};

// carrusel de 4 lugares: dibujo, nombre corto y qué se cuenta en cada uno
const IC_LUGAR = (d) => `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round">${d}</svg>`;
const LUGARES = [
  { id: 'universo', t: 'Universo', sub: 'átomos', mini: IC_LUGAR('<path d="M12 3l1.6 4.4L18 9l-4.4 1.6L12 15l-1.6-4.4L6 9l4.4-1.6zM18.5 15l.8 2.2 2.2.8-2.2.8-.8 2.2-.8-2.2-2.2-.8 2.2-.8zM5 16h.01"/>') },
  { id: 'cuerpo', t: 'Cuerpo humano', sub: 'átomos', mini: IC_LUGAR('<circle cx="12" cy="5" r="2.5"/><path d="M5 10h14M12 8v7M12 15l-3 6M12 15l3 6"/>') },
  { id: 'aire', t: 'Aire', sub: 'moléculas', mini: IC_LUGAR('<path d="M3 8h11a2.5 2.5 0 1 0-2.5-2.5M3 12h15a2.5 2.5 0 1 1-2.5 2.5M3 16h8a2.5 2.5 0 1 1-2.5 2.5"/>') },
  { id: 'corteza', t: 'Corteza terrestre', sub: 'masa', mini: IC_LUGAR('<path d="M2 20l7-12 4 6 3-4 6 10z"/>') },
];

function barraLugares(app, s) {
  const comparar = boton('Comparar los 4', () => {
    const abrir = !tablero;
    if (tablero) { tablero.quitar(); tablero = null; }
    if (abrir) tablero = tableroLugares(app, DATOS, LUGARES.map(l => [l.id, l.t]), (id) => { if (id === s) { tablero.quitar(); tablero = null; marcar(); } else app.irModo('entorno', id); });
    marcar();
  }, 'btn-comparar', 'Ver los cuatro lugares lado a lado');
  const marcar = () => { comparar.setAttribute('aria-pressed', String(!!tablero)); grupo.visible = !tablero; app.ficha.ocultar(); };
  comparar.setAttribute('aria-pressed', 'false');
  controlesPantalla(app, carrusel(app, { items: LUGARES, valor: s, alCambiar: (id) => app.irModo('entorno', id), etiqueta: 'Lugar', unidad: 'lugares' }), sepDock(), comparar);
}

// enlaces que suele formar cada uno: varillas alrededor de la esfera grande, sin bolita en la punta (se confundía con un hidrógeno)
const BRAZOS = {
  C: [35, 145, 225, 315], N: [150, 30, 270], O: [218, 322], H: [270],
};
const ENLACES_TXT = { C: '4 enlaces', N: '3 enlaces', O: '2 enlaces', H: '1 enlace' };
// los brazos se dibujan alrededor del centro de su grupo (así flotan junto con la esfera)
function brazos(s, padre) {
  const centro = new THREE.Vector3();
  BRAZOS[s].forEach((ang, i) => {
    const a = ang * Math.PI / 180;
    const dir = new THREE.Vector3(Math.cos(a), Math.sin(a), s === 'C' ? (i % 2 ? 0.35 : -0.35) : 0).normalize();
    const fin = centro.clone().addScaledVector(dir, 2.05);
    const palo = new THREE.Mesh(GEO.cil, matColor('#8C9BB8'));
    ponerCilindro(palo, centro.clone().addScaledVector(dir, 1.05), fin, 0.13);
    padre.add(palo);
  });
}

const CHON = {
  C: { pos: [-6.2, 1.2, 0], mol: 'co2', texto: 'Forma el esqueleto de las biomoléculas porque puede unirse a 4 átomos, incluso a otros carbonos, formando cadenas y anillos. En el ciclo del carbono, las plantas captan CO₂ en la fotosíntesis y los seres vivos lo devuelven al respirar.' },
  H: { pos: [6.2, 1.2, 0], mol: 'h2o', texto: 'Está en el agua y en todas las biomoléculas, siempre formando 1 enlace. En el Sol, la fusión de hidrógeno libera la energía que llega a la Tierra y hace posible la fotosíntesis.' },
  O: { pos: [-6.2, -4, 0], mol: 'o2', texto: 'Lo usamos en la respiración celular para obtener energía de la glucosa. Es el 21 % del aire y forma parte del agua. En el ciclo del oxígeno, la fotosíntesis lo libera y la respiración lo consume.' },
  N: { pos: [6.2, -4, 0], mol: 'n2', texto: 'Es parte de las proteínas y del ADN. Aunque forma el 78 % del aire, las plantas no pueden usar el N₂ directamente: bacterias del suelo lo transforman en compuestos que sí pueden absorber (fijación del nitrógeno).' },
};

// Fase 10B · la molécula del centro se elige con un carrusel (la glucosa y cinco más); las cuatro de los lados quedan fijas.
export const CENTRO = ['glucosa', 'ch4', 'nh3', 'etanol', 'urea', 'paracetamol'];
const POS_CENTRO = new THREE.Vector3(0, -0.8, 0);
let centroClave = 'glucosa', atomosCentro = [], fraseCentro = null;
let grupo = null, parts = [], agrupar = false, sub = null, mundo = null, R = 7, grandes = [], CAJA = new THREE.Vector3(9, 6.5, 5);
const PARED = { min: new THREE.Vector3(), max: new THREE.Vector3() };
let choques = null;
const ritmo = crearRitmo();
let PX = 1.5, PY = 1.5; // separación en la tabla de 10 × 10
const Q_TABLA = new THREE.Quaternion(); // en la tabla, cada molécula queda horizontal

function radioVis(s) { return (0.16 + 0.42 * radioCov(s)) * 1.25; }

function particula(clave) {
  const g = new THREE.Group();
  if (clave === 'n2' || clave === 'o2') {
    const s = clave === 'n2' ? 'N' : 'O', r = radioVis(s) * 0.8, d = clave === 'n2' ? 1.1 : 1.21;
    const a = new THREE.Mesh(GEO.esfera, matElemento(s)), b = a.clone();
    a.scale.setScalar(r); b.scale.setScalar(r); a.position.x = -d / 2; b.position.x = d / 2;
    const c = new THREE.Mesh(GEO.cil, matElemento(s));
    ponerCilindro(c, a.position, b.position, 0.08);
    g.add(molde(a), molde(b), molde(c));
    g.userData.s = s; g.userData.r = d / 2 + r;
  } else {
    const m = new THREE.Mesh(GEO.esfera, matElemento(clave));
    m.scale.setScalar(radioVis(clave));
    g.add(molde(m));
    g.userData.s = clave; g.userData.r = radioVis(clave);
  }
  g.userData.v = new THREE.Vector3(rnd(-1, 1), rnd(-1, 1), rnd(-1, 1)).normalize().multiplyScalar(rnd(0.6, 1.4));
  g.userData.w = new THREE.Vector3(rnd(-1, 1), rnd(-1, 1), rnd(-1, 1)).multiplyScalar(0.8);
  g.userData.clave = clave;
  g.userData.bolas = g.children.filter((o) => o.geometry === GEO.esfera).map((o) => [...o.position.toArray(), o.scale.x]);
  g.userData.rapidez = g.userData.v.length();
  g.position.set(rnd(-1, 1) * (CAJA.x - 1), rnd(-1, 1) * (CAJA.y - 1), rnd(-1, 1) * (CAJA.z - 1));
  return g;
}

function nube(app, d) {
  // un recipiente transparente: en un gas las moléculas están muy separadas y se mueven al azar
  const gas = d.tipo === 'moleculas';
  lotes = crearLotes(app, grupo); // las 100 partículas
  CAJA = gas ? new THREE.Vector3(12, 8.5, 7) : new THREE.Vector3(9, 7.5, 5.5);
  PX = gas ? 2.2 : 1.55; PY = gas ? 1.45 : 1.55;
  const geo = new THREE.BoxGeometry(CAJA.x * 2, CAJA.y * 2, CAJA.z * 2);
  const aristas = new THREE.LineSegments(new THREE.EdgesGeometry(geo), new THREE.LineBasicMaterial({ color: '#8C9BB8' }));
  aristas.userData.propio = true;
  const paredes = propia(geo, new THREE.MeshStandardMaterial({ color: '#D7E4F5', transparent: true, opacity: 0.07, depthWrite: false, side: THREE.BackSide }));
  grupo.add(aristas, paredes);
  const rot = spriteTexto(d.tipo === 'moleculas' ? 'Recipiente con aire · 100 moléculas' : 'Muestra de 100 átomos', 0.5, { color: '#5B667A', fondo: 'rgba(255,255,255,0.92)', borde: '#D5DBE5', tam: 44, peso: 800, padding: 16 });
  rot.position.set(0, CAJA.y + 0.8, 0); rot.userData.rotGas = true;
  grupo.add(rot);
  parts = [];
  for (const [clave, n] of Object.entries(d.cuenta)) for (let i = 0; i < n; i++) {
    const p = particula(clave);
    // en el gas las moléculas se ven más chicas (hay mucho espacio vacío); en la tabla, que quepan en su casilla
    p.userData.escGas = gas ? 0.75 : 1;
    p.userData.escTabla = Math.min(1, (gas && clave.length === 2 && clave !== 'Ar' ? PX * 0.42 : PY * 0.4) / p.userData.r);
    p.scale.setScalar(p.userData.escGas);
    parts.push(p); grupo.add(p);
  }
  // chocan entre ellas y con las paredes: ninguna se mete en otra (choques3d_calc.js). Las más grandes son más pesadas y se corren menos
  const cuerpos = parts.map((p) => {
    const { v, w, bolas } = p.userData;
    return { p: p.position, q: bolas.length > 1 ? p.quaternion : null, v, w, bolas, m: bolas.reduce((s, b) => s + b[3] ** 3, 0), get k() { return p.scale.x; } };
  });
  PARED.min.copy(CAJA).negate(); PARED.max.copy(CAJA);
  choques = crearChoques({ cuerpos, min: PARED.min, max: PARED.max });
  choques.acomodar();
  let yAnt = Infinity;
  // al ordenar: una tabla de 10 × 10 ("de cada 100"), cada tipo con su color y su cantidad al costado
  const claves = Object.keys(d.cuenta);
  let k = 0;
  claves.forEach((cl) => {
    const miembros = parts.filter(p => p.userData.clave === cl);
    const fila0 = Math.floor(k / 10);
    miembros.forEach((p) => {
      const col = k % 10, fila = Math.floor(k / 10);
      p.userData.destino = new THREE.Vector3((col - 4.5) * PX, (4.5 - fila) * PY, 0);
      k++;
    });
    const fila1 = Math.floor((k - 1) / 10);
    const nombre = (d.items.find(it => (it[3] || it[0]).toLowerCase() === (cl === 'n2' ? 'n' : cl === 'o2' ? 'o' : cl.toLowerCase())) || [cl])[0];
    const etq = spriteTexto(`${nombre} · ${miembros.length}`, 0.6, { color: '#17202E', fondo: 'rgba(255,255,255,0.96)', borde: colorDe(miembros[0].userData.s), tam: 48, peso: 900, padding: 18 });
    etq.center.set(0, 0.5);
    let y = (4.5 - (fila0 + fila1) / 2) * PY;
    if (y > yAnt - 0.8) y = yAnt - 0.8; // si dos grupos comparten fila, el letrero baja un poco
    yAnt = y;
    etq.position.set(5 * PX + 0.4, y, 0);
    etq.visible = false; etq.userData.etqGrupo = true;
    grupo.add(etq);
  });
}

function barras(app, d) {
  const base = propia(new THREE.BoxGeometry(d.items.length * 2.2 + 1, 0.12, 2.6), matColor('#E6EBF2'));
  base.position.y = -0.06;
  grupo.add(base);
  const macizos = app.letreros.solidos = [], textos = []; // de lado, cada columna tapa los porcentajes de las de atrás
  d.items.forEach(([s, pct], i) => {
    const x = (i - (d.items.length - 1) / 2) * 2.2;
    const alto = pct * 0.2;
    const col = new THREE.Mesh(GEO.cil, matElemento(s));
    col.scale.set(0.55, alto, 0.55); col.position.set(x, alto / 2, 0);
    const at = new THREE.Mesh(GEO.esfera, matElemento(s));
    const r = radioVis('O') * 1.1; /* todas iguales: lo que se compara es la altura */ at.scale.setScalar(r); at.position.set(x, alto + r, 0);
    const estilo = { color: '#17202E', fondo: 'rgba(255,255,255,0.94)', borde: '#D5DBE5', tam: 46, peso: 800, padding: 18 }, cima = alto + 2 * r;
    const et = spriteTexto(`${s} · ${num(pct, 1)} %`, 0.5, estilo);
    et.position.set(x, cima + 0.55, 0);
    grupo.add(col, at, et); macizos.push(col, at);
    textos.push((v) => { et.userData.alto = v ? 1 : 0.5; cambiarTexto(et, `${s}${v ? '\n' : ' · '}${num(pct, 1)} %`, estilo); et.position.y = cima + (v ? 0.95 : 0.55); });
  });
  // en un celular vertical la letra se agranda y en un solo renglón se metía detrás de la esfera de al lado: ahí va en dos
  formaBarras = porForma(app, [], () => {}, (v) => textos.forEach((t) => t(v))); formaBarras();
}

let guardado = false, formaBarras = null;
function chon(app) {
  centroClave = 'glucosa'; atomosCentro = []; fraseCentro = null;
  mundo = new Mundo(app, { editable: false, ver: { simbolos: true, nombres: true } });
  grandes = []; guardado = false;
  for (const [s, d] of Object.entries(CHON)) {
    // esfera, símbolo, letrero y brazos van en un solo grupo: flotan juntos
    const g = new THREE.Group(); g.position.set(...d.pos);
    const m = new THREE.Mesh(GEO.esfera, matElemento(s));
    m.scale.setScalar(1.15);
    m.userData.chon = s;
    // en la sala, cuántos enlaces forma espera a la respuesta de la pregunta
    const estilo = { color: '#17202E', fondo: 'rgba(255,255,255,0.94)', borde: colorDe(s), tam: 50, peso: 900, padding: 18 }, dice = (g) => (g ? EL[s].n : `${EL[s].n} · ${ENLACES_TXT[s]}`);
    const et = spriteTexto(dice(false), 0.62, estilo);
    m.userData.guardar = (g) => cambiarTexto(et, dice(g), estilo);
    et.position.set(0, 2.35, 0);
    brazos(s, g);
    // el símbolo va en la cara de la esfera que mira a la cámara
    const sim = spriteSimbolo(s, 0.9, colorDe(s));
    sim.scale.multiplyScalar(1 / 1.15); m.add(alFrente(sim));
    g.add(m, et);
    grupo.add(g);
    grandes.push(m);
  }
  poblarChon();
  // mismo modo que Biomoléculas: arrastrar traslada, Mayús + arrastrar gira; el toque de los H es tolerante (Fase 10B)
  app.interaccion.activar(mundo, { herramientas: ['mover', 'girar', 'medir'], alSeleccionar: (a, e) => alElegirChon(app, a, e), tolerancia: 18 });
  app.barra.append(app.interaccion.barraHerramientas());
  // para las pruebas: posiciones de los H y de las esferas grandes, y la molécula del centro
  app.extra.chon = { hidrogenos: () => mundo.atomos.filter((a) => a.s === 'H').map((a) => a.p.toArray()), centro: () => centroClave, moleculas: () => mundo.comps.length };
}
// las cuatro moléculas de los lados y la del centro, en su lugar de origen
function poblarChon() {
  mundo.limpiar();
  for (const d of Object.values(CHON)) {
    const lado = d.pos[0] < 0 ? -1 : 1;
    mundo.agregarMolecula(d.mol, new THREE.Vector3(d.pos[0] + lado * 5.2, d.pos[1], 0.5));
  }
  atomosCentro = mundo.agregarMolecula(centroClave, POS_CENTRO.clone());
}
function cambiarCentro(clave) {
  atomosCentro.forEach((a) => { if (mundo.atomos.includes(a)) mundo.quitarAtomo(a); });
  centroClave = clave;
  atomosCentro = mundo.agregarMolecula(clave, POS_CENTRO.clone());
  if (fraseCentro) fraseCentro.innerHTML = `<b>${MOL[clave].n}</b> (${formulaHTML(MOL[clave].f)}): ${MOL[clave].v}`;
}
// un átomo (toque directo o tolerante) abre su ficha; un toque en el vacío puede ser una de las cuatro esferas grandes
function alElegirChon(app, a, e) {
  if (a) { mostrarFichaMundo(app, mundo, a); return; }
  if (e) {
    const hit = app.interaccion.rayo(e).intersectObjects(grandes, false)[0];
    if (hit) {
      const s = hit.object.userData.chon;
      app.ficha.mostrar({ titulo: `${EL[s].n} <span class="sim">${s}</span>`, html: `<p>${CHON[s].texto}</p>` });
      return;
    }
  }
  app.ficha.ocultar();
}

function panel(app, d) {
  const cont = [];
  if (d) {
    cont.push(seccion(d.base, h('div', { class: 'leyenda' }, ...d.items.map(([s, pct, txt, el]) => {
      const sim = el || s;
      return h('div', { class: 'ley' }, h('span', { class: 'punto', style: { background: colorDe(sim) } }), h('span', { class: 'ley-n', html: `${EL[sim] && s.length <= 2 ? EL[sim].n + ' (' + s + ')' : formulaHTML(s)}` }), h('b', {}, txt || `${num(pct, 1)} %`));
    }))));
    cont.push(texto(d.texto));
    if (d.tipo !== 'barras') {
      cont.push(seccion('Explorar', interruptor('Ordenar para contar (tabla de 10 × 10)', agrupar, (v) => {
        agrupar = v; sonido.tocar('nota', { x: v ? 0.7 : 0.35 });
        grupo.children.forEach(o => { if (o.userData.etqGrupo) o.visible = v; if (o.userData.rotGas || o.isLineSegments || (o.isMesh && o.material && o.material.side === THREE.BackSide)) o.visible = !v; });
        if (!v) parts.forEach(p => p.userData.v.set(rnd(-1, 1), rnd(-1, 1), rnd(-1, 1)).normalize());
        if (v) { app.soltarEncuadre(); vista(app, new THREE.Vector3(1.8, 0, 0), 10 * PX + 9, new THREE.Vector3(0, 0, 1)); }
        else verRecipiente(app, d);
      }, 'Ordena las partículas en una tabla de 10 × 10 para contarlas')));
      cont.push(texto(d.tipo === 'moleculas'
        ? 'El aire es un gas: sus moléculas están muy separadas entre sí, con mucho espacio vacío, y se mueven al azar chocando con las paredes del recipiente. Al ordenarlas en una tabla de 10 × 10 se ve que 78 de cada 100 son de nitrógeno.'
        : 'Es una muestra de 100 átomos. Al ordenarlos en una tabla de 10 × 10 se puede contar cuántos hay de cada elemento.', 'suave'));
      if (sub === 'cuerpo') cont.push(texto('En el cuerpo estos átomos están unidos: forman agua, proteínas y grasas. Aquí se cuentan <b>átomos</b>; si se compara la masa, el primero es el oxígeno.', 'suave'));
    }
  }
  app.panel.append(...cont);
}

function entrarSub(app, s) {
  sub = s; agrupar = false;
  grupo = new THREE.Group();
  app.scene.add(grupo);
  if (DATOS[s]) {
    const d = DATOS[s];
    barraLugares(app, s);
    if (d.tipo === 'barras') barras(app, d); else nube(app, d);
    panel(app, d);
    if (d.tipo === 'barras') encuadrar(app, [-9.3, -0.1, -1.3], [9.3, 11.2, 1.3], [0.1, 0.25, 1]);
    else verRecipiente(app, d);
  } else if (s === 'chon') {
    chon(app);
    app.panel.append(texto('Cuatro elementos forman casi toda la materia de los seres vivos: <b>carbono, hidrógeno, oxígeno y nitrógeno</b>. Toque cada esfera grande para ver su función en la naturaleza.'),
      seccion('Enlaces que forma cada uno', h('div', { class: 'enl-chon', html: Object.entries({ C: 4, N: 3, O: 2, H: 1 }).map(([k, n]) => `<span><i style="background:${colorDe(k)}"></i><b>${k}: ${n}</b></span>`).join('') })),
      texto('Las varillas muestran cuántos enlaces suele formar cada átomo. En la realidad no hay varillas: son pares de electrones compartidos. Por eso el carbono arma cadenas y anillos, y el hidrógeno queda siempre en los extremos.', 'suave'),
      seccion('Molécula del centro',
        carrusel(app, { items: CENTRO.map((k) => ({ id: k, t: MOL[k].n, sub: MOL[k].f })), valor: centroClave, etiqueta: 'Molécula del centro', unidad: 'moléculas', alCambiar: (k) => { sonido.tocar('nota', { x: CENTRO.indexOf(k) / CENTRO.length }); cambiarCentro(k); app.despertar(); } }),
        (fraseCentro = h('p', { class: 'ptxt', html: `<b>${MOL[centroClave].n}</b> (${formulaHTML(MOL[centroClave].f)}): ${MOL[centroClave].v}` }))),
      seccion('Mover y girar',
        texto('Arrastre una molécula para moverla. Con Mayús + arrastrar (o la herramienta Girar) la gira. También se pueden tocar los átomos de hidrógeno, aunque sean chicos.', 'suave'),
        boton('Volver a ordenar', () => { poblarChon(); app.interaccion.limpiarMedida(); app.ficha.ocultar(); app.despertar(); }, '', 'Devuelve todas las moléculas a su lugar')));
    encuadrar(app, [-13.6, -6.3, -2.3], [13, 4.2, 2.2], [0, 0.1, 1]);
  } else if (s === 'litio') {
    esc = escenaLitio(app, grupo);
  } else if (s === 'bio') {
    mundo = new Mundo(app, { editable: false, lotes: true, nombresAbajo: true, ver: { simbolos: false, nombres: true } });
    const bio = MOLECULAS.filter(m => m.cat === 'bio');
    const caja = ordenarBio(bio);
    const alSel = (a) => {
      if (!a) { app.ficha.ocultar(); return; }
      sonido.tocar('nota', { x: 0.2 + 0.6 * mundo.comps.indexOf(a.comp) / Math.max(1, mundo.comps.length), nivel: 0.7 });
      const c = mundo.compDe(a);
      const m = MOLECULAS.find(x => x.n === c.nombre);
      mostrarFichaMundo(app, mundo, a, { acciones: m ? [['Abrir en el laboratorio', () => { app.extra.irA = (mm, al) => agregarMoleculaEnVista(app, mm, m.k, al); app.irModo('libre'); }]] : [] });
    };
    app.interaccion.activar(mundo, { herramientas: ['mover', 'girar', 'medir'], alSeleccionar: alSel });
    app.barra.append(app.interaccion.barraHerramientas());
    app.panel.append(
      texto('Las biomoléculas son las moléculas de los seres vivos. Están formadas casi solo por <b>C, H, O y N</b> (y algo de P y S).'),
      seccion('Lo que hay en el espacio', h('ul', { class: 'plista' },
        ...bio.map(m => h('li', { html: `<b>${m.n}</b>: ${m.d}` })))),
      seccion('Ver', interruptor('Símbolos de los átomos', false, (v) => mundo.setVer('simbolos', v)), interruptor('Nombres', true, (v) => mundo.setVer('nombres', v))),
    );
    app.encuadrarLibre(caja, new THREE.Vector3(0, 0.1, 1), 1.04);
  }
}
// Biomoléculas en 3 columnas: entre una y otra quedan al menos HUECO unidades y el nombre va debajo, centrado.
// Devuelve la caja que las envuelve, con el sitio de los nombres.
const HUECO = 5, COLUMNAS = 3;
function ordenarBio(bio) {
  const piezas = bio.map((m) => {
    const atomos = mundo.agregarMolecula(m.k, new THREE.Vector3());
    const caja = new THREE.Box3();
    atomos.forEach((a) => caja.expandByPoint(a.p.clone().addScalar(mundo.radio(a))).expandByPoint(a.p.clone().addScalar(-mundo.radio(a))));
    return { atomos, caja, c: caja.getCenter(new THREE.Vector3()), t: caja.getSize(new THREE.Vector3()) };
  });
  const filas = Math.ceil(piezas.length / COLUMNAS);
  const ancho = Array.from({ length: COLUMNAS }, (_, i) => Math.max(0, ...piezas.filter((_, k) => k % COLUMNAS === i).map(p => p.t.x)));
  const alto = Array.from({ length: filas }, (_, f) => Math.max(...piezas.slice(f * COLUMNAS, (f + 1) * COLUMNAS).map(p => p.t.y)));
  const total = ancho.reduce((s, a) => s + a, 0) + HUECO * (COLUMNAS - 1), altoTotal = alto.reduce((s, a) => s + a, 0) + HUECO * (filas - 1);
  piezas.forEach((p, i) => {
    const col = i % COLUMNAS, fila = Math.floor(i / COLUMNAS);
    const x = -total / 2 + ancho.slice(0, col).reduce((s, a) => s + a, 0) + HUECO * col + ancho[col] / 2;
    const y = altoTotal / 2 - alto.slice(0, fila).reduce((s, a) => s + a, 0) - HUECO * fila - alto[fila] / 2;
    const d = new THREE.Vector3(x, y, 0).sub(p.c);
    p.atomos.forEach(a => a.p.add(d));
  });
  return new THREE.Box3(new THREE.Vector3(-total / 2 - 1, -altoTotal / 2 - 2, -2.2), new THREE.Vector3(total / 2 + 1, altoTotal / 2 + 0.5, 2.2));
}

// el recipiente entero con su letrero (el del aire es más grande)
function verRecipiente(app, d) {
  if (d.tipo === 'moleculas') encuadrar(app, [-12, -8.5, -7], [12, 9.6, 7], [0.35, 0.3, 1]);
  else encuadrar(app, [-9, -8.1, -5.5], [9, 8.6, 5.5], [0.35, 0.3, 1]);
}

export const entorno = {
  ...reenviarEscena(() => esc),
  entrar(app, s) { entrarSub(app, s); },
  cambiarSub(app, s) { this.salir(app); reiniciarUI(app); entrarSub(app, s); },
  salir(app) {
    if (tablero) { tablero.quitar(); tablero = null; }
    if (esc) { esc.salir(); esc = null; }
    if (lotes) { lotes.quitar(); lotes = null; }
    liberarGrupo(app, grupo); grupo = null; parts = []; choques = null; formaBarras = null;
    if (mundo) { app.interaccion.desactivar(); mundo.destruir(); mundo = null; }
    atomosCentro = []; fraseCentro = null;
  },
  actualizar(app, dt, t) {
    if (esc) { esc.actualizar(dt, t); return; }
    if (mundo) mundo.actualizar(dt);
    if (formaBarras) formaBarras();
    if (parts.length && !agrupar) { // pulsos sueltos, que se callan solos si nadie toca nada
      if (ritmo(dt, sub === 'aire' ? 0.6 : 1)) pulso('choque', { x: { universo: 0.9, aire: 0.65, cuerpo: 0.45, corteza: 0.12 }[sub] ?? 0.5, nivel: 0.55 });
      if (sub === 'aire') fondo('viento', 0.2);
    }
    if (parts.length) {
      PARED.max.copy(CAJA).multiplyScalar(agrupar ? 9 : 1); PARED.min.copy(PARED.max).negate(); // al ordenar, la caja no se dibuja
      if (!agrupar) choques.avanzar(dt * (sub === 'aire' ? 2.4 : 1.2), (h) => { for (const { userData: { v, w, rapidez } } of parts) { v.multiplyScalar(1 + (rapidez / Math.max(v.length(), 0.05) - 1) * Math.min(1, h * 0.8)); w.clampLength(0, 1.4); } });
    }
    for (const p of parts) {
      const u = p.userData;
      if (agrupar && u.destino) {
        // en la tabla, las moléculas quedan en diagonal para que se vean sus dos átomos sin chocar con las vecinas
        p.position.lerp(u.destino, 1 - Math.exp(-dt * 3));
        p.quaternion.slerp(Q_TABLA, 1 - Math.exp(-dt * 4));
        p.scale.setScalar(THREE.MathUtils.lerp(p.scale.x, u.escTabla, 1 - Math.exp(-dt * 4)));
      } else {
        if (u.escGas && Math.abs(p.scale.x - u.escGas) > 1e-3) p.scale.setScalar(THREE.MathUtils.lerp(p.scale.x, u.escGas, 1 - Math.exp(-dt * 4)));
      }
    }
    if (parts.length && agrupar) choques.acomodar(1); // camino a su casillero se esquivan
    if (sub === 'chon') {
      const g = guardaRespuesta(app); if (g !== guardado) { guardado = g; grandes.forEach((m) => m.userData.guardar(g)); }
      grandes.forEach((m, i) => { m.parent.position.y = CHON[m.userData.chon].pos[1] + Math.sin(t * 0.8 + i) * 0.12; });
    }
  },
  caja() {
    if (mundo && mundo.atomos.length) return mundo.caja().union(grupo ? new THREE.Box3().setFromObject(grupo) : new THREE.Box3());
    return grupo ? new THREE.Box3().setFromObject(grupo) : null;
  },
};
