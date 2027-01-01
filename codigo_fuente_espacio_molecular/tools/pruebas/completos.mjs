// D5 «Del completo a las moléculas» (1.7.0): la receta de los completos y N₂ + 3 H₂ → 2 NH₃ dan el mismo limitante y el mismo sobrante.
//   node --no-warnings tools/pruebas/completos.mjs
import './sin-navegador.mjs';
import { ECS } from '../../src/modos/escenas/estequio_datos.js';
import { limitanteEnteros } from '../../src/modos/escenas/estequio_calc.js';
import { RECETA, TOPE, PARTE, ECUACION, armar, mesa, loQueSobra, errorDe, lugares, altoDe } from '../../src/modos/escenas/completos_calc.js';
import { ERRORES } from '../../src/modos/escenas/completos.js';
import { enSuLugar } from '../../src/modos/escenas/kit_lupa.js';
import { especie } from '../../src/modos/escenas/reac_datos.js';
import { radioDe } from '../../src/modos/escenas/reac_comun.js';
import { fallasDeErrores, consecuencia } from '../../src/modos/escenas/kit_errores.js';
import { RETOS_M1 } from '../../src/modos/escenas/retos_m1.js';

let mal = 0, n = 0;
const ok = (que, v, extra = '') => { n++; if (!v) { mal++; console.log(`MAL  ${que}${extra !== '' ? `  → ${extra}` : ''}`); } };
let s = 11; const azar = () => { s = (s * 48271) % 2147483647; return s / 2147483647; };

/* ---------- 200 casos al azar: la mesa (que arma de a una receta) contra la reacción (que divide) ---------- */
ok('la receta usa los números de la ecuación, 1 : 3 : 2', [...ECS.amoniaco.r, ...ECS.amoniaco.p].map(([, c]) => c).join() === [RECETA.pan, RECETA.vienesa, RECETA.salen].join() && ECUACION === 'N₂ + 3 H₂ → 2 NH₃');
let iguales = 0;
for (let i = 0; i < 200; i++) {
  const pan = Math.floor(azar() * 41), vienesa = Math.floor(azar() * 121), a = mesa(pan, vienesa), b = limitanteEnteros(ECS.amoniaco, { N2: pan, H2: vienesa });
  const limita = b.limitante.length !== 1 ? null : b.limitante[0] === 'N2' ? 'pan' : 'vienesa', bien = a.veces === b.vueltas && a.completos === (b.forma.NH3 ?? 0) && a.sobra.pan === b.sobra.N2 && a.sobra.vienesa === b.sobra.H2 && a.limita === limita;
  ok(`${pan} panes y ${vienesa} vienesas = ${pan} N₂ y ${vienesa} H₂`, bien, JSON.stringify([a, b])); if (bien) iguales++;
}
console.log(`La mesa y la reacción dan lo mismo en ${iguales} de 200 casos al azar`);

/* ---------- todas las mesas que se pueden armar ---------- */
for (let p = 1; p <= TOPE.pan; p++) for (let v = 1; v <= TOPE.vienesa; v++) {
  const m = mesa(p, v), w = `${p} y ${v}`;
  ok(`${w}: nada se pierde`, m.sobra.pan + m.veces === p && m.sobra.vienesa + 3 * m.veces === v && m.sobra.tomate + m.veces === 5); ok(`${w}: el tomate nunca limita`, m.sobra.tomate > 0); ok(`${w}: las veces son las de la barra más corta`, m.veces === Math.min(m.alcanza.pan, m.alcanza.vienesa, m.alcanza.tomate));
  ok(`${w}: lo que limita no alcanza para otra vez`, m.limita === null ? !m.sobra.pan && !m.sobra.vienesa : m.sobra[m.limita] < RECETA[m.limita]); for (let t = 0; t <= m.veces; t++) ok(`${w}: a la ${t}.ª vez van ${2 * t}`, armar(p, v, t).completos === 2 * t);
  // la lupa: cada molécula en la fila de su ingrediente, dentro del vidrio y sin encimarse
  const [A, B] = lugares(m), cuenta = (L, k) => (L.find(([q]) => q === k) || [0, []])[1].length; ok(`${w}: en la lupa están todas`, cuenta(A, 'n2') === p && cuenta(A, 'h2') === v && cuenta(B, 'nh3') === m.completos && cuenta(B, 'n2') === m.sobra.pan && cuenta(B, 'h2') === m.sobra.vienesa);
  ok(`${w}: las filas coinciden con las de la mesa`, [...A, ...B].every(([, L]) => L.every(([, y]) => Array.from({ length: m.filas }, (_, i) => altoDe(i, m.filas)).some((z) => Math.abs(z - y) < 1e-9))));
  const P = enSuLugar([A, B], 3, 0.54, m.veces); P.grupos.forEach(({ at }, lado) => {
    ok(`${w}, lado ${lado}: los mismos átomos`, at.length === 2 * p + 2 * v, String(at.length)); let orilla = 0, peor = 9;
    at.forEach((a, i) => { orilla = Math.max(orilla, Math.hypot(a.x, a.y) + radioDe(a.s) * P.esc); at.slice(i + 1).forEach((o) => { if (a.cx !== o.cx || a.cy !== o.cy) peor = Math.min(peor, Math.hypot(a.x - o.x, a.y - o.y) - (radioDe(a.s) + radioDe(o.s)) * P.esc); }); }); ok(`${w}, lado ${lado}: dentro del aro y sin encimarse`, orilla < 3 * 0.985 && peor > -0.02, `${orilla.toFixed(2)} ${peor.toFixed(3)}`);
  });
}
ok('un NH₃ tiene 1 N y 3 H', especie('nh3').at.map((a) => (Array.isArray(a) ? a[0] : a.s)).sort().join() === 'H,H,H,N');

/* ---------- con qué abre y el sándwich de la 1.6.0 ---------- */
ok('abre con 4 panes y 6 vienesas: 4 completos y sobran 2 panes', mesa(PARTE.pan, PARTE.vienesa).completos === 4 && loQueSobra(mesa(4, 6)) === 'sobran 2 panes' && loQueSobra(mesa(4, 6), true) === 'sobran 2 N₂');
ok('las 16 mesas del sándwich caben: 2 panes de molde son 1 pan y 1 lámina, 3 vienesas', [2, 4, 6, 8].every((p) => [1, 2, 3, 4].every((q) => p / 2 <= TOPE.pan && 3 * q <= TOPE.vienesa && mesa(p / 2, 3 * q).veces === Math.min(p / 2, q))));
ok('se dice bien en singular y cuando no sobra nada', loQueSobra(mesa(2, 7)) === 'sobra 1 vienesa' && loQueSobra(mesa(2, 6)) === 'no sobra nada' && loQueSobra(mesa(1, 5)) === 'sobran 2 vienesas' && loQueSobra(mesa(1, 2)) === 'sobran 1 pan y 2 vienesas', loQueSobra(mesa(1, 2)));

/* ---------- errores (Regla 4) ---------- */
ok('«lo que hay menos» solo es un error cuando limita el otro', errorDe(mesa(4, 6), 'pan') === 'hay-menos' && errorDe(mesa(4, 6), 'vienesa') === null && errorDe(mesa(2, 9), 'pan') === null && errorDe(mesa(2, 6), 'pan') === null);
ok('declara 2 errores completos', Object.keys(ERRORES).length === 2 && !fallasDeErrores(ERRORES).length, fallasDeErrores(ERRORES).join());
{ let p = { pan: 1, vienesa: 3 }; const esc = { errores: ERRORES, montar: (q) => { p = q; }, foto: () => ({ ...p }) }; consecuencia(esc, 'hay-menos'); const m = mesa(p.pan, p.vienesa); ok('1 · sobra justo lo que se creía limitante', m.limita === 'vienesa' && m.sobra.pan === 2 && p.pan < p.vienesa); consecuencia(esc, 'se-pegan'); ok('2 · la lupa queda con los enlaces de una fila cortados', p.mol && p.van > 0 && p.van < 1); }
ok('tres retos propios, sin tocar los de los globos', RETOS_M1['estequiometria-limitante'].mas.map((r) => r.id).join() === 'completos-1,completos-2,completos-3' && RETOS_M1['estequiometria-limitante'].retos.every((r) => !r.id.startsWith('completos')));

console.log(mal ? `\n${mal} fallas de ${n}` : `Completos: ${n} comprobaciones\n\nTodo bien`);
process.exit(mal ? 1 : 0);
