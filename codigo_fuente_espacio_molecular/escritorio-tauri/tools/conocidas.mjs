// Lista de fallas conocidas de la vista (tools/fallas-conocidas.json). Solo puede achicarse: verificar-v2.mjs termina mal
// si aparece una falla que no está aquí, y esta herramienta quita las que ya se arreglaron. No sabe agregar.
//
//   node tools/conocidas.mjs                      cuenta lo que queda, por tamaño y por tipo
//   node tools/conocidas.mjs --achicar=a,b,c      quita lo que esas corridas (carpetas de verificacion\) ya no encontraron
//   node tools/conocidas.mjs --crear=a,b,c        arma la lista por primera vez (se niega si ya existe)
import fs from 'node:fs';
import path from 'node:path';

const AQUI = path.resolve(import.meta.dirname, '..');
export const ARCHIVO = path.join(import.meta.dirname, 'fallas-conocidas.json');

/** { '390x844': { 'vida-traza': ['plegado · solape · anuncio ∩ graficoVivo'] } } */
export const leerConocidas = () => (fs.existsSync(ARCHIVO) ? JSON.parse(fs.readFileSync(ARCHIVO, 'utf8')) : {});
export const claveFalla = (f) => `${f.estado} · ${f.tipo} · ${f.que}`;
export const contar = (L) => Object.values(L).reduce((n, s) => n + Object.values(s).reduce((m, x) => m + x.length, 0), 0);

const guardar = (L) => {
  const orden = {};
  for (const k of Object.keys(L).sort()) for (const s of Object.keys(L[k]).sort()) if (L[k][s].length) (orden[k] ||= {})[s] = [...new Set(L[k][s])].sort();
  fs.writeFileSync(ARCHIVO, JSON.stringify(orden, null, 1) + '\n');
  return orden;
};
const corrida = (n) => JSON.parse(fs.readFileSync(path.join(AQUI, 'verificacion', n, 'fallas.json'), 'utf8'));

if (process.argv[1] && path.resolve(process.argv[1]) === import.meta.filename) {
  const arg = (n) => { const a = process.argv.find((x) => x.startsWith(`--${n}=`)); return a ? a.slice(n.length + 3).split(',') : null; };
  const crear = arg('crear'), achicar = arg('achicar');
  if (crear) {
    if (fs.existsSync(ARCHIVO)) { console.error('La lista ya existe y solo puede achicarse (--achicar=...).'); process.exit(1); }
    const L = {};
    for (const n of crear) for (const f of corrida(n).fallas) ((L[f.config] ||= {})[f.seccion] ||= []).push(claveFalla(f));
    guardar(L);
  }
  if (achicar) {
    const L = leerConocidas(), antes = contar(L), vistas = new Set(), revisado = new Set();
    for (const n of achicar) {
      const r = corrida(n);
      for (const x of r.revisado) revisado.add(x);
      for (const f of r.fallas) vistas.add(`${f.config}|${f.seccion}|${claveFalla(f)}`);
    }
    // solo se quita lo que de verdad se volvió a mirar (mismo tamaño, sección y estado)
    // (en el celular «Leer» ya no tiene resumen: lo que era «plegado» se mira en «oculto»)
    const mirado = (k, s, e) => revisado.has(`${k}|${s}|${e}`) || (e === 'plegado' && /^(390x844|844x390)/.test(k) && revisado.has(`${k}|${s}|oculto`));
    for (const [k, ss] of Object.entries(L)) for (const [s, fs_] of Object.entries(ss)) {
      ss[s] = fs_.filter((f) => !mirado(k, s, f.split(' · ')[0]) || vistas.has(`${k}|${s}|${f}`));
    }
    guardar(L);
    console.log(`Quitadas: ${antes - contar(L)}`);
  }
  const L = leerConocidas(), tipos = {};
  for (const [k, ss] of Object.entries(L)) for (const x of Object.values(ss).flat()) { const t = x.split(' · ')[1]; ((tipos[k] ||= {})[t] ||= 0, tipos[k][t]++); }
  for (const [k, t] of Object.entries(tipos)) console.log(`${k}: ${Object.values(t).reduce((a, b) => a + b, 0)} · ${Object.entries(t).map(([n, v]) => `${n} ${v}`).join(', ')}`);
  console.log(`Fallas conocidas: ${contar(L)}`);
}
