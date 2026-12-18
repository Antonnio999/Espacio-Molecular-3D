// Fase 10B · pruebas del mapa de Chile: validador (revisarMapa) y conversor desde la capa de la BCN, con una capa
// sintética escrita aquí mismo en .shp, .dbf y .prj (UTM 19S), para no depender de la descarga.
import assert from 'node:assert/strict';
import { revisarMapa, revisarCapitales, ubicar, proyector, areaKm2, CAJA, REGIONES_OFICIALES } from '../../src/mapa_chile_calc.js';
import { tm, leerShp, leerDbf, leerPrj, codigosDe, construir, escribirModulo } from '../mapa_chile_desde_bcn.mjs';
let n = 0; const ok = (c, m) => { assert.ok(c, m); n++; };

// ---------- capa sintética con forma parecida a Chile (no son datos reales) ----------
const r2 = (x) => Math.round(x * 100) / 100;
const costa = (lat) => -71.2 + 1.6 * Math.sin((lat + 17) * 0.09) - 0.3 * Math.max(0, -lat - 40) / 5 + 0.06 * Math.sin(lat * 9);
const este = (lat) => costa(lat) + 2.4 + 0.15 * Math.cos(lat * 3);
const lats = (a, b) => { const out = []; const paso = a > b ? -0.05 : 0.05; for (let x = a; paso < 0 ? x >= b - 1e-9 : x <= b + 1e-9; x = r2(x + paso)) out.push(r2(x)); return out; };
const seg = (p, q, k = Math.max(1, Math.ceil(Math.hypot(q[0] - p[0], q[1] - p[1]) / 0.05))) => Array.from({ length: k + 1 }, (_, i) => [p[0] + (q[0] - p[0]) * i / k, p[1] + (q[1] - p[1]) * i / k]);
const C = (lat) => [costa(lat), lat], E = (lat) => [este(lat), lat];
const oeste = (a, b) => lats(a, b).map(C), ladoEste = (a, b) => lats(a, b).map(E);
// recorrido sin puntos repetidos en las uniones
const unir = (...tramos) => { const out = []; for (const t of tramos) for (const p of t) { const u = out[out.length - 1]; if (!u || u[0] !== p[0] || u[1] !== p[1]) out.push(p); } const u = out[out.length - 1]; if (u[0] === out[0][0] && u[1] === out[0][1]) out.pop(); return out; };
const franja = (a, b) => unir(seg(E(a), C(a)), oeste(a, b), seg(C(b), E(b)), ladoEste(b, a)); // norte a, sur b; sentido antihorario visto con norte arriba
const L = r2(Math.max(...lats(-33.2, -34.6).map(costa)) + 0.8);
const LIM = [-17.5, -19, -21.5, -26, -29, -32, null, -34, -35.5, -36.5, -37.5, -38.5, -40, -41, -44, -49, -55.5];
const poligonos = {};
REGIONES_OFICIALES.forEach((o, i) => {
  if (o.codigo === 5 || o.codigo === 13 || o.codigo === 6) return;
  poligonos[o.codigo] = [franja(LIM[i], LIM[i + 1])]; // LIM[6] es null: Valparaíso, Metropolitana y O'Higgins se arman aparte
});
poligonos[5] = [unir(seg(E(-32), C(-32)), oeste(-32, -34), seg(C(-34), [L, -34]), seg([L, -34], [L, -33.2]), seg([L, -33.2], E(-33.2)), ladoEste(-33.2, -32))];
poligonos[13] = [unir(seg([L, -33.2], [L, -34.6]), seg([L, -34.6], E(-34.6)), ladoEste(-34.6, -33.2), seg(E(-33.2), [L, -33.2]))];
poligonos[6] = [unir(seg([L, -34], C(-34)), oeste(-34, -35.5), seg(C(-35.5), E(-35.5)), ladoEste(-35.5, -34.6), seg(E(-34.6), [L, -34.6]), seg([L, -34.6], [L, -34]))];
const cuadro = (lon, lat, dx, dy) => [[lon, lat], [lon, lat - dy], [lon + dx, lat - dy], [lon + dx, lat]]; // antihorario
poligonos[5].push(cuadro(-78.9, -33.6, 0.2, 0.1));                       // isla oceánica (como Juan Fernández): fuera
poligonos[10].push(cuadro(costa(-42) - 1.5, -42, 1.0, 1.1));             // isla grande (como Chiloé): queda
poligonos[10].push(cuadro(costa(-43) - 0.9, -43.2, 0.1, 0.1));           // islote: fuera
poligonos[12].push(cuadro(-67.33, -55.93, 0.08, 0.08));                  // isla del cabo de Hornos: queda aunque sea chica
const sinRegion = [cuadro(este(-48.2), -48.0, 0.3, 0.3)];               // registro sin región (como una zona sin demarcar)

// .shp (UTM 19S, anillos exteriores en sentido horario como manda el formato), .dbf en latin1 y .prj
const PRJ = 'PROJCS["WGS_1984_UTM_Zone_19S",GEOGCS["GCS_WGS_1984",DATUM["D_WGS_1984",SPHEROID["WGS_1984",6378137.0,298.257223563]],PRIMEM["Greenwich",0.0],UNIT["Degree",0.0174532925199433]],PROJECTION["Transverse_Mercator"],PARAMETER["False_Easting",500000.0],PARAMETER["False_Northing",10000000.0],PARAMETER["Central_Meridian",-69.0],PARAMETER["Scale_Factor",0.9996],PARAMETER["Latitude_Of_Origin",0.0],UNIT["Meter",1.0]]';
const utm = tm({ lon0: -69 });
const registros = [...REGIONES_OFICIALES.map((o) => ({ nombre: `Región de ${o.nombre}`, anillos: poligonos[o.codigo] })), { nombre: 'Zona sin demarcar', anillos: sinRegion }];
function shp(regs) {
  const cuerpos = regs.map((r) => {
    const an = r.anillos.map((a) => { const h = [...a].reverse().map(([lon, lat]) => utm.directa(lon, lat)); h.push(h[0]); return h; });
    const np = an.length, nPts = an.reduce((s, a) => s + a.length, 0), b = Buffer.alloc(44 + np * 4 + nPts * 16);
    b.writeInt32LE(5, 0); b.writeInt32LE(np, 36); b.writeInt32LE(nPts, 40);
    let k = 0; an.forEach((a, i) => { b.writeInt32LE(k, 44 + i * 4); k += a.length; });
    an.flat().forEach(([x, y], i) => { b.writeDoubleLE(x, 44 + np * 4 + i * 16); b.writeDoubleLE(y, 44 + np * 4 + i * 16 + 8); });
    return b;
  });
  const cab = Buffer.alloc(100); cab.writeInt32LE(5, 32);
  return Buffer.concat([cab, ...cuerpos.flatMap((c, i) => { const h = Buffer.alloc(8); h.writeInt32BE(i + 1, 0); h.writeInt32BE(c.length / 2, 4); return [h, c]; })]);
}
function dbf(nombres) {
  const largo = 60, cab = Buffer.alloc(32 + 32 + 1); cab[0] = 3; cab.writeUInt32LE(nombres.length, 4); cab.writeUInt16LE(65, 8); cab.writeUInt16LE(largo + 1, 10);
  cab.write('NOM_REG', 32, 'latin1'); cab[43] = 'C'.charCodeAt(0); cab[48] = largo; cab[64] = 0x0d;
  return Buffer.concat([cab, ...nombres.map((s) => { const b = Buffer.alloc(largo + 1, 0x20); b.write(s, 1, 'latin1'); return b; })]);
}
const SHP = shp(registros), DBF = dbf(registros.map((r) => r.nombre));

// ---------- conversor ----------
const ida = utm.directa(-73.1, -40.2), vuelta = utm.inversa(...ida);
ok(Math.abs(vuelta[0] + 73.1) < 1e-7 && Math.abs(vuelta[1] + 40.2) < 1e-7, 'UTM 19S ida y vuelta');
const aProyeccion = leerPrj(PRJ);
const p = aProyeccion(...utm.directa(-70.65, -33.45));
ok(Math.abs(p[0] + 70.65) < 1e-7 && Math.abs(p[1] + 33.45) < 1e-7, 'el .prj de UTM 19S se lee bien');
ok(leerPrj('GEOGCS["GCS_WGS_1984"]')(-70, -30).join() === '-70,-30', 'coordenadas geográficas pasan igual');
{ // el .prj real de la capa de la BCN (Web Mercator); Santiago (-70,65; -33,45) en metros EPSG:3857
  const web = leerPrj('PROJCS["WGS_1984_Web_Mercator_Auxiliary_Sphere",GEOGCS["GCS_WGS_1984",DATUM["D_WGS_1984",SPHEROID["WGS_1984",6378137.0,298.257223563]],PRIMEM["Greenwich",0.0],UNIT["Degree",0.0174532925199433]],PROJECTION["Mercator_Auxiliary_Sphere"],PARAMETER["False_Easting",0.0],PARAMETER["False_Northing",0.0],PARAMETER["Central_Meridian",0.0],PARAMETER["Standard_Parallel_1",0.0],PARAMETER["Auxiliary_Sphere_Type",0.0],UNIT["Meter",1.0]]');
  const [lo, la] = web(-7864722.0, -3955187.4);
  ok(Math.abs(lo + 70.65) < 1e-4 && Math.abs(la + 33.45) < 1e-4, 'el .prj de la BCN (Web Mercator) se lee bien');
}
const tabla = leerDbf(DBF);
ok(tabla.filas.length === 17 && tabla.filas[9].NOM_REG === 'Región de Ñuble', 'el .dbf en latin1 se lee con tildes y ñ');
const { campo, cods } = codigosDe(tabla);
ok(campo === 'NOM_REG' && cods[6] === 13 && cods[9] === 16 && cods[16] === null, 'nombres reconocidos y la zona sin región queda aparte');
const regs = leerShp(SHP);
ok(regs.length === 17 && regs[13].length === 3, 'el .shp se lee con sus anillos');
const { datos, informe } = construir(regs, { codigos: cods, aProyeccion, fuente: 'Capa sintética de prueba' });
ok(revisarMapa(datos).length === 0, `la capa convertida pasa revisarMapa: ${revisarMapa(datos).join('; ')}`);
ok(informe.nSil <= 680 && informe.nReg <= 2300, 'cumple el presupuesto de puntos');
ok(datos.regiones.flat().length === 16 && datos.regiones.every((r) => r.anillos.length >= 1), '16 regiones con anillos');
ok(informe.descartados.some((d) => d.includes('fuera de Chile')) && informe.descartados.some((d) => d.includes('islote')), 'isla oceánica e islote descartados');
ok(datos.regiones.find((r) => r.codigo === 10).anillos.length === 2, 'la isla grande queda en su región');
ok(Math.min(...datos.silueta.flat().map((q) => q[1])) <= -55.9, 'la silueta llega hasta la isla del cabo de Hornos');
ok(datos.regiones.find((r) => r.codigo === 12).anillos.length === 2 && datos.silueta.length === 4, 'Magallanes con continente e isla; silueta = continente, isla grande, Hornos y la zona sin región');
const aSil = datos.silueta.reduce((s, r) => s + Math.abs(areaKm2(r)), 0), aReg = datos.regiones.reduce((s, r) => s + r.anillos.reduce((t, a) => t + Math.abs(areaKm2(a)), 0), 0);
const aSinRegion = Math.abs(areaKm2(sinRegion[0]));
ok(Math.abs(aSil - aReg - aSinRegion) / aSil < 0.003, 'sin huecos ni montes entre regiones vecinas después de simplificar');
ok(ubicar(datos, (L + este(-33.9)) / 2, -33.9) === 13 && ubicar(datos, costa(-33.5) + 0.2, -33.5) === 5 && ubicar(datos, -60, -30) === null, 'ubicar encuentra la región');
ok(revisarCapitales(datos, [['Prueba', (L + este(-34)) / 2, -34.0, 13]]).length === 0 && revisarCapitales(datos, [['Mal', (L + este(-34)) / 2, -34.0, 6]]).length === 1, 'revisarCapitales detecta una capital en otra región');
const texto = escribirModulo(datos);
ok(texto.startsWith('// Generado por') && texto.includes('export default') && Buffer.byteLength(texto) < 60 * 1024, 'el módulo generado pesa menos de 60 KB');

// ---------- revisarMapa con datos malos ----------
const copia = () => JSON.parse(JSON.stringify(datos));
let m = copia(); m.regiones.pop(); ok(revisarMapa(m).some((e) => e.includes('16 regiones')), 'falta una región');
m = copia(); [m.regiones[0], m.regiones[1]] = [m.regiones[1], m.regiones[0]]; ok(revisarMapa(m).some((e) => e.includes('fuera de orden')), 'regiones en otro orden');
m = copia(); { const i = m.silueta.reduce((b, r, j) => (r.length > m.silueta[b].length ? j : b), 0), c = m.silueta[i]; m.silueta.splice(i, 1, c.filter((q) => q[1] > -36.5), c.filter((q) => q[1] <= -36.5)); }
ok(revisarMapa(m).some((e) => e.includes('cortada')), 'continente cortado en dos se detecta');
m = copia(); delete m.fuente; ok(revisarMapa(m).some((e) => e.includes('fuente')), 'sin fuente');
m = copia(); m.silueta.push([[-79, -33.6], [-79, -33.7], [-78.8, -33.7]]); ok(revisarMapa(m).some((e) => e.includes('fuera de Chile')), 'isla oceánica en la silueta');
m = copia(); m.silueta[0] = Array.from({ length: 800 }, (_, i) => [-71, -18 - i * 0.04]); ok(revisarMapa(m).some((e) => e.includes('más de 700')), 'silueta demasiado pesada');
m = copia(); const rm = m.regiones.find((r) => r.codigo === 13); rm.anillos[0] = rm.anillos[0].map(([lon, lat]) => [lon - (L - costa(lat)) - 0.01, lat]);
ok(revisarMapa(m).some((e) => e.includes('Metropolitana')), 'una Región Metropolitana con costa falla');
const pr = proyector(10); ok(Math.abs(pr(-71, CAJA.lat1)[1] - 5) < 1e-9 && Math.abs(pr(-71, CAJA.lat0)[1] + 5) < 1e-9, 'el mapa llena el alto pedido');
console.log(`fase10b-mapa: ${n} comprobaciones OK`);
