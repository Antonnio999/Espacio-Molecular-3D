// Estabilidad (octeto y dueto): cada elemento de la tabla de la escena contra las reglas, y la frase que se lee.
import { quimica } from './sin-navegador.mjs';
const { FICHAS, NO_DISP, planOcteto, lecturaOcteto, puntosLewis, columna } = await import('../../src/octeto_calc.js');
const { EL, esMetal, esNoble, electronesValencia, configuracion, porNivel } = quimica;

let bien = 0; const mal = [];
const es = (ok, que) => { if (ok) bien++; else mal.push(que); };
const capas = (ne) => porNivel(configuracion(ne)).join(',');

es(FICHAS.length === 26, `la tabla tiene ${FICHAS.length} elementos (deben ser 26: grupos 1, 2 y 13 a 18, períodos 1 a 4)`);
for (const s of FICHAS) {
  const p = planOcteto(s), L = lecturaOcteto(s), P = puntosLewis(s), n = (t) => P.filter((x) => x.tipo === t).length, N = EL[p.noble];
  es(p.ve === electronesValencia(s) && p.ve === (s === 'He' ? 2 : columna(s)), `${s}: ${p.ve} electrones de valencia y está en la columna ${columna(s)}A`);
  if (NO_DISP.includes(s)) continue;
  es(esNoble(p.noble), `${s}: ${p.noble} no es un gas noble`);
  es(P.every((x) => P.filter((y) => y.lado === x.lado).length <= 2), `${s}: más de 2 electrones en un lado`);
  es(new Set(P.map((x) => `${x.lado}|${x.par}`)).size === P.length, `${s}: dos puntos de Lewis en el mismo lugar`);
  es(L.texto.startsWith(`${EL[s].n} (${s}): tiene ${p.ve} electr`), `${s}: la lectura no parte con el elemento y sus electrones: ${L.texto}`);
  if (esNoble(s)) { es(n('propio') === (s === 'He' ? 2 : 8) && P.length === n('propio') && !p.modos.length, `${s}: gas noble incompleto`); es(/casi no reacciona/.test(L.texto), `${s}: falta decir que casi no reacciona`); continue; }
  es(L.texto.includes(`${N.n} (${N.s})`), `${s}: la lectura no nombra a su gas noble`);
  if (esMetal(s)) {
    es(p.k === p.ve && n('cede') === p.ve && P.length === p.ve, `${s}: un metal cede todos sus electrones de valencia`);
    es(capas(EL[s].z - p.k) === capas(N.z), `${s}: su ion queda con ${capas(EL[s].z - p.k)} y ${p.noble} tiene ${capas(N.z)}`);
    es(L.hace === `cede ${p.k} e⁻`, `${s}: ${L.hace}`);
  } else if (p.excepcion) {
    es(s === 'B' && n('propio') === 3 && n('falta') === 3 && /excepción/.test(L.texto), 'B: comparte 3 y queda con 6');
  } else {
    es(n('propio') === p.ve && n('propio') + n('falta') === (p.noble === 'He' ? 2 : 8), `${s}: ${n('propio')} propios y ${n('falta')} que faltan no completan`);
    es(p.k === (p.noble === 'He' ? 2 : 8) - p.ve && capas(EL[s].z + p.k) === capas(N.z), `${s}: le faltan ${p.k} para ${p.noble}`);
    es(L.texto.includes(`${p.k} e⁻`) && L.texto.includes(`completar el ${p.noble === 'He' ? 'dueto' : 'octeto'}`), `${s}: ${L.texto}`);
  }
}
// las frases acordadas, tal cual
const FRASES = {
  O: 'Oxígeno (O): tiene 6 electrones de valencia → le faltan 2 e⁻ (gana o comparte 2) para completar el octeto como el Neón (Ne).',
  Na: 'Sodio (Na): tiene 1 electrón de valencia → cede 1 e⁻ para quedar con la capa estable del Neón (Ne).',
  Li: 'Litio (Li): tiene 1 electrón de valencia → cede 1 e⁻ para quedar con el dueto estable del Helio (He).',
  H: 'Hidrógeno (H): tiene 1 electrón de valencia → le falta 1 e⁻ (gana o comparte 1) para completar el dueto como el Helio (He).',
  C: 'Carbono (C): tiene 4 electrones de valencia → le faltan 4 e⁻ (comparte 4) para completar el octeto como el Neón (Ne).',
  Ne: 'Neón (Ne): tiene 8 electrones de valencia → su octeto está completo y por eso casi no reacciona.',
};
for (const [s, t] of Object.entries(FRASES)) es(lecturaOcteto(s).texto === t, `${s}: «${lecturaOcteto(s).texto}»`);
const NOBLE = { H: 'He', Li: 'He', Be: 'He', O: 'Ne', Na: 'Ne', Mg: 'Ne', Al: 'Ne', Cl: 'Ar', K: 'Ar', Ca: 'Ar', Br: 'Kr' };
for (const [s, n] of Object.entries(NOBLE)) es(planOcteto(s).noble === n, `${s}: su gas noble es ${n}, no ${planOcteto(s).noble}`);

console.log(`bien ${bien} de ${bien + mal.length} casos`);
if (mal.length) { mal.forEach((m) => console.log('  ✗ ' + m)); process.exit(1); }
console.log('Todo bien');
