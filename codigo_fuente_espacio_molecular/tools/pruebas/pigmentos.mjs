// La caja de pigmentos (1.7.0, OA 19): nombres, estados de oxidación, el aviso del cadmio y las dos explicaciones del amarillo que se aclara.
//   node --no-warnings tools/pruebas/pigmentos.mjs
import './sin-navegador.mjs';
import fs from 'node:fs';
import * as P from '../../src/modos/escenas/pigmentos_calc.js';
import { deducirEO, revisarNombre } from '../../src/modos/escenas/nomenclatura_calc.js';
import { especie } from '../../src/modos/escenas/reac_datos.js';
import { redDe } from '../../src/modos/escenas/mesa_calc.js';
import { RETOS_M1 } from '../../src/modos/escenas/retos_m1.js';
import { evaluar } from '../../src/retos_calc.js';

let mal = 0, n = 0;
const ok = (que, v, extra = '') => { n++; if (!v) { mal++; console.log(`MAL  ${que}${extra !== '' ? `  → ${extra}` : ''}`); } };
const igual = (que, a, b) => ok(que, JSON.stringify(a) === JSON.stringify(b), `${JSON.stringify(a)} ≠ ${JSON.stringify(b)}`);
const escena = fs.readFileSync(new URL('../../src/modos/escenas/nom_pigmentos.js', import.meta.url), 'utf8'), css = fs.readFileSync(new URL('../../src/plantilla.html', import.meta.url), 'utf8');

/* ---------- los cinco compuestos ---------- */
const NOMBRES = { // [tradicional, Stock, sistemática]
  CdS: ['sulfuro de cadmio', 'sulfuro de cadmio', 'sulfuro de cadmio'], Fe2O3: ['óxido férrico', 'óxido de hierro(III)', 'trióxido de dihierro'], MnO2: [null, 'óxido de manganeso(IV)', 'dióxido de manganeso'],
  CaCO3: ['carbonato de calcio', 'carbonato de calcio', 'trioxocarbonato(IV) de calcio'], Cu2O: ['óxido cuproso', 'óxido de cobre(I)', 'óxido de dicobre'],
}, EO = { CdS: { Cd: 2, S: -2 }, Fe2O3: { Fe: 3, O: -2 }, MnO2: { Mn: 4, O: -2 }, CaCO3: { Ca: 2, C: 4, O: -2 }, Cu2O: { Cu: 1, O: -2 } };
igual('son los cinco del plan', P.PIGMENTOS.map((p) => p.f).sort(), Object.keys(NOMBRES).sort());
for (const p of P.PIGMENTOS) {
  const { c, cat, an, nC, nA } = p.r, s = c.nombres;
  igual(`${p.f}: sus tres nombres`, [s.tradicional, s.stock, s.sistematica], NOMBRES[p.f]);
  for (const [k, v] of Object.entries(EO[p.f])) ok(`${p.f}: ${k} tiene ${v}`, P.eoDe(p.f)[k] === v, P.eoDe(p.f)[k]);
  ok(`${p.f}: la suma da 0`, deducirEO(p.f).suma.reduce((t, [q, m]) => t + q * m, 0) === 0); ok(`${p.f}: sus iones también`, nC * cat.carga + nA * an.carga === 0);
  const red = redDe(p.r, 40); ok(`${p.f}: la red de la lupa guarda la proporción`, red.length >= 6 && red.filter((x) => x.esCat).length * nA === red.filter((x) => !x.esCat).length * nC);
  for (const k of ['stock', 'sistematica']) ok(`${p.f}: el corrector acepta su nombre ${k}`, revisarNombre(s[k], c, k) === 'bien');
}
igual('con cada color van el nombre, la fórmula y una trama distinta', [new Set(P.PIGMENTOS.map((p) => p.trama)).size, new Set(P.PIGMENTOS.map((p) => p.nombre)).size, new Set(P.PIGMENTOS.map((p) => p.tono)).size], [5, 5, 5]);
for (const t of ['rayas', 'puntos', 'cruces', 'cuadros']) ok(`la trama «${t}» está dibujada en los botones y en el cuadro`, css.includes(`data-trama="${t}"`) && escena.includes(t));
for (const [f, el, q] of [['MnO2', 'Mn', 4], ['Cu2O', 'Cu', 1], ['Fe2O3', 'Fe', 3], ['CdSO4', 'S', 6], ['CaCO3', 'C', 4]]) { const x = P.cuentaEO(f, el); ok(`${el} en ${f}: la cuenta da +${q}`, x.eo === q && x.eo * x.n + x.resto === 0, JSON.stringify(x)); }

/* ---------- un solo estado: el cuadro, los números, la lupa y las explicaciones dicen lo mismo ---------- */
const atomos = (l) => { const c = {}; for (const [k, m] of l) for (const [s] of especie(k).at) c[s] = (c[s] || 0) + m; return JSON.stringify(Object.entries(c).sort()); };
for (const { id, f } of P.PIGMENTOS) for (const anios of P.ANIOS) for (const luz of [true, false]) for (const humedad of [true, false]) for (const proteccion of [true, false]) for (const moliendo of [true, false]) {
  const e = P.pintura({ pig: id, anios, luz, humedad, proteccion, moliendo }), q = `${f}, ${anios} años, luz ${luz}, humedad ${humedad}, protección ${proteccion}, moliendo ${moliendo}`;
  ok(`${q}: solo cambia el cadmio, con luz, humedad y tiempo`, e.f > 0 === (id === 'cds' && anios > 0 && luz && humedad));
  ok(`${q}: si se aclara, van siempre las dos explicaciones`, e.explicaciones.length === (e.f > 0 ? 2 : 0)); ok(`${q}: y la ecuación solo entonces`, !!e.simbolos.ecuacion === e.f > 0 && !!e.particulas === e.f > 0);
  ok(`${q}: el número y el cuadro coinciden`, e.medidas.queda === Math.round(100 * (1 - e.macro.palidez)));
  ok(`${q}: el polvo sin protección se nota, y con cadmio detiene el trabajo`, (e.medidas.polvo > 60) === (moliendo && !proteccion) && (e.error === 'polvo-cadmio') === (id === 'cds' && moliendo && !proteccion));
  if (e.particulas) { const { antes, despues } = e.particulas; ok(`${q}: entran y salen los mismos átomos`, atomos(antes) === atomos(despues)); ok(`${q}: la lupa muestra la misma proporción`, Math.abs(Object.fromEntries(despues).cdso4 / 5 - e.f) < 0.01); ok(`${q}: 2 O₂ por cada CdSO₄`, Object.fromEntries(antes).o2 === 2 * Object.fromEntries(despues).cdso4); }
}
ok('con más años se aclara más', P.cambio('cds', 50, true, true) < P.cambio('cds', 100, true, true) && P.cambio('cds', 0, true, true) === 0);

/* ---------- el aviso del cadmio se ve sin abrir nada ---------- */
ok('dice que es tóxico, el daño y que no se hace en el liceo', /tóxico/.test(P.AVISO.titulo) && /pulmones/.test(P.AVISO.largo) && /riñones/.test(P.AVISO.largo) && /huesos/.test(P.AVISO.largo) && /cáncer/.test(P.AVISO.largo) && /no se hace en el liceo/i.test(P.AVISO.corto));
ok('va en la escena, fuera del panel «Leer»', /app\.centro\.append\([^)]*aviso/.test(escena) && /class: 'consigna pig-aviso'/.test(escena)); ok('nadie lo esconde', !/aviso\.hidden|aviso\.style/.test(escena));
ok('las dos explicaciones van en la misma tarjeta, con su pregunta', /EXPLICACIONES\.map/.test(escena) && /PREGUNTA\)/.test(escena) && P.EXPLICACIONES.length === 2 && /^¿.*\?$/.test(P.PREGUNTA));
ok('en la sala también', /#app\.docente[^{]*#arribaCentro:not\(:has\(\.pig-aviso\)\)/.test(css));
ok('separa pigmento de tinte', /pigmento mineral/.test(escena) && /tinte orgánico/.test(escena));

/* ---------- los retos ---------- */
const [r1, r2, r3] = RETOS_M1['nomenclatura-pigmentos'].retos;
ok('N1 pasa por los cinco pigmentos', new Set(r1.variantes.map((v) => v.pig)).size === 5); ok('N2 pide los tres sistemas y los cinco compuestos', new Set(r2.variantes.map((v) => v.sis)).size === 3 && new Set(r2.variantes.map((v) => v.pig)).size === 5);
for (const f of ['MnO2', 'Cu2O']) { const v = r3.variantes.find((x) => x.f === f); ok(`N3 pregunta por ${f}`, !!v && ['+', ''].every((s) => evaluar(r3, v, 'escribir', `${s}${v.eo}`).bien) && evaluar(r3, v, 'escribir', `-${v.eo}`).id === 'signo'); }
ok('N3: el 2 de Cu₂O se reconoce como error', ['suma-total', 'cuenta-atomos'].includes(evaluar(r3, r3.variantes.find((v) => v.f === 'Cu2O'), 'escribir', '2').id));
ok('N2: acepta sin tildes ni mayúsculas', evaluar(r2, r2.variantes[0], 'escribir', 'OXIDO DE HIERRO(III)').bien);

console.log(`Caja de pigmentos: ${n} comprobaciones\n\n${mal ? `${mal} fallas` : 'Todo bien'}`);
process.exit(mal ? 1 : 0);
