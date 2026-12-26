// Motor de sonido (1.4.1): 100 % procedural, sin archivos y sin depender de la app (lo usan igual la app, el probador y Node).
//   sonido.tocar('gota')                 un golpe; 'marcha:pausa' pide una variante; { x, n, i } lo matizan
//   sonido.mantener('turbina', 0.6)      una capa que dura mientras se la siga pidiendo en cada cuadro
//   sonido.callar()                      silencio: los golpes en 80 ms y los ambientes en 300 (cambio de sección, pestaña oculta, botón apagado)
//   sonido.deslizador(0.3)               una burbujita que sigue el valor de un deslizador (de 0 a 1)
// Carácter: burbujas y notas redondas; la interfaz, además, con un aire de agua calma (la receta onda() y un micro-eco). Los golpes son solo tonos puros: la mesa no tiene con qué hacer ruido. Todo pasa por dos
// filtros —sin graves que retumben ni agudos filosos— y nada empieza de golpe.
// Seguridad:
//   - Parte apagado. Se recuerda la elección. El audio se abre recién con un gesto de la persona, como exige el navegador.
//   - Sin Web Audio (Node) o bloqueado (pruebas), todo responde false y nada falla.
//   - Nada queda pegado: cada pedido de una capa agenda también su propio apagado. Si la escena se pausa, descansa o el
//     programa se traba, el hilo de audio la baja solo.
//   - Tope de voces, un mínimo de tiempo entre sonidos iguales y un techo suave al final: ni con todo junto se pasa de 0,36.
import { GOLPES, CAPAS } from './sonido_paleta.js';

export const VOLUMEN = 0.22, TOPE_VOCES = 6, TOPE_CAPAS = 3;
export const FUNDIDO = 0.08, FUNDIDO_CAPA = 0.3; // segundos en apagarse: un golpe suelto y un ambiente
export const GRAVES = 140, AGUDOS = 2200;        // Hz: bajo el primero no queda retumbo; sobre el segundo todo se va opacando
export const ATAQUE = 0.006;                     // segundos: lo mínimo que demora en aparecer cualquier sonido
const VIDA = 0.3;       // segundos que dura una capa si nadie la vuelve a pedir
const RENUEVA = 90;     // milisegundos entre dos avisos al hilo de audio por la misma capa
const DORMIR = 20000;   // sin sonar nada, el audio se duerme y no gasta
const AJUSTE = 1.32;    // después del limitador, para que un sonido suelto quede en su volumen
export const TECHO = 0.36, CODO = 0.24; // lo máximo que sale (de 0 a 1). Bajo el codo, el sonido pasa intacto; sobre él se va aplanando suave
const CASI = 0.015;      // un deslizador que se movió menos que esto (de 0 a 1) no suena
const SIGUE = 600;       // milisegundos en que dos movimientos del deslizador se oyen como una misma línea
// El micro-eco de la interfaz: dos repeticiones (segundos y cuánto se oye cada una; juntas, un 15 %), lo poco que vuelve a empezar y su filtro (Hz)
export const ECO = { en: [0.056, 0.088], mezcla: [0.13, 0.08], vuelve: 0.18, opaco: 1400 };
export const Q_ONDA = 2.4;   // resonancia (en dB) del filtro que abre y cierra con cada sonido de la interfaz
const CLAVE = 'sonido';

// La elección se guarda igual que el resto de la app (almacen.js), pero sin importarla: así el motor anda solo en cualquier parte
const LOCAL = {
  leer(k, d) { try { const v = localStorage.getItem('em3d-' + k); return v === null ? d : JSON.parse(v); } catch (_) { return d; } },
  escribir(k, v) { try { localStorage.setItem('em3d-' + k, JSON.stringify(v)); } catch (_) { /* sin guardado, dura hasta cerrar */ } },
};

/* ---------- aire y eco, fabricados una sola vez ---------- */
// El aire es solo para los ambientes (viento, agua, llama, turbina): ruido ya redondeado, sin nada áspero. Los golpes no lo usan
function crearAire(ctx) {
  const largo = Math.floor(ctx.sampleRate * 5), aire = ctx.createBuffer(1, largo, ctx.sampleRate), d = aire.getChannelData(0);
  const polo = (f) => 1 - Math.exp(-2 * Math.PI * f / ctx.sampleRate), k = polo(480), grave = polo(260); // queda lo de al medio: ni retumbo ni siseo
  let a = 0, b = 0, c = 0, e = 0, suma = 0;
  for (let i = 0; i < largo; i++) { a += ((Math.random() * 2 - 1) - a) * k; b += (a - b) * k; c += (b - c) * grave; e += (b - c - e) * grave; d[i] = b - c - e; suma += d[i] * d[i]; }
  const parejo = 0.25 / Math.sqrt(suma / largo); for (let i = 0; i < largo; i++) d[i] *= parejo; // siempre el mismo volumen
  // el final se mezcla con el principio: al repetirse no se oye la costura
  const n = Math.floor(ctx.sampleRate * 0.25);
  for (let i = 0; i < n; i++) { const u = i / n; d[largo - n + i] = d[largo - n + i] * Math.cos(u * Math.PI / 2) + d[i] * Math.sin(u * Math.PI / 2); }
  const inicio = n / ctx.sampleRate; // la vuelta parte donde terminó la mezcla
  const m = Math.floor(ctx.sampleRate * 0.7), eco = ctx.createBuffer(2, m, ctx.sampleRate);
  for (let c = 0; c < 2; c++) {
    const d = eco.getChannelData(c); let y = 0;
    for (let i = 0; i < m; i++) { const k = i / m; y += ((Math.random() * 2 - 1) - y) * (0.55 - 0.4 * k); d[i] = y * (1 - k) ** 3.2; } // se apaga y se pone más opaco, como una sala chica
  }
  return { aire, inicio, eco };
}

// La curva del techo: recta hasta el codo y después cada vez más plana, sin esquinas (una esquina se oiría como un chasquido)
export function curvaTecho(n = 4097) {
  const c = new Float32Array(n), m = (n - 1) / 2, resto = TECHO - CODO;
  for (let i = 0; i < n; i++) { const x = (i - m) / m, a = Math.abs(x); c[i] = a <= CODO ? x : Math.sign(x) * (CODO + resto * Math.tanh((a - CODO) / resto)); }
  return c;
}

/* ---------- la «mesa» con que se arma cada receta ---------- */
function crearMesa(ctx, ruidos, salida, inicio) {
  const fuentes = [], fijas = []; // las que se apagan solas y las que siguen andando (capas)
  let base = inicio, fin = inicio;
  const azar = (a, b) => a + (b - a) * Math.random();
  const echar = (f, desde, hasta) => { f.start(desde); f.stop(hasta); fuentes.push(f); fin = Math.max(fin, hasta); };
  const sobre = (nivel, ataque0, cae, en) => { // sube parejo, sin sobresalto, y se apaga solo
    const g = ctx.createGain(), t0 = base + en, ataque = Math.max(ATAQUE, ataque0);
    g.gain.setValueAtTime(0, t0); g.gain.linearRampToValueAtTime(nivel, t0 + ataque); g.gain.setTargetAtTime(0, t0 + ataque, cae / 4.6);
    g.connect(salida);
    return { g, t0, t1: t0 + ataque + cae * 1.8 }; // se detiene cuando ya no se oye: sin corte
  };
  const lento = (hz, cuanto, param) => { const o = ctx.createOscillator(), a = ctx.createGain(); o.frequency.value = hz; a.gain.value = cuanto; o.connect(a); a.connect(param); o.start(base); fijas.push(o); return o; };
  const mesa = {
    azar,
    tono({ f, hasta = null, baja = 0.05, tipo = 'sine', nivel = 0.5, ataque = 0.012, cae = 0.2, en = 0 }) { // «hasta»: la nota se desliza
      const o = ctx.createOscillator(), { g, t0, t1 } = sobre(nivel, ataque, cae, en);
      o.type = tipo; o.frequency.setValueAtTime(f, t0);
      if (hasta) o.frequency.exponentialRampToValueAtTime(hasta, t0 + baja);
      o.connect(g); echar(o, t0, t1);
    },
    // la burbuja de la interfaz: un tono puro con dos armónicos muy tenues, y un filtro que se abre al aparecer y se cierra al
    // irse. Es lo que la vuelve líquida sin que parezca una gota de verdad
    onda({ f, hasta, dura = 0.07, nivel = 0.4, ataque = 0.011, cae = 0.1, en = 0 }) {
      const k = ctx.createBiquadFilter(), { g, t0, t1 } = sobre(nivel, ataque, cae, en), alto = Math.max(f, hasta);
      k.type = 'lowpass'; k.Q.value = Q_ONDA; k.connect(g);
      k.frequency.setValueAtTime(f * 1.15, t0); k.frequency.exponentialRampToValueAtTime(alto * 2.6, t0 + ataque + dura * 0.5); k.frequency.setTargetAtTime(hasta * 1.15, t0 + ataque + dura * 0.5, cae / 3);
      for (const [n, cuanto] of [[1, 1], [2, 0.16], [3, 0.05]]) {
        const o = ctx.createOscillator(), a = ctx.createGain(); a.gain.value = cuanto;
        o.type = 'sine'; o.frequency.setValueAtTime(f * n, t0); o.frequency.exponentialRampToValueAtTime(hasta * n, t0 + dura);
        o.connect(a); a.connect(k); echar(o, t0, t1);
      }
    },
    // — para las capas: fuentes que siguen andando —
    aire({ f, nivel, vaiven = null, corre = null }) { // un soplo: pasa por dos filtros muy redondos, sin silbido
      const s = ctx.createBufferSource(), k = ctx.createBiquadFilter(), k2 = ctx.createBiquadFilter(), g = ctx.createGain();
      s.buffer = ruidos.aire; s.loop = true; s.loopStart = ruidos.inicio; s.loopEnd = ruidos.aire.duration || 0;
      for (const x of [k, k2]) { x.type = 'lowpass'; x.Q.value = -6; x.frequency.value = f; }
      g.gain.value = nivel; s.connect(k); k.connect(k2); k2.connect(g); g.connect(salida); s.start(base, ruidos.inicio + Math.random() * 4); fijas.push(s);
      const v = vaiven && lento(vaiven[0], vaiven[1], g.gain);
      if (corre) lento(corre[0], corre[1], k.frequency);
      return { nivel: (n, t) => g.gain.setTargetAtTime(n, t, 0.15), frec: (h, t) => { k.frequency.setTargetAtTime(h, t, 0.2); k2.frequency.setTargetAtTime(h, t, 0.2); }, ritmo: (h, t) => v && v.frequency.setTargetAtTime(h, t, 0.2) };
    },
    murmullo({ f, nivel, vaiven = null }) { // una nota larga y muy suave
      const o = ctx.createOscillator(), g = ctx.createGain();
      o.type = 'sine'; o.frequency.value = f; g.gain.value = nivel; o.connect(g); g.connect(salida); o.start(base); fijas.push(o);
      const v = vaiven && lento(vaiven[0], vaiven[1], g.gain);
      return { nivel: (n, t) => g.gain.setTargetAtTime(n, t, 0.15), frec: (h, t) => o.frequency.setTargetAtTime(h, t, 0.25), ritmo: (h, t) => v && v.frequency.setTargetAtTime(h, t, 0.2) };
    },
    // granitos repartidos al azar: por segundo, y cuántos segundos hay que llenar
    granos(porSegundo, dt, hacer) { let n = porSegundo * dt; n = Math.floor(n) + (Math.random() < n % 1 ? 1 : 0); for (let i = 0; i < Math.min(n, 12); i++) hacer(Math.random() * dt); },
  };
  return { mesa, fuentes, fijas, fin: () => fin, mover(t) { base = t; fuentes.length = 0; } };
}

export function crearSonido({ Contexto, ahora = () => performance.now(), poner = (f, ms) => setTimeout(f, ms), quitar = (id) => clearTimeout(id), guardado = LOCAL } = {}) {
  let activo = guardado.leer(CLAVE, false) === true; // apagado la primera vez
  let ctx = null, ruidos = null, maestro = null, bus = null, aire = null, oculto = false, roto = false, siesta = null;
  let mudo = false;               // mientras una escena se arma, sus pedidos no cuentan ni suenan
  let voces = [];                 // { nombre, peso, fin, salida, fuentes }
  const capas = new Map();        // nombre → { salida, fuentes, poner, ultimo, lleno, muere }
  const ultimos = new Map();      // nombre → cuándo sonó
  const pedidas = new Map();      // nombre de la capa → cuándo se pidió (para las pruebas, suene o no)
  const oyentes = [], registro = [];
  let pedidos = 0, sonados = 0;
  let desliza = { t: null, ms: -Infinity, cita: null, falta: 0 }; // el deslizador: último valor que sonó, cuándo, y el que espera turno

  const clase = () => (Contexto !== undefined ? Contexto : globalThis.AudioContext || globalThis.webkitAudioContext || null);
  const seguro = (f, malo = false) => { try { return f(); } catch (_) { return malo; } };
  const promesa = (p) => { if (p && p.catch) p.catch(() => {}); };

  function armar() {
    const C = clase();
    if (!C || roto) return false;
    try {
      ctx = new C({ latencyHint: 'interactive' });
      ruidos = crearAire(ctx);
      const lim = ctx.createDynamicsCompressor();
      lim.threshold.value = -24; lim.knee.value = 10; lim.ratio.value = 14; lim.attack.value = 0.004; lim.release.value = 0.28;
      maestro = ctx.createGain(); maestro.gain.value = VOLUMEN;
      const filtro = (tipo, f, q) => { const k = ctx.createBiquadFilter(); k.type = tipo; k.frequency.value = f; k.Q.value = q; return k; };
      const limpio = [filtro('highpass', GRAVES, -3), filtro('highpass', GRAVES, -3), filtro('lowpass', AGUDOS, -5)]; // Q en dB: sin realce en la esquina
      const ajuste = ctx.createGain(); ajuste.gain.value = AJUSTE;
      const techo = ctx.createWaveShaper(); techo.curve = curvaTecho();
      [...limpio, lim, ajuste, techo, ctx.destination].reduce((a, b) => (a.connect(b), b), maestro);
      return true;
    } catch (_) { ctx = null; roto = true; return false; }
  }
  // Todo pasa por un «bus» —uno para los golpes y otro, de aire, para los ambientes—: para callar se baja ese bus y el
  // siguiente sonido estrena otro, sin colas ni restos
  function elBus(deAire) {
    const ya = deAire ? aire : bus;
    if (ya) return ya;
    const entrada = ctx.createGain(), sala = ctx.createGain(), eco = ctx.createConvolver(), salida = ctx.createGain();
    eco.buffer = ruidos.eco;
    entrada.connect(salida); sala.connect(eco); eco.connect(salida); salida.connect(maestro);
    const nuevo = { entrada, sala, salida, cerrar: () => salida.disconnect() };
    if (!deAire) { // el micro-eco: tan juntas y opacas que se oyen como una cola suave, no como otro golpe
      const onda = ctx.createGain(), opaco = ctx.createBiquadFilter(), vuelve = ctx.createGain(), [r1, r2] = [0, 1].map(() => ctx.createDelay(0.2)), [m1, m2] = [0, 1].map(() => ctx.createGain());
      r1.delayTime.value = ECO.en[0]; r2.delayTime.value = ECO.en[1] - ECO.en[0]; m1.gain.value = ECO.mezcla[0]; m2.gain.value = ECO.mezcla[1]; vuelve.gain.value = ECO.vuelve;
      opaco.type = 'lowpass'; opaco.frequency.value = ECO.opaco; opaco.Q.value = -3;
      onda.connect(r1); r1.connect(opaco); opaco.connect(m1); m1.connect(salida); opaco.connect(r2); r2.connect(m2); m2.connect(salida); r2.connect(vuelve); vuelve.connect(r1);
      nuevo.onda = onda; nuevo.cerrar = () => { vuelve.disconnect(); salida.disconnect(); };
    }
    if (deAire) aire = nuevo; else bus = nuevo;
    return nuevo;
  }
  function salidaDe(nivel, sala, deAire = false, onda = 0) {
    const b = elBus(deAire), g = ctx.createGain(), e = ctx.createGain();
    g.gain.value = nivel; e.gain.value = sala;
    g.connect(b.entrada); g.connect(e); e.connect(b.sala);
    if (onda) { const m = ctx.createGain(); m.gain.value = onda; g.connect(m); m.connect(b.onda); }
    return g;
  }
  const despierto = () => {
    if (siesta !== null) quitar(siesta);
    siesta = poner(dormir, DORMIR);
    if (ctx.state === 'suspended') promesa(ctx.resume());
  };
  function dormir() { siesta = null; if (ctx && ctx.state === 'running') seguro(() => promesa(ctx.suspend())); }
  const pronto = () => { if (siesta !== null) quitar(siesta); siesta = poner(dormir, FUNDIDO_CAPA * 1000 + 80); }; // se duerme apenas termina de bajar
  const puede = () => activo && !oculto && !!ctx && ctx.state !== 'closed';
  const parar = (fuentes, t) => fuentes.forEach((f) => seguro(() => f.stop(t)));
  const barrer = () => { const t = ctx.currentTime; voces = voces.filter((v) => v.fin > t || (seguro(() => v.salida.disconnect()), false)); for (const [n, x] of [...capas]) if (x.muere <= t) { seguro(() => x.salida.disconnect()); capas.delete(n); } }; // lo que ya terminó deja su lugar
  function hacerLugar(peso) {
    if (voces.length + capas.size < TOPE_VOCES) return true;
    const i = voces.reduce((m, v, k) => (v.peso <= peso && (m < 0 || v.peso < voces[m].peso) ? k : m), -1); // la de menos peso; entre iguales, la más antigua
    if (i < 0) return false;
    const [v] = voces.splice(i, 1), t = ctx.currentTime;
    v.salida.gain.setTargetAtTime(0, t, 0.014); parar(v.fuentes, t + 0.1);
    return true;
  }
  function soltarCapa(nombre, seg = FUNDIDO_CAPA) {
    const c = capas.get(nombre); if (!c) return;
    capas.delete(nombre);
    seguro(() => { const t = ctx.currentTime; c.salida.gain.cancelScheduledValues(t); c.salida.gain.setTargetAtTime(0, t, seg / 4); parar(c.fuentes, t + seg * 1.6); poner(() => seguro(() => c.salida.disconnect()), seg * 1600 + 60); });
  }
  const avisar = () => oyentes.forEach((f) => seguro(() => f(activo)));

  const api = {
    /** Un golpe. Devuelve true solo si de verdad sonó */
    tocar(id, op = {}) {
      const [nombre, v = op.v] = String(id).split(':'), R = GOLPES[nombre];
      if (!R || mudo) return false;
      pedidos++; registro.push(id); if (registro.length > 60) registro.shift();
      if (!puede()) return false;
      return seguro(() => {
        const ms = ahora(), hace = ms - (ultimos.has(nombre) ? ultimos.get(nombre) : -Infinity);
        if (hace < R.cada) return false;
        const calma = R.peso <= 2 && hace < R.cada * 2.5 ? 0.7 : 1; // lo que se repite seguido se va al fondo
        barrer();
        if (!hacerLugar(R.peso)) return false;
        ultimos.set(nombre, ms);
        despierto();
        const salida = salidaDe(R.nivel * calma * (op.nivel === undefined ? 1 : Math.min(1, Math.max(0, op.nivel))), R.sala, false, R.onda);
        const { mesa, fuentes, fin } = crearMesa(ctx, ruidos, salida, ctx.currentTime + 0.004);
        R.hacer(mesa, { ...op, v });
        voces.push({ nombre, peso: R.peso, fin: fin(), salida, fuentes });
        sonados++;
        return true;
      });
    },
    /** Un deslizador que se mueve: t de 0 a 1. El tono sigue el valor; si casi no cambió, calla. Al soltar suena el último valor, no uno viejo */
    deslizador(t) {
      if (mudo || !Number.isFinite(t)) return false;
      const x = Math.min(1, Math.max(0, t)), ms = ahora(), espera = desliza.ms + GOLPES.deslizador.cada - ms;
      if (espera > 0) {
        desliza.falta = x;
        if (desliza.cita === null) desliza.cita = poner(() => { desliza.cita = null; api.deslizador(desliza.falta); }, espera + 1);
        return false;
      }
      if (desliza.t !== null && Math.abs(x - desliza.t) < CASI) return false;
      const de = ms - desliza.ms < SIGUE ? desliza.t : undefined; // si viene de recién, la nota parte desde el valor anterior
      desliza.t = x; desliza.ms = ms;
      return api.tocar('deslizador', { x, de });
    },
    /** Una capa: se pide en cada cuadro mientras ocurre. nivel 0 a 1; x (0 a 1) cambia su carácter. Con nivel 0 se apaga */
    mantener(id, nivel = 1, x = nivel) {
      const R = CAPAS[id];
      if (!R || mudo) return false;
      if (!(nivel > 0.004)) { if (capas.has(id)) soltarCapa(id); return false; }
      const ms = ahora(); pedidas.set(id, ms);
      if (!puede()) return false;
      return seguro(() => {
        const t = ctx.currentTime;
        barrer();
        let c = capas.get(id);
        if (c && ms - c.ultimo < RENUEVA) return true;
        if (!c) {
          if (capas.size >= TOPE_CAPAS || !hacerLugar(9)) return false;
          const salida = salidaDe(0, R.sala, true), hecha = crearMesa(ctx, ruidos, salida, t + 0.004);
          c = { salida, hecha, fuentes: hecha.fijas, poner: R.hacer(hecha.mesa), lleno: t, muere: Infinity };
          capas.set(id, c);
        }
        c.ultimo = ms; despierto();
        const desde = Math.max(t, c.lleno), dt = Math.min(0.2, Math.max(0, t + RENUEVA / 1000 * 1.6 - desde));
        c.hecha.mover(desde); c.lleno = desde + dt;
        c.poner(Math.min(1, Math.max(0, x)), t, dt);
        // sube suave… y deja agendado su propio apagado, que el próximo pedido corre más allá
        const g = c.salida.gain;
        // (la raíz acerca lo tenue y lo intenso: un ambiente es siempre un susurro, nunca un salto)
        g.cancelScheduledValues(t); g.setTargetAtTime(R.nivel * Math.sqrt(Math.min(1, nivel)), t, FUNDIDO_CAPA / 3); g.setTargetAtTime(0, t + VIDA, FUNDIDO_CAPA / 4);
        c.muere = t + VIDA + FUNDIDO_CAPA * 1.8; parar(c.fuentes, c.muere);
        return true;
      });
    },
    /** Silencio: golpes y eco bajan en 80 ms; los ambientes, en 300, para que no se corten */
    callar() {
      const lista = [[bus, voces.flatMap((v) => v.fuentes), FUNDIDO], [aire, [...capas.values()].flatMap((c) => c.fuentes), FUNDIDO_CAPA]];
      bus = aire = null; voces = []; capas.clear();
      if (desliza.cita !== null) { quitar(desliza.cita); desliza.cita = null; }
      if (!ctx) return;
      for (const [b, fuentes, seg] of lista) if (b) seguro(() => {
        const t = ctx.currentTime, g = b.salida.gain;
        g.cancelScheduledValues(t); g.setValueAtTime(1, t); g.linearRampToValueAtTime(0, t + seg);
        parar(fuentes, t + seg + 0.02);
        poner(() => seguro(b.cerrar), seg * 1000 + 120);
      });
    },
    /** Solo lo que dura (al pausar una animación): los golpes ya dados terminan solos */
    callarCapas() { for (const n of [...capas.keys()]) soltarCapa(n); },
    /** Dentro de un gesto de la persona: abre el audio si está activado */
    desbloquear() {
      if (!activo || oculto) return false;
      return seguro(() => { if (!ctx && !armar()) return false; despierto(); return true; });
    },
    activar() { const era = activo; activo = true; guardado.escribir(CLAVE, true); api.desbloquear(); if (!era) avisar(); return true; },
    silenciar() { const era = activo; api.callar(); activo = false; guardado.escribir(CLAVE, false); if (ctx) pronto(); if (era) avisar(); return false; },
    alternar() { return activo ? api.silenciar() : api.activar(); },
    /** La pestaña se ocultó o volvió */
    ocultar(v) {
      if (v === oculto) return;
      if (v) { api.callar(); oculto = true; if (ctx) pronto(); } else { oculto = false; if (activo && ctx) seguro(despierto); }
    },
    /** Nada suena (ni cuenta como pedido) mientras esté en true */
    mudo(v) { mudo = !!v; },
    alCambiar(f) { oyentes.push(f); },
    get activo() { return activo; },
    get pedidos() { return pedidos; },
    get disponible() { return !!clase() && !roto; },
    estado: () => ({ activo, disponible: !!clase() && !roto, abierto: !!ctx && ctx.state === 'running', voces: ctx ? (seguro(barrer), voces.length) : 0, capas: [...capas.keys()], pedidos, sonados }),
    /** Lo último que se pidió, suene o no: así las pruebas revisan la conexión con el sonido apagado */
    registro: () => registro.slice(),
    capasPedidas: (ms = 400) => [...pedidas].filter(([, t]) => ahora() - t < ms).map(([n]) => n),
  };
  return api;
}

export const sonido = crearSonido();
export { GOLPES, CAPAS };
