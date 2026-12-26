// Paleta de sonidos (1.4.1): todos se fabrican en el momento con Web Audio. No hay archivos, ni grabaciones, ni red.
//   GOLPES  suenan una vez (un botón, una gota, un enlace que encaja).
//   CAPAS   duran mientras algo ocurre (la turbina gira, el agua corre): el motor las sostiene cuadro a cuadro (sonido.js).
// Carácter: limpio, cálido y redondo. Tres materiales, y nada más, con «acierto» como referencia:
//   onda      la interfaz: una burbuja estilizada, con un filtro que abre y cierra y un micro-eco (sonido.js), como agua calma
//   burbuja   un tono puro que sube (o baja) un poco mientras se apaga, como un «plop» hecho con la boca
//   redonda   una nota de kalimba blanda: el tono puro y, muy atrás, su octava
// Reglas (las revisa tools/pruebas/sonido.mjs): ningún golpe usa ruido —nada de estática, arena ni raspado—, ningún ataque
// baja de 6 ms y ninguna nota de 190 Hz. Solo cuatro ambientes (llama, turbina, agua, viento) llevan aire, y va muy filtrado.
// Cada receta recibe una «mesa»: con tono() y onda() arma los golpes; con aire(), murmullo() y granos(), los ambientes.
//   nivel  qué tan fuerte suena respecto de los demás · sala  cuánta resonancia de pieza · onda  cuánto micro-eco · cada  milisegundos mínimos entre dos iguales
//   peso   si ya suenan demasiadas cosas a la vez, las de más peso le ganan el lugar a las de menos

// Escala pentatónica (sol, la, si, re, mi): cualquier par de notas suena bien, aunque se toquen al azar
const GRADOS = [1, 9 / 8, 5 / 4, 3 / 2, 5 / 3];
export const penta = (i, base = 196) => { const n = Math.max(0, Math.round(i)); return base * 2 ** Math.floor(n / 5) * GRADOS[n % 5]; };
const tope = (x, a = 0, b = 1) => Math.min(b, Math.max(a, Number.isFinite(x) ? x : a));
const parejo = (f) => Math.min(1, (330 / f) ** 0.3); // lo agudo se oye más: se toca más suave

const burbuja = (m, f, hasta, { nivel = 0.4, dura = 0.05, ataque = 0.008, cae = 0.08, en = 0, brillo = 0.05 } = {}) => {
  const n = nivel * parejo(Math.max(f, hasta));
  m.tono({ f, hasta, baja: dura, nivel: n, ataque, cae, en });
  if (brillo) m.tono({ f: f * 2, hasta: hasta * 2, baja: dura, nivel: n * brillo, ataque, cae: cae * 0.6, en });
};
const redonda = (m, f, { nivel = 0.4, cae = 0.45, en = 0, ataque = 0.012, desde = 0.97 } = {}) => {
  const n = nivel * parejo(f);
  m.tono({ f: f * desde, hasta: f, baja: 0.03, nivel: n, ataque, cae, en });
  m.tono({ f: f * 2, nivel: n * 0.06, ataque, cae: cae * 0.4, en });
};
/** El tono del deslizador: 300 Hz en 0 y 620 Hz en 1, con pasos parejos para el oído */
export const tonoDeslizador = (t) => 300 * (620 / 300) ** tope(t);

export const GOLPES = {
  /* ---------- 1 · Interfaz: agua calma ----------
     Inspirada en el agua, pero estilizada: se desliza poco (de 1,2 a 1,5 veces) y entre notas de la escala, siempre de 260 a
     680 Hz. La gota de verdad (laboratorio) es más aguda, sube el doble y salpica dos veces: no se confunden. */
  clic: { t: 'Clic de botón', nivel: 0.37, sala: 0.05, onda: 1, cada: 80, peso: 1, hacer(m, { v }) {
    const [f, hasta] = v === 'si' ? [penta(4), penta(6)] : v === 'no' ? [penta(5), penta(3)] : [penta(3), penta(5)], k = m.azar(0.985, 1.015); // apenas distinta cada vez
    m.onda({ f: f * k, hasta: hasta * k, dura: 0.06, nivel: 0.36, ataque: 0.009, cae: 0.085 });
  } },
  pestana: { t: 'Cambio de pestaña o vista', nivel: 0.41, sala: 0.08, onda: 1, cada: 130, peso: 2, hacer(m, { i = 0 }) { // cada pestaña, su nota
    const f = penta(5 + (i % 4));
    m.onda({ f: f / 1.25, hasta: f, dura: 0.08, nivel: 0.36, ataque: 0.011, cae: 0.11 });
  } },
  seccion: { t: 'Cambio de sección', nivel: 0.21, sala: 0.16, onda: 1, cada: 350, peso: 3, hacer(m) { // dos ondas que se dan la mano: el hermano chico de «acierto»
    m.onda({ f: penta(3), hasta: penta(5), dura: 0.12, nivel: 0.3, ataque: 0.012, cae: 0.13 });
    m.onda({ f: penta(5), hasta: penta(7), dura: 0.12, nivel: 0.28, ataque: 0.012, cae: 0.2, en: 0.1 });
  } },
  deslizador: { t: 'Deslizador que se mueve', nivel: 0.25, sala: 0.04, onda: 0.8, cada: 120, peso: 0, hacer(m, { x = 0.5, de }) {
    // termina justo en el tono del valor y parte desde donde venía (sin saltar más de 1,22 veces): arrastrando se oye una sola línea
    const f = tonoDeslizador(x), desde = de === undefined ? f / 1.22 : Math.min(f * 1.22, Math.max(f / 1.22, tonoDeslizador(de)));
    m.onda({ f: Math.max(260, desde), hasta: f, dura: 0.07, nivel: 0.3, ataque: 0.012, cae: 0.11 });
  } },
  marcha: { t: 'Reproducir, pausar y reiniciar', nivel: 0.2, sala: 0.08, onda: 1, cada: 160, peso: 2, hacer(m, { v }) {
    const [a, b] = v === 'pausa' ? [[7, 5], [5, 3]] : v === 'reinicio' ? [[8, 6], [4, 6]] : [[3, 5], [5, 7]]; // sube al partir, baja al pausar, va y vuelve al reiniciar
    m.onda({ f: penta(a[0]), hasta: penta(a[1]), dura: 0.08, nivel: 0.32, ataque: 0.011, cae: 0.1 });
    m.onda({ f: penta(b[0]), hasta: penta(b[1]), dura: 0.08, nivel: 0.32, ataque: 0.011, cae: 0.11, en: 0.095 });
  } },
  panel: { t: 'Abrir y cerrar un panel', nivel: 0.33, sala: 0.07, onda: 1, cada: 160, peso: 1, hacer(m, { v }) {
    const [f, hasta] = v === 'cerrar' ? [penta(6), penta(3)] : [penta(3), penta(6)];
    m.onda({ f, hasta, dura: 0.11, nivel: 0.36, ataque: 0.012, cae: 0.11 });
  } },
  paso: { t: 'Paso del Modo docente', nivel: 0.41, sala: 0.14, onda: 1, cada: 180, peso: 3, hacer(m, { i = 0 }) {
    const f = penta(4 + (i % 5));
    m.onda({ f: f / 1.25, hasta: f, dura: 0.09, nivel: 0.34, ataque: 0.012, cae: 0.11 });
  } },
  agarrar: { t: 'Agarrar y soltar', nivel: 0.41, sala: 0.05, onda: 1, cada: 110, peso: 2, hacer(m, { v }) {
    const suelta = v === 'soltar', k = m.azar(1, 1.02), a = penta(4), b = a / 1.25; // la misma onda, de ida y de vuelta
    m.onda({ f: (suelta ? a : b) * k, hasta: (suelta ? b : a) * k, dura: suelta ? 0.09 : 0.07, nivel: suelta ? 0.38 : 0.36, ataque: suelta ? 0.012 : 0.01, cae: suelta ? 0.11 : 0.09 });
  } },
  acierto: { t: 'Acierto', nivel: 0.34, sala: 0.2, onda: 0.5, cada: 400, peso: 5, hacer(m, { v }) {
    [5, 7, 8].forEach((n, k) => redonda(m, penta(n), { nivel: 0.29, cae: k === 2 ? 0.7 : 0.4, en: k * 0.12, ataque: 0.012 }));
    if (v === 'logro') redonda(m, penta(10), { nivel: 0.24, cae: 0.85, en: 0.4 });
  } },
  aviso: { t: 'Aviso amable', nivel: 0.28, sala: 0.12, onda: 0.7, cada: 400, peso: 4, hacer(m) { // «todavía no», nunca un reto: baja una tercera
    redonda(m, penta(5), { nivel: 0.27, cae: 0.24, ataque: 0.016 }); redonda(m, penta(4), { nivel: 0.27, cae: 0.36, en: 0.16, ataque: 0.016, desde: 1.04 });
  } },

  /* ---------- 2 · Laboratorio y química ---------- */
  vidrio: { t: 'Toque de vidrio', nivel: 0.5, sala: 0.16, cada: 150, peso: 3, hacer(m, { x = 0.5 }) { // una copa tocada con la yema
    const f = (540 + 220 * tope(x)) * m.azar(0.985, 1.015);
    redonda(m, f, { nivel: 0.3, cae: 0.22, ataque: 0.01 }); m.tono({ f: f * 1.5, nivel: 0.03, ataque: 0.012, cae: 0.14 });
  } },
  gota: { t: 'Gota que cae', nivel: 0.66, sala: 0.16, cada: 150, peso: 3, hacer(m, { x = 0.5 }) {
    // el «plop» lo hace la burbuja de aire que queda atrapada: su tono sube mientras se cierra. Después salta una más chica.
    // Es la única gota literal de la app: más aguda y rápida que cualquier botón, y sin su micro-eco
    const f = (430 + 170 * tope(x)) * m.azar(0.95, 1.05);
    burbuja(m, f, f * 1.9, { nivel: 0.46, dura: 0.05, ataque: 0.006, cae: 0.085 });
    burbuja(m, f * 1.45, f * 2.4, { nivel: 0.19, dura: 0.04, ataque: 0.006, cae: 0.06, en: 0.115, brillo: 0 });
  } },
  cristal: { t: 'Cristales o precipitado', nivel: 0.5, sala: 0.2, cada: 320, peso: 2, hacer(m) { // destellos: notas altas y mínimas que caen de a una
    let t = 0;
    [12, 10, 11, 8, 10].forEach((n) => { redonda(m, penta(n), { nivel: 0.17 * m.azar(0.7, 1), cae: 0.13, ataque: 0.009, en: t, desde: 0.95 }); t += m.azar(0.055, 0.085); });
  } },
  metal: { t: 'Golpe de metal', nivel: 0.45, sala: 0.12, cada: 160, peso: 3, hacer(m, { v, x = 0.5 }) { // una lámina tocada con un mazo de goma
    const suave = v === 'suave', f = (300 + 110 * tope(x)) * (suave ? 1.3 : 1) * m.azar(0.99, 1.01), n = suave ? 0.24 : 0.36;
    m.tono({ f: f * 1.06, hasta: f, baja: 0.04, nivel: n, ataque: 0.01, cae: suave ? 0.15 : 0.24 });
    m.tono({ f: f * 1.5, nivel: n * 0.14, ataque: 0.012, cae: suave ? 0.1 : 0.17 }); m.tono({ f: f * 2, nivel: n * 0.05, ataque: 0.012, cae: 0.09 });
  } },
  quiebre: { t: 'Algo que se quiebra', nivel: 0.33, sala: 0.12, cada: 400, peso: 4, hacer(m) { // burbujitas que se sueltan y ruedan hacia abajo
    let t = 0;
    [9, 7, 8, 5, 6, 3].forEach((n, k) => { const f = penta(n); burbuja(m, f * 1.12, f * 0.9, { nivel: 0.32 - 0.03 * k, dura: 0.045, ataque: 0.007, cae: 0.08, en: t }); t += m.azar(0.03, 0.055); });
  } },

  /* ---------- 3 · Física, electricidad y centrales ---------- */
  interruptor: { t: 'Interruptor de pared', nivel: 0.32, sala: 0.05, cada: 120, peso: 4, hacer(m, { v }) { // doble burbuja: sube al prender, baja al apagar
    const uno = { nivel: 0.3, dura: 0.035, ataque: 0.007, cae: 0.055 }, dos = { nivel: 0.4, dura: 0.045, ataque: 0.007, cae: 0.08, en: 0.065 };
    if (v === 'no') { burbuja(m, 470, 390, uno); burbuja(m, 370, 262, dos); } else { burbuja(m, 290, 370, uno); burbuja(m, 380, 560, dos); }
  } },
  chispa: { t: 'Chispa eléctrica', nivel: 0.5, sala: 0.12, cada: 220, peso: 4, hacer(m, { v }) { // un destello: notas altas y cortas, sin estática
    const notas = v === 'chica' ? [11, 13] : v === 'rayo' ? [14, 12, 13, 10, 11, 8] : [13, 11, 12, 10];
    let t = 0;
    notas.forEach((n, k) => { const f = penta(n) * m.azar(0.98, 1.02); burbuja(m, f * 0.86, f, { nivel: (v === 'chica' ? 0.2 : 0.3) * (1 - 0.09 * k), dura: 0.025, ataque: 0.006, cae: 0.06, en: t, brillo: 0 }); t += m.azar(0.03, 0.05); });
    if (v === 'rayo') { // el trueno, muy lejos: dos notas hondas y blandas que bajan y se van
      m.tono({ f: 330, hasta: 208, baja: 0.9, nivel: 0.12, ataque: 0.025, cae: 1, en: 0.2 }); m.tono({ f: 247, hasta: 196, baja: 0.8, nivel: 0.09, ataque: 0.025, cae: 0.9, en: 0.42 });
    }
  } },
  roce: { t: 'Roce de goma', nivel: 0.35, sala: 0.08, cada: 240, peso: 2, hacer(m) { // un dedo que resbala por un globo, pero cantado
    const f = m.azar(290, 330);
    m.tono({ f, hasta: f * 1.45, baja: 0.15, nivel: 0.26, ataque: 0.025, cae: 0.2 }); m.tono({ f: f * 1.5, hasta: f * 1.25, baja: 0.15, nivel: 0.13, ataque: 0.025, cae: 0.18, en: 0.13 });
  } },
  rebote: { t: 'Rebote elástico', nivel: 0.5, sala: 0.06, cada: 180, peso: 2, hacer(m, { x = 0.5 }) { // se aplasta y vuelve
    const f = (300 + 80 * tope(x)) * m.azar(0.97, 1.03);
    burbuja(m, f * 1.2, f * 0.8, { nivel: 0.36, dura: 0.05, ataque: 0.009, cae: 0.075, brillo: 0.03 }); burbuja(m, f * 0.95, f * 1.4, { nivel: 0.2, dura: 0.06, ataque: 0.01, cae: 0.09, en: 0.07, brillo: 0 });
  } },

  /* ---------- 4 · Partículas, tabla periódica y enlace: notas redondas ---------- */
  nota: { t: 'Nota de la tabla periódica', nivel: 0.5, sala: 0.16, cada: 95, peso: 3, hacer(m, { x = 0.3, v, f: justa = 0 }) {
    const n = Math.round(tope(x) * 14), f = justa || penta(n); // «f»: una nota exacta (la escala de Newlands)
    redonda(m, f, v === 'campana' ? { nivel: 0.27, cae: 0.75, ataque: 0.016 } : { nivel: 0.36, cae: 0.46 - 0.014 * n });
  } },
  enlace: { t: 'Enlace que encaja o se corta', nivel: 0.5, sala: 0.16, cada: 180, peso: 4, hacer(m, { v, n = 1 }) {
    if (v === 'romper') { // dos notas que iban juntas y se separan
      m.tono({ f: 392, hasta: 466, baja: 0.14, nivel: 0.16, ataque: 0.014, cae: 0.17 }); m.tono({ f: 392, hasta: 262, baja: 0.14, nivel: 0.24, ataque: 0.014, cae: 0.2 }); return;
    }
    if (v === 'completa') { [3, 5, 7, 8].forEach((g, k) => redonda(m, penta(g), { nivel: 0.17, cae: 0.42 + 0.12 * k, en: k * 0.095 })); return; }
    // dos notas que venían apenas desafinadas se juntan justo en una quinta: el «encaje»
    const b = v === 'ion' ? 294 : 392;
    m.tono({ f: b * 0.9, hasta: b, baja: 0.1, nivel: 0.26, ataque: 0.014, cae: 0.36 }); m.tono({ f: b * 1.62, hasta: b * 1.5, baja: 0.1, nivel: 0.12, ataque: 0.014, cae: 0.32 });
    if (n >= 2) redonda(m, b * 2, { nivel: 0.13, cae: 0.32, en: 0.13 });
    if (n >= 3) redonda(m, b * 2.5, { nivel: 0.12, cae: 0.36, en: 0.24 });
  } },
  choque: { t: 'Choque de partículas', nivel: 0.48, sala: 0.06, cada: 170, peso: 0, hacer(m, { x = 0.5 }) { // una burbujita mínima
    const f = (310 + 170 * tope(x)) * m.azar(0.94, 1.06);
    burbuja(m, f, f * 1.3, { nivel: 0.26, dura: 0.04, ataque: 0.008, cae: 0.06, brillo: 0 });
  } },
  detector: { t: 'Clic del detector', nivel: 0.45, sala: 0.05, cada: 170, peso: 1, hacer(m, { v }) {
    const k = v === 'tenue' ? 0.65 : 1;
    burbuja(m, 600, 760, { nivel: 0.3 * k, dura: 0.03, ataque: 0.007, cae: 0.05, brillo: 0 });
    if (v === 'fuerte') burbuja(m, 500, 392, { nivel: 0.21, dura: 0.05, ataque: 0.008, cae: 0.11, en: 0.06 });
  } },
  foton: { t: 'Fotón o electrón que viaja', nivel: 0.45, sala: 0.18, cada: 220, peso: 3, hacer(m, { v }) { // una nota que sube al ganar energía y baja al soltarla
    if (v === 'electron') { burbuja(m, 392, 588, { nivel: 0.3, dura: 0.09, ataque: 0.012, cae: 0.13 }); return; }
    const sube = v !== 'emite', a = sube ? 330 : 588, b = sube ? 588 : 330;
    m.tono({ f: a, hasta: b, baja: 0.26, nivel: 0.24, ataque: 0.02, cae: 0.32 }); m.tono({ f: a * 1.5, hasta: b * 1.5, baja: 0.26, nivel: 0.03, ataque: 0.02, cae: 0.26 });
  } },
};

/* ---------- capas: cada receta deja andando sus fuentes y devuelve poner(x, t, dt) ----------
   x (0 a 1) cambia el carácter (qué tan rápido gira, cuánta efervescencia); dt son los segundos que hay que llenar de granitos.
   Las burbujas y los metales son solo burbujitas; el resto, un colchón de aire muy opaco. El motor las hace entrar y salir en unos 300 ms. */
export const CAPAS = {
  burbujas: { t: 'Efervescencia', nivel: 0.42, sala: 0.12, hacer(m) {
    return (x, t, dt) => m.granos(5 + 9 * x, dt, (en) => { const f = m.azar(310, 700); burbuja(m, f, f * m.azar(1.3, 1.6), { nivel: m.azar(0.08, 0.26), dura: 0.05, ataque: 0.009, cae: m.azar(0.055, 0.1), en, brillo: 0 }); });
  } },
  chisporroteo: { t: 'Metal que reacciona con agua', nivel: 0.36, sala: 0.12, hacer(m) { // de Li a Cs: más burbujitas por segundo y más vivas, nunca estática
    return (x, t, dt) => m.granos(4 + 12 * x, dt, (en) => { const f = penta(Math.floor(m.azar(4, 9 + 3 * x))) * m.azar(0.97, 1.03); burbuja(m, f * 0.8, f * m.azar(1, 1.15), { nivel: m.azar(0.11, 0.3) * (1 - 0.3 * x), dura: 0.035, ataque: 0.008, cae: m.azar(0.045, 0.085), en, brillo: 0 }); });
  } },
  llama: { t: 'Llama', nivel: 0.5, sala: 0.05, hacer(m) {
    const calor = m.aire({ f: 520, nivel: 0.3, vaiven: [0.45, 0.05] }), lengua = m.aire({ f: 900, nivel: 0.1, vaiven: [1.1, 0.04] });
    return (x, t) => { calor.nivel(0.34 + 0.06 * x, t); calor.frec(500 + 180 * x, t); lengua.nivel(0.13 + 0.05 * x, t); };
  } },
  turbina: { t: 'Generador girando', nivel: 0.35, sala: 0.1, hacer(m) { // un murmullo que sube de afinación al girar más rápido
    const a = m.murmullo({ f: 208, nivel: 0.09, vaiven: [1, 0.012] }), b = m.murmullo({ f: 312, nivel: 0.04 }), c = m.murmullo({ f: 416, nivel: 0.012 }), brisa = m.aire({ f: 700, nivel: 0.1, vaiven: [0.3, 0.02] });
    return (x, t) => {
      const f = 208 + 122 * x;
      a.frec(f, t); b.frec(f * 1.5, t); c.frec(f * 2, t); a.nivel(0.09 + 0.03 * x, t); b.nivel(0.04 + 0.02 * x, t); a.ritmo(1 + 2.5 * x, t); brisa.nivel(0.1 + 0.06 * x, t);
    };
  } },
  agua: { t: 'Agua que corre', nivel: 0.42, sala: 0.12, hacer(m) {
    const cauce = m.aire({ f: 900, nivel: 0.28, vaiven: [0.27, 0.05] });
    return (x, t, dt) => {
      cauce.nivel(0.3 + 0.04 * x, t); cauce.frec(850 + 350 * x, t);
      m.granos(1.5 + 3.5 * x, dt, (en) => { const f = m.azar(320, 620); burbuja(m, f, f * 1.4, { nivel: m.azar(0.02, 0.08), dura: 0.06, ataque: 0.012, cae: m.azar(0.07, 0.11), en, brillo: 0 }); });
    };
  } },
  viento: { t: 'Viento', nivel: 0.37, sala: 0.14, hacer(m) {
    const soplo = m.aire({ f: 650, nivel: 0.32, vaiven: [0.15, 0.09], corre: [0.1, 130] });
    return (x, t) => { soplo.nivel(0.34 + 0.06 * x, t); soplo.frec(600 + 350 * x, t); };
  } },
};
