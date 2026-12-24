// Datos y geometría de las secciones de OA 13 (“Átomos y sustancias”) y OA 15 (“Elementos y vida”), 8.° básico.
// No usa three.js: la prueba tools/pruebas/atomos_vida.mjs revisa aquí estructuras, clasificaciones y cifras.

/* ---------- OA 13 · muestras para clasificar ----------
   especies: [fórmula, cuántas, { átomos por unidad }]; partículas: cómo están unidas (solo sustancias puras) */
export const PARTICULAS = { atomos: 'Átomos sueltos', moleculas: 'Moléculas', redatomos: 'Red de átomos', rediones: 'Red de iones' };
export const CLASES = { elemento: 'Elemento', compuesto: 'Compuesto', mezcla: 'Mezcla' };

// Las moléculas de un solo elemento (O₂, N₂, H₂, O₃) son sustancias puras simples: elementos en forma molecular, no compuestos.
export const ROTULO_SIMPLE = 'sustancia pura simple (elemento)';
export const NOTA_SIMPLE = 'Es una sustancia pura simple: un solo elemento, aunque sus átomos estén unidos formando moléculas.';
export const SIMPLES_MOLECULARES = { o2: 'O₂', n2: 'N₂', h2: 'H₂', o3: 'O₃' };
export const esSimpleMolecular = (m) => m.clase === 'elemento' && m.part === 'moleculas';

export const MUESTRAS = [
  { id: 'helio', n: 'Helio (He)', clase: 'elemento', part: 'atomos', especies: [['He', 14, { He: 1 }]], por: 'Son átomos sueltos y todos del mismo elemento.' },
  { id: 'agua', n: 'Agua (H₂O)', clase: 'compuesto', part: 'moleculas', especies: [['h2o', 10, { H: 2, O: 1 }]], por: 'Todas las moléculas son iguales y cada una une dos elementos: H y O.' },
  { id: 'oxigeno', n: 'Oxígeno (O₂)', clase: 'elemento', part: 'moleculas', especies: [['o2', 9, { O: 2 }]], por: `Son moléculas, pero sus dos átomos son del mismo elemento: sigue siendo un elemento. ${NOTA_SIMPLE}` },
  { id: 'sal', n: 'Sal de mesa (NaCl)', clase: 'compuesto', part: 'rediones', especies: [['NaCl', 1, { Na: 32, Cl: 32 }]], por: 'Dos elementos en proporción fija (1 a 1), unidos en una red de iones Na⁺ y Cl⁻. No hay moléculas.' },
  { id: 'aire', n: 'Aire', clase: 'mezcla', part: null, especies: [['n2', 8, { N: 2 }], ['o2', 3, { O: 2 }], ['Ar', 1, { Ar: 1 }]], por: 'Hay varias sustancias (N₂, O₂ y Ar) que no están unidas entre sí. N₂ y O₂ son sustancias puras simples (elementos en forma molecular); juntas con el Ar forman una mezcla.' },
  { id: 'cobre', n: 'Cobre (Cu)', clase: 'elemento', part: 'redatomos', especies: [['Cu', 1, { Cu: 48 }]], por: 'Todos los átomos son de cobre y están unidos en una red. No forman moléculas.' },
  { id: 'co2', n: 'Dióxido de carbono (CO₂)', clase: 'compuesto', part: 'moleculas', especies: [['co2', 9, { C: 1, O: 2 }]], por: 'Una sola clase de molécula, formada por dos elementos: C y O.' },
  { id: 'gases', n: 'Hidrógeno y oxígeno sin reaccionar', clase: 'mezcla', part: null, especies: [['h2', 9, { H: 2 }], ['o2', 4, { O: 2 }]], por: 'Los átomos son los del agua, pero no están unidos: son dos elementos mezclados, no agua. H₂ y O₂ son sustancias puras simples (elementos en forma molecular).' },
  { id: 'diamante', n: 'Diamante (C)', clase: 'elemento', part: 'redatomos', especies: [['diamante', 1, { C: 0 }]], por: 'Solo carbono, unido en una red. No hay moléculas.' },
  { id: 'salada', n: 'Agua con sal', clase: 'mezcla', part: null, especies: [['h2o', 8, { H: 2, O: 1 }], ['Na', 3, { Na: 1 }], ['Cl', 3, { Cl: 1 }]], por: 'El agua y la sal no forman una sustancia nueva: los iones quedan repartidos y rodeados por moléculas de agua.' },
];
// elementos distintos que aparecen en una muestra
export const elementosDe = (m) => [...new Set(m.especies.flatMap(([, , a]) => Object.keys(a)))];

/* ---------- OA 13 · estructuras de carbono (distancias en ángstroms) ---------- */
export const DIST = (a, b) => Math.hypot(a[0] - b[0], a[1] - b[1], a[2] - b[2]);
const enlazar = (pos, d, tol = 0.05) => {
  const l = [];
  for (let i = 0; i < pos.length; i++) for (let j = i + 1; j < pos.length; j++) if (Math.abs(DIST(pos[i], pos[j]) - d) < tol) l.push([i, j]);
  return l;
};
const centrar = (pos) => {
  const c = [0, 1, 2].map((k) => (Math.min(...pos.map((p) => p[k])) + Math.max(...pos.map((p) => p[k]))) / 2);
  return pos.map((p) => p.map((v, k) => v - c[k]));
};
// diamante: dos celdas por lado; se quitan los átomos de las puntas que quedan con un solo enlace
export function diamante() {
  const a = 3.567, base = [[0, 0, 0], [0, 0.5, 0.5], [0.5, 0, 0.5], [0.5, 0.5, 0]];
  const n = 2, pts = [];
  for (let i = 0; i <= n; i++) for (let j = 0; j <= n; j++) for (let k = 0; k <= n; k++) for (const b of base) for (const d of [0, 0.25]) {
    const v = [i + b[0] + d, j + b[1] + d, k + b[2] + d];
    if (v.every((x) => x <= 1.5 + 1e-6)) pts.push(v.map((x) => x * a));
  }
  let pos = pts.filter((p, i) => pts.findIndex((q) => DIST(p, q) < 1e-3) === i);
  const L = a * Math.sqrt(3) / 4;
  for (;;) {
    const enl = enlazar(pos, L);
    const grado = pos.map(() => 0);
    enl.forEach(([i, j]) => { grado[i]++; grado[j]++; });
    if (grado.every((g) => g >= 2)) return { pos: centrar(pos), enl };
    pos = pos.filter((_, i) => grado[i] >= 2);
  }
}
// una lámina de hexágonos en el plano xy, de “nx” por “ny” anillos
function lamina(nx, ny, z = 0, corr = 0) {
  const d = 1.42, pos = [];
  const ancho = d * Math.sqrt(3);
  for (let j = 0; j < ny; j++) for (let i = 0; i < nx; i++) {
    const cx = i * ancho + (j % 2) * ancho / 2, cy = j * d * 1.5;
    for (let k = 0; k < 6; k++) {
      const a = Math.PI / 6 + k * Math.PI / 3;
      const p = [cx + d * Math.cos(a), cy + d * Math.sin(a) + corr, z];
      if (!pos.some((q) => DIST(p, q) < 0.05)) pos.push(p);
    }
  }
  return pos;
}
export function grafeno() {
  const pos = centrar(lamina(5, 3));
  return { pos, enl: enlazar(pos, 1.42) };
}
// grafito: 3 láminas separadas por 3,35 Å y corridas entre sí
export function grafito() {
  const capas = [0, 1, 2].map((c) => lamina(4, 2, (c - 1) * 3.35, c === 1 ? 1.42 : 0));
  const pos = capas.flat();
  const todo = centrar(pos);
  const enl = enlazar(todo, 1.42);
  return { pos: todo, enl, capa: capas.flatMap((c, i) => c.map(() => i)) };
}
// fulereno C60: icosaedro truncado, lado 1,44 Å. pentagono[i] dice si el átomo está en un pentágono (todos lo están);
// anillos devuelve los 12 pentágonos y 20 hexágonos como listas de átomos
export function fulereno() {
  const f = (1 + Math.sqrt(5)) / 2;
  const semillas = [[0, 1, 3 * f], [1, 2 + f, 2 * f], [f, 2, 2 * f + 1]];
  const pos = [];
  for (const s of semillas) {
    for (let signos = 0; signos < 8; signos++) {
      const v = s.map((x, k) => (signos >> k) & 1 ? -x : x);
      for (const p of [[v[0], v[1], v[2]], [v[1], v[2], v[0]], [v[2], v[0], v[1]]]) {
        if (!pos.some((q) => DIST(p, q) < 1e-6)) pos.push(p);
      }
    }
  }
  const esc = 1.44 / 2; // con estas coordenadas el lado mide 2
  const esc3 = pos.map((p) => p.map((x) => x * esc));
  const enl = enlazar(esc3, 1.44);
  return { pos: esc3, enl, anillos: anillos(esc3, enl) };
}
// ciclos de 5 y de 6 sin “atajos” (las caras de la jaula)
function anillos(pos, enl) {
  const vec = pos.map(() => []);
  enl.forEach(([i, j]) => { vec[i].push(j); vec[j].push(i); });
  const vistos = new Set(), res = { 5: [], 6: [] };
  const seguir = (camino, n) => {
    const u = camino[camino.length - 1];
    if (camino.length === n) {
      if (!vec[u].includes(camino[0])) return;
      const k = [...camino].sort((a, b) => a - b).join();
      if (vistos.has(k)) return;
      vistos.add(k);
      res[n].push([...camino]);
      return;
    }
    for (const v of vec[u]) if (v > camino[0] && !camino.includes(v)) seguir([...camino, v], n);
  };
  for (const n of [5, 6]) for (let i = 0; i < pos.length; i++) seguir([i], n);
  return res;
}

/* ---------- OA 15 · composición en masa (%), redondeada ----------
   Cotejado el 17-12-2026:
   corteza: CRC Handbook of Chemistry and Physics, 97.ª ed., sec. 14 (O 46,1; Si 28,2; Al 8,23; Fe 5,63; Ca 4,15;
   H 0,14; C 0,02; N 0,0019). Océano: CRC, agua de mar (C 0,0028; Ca 0,04; N 0,00005).
   Cuerpo humano: valores de textos escolares y universitarios (Campbell, “Biology”: O 65; C 18,5; H 9,5; N 3,3;
   Ca 1,5); otras tablas (Emsley) dan N 2,6 y Ca 1,3. Aire seco: N₂ 75,5 y O₂ 23,1 en masa; el C es el del CO₂
   (425 ppm en volumen = 0,065 % de CO₂ en masa = 0,018 % de C). */
export const ELEMENTOS_BARRA = ['O', 'C', 'H', 'N', 'Si', 'Al', 'Fe', 'Ca', 'otros'];
export const COMPOSICION = {
  cuerpo: { n: 'Ser humano', O: 65, C: 18.5, H: 9.5, N: 3.2, Si: 0, Al: 0, Fe: 0.006, Ca: 1.5 },
  corteza: { n: 'Corteza terrestre', O: 46, C: 0.02, H: 0.14, N: 0.002, Si: 28, Al: 8.2, Fe: 5.6, Ca: 4.2 },
  oceano: { n: 'Océano', O: 85.8, C: 0.003, H: 10.8, N: 0.00005, Si: 0, Al: 0, Fe: 0, Ca: 0.04 },
  aire: { n: 'Aire', O: 23.1, C: 0.018, H: 0, N: 75.5, Si: 0, Al: 0, Fe: 0, Ca: 0 },
};
export const valorBarra = (lugar, el) => {
  const c = COMPOSICION[lugar];
  if (el !== 'otros') return c[el];
  return Math.max(0, 100 - ELEMENTOS_BARRA.slice(0, -1).reduce((s, e) => s + c[e], 0));
};

// CO₂ del aire, en partes por millón, redondeado. Cotejado el 17-12-2026: hasta 1950, testigos de hielo de Law Dome
// (NOAA NCEI, law2006: 276,8 · 282,6 · 286,8 · 296,1 · 311,2; 1850 se deja en 285, como en CMIP6); desde 1970,
// promedio anual de Mauna Loa (NOAA GML: 325,68 · 354,45 · 390,10 · 424,61).
export const CO2_AIRE = [[1750, 277], [1800, 283], [1850, 285], [1900, 296], [1950, 311], [1970, 326], [1990, 354], [2010, 390], [2024, 425]];
export function co2En(anio) {
  const t = CO2_AIRE;
  if (anio <= t[0][0]) return t[0][1];
  for (let i = 1; i < t.length; i++) if (anio <= t[i][0]) { const [a, va] = t[i - 1], [b, vb] = t[i]; return va + (vb - va) * (anio - a) / (b - a); }
  return t[t.length - 1][1];
}

/* ---------- OA 15 · elementos traza (cuerpo de una persona adulta de unos 70 kg) ----------
   Cantidades cotejadas el 17-12-2026 (Emsley, “Nature’s Building Blocks”: Fe 4,2 g; I 20 mg; F 2,6 g; Zn 2,3 g;
   NIH Office of Dietary Supplements: 15 a 20 mg de yodo). */
export const TRAZA = [
  { id: 'Fe', n: 'Hierro', cuanto: 'unos 4 g', sirve: 'Va en la hemoglobina, que lleva el oxígeno en la sangre.', donde: 'Carnes, legumbres y harina de trigo fortificada.',
    poco: 'Anemia: faltan glóbulos rojos con hemoglobina; da cansancio y palidez.', justo: 'La sangre transporta bien el oxígeno.', mucho: 'El sobrante se acumula y daña órganos como el hígado.' },
  { id: 'I', n: 'Yodo', cuanto: 'unos 15 a 20 mg', sirve: 'La glándula tiroides lo usa para hacer sus hormonas.', donde: 'Sal yodada, pescados y mariscos.',
    poco: 'Bocio: la tiroides crece en el cuello para atrapar más yodo.', justo: 'La tiroides fabrica sus hormonas normalmente.', mucho: 'También puede alterar el funcionamiento de la tiroides.' },
  { id: 'F', n: 'Flúor', cuanto: 'unos 2 a 3 g, casi todo en huesos y dientes', sirve: 'Endurece el esmalte de los dientes.', donde: 'Agua potable fluorada y pasta dental.',
    poco: 'El esmalte resiste menos: más caries.', justo: 'Esmalte firme.', mucho: 'Fluorosis: manchas en el esmalte.' },
  { id: 'Zn', n: 'Zinc', cuanto: 'unos 2 g', sirve: 'Ayuda a muchas enzimas: crecer, cicatrizar y defenderse.', donde: 'Carnes, mariscos, legumbres y frutos secos.',
    poco: 'Cuesta que las heridas cicatricen y que un niño o niña crezca.', justo: 'Las heridas cicatrizan y las enzimas trabajan.', mucho: 'Náuseas, y estorba la absorción del cobre.' },
];
export const zona = (v) => (v < 30 ? 'poco' : v > 70 ? 'mucho' : 'justo');
// curva esquemática de salud según la cantidad que se consume (0 a 100)
export const salud = (v) => {
  const s = (x) => { const k = Math.max(0, Math.min(1, x)); return k * k * (3 - 2 * k); };
  return 15 + 85 * s((v - 5) / 30) - 75 * s((v - 68) / 28);
};

/* ---------- OA 15 · cadenas: alcanos y silanos ---------- */
const sub = (n) => String(n).replace(/\d/g, (d) => '₀₁₂₃₄₅₆₇₈₉'[d]);
export const formulaCadena = (el, n) => `${el}${n > 1 ? sub(n) : ''}H${sub(2 * n + 2)}`;
// Energías promedio de enlace (cambian unos pocos kJ/mol entre tablas). Cotejadas el 17-12-2026 con Huheey,
// “Inorganic Chemistry”, 4.ª ed. (C–C 346, Si–Si 222, C–H 411, Si–H 318, C–O 358, Si–O 452) y con Sanderson
// (LibreTexts, en kcal/mol: 347, 218, 414, 314, 358 y 460). CRC no publica un promedio propio de Si–Si.
export const ENERGIA_ENLACE = { 'C–C': 347, 'Si–Si': 226, 'C–H': 413, 'Si–H': 318, 'C–O': 358, 'Si–O': 452 }; // kJ/mol

/* ---------- OA 15 · recursos de Chile (USGS, datos de 2024) ----------
   Cotejado el 17-12-2026: cobre 24 % (USGS, perfil de Chile); litio 49 mil t de 222 mil t = 22 % (cifra mundial
   de 2024 corregida en Mineral Commodity Summaries 2026); yodo cerca de dos tercios (MCS 2025). */
export const RECURSOS = [
  { id: 'cobre', n: 'Cobre', tipo: 'Elemento (Cu)', parte: 'cerca de 24 % del cobre del mundo, el primero', donde: 'Antofagasta (Chuquicamata, Escondida) y O’Higgins (El Teniente).',
    pasos: ['Mineral de cobre', 'Concentrado', 'Cobre puro'], uso: 'Cables, motores, cañerías y autos eléctricos.', cuidado: 'Gasta mucha agua y deja relaves (residuos) que hay que guardar con seguridad.',
    lugares: [['Chuquicamata', -68.9, -22.3], ['Escondida', -69.07, -24.27], ['El Teniente', -70.35, -34.09]] },
  { id: 'litio', n: 'Litio', tipo: 'Se vende como compuesto (Li₂CO₃)', parte: 'cerca de 22 % del litio del mundo, el segundo', donde: 'Salar de Atacama (Antofagasta).',
    pasos: ['Salmuera', 'Carbonato de litio', 'Batería'], uso: 'Baterías de celulares y autos.', cuidado: 'La evaporación de salmuera usa agua en un lugar muy seco.',
    lugares: [['Salar de Atacama', -68.3, -23.5]] },
  { id: 'salitre', n: 'Salitre', tipo: 'Compuesto (NaNO₃ y KNO₃)', parte: 'fue la gran riqueza de Chile hasta que se inventó el salitre artificial (década de 1920)', donde: 'Norte Grande: Tarapacá y Antofagasta (oficinas salitreras como Humberstone).',
    pasos: ['Caliche', 'Salitre', 'Fertilizante'], uso: 'Fertilizante: aporta nitrógeno y potasio a las plantas.', cuidado: 'Muchas oficinas quedaron abandonadas; hoy son patrimonio.',
    lugares: [['Humberstone', -69.79, -20.2], ['Pampa del Tamarugal', -69.6, -21.0]] },
  { id: 'yodo', n: 'Yodo', tipo: 'Elemento (I₂)', parte: 'cerca de dos tercios del yodo del mundo, el primero', donde: 'Caliche del Norte Grande (Tarapacá y Antofagasta).',
    pasos: ['Caliche', 'Yodo', 'Usos'], uso: 'Sal yodada, desinfectantes y medios de contraste en hospitales.', cuidado: 'Se extrae con agua en zonas desérticas: hay que cuidarla.',
    lugares: [['Tarapacá', -69.6, -20.9], ['Antofagasta', -69.6, -23.0]] },
];
// contorno simplificado de Chile entre Arica y Rancagua: [longitud, latitud]
export const CHILE_NORTE = [
  [-70.35, -18.35], [-70.16, -20.2], [-70.1, -21.4], [-70.42, -23.6], [-70.6, -25.4], [-70.9, -27.1], [-71.25, -28.5], [-71.35, -29.95],
  [-71.7, -30.6], [-71.55, -32.0], [-71.65, -33.0], [-71.9, -33.9], [-72.2, -35.0],
  [-70.4, -35.2], [-70.0, -34.2], [-69.8, -33.3], [-70.05, -32.0], [-70.25, -31.0], [-69.95, -30.2], [-69.95, -29.0], [-69.55, -28.0], [-68.6, -27.0],
  [-68.4, -26.0], [-68.55, -24.8], [-67.3, -24.0], [-67.0, -23.0], [-67.85, -22.8], [-68.2, -21.5], [-68.75, -20.5], [-68.5, -19.4], [-69.5, -17.5],
];
