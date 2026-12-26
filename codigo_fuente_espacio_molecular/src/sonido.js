// Motor de sonido (1.4.1): 100 % procedural, sin archivos y sin depender de la app (lo usan igual la app, el probador y Node).
//   sonido.tocar('gota')                 un golpe; 'marcha:pausa' pide una variante; { x, n, i } lo matizan
//   sonido.mantener('turbina', 0.6)      una capa que dura mientras se la siga pidiendo en cada cuadro
//   sonido.callar()                      silencio en 80 ms (cambio de sección, pestaña oculta, botón apagado)
// Seguridad:
//   - Parte apagado. Se recuerda la elección. El audio se abre recién con un gesto de la persona, como exige el navegador.
//   - Sin Web Audio (Node) o bloqueado (pruebas), todo responde false y nada falla.
//   - Nada queda pegado: cada pedido de una capa agenda también su propio apagado. Si la escena se pausa, descansa o el
//     programa se traba, el hilo de audio la baja solo.
//   - Tope de voces, un mínimo de tiempo entre sonidos iguales y un limitador al final: nunca satura.
import { GOLPES, CAPAS } from './sonido_paleta.js';

export const VOLUMEN = 0.35, TOPE_VOCES = 8, TOPE_CAPAS = 3, FUNDIDO = 0.08;
const VIDA = 0.35;      // segundos que dura una capa si nadie la vuelve a pedir
const RENUEVA = 90;     // milisegundos entre dos avisos al hilo de audio por la misma capa
const DORMIR = 20000;   // sin sonar nada, el audio se duerme y no gasta
const AJUSTE = 1.4;     // después del limitador: deja los sonidos sueltos cómodos y todos juntos bajo el máximo
const CLAVE = 'sonido';

// La elección se guarda igual que el resto de la app (almacen.js), pero sin importarla: así el motor anda solo en cualquier parte
const LOCAL = {
  leer(k, d) { try { const v = localStorage.getItem('em3d-' + k); return v === null ? d : JSON.parse(v); } catch (_) { return d; } },
  escribir(k, v) { try { localStorage.setItem('em3d-' + k, JSON.stringify(v)); } catch (_) { /* sin guardado, dura hasta cerrar */ } },
};

/* ---------- ruido y eco, fabricados una sola vez ---------- */
function crearRuidos(ctx) {
  const largo = Math.floor(ctx.sampleRate * 2), r = {};
  for (const color of ['blanco', 'rosado', 'grave']) {
    const b = ctx.createBuffer(1, largo, ctx.sampleRate), d = b.getChannelData(0);
    let a0 = 0, a1 = 0, a2 = 0, g = 0;
    for (let i = 0; i < largo; i++) {
      const w = Math.random() * 2 - 1;
      if (color === 'blanco') d[i] = w;
      else if (color === 'rosado') { a0 = 0.99765 * a0 + w * 0.099046; a1 = 0.963 * a1 + w * 0.2965164; a2 = 0.57 * a2 + w * 1.0526913; d[i] = (a0 + a1 + a2 + w * 0.1848) * 0.22; }
      else { g = (g + 0.02 * w) / 1.02; d[i] = g * 3.2; }
    }
    // el final se mezcla con el principio: al repetirse no se oye la costura
    const n = Math.floor(ctx.sampleRate * 0.05);
    for (let i = 0; i < n; i++) { const k = i / n; d[largo - n + i] = d[largo - n + i] * (1 - k) + d[i] * k; }
    r[color] = b;
  }
  const m = Math.floor(ctx.sampleRate * 0.7), eco = ctx.createBuffer(2, m, ctx.sampleRate);
  for (let c = 0; c < 2; c++) {
    const d = eco.getChannelData(c); let y = 0;
    for (let i = 0; i < m; i++) { const k = i / m; y += ((Math.random() * 2 - 1) - y) * (0.55 - 0.4 * k); d[i] = y * (1 - k) ** 3.2; } // se apaga y se pone más opaco, como una sala chica
  }
  r.eco = eco;
  return r;
}

/* ---------- la «mesa» con que se arma cada receta ---------- */
function crearMesa(ctx, ruidos, salida, inicio) {
  const fuentes = [], fijas = []; // las que se apagan solas y las que siguen andando (capas)
  let base = inicio, fin = inicio;
  const azar = (a, b) => a + (b - a) * Math.random();
  const echar = (f, desde, hasta) => { f.start(desde); f.stop(hasta); fuentes.push(f); fin = Math.max(fin, hasta); };
  const sobre = (nivel, ataque, cae, en) => { // sube parejo y se apaga como un objeto que vibra
    const g = ctx.createGain(), t0 = base + en;
    g.gain.setValueAtTime(0, t0); g.gain.linearRampToValueAtTime(nivel, t0 + ataque); g.gain.setTargetAtTime(0, t0 + ataque, cae / 4.6);
    g.connect(salida);
    return { g, t0, t1: t0 + ataque + cae * 1.5 };
  };
  const mesa = {
    azar,
    tono({ f, hasta = null, baja = 0.05, tipo = 'sine', nivel = 0.5, ataque = 0.004, cae = 0.2, en = 0 }) {
      const o = ctx.createOscillator(), { g, t0, t1 } = sobre(nivel, ataque, cae, en);
      o.type = tipo; o.frequency.setValueAtTime(f, t0);
      if (hasta) o.frequency.exponentialRampToValueAtTime(hasta, t0 + baja);
      o.connect(g); echar(o, t0, t1);
    },
    ruido({ color = 'blanco', paso = 'bandpass', f = 1000, hasta = null, baja = 0.1, q = 1, nivel = 0.5, ataque = 0.002, cae = 0.1, en = 0 }) {
      const s = ctx.createBufferSource(), k = ctx.createBiquadFilter(), { g, t0, t1 } = sobre(nivel, ataque, cae, en);
      s.buffer = ruidos[color]; s.loop = true; s.loopStart = Math.random() * 1.2;
      k.type = paso; k.Q.value = q; k.frequency.setValueAtTime(f, t0);
      if (hasta) k.frequency.exponentialRampToValueAtTime(hasta, t0 + baja);
      s.connect(k); k.connect(g); echar(s, t0, t1);
    },
    modos(f, lista, { nivel = 0.5, cae = 0.4, ataque = 0.003, en = 0 } = {}) {
      for (const [razon, peso, dura] of lista) if (f * razon < 15000) mesa.tono({ f: f * razon, nivel: nivel * peso, cae: cae * dura, ataque, en });
    },
    // — para las capas: fuentes que siguen andando —
    fondo({ color = 'blanco', paso = 'bandpass', f, q = 1, nivel, vaiven = null, corre = null }) {
      const s = ctx.createBufferSource(), k = ctx.createBiquadFilter(), g = ctx.createGain();
      s.buffer = ruidos[color]; s.loop = true; k.type = paso; k.Q.value = q; k.frequency.value = f; g.gain.value = nivel;
      s.connect(k); k.connect(g); g.connect(salida); s.start(base, Math.random() * 1.5); fijas.push(s);
      const lento = (hz, cuanto, param) => { const o = ctx.createOscillator(), a = ctx.createGain(); o.frequency.value = hz; a.gain.value = cuanto; o.connect(a); a.connect(param); o.start(base); fijas.push(o); return o; };
      const v = vaiven && lento(vaiven[0], vaiven[1], g.gain);
      if (corre) lento(corre[0], corre[1], k.frequency);
      return { nivel: (n, t) => g.gain.setTargetAtTime(n, t, 0.12), frec: (h, t) => k.frequency.setTargetAtTime(h, t, 0.15), ritmo: (h, t) => v && v.frequency.setTargetAtTime(h, t, 0.15) };
    },
    zumbido({ tipo = 'sine', f, nivel }) {
      const o = ctx.createOscillator(), g = ctx.createGain();
      o.type = tipo; o.frequency.value = f; g.gain.value = nivel; o.connect(g); g.connect(salida); o.start(base); fijas.push(o);
      return { nivel: (n, t) => g.gain.setTargetAtTime(n, t, 0.12), frec: (h, t) => o.frequency.setTargetAtTime(h, t, 0.15) };
    },
    // granitos repartidos al azar: por segundo, y cuántos segundos hay que llenar
    granos(porSegundo, dt, hacer) { let n = porSegundo * dt; n = Math.floor(n) + (Math.random() < n % 1 ? 1 : 0); for (let i = 0; i < Math.min(n, 12); i++) hacer(Math.random() * dt); },
  };
  return { mesa, fuentes, fijas, fin: () => fin, mover(t) { base = t; fuentes.length = 0; } };
}

export function crearSonido({ Contexto, ahora = () => performance.now(), poner = (f, ms) => setTimeout(f, ms), quitar = (id) => clearTimeout(id), guardado = LOCAL } = {}) {
  let activo = guardado.leer(CLAVE, false) === true; // apagado la primera vez
  let ctx = null, ruidos = null, maestro = null, bus = null, oculto = false, roto = false, siesta = null;
  let mudo = false;               // mientras una escena se arma, sus pedidos no cuentan ni suenan
  let voces = [];                 // { nombre, peso, fin, salida, fuentes }
  const capas = new Map();        // nombre → { salida, fuentes, poner, ultimo, lleno, muere }
  const ultimos = new Map();      // nombre → cuándo sonó
  const pedidas = new Map();      // nombre de la capa → cuándo se pidió (para las pruebas, suene o no)
  const oyentes = [], registro = [];
  let pedidos = 0, sonados = 0;

  const clase = () => (Contexto !== undefined ? Contexto : globalThis.AudioContext || globalThis.webkitAudioContext || null);
  const seguro = (f, malo = false) => { try { return f(); } catch (_) { return malo; } };
  const promesa = (p) => { if (p && p.catch) p.catch(() => {}); };

  function armar() {
    const C = clase();
    if (!C || roto) return false;
    try {
      ctx = new C({ latencyHint: 'interactive' });
      ruidos = crearRuidos(ctx);
      const lim = ctx.createDynamicsCompressor();
      lim.threshold.value = -16; lim.knee.value = 14; lim.ratio.value = 10; lim.attack.value = 0.003; lim.release.value = 0.22;
      maestro = ctx.createGain(); maestro.gain.value = VOLUMEN;
      const ajuste = ctx.createGain(); ajuste.gain.value = AJUSTE;
      maestro.connect(lim); lim.connect(ajuste); ajuste.connect(ctx.destination);
      return true;
    } catch (_) { ctx = null; roto = true; return false; }
  }
  // Todo pasa por un «bus»: para callar se baja ese bus y el siguiente sonido estrena otro, sin colas ni restos
  function elBus() {
    if (bus) return bus;
    const entrada = ctx.createGain(), sala = ctx.createGain(), eco = ctx.createConvolver(), salida = ctx.createGain();
    eco.buffer = ruidos.eco;
    entrada.connect(salida); sala.connect(eco); eco.connect(salida); salida.connect(maestro);
    return (bus = { entrada, sala, salida });
  }
  function salidaDe(nivel, sala) {
    const b = elBus(), g = ctx.createGain(), e = ctx.createGain();
    g.gain.value = nivel; e.gain.value = sala;
    g.connect(b.entrada); g.connect(e); e.connect(b.sala);
    return g;
  }
  const despierto = () => {
    if (siesta !== null) quitar(siesta);
    siesta = poner(dormir, DORMIR);
    if (ctx.state === 'suspended') promesa(ctx.resume());
  };
  function dormir() { siesta = null; if (ctx && ctx.state === 'running') seguro(() => promesa(ctx.suspend())); }
  const pronto = () => { if (siesta !== null) quitar(siesta); siesta = poner(dormir, FUNDIDO * 1000 + 80); }; // se duerme apenas termina de bajar
  const puede = () => activo && !oculto && !!ctx && ctx.state !== 'closed';
  const parar = (fuentes, t) => fuentes.forEach((f) => seguro(() => f.stop(t)));
  const barrer = () => { const t = ctx.currentTime; voces = voces.filter((v) => v.fin > t || (seguro(() => v.salida.disconnect()), false)); for (const [n, x] of [...capas]) if (x.muere <= t) { seguro(() => x.salida.disconnect()); capas.delete(n); } }; // lo que ya terminó deja su lugar
  function hacerLugar(peso) {
    if (voces.length + capas.size < TOPE_VOCES) return true;
    const i = voces.reduce((m, v, k) => (v.peso <= peso && (m < 0 || v.peso < voces[m].peso) ? k : m), -1); // la de menos peso; entre iguales, la más antigua
    if (i < 0) return false;
    const [v] = voces.splice(i, 1), t = ctx.currentTime;
    v.salida.gain.setTargetAtTime(0, t, 0.008); parar(v.fuentes, t + 0.05);
    return true;
  }
  function soltarCapa(nombre, seg = FUNDIDO) {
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
        const ms = ahora();
        if (ms - (ultimos.has(nombre) ? ultimos.get(nombre) : -Infinity) < R.cada) return false;
        barrer();
        if (!hacerLugar(R.peso)) return false;
        ultimos.set(nombre, ms);
        despierto();
        const salida = salidaDe(R.nivel * (op.nivel === undefined ? 1 : Math.min(1.4, Math.max(0, op.nivel))), R.sala);
        const { mesa, fuentes, fin } = crearMesa(ctx, ruidos, salida, ctx.currentTime + 0.004);
        R.hacer(mesa, { ...op, v });
        voces.push({ nombre, peso: R.peso, fin: fin(), salida, fuentes });
        sonados++;
        return true;
      });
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
          const salida = salidaDe(0, R.sala), hecha = crearMesa(ctx, ruidos, salida, t + 0.004);
          c = { salida, hecha, fuentes: hecha.fijas, poner: R.hacer(hecha.mesa), lleno: t, muere: Infinity };
          capas.set(id, c);
        }
        c.ultimo = ms; despierto();
        const desde = Math.max(t, c.lleno), dt = Math.min(0.2, Math.max(0, t + RENUEVA / 1000 * 1.6 - desde));
        c.hecha.mover(desde); c.lleno = desde + dt;
        c.poner(Math.min(1, Math.max(0, x)), t, dt);
        // sube suave… y deja agendado su propio apagado, que el próximo pedido corre más allá
        const g = c.salida.gain;
        g.cancelScheduledValues(t); g.setTargetAtTime(R.nivel * Math.min(1, nivel), t, 0.1); g.setTargetAtTime(0, t + VIDA, FUNDIDO / 4);
        c.muere = t + VIDA + 0.3; parar(c.fuentes, c.muere);
        return true;
      });
    },
    /** Silencio con un bajón de 80 ms: golpes, capas y eco */
    callar() {
      const b = bus; bus = null;
      const fuentes = [...voces.flatMap((v) => v.fuentes), ...[...capas.values()].flatMap((c) => c.fuentes)];
      voces = []; capas.clear();
      if (!b || !ctx) return;
      seguro(() => {
        const t = ctx.currentTime, g = b.salida.gain;
        g.cancelScheduledValues(t); g.setValueAtTime(1, t); g.linearRampToValueAtTime(0, t + FUNDIDO);
        parar(fuentes, t + FUNDIDO + 0.02);
        poner(() => seguro(() => b.salida.disconnect()), FUNDIDO * 1000 + 120);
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
