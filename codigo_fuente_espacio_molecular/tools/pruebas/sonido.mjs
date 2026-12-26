// Sonido (1.4.1): el motor sin audio, con un audio de mentira y el mapa de las 92 secciones. También vigila el carácter: tonos puros, sin ruido, sin graves ni filo.
//   node --no-warnings tools/pruebas/sonido.mjs
import fs from 'node:fs';
import { crearSonido, sonido, GOLPES, CAPAS, TOPE_VOCES, TOPE_CAPAS, VOLUMEN, FUNDIDO, FUNDIDO_CAPA, GRAVES, AGUDOS, ATAQUE, TECHO, CODO, ECO, Q_ONDA, curvaTecho } from '../../src/sonido.js';
import { tonoDeslizador } from '../../src/sonido_paleta.js';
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
const cuenta = { fuentes: [], ganancias: [], filtros: [], ecos: [], ctx: 0 };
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
  createGain() { const g = new Nodo(this); g.gain = new Param(1); cuenta.ganancias.push(g); return g; }
  createOscillator() { return new Fuente(this); }
  createBufferSource() { const f = new Fuente(this); f.deAire = true; return f; }
  createBiquadFilter() { const f = new Nodo(this); f.frequency = new Param(350); f.Q = new Param(1); cuenta.filtros.push(f); return f; }
  createWaveShaper() { const t = new Nodo(this); cuenta.techo = t; return t; }
  createDelay(tope) { const d = new Nodo(this); d.tope = tope; d.delayTime = new Param(0); cuenta.ecos.push(d); return d; }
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
const sigue = (x) => [...x.a][0], camino = []; for (let x = cuenta.filtros[0]; x && x !== ctx.destination; x = sigue(x)) camino.push(x);
es('la mezcla pasa por los filtros, el limitador y el techo antes de salir', camino.indexOf(cuenta.limitador) > 2 && camino.at(-1) === cuenta.techo && cuenta.limitador.ratio.value >= 8);
es('sin retumbo ni filo: pasa-altos de 120 a 160 Hz y pasa-bajos de 1.600 a 2.600 Hz', GRAVES >= 120 && GRAVES <= 160 && AGUDOS >= 1600 && AGUDOS <= 2600 && camino.filter((x) => x.type === 'highpass' && x.frequency.value === GRAVES).length === 2 && camino.some((x) => x.type === 'lowpass' && x.frequency.value === AGUDOS));
const curva = curvaTecho(2001);
es('el techo: nunca sale más de 0,38, bajo el codo no cambia nada y no tiene escalones', TECHO <= 0.38 && Math.max(...curva) <= TECHO && Math.min(...curva) >= -TECHO && curva[1000] === 0 && curva.every((y, i) => { const x = (i - 1000) / 1000; return (Math.abs(x) > CODO || Math.abs(y - x) < 1e-6) && (!i || (y >= curva[i - 1] && y - curva[i - 1] < 0.00101)); }));
es('volumen maestro bajo', VOLUMEN > 0.1 && VOLUMEN <= 0.25);
es('activado, un clic suena', s.tocar('clic') === true && s.estado().voces === 1);
s.silenciar();
es('al silenciar lo recuerda y deja de sonar', caja.sonido === false && s.tocar('gota') === false && s.estado().voces === 0);
pasar(450);
es('tras el fundido no queda ninguna fuente viva', vivas() === 0, `${vivas()}`);
es('silenciado, el audio se duerme', ctx.state === 'suspended');
caja.sonido = true; s = nuevo();
es('al volver a abrir la app sigue activado, pero espera un gesto', s.activo && s.tocar('clic') === false);
s.desbloquear();
es('con el primer gesto ya suena', s.tocar('clic') === true);

/* ---------- 4 · cada receta se arma sin errores, en todas sus variantes ---------- */
const VARIANTES = { clic: ['si', 'no'], marcha: ['inicio', 'pausa', 'reinicio'], panel: ['abrir', 'cerrar'], agarrar: ['soltar'], acierto: ['logro'], metal: ['suave'], interruptor: ['no'], chispa: ['chica', 'rayo'], nota: ['campana'], enlace: ['ion', 'romper', 'completa'], detector: ['tenue', 'fuerte'], foton: ['absorbe', 'emite', 'electron'] };
const UI = ['clic', 'pestana', 'seccion', 'panel', 'agarrar', 'marcha', 'paso', 'deslizador'];
for (const [g, R] of Object.entries(GOLPES)) {
  for (const v of ['', ...(VARIANTES[g] || [])]) for (const x of [0, 0.5, 1]) {
    pasar(3000);
    const f0 = cuenta.fuentes.length, g0 = cuenta.ganancias.length, k0 = cuenta.filtros.length, ok = s.tocar(v ? `${g}:${v}` : g, { x, n: 3, i: 7 });
    const mias = cuenta.fuentes.slice(f0), dura = Math.max(...mias.map((f) => f.para)) - ctx.currentTime;
    es(`${g}${v ? ':' + v : ''} (x=${x}) suena y termina solo`, ok && mias.length > 0 && mias.every((f) => f.ini !== null && f.para < Infinity) && dura < (v === 'rayo' ? 3 : 2), `ok=${ok} dura=${dura}`);
    // carácter: nada empieza de golpe, nada retumba y nada chilla
    const suben = cuenta.ganancias.slice(g0).map((z) => z.gain.ev).filter((e) => e[0] && e[0][0] === 'valor' && e[1] && e[1][0] === 'recta').map((e) => e[1][2] - e[0][2]);
    es(`${g}${v ? ':' + v : ''} (x=${x}) aparece en 6 a 25 ms`, suben.length === mias.length / (UI.includes(g) ? 3 : 1) && suben.every((d) => d >= ATAQUE - 1e-9 && d <= 0.0251), `${suben.map((d) => (d * 1000).toFixed(1))}`);
    es(`${g}${v ? ':' + v : ''} (x=${x}) es puro tono, sin nada de ruido`, mias.every((f) => !f.deAire && ['sine', 'triangle'].includes(f.type)));
    const pone = cuenta.filtros.slice(k0);
    if (UI.includes(g)) {
      // cada onda son tres tonos (el principal y dos armónicos muy tenues): se mira el principal
      const ondas = mias.filter((_, i) => i % 3 === 0).map((f) => f.frequency.ev.map((e) => e[1])), razon = ondas.map(([a, b]) => Math.max(a / b, b / a));
      es(`${g}${v ? ':' + v : ''} (x=${x}) es una onda calma: aparece en 6 a 12 ms y se desliza entre 1,2 y 1,55 veces`, suben.every((d) => d <= 0.0121) && mias.length === pone.length * 3 && razon.every((r) => r <= 1.55 && (r >= 1.2 || g === 'deslizador')), `${razon.map((r) => r.toFixed(2))}`);
      es(`${g}${v ? ':' + v : ''} (x=${x}) queda en el medio cálido, de 260 a 680 Hz`, ondas.flat().every((f) => f >= 255 && f <= 680), JSON.stringify(ondas));
      es(`${g}${v ? ':' + v : ''} (x=${x}) abre y cierra su filtro, apenas resonante`, pone.length > 0 && pone.every((k) => k.type === 'lowpass' && k.Q.value === Q_ONDA && k.frequency.ev.length === 3 && k.frequency.ev[1][1] > k.frequency.ev[0][1] * 1.5 && k.frequency.ev[2][1] < k.frequency.ev[1][1] / 1.5));
      es(`${g}${v ? ':' + v : ''} (x=${x}) se apaga pronto`, cuenta.ganancias.slice(g0).map((z) => z.gain.ev.find((e) => e[0] === 'hacia')).filter(Boolean).every((e) => e[3] * 4.6 >= 0.045 && e[3] * 4.6 <= (g === 'seccion' ? 0.2001 : 0.1101)));
      es(`${g}${v ? ':' + v : ''} pasa por el micro-eco`, R.onda > 0 && R.onda <= 1);
    } else es(`${g}${v ? ':' + v : ''} (x=${x}) no usa el timbre de la interfaz`, pone.length === 0 && (!R.onda || ['acierto', 'aviso'].includes(g)));
    const notas = mias.flatMap((f) => f.frequency.ev.map((e) => e[1]));
    es(`${g}${v ? ':' + v : ''} (x=${x}) sin notas graves ni agudas de más`, notas.every((f) => f >= 190 && f <= 2700), `${Math.min(...notas)} a ${Math.max(...notas)}`);
  }
  es(`${g} tiene nombre, nivel y espera`, !!R.t && R.nivel > 0 && R.nivel <= 0.7 && R.cada >= 80);
}
es('la app responde en calma: deslizador cada 110 a 140 ms, choques y detector cada 160 o más', GOLPES.deslizador.cada >= 110 && GOLPES.deslizador.cada <= 140 && GOLPES.choque.cada >= 160 && GOLPES.detector.cada >= 160);
// el micro-eco: corto, tenue, opaco, y se apaga con lo demás
const [e1, e2] = cuenta.ecos.slice(-2);
es('el micro-eco repite entre 55 y 90 ms', ECO.en.every((t) => t >= 0.055 && t <= 0.09) && Math.abs(e1.delayTime.value - ECO.en[0]) < 1e-9 && Math.abs(e1.delayTime.value + e2.delayTime.value - ECO.en[1]) < 1e-9);
es('se oye entre un 14 y un 18 %, casi no vuelve y es opaco', Math.hypot(...ECO.mezcla) >= 0.14 && Math.hypot(...ECO.mezcla) <= 0.18 && ECO.vuelve <= 0.25 && ECO.opaco >= 1300 && ECO.opaco <= 1500 && Q_ONDA >= 1.8 && Q_ONDA <= 2.8);
const llega = (x, a, visto = new Set()) => x === a || (!!x.a && !visto.has(x) && (visto.add(x), [...x.a].some((y) => llega(y, a, visto))));
const daVueltas = () => [...e1.a].some((x) => llega(x, e1));
es('el eco suena y da vueltas mientras se usa', llega(e1, ctx.destination) && daVueltas());
s.tocar('clic'); s.callar(); pasar(400);
es('al callar, el eco se corta con lo demás y no queda dando vueltas', !llega(e1, ctx.destination) && !llega(e2, ctx.destination) && !daVueltas());
// la gota del laboratorio no se confunde con un botón: más aguda, sube casi el doble y salpica dos veces
for (const x of [0, 0.5, 1]) {
  pasar(3000); cuenta.fuentes.length = 0; s.tocar('gota', { x });
  const g = cuenta.fuentes.map((f) => f.frequency.ev.map((e) => e[1])), partes = new Set(cuenta.fuentes.map((f) => f.ini.toFixed(3)));
  es(`la gota (x=${x}) se distingue de la interfaz`, g[0][1] > 700 && g[0][1] / g[0][0] > 1.7 && g[0][1] / g[0][0] < 2.5 && partes.size === 2 && !GOLPES.gota.onda, JSON.stringify(g));
}
es('entre 20 y 25 golpes, más las capas que duran', Object.keys(GOLPES).length >= 20 && Object.keys(GOLPES).length <= 25 && Object.keys(CAPAS).length === 6, `${Object.keys(GOLPES).length}`);

/* ---------- 5 · espera entre iguales y tope de voces ---------- */
pasar(3000);
let sonaron = 0;
const tonos = () => cuenta.fuentes.splice(0).filter((_, i) => i % 3 === 0).map((f) => f.frequency.ev.map((e) => e[1])); // [parte, llega]
cuenta.fuentes.length = 0; let antesN = s.estado().sonados;
for (let i = 0; i <= 100; i++) { s.deslizador(i / 100); pasar(5); }
pasar(200); sonaron = s.estado().sonados - antesN;
let linea = tonos();
es('un deslizador que se mueve 100 veces en medio segundo hace unas pocas burbujas', sonaron >= 4 && sonaron <= 6, `${sonaron}`);
es('subiendo el valor, cada burbuja es más aguda que la anterior y sube', linea.length === sonaron && linea.every(([a, b], i) => b > a && (!i || b > linea[i - 1][1] * 1.02)), JSON.stringify(linea));
es('va de unos 300 Hz en 0 a unos 620 Hz en 1, y la última es la del valor en que quedó', Math.abs(linea[0][1] - 300) < 1 && Math.abs(linea.at(-1)[1] - 620) < 1 && Math.abs(tonoDeslizador(0) - 300) < 1e-9 && Math.abs(tonoDeslizador(1) - 620) < 1e-9);
for (let i = 100; i >= 0; i--) { s.deslizador(i / 100); pasar(5); }
pasar(200); linea = tonos();
es('bajando el valor, el tono baja', linea.length >= 4 && linea.every(([a, b], i) => b < a && (!i || b < linea[i - 1][1])), JSON.stringify(linea));
pasar(1000); antesN = s.estado().sonados;
for (let i = 0; i < 40; i++) { s.deslizador(0.005 * (i % 2)); pasar(50); }
es('si el valor casi no cambia, no suena', s.estado().sonados === antesN);
for (const malo of [NaN, undefined, Infinity]) es(`un valor que no es número (${malo}) no molesta`, s.deslizador(malo) === false);
s.deslizador(0.5); pasar(30); s.deslizador(0.9); antesN = s.estado().sonados; s.callar(); pasar(500);
es('al callar, el deslizador no deja nada pendiente', s.estado().sonados === antesN);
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
es('un ambiente entra y sale en 250 a 400 ms', FUNDIDO_CAPA >= 0.25 && FUNDIDO_CAPA <= 0.4 && cuenta.ganancias.some((g) => { const [a, b] = g.gain.ev.slice(-2); return a && b && a[0] === 'hacia' && b[0] === 'hacia' && a[1] > 0 && b[1] === 0 && Math.abs(a[3] * 3 - FUNDIDO_CAPA) < 1e-9 && Math.abs(b[3] * 4 - FUNDIDO_CAPA) < 1e-9; }));
pasar(1000);
es('si nadie la vuelve a pedir, el hilo de audio la apaga solo', vivas() === 0, `${vivas()} fuentes vivas`);
for (let i = 0; i < 20; i++) { s.mantener('agua', 0.6); pasar(16); }
s.mantener('agua', 0); pasar(FUNDIDO_CAPA * 1600 + 60);
es('con nivel 0 se apaga (imán quieto)', s.estado().capas.length === 0 && vivas() === 0, `${vivas()}`);
for (let i = 0; i < 20; i++) { s.mantener('llama', 0.6); s.mantener('burbujas', 0.6); pasar(16); }
s.callarCapas(); pasar(600);
es('al pausar se callan las capas', s.estado().capas.length === 0 && vivas() === 0, `${vivas()}`);
for (const c of Object.keys(CAPAS)) { for (const x of [0, 0.5, 1]) { let ok = true; for (let i = 0; i < 40; i++) { ok = s.mantener(c, 0.5, x) && ok; pasar(16); } es(`${c} (x=${x}) anda`, ok); } s.callar(); pasar(600); }

for (const c of Object.keys(CAPAS)) {
  cuenta.fuentes.length = 0; for (let i = 0; i < 60; i++) { s.mantener(c, 1, 1); pasar(16); }
  const conAire = cuenta.fuentes.some((f) => f.deAire); s.callar(); pasar(600);
  es(`${c}: ${['burbujas', 'chisporroteo'].includes(c) ? 'solo burbujitas, sin ruido' : 'lleva un poco de aire'}`, conAire === !['burbujas', 'chisporroteo'].includes(c));
}

/* ---------- 7 · silencio inmediato ---------- */
for (let i = 0; i < 20; i++) { s.mantener('viento', 0.6); s.tocar('acierto'); pasar(16); }
const t0 = ctx.currentTime; s.callar();
es('callar apaga los golpes en 0,1 s y los ambientes, sin cortarlos, en 0,33 s', FUNDIDO <= 0.1 && cuenta.fuentes.every((f) => f.para <= t0 + 0.33) && cuenta.fuentes.some((f) => f.para > t0 + 0.05 && f.para <= t0 + 0.11) && s.estado().voces === 0 && s.estado().capas.length === 0);
es('después de callar, el sonido siguiente sale de inmediato', s.tocar('seccion') === true);
s.ocultar(true);
es('con la pestaña oculta no suena nada', s.tocar('gota') === false && s.mantener('agua', 1) === false && s.estado().voces === 0);
pasar(450); es('y el audio se duerme', ctx.state === 'suspended');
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
es('la interfaz le pasa al deslizador su valor de 0 a 1', /sonido\.deslizador\(\(\+r\.value - min\) \/ \(max - min\)\)/.test(textos['sonido_app.js']));
es('la paleta no fabrica ruido', !/ruido\(|color:/.test(textos['sonido_paleta.js']) && !/fondo\(/.test(textos['sonido_paleta.js']));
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
