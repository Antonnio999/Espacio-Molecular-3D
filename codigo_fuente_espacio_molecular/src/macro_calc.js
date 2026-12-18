// Cálculos de los dos modelos macroscópicos de la Fase 9B (sin DOM ni Three.js, para probarlos en Node):
//   · mezcla de sal o azúcar con agua (macro_mezcla.js)
//   · valla de hierro y O₂: 4 Fe + 3 O₂ → 2 Fe₂O₃ (macro_limitante.js)
// Todo es exacto (fracciones de notacion_mat.js): se redondea una sola vez, al escribir el resultado.
import * as N from './notacion_mat.js';

const { Q, multQ, dividirQ, sumarQ, restarQ, aNumero } = N;

/* ---------- mezcla de un soluto con agua ---------- */
export const DENSIDAD_AGUA = '1,00'; // g/mL fija en el modelo (D14): el aviso del modelo lo dice
// solubilidad aproximada a 20 °C, en g de soluto por 100 mL de agua
export const SOLUTOS = {
  sal: { id: 'sal', nombre: 'Sal de mesa', formula: 'NaCl', rotulo: 'Sal de mesa', solub: 36 },
  azucar: { id: 'azucar', nombre: 'Azúcar de mesa', formula: 'C₁₂H₂₂O₁₁', rotulo: 'Azúcar: sacarosa', solub: 200 },
};
export const LIMITES_MEZCLA = { gMax: 60, gPaso: 1, mlMin: 50, mlMax: 250, mlPaso: 10 };

/** @param {{ soluto: 'sal'|'azucar', g: number, mL: number }} e g y mL enteros (los deslizadores). */
export function mezcla({ soluto = 'sal', g = 0, mL = 100 } = {}) {
  const S = SOLUTOS[soluto] || SOLUTOS.sal;
  g = Math.max(0, Math.round(g)); mL = Math.max(0, Math.round(mL));
  const qG = Q(g), qAgua = multQ(Q(mL), N.leerDecimal(DENSIDAD_AGUA).q);       // masa del agua (g) = mL · 1,00 g/mL
  const masaTotal = sumarQ(qG, qAgua);                                         // la masa se conserva: soluto + agua
  // lo que alcanza a disolverse: solubilidad · mL / 100 (en g); el resto se queda en el fondo sin disolver
  const maxDisuelto = multQ(Q(S.solub), Q(mL, 100));
  const disuelto = aNumero(qG) <= aNumero(maxDisuelto) ? qG : maxDisuelto;
  const sedimento = restarQ(qG, disuelto);
  const masaSolucion = sumarQ(disuelto, qAgua);
  // concentración de la solución en % m/m: sin agua no hay solución (nunca se divide por cero)
  const hayAgua = qAgua.n !== 0n;
  const porcentaje = hayAgua ? multQ(dividirQ(disuelto, masaSolucion), Q(100)) : null;
  return {
    S, g, mL, masaAgua: qAgua, masaTotal, disuelto, sedimento, masaSolucion, porcentaje,
    saturada: sedimento.n !== 0n, hayAgua, sinSoluto: g === 0,
    n: { masaAgua: aNumero(qAgua), masaTotal: aNumero(masaTotal), disuelto: aNumero(disuelto), sedimento: aNumero(sedimento), porcentaje: porcentaje ? aNumero(porcentaje) : null },
  };
}
// expresiones para escribir los cálculos con la notación elegida (las dibuja notacion_vista)
export const exprMasaAgua = (m) => N.producto(N.dato(m.mL, 'mL'), N.dato(DENSIDAD_AGUA, 'g/mL'));
export const exprMasaTotal = (m) => N.suma(N.dato(m.g, 'g'), N.dato(m.n.masaAgua, 'g'));
export const exprConcentracion = (m) => N.producto(N.cociente(N.dato(m.n.disuelto, 'g'), N.dato(m.n.masaAgua + m.n.disuelto, 'g')), N.dato(100, ''));

/* ---------- valla de hierro y O₂: 4 Fe + 3 O₂ → 2 Fe₂O₃ ---------- */
export const M_FE = '55,85', M_O2 = '32,00', M_FE2O3 = '159,70'; // g/mol
export const O2_OPCIONES = ['0,05', '0,10', '0,20', '0,50'];       // mol de O₂ que hay en el recipiente
export const LIMITES_VALLA = { gMax: 100, gPaso: 1 };
const qFe = N.leerDecimal(M_FE).q, qO2 = N.leerDecimal(M_O2).q, qOx = N.leerDecimal(M_FE2O3).q;

/** @param {{ gFe: number, nO2: string|number }} e gramos de hierro y mol de O₂ disponibles */
export function valla({ gFe = 0, nO2 = '0,20' } = {}) {
  gFe = Math.max(0, gFe);
  const qG = N.leerDecimal(gFe).q, disp = N.leerDecimal(nO2).q;
  const molFe = dividirQ(qG, qFe);                                  // mol de Fe
  const necesario = multQ(molFe, Q(3, 4));                          // mol de O₂ que pide todo ese hierro
  const sinHierro = qG.n === 0n, sinO2 = disp.n === 0n;
  // avance de la oxidación: la fracción del hierro que alcanza a reaccionar (entre 0 y 1)
  let avance = Q(0);
  if (!sinHierro && !sinO2) avance = aNumero(disp) >= aNumero(necesario) ? Q(1) : dividirQ(disp, necesario);
  const usaO2 = multQ(necesario, avance);                           // mol de O₂ que se gastan
  const reaccionaFe = multQ(molFe, avance);                         // mol de Fe que reaccionan
  const molOxido = multQ(reaccionaFe, Q(1, 2));                     // 2 Fe₂O₃ por cada 4 Fe
  let limitante = 'ninguno';
  if (!sinHierro && !sinO2) limitante = aNumero(disp) === aNumero(necesario) ? 'exacto' : aNumero(disp) < aNumero(necesario) ? 'O2' : 'Fe';
  const r = {
    gFe, nO2: String(nO2), molFe, necesario, disp, avance, usaO2, reaccionaFe, molOxido, limitante, sinHierro, sinO2,
    gFeUsado: multQ(reaccionaFe, qFe), gO2Usado: multQ(usaO2, qO2), gOxido: multQ(molOxido, qOx),
    sobraFe: restarQ(molFe, reaccionaFe), sobraO2: restarQ(disp, usaO2),
  };
  r.n = {
    molFe: aNumero(molFe), necesario: aNumero(necesario), avance: aNumero(avance), gFeUsado: aNumero(r.gFeUsado), gO2Usado: aNumero(r.gO2Usado),
    gOxido: aNumero(r.gOxido), sobraFe: aNumero(r.sobraFe), sobraO2: aNumero(r.sobraO2),
  };
  return r;
}
// la cadena de análisis dimensional: g Fe → mol Fe → mol O₂
export const exprO2Necesario = (gFe) => N.producto(
  N.dato(gFe, 'g Fe'), N.cociente(N.dato('1', 'mol Fe'), N.dato(M_FE, 'g Fe')), N.cociente(N.dato('3', 'mol O₂'), N.dato('4', 'mol Fe')));
