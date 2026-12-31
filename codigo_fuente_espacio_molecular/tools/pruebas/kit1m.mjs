// El kit de 1.° medio (1.7.0): cada pieza se arma sola, respeta sus topes, no deja memoria y cumple las reglas de las capas y de los errores.
//   node --no-warnings tools/pruebas/kit1m.mjs
import { THREE } from './sin-navegador.mjs';
import { diorama, crearCapas, FONDOS } from '../../src/modos/escenas/kit_diorama.js';
import { SONDAS, estadoDe } from '../../src/modos/escenas/kit_medidor.js';
import { emisor, NOMBRES, TOPE, cuantas } from '../../src/modos/escenas/kit_emisor.js';
import { queCabe, lugaresEn, acomodar, lupa } from '../../src/modos/escenas/kit_lupa.js';
import { fallasDeErrores, consecuencia } from '../../src/modos/escenas/kit_errores.js';
import { ERRORES } from '../../src/modos/escenas/quemador.js';
import { estado } from '../../src/modos/escenas/quemador_calc.js';
import { taller } from '../../src/modos/escenas/taller.js';
import { crearSesion } from '../../src/sesion.js';
import { especie } from '../../src/modos/escenas/reac_datos.js';
import { radioDe } from '../../src/modos/escenas/reac_comun.js';
import { RETOS_M1 } from '../../src/modos/escenas/retos_m1.js';
import fs from 'node:fs';

let mal = 0, n = 0;
const ok = (que, v, extra = '') => { n++; if (!v) { mal++; console.log(`MAL  ${que}${extra !== '' ? `  → ${extra}` : ''}`); } };
const tri = (o) => { let t = 0; o.traverse((q) => { if (q.isMesh) { const g = q.geometry, c = (g.index ? g.index.count : g.attributes.position.count) / 3; t += c * (q.isInstancedMesh ? q.instanceMatrix.count : 1); } }); return Math.round(t); };
// lo que se crea y lo que se suelta: cada geometría, material o textura avisa cuando se libera
const vivos = new Set();
const seguir = (tl) => { const g = tl.guardar; tl.guardar = (x) => { vivos.add(x); if (x.addEventListener) x.addEventListener('dispose', () => vivos.delete(x)); return g(x); }; return tl; };
const conTaller = (f) => { const G = new THREE.Group(), tl = seguir(taller(G)), r = f(tl, G); tl.salir(); return r; };

/* ---------- diorama ---------- */
conTaller((tl) => {
  const D = diorama(tl, { ancho: 8, fondo: 3.5, capas: [[0.2, '#E9E2D4'], [0.5, '#A8896A'], [0.4, '#777777']], apoyos: [[0, 0, 1, 1]] }), c = new THREE.Box3().setFromObject(D.base);
  ok('base de hasta 6.000 triángulos', tri(D.g) <= 6000, tri(D.g)); ok('la cubierta queda en y = 0 y las capas bajan', Math.abs(c.max.y) < 1e-6 && Math.abs(c.min.y + 1.1) < 1e-6 && Math.abs(D.alto - 1.1) < 1e-9, `${c.min.y} ${c.max.y}`);
  ok('tres lugares: fenómeno, lupa y medidores', Object.keys(D.anclas).join() === 'fenomeno,lupa,medidores' && Object.values(D.anclas).every((a) => a.isObject3D && a.parent === D.g));
});
ok('la lupa tiene fondo y orilla en los 6 temas', ['claro', 'noche', 'pizarra', 'papel', 'contraste', 'daltonismo'].every((t) => FONDOS[t] && FONDOS[t].length === 2));

/* ---------- regla de las capas ---------- */
{
  const memoria = crearSesion(), L = [], c = crearCapas({ alCambiar: (v) => L.push([v.lupa, v.ecuacion, v.nivel].join()), memoria });
  c.avisar(); ok('abre con dos: el fenómeno y su medida', L.join('|') === 'false,false,2', L.join('|'));
  c.avanzar(1); ok('lo primero suma la lupa y nada más', c.ver().lupa && !c.ver().ecuacion); c.avanzar(1); ok('repetir lo mismo no avanza', !c.ver().ecuacion && L.length === 2, L.join('|'));
  c.avanzar(2); ok('el paso siguiente suma la ecuación', c.ver().ecuacion && c.nivel() === 3); c.avanzar(1); ok('nunca retrocede sola', c.ver().ecuacion);
  c.volver(); ok('volver la deja como al abrir', !c.ver().lupa && !c.ver().ecuacion); c.ponerTodo(true); ok('«Ver todo junto» muestra las tres', c.ver().lupa && c.ver().ecuacion && c.todo);
  const otra = crearCapas({ memoria }); ok('se recuerda al entrar a otra sección', otra.todo && otra.ver().ecuacion); otra.ponerTodo(false); ok('y se apaga para todas', !crearCapas({ memoria }).todo);
  ok('no queda guardado en el equipo: al abrir de nuevo la app parte apagado', !crearCapas({ memoria: crearSesion() }).todo);
  const dos = crearCapas({ capas: 2, memoria: crearSesion() }); dos.avanzar(2); ok('una escena sin ecuación se queda en dos', !dos.ver().ecuacion && dos.nivel() === 2);
}

/* ---------- medidores ---------- */
ok('las 8 sondas del plan', ['ph', 'n', 'o2', 'humedad', 'co', 'uv', 'mn', 'cu'].every((k) => SONDAS[k] && SONDAS[k].nombre && SONDAS[k].max > SONDAS[k].min && Number.isInteger(SONDAS[k].d)));
ok('estados con límite por arriba', [[0, 'bien'], [1, 'cuidado'], [50, 'peligro'], [80, 'peligro']].every(([v, s]) => estadoDe(v, { sobre: 0, peligro: 50 }) === s));
ok('estados con límite por abajo y sin límite', estadoDe(3, { bajo: 5 }) === 'cuidado' && estadoDe(5, { bajo: 5 }) === 'bien' && estadoDe(99, null) === 'bien');
{ const t = fs.readFileSync(new URL('../../src/modos/escenas/kit_medidor.js', import.meta.url), 'utf8'), s = [...t.match(/const ESTADOS = \{(.*)\}/)[1].matchAll(/\['([^']+)', '([^']+)'\]/g)]; ok('cada estado tiene símbolo y palabra propios, no solo color', s.length === 3 && new Set(s.map((x) => x[1])).size === 3 && new Set(s.map((x) => x[2])).size === 3); }

/* ---------- emisores ---------- */
ok('las siete formas', ['burbujas', 'humo', 'espuma', 'chispas', 'polvo', 'gotas', 'llama'].every((k) => NOMBRES.includes(k)) && NOMBRES.length === 7);
ok('tope de 400 en el computador y 160 en el celular', TOPE === 400 && cuantas(9999) === 400 && cuantas(9999, 160) === 160 && cuantas(30, 160) === 30);
const foto = (E) => Array.from(E.malla.instanceMatrix.array.slice(0, 16 * E.n)).map((x) => x.toFixed(4)).join();
for (const forma of NOMBRES) conTaller((tl) => {
  const E = emisor(tl, { forma, max: 900, ancho: 1, alto: 2, lugares: forma === 'llama' ? Array.from({ length: 24 }, (_, i) => [Math.cos(i), Math.sin(i), i]) : null });
  let mallas = 0; E.g.traverse((o) => { if (o.isMesh) mallas++; });
  ok(`${forma}: una sola malla y hasta 400`, mallas === 1 && E.malla.isInstancedMesh && E.n === (forma === 'llama' ? 48 : 400), `${mallas} ${E.n}`);
  E.vivir(0, 1); const a = foto(E), t0 = E.reloj; E.vivir(0, 1); ok(`${forma}: con la pizarra encendida (dt = 0) no se mueve`, foto(E) === a && E.reloj === t0);
  ok(`${forma}: sin valores rotos`, !/NaN|Infinity/.test(a));
  for (let i = 0; i < 30; i++) E.vivir(1 / 30, 1); ok(`${forma}: se mueve con el tiempo`, forma === 'llama' ? E.mat.uniforms.uT.value > t0 : foto(E) !== a);
});

{ // «Necesito calma»: una pose fija, con la misma cantidad
  const { ponerAcceso } = await import('../../src/accesibilidad.js'), crear = (tl, forma) => emisor(tl, { forma, max: 40, ancho: 1, alto: 2, lugares: [[0, 0, 0], [1, 0, 1]] });
  for (const forma of NOMBRES) conTaller((tl) => { const E = crear(tl, forma); ponerAcceso({ calma: { sonido: false } }); E.vivir(1 / 30, 1); const a = foto(E), t = E.reloj, n0 = E.n; for (let i = 0; i < 40; i++) E.vivir(1 / 30, 1); ok(`${forma}: en calma queda en una pose`, foto(E) === a && E.reloj === t && E.n === n0 && (forma !== 'llama' || E.mat.uniforms.uVivo.value === 0)); ponerAcceso({ calma: null }); E.vivir(1 / 30, 1); ok(`${forma}: al salir de la calma sigue`, E.reloj > t); });
}

/* ---------- lupa ---------- */
for (let k = 1; k <= 60; k++) { const L = lugaresEn(k); let cerca = 9; L.lugares.forEach((p, i) => L.lugares.slice(i + 1).forEach((q) => { cerca = Math.min(cerca, Math.hypot(p[0] - q[0], p[1] - q[1])); })); ok(`${k} moléculas: caben en el vidrio y no se enciman`, L.lugares.length === k && L.lugares.every(([x, y]) => Math.hypot(x, y) < 0.97) && cerca >= L.espacio * 0.99, `${L.lugares.length} ${cerca}`); }
{
  const r = queCabe([['ch4', 40], ['o2', 80], ['co', 1]], 30), t = r.lista.reduce((s, x) => s + x[1], 0);
  ok('si no caben, se achican todos y se dice cuántas faltan', t <= 31 && r.sobran === 121 - t && r.lista.every((x) => x[1] >= 1), JSON.stringify(r)); ok('si caben, no cambia nada', queCabe([['ch4', 6]], 30).sobran === 0);
}
// nada encima de nada: ni dos moléculas entre sí ni una molécula con el aro, en todo el recorrido de la perilla y con la lupa llena
for (const [que, listas] of [...Array.from({ length: 19 }, (_, i) => [`${40 + 5 * i} %`, [estado(40 + 5 * i).particulas.antes, estado(40 + 5 * i).particulas.despues]]), ['60 moléculas', [[['ch4', 20], ['o2', 40]], [['co2', 20], ['h2o', 40]]]], ['12 CO₂', [[['co2', 12]], [['co2', 12]]]]]) {
  const { esc, grupos } = acomodar(listas, 3);
  grupos.forEach(({ at }, q) => {
    let peor = 9, orilla = 0; at.forEach((p, i) => { orilla = Math.max(orilla, Math.hypot(p.x, p.y) + radioDe(p.s) * esc); at.slice(i + 1).forEach((o) => { if (p.cx !== o.cx || p.cy !== o.cy) peor = Math.min(peor, Math.hypot(p.x - o.x, p.y - o.y) - (radioDe(p.s) + radioDe(o.s)) * esc); }); });
    ok(`${que}, ${q ? 'lo que sale' : 'lo que entra'}: sin moléculas encimadas ni sobre el aro`, peor > -0.02 && orilla < 3 * 0.985, `${peor.toFixed(3)} · ${orilla.toFixed(2)}`);
    ok(`${que}, ${q ? 'lo que sale' : 'lo que entra'}: están todas`, at.length === listas[q].reduce((s, [k, m]) => s + m * especie(k).at.length, 0));
  });
}
for (let a = 40; a <= 130; a += 5) conTaller((tl) => {
  const p = estado(a).particulas, L = lupa(tl, { receta: p, r: 3 }), nAt = p.antes.reduce((s, [k, m]) => s + m * especie(k).at.length, 0);
  let bolas = 0; const mira = () => { bolas = 0; L.g.traverse((o) => { if (o.isInstancedMesh && o.userData.conSimbolo) bolas += o.count; }); return bolas; };
  for (const k of [0, 0.25, 0.6, 1]) { L.poner(k); ok(`${a} % en k = ${k}: están todos los átomos`, mira() === nAt, `${bolas} de ${nAt}`); }
  ok(`${a} %: nada sobra y hasta 30 moléculas`, L.sobran === 0 && L.moleculas <= 30);
});

/* ---------- errores con efecto ---------- */
ok('A1 declara 2 errores completos', fallasDeErrores(ERRORES).length === 0, fallasDeErrores(ERRORES).join());
ok('se nota un error sin efecto o sin explicación', fallasDeErrores({ a: { ...ERRORES['poco-aire'], efecto: null }, b: { ...ERRORES['muy-poco-aire'], explica: '' } }).length === 2 && fallasDeErrores({ a: ERRORES['poco-aire'] }).length === 1);
{
  let e = estado(110); const esc = { errores: ERRORES, poner: (a) => { e = estado(a); }, foto: () => ({ llama: e.macro.mezcla, hollin: e.macro.hollin, co: e.medidas.co }) };
  for (const id of Object.keys(ERRORES)) { e = estado(110); const c = consecuencia(esc, id); ok(`${id}: la escena cambia y queda en ese error`, JSON.stringify(c.antes) !== JSON.stringify(c.despues) && e.error === id, `${e.error}`); }
  ok('un error que no existe no rompe', consecuencia(esc, 'nada') === null);
}

/* ---------- cada escenario trae sus cinco partes ---------- */
const ESCENARIOS = { 'quemador.js': 'cotidianas-combustion' }; // uno por ficha: se agrega aquí al construirlo
{
  const PARTES = { fenomeno: /\bdiorama\(tl/, lupa: /\blupa\(tl/, medidores: /\btablero\(medidores/, errores: /\bconsecuencia\(esc/, retos: /\btableroRetos\(app/ }, faltan = (t) => Object.keys(PARTES).filter((k) => !PARTES[k].test(t));
  for (const [a, k] of Object.entries(ESCENARIOS)) {
    const t = fs.readFileSync(new URL(`../../src/modos/escenas/${a}`, import.meta.url), 'utf8');
    ok(`${a}: fenómeno, lupa, medidores, errores y retos`, !faltan(t).length, faltan(t).join()); ok(`${a}: tiene retos en la ficha del docente`, !!RETOS_M1[k]); ok(`${a}: sus cuentas están aparte, sin gráficos`, !/three|document\./.test(fs.readFileSync(new URL(`../../src/modos/escenas/${a.replace('.js', '_calc.js')}`, import.meta.url), 'utf8')));
    ok(`${a}: si falta una, esta prueba lo dice`, faltan(t.replace(PARTES.lupa, 'nada(')).join() === 'lupa');
  }
  ok('todo escenario con retos está en esta lista', Object.keys(RETOS_M1).every((k) => Object.values(ESCENARIOS).includes(k)));
}

/* ---------- memoria: todo lo creado se suelta ---------- */
ok('entrar y salir no deja geometrías, materiales ni texturas', vivos.size === 0, [...vivos].slice(0, 6).map((x) => x.type || x.constructor.name).join());

console.log(mal ? `\n${mal} fallas de ${n}` : `Kit de 1.° medio: ${n} comprobaciones\n\nTodo bien`);
process.exit(mal ? 1 : 0);
