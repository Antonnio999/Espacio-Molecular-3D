// Fase 10B · Genera src/data/mapa_chile_datos.js desde la capa oficial “División regional” de la BCN (Regiones.zip,
// https://www.bcn.cl/siit/mapas_vectoriales). Sin dependencias: lee .shp, .dbf y .prj a mano, pasa a grados WGS84,
// quita islas oceánicas, Antártica e islotes, simplifica los límites sin abrir huecos entre regiones vecinas
// (cada tramo compartido se simplifica una sola vez) y valida con revisarMapa() y revisarCapitales().
// Uso (desde la raíz del repositorio, con el zip ya descomprimido):
//   node tools/mapa_chile_desde_bcn.mjs <carpeta con Regiones.shp> --fecha=AAAA-MM-DD [--salida=src/data/mapa_chile_datos.js]
//        [--min-isla=1000] [--ajuste=0.00001] [--max-silueta=680] [--max-regiones=2300] [--forzar]
import { readFileSync, writeFileSync, readdirSync } from 'node:fs';
import { join } from 'node:path';
import { pathToFileURL } from 'node:url';
import { REGIONES_OFICIALES, CAJA, areaKm2, revisarMapa, revisarCapitales } from '../src/mapa_chile_calc.js';

export const FUENTE_BCN = 'Biblioteca del Congreso Nacional de Chile (BCN), Sistema Integrado de Información Territorial, Mapas vectoriales: División regional (Regiones.zip), https://www.bcn.cl/siit/mapas_vectoriales';
const HORNOS = [-67.29, -55.97]; // cabo de Hornos: su isla se conserva aunque sea chica

// ---------- lectura de archivos ----------
export function leerDbf(buf) {
  const n = buf.readUInt32LE(4), largoCab = buf.readUInt16LE(8), largoReg = buf.readUInt16LE(10), campos = [];
  for (let o = 32; buf[o] !== 0x0d && o < largoCab; o += 32) {
    campos.push({ nombre: buf.toString('latin1', o, o + 11).replace(/\0.*$/, '').trim(), tipo: String.fromCharCode(buf[o + 11]), largo: buf[o + 16] });
  }
  const dec = (b) => { const u = b.toString('utf8'); return u.includes('\uFFFD') ? b.toString('latin1') : u; };
  const filas = [];
  for (let i = 0; i < n; i++) {
    let o = largoCab + i * largoReg;
    if (buf[o] === 0x2a) continue; // borrado
    o++;
    const fila = {};
    for (const c of campos) { const t = dec(buf.subarray(o, o + c.largo)).trim(); fila[c.nombre] = c.tipo === 'N' || c.tipo === 'F' ? (t === '' ? null : Number(t)) : t; o += c.largo; }
    filas.push(fila);
  }
  return { campos, filas };
}
export function leerShp(buf) {
  const tipo = buf.readInt32LE(32), registros = [];
  if (![5, 15, 25].includes(tipo)) throw new Error(`el .shp no es de polígonos (tipo ${tipo})`);
  for (let o = 100; o + 8 <= buf.length;) {
    const largo = buf.readInt32BE(o + 4) * 2, c = o + 8, t = buf.readInt32LE(c);
    const anillos = [];
    if (t !== 0) {
      const np = buf.readInt32LE(c + 36), nPts = buf.readInt32LE(c + 40), partes = [];
      for (let i = 0; i < np; i++) partes.push(buf.readInt32LE(c + 44 + i * 4));
      const p0 = c + 44 + np * 4;
      for (let i = 0; i < np; i++) {
        const fin = i + 1 < np ? partes[i + 1] : nPts, anillo = [];
        for (let k = partes[i]; k < fin; k++) anillo.push([buf.readDoubleLE(p0 + k * 16), buf.readDoubleLE(p0 + k * 16 + 8)]);
        anillos.push(anillo);
      }
    }
    registros.push(anillos);
    o = c + largo;
  }
  return registros;
}
// Transversa de Mercator (fórmulas de Snyder, USGS PP 1395, sección 8), ida y vuelta.
export function tm({ a = 6378137, invf = 298.257223563, lon0 = -69, k0 = 0.9996, fe = 500000, fn = 10000000, lat0 = 0 } = {}) {
  const f = 1 / invf, e2 = f * (2 - f), ep2 = e2 / (1 - e2), r = Math.PI / 180;
  const M = (p) => a * ((1 - e2 / 4 - 3 * e2 ** 2 / 64 - 5 * e2 ** 3 / 256) * p - (3 * e2 / 8 + 3 * e2 ** 2 / 32 + 45 * e2 ** 3 / 1024) * Math.sin(2 * p)
    + (15 * e2 ** 2 / 256 + 45 * e2 ** 3 / 1024) * Math.sin(4 * p) - (35 * e2 ** 3 / 3072) * Math.sin(6 * p));
  const M0 = M(lat0 * r);
  const directa = (lon, lat) => {
    const p = lat * r, N = a / Math.sqrt(1 - e2 * Math.sin(p) ** 2), T = Math.tan(p) ** 2, C = ep2 * Math.cos(p) ** 2, A = (lon - lon0) * r * Math.cos(p);
    const x = k0 * N * (A + (1 - T + C) * A ** 3 / 6 + (5 - 18 * T + T * T + 72 * C - 58 * ep2) * A ** 5 / 120);
    const y = k0 * (M(p) - M0 + N * Math.tan(p) * (A * A / 2 + (5 - T + 9 * C + 4 * C * C) * A ** 4 / 24 + (61 - 58 * T + T * T + 600 * C - 330 * ep2) * A ** 6 / 720));
    return [x + fe, y + fn];
  };
  const inversa = (x, y) => {
    x -= fe; y -= fn;
    const m = M0 + y / k0, mu = m / (a * (1 - e2 / 4 - 3 * e2 ** 2 / 64 - 5 * e2 ** 3 / 256)), e1 = (1 - Math.sqrt(1 - e2)) / (1 + Math.sqrt(1 - e2));
    const p1 = mu + (3 * e1 / 2 - 27 * e1 ** 3 / 32) * Math.sin(2 * mu) + (21 * e1 ** 2 / 16 - 55 * e1 ** 4 / 32) * Math.sin(4 * mu) + (151 * e1 ** 3 / 96) * Math.sin(6 * mu) + (1097 * e1 ** 4 / 512) * Math.sin(8 * mu);
    const C1 = ep2 * Math.cos(p1) ** 2, T1 = Math.tan(p1) ** 2, N1 = a / Math.sqrt(1 - e2 * Math.sin(p1) ** 2), R1 = a * (1 - e2) / (1 - e2 * Math.sin(p1) ** 2) ** 1.5, D = x / (N1 * k0);
    const lat = p1 - (N1 * Math.tan(p1) / R1) * (D * D / 2 - (5 + 3 * T1 + 10 * C1 - 4 * C1 * C1 - 9 * ep2) * D ** 4 / 24 + (61 + 90 * T1 + 298 * C1 + 45 * T1 * T1 - 252 * ep2 - 3 * C1 * C1) * D ** 6 / 720);
    const lon = lon0 * r + (D - (1 + 2 * T1 + C1) * D ** 3 / 6 + (5 - 2 * C1 + 28 * T1 - 3 * C1 * C1 + 8 * ep2 + 24 * T1 * T1) * D ** 5 / 120) / Math.cos(p1);
    return [lon / r, lat / r];
  };
  return { directa, inversa };
}
// .prj → función (x, y) → [lon, lat]. Acepta coordenadas geográficas, Web Mercator (la de la BCN) o Transversa de Mercator (UTM 18S, 19S, etc.).
export function leerPrj(texto) {
  const t = (texto || '').replace(/\s+/g, ' ');
  if (!/PROJCS/i.test(t)) { if (/GEOGCS/i.test(t)) return (x, y) => [x, y]; throw new Error('el .prj no dice la proyección'); }
  // Web Mercator (EPSG:3857, “Mercator_Auxiliary_Sphere”): es la proyección de la capa “División regional” de la BCN (revisado el 18-12-2026).
  if (/Mercator_Auxiliary_Sphere|Popular_Visualisation|Pseudo_Mercator|Web_Mercator/i.test(t) && !/Transverse_Mercator/i.test(t)) {
    const R = 6378137, g = 180 / Math.PI;
    return (x, y) => [(x / R) * g, (2 * Math.atan(Math.exp(y / R)) - Math.PI / 2) * g];
  }
  if (!/Transverse_Mercator/i.test(t)) throw new Error(`proyección no soportada: ${t.slice(0, 80)}…`);
  const par = (n, def) => { const m = t.match(new RegExp(`PARAMETER\\[\\s*"${n}"\\s*,\\s*(-?[\\d.eE+-]+)`, 'i')); return m ? Number(m[1]) : def; };
  const esf = t.match(/SPHEROID\[\s*"[^"]*"\s*,\s*([\d.]+)\s*,\s*([\d.]+)/i);
  const unidad = t.match(/UNIT\[\s*"[^"]*"\s*,\s*([\d.]+)\s*\]\s*\]\s*$/i);
  const u = unidad ? Number(unidad[1]) : 1;
  const { inversa } = tm({ a: esf ? Number(esf[1]) : 6378137, invf: esf ? Number(esf[2]) : 298.257223563, lon0: par('central_meridian', -69), k0: par('scale_factor', 0.9996), fe: par('false_easting', 500000), fn: par('false_northing', 10000000), lat0: par('latitude_of_origin', 0) });
  return (x, y) => inversa(x * u, y * u);
}

// ---------- nombres ----------
export const normalizar = (s) => String(s || '').normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().replace(/[^a-z]/g, '');
const codigoDeNombre = (s) => { const n = normalizar(s); const r = REGIONES_OFICIALES.find((o) => n.includes(o.clave) || (o.clave === 'aysen' && n.includes('aisen'))); return r ? r.codigo : null; };
// Elige el campo de texto que mejor calza con los nombres oficiales; si ninguno sirve, un campo numérico con códigos 1 a 16.
export function codigosDe(dbf) {
  let mejor = null;
  for (const c of dbf.campos.filter((c) => c.tipo === 'C')) {
    const cods = dbf.filas.map((f) => codigoDeNombre(f[c.nombre]));
    const distintos = new Set(cods.filter((x) => x !== null)).size;
    if (!mejor || distintos > mejor.distintos) mejor = { campo: c.nombre, cods, distintos };
  }
  if (mejor && mejor.distintos === REGIONES_OFICIALES.length) return mejor;
  for (const c of dbf.campos.filter((c) => c.tipo === 'N')) {
    const cods = dbf.filas.map((f) => (REGIONES_OFICIALES.some((o) => o.codigo === f[c.nombre]) ? f[c.nombre] : null));
    if (new Set(cods.filter((x) => x !== null)).size === REGIONES_OFICIALES.length) return { campo: c.nombre, cods, distintos: 16 };
  }
  throw new Error(`no se reconocen las 16 regiones en el .dbf (mejor campo: ${mejor ? `${mejor.campo}, ${mejor.distintos}` : 'ninguno'})`);
}

// ---------- simplificación con topología ----------
function douglas(pts, eps, minInterior = 0) {
  if (pts.length <= 2) return pts.slice();
  const c = Math.cos(((pts[0][1] + pts[pts.length - 1][1]) / 2) * Math.PI / 180);
  const d = (p, a, b) => { const ax = a[0] * c, bx = b[0] * c, px = p[0] * c, dx = bx - ax, dy = b[1] - a[1], L = dx * dx + dy * dy, t = L ? Math.max(0, Math.min(1, ((px - ax) * dx + (p[1] - a[1]) * dy) / L)) : 0; return Math.hypot(px - ax - t * dx, p[1] - a[1] - t * dy); };
  const guarda = new Uint8Array(pts.length); guarda[0] = guarda[pts.length - 1] = 1;
  const pila = [[0, pts.length - 1]];
  let primero = true;
  while (pila.length) {
    const [i, j] = pila.pop();
    let m = -1, im = -1;
    for (let k = i + 1; k < j; k++) { const x = d(pts[k], pts[i], pts[j]); if (x > m) { m = x; im = k; } }
    if (im > 0 && (m > eps || (primero && minInterior > 0))) { guarda[im] = 1; pila.push([i, im], [im, j]); }
    primero = false;
  }
  return pts.filter((_, k) => guarda[k]);
}
function simplificarArco(arco, eps) {
  const p = arco.pts;
  if (!arco.cerrado) return douglas(p, eps, arco.minimo ? 1 : 0);
  // arco cerrado (isla o anillo sin vecinos): se parte en el punto más lejano del inicio y se asegura un triángulo
  const c = Math.cos(p[0][1] * Math.PI / 180), dist = (a, b) => Math.hypot((a[0] - b[0]) * c, a[1] - b[1]);
  let lejos = 1;
  for (let k = 1; k < p.length; k++) if (dist(p[k], p[0]) > dist(p[lejos], p[0])) lejos = k;
  const ida = douglas(p.slice(0, lejos + 1), eps, 1), vuelta = douglas([...p.slice(lejos), p[0]], eps, 1);
  return [...ida, ...vuelta.slice(1, -1)];
}

export function construir(registros, { codigos, aProyeccion = (x, y) => [x, y], minIsla = 1000, ajuste = 1e-5, maxSilueta = 680, maxRegiones = 2300, fuente = FUENTE_BCN } = {}) {
  const informe = { descartados: [], sinRegion: 0 };
  // 1. anillos en grados, sin el punto repetido de cierre; fuera islas oceánicas, Antártica e islotes
  const anillos = [];
  registros.forEach((reg, ir) => {
    const cod = codigos[ir];
    const rs = reg.map((a) => { const g = a.map(([x, y]) => aProyeccion(x, y)); if (g.length > 1 && g[0][0] === g[g.length - 1][0] && g[0][1] === g[g.length - 1][1]) g.pop(); return g; }).filter((g) => g.length >= 3);
    const exteriores = rs.filter((g) => areaKm2(g) < 0); // en .shp el anillo exterior va en sentido horario
    const usar = exteriores.length ? exteriores : rs;
    rs.filter((g) => !usar.includes(g)).forEach((g) => informe.descartados.push(`región ${cod}: hueco interior o anillo sin área (${g.length} puntos)`));
    if (cod === null) informe.sinRegion++;
    const enCaja = usar.filter((g) => g.every(([lon, lat]) => lon >= CAJA.lon0 && lon <= CAJA.lon1 && lat >= CAJA.lat0 && lat <= CAJA.lat1));
    usar.filter((g) => !enCaja.includes(g)).forEach(() => informe.descartados.push(`región ${cod}: anillo fuera de Chile continental (isla oceánica o Antártica)`));
    const mayor = enCaja.reduce((m, g) => (!m || Math.abs(areaKm2(g)) > Math.abs(areaKm2(m)) ? g : m), null);
    for (const g of enCaja) {
      const bb = [Math.min(...g.map((p) => p[0])), Math.max(...g.map((p) => p[0])), Math.min(...g.map((p) => p[1])), Math.max(...g.map((p) => p[1]))];
      const hornos = HORNOS[0] >= bb[0] && HORNOS[0] <= bb[1] && HORNOS[1] >= bb[2] && HORNOS[1] <= bb[3];
      if (g !== mayor && !hornos && Math.abs(areaKm2(g)) < minIsla) { informe.descartados.push(`región ${cod}: islote de ${Math.round(Math.abs(areaKm2(g)))} km²`); continue; }
      anillos.push({ cod, g });
    }
  });
  // 2. vértices compartidos por clave (ajuste en grados) y tramos con la lista de anillos que los usan
  const clave = ([lon, lat]) => `${Math.round(lon / ajuste)}|${Math.round(lat / ajuste)}`;
  const coord = new Map();
  for (const a of anillos) {
    const ks = [];
    for (const p of a.g) { const k = clave(p); if (!coord.has(k)) coord.set(k, p); if (ks[ks.length - 1] !== k) ks.push(k); }
    while (ks.length > 1 && ks[0] === ks[ks.length - 1]) ks.pop();
    a.ks = ks;
  }
  const usos = new Map(), tramo = (x, y) => (x < y ? `${x}>${y}` : `${y}>${x}`);
  anillos.forEach((a, i) => a.ks.forEach((k, j) => { const t = tramo(k, a.ks[(j + 1) % a.ks.length]); if (!usos.has(t)) usos.set(t, new Set()); usos.get(t).add(i); }));
  const firma = (a, j) => [...usos.get(tramo(a.ks[j], a.ks[(j + 1) % a.ks.length]))].sort((x, y) => x - y).join(',');
  // 3. arcos: se corta donde cambia la lista de anillos vecinos; cada arco compartido se guarda una sola vez
  const arcos = new Map();
  const guardar = (ks, cerrado, veces) => {
    let ida = ks, vuelta = cerrado ? [ks[0], ...ks.slice(1).reverse()] : [...ks].reverse();
    const inv = vuelta.join(' ') < ida.join(' ');
    const id = (inv ? vuelta : ida).join(' ');
    if (!arcos.has(id)) arcos.set(id, { ks: inv ? vuelta : ida, cerrado, veces });
    return { id, inv };
  };
  for (const a of anillos) {
    const n = a.ks.length, f = a.ks.map((_, j) => firma(a, j));
    const cortes = [];
    for (let j = 0; j < n; j++) if (f[(j - 1 + n) % n] !== f[j]) cortes.push(j);
    a.arcos = [];
    if (!cortes.length) {
      let m = 0; a.ks.forEach((k, j) => { if (k < a.ks[m]) m = j; });
      const rot = [...a.ks.slice(m), ...a.ks.slice(0, m)];
      a.arcos.push(guardar(rot, true, f[0].split(',').length));
    } else {
      for (let c = 0; c < cortes.length; c++) {
        const i0 = cortes[c], i1 = cortes[(c + 1) % cortes.length], ks = [];
        for (let j = i0; ; j = (j + 1) % n) { ks.push(a.ks[j]); if (j === i1 && ks.length > 1) break; if (ks.length > n + 1) break; }
        a.arcos.push(guardar(ks, false, f[i0].split(',').length));
      }
    }
  }
  for (const arco of arcos.values()) arco.pts = arco.ks.map((k) => coord.get(k));
  // 4. simplificar: la tolerancia más fina que cumple los dos presupuestos de puntos
  const armar = (eps) => {
    for (const arco of arcos.values()) arco.s = simplificarArco(arco, eps);
    const anillo = (a) => { const out = []; for (const { id, inv } of a.arcos) { const s = arcos.get(id).s, p = inv ? [...s].reverse() : s; out.push(...(arcos.get(id).cerrado ? p : p.slice(0, -1))); } return out; };
    let degenerado = false;
    const regiones = REGIONES_OFICIALES.map((o) => ({ codigo: o.codigo, nombre: o.nombre, anillos: anillos.filter((a) => a.cod === o.codigo).map((a) => { const r = anillo(a); if (r.length < 3) { degenerado = true; a.arcos.forEach(({ id }) => { arcos.get(id).minimo = true; }); } return r; }) }));
    // silueta: arcos usados por un solo anillo (costa y frontera), encadenados en el sentido de su anillo
    const sueltos = [];
    for (const a of anillos) for (const { id, inv } of a.arcos) { const arco = arcos.get(id); if (arco.veces === 1) { const p = inv ? [...arco.s].reverse() : arco.s; sueltos.push({ p, ini: clave(p[0]), fin: clave(p[p.length - 1]), cerrado: arco.cerrado }); } }
    const silueta = [], porIni = new Map();
    for (const s of sueltos) if (!s.cerrado) { if (!porIni.has(s.ini)) porIni.set(s.ini, []); porIni.get(s.ini).push(s); }
    for (const s of sueltos) if (s.cerrado) silueta.push(s.p.slice());
    const usado = new Set();
    for (const s of sueltos) {
      if (s.cerrado || usado.has(s)) continue;
      const r = []; let x = s;
      while (x && !usado.has(x)) { usado.add(x); r.push(...x.p.slice(0, -1)); x = (porIni.get(x.fin) || []).find((y) => !usado.has(y)); }
      if (r.length >= 3) silueta.push(r);
    }
    const n = (rs) => rs.reduce((t, r) => t + r.length, 0);
    return { silueta, regiones, nSil: n(silueta), nReg: regiones.reduce((t, r) => t + n(r.anillos), 0), degenerado };
  };
  let lo = 1e-4, hi = 0.6, mejor = null;
  for (let it = 0; it < 28; it++) {
    const eps = Math.sqrt(lo * hi);
    let r = armar(eps); if (r.degenerado) r = armar(eps);
    if (r.nSil <= maxSilueta && r.nReg <= maxRegiones && !r.degenerado) { mejor = { ...r, eps }; hi = eps; } else lo = eps;
  }
  if (!mejor) throw new Error('no se logró cumplir el presupuesto de puntos');
  const red = (p) => [Math.round(p[0] * 1e4) / 1e4, Math.round(p[1] * 1e4) / 1e4];
  const datos = {
    fuente: `${fuente}. Simplificado con tools/mapa_chile_desde_bcn.mjs (tolerancia ${mejor.eps.toFixed(4)}°, islas de menos de ${minIsla} km² fuera, sin islas oceánicas ni territorio antártico).`,
    silueta: mejor.silueta.map((r) => r.map(red)),
    regiones: mejor.regiones.map((r) => ({ ...r, anillos: r.anillos.map((a) => a.map(red)) })),
  };
  return { datos, informe: { ...informe, eps: mejor.eps, nSil: mejor.nSil, nReg: mejor.nReg, arcos: arcos.size } };
}

export function escribirModulo(datos) {
  // Un anillo por línea, para que el archivo se pueda revisar y comparar en git.
  const anillo = (a) => '    ' + JSON.stringify(a);
  const sil = datos.silueta.map(anillo).join(',\n');
  const reg = datos.regiones.map((r) => `    { codigo: ${r.codigo}, nombre: ${JSON.stringify(r.nombre)}, anillos: [\n${r.anillos.map((a) => '  ' + anillo(a)).join(',\n')}\n    ] }`).join(',\n');
  return `// Generado por tools/mapa_chile_desde_bcn.mjs. No editar a mano: volver a generar desde la capa de la BCN.\n// Fuente: ${datos.fuente}\nexport default {\n  fuente: ${JSON.stringify(datos.fuente)},\n  silueta: [\n${sil}\n  ],\n  regiones: [\n${reg}\n  ],\n};\n`;
}

// ---------- uso por línea de comandos ----------
if (import.meta.url === pathToFileURL(process.argv[1] || '').href) {
  const args = Object.fromEntries(process.argv.slice(3).map((a) => { const [k, v] = a.replace(/^--/, '').split('='); return [k, v ?? true]; }));
  const carpeta = process.argv[2];
  if (!carpeta || !args.fecha) { console.error('Uso: node tools/mapa_chile_desde_bcn.mjs <carpeta con Regiones.shp> --fecha=AAAA-MM-DD'); process.exit(2); }
  const base = readdirSync(carpeta).find((f) => /\.shp$/i.test(f));
  if (!base) { console.error('No hay .shp en la carpeta'); process.exit(2); }
  const raiz = join(carpeta, base.replace(/\.shp$/i, ''));
  const leer = (ext) => readFileSync(readdirSync(carpeta).map((f) => join(carpeta, f)).find((f) => f.toLowerCase() === `${raiz}.${ext}`.toLowerCase()));
  const dbf = leerDbf(leer('dbf')), { campo, cods } = codigosDe(dbf);
  console.log(`Campo de nombres: ${campo}. Registros: ${dbf.filas.length}.`);
  dbf.filas.forEach((f, i) => { if (cods[i] === null) console.log(`  sin región (va a la silueta, no a las regiones): ${JSON.stringify(f)}`); });
  const { datos, informe } = construir(leerShp(leer('shp')), {
    codigos: cods, aProyeccion: leerPrj(leer('prj').toString('latin1')),
    minIsla: Number(args['min-isla'] || 1000), ajuste: Number(args.ajuste || 1e-5), maxSilueta: Number(args['max-silueta'] || 680), maxRegiones: Number(args['max-regiones'] || 2300),
    fuente: `${FUENTE_BCN} (descargado el ${args.fecha})`,
  });
  informe.descartados.forEach((d) => console.log(`  descartado: ${d}`));
  console.log(`Tolerancia ${informe.eps.toFixed(4)}°: silueta ${informe.nSil} puntos en ${datos.silueta.length} anillos; regiones ${informe.nReg} puntos; ${informe.arcos} tramos.`);
  datos.regiones.forEach((r) => console.log(`  ${String(r.codigo).padStart(2)} ${r.nombre}: ${r.anillos.length} anillos, ${Math.round(r.anillos.reduce((s, a) => s + Math.abs(areaKm2(a)), 0)).toLocaleString('es-CL')} km²`));
  const errores = [...revisarMapa(datos), ...revisarCapitales(datos)];
  errores.forEach((e) => console.log(`  ERROR: ${e}`));
  const salida = args.salida || 'src/data/mapa_chile_datos.js';
  if (errores.length && !args.forzar) { console.log('No se escribió el archivo. Revisa los errores (o usa --forzar para inspeccionar).'); process.exit(1); }
  writeFileSync(salida, escribirModulo(datos));
  console.log(`Escrito ${salida} (${(Buffer.byteLength(escribirModulo(datos)) / 1024).toFixed(1)} KB).`);
}
