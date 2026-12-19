// Fase 10C · Ejemplos de «¿Qué enlace se forma?» y del carbono en «Estabilidad». Solo datos, sin three.js: la prueba
// tools/pruebas/fase10c.mjs los revisa contra la regla de electronegatividad que usa la sección (quimica.tipoEnlace).
//
// EJ_VARIOS: [elementos, nombre, tipo que debe salir]
//   · 2 elementos: 'ionico' (metal + no metal), 'polar' (dos no metales, diferencia ≥ 0,4) o 'apolar' (menor que 0,4).
//   · 3 o 4 elementos: 'ionico' o 'covalente' (el que arma planCompuesto).
// Revisión de 10C (18-12-2026): se reemplazó NaClO (su enlace Cl–O sale «apolar», diferencia 0,28, y en la realidad
// es polar: inducía error) por N₂, y se agregaron HCl, NH₃, CaO, MgCl₂, CH₄ y F₂. Son 16 (D14).
export const EJ_VARIOS = [
  [['Na', 'Cl'], 'NaCl', 'ionico'], [['H', 'O'], 'H₂O', 'polar'], [['C', 'O'], 'CO₂', 'polar'], [['Na', 'O', 'H'], 'NaOH', 'ionico'],
  [['Ca', 'O', 'H'], 'Ca(OH)₂', 'ionico'], [['Ca', 'C', 'O'], 'CaCO₃', 'ionico'], [['C', 'H', 'O'], 'Metanol', 'covalente'],
  [['C', 'Cl', 'F'], 'Freón', 'covalente'], [['C', 'H', 'O', 'N'], 'C, H, O y N', 'covalente'],
  [['H', 'Cl'], 'HCl', 'polar'], [['N', 'H'], 'NH₃', 'polar'], [['Ca', 'O'], 'CaO', 'ionico'], [['Mg', 'Cl'], 'MgCl₂', 'ionico'],
  [['C', 'H'], 'CH₄', 'apolar'], [['F', 'F'], 'F₂', 'apolar'], [['N', 'N'], 'N₂', 'apolar'],
];

// Ejemplos del carbono en «Estabilidad» (compartir). socios: qué átomos llegan y cuántos electrones comparte cada uno.
// En cada uno el carbono queda con 8 electrones alrededor: e·n suma 4 (los que le faltan).
// lados: en qué lado del átomo llega cada socio (0 arriba, 1 derecha, 2 abajo, 3 izquierda).
export const EJ_CARBONO = [
  { id: 'ch4', f: 'CH₄', nombre: 'metano', socios: [{ s: 'H', e: 1, lado: 0 }, { s: 'H', e: 1, lado: 1 }, { s: 'H', e: 1, lado: 2 }, { s: 'H', e: 1, lado: 3 }],
    nota: 'Cada hidrógeno aporta un electrón: 4 pares compartidos.' },
  { id: 'c2h6', f: 'C₂H₆', nombre: 'etano', socios: [{ s: 'H', e: 1, lado: 0 }, { s: 'C', e: 1, lado: 1, pie: '(con 3 H)' }, { s: 'H', e: 1, lado: 2 }, { s: 'H', e: 1, lado: 3 }],
    nota: 'Este carbono comparte un par con otro carbono (enlace C–C) y tres con hidrógenos.' },
  { id: 'co2', f: 'CO₂', nombre: 'dióxido de carbono', socios: [{ s: 'O', e: 2, lado: 1 }, { s: 'O', e: 2, lado: 3 }],
    nota: 'Cada oxígeno comparte dos pares con el carbono: dos enlaces dobles.' },
  { id: 'ccl4', f: 'CCl₄', nombre: 'tetracloruro de carbono', socios: [{ s: 'Cl', e: 1, lado: 0 }, { s: 'Cl', e: 1, lado: 1 }, { s: 'Cl', e: 1, lado: 2 }, { s: 'Cl', e: 1, lado: 3 }],
    nota: 'Cada cloro aporta un electrón: 4 pares compartidos, con otro elemento distinto del hidrógeno.' },
];

// ¿Cumple cada ejemplo la regla? Devuelve la lista de problemas (vacía si todo está bien).
//   tipoEnlace: la de quimica.js; planCompuesto: la de compuestos.js.
export function revisarEjemplos(lista, { tipoEnlace, planCompuesto, margen = 0.04 }) {
  const mal = [];
  const nombres = new Set(), claves = new Set();
  for (const [L, nombre, esperado] of lista) {
    if (nombres.has(nombre)) mal.push(`nombre repetido: ${nombre}`);
    nombres.add(nombre);
    const clave = [...L].sort().join('|');
    if (claves.has(clave)) mal.push(`combinación repetida: ${nombre} (${clave})`);
    claves.add(clave);
    if (L.length === 2) {
      const t = tipoEnlace(L[0], L[1]);
      if (t.tipo !== esperado) mal.push(`${nombre}: sale ${t.tipo} y se esperaba ${esperado}`);
      // una diferencia pegada a un borde (0,4 o 1,7) se presta a confusión en la barra
      if (t.d != null && L[0] !== L[1] && (Math.abs(t.d - 0.4) < margen || Math.abs(t.d - 1.7) < margen)) mal.push(`${nombre}: diferencia ${t.d.toFixed(2)} pegada a un borde de la barra`);
    } else {
      const p = planCompuesto(L);
      if (!p.ok) mal.push(`${nombre}: no se arma (${p.msg})`);
      else if (p.tipo !== esperado) mal.push(`${nombre}: sale ${p.tipo} y se esperaba ${esperado}`);
    }
  }
  return mal;
}
