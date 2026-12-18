// Fase 10B · Revisión y uso de los datos del mapa de Chile (Recursos de Chile). Los datos viven en src/data/mapa_chile_datos.js
// y los genera tools/mapa_chile_desde_bcn.mjs a partir de la capa oficial de regiones de la BCN.
// datos = {
//   fuente: 'texto con la fuente oficial, la fecha de descarga y la tolerancia de simplificación',
//   silueta: [anillo, ...]            // contorno de Chile continental (continente + islas costeras grandes), sin islas oceánicas ni Antártica
//   regiones: [{ codigo, nombre, anillos: [anillo, ...] }, ...]   // 16 regiones, de norte a sur
// }
// anillo = [[lon, lat], ...] abierto (el último punto no repite el primero), en grados WGS84.
export const CAJA = { lon0: -76.5, lon1: -66.0, lat0: -56.6, lat1: -17.3 };
export const MAX_SILUETA = 700, MAX_REGIONES = 2400;
// Orden oficial de norte a sur (código CUT de la región, nombre corto y clave para reconocer el nombre en la capa de la BCN).
export const REGIONES_OFICIALES = [
  { codigo: 15, nombre: 'Arica y Parinacota', clave: 'arica' },
  { codigo: 1, nombre: 'Tarapacá', clave: 'tarapaca' },
  { codigo: 2, nombre: 'Antofagasta', clave: 'antofagasta' },
  { codigo: 3, nombre: 'Atacama', clave: 'atacama' },
  { codigo: 4, nombre: 'Coquimbo', clave: 'coquimbo' },
  { codigo: 5, nombre: 'Valparaíso', clave: 'valparaiso' },
  { codigo: 13, nombre: 'Metropolitana de Santiago', clave: 'metropolitana' },
  { codigo: 6, nombre: "Libertador General Bernardo O'Higgins", clave: 'higgins' },
  { codigo: 7, nombre: 'Maule', clave: 'maule' },
  { codigo: 16, nombre: 'Ñuble', clave: 'nuble' },
  { codigo: 8, nombre: 'Biobío', clave: 'biobio' },
  { codigo: 9, nombre: 'La Araucanía', clave: 'araucania' },
  { codigo: 14, nombre: 'Los Ríos', clave: 'losrios' },
  { codigo: 10, nombre: 'Los Lagos', clave: 'loslagos' },
  { codigo: 11, nombre: 'Aysén del General Carlos Ibáñez del Campo', clave: 'aysen' },
  { codigo: 12, nombre: 'Magallanes y de la Antártica Chilena', clave: 'magallanes' },
];
export const REGIONES = REGIONES_OFICIALES.length;
// Capitales regionales como puntos de control (no son datos del mapa): cada una tiene que caer en su región, o a menos de
// 0,2° de ella si está en la costa y la simplificación recortó la orilla. Coordenadas aproximadas (±0,05°).
export const CAPITALES = [
  ['Arica', -70.31, -18.48, 15], ['Iquique', -70.15, -20.22, 1], ['Antofagasta', -70.40, -23.65, 2], ['Copiapó', -70.33, -27.37, 3],
  ['La Serena', -71.25, -29.90, 4], ['Valparaíso', -71.62, -33.05, 5], ['Santiago', -70.65, -33.45, 13], ['Rancagua', -70.74, -34.17, 6],
  ['Talca', -71.66, -35.43, 7], ['Chillán', -72.10, -36.61, 16], ['Concepción', -73.05, -36.83, 8], ['Temuco', -72.59, -38.74, 9],
  ['Valdivia', -73.24, -39.81, 14], ['Puerto Montt', -72.94, -41.47, 10], ['Coyhaique', -72.07, -45.57, 11], ['Punta Arenas', -70.91, -53.16, 12],
];

const enCaja = ([lon, lat]) => lon >= CAJA.lon0 && lon <= CAJA.lon1 && lat >= CAJA.lat0 && lat <= CAJA.lat1;
// Área en km² con el signo de la orientación (positiva en sentido antihorario), en proyección sinusoidal de áreas iguales.
export function areaKm2(anillo) {
  // Proyección sinusoidal (de áreas iguales): x = lon·cos(lat), y = lat, cada vértice con su propia latitud.
  // (La versión anterior usaba el coseno medio de cada lado y subestimaba el área más de un 20 % en el sur.)
  const k = Math.PI / 180, R = 6371.0088;
  const pr = anillo.map(([lon, lat]) => [lon * k * Math.cos(lat * k) * R, lat * k * R]);
  let s = 0;
  for (let i = 0; i < pr.length; i++) {
    const [x1, y1] = pr[i], [x2, y2] = pr[(i + 1) % pr.length];
    s += x1 * y2 - x2 * y1;
  }
  return s / 2;
}
const centroideLat = (anillos) => {
  let a = 0, y = 0;
  for (const r of anillos) { const ar = Math.abs(areaKm2(r)); a += ar; y += ar * (r.reduce((s, p) => s + p[1], 0) / r.length); }
  return a ? y / a : NaN;
};
export function dentroDe(anillo, lon, lat) {
  let d = false;
  for (let i = 0, j = anillo.length - 1; i < anillo.length; j = i++) {
    const [xi, yi] = anillo[i], [xj, yj] = anillo[j];
    if ((yi > lat) !== (yj > lat) && lon < ((xj - xi) * (lat - yi)) / (yj - yi) + xi) d = !d;
  }
  return d;
}
function distSeg(p, a, b) {
  const c = Math.cos(p[1] * Math.PI / 180), px = p[0] * c, ax = a[0] * c, bx = b[0] * c;
  const dx = bx - ax, dy = b[1] - a[1], L = dx * dx + dy * dy;
  const t = L ? Math.max(0, Math.min(1, ((px - ax) * dx + (p[1] - a[1]) * dy) / L)) : 0;
  return Math.hypot(px - (ax + t * dx), p[1] - (a[1] + t * dy));
}
const distAnillo = (p, anillo) => Math.min(...anillo.map((a, i) => distSeg(p, a, anillo[(i + 1) % anillo.length])));
// Código de la región que contiene el punto (o la más cercana a menos de tol grados). null si no hay ninguna.
export function ubicar(d, lon, lat, tol = 0.2) {
  for (const r of d.regiones) if (r.anillos.some((a) => dentroDe(a, lon, lat))) return r.codigo;
  let mejor = null, dm = tol;
  for (const r of d.regiones) for (const a of r.anillos) { const x = distAnillo([lon, lat], a); if (x <= dm) { dm = x; mejor = r.codigo; } }
  return mejor;
}
// Longitud más al oeste en que la silueta corta el paralelo `lat` (la costa a esa latitud).
function costaOeste(silueta, lat) {
  let m = Infinity;
  for (const r of silueta) for (let i = 0; i < r.length; i++) {
    const [x1, y1] = r[i], [x2, y2] = r[(i + 1) % r.length];
    if ((y1 > lat) !== (y2 > lat)) m = Math.min(m, x1 + ((lat - y1) * (x2 - x1)) / (y2 - y1));
  }
  return m;
}

export function revisarMapa(d) {
  const err = [];
  if (!d) return ['sin datos'];
  if (!d.fuente || d.fuente.length < 10) err.push('falta la fuente de los datos');
  const sil = Array.isArray(d.silueta) ? d.silueta : [];
  const nSil = sil.reduce((s, r) => s + (Array.isArray(r) ? r.length : 0), 0);
  if (!sil.length || sil.some((r) => !Array.isArray(r) || r.length < 3)) err.push('silueta vacía o con anillos de menos de 3 puntos');
  else {
    if (nSil < 40) err.push('silueta con menos de 40 puntos');
    if (nSil > MAX_SILUETA) err.push(`silueta con más de ${MAX_SILUETA} puntos (peso)`);
    const fuera = sil.flat().find((p) => !enCaja(p));
    if (fuera) err.push(`punto fuera de Chile continental: ${fuera[0]}, ${fuera[1]}`);
    const lats = sil.flat().map((p) => p[1]);
    if (Math.max(...lats) < -18.0) err.push('la silueta no llega a Arica');
    if (Math.min(...lats) > -55.0) err.push('la silueta no llega al extremo sur');
    const mayor = sil.reduce((m, r) => (Math.abs(areaKm2(r)) > Math.abs(areaKm2(m)) ? r : m), sil[0]).map((q) => q[1]);
    if (Math.max(...mayor) < -18.0 || Math.min(...mayor) > -53.0) err.push('la silueta continental viene cortada: el continente no va de Arica al estrecho de Magallanes en un solo contorno');
  }
  const reg = Array.isArray(d.regiones) ? d.regiones : [];
  if (reg.length !== REGIONES) err.push(`se esperan ${REGIONES} regiones y hay ${reg.length}`);
  else {
    reg.forEach((r, i) => {
      if (r.codigo !== REGIONES_OFICIALES[i].codigo) err.push(`región ${i + 1} fuera de orden: código ${r.codigo} en vez de ${REGIONES_OFICIALES[i].codigo}`);
      if (!Array.isArray(r.anillos) || !r.anillos.length || r.anillos.some((a) => a.length < 3)) err.push(`región ${r.codigo} sin anillos válidos`);
      else if (r.anillos.flat().some((p) => !enCaja(p))) err.push(`región ${r.codigo} con puntos fuera de Chile continental`);
    });
    const nReg = reg.reduce((s, r) => s + (r.anillos || []).reduce((t, a) => t + a.length, 0), 0);
    if (nReg > MAX_REGIONES) err.push(`regiones con más de ${MAX_REGIONES} puntos (peso)`);
    if (!err.length) {
      const c = reg.map((r) => centroideLat(r.anillos));
      for (let i = 1; i < c.length; i++) if (!(c[i] < c[i - 1])) { err.push(`regiones fuera de orden norte a sur en ${REGIONES_OFICIALES[i].nombre}`); break; }
      const aSil = sil.reduce((s, r) => s + Math.abs(areaKm2(r)), 0), aReg = reg.reduce((s, r) => s + r.anillos.reduce((t, a) => t + Math.abs(areaKm2(a)), 0), 0);
      if (Math.abs(aReg - aSil) / aSil > 0.03) err.push(`las regiones suman ${Math.round(aReg)} km² y la silueta ${Math.round(aSil)} km² (diferencia mayor al 3 %)`);
      const rm = reg.find((r) => r.codigo === 13);
      const costera = rm.anillos.flat().find(([lon, lat]) => lon - costaOeste(sil, lat) < 0.02);
      if (costera) err.push(`la Región Metropolitana toca la costa en ${costera[0]}, ${costera[1]} (debe ser interior)`);
    }
  }
  return err;
}
// Cada capital tiene que caer en su región. Se usa al generar los datos (no en la app).
export function revisarCapitales(d, lista = CAPITALES) {
  return lista.filter(([, lon, lat, cod]) => ubicar(d, lon, lat) !== cod).map(([n, lon, lat, cod]) => `${n} cae en la región ${ubicar(d, lon, lat)} y no en la ${cod}`);
}
// lon/lat → coordenadas de la escena, con escala que llena el alto disponible (h unidades) en vez de MX y S fijos.
export function proyector(h, centroLon = -71) {
  const k = h / (CAJA.lat1 - CAJA.lat0);
  return (lon, lat) => [(lon - centroLon) * k * Math.cos(30 * Math.PI / 180), (lat - (CAJA.lat0 + CAJA.lat1) / 2) * k];
}
