// Paleta de sonidos (1.4.1): todos se fabrican en el momento con Web Audio. No hay archivos, ni grabaciones, ni red.
//   GOLPES  suenan una vez (un clic, una gota, un enlace que encaja).
//   CAPAS   duran mientras algo ocurre (la turbina gira, el agua corre): el motor las sostiene cuadro a cuadro (sonido.js).
// Cada receta recibe una «mesa» con tres herramientas —tono(), ruido() y modos()— y arma con ellas su sonido.
//   nivel  qué tan fuerte suena respecto de los demás · sala  cuánto eco · cada  milisegundos mínimos entre dos iguales
//   peso   si ya suenan demasiadas cosas a la vez, las de más peso le ganan el lugar a las de menos

// Escala pentatónica (do, re, mi, sol, la): cualquier par de notas suena bien, aunque se toquen al azar
const GRADOS = [1, 9 / 8, 5 / 4, 3 / 2, 5 / 3];
export const penta = (i, base = 261.63) => { const n = Math.max(0, Math.round(i)); return base * 2 ** Math.floor(n / 5) * GRADOS[n % 5]; };
const tope = (x, a = 0, b = 1) => Math.min(b, Math.max(a, Number.isFinite(x) ? x : a));

// barra de marimba y campanita: cómo vibran una lámina de madera y una de metal fino
const BARRA = [[1, 1, 1], [3.93, 0.26, 0.28], [9.2, 0.07, 0.12]];
const CAMPANA = [[1, 1, 1], [2, 0.34, 0.7], [3.01, 0.16, 0.45], [4.2, 0.07, 0.25]];
const VIDRIO = [[1, 1, 1], [2.32, 0.5, 0.62], [4.25, 0.22, 0.34], [6.63, 0.1, 0.17]];
const METAL = [[1, 1, 1], [1.006, 0.45, 0.9], [2.756, 0.6, 0.66], [5.404, 0.34, 0.36], [8.933, 0.16, 0.17]];
const marimba = (m, f, { nivel = 0.5, cae = 0.32, en = 0 } = {}) => { m.modos(f, BARRA, { nivel, cae, en, ataque: 0.003 }); m.ruido({ f: 1800, q: 0.7, nivel: nivel * 0.12, ataque: 0.001, cae: 0.016, en }); };
const campana = (m, f, { nivel = 0.4, cae = 0.6, en = 0 } = {}) => m.modos(f, CAMPANA, { nivel, cae, en, ataque: 0.006 });

export const GOLPES = {
  /* ---------- 1 · Interfaz ---------- */
  clic: { t: 'Clic de botón', nivel: 0.7, sala: 0.06, cada: 30, peso: 1, hacer(m, { v }) {
    const f = (v === 'si' ? 660 : v === 'no' ? 494 : 587) * m.azar(0.985, 1.015);
    m.tono({ f: f * 1.5, hasta: f, baja: 0.018, nivel: 0.55, ataque: 0.002, cae: 0.07 });
    m.ruido({ f: 2600, q: 0.8, nivel: 0.15, ataque: 0.001, cae: 0.018 });
  } },
  pestana: { t: 'Cambio de pestaña o vista', nivel: 0.42, sala: 0.14, cada: 60, peso: 2, hacer(m, { i = 0 }) {
    marimba(m, penta(5 + (i % 4)), { nivel: 0.5, cae: 0.2 });
    marimba(m, penta(7 + (i % 4)), { nivel: 0.4, cae: 0.24, en: 0.055 });
  } },
  seccion: { t: 'Cambio de sección', nivel: 0.5, sala: 0.34, cada: 200, peso: 3, hacer(m) {
    m.ruido({ color: 'rosado', f: 480, hasta: 1900, baja: 0.26, q: 0.9, nivel: 0.2, ataque: 0.1, cae: 0.24 });
    campana(m, penta(3), { nivel: 0.36, cae: 0.55, en: 0.04 });
    campana(m, penta(6), { nivel: 0.28, cae: 0.75, en: 0.12 });
  } },
  tic: { t: 'Micro-tic del deslizador', nivel: 0.4, sala: 0, cada: 55, peso: 0, hacer(m, { x = 0.5 }) {
    m.tono({ f: 820 + 880 * tope(x), nivel: 0.5, ataque: 0.001, cae: 0.028 });
    m.ruido({ f: 3600, q: 1, nivel: 0.12, ataque: 0.001, cae: 0.008 });
  } },
  marcha: { t: 'Reproducir, pausar y reiniciar', nivel: 0.46, sala: 0.12, cada: 70, peso: 2, hacer(m, { v }) {
    if (v === 'pausa') { marimba(m, penta(3), { cae: 0.16 }); marimba(m, penta(0), { nivel: 0.42, cae: 0.2, en: 0.075 }); return; }
    if (v === 'reinicio') {
      m.ruido({ color: 'rosado', f: 2400, hasta: 620, baja: 0.15, q: 1.1, nivel: 0.16, ataque: 0.02, cae: 0.15 });
      [7, 5, 3].forEach((n, k) => marimba(m, penta(n), { nivel: 0.36, cae: 0.13, en: k * 0.048 }));
      return;
    }
    marimba(m, penta(5), { cae: 0.17 }); marimba(m, penta(8), { nivel: 0.46, cae: 0.26, en: 0.07 });
  } },
  panel: { t: 'Abrir y cerrar un panel', nivel: 0.62, sala: 0.08, cada: 90, peso: 1, hacer(m, { v }) {
    const abre = v !== 'cerrar';
    m.ruido({ color: 'rosado', f: abre ? 380 : 1300, hasta: abre ? 1500 : 360, baja: 0.14, q: 0.9, nivel: 0.42, ataque: 0.035, cae: 0.13 });
    m.tono({ f: abre ? 294 : 392, hasta: abre ? 392 : 262, baja: 0.09, nivel: 0.3, ataque: 0.012, cae: 0.13 });
  } },
  paso: { t: 'Paso del Modo docente', nivel: 0.5, sala: 0.24, cada: 120, peso: 3, hacer(m, { i = 0 }) {
    marimba(m, penta(3 + (i % 5)), { nivel: 0.55, cae: 0.32 });
    campana(m, penta(6 + (i % 5)), { nivel: 0.2, cae: 0.5, en: 0.09 });
  } },
  agarrar: { t: 'Agarrar y soltar', nivel: 0.6, sala: 0.06, cada: 60, peso: 2, hacer(m, { v }) {
    if (v === 'soltar') {
      m.tono({ f: 330, hasta: 185, baja: 0.06, nivel: 0.6, ataque: 0.003, cae: 0.12 });
      m.ruido({ paso: 'lowpass', f: 420, q: 0.5, nivel: 0.35, ataque: 0.002, cae: 0.05 });
    } else m.tono({ f: 300, hasta: 475, baja: 0.055, nivel: 0.55, ataque: 0.004, cae: 0.09 });
  } },
  acierto: { t: 'Acierto', nivel: 0.46, sala: 0.32, cada: 250, peso: 5, hacer(m, { v }) {
    [5, 7, 8, 10].forEach((n, k) => campana(m, penta(n), { nivel: k === 3 ? 0.42 : 0.32, cae: k === 3 ? 0.85 : 0.42, en: k * 0.075 }));
    if (v === 'logro') [12, 13].forEach((n, k) => campana(m, penta(n), { nivel: 0.2, cae: 0.9, en: 0.32 + k * 0.08 }));
  } },
  aviso: { t: 'Aviso amable', nivel: 0.34, sala: 0.16, cada: 250, peso: 4, hacer(m) {
    // dos notas graves y redondas, sin zumbido: «todavía no», nunca un reto
    [[2, 0], [1, 0.14]].forEach(([n, en]) => { m.tono({ f: penta(n), nivel: 0.6, ataque: 0.018, cae: 0.24, en }); m.tono({ f: penta(n) * 2, nivel: 0.12, ataque: 0.012, cae: 0.12, en }); });
  } },

  /* ---------- 2 · Laboratorio y química ---------- */
  vidrio: { t: 'Toque de vidrio', nivel: 0.4, sala: 0.26, cada: 70, peso: 3, hacer(m, { x = 0.5 }) {
    m.modos((1080 + 520 * tope(x)) * m.azar(0.98, 1.02), VIDRIO, { nivel: 0.55, cae: 0.5, ataque: 0.002 });
    m.ruido({ paso: 'highpass', f: 5200, q: 0.5, nivel: 0.13, ataque: 0.001, cae: 0.012 });
  } },
  gota: { t: 'Gota que cae', nivel: 0.62, sala: 0.24, cada: 70, peso: 3, hacer(m, { x = 0.5 }) {
    // el «plop» no lo hace el golpe: lo hace la burbuja de aire que queda atrapada, cuyo tono sube mientras se cierra
    const f = (380 + 220 * tope(x)) * m.azar(0.93, 1.08);
    m.ruido({ f: 1900, q: 0.8, nivel: 0.14, ataque: 0.001, cae: 0.012 });
    m.tono({ f, hasta: f * 2.15, baja: 0.07, nivel: 0.75, ataque: 0.004, cae: 0.11, en: 0.012 });
    m.tono({ f: f * 1.3, hasta: f * 2.5, baja: 0.05, nivel: 0.2, ataque: 0.003, cae: 0.07, en: 0.1 });
  } },
  cristal: { t: 'Cristales o precipitado', nivel: 0.6, sala: 0.36, cada: 160, peso: 2, hacer(m) {
    for (let k = 0; k < 9; k++) m.tono({ f: penta(15 + Math.floor(m.azar(0, 6))) * m.azar(0.995, 1.005), nivel: m.azar(0.09, 0.2), ataque: 0.002, cae: m.azar(0.12, 0.26), en: k * 0.052 + m.azar(0, 0.03) });
    m.ruido({ paso: 'highpass', f: 6500, q: 0.5, nivel: 0.05, ataque: 0.08, cae: 0.45 });
  } },
  metal: { t: 'Golpe de metal', nivel: 0.5, sala: 0.22, cada: 80, peso: 3, hacer(m, { v, x = 0.5 }) {
    const k = v === 'suave' ? 0.6 : 1;
    m.modos((340 + 260 * tope(x)) * (v === 'suave' ? 1.5 : 1) * m.azar(0.985, 1.015), METAL, { nivel: 0.42 * k, cae: v === 'suave' ? 0.3 : 0.62, ataque: 0.002 });
    m.ruido({ f: 3200, q: 0.8, nivel: 0.32 * k, ataque: 0.001, cae: 0.02 });
    m.tono({ f: 155, hasta: 88, baja: 0.05, nivel: 0.42 * k, ataque: 0.002, cae: 0.08 });
  } },
  quiebre: { t: 'Algo que se quiebra', nivel: 0.7, sala: 0.18, cada: 250, peso: 4, hacer(m) {
    m.tono({ f: 170, hasta: 78, baja: 0.06, nivel: 0.55, ataque: 0.002, cae: 0.1 });
    for (let k = 0; k < 10; k++) m.ruido({ f: m.azar(1700, 5200), q: 1.6, nivel: m.azar(0.4, 1.1) * (1 - k * 0.06), ataque: 0.001, cae: m.azar(0.012, 0.035), en: k * 0.026 * m.azar(0.7, 1.3) });
    for (let k = 0; k < 4; k++) m.tono({ f: m.azar(2100, 3900), nivel: 0.1, ataque: 0.001, cae: 0.13, en: 0.05 + k * 0.05 });
  } },

  /* ---------- 3 · Física, electricidad y centrales ---------- */
  interruptor: { t: 'Interruptor de pared', nivel: 0.7, sala: 0.12, cada: 70, peso: 4, hacer(m, { v }) {
    // dos golpecitos: el resorte y, un instante después, el contacto
    const si = v !== 'no', k = si ? 1 : 0.8;
    m.ruido({ f: 2000 * k, q: 1.2, nivel: 0.5, ataque: 0.001, cae: 0.012 });
    m.ruido({ f: 3300 * k, q: 1, nivel: 0.8, ataque: 0.001, cae: 0.016, en: 0.024 });
    m.tono({ f: 235 * k, hasta: 165 * k, baja: 0.03, nivel: 0.5, ataque: 0.001, cae: 0.05, en: 0.024 });
    m.tono({ f: 1280 * k, nivel: 0.08, ataque: 0.001, cae: 0.04, en: 0.026 });
  } },
  chispa: { t: 'Chispa eléctrica', nivel: 0.7, sala: 0.12, cada: 110, peso: 4, hacer(m, { v }) {
    const rayo = v === 'rayo', n = rayo ? 16 : v === 'chica' ? 4 : 8, k = v === 'chica' ? 0.6 : 1;
    let en = 0;
    for (let i = 0; i < n; i++) { m.ruido({ f: m.azar(3000, 6600), q: 1.1, nivel: m.azar(0.6, 1.5) * k, ataque: 0.001, cae: m.azar(0.006, 0.016), en }); en += m.azar(0.006, 0.022); }
    m.ruido({ f: 2100, q: 0.7, nivel: 0.24 * k, ataque: 0.002, cae: 0.08 });
    if (rayo) { // el trueno: el mismo aire, que se expande de golpe
      m.ruido({ color: 'grave', paso: 'lowpass', f: 420, hasta: 110, baja: 0.8, q: 0.5, nivel: 1, ataque: 0.05, cae: 1.3, en: 0.1 });
      m.ruido({ color: 'grave', paso: 'lowpass', f: 180, q: 0.5, nivel: 0.55, ataque: 0.25, cae: 0.9, en: 0.45 });
    }
  } },
  roce: { t: 'Roce de goma', nivel: 0.7, sala: 0.05, cada: 130, peso: 2, hacer(m) {
    // la goma se pega y se suelta muchas veces seguidas: por eso raspa en vez de deslizar parejo
    const f = m.azar(1000, 1350);
    for (let k = 0; k < 6; k++) m.ruido({ f: f * (1 + k * 0.05), q: 3, nivel: m.azar(0.9, 1.7), ataque: 0.006, cae: 0.022, en: k * 0.024 });
    m.tono({ f: 430, hasta: 560, baja: 0.14, nivel: 0.07, ataque: 0.03, cae: 0.1 });
  } },
  rebote: { t: 'Rebote elástico', nivel: 0.55, sala: 0.1, cada: 100, peso: 2, hacer(m, { x = 0.5 }) {
    const f = (175 + 90 * tope(x)) * m.azar(0.96, 1.04);
    m.tono({ f: f * 1.25, hasta: f * 0.7, baja: 0.07, nivel: 0.8, ataque: 0.003, cae: 0.16 });
    m.tono({ f: f * 1.7, hasta: f * 2.05, baja: 0.05, nivel: 0.16, ataque: 0.004, cae: 0.08, en: 0.045 });
    m.ruido({ paso: 'lowpass', f: 520, q: 0.5, nivel: 0.24, ataque: 0.001, cae: 0.03 });
  } },

  /* ---------- 4 · Partículas, tabla periódica y enlace ---------- */
  nota: { t: 'Nota de la tabla periódica', nivel: 0.5, sala: 0.26, cada: 45, peso: 3, hacer(m, { x = 0.3, v, f: justa = 0 }) {
    const n = Math.round(tope(x) * 14), f = justa || penta(n); // «f»: una nota exacta (la escala de Newlands)
    if (v === 'campana') campana(m, f, { nivel: 0.48, cae: 0.8 }); else marimba(m, f, { nivel: 0.58, cae: 0.5 - 0.018 * n });
  } },
  enlace: { t: 'Enlace que encaja o se corta', nivel: 0.5, sala: 0.28, cada: 90, peso: 4, hacer(m, { v, n = 1 }) {
    if (v === 'romper') {
      m.tono({ f: 784, hasta: 640, baja: 0.12, nivel: 0.34, ataque: 0.004, cae: 0.18 });
      m.tono({ f: 523, hasta: 415, baja: 0.14, nivel: 0.4, ataque: 0.004, cae: 0.2 });
      m.ruido({ f: 2200, q: 1, nivel: 0.16, ataque: 0.001, cae: 0.02 });
      return;
    }
    if (v === 'completa') { [5, 7, 8, 11].forEach((g, k) => { marimba(m, penta(g), { nivel: 0.22, cae: 0.3, en: k * 0.042 }); campana(m, penta(g), { nivel: 0.15, cae: 0.85, en: k * 0.042 }); }); return; }
    // dos notas que venían desafinadas se juntan justo en una quinta: el «encaje»
    const b = v === 'ion' ? 392 : 523.25;
    m.tono({ f: b * 0.92, hasta: b, baja: 0.09, nivel: 0.42, ataque: 0.008, cae: 0.42 });
    m.tono({ f: b * 1.62, hasta: b * 1.5, baja: 0.09, nivel: 0.32, ataque: 0.008, cae: 0.42 });
    marimba(m, b * 2, { nivel: 0.26, cae: 0.3, en: 0.09 });
    if (n >= 2) campana(m, b * 2.5, { nivel: 0.17, cae: 0.45, en: 0.13 });
    if (n >= 3) campana(m, b * 3, { nivel: 0.15, cae: 0.5, en: 0.17 });
  } },
  choque: { t: 'Choque de partículas', nivel: 0.46, sala: 0.12, cada: 85, peso: 0, hacer(m, { x = 0.5 }) {
    m.tono({ f: (430 + 420 * tope(x)) * m.azar(0.86, 1.16), nivel: 0.6, ataque: 0.001, cae: 0.04 });
    m.ruido({ f: 2400, q: 0.8, nivel: 0.09, ataque: 0.001, cae: 0.008 });
  } },
  detector: { t: 'Clic del detector', nivel: 0.66, sala: 0.08, cada: 90, peso: 1, hacer(m, { v }) {
    const k = v === 'tenue' ? 0.4 : 1;
    m.ruido({ f: 2500, q: 0.9, nivel: 1.4 * k, ataque: 0.0006, cae: 0.011 });
    m.tono({ f: 1850, hasta: 1300, baja: 0.01, nivel: 0.35 * k, ataque: 0.0006, cae: 0.014 });
    if (v === 'fuerte') { m.tono({ f: 520, hasta: 300, baja: 0.04, nivel: 0.6, ataque: 0.001, cae: 0.09 }); m.modos(1400, CAMPANA, { nivel: 0.12, cae: 0.2, ataque: 0.001 }); }
  } },
  foton: { t: 'Fotón o electrón que viaja', nivel: 0.42, sala: 0.34, cada: 120, peso: 3, hacer(m, { v }) {
    if (v === 'electron') { m.tono({ f: 860, hasta: 1290, baja: 0.08, nivel: 0.55, ataque: 0.006, cae: 0.12 }); m.tono({ f: 1720, hasta: 2580, baja: 0.08, nivel: 0.1, ataque: 0.006, cae: 0.08 }); return; }
    const sube = v !== 'emite', a = sube ? 560 : 1480, b = sube ? 1480 : 620;
    [1, 1.007].forEach((d) => m.tono({ f: a * d, hasta: b * d, baja: 0.26, nivel: 0.3, ataque: 0.03, cae: 0.32 }));
    m.tono({ f: a * 2, hasta: b * 2, baja: 0.26, nivel: 0.07, ataque: 0.03, cae: 0.2 });
  } },
};

/* ---------- capas: cada receta deja andando sus fuentes y devuelve poner(x, t, dt) ----------
   x (0 a 1) cambia el carácter (qué tan rápido gira, cuánta efervescencia); dt son los segundos que hay que llenar de granitos. */
export const CAPAS = {
  burbujas: { t: 'Efervescencia', nivel: 0.56, sala: 0.12, hacer(m) {
    const fino = m.fondo({ paso: 'highpass', f: 5200, q: 0.4, nivel: 0.02 });
    return (x, t, dt) => {
      fino.nivel(0.012 + 0.05 * x, t);
      m.granos(5 + 26 * x, dt, (en) => { const f = m.azar(480, 1500) * (0.8 + 0.4 * x); m.tono({ f, hasta: f * 1.45, baja: 0.04, nivel: m.azar(0.06, 0.28), ataque: 0.003, cae: m.azar(0.03, 0.07), en }); });
    };
  } },
  chisporroteo: { t: 'Metal que reacciona con agua', nivel: 0.66, sala: 0.1, hacer(m) {
    const siseo = m.fondo({ f: 3400, q: 0.6, nivel: 0.05 }), grave = m.fondo({ color: 'grave', paso: 'lowpass', f: 190, q: 0.5, nivel: 0 });
    return (x, t, dt) => {
      siseo.nivel(0.05 + 0.16 * x, t); siseo.frec(4200 - 1700 * x, t); grave.nivel(0.75 * x * x, t);
      m.granos(7 + 34 * x, dt, (en) => m.ruido({ f: m.azar(1500, 6200), q: 2, nivel: (0.12 + 0.62 * Math.random() ** 3) * (0.55 + 0.6 * x), ataque: 0.001, cae: m.azar(0.006, 0.022), en }));
      if (x > 0.55) m.granos(4.5 * (x - 0.55), dt, (en) => m.tono({ f: m.azar(130, 190), hasta: 58, baja: 0.09, nivel: 0.7 * x, ataque: 0.002, cae: 0.16, en })); // los reventones de Rb y Cs
    };
  } },
  llama: { t: 'Llama', nivel: 0.42, sala: 0.05, hacer(m) {
    const cuerpo = m.fondo({ color: 'grave', paso: 'lowpass', f: 340, q: 0.4, nivel: 0.5, vaiven: [0.9, 0.12] }), aire = m.fondo({ color: 'rosado', f: 1300, q: 0.5, nivel: 0.05, vaiven: [2.3, 0.02] });
    return (x, t, dt) => {
      cuerpo.nivel(0.35 + 0.4 * x, t); cuerpo.frec(260 + 260 * x, t); aire.nivel(0.07 + 0.13 * x, t);
      m.granos(0.7 + 2.2 * x, dt, (en) => m.ruido({ f: m.azar(900, 2600), q: 1.4, nivel: m.azar(0.05, 0.2), ataque: 0.001, cae: m.azar(0.01, 0.03), en }));
    };
  } },
  turbina: { t: 'Generador girando', nivel: 0.4, sala: 0.08, hacer(m) {
    const a = m.zumbido({ tipo: 'triangle', f: 66, nivel: 0.3 }), b = m.zumbido({ f: 132, nivel: 0.26 }), c = m.zumbido({ f: 265, nivel: 0.1 });
    const aire = m.fondo({ color: 'rosado', f: 260, q: 0.8, nivel: 0.2, vaiven: [3, 0.09] });
    return (x, t) => { // la nota sube y las aspas pasan más seguido mientras más rápido gira
      const f = 62 + 92 * x;
      a.frec(f, t); b.frec(f * 2, t); c.frec(f * 4.02, t); c.nivel(0.06 + 0.12 * x, t);
      aire.frec(260 + 700 * x, t); aire.nivel(0.16 + 0.42 * x, t); aire.ritmo(1.5 + 9 * x, t);
    };
  } },
  agua: { t: 'Agua que corre', nivel: 0.62, sala: 0.1, hacer(m) {
    const cauce = m.fondo({ color: 'rosado', f: 620, q: 0.45, nivel: 0.5, vaiven: [0.31, 0.1] }), brillo = m.fondo({ paso: 'highpass', f: 2600, q: 0.4, nivel: 0.03, vaiven: [0.47, 0.01] });
    return (x, t, dt) => {
      cauce.nivel(0.28 + 0.42 * x, t); cauce.frec(460 + 420 * x, t); brillo.nivel(0.012 + 0.04 * x, t);
      m.granos(3 + 9 * x, dt, (en) => { const f = m.azar(420, 1150); m.tono({ f, hasta: f * 1.6, baja: 0.05, nivel: m.azar(0.03, 0.13), ataque: 0.006, cae: m.azar(0.05, 0.1), en }); });
    };
  } },
  viento: { t: 'Viento', nivel: 0.44, sala: 0.12, hacer(m) {
    const soplo = m.fondo({ color: 'rosado', f: 380, q: 1.2, nivel: 0.7, vaiven: [0.17, 0.22], corre: [0.11, 130] }), fino = m.fondo({ color: 'rosado', f: 950, q: 1.6, nivel: 0.1, vaiven: [0.23, 0.05], corre: [0.19, 260] });
    return (x, t) => { soplo.nivel(0.45 + 0.4 * x, t); soplo.frec(300 + 330 * x, t); fino.nivel(0.04 + 0.16 * x, t); };
  } },
};
