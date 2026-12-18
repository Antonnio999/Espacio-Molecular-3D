// Fase 10B · Revisión de una molécula nueva antes de agregarla al catálogo (metano, paracetamol, etc.).
// atomos: [{ e: 'C', p: [x, y, z] }] en ångström; enlaces: [[i, j, orden]]; formula: { C: 8, H: 9, N: 1, O: 2 }.
export const LARGO = { 'C-C': 1.54, 'C=C': 1.34, 'C:C': 1.39, 'C-H': 1.09, 'C-O': 1.36, 'C=O': 1.23, 'C-N': 1.41, 'N-H': 1.01, 'O-H': 0.96 };
export function revisarMolecula({ atomos, enlaces }, formula, tol = 0.08) {
  const err = [], cuenta = {};
  atomos.forEach((a) => { cuenta[a.e] = (cuenta[a.e] || 0) + 1; });
  for (const e of new Set([...Object.keys(cuenta), ...Object.keys(formula)])) if ((cuenta[e] || 0) !== (formula[e] || 0)) err.push(`fórmula: ${e} ${cuenta[e] || 0} en vez de ${formula[e] || 0}`);
  const valencia = { H: 1, C: 4, N: 3, O: 2 }, suma = atomos.map(() => 0);
  for (const [i, j, o] of enlaces) {
    const a = atomos[i], b = atomos[j];
    // C siempre primero y H siempre al final, para que las claves calcen con LARGO ('C-H', 'N-H', 'O-H').
    const par = [a.e, b.e].sort((x, y) => (x === 'C' ? -1 : y === 'C' ? 1 : x === 'H' ? 1 : y === 'H' ? -1 : x < y ? -1 : 1));
    const clave = `${par[0]}${o === 2 ? '=' : o === 1.5 ? ':' : '-'}${par[1]}`;
    const d = Math.hypot(a.p[0] - b.p[0], a.p[1] - b.p[1], a.p[2] - b.p[2]);
    if (LARGO[clave] && Math.abs(d - LARGO[clave]) > tol) err.push(`enlace ${i}-${j} ${clave} mide ${d.toFixed(2)} Å`);
    suma[i] += o; suma[j] += o;
  }
  atomos.forEach((a, i) => { if (valencia[a.e] && Math.abs(suma[i] - valencia[a.e]) > 0.01) err.push(`átomo ${i} (${a.e}) con ${suma[i]} enlaces`); });
  for (let i = 0; i < atomos.length; i++) for (let j = i + 1; j < atomos.length; j++) {
    const a = atomos[i].p, b = atomos[j].p;
    if (Math.hypot(a[0] - b[0], a[1] - b[1], a[2] - b[2]) < 0.9 && !enlaces.some(([x, y]) => (x === i && y === j) || (x === j && y === i))) err.push(`átomos ${i} y ${j} encimados`);
  }
  return err;
}
