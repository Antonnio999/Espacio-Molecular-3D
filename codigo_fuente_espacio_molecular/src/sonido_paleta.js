// Paleta de sonidos (1.4.1): todos se fabrican en el momento con Web Audio. No hay archivos, ni grabaciones, ni red.
//   GOLPES  suenan una vez (una hoja que se da vuelta, una gota, un enlace que encaja).
//   CAPAS   duran mientras algo ocurre (la turbina gira, el agua corre): el motor las sostiene cuadro a cuadro (sonido.js).
// Carácter: calmado y orgánico, cerca del susurro. Tres materiales, y nada más:
//   hoja      roce de papel o tela: ruido rosado con un poco de marrón, filtrado, que aparece y se va suave
//   fieltro   piano con fieltro: la nota sola, casi sin segundo armónico
//   crujido   hoja seca: granitos muy cortos de ese mismo roce
// Reglas: ningún ataque baja de 8 ms, ninguna nota de 190 Hz y ningún brillo metálico (lo revisa tools/pruebas/sonido.mjs).
// Cada receta recibe una «mesa» con dos herramientas —tono() y ruido()— y arma con ellas su sonido.
//   nivel  qué tan fuerte suena respecto de los demás · sala  cuánto eco · cada  milisegundos mínimos entre dos iguales
//   peso   si ya suenan demasiadas cosas a la vez, las de más peso le ganan el lugar a las de menos

// Escala pentatónica (sol, la, si, re, mi): cualquier par de notas suena bien, aunque se toquen al azar
const GRADOS = [1, 9 / 8, 5 / 4, 3 / 2, 5 / 3];
export const penta = (i, base = 196) => { const n = Math.max(0, Math.round(i)); return base * 2 ** Math.floor(n / 5) * GRADOS[n % 5]; };
const tope = (x, a = 0, b = 1) => Math.min(b, Math.max(a, Number.isFinite(x) ? x : a));

const hoja = (m, { f = 1000, hasta = null, baja = 0.1, nivel = 0.5, ataque = 0.016, cae = 0.08, en = 0 } = {}) => {
  m.ruido({ color: 'rosado', f, hasta, baja, q: 0.55, nivel: nivel * 1.6, ataque, cae, en });
  m.ruido({ color: 'grave', f: f * 0.55, hasta: hasta && hasta * 0.55, baja, q: 0.5, nivel: nivel * 1.1, ataque: Math.min(0.025, ataque * 1.4), cae: cae * 0.8, en });
};
const fieltro = (m, f, { nivel = 0.4, cae = 0.45, en = 0, ataque = 0.014 } = {}) => {
  const n = nivel * Math.min(1, (330 / f) ** 0.22); // lo agudo se oye más: se toca más suave
  m.tono({ f, nivel: n, ataque, cae, en });
  m.tono({ f: f * 2, nivel: n * 0.06, ataque, cae: cae * 0.4, en });
  m.ruido({ color: 'grave', f: 520, q: 0.5, nivel: n * 0.5, ataque: 0.01, cae: 0.045, en }); // el martillo de fieltro
};
const crujido = (m, cuantos, { f = 1300, abre = 0.35, nivel = 0.5, cae = 0.03, paso = 0.045, en = 0 } = {}) => {
  let t = en;
  for (let k = 0; k < cuantos; k++) { m.ruido({ color: 'rosado', f: f * m.azar(1 - abre, 1 + abre), q: 0.9, nivel: nivel * m.azar(0.8, 2) * (1 - 0.5 * k / cuantos), ataque: m.azar(0.008, 0.013), cae: cae * m.azar(0.7, 1.4), en: t }); t += paso * m.azar(0.6, 1.4); }
};

export const GOLPES = {
  /* ---------- 1 · Interfaz: papel ---------- */
  clic: { t: 'Clic de botón', nivel: 0.5, sala: 0.05, cada: 80, peso: 1, hacer(m, { v }) { // la yema del dedo sobre una hoja
    const k = v === 'si' ? 1.18 : v === 'no' ? 0.84 : 1;
    hoja(m, { f: 1050 * k * m.azar(0.94, 1.06), nivel: 0.8, ataque: 0.013, cae: 0.05 });
    m.tono({ f: 330 * k, nivel: 0.1, ataque: 0.014, cae: 0.07 });
  } },
  pestana: { t: 'Cambio de pestaña o vista', nivel: 0.45, sala: 0.1, cada: 150, peso: 2, hacer(m, { i = 0 }) {
    hoja(m, { f: 760, hasta: 1350, baja: 0.12, nivel: 0.75, ataque: 0.02, cae: 0.11 });
    fieltro(m, penta(3 + (i % 4)), { nivel: 0.16, cae: 0.2, en: 0.03 });
  } },
  seccion: { t: 'Cambio de sección', nivel: 0.35, sala: 0.18, cada: 350, peso: 3, hacer(m) { // se da vuelta la página
    hoja(m, { f: 520, hasta: 1500, baja: 0.26, nivel: 0.75, ataque: 0.025, cae: 0.26 });
    hoja(m, { f: 1200, hasta: 640, baja: 0.2, nivel: 0.45, ataque: 0.025, cae: 0.2, en: 0.17 });
    fieltro(m, penta(3), { nivel: 0.14, cae: 0.45, en: 0.1 });
  } },
  tic: { t: 'Micro-tic del deslizador', nivel: 0.42, sala: 0, cada: 115, peso: 0, hacer(m, { x = 0.5 }) {
    hoja(m, { f: 820 + 520 * tope(x), nivel: 0.45, ataque: 0.013, cae: 0.035 });
  } },
  marcha: { t: 'Reproducir, pausar y reiniciar', nivel: 0.35, sala: 0.1, cada: 160, peso: 2, hacer(m, { v }) {
    if (v === 'reinicio') { hoja(m, { f: 1450, hasta: 600, baja: 0.2, nivel: 0.75, ataque: 0.02, cae: 0.18 }); fieltro(m, penta(2), { nivel: 0.16, cae: 0.25, en: 0.12 }); return; }
    const pausa = v === 'pausa';
    hoja(m, { f: pausa ? 1050 : 760, hasta: pausa ? 680 : 1150, baja: 0.1, nivel: 0.5, ataque: 0.016, cae: 0.09 });
    fieltro(m, penta(pausa ? 3 : 2), { nivel: 0.2, cae: 0.2, en: 0.01 }); fieltro(m, penta(pausa ? 1 : 4), { nivel: 0.18, cae: 0.28, en: 0.1 });
  } },
  panel: { t: 'Abrir y cerrar un panel', nivel: 0.31, sala: 0.07, cada: 170, peso: 1, hacer(m, { v }) { // una hoja que se desliza sobre otra
    const abre = v !== 'cerrar';
    hoja(m, { f: abre ? 560 : 1200, hasta: abre ? 1200 : 540, baja: 0.17, nivel: 0.8, ataque: 0.025, cae: 0.16 });
  } },
  paso: { t: 'Paso del Modo docente', nivel: 0.32, sala: 0.16, cada: 180, peso: 3, hacer(m, { i = 0 }) {
    hoja(m, { f: 700, hasta: 1200, baja: 0.16, nivel: 0.5, ataque: 0.022, cae: 0.14 });
    fieltro(m, penta(2 + (i % 5)), { nivel: 0.24, cae: 0.42, en: 0.05 });
  } },
  agarrar: { t: 'Agarrar y soltar', nivel: 0.45, sala: 0.05, cada: 120, peso: 2, hacer(m, { v }) {
    const suelta = v === 'soltar';
    hoja(m, { f: suelta ? 900 : 700, hasta: suelta ? 560 : 1050, baja: 0.08, nivel: 0.7, ataque: 0.014, cae: suelta ? 0.09 : 0.07 });
    m.tono({ f: suelta ? 294 : 247, hasta: suelta ? 233 : 294, baja: 0.08, nivel: 0.14, ataque: 0.016, cae: 0.1 });
  } },
  acierto: { t: 'Acierto', nivel: 0.35, sala: 0.2, cada: 400, peso: 5, hacer(m, { v }) {
    [5, 7, 8].forEach((n, k) => fieltro(m, penta(n), { nivel: 0.27, cae: k === 2 ? 0.7 : 0.4, en: k * 0.12 }));
    if (v === 'logro') fieltro(m, penta(10), { nivel: 0.22, cae: 0.85, en: 0.4 });
  } },
  aviso: { t: 'Aviso amable', nivel: 0.36, sala: 0.12, cada: 400, peso: 4, hacer(m) { // «todavía no», nunca un reto
    fieltro(m, penta(3), { nivel: 0.24, cae: 0.26, ataque: 0.02 }); fieltro(m, penta(2), { nivel: 0.22, cae: 0.36, en: 0.17, ataque: 0.02 });
  } },

  /* ---------- 2 · Laboratorio y química ---------- */
  vidrio: { t: 'Toque de vidrio', nivel: 0.58, sala: 0.14, cada: 150, peso: 3, hacer(m, { x = 0.5 }) { // un vaso envuelto en un paño
    const f = (560 + 240 * tope(x)) * m.azar(0.985, 1.015);
    m.tono({ f, nivel: 0.24, ataque: 0.013, cae: 0.2 }); m.tono({ f: f * 2.32, nivel: 0.03, ataque: 0.013, cae: 0.09 });
    hoja(m, { f: 1150, nivel: 0.2, ataque: 0.013, cae: 0.03 });
  } },
  gota: { t: 'Gota que cae', nivel: 0.61, sala: 0.14, cada: 150, peso: 3, hacer(m, { x = 0.5 }) {
    // el «plop» lo hace la burbuja de aire que queda atrapada: su tono sube mientras se cierra
    const f = (330 + 150 * tope(x)) * m.azar(0.95, 1.06);
    m.tono({ f, hasta: f * 1.55, baja: 0.08, nivel: 0.3, ataque: 0.014, cae: 0.11 });
    hoja(m, { f: 900, nivel: 0.16, ataque: 0.012, cae: 0.04 });
  } },
  cristal: { t: 'Cristales o precipitado', nivel: 0.66, sala: 0.18, cada: 320, peso: 2, hacer(m) { // sal fina que cae sobre papel
    crujido(m, 8, { f: 1650, abre: 0.22, nivel: 0.42, cae: 0.035, paso: 0.055 });
    [7, 9, 8].forEach((n, k) => m.tono({ f: penta(n), nivel: 0.045, ataque: 0.016, cae: 0.16, en: 0.05 + k * 0.12 }));
  } },
  metal: { t: 'Golpe de metal', nivel: 0.54, sala: 0.1, cada: 160, peso: 3, hacer(m, { v, x = 0.5 }) { // un martillo de fieltro
    const suave = v === 'suave', f = (300 + 110 * tope(x)) * (suave ? 1.3 : 1) * m.azar(0.99, 1.01), n = suave ? 0.17 : 0.25;
    m.tono({ f, nivel: n, ataque: 0.013, cae: suave ? 0.16 : 0.26 }); m.tono({ f: f * 2.0, nivel: n * 0.12, ataque: 0.012, cae: 0.12 });
    hoja(m, { f: 850, nivel: suave ? 0.2 : 0.34, ataque: 0.013, cae: 0.04 });
  } },
  quiebre: { t: 'Algo que se quiebra', nivel: 0.5, sala: 0.1, cada: 400, peso: 4, hacer(m) { // una hoja seca
    crujido(m, 8, { f: 1100, abre: 0.4, nivel: 0.6, cae: 0.03, paso: 0.034 });
    hoja(m, { f: 900, hasta: 560, baja: 0.16, nivel: 0.28, ataque: 0.016, cae: 0.16 });
  } },

  /* ---------- 3 · Física, electricidad y centrales ---------- */
  interruptor: { t: 'Interruptor de pared', nivel: 0.38, sala: 0.05, cada: 120, peso: 4, hacer(m, { v }) {
    // dos roces: el resorte y, un instante después, el contacto
    const k = v === 'no' ? 0.8 : 1;
    hoja(m, { f: 850 * k, nivel: 0.45, ataque: 0.013, cae: 0.028 });
    hoja(m, { f: 1300 * k, nivel: 0.7, ataque: 0.013, cae: 0.04, en: 0.05 });
    m.tono({ f: 311 * k, nivel: 0.1, ataque: 0.012, cae: 0.07, en: 0.05 });
  } },
  chispa: { t: 'Chispa eléctrica', nivel: 0.65, sala: 0.07, cada: 220, peso: 4, hacer(m, { v }) { // crepita como hoja seca, no como latigazo
    if (v === 'chica') { crujido(m, 3, { f: 1500, nivel: 0.45, cae: 0.02, paso: 0.034 }); return; }
    crujido(m, v === 'rayo' ? 11 : 6, { f: 1500, nivel: 0.55, cae: 0.024, paso: 0.036 });
    if (v === 'rayo') { // el trueno, muy lejos: un soplo que rueda y se va
      m.ruido({ color: 'rosado', f: 560, hasta: 300, baja: 1, q: 0.6, nivel: 0.36, ataque: 0.025, cae: 1.1, en: 0.16 });
      m.ruido({ color: 'rosado', f: 380, hasta: 250, baja: 0.8, q: 0.6, nivel: 0.24, ataque: 0.025, cae: 0.8, en: 0.5 });
    }
  } },
  roce: { t: 'Roce de goma', nivel: 0.32, sala: 0.04, cada: 240, peso: 2, hacer(m) { // un paño que pasa
    const f = m.azar(780, 980);
    hoja(m, { f, hasta: f * 1.35, baja: 0.2, nivel: 0.8, ataque: 0.025, cae: 0.2 });
    hoja(m, { f: f * 1.25, hasta: f * 0.9, baja: 0.16, nivel: 0.45, ataque: 0.025, cae: 0.16, en: 0.12 });
  } },
  rebote: { t: 'Rebote elástico', nivel: 0.59, sala: 0.05, cada: 180, peso: 2, hacer(m, { x = 0.5 }) { // un globo que apenas toca
    const f = (310 + 70 * tope(x)) * m.azar(0.97, 1.03);
    m.tono({ f, hasta: f * 0.84, baja: 0.09, nivel: 0.2, ataque: 0.014, cae: 0.11 });
    hoja(m, { f: 720, nivel: 0.42, ataque: 0.012, cae: 0.06 });
  } },

  /* ---------- 4 · Partículas, tabla periódica y enlace: fieltro ---------- */
  nota: { t: 'Nota de la tabla periódica', nivel: 0.53, sala: 0.16, cada: 95, peso: 3, hacer(m, { x = 0.3, v, f: justa = 0 }) {
    const n = Math.round(tope(x) * 14), f = justa || penta(n); // «f»: una nota exacta (la escala de Newlands)
    fieltro(m, f, v === 'campana' ? { nivel: 0.22, cae: 0.75, ataque: 0.02 } : { nivel: 0.3, cae: 0.48 - 0.014 * n });
  } },
  enlace: { t: 'Enlace que encaja o se corta', nivel: 0.55, sala: 0.16, cada: 180, peso: 4, hacer(m, { v, n = 1 }) {
    if (v === 'romper') { // dos notas que se separan, y el papel que se rasga apenas
      m.tono({ f: 392, hasta: 330, baja: 0.16, nivel: 0.15, ataque: 0.016, cae: 0.2 }); m.tono({ f: 294, hasta: 247, baja: 0.16, nivel: 0.15, ataque: 0.016, cae: 0.22 });
      crujido(m, 4, { f: 1100, nivel: 0.26, cae: 0.03, paso: 0.03 }); return;
    }
    if (v === 'completa') { [3, 5, 7, 8].forEach((g, k) => fieltro(m, penta(g), { nivel: 0.14, cae: 0.45 + 0.14 * k, en: k * 0.095 })); return; }
    // dos notas que venían apenas desafinadas se juntan justo en una quinta: el «encaje»
    const b = v === 'ion' ? 294 : 392;
    m.tono({ f: b * 0.955, hasta: b, baja: 0.12, nivel: 0.2, ataque: 0.02, cae: 0.4 });
    m.tono({ f: b * 1.56, hasta: b * 1.5, baja: 0.12, nivel: 0.11, ataque: 0.02, cae: 0.38 });
    hoja(m, { f: 850, nivel: 0.2, ataque: 0.016, cae: 0.06 });
    if (n >= 2) fieltro(m, b * 2, { nivel: 0.1, cae: 0.36, en: 0.13 });
    if (n >= 3) fieltro(m, b * 2.5, { nivel: 0.09, cae: 0.4, en: 0.24 });
  } },
  choque: { t: 'Choque de partículas', nivel: 0.62, sala: 0.05, cada: 170, peso: 0, hacer(m, { x = 0.5 }) { // la punta del dedo sobre el papel
    m.tono({ f: (300 + 190 * tope(x)) * m.azar(0.94, 1.06), nivel: 0.13, ataque: 0.013, cae: 0.06 });
    hoja(m, { f: 800 + 300 * tope(x), nivel: 0.24, ataque: 0.013, cae: 0.035 });
  } },
  detector: { t: 'Clic del detector', nivel: 0.5, sala: 0.03, cada: 170, peso: 1, hacer(m, { v }) {
    const k = v === 'tenue' ? 0.44 : 1;
    hoja(m, { f: 1450, nivel: 0.62 * k, ataque: 0.013, cae: 0.024 });
    if (v === 'fuerte') { hoja(m, { f: 1100, nivel: 0.32, ataque: 0.013, cae: 0.04, en: 0.05 }); m.tono({ f: 370, nivel: 0.09, ataque: 0.012, cae: 0.12, en: 0.03 }); }
  } },
  foton: { t: 'Fotón o electrón que viaja', nivel: 0.49, sala: 0.18, cada: 220, peso: 3, hacer(m, { v }) { // un soplo que sube o baja
    if (v === 'electron') { m.tono({ f: 392, hasta: 494, baja: 0.12, nivel: 0.17, ataque: 0.02, cae: 0.14 }); hoja(m, { f: 900, hasta: 1300, baja: 0.12, nivel: 0.26, ataque: 0.02, cae: 0.1 }); return; }
    const sube = v !== 'emite', a = sube ? 330 : 588, b = sube ? 588 : 330;
    m.tono({ f: a, hasta: b, baja: 0.3, nivel: 0.17, ataque: 0.025, cae: 0.34 });
    hoja(m, { f: sube ? 650 : 1300, hasta: sube ? 1300 : 650, baja: 0.3, nivel: 0.34, ataque: 0.025, cae: 0.26 });
  } },
};

/* ---------- capas: cada receta deja andando sus fuentes y devuelve poner(x, t, dt) ----------
   x (0 a 1) cambia el carácter (qué tan rápido gira, cuánta efervescencia); dt son los segundos que hay que llenar de granitos.
   Todas son aire: una brisa con más o menos hojas. El motor las hace entrar y salir en unos 300 ms. */
export const CAPAS = {
  burbujas: { t: 'Efervescencia', nivel: 0.64, sala: 0.1, hacer(m) {
    const fino = m.fondo({ color: 'rosado', f: 1500, q: 0.5, nivel: 0.1, vaiven: [0.4, 0.02] });
    return (x, t, dt) => {
      fino.nivel(0.1 + 0.14 * x, t);
      m.granos(4 + 12 * x, dt, (en) => { const f = m.azar(420, 900); m.tono({ f, hasta: f * 1.3, baja: 0.05, nivel: m.azar(0.02, 0.075), ataque: 0.01, cae: m.azar(0.04, 0.08), en }); });
    };
  } },
  chisporroteo: { t: 'Metal que reacciona con agua', nivel: 0.5, sala: 0.08, hacer(m) {
    const siseo = m.fondo({ color: 'rosado', f: 1700, q: 0.5, nivel: 0.08, vaiven: [0.5, 0.02] });
    return (x, t, dt) => { // de una brisa con pocas hojas (Li) a un montón de hojas secas (Cs)
      siseo.nivel(0.1 + 0.2 * x, t); siseo.frec(1900 - 700 * x, t);
      m.granos(4 + 17 * x, dt, (en) => m.ruido({ color: 'rosado', f: m.azar(800, 2000), q: 0.9, nivel: (0.12 + 0.5 * Math.random() ** 2) * (0.6 + 0.4 * x), ataque: 0.009, cae: m.azar(0.02, 0.045), en }));
    };
  } },
  llama: { t: 'Llama', nivel: 0.5, sala: 0.05, hacer(m) {
    const aire = m.fondo({ color: 'rosado', f: 480, q: 0.5, nivel: 0.2, vaiven: [0.7, 0.05] }), fino = m.fondo({ color: 'rosado', f: 1300, q: 0.6, nivel: 0.04, vaiven: [1.6, 0.012] });
    return (x, t, dt) => {
      aire.nivel(0.2 + 0.14 * x, t); aire.frec(430 + 220 * x, t); fino.nivel(0.04 + 0.06 * x, t);
      m.granos(0.6 + 1.6 * x, dt, (en) => m.ruido({ color: 'rosado', f: m.azar(800, 1700), q: 0.9, nivel: m.azar(0.1, 0.3), ataque: 0.009, cae: m.azar(0.02, 0.04), en }));
    };
  } },
  turbina: { t: 'Generador girando', nivel: 0.5, sala: 0.08, hacer(m) {
    const a = m.zumbido({ f: 196, nivel: 0.02 }), b = m.zumbido({ f: 294, nivel: 0.01 });
    const aire = m.fondo({ color: 'rosado', f: 460, q: 0.6, nivel: 0.2, vaiven: [1.2, 0.05] });
    return (x, t) => { // un murmullo: el aire de las aspas pasa más seguido mientras más rápido gira
      const f = 190 + 60 * x;
      a.frec(f, t); b.frec(f * 1.5, t); a.nivel(0.02 + 0.022 * x, t); b.nivel(0.008 + 0.012 * x, t);
      aire.frec(430 + 380 * x, t); aire.nivel(0.18 + 0.14 * x, t); aire.ritmo(0.9 + 3.6 * x, t);
    };
  } },
  agua: { t: 'Agua que corre', nivel: 0.5, sala: 0.1, hacer(m) {
    const cauce = m.fondo({ color: 'rosado', f: 700, q: 0.45, nivel: 0.2, vaiven: [0.27, 0.04] });
    return (x, t, dt) => {
      cauce.nivel(0.18 + 0.14 * x, t); cauce.frec(620 + 380 * x, t);
      m.granos(2 + 5 * x, dt, (en) => { const f = m.azar(380, 780); m.tono({ f, hasta: f * 1.35, baja: 0.06, nivel: m.azar(0.012, 0.045), ataque: 0.012, cae: m.azar(0.06, 0.11), en }); });
    };
  } },
  viento: { t: 'Viento', nivel: 0.5, sala: 0.12, hacer(m) {
    const soplo = m.fondo({ color: 'rosado', f: 420, q: 0.8, nivel: 0.24, vaiven: [0.15, 0.07], corre: [0.1, 90] }), hojas = m.fondo({ color: 'rosado', f: 1200, q: 0.7, nivel: 0.05, vaiven: [0.21, 0.03], corre: [0.17, 200] });
    return (x, t) => { soplo.nivel(0.22 + 0.12 * x, t); soplo.frec(380 + 260 * x, t); hojas.nivel(0.05 + 0.08 * x, t); };
  } },
};
