// Cuentas de “Conservación de la masa” (OA 18): balanza según el recipiente, átomos dentro y fuera, empuje, asado y datos.
//   node --no-warnings tools/pruebas/conservacion.mjs
import * as C from '../../src/modos/escenas/conservacion_calc.js';
import { balance, masasDeEcuacion, redondear } from '../../src/modos/escenas/estequio_calc.js';

let mal = 0, n = 0;
const comprobar = (nombre, ok, detalle = '') => { n++; if (!ok) mal++; console.log(`${ok ? 'bien' : 'MAL '} ${nombre}${ok ? '' : ` → ${detalle}`}`); };
const igual = (nombre, a, b) => comprobar(`${nombre} = ${JSON.stringify(b)}`, JSON.stringify(a) === JSON.stringify(b), JSON.stringify(a));
const cerca = (nombre, a, b, d = 5e-3) => comprobar(`${nombre} = ${b}`, Math.abs(a - b) <= d, String(a));
const suma = (l) => l.reduce((a, x) => a + x, 0);

for (const r of Object.values(C.REACCIONES)) {
  const m = masasDeEcuacion(r.ec);
  comprobar(`${r.id}: la ecuación está balanceada y pesa igual a los dos lados`, balance(r.ec).ok && Math.abs(suma(m.r) - suma(m.p)) < 1e-9);
}

/* ---------- los átomos no se crean ni se destruyen ---------- */
for (const id of Object.keys(C.REACCIONES)) {
  for (const rec of C.RECIPIENTES.filter((x) => C.admite(id, x))) {
    const fin = C.atomosModelo(id, rec);
    const ok = [0, 0.2, 0.5, 0.8, 1].every((k) => {
      const a = C.atomosModelo(id, rec, { k });
      return Object.keys(fin.total).every((s) => a.dentro[s] + a.fuera[s] === fin.total[s] && a.dentro[s] >= 0 && a.fuera[s] >= 0);
    });
    comprobar(`${id} ${rec}: dentro + fuera no cambia`, ok, JSON.stringify(fin));
  }
}
igual('abierto, vinagre: salen 3 CO₂ del modelo', C.atomosModelo('bicarbonato', 'abierto').fuera.C, 3);
igual('tapado, vinagre: nada fuera', Object.values(C.atomosModelo('bicarbonato', 'tapon').fuera).every((v) => v === 0), true);
igual('virutilla abierta: antes de arder el O₂ está fuera', [C.atomosModelo('herrumbre', 'abierto', { k: 0 }).fuera.O, C.atomosModelo('herrumbre', 'abierto', { k: 1 }).fuera.O], [12, 0]);
comprobar('el globo no se usa con la virutilla', !C.admite('herrumbre', 'globo') && C.admite('bicarbonato', 'globo'));

/* ---------- el gas ---------- */
const co2 = C.gasDe('bicarbonato', 1.5);
cerca('CO₂ de 1,50 g de bicarbonato (g)', co2.g, 0.7858, 5e-4);
cerca('en mol', co2.mol, 0.01786, 5e-5);
cerca('en litros a 20 °C', co2.litros, 0.4296, 5e-4);
cerca('empuje sobre el globo (g)', co2.empuje, 0.5155, 5e-4);
comprobar('el precipitado no tiene gas', C.gasDe('precipitado', 2.22) === null);
cerca('O₂ que toman 2,00 g de hierro (g)', C.gasDe('herrumbre', 2).g, 0.8596, 5e-4);
cerca('tapado, arde cerca del 8 % del hierro', C.alcanceTapado(), 0.081, 1e-3);

/* ---------- la balanza ---------- */
const L = (reaccion, recipiente, o) => C.lectura({ reaccion, recipiente, ...o });
igual('antes: vinagre abierto, con tapón y con globo', C.RECIPIENTES.map((x) => L('bicarbonato', x, { k: 0 }).lectura), [115.62, 115.62, 117.72]);
igual('después: vinagre abierto baja 0,79 g', L('bicarbonato', 'abierto').lectura, 114.83);
igual('después: con tapón no cambia', L('bicarbonato', 'tapon').lectura, 115.62);
igual('después: con globo marca 0,52 g menos', L('bicarbonato', 'globo').lectura, 117.2);
igual('con la campana sin aire vuelve a la inicial', L('bicarbonato', 'globo', { vacio: true }).lectura, 117.72);
cerca('el globo no cambia la masa real', L('bicarbonato', 'globo').masaReal, 117.72, 1e-9);
igual('virutilla abierta: sube 0,86 g', redondear(L('herrumbre', 'abierto').lectura - L('herrumbre', 'abierto').inicial, 2), 0.86);
igual('virutilla: con la mitad del hierro sube 0,43 g', redondear(L('herrumbre', 'abierto', { fraccion: 0.5 }).lectura - L('herrumbre', 'abierto').inicial, 2), 0.43);
igual('virutilla tapada: no cambia', L('herrumbre', 'tapon').lectura, L('herrumbre', 'tapon', { k: 0 }).lectura);
for (const x of C.RECIPIENTES) igual(`precipitado ${x}: no cambia`, L('precipitado', x).lectura, L('precipitado', x, { k: 0 }).lectura);

/* ---------- veredicto y asado ---------- */
igual('veredictos', [[100, 100], [115.62, 115.61], [115.62, 114.83], [36.12, 36.98]].map(([a, b]) => C.veredicto(a, b).estado), ['conserva', 'error', 'perdida', 'ganancia']);
const a = C.asado();
cerca('asado: 117 g de carbono', a.c, 117, 1e-9);
cerca('toman 311,7 g de O₂', a.o2, 311.7, 0.05);
cerca('forman 428,7 g de CO₂', a.co2, 428.7, 0.05);
cerca('la masa se conserva con los gases incluidos', a.antes, a.despues, 1e-9);
comprobar('con más ceniza queda más en la parrilla', C.asado({ carbon: 120, ceniza: 5 }).queda > a.queda && C.asado({ carbon: 500, ceniza: 1 }).co2 > 1800);

/* ---------- mediciones de los grupos ---------- */
igual('causas', C.GRUPOS.map((g) => g.causa), ['balanza', 'gas', 'empuje', 'fuga']);
igual('diferencias (g)', C.GRUPOS.map((g) => C.cuentasGrupo(g).dm), [0.01, 0.79, 0.52, 0.31]);
igual('diferencias (%)', C.GRUPOS.map((g) => redondear(C.cuentasGrupo(g).pct, 2)), [0.01, 0.68, 0.44, 0.27]);
comprobar('el grupo B es lo que da el modelo abierto', C.GRUPOS[1].despues === L('bicarbonato', 'abierto').lectura);
comprobar('el grupo C es lo que da el modelo con globo', C.GRUPOS[2].despues === L('bicarbonato', 'globo').lectura && C.GRUPOS[2].antes === L('bicarbonato', 'globo', { k: 0 }).lectura);
comprobar('cada causa tiene su botón', C.GRUPOS.every((g) => C.CAUSAS.some(([id]) => id === g.causa)));
comprobar('las 4 mejoras abren un montaje que existe', C.MEJORAS.length === 4 && C.MEJORAS.every((m) => C.RECIPIENTES.includes(m.montaje.recipiente)));

console.log(mal ? `\n${mal} fallas de ${n}` : `\nbien ${n} comprobaciones\n\nTodo bien`);
process.exit(mal ? 1 : 0);
