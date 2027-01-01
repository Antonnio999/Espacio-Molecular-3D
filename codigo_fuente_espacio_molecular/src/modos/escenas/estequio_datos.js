// Datos de “Estequiometría” (OA 20). Las ecuaciones salen de REACC para no escribirlas dos veces.
import { REACC, especie } from './reac_datos.js';
import { masaAMasa, molAMol, molDeMasa, masaMolar } from './estequio_calc.js';

const conFormulas = (id) => {
  const lado = (l) => l.map(([k, n]) => [especie(k).f, n]);
  return { r: lado(REACC[id].r), p: lado(REACC[id].p) };
};
export const ECS = {
  agua: conFormulas('agua'),
  amoniaco: conFormulas('amoniaco'),
  sulfurico: conFormulas('sulfurico'),
  fotosintesis: conFormulas('fotosintesis'),
  cobre: { r: [['Zn', 1], ['CuSO4', 1]], p: [['ZnSO4', 1], ['Cu', 1]] }, // no se dibuja por dentro
};

// 1 mol de cada sustancia. d: densidad aproximada en g/cm³; que: cómo se llaman sus partículas
// La del hierro (7,874 g/cm³) se leyó el 01-01-2027 en NIST, X-Ray Mass Attenuation Coefficients, tabla 1 (Hubbell y Seltzer, 2004;
// NISTIR 5632, doi.org/10.18434/T4D01F, physics.nist.gov/PhysRefData/XrayMassCoef/tab1.html): 55,845 ÷ 7,874 = 7,09 cm³ por mol
export const MUESTRAS = [
  { f: 'C', n: 'Carbono (grafito)', d: 2.26, que: 'átomos', color: '#3A3F4A' },
  { f: 'H2O', n: 'Agua', d: 0.997, que: 'moléculas', color: '#5AA9E6' },
  { f: 'NaCl', n: 'Sal de mesa', d: 2.165, que: 'unidades fórmula', color: '#E9EDF3' },
  { f: 'C12H22O11', n: 'Azúcar (sacarosa)', d: 1.587, que: 'moléculas', color: '#FFF6E5' },
  { f: 'Al', n: 'Aluminio', d: 2.7, que: 'átomos', color: '#C3C9D2' },
  { f: 'Fe', n: 'Hierro', d: 7.874, que: 'átomos', color: '#7B8591' },
  { f: 'Cu', n: 'Cobre', d: 8.96, que: 'átomos', color: '#C8754A' },
];
export const volumenMolar = (m) => masaMolar(m.f) / m.d; // cm³

// Masa molar: para cada elemento, las tres cantidades que se ofrecen (la correcta la dice leerFormula)
export const OBJETIVOS = [
  { f: 'H2O', n: 'Agua', op: { H: [1, 2, 3], O: [1, 2, 3] } },
  { f: 'CO2', n: 'Dióxido de carbono', op: { C: [1, 2, 3], O: [1, 2, 3] } },
  { f: 'NH3', n: 'Amoníaco', op: { N: [1, 2, 3], H: [1, 3, 4] } },
  { f: 'NaCl', n: 'Sal de mesa', op: { Na: [1, 2, 3], Cl: [1, 2, 3] } },
  { f: 'CaCO3', n: 'Carbonato de calcio (tiza, mármol)', op: { Ca: [1, 2, 3], C: [1, 2, 3], O: [1, 3, 4] } },
  { f: 'Ca(OH)2', n: 'Hidróxido de calcio (cal apagada)', op: { Ca: [1, 2, 3], O: [1, 2, 3], H: [1, 2, 3] } },
  { f: 'C6H12O6', n: 'Glucosa', op: { C: [1, 6, 12], H: [6, 12, 18], O: [1, 6, 12] } },
  { f: 'Al2(SO4)3', n: 'Sulfato de aluminio', op: { Al: [2, 3, 6], S: [1, 3, 4], O: [4, 7, 12] } },
];
export const TABLA_CHICA = ['H', 'C', 'N', 'O', 'Na', 'Al', 'S', 'Cl', 'Ca']; // orden por número atómico

// Ejercicios con respuesta escrita: g gramos de `de` → ¿cuántos gramos de `a`?
export const EJERCICIOS = {
  proporciones: [
    { id: 'n2nh3', ec: 'amoniaco', de: 'N2', g: 14, a: 'NH3' },
    { id: 'so3acido', ec: 'sulfurico', de: 'SO3', g: 40, a: 'H2SO4' },
    { id: 'nh3h2', ec: 'amoniaco', de: 'NH3', g: 34, a: 'H2' },
  ],
  fotosintesis: [
    { id: 'co2glucosa', ec: 'fotosintesis', de: 'CO2', g: 44, a: 'C6H12O6' },
    { id: 'glucosaco2', ec: 'fotosintesis', de: 'C6H12O6', g: 90, a: 'CO2' },
  ],
};
// respuesta correcta y errores típicos. diagnostico() ignora solo los que coinciden con la correcta
export function resolver({ ec, de, g, a }) {
  const e = ECS[ec], n = molDeMasa(g, de), c = (f) => [...e.r, ...e.p].find((x) => x[0] === f)[1];
  return {
    correcto: masaAMasa(e, de, g, a),
    trampas: [
      { id: 'gramosConCoef', valor: (g / c(de)) * c(a) },
      { id: 'quedoEnMol', valor: molAMol(e, de, n, a) },
      { id: 'sinCoef', valor: n * masaMolar(a) },
      { id: 'coefAlReves', valor: ((n * c(de)) / c(a)) * masaMolar(a) },
    ],
  };
}

// Rendimiento: 10,0 g de CuSO₄·5H₂O con zinc en exceso. Masas obtenidas, en gramos (ejemplo inventado, con números posibles)
export const SAL = { f: 'CuSO4·5H2O', g: 10, zinc: 3 };
export const cobreTeorico = () => molDeMasa(SAL.g, SAL.f) * masaMolar('Cu');
export const AGUA_QUE_QUEDA = 0.6;
export const COBRE_SECO = { cuidado: 2.3, pierde: 2.0 };
export const cobrePesado = ({ filtrado, seco }) => COBRE_SECO[filtrado] + (seco ? 0 : AGUA_QUE_QUEDA);
