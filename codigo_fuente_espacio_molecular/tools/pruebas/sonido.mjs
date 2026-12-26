// Sonido (1.4.1): el motor sin audio, con un audio de mentira y el mapa de las 92 secciones.
//   node --no-warnings tools/pruebas/sonido.mjs
import fs from 'node:fs';
import { crearSonido, sonido, GOLPES, CAPAS, TOPE_VOCES, TOPE_CAPAS, VOLUMEN, FUNDIDO } from '../../src/sonido.js';
import { MAPA, GRUPOS_SONIDO, sonidosDelPaso, sonidosDe } from '../../src/sonido_mapa.js';
import { SECCIONES } from '../../escritorio-tauri/tools/edge.mjs';

let mal = 0, n = 0;
const es = (que, ok, extra = '') => { n++; if (!ok) mal++; if (!ok || process.argv.includes('--todo')) console.log(`${ok ? 'bien' : 'MAL '} ${que}${ok ? '' : ` ${extra}`}`); };

/* ---------- 1 · sin audio (Node): responde sin fallar ---------- */
es('parte apagado', sonido.activo === false);
es('en Node no hay audio', sonido.disponible === false);
let cayo = null;
try {
  for (const g of Object.keys(GOLPES)) sonido.tocar(g);
  sonido.activar(); sonido.desbloquear();
  for (const g of Object.keys(GOLPES)) es(`sin audio, ${g} responde false`, sonido.tocar(g, { x: 0.5 }) === false);
  for (const c of Object.keys(CAPAS)) es(`sin audio, ${c} responde false`, sonido.mantener(c, 0.5) === false);
  sonido.callar(); sonido.callarCapas(); sonido.ocultar(true); sonido.ocultar(false); sonido.alternar(); sonido.silenciar();
} catch (e) { cayo = e; }
es('sin audio nada lanza un error', cayo === null, String(cayo));
es('un nombre que no existe no molesta', sonido.tocar('no-existe') === false && sonido.mantener('no-existe') === false);

/* ---------- 2 · un AudioContext de mentira que lleva la cuenta ---------- */
const cuenta = { fuentes: [], ctx: 0 };
class Param {
  constructor(v = 0) { this.value = v; this.ev = []; }
  ok(...x) { if (!x.every(Number.isFinite)) throw new Error('parámetro que no es número'); }
  setValueAtTime(v, t) { this.ok(v, t); this.ev.push(['valor', v, t]); return this; }
  linearRampToValueAtTime(v, t) { this.ok(v, t); this.ev.push(['recta', v, t]); return this; }
  exponentialRampToValueAtTime(v, t) { this.ok(v, t); if (!(v > 0)) throw new Error('rampa exponencial a cero'); this.ev.push(['exp', v, t]); return this; }
  setTargetAtTime(v, t, k) { this.ok(v, t, k); if (!(k > 0)) throw new Error('constante de tiempo nula'); this.ev.push(['hacia', v, t, k]); return this; }
  cancelScheduledValues(t) { this.ok(t); this.ev = this.ev.filter((e) => e[2] < t); return this; }
}
class Nodo { constructor(c) { this.c = c; this.a = new Set(); } connect(x) { this.a.add(x); return x; } disconnect() { this.a.clear(); } }
class Fuente extends Nodo {
  constructor(c) { super(c); this.frequency = new Param(440); this.ini = null; this.para = Infinity; cuenta.fuentes.push(this); }
  start(t = 0) { if (this.ini !== null) throw new Error('dos veces start'); this.ini = Math.max(t, this.c.currentTime); }
  stop(t = 0) { if (this.ini === null) throw new Error('stop antes de start'); this.para = t; }
}
class CtxFalso {
  constructor() { cuenta.ctx++; this.currentTime = 0; this.sampleRate = 8000; this.state = 'suspended'; this.destination = new Nodo(this); }
  resume() { this.state = 'running'; return Promise.resolve(); }
  suspend() { this.state = 'suspended'; return Promise.resolve(); }
  createGain() { const g = new Nodo(this); g.gain = new Param(1); return g; }
  createOscillator() { return new Fuente(this); }
  createBufferSource() { return new Fuente(this); }
  createBiquadFilter() { const f = new Nodo(this); f.frequency = new Param(350); f.Q = new Param(1); return f; }
  createConvolver() { return new Nodo(this); }
  createDynamicsCompressor() { const d = new Nodo(this); for (const k of ['threshold', 'knee', 'ratio', 'attack', 'release']) d[k] = new Param(); cuenta.limitador = d; return d; }
  createBuffer(c, l) { const d = Array.from({ length: c }, () => new Float32Array(l)); return { getChannelData: (i) => d[i] }; }
}
let ms = 0, ctx = null, tareas = [], ficha = 0;
const caja = {};
const nuevo = () => {
  cuenta.fuentes.length = 0; ms = 0; tareas = [];
  return crearSonido({
    Contexto: class extends CtxFalso { constructor() { super(); ctx = this; } }, ahora: () => ms,
    poner: (f, en) => { tareas.push({ id: ++ficha, f, t: ms + en }); return ficha; }, quitar: (id) => { tareas = tareas.filter((x) => x.id !== id); },
    guardado: { leer: (k, d) => (k in caja ? caja[k] : d), escribir: (k, v) => { caja[k] = v; } },
  });
};
const pasar = (m) => { ms += m; if (ctx) ctx.currentTime += m / 1000; const ya = tareas.filter((x) => x.t <= ms); tareas = tareas.filter((x) => x.t > ms); ya.forEach((x) => x.f()); };
const vivas = () => cuenta.fuentes.filter((f) => f.ini <= ctx.currentTime && f.para > ctx.currentTime).length;

/* ---------- 3 · encender, apagar y recordar ---------- */
let s = nuevo();
const antes = cuenta.ctx;
es('apagado: no abre el audio aunque le pidan sonar', s.tocar('clic') === false && s.desbloquear() === false && cuenta.ctx === antes);
let avisos = 0; s.alCambiar(() => avisos++);
s.activar();
es('al activar abre el audio y lo recuerda', cuenta.ctx === antes + 1 && caja.sonido === true && s.activo && avisos === 1);
es('hay un limitador al final', cuenta.limitador.ratio.value >= 8 && [...cuenta.limitador.a].some((x) => x.a.has(ctx.destination)));
es('volumen maestro agradable', VOLUMEN > 0.2 && VOLUMEN <= 0.4);
es('activado, un clic suena', s.tocar('clic') === true && s.estado().voces === 1);
s.silenciar();
es('al silenciar lo recuerda y deja de sonar', caja.sonido === false && s.tocar('gota') === false && s.estado().voces === 0);
pasar(200);
es('tras el fundido no queda ninguna fuente viva', vivas() === 0, `${vivas()}`);
es('silenciado, el audio se duerme', ctx.state === 'suspended');
caja.sonido = true; s = nuevo();
es('al volver a abrir la app sigue activado, pero espera un gesto', s.activo && s.tocar('clic') === false);
s.desbloquear();
es('con el primer gesto ya suena', s.tocar('clic') === true);

/* ---------- 4 · cada receta se arma sin errores, en todas sus variantes ---------- */
const VARIANTES = { clic: ['si', 'no'], marcha: ['inicio', 'pausa', 'reinicio'], panel: ['abrir', 'cerrar'], agarrar: ['soltar'], acierto: ['logro'], metal: ['suave'], interruptor: ['no'], chispa: ['chica', 'rayo'], nota: ['campana'], enlace: ['ion', 'romper', 'completa'], detector: ['tenue', 'fuerte'], foton: ['absorbe', 'emite', 'electron'] };
for (const [g, R] of Object.entries(GOLPES)) {
  for (const v of ['', ...(VARIANTES[g] || [])]) for (const x of [0, 0.5, 1]) {
    pasar(3000);
    const f0 = cuenta.fuentes.length, ok = s.tocar(v ? `${g}:${v}` : g, { x, n: 3, i: 7 });
    const mias = cuenta.fuentes.slice(f0), dura = Math.max(...mias.map((f) => f.para)) - ctx.currentTime;
    es(`${g}${v ? ':' + v : ''} (x=${x}) suena y termina solo`, ok && mias.length > 0 && mias.every((f) => f.ini !== null && f.para < Infinity) && dura < (v === 'rayo' ? 3 : 1.9), `ok=${ok} dura=${dura}`);
  }
  es(`${g} tiene nombre, nivel y espera`, !!R.t && R.nivel > 0 && R.nivel <= 0.7 && R.cada >= 30);
}
es('entre 20 y 25 golpes, más las capas que duran', Object.keys(GOLPES).length >= 20 && Object.keys(GOLPES).length <= 25 && Object.keys(CAPAS).length === 6, `${Object.keys(GOLPES).length}`);

/* ---------- 5 · espera entre iguales y tope de voces ---------- */
pasar(3000);
let sonaron = 0;
for (let i = 0; i < 100; i++) { if (s.tocar('tic', { x: i / 100 })) sonaron++; pasar(5); }
es('un deslizador que se mueve 100 veces en medio segundo hace unos pocos tics', sonaron >= 7 && sonaron <= 10, `${sonaron}`);
pasar(3000);
sonaron = 0; for (let i = 0; i < 50; i++) if (s.tocar('choque')) sonaron++;
es('50 choques en el mismo instante son uno solo', sonaron === 1, `${sonaron}`);
pasar(3000);
let maximo = 0;
for (let i = 0; i < 200; i++) { for (const g of Object.keys(GOLPES)) s.tocar(g); s.mantener('agua', 0.5); s.mantener('viento', 0.5); s.mantener('llama', 0.5); s.mantener('turbina', 0.5); maximo = Math.max(maximo, s.estado().voces + s.estado().capas.length); pasar(16); }
es(`nunca más de ${TOPE_VOCES} voces a la vez`, maximo <= TOPE_VOCES && maximo >= 6, `${maximo}`);
es(`nunca más de ${TOPE_CAPAS} capas a la vez`, s.estado().capas.length <= TOPE_CAPAS, s.estado().capas.join());
s.callar(); pasar(3000);
for (let i = 0; i < 8; i++) { s.tocar(['clic', 'pestana', 'panel', 'agarrar', 'rebote', 'roce', 'metal', 'cristal'][i]); }
es('con todo ocupado, un acierto le gana el lugar a un clic', s.tocar('acierto') === true && s.estado().voces <= TOPE_VOCES);

/* ---------- 6 · capas: suben con lo que ocurre y nunca quedan pegadas ---------- */
s.callar(); pasar(3000);
for (let i = 0; i < 60; i++) { s.mantener('turbina', 0.6); pasar(16); }
es('la turbina se mantiene mientras se la pide', s.estado().capas.join() === 'turbina' && vivas() > 0);
pasar(1000);
es('si nadie la vuelve a pedir, el hilo de audio la apaga solo', vivas() === 0, `${vivas()} fuentes vivas`);
for (let i = 0; i < 20; i++) { s.mantener('agua', 0.6); pasar(16); }
s.mantener('agua', 0); pasar(FUNDIDO * 1000 + 160);
es('con nivel 0 se apaga de inmediato (imán quieto)', s.estado().capas.length === 0 && vivas() === 0, `${vivas()}`);
for (let i = 0; i < 20; i++) { s.mantener('llama', 0.6); s.mantener('burbujas', 0.6); pasar(16); }
s.callarCapas(); pasar(400);
es('al pausar se callan las capas', s.estado().capas.length === 0 && vivas() === 0, `${vivas()}`);
for (const c of Object.keys(CAPAS)) { for (const x of [0, 0.5, 1]) { let ok = true; for (let i = 0; i < 40; i++) { ok = s.mantener(c, 0.5, x) && ok; pasar(16); } es(`${c} (x=${x}) anda`, ok); } s.callar(); pasar(600); }

/* ---------- 7 · silencio inmediato ---------- */
for (let i = 0; i < 20; i++) { s.mantener('viento', 0.6); s.tocar('acierto'); pasar(16); }
const t0 = ctx.currentTime; s.callar();
es('callar corta todo en menos de 0,12 s', cuenta.fuentes.every((f) => f.para <= t0 + 0.12) && s.estado().voces === 0 && s.estado().capas.length === 0);
es('después de callar, el sonido siguiente sale de inmediato', s.tocar('seccion') === true);
s.ocultar(true);
es('con la pestaña oculta no suena nada', s.tocar('gota') === false && s.mantener('agua', 1) === false && s.estado().voces === 0);
pasar(300); es('y el audio se duerme', ctx.state === 'suspended');
s.ocultar(false); pasar(500);
es('al volver, suena de nuevo', s.tocar('gota') === true && ctx.state === 'running');
pasar(30000); es('sin usar nada por un rato, también se duerme', ctx.state === 'suspended');
es('y despierta con el sonido siguiente', s.tocar('clic') === true && ctx.state === 'running');

/* ---------- 8 · un navegador que no deja abrir el audio ---------- */
const roto = crearSonido({ Contexto: class { constructor() { throw new Error('bloqueado'); } }, guardado: { leer: () => true, escribir() {} } });
es('si el navegador bloquea el audio, la app sigue igual', roto.desbloquear() === false && roto.tocar('clic') === false && roto.mantener('agua') === false && !roto.disponible);

/* ---------- 9 · el mapa cubre las 92 secciones ---------- */
const claves = Object.keys(MAPA);
es('la lista oficial tiene 92 secciones', SECCIONES.length === 92, `${SECCIONES.length}`);
es('todas están en el mapa', SECCIONES.every((k) => MAPA[k]), SECCIONES.filter((k) => !MAPA[k]).join());
es('el mapa no inventa secciones', claves.every((k) => SECCIONES.includes(k)), claves.filter((k) => !SECCIONES.includes(k)).join());
es('cada sección pertenece a un grupo del probador', claves.every((k) => GRUPOS_SONIDO.some(([g]) => k === g || k.startsWith(g + '-'))));
const existe = (x) => (x[0] === '~' ? x.slice(1).split(':')[0] in CAPAS : x.split(':')[0] in GOLPES && (!x.includes(':') || (VARIANTES[x.split(':')[0]] || []).includes(x.split(':')[1])));
const raiz = new URL('../../src/', import.meta.url), textos = {};
for (const d of ['', 'modos/', 'modos/escenas/']) for (const a of fs.readdirSync(new URL(d, raiz))) if (a.endsWith('.js')) textos[a] = fs.readFileSync(new URL(d + a, raiz), 'utf8');
const escenas = Object.entries(textos).filter(([a]) => !a.startsWith('sonido')).map(([, t]) => t).join('\n');
const usados = new Set();
for (const k of claves) {
  const l = sonidosDe(k), m = MAPA[k];
  l.forEach((x) => usados.add((x[0] === '~' ? x.slice(1) : x).split(':')[0]));
  es(`${k}: sus sonidos existen`, l.length > 0 && l.every(existe), l.filter((x) => !existe(x)).join());
  es(`${k}: tiene algo propio además de la interfaz`, !!m.oye && (!!m.pasos || (m.directo || []).length > 0));
  for (const p of Object.keys(m.pasos || {})) {
    es(`${k}: el paso «${p}» existe en la app`, escenas.includes(`'${p}'`), '— ¿cambió el texto del paso?');
    const r = sonidosDelPaso(k, p);
    es(`${k}: «${p}» suena`, r.golpes.length + r.capas.length > 0 && r.capas.every(([, v]) => v > 0 && v <= 1));
  }
}
es('un paso sin sonido propio queda en silencio', sonidosDelPaso('cotidianas-oxidacion', 'Día 1').golpes.length === 0 && sonidosDelPaso('no-existe', 'x').capas.length === 0);

/* ---------- 10 · el mapa dice la verdad: cada archivo pide los sonidos que ahí figuran ---------- */
const pide = (t, x) => (x[0] === '~' ? new RegExp(`(mantener|fondo)\\('${x.slice(1).split(':')[0]}'`).test(t) : x === 'toque' ? /alTocar/.test(t) : t.includes(`'${x}'`));
for (const k of claves) for (const [a, l] of MAPA[k].directo || []) {
  es(`${k}: existe ${a}`, !!textos[a]);
  if (textos[a]) es(`${k}: ${a} pide lo que dice el mapa`, l.every((x) => pide(textos[a], x)), l.filter((x) => !pide(textos[a], x)).join());
}
// y al revés: ningún archivo pide un sonido que no existe
for (const [a, t] of Object.entries(textos)) {
  if (a === 'sonido.js') continue;
  const pedidos = [...t.replace(/[!=]== '[^']*'/g, '').matchAll(/(?:tocar|pulso)\(([^)]*?'[a-z]+(?::[a-z]+)?')/g)].flatMap(([, x]) => [...x.matchAll(/'([a-z]+(?::[a-z]+)?)'/g)].map(([, y]) => y));
  const capas = [...t.matchAll(/(?:mantener|fondo)\('([a-z]+)'/g)].map(([, y]) => y);
  if (/sonido(_app)?\.js'/.test(t)) es(`${a}: solo pide sonidos que existen`, pedidos.every(existe) && capas.every((x) => x in CAPAS), [...pedidos.filter((x) => !existe(x)), ...capas.filter((x) => !(x in CAPAS))].join());
}
es('nadie abre otro audio por su cuenta', Object.entries(textos).every(([a, t]) => a === 'sonido.js' || !/AudioContext|createOscillator/.test(t)), Object.entries(textos).filter(([a, t]) => a !== 'sonido.js' && /AudioContext|createOscillator/.test(t)).map(([a]) => a).join());

/* ---------- 11 · rigor ---------- */
const trozo = (a, de, hasta) => { const t = textos[a], i = t.indexOf(de); return i < 0 ? '' : t.slice(i, t.indexOf(hasta, i)); };
const gen = textos['generador.js'], antesDe = gen.slice(0, gen.indexOf('if (andando) {'));
es('el generador con el imán quieto no pide nada', /andando = e\.andando && f > 0/.test(gen) && !/sonido\.(tocar|mantener)/.test(antesDe) && (gen.match(/sonido\.mantener/g) || []).length === (trozo('generador.js', 'if (andando) {', '\n      }').match(/sonido\.mantener/g) || []).length);
es('disolver en el vaso no usa burbujas', !/'burbujas'/.test(textos['macro_mezcla.js']) && !/'burbujas'/.test(textos['compuestos.js']));
es('oxidación y fermentación no piden nada por su cuenta al entrar', !/sonido/.test(textos['oxidacion.js']) && !/sonido/.test(textos['fermentacion.js']));
const con = (k, x) => sonidosDe(k).some((y) => y === x || y.startsWith(x + ':'));
es('disolver en agua no burbujea', !con('materia-mezclas', '~burbujas') && !con('enlace-propiedades', '~burbujas') && sonidosDelPaso('modelos-cuatro', 'En el agua').capas.length === 0 && sonidosDelPaso('modelos-cuatro', 'Disuelta').capas.length === 0);
es('oxidarse no tiene un ruido continuo', !sonidosDe('cotidianas-oxidacion').some((x) => x[0] === '~'));

console.log(mal ? `\n${mal} fallas de ${n}` : `bien ${n} revisiones: ${Object.keys(GOLPES).length} golpes, ${Object.keys(CAPAS).length} capas y ${claves.length} secciones\n\nTodo bien`);
process.exit(mal ? 1 : 0);
