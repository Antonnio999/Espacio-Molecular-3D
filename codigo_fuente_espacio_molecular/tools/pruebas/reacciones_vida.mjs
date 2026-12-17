// Cuentas de “Reacciones en la vida diaria” (OA 17): ningún átomo se crea ni se pierde, el pH de la neutralización
// y el modelo de choques (más temperatura, más partículas, catalizador y más superficie = más rápido).
//   node --no-warnings tools/pruebas/reacciones_vida.mjs
import { REACC, atomosDe, ecuacion, especie, ph, colorRepollo, H_INICIAL } from '../../src/modos/escenas/reac_datos.js';
import { simular, productosEn, superficie } from '../../src/modos/escenas/choques_calc.js';
import { buscarOA, OAS } from '../../src/curriculo.js';

let mal = 0;
const comprobar = (nombre, ok, detalle = '') => { if (!ok) mal++; console.log(`${ok ? 'bien' : 'MAL '} ${nombre}${ok ? '' : ` → ${detalle}`}`); };

for (const [id, r] of Object.entries(REACC)) {
  const a = atomosDe(r.r), b = atomosDe(r.p);
  const ok = [...new Set([...Object.keys(a), ...Object.keys(b)])].every((s) => a[s] === b[s]);
  comprobar(`${id}: ${ecuacion(id)}`, ok, `${JSON.stringify(a)} ≠ ${JSON.stringify(b)}`);
}
comprobar('cada enlace apunta a un átomo que existe', Object.values(REACC).every((r) => [...r.r, ...r.p].every(([k]) => k === 'C8H18' || especie(k).b.every(([i, j]) => especie(k).at[i] && especie(k).at[j]))));

comprobar('el vaso parte ácido (pH 2) y rojo', Math.abs(ph(H_INICIAL) - 2) < 0.01 && colorRepollo(ph(H_INICIAL)).nombre === 'rojo', String(ph(H_INICIAL)));
comprobar('al neutralizar queda pH 7 y morado', ph(0) === 7 && colorRepollo(ph(0)).nombre === 'morado');
comprobar('una gota de más lo deja básico y verde', ph(-1) > 10 && colorRepollo(ph(-1)).nombre === 'verde', `${ph(-1)} ${colorRepollo(ph(-1)).nombre}`);
comprobar('el pH solo sube al agregar base', Array.from({ length: 24 }, (_, i) => ph(12 - i)).every((v, i, l) => !i || v >= l[i - 1]));

// promedio de productos a los 6 segundos, con varias semillas
const media = (op) => [1, 2, 3, 4, 5, 6].reduce((s, semilla) => s + productosEn(simular({ ...op, semilla }), 6), 0) / 6;
const base = media({ temp: 'templada' });
comprobar('más temperatura, más rápido', media({ temp: 'caliente' }) > base && base > media({ temp: 'fria' }), `${media({ temp: 'fria' })} · ${base} · ${media({ temp: 'caliente' })}`);
comprobar('más partículas, más productos', media({ muchas: true }) > media({ muchas: false }));
comprobar('con catalizador, más rápido', media({ muchas: false, catalizador: true }) > media({ muchas: false }));
comprobar('superficie: entero < en trozos < molido', superficie(1) < superficie(4) && superficie(4) < superficie(16), `${superficie(1)} ${superficie(4)} ${superficie(16)}`);
const solido = (trozos) => media({ tipo: 'solido', trozos });
comprobar('molido reacciona más que entero', solido(16) > solido(4) && solido(4) > solido(1), `${solido(1)} ${solido(4)} ${solido(16)}`);
comprobar('la simulación se repite igual (para pausar y retroceder)', productosEn(simular({ semilla: 7 }), 9) === productosEn(simular({ semilla: 7 }), 9));
const s = simular({ muchas: true });
comprobar('nunca hay más productos que parejas', s.fotos.at(-1).productos <= s.maximo, `${s.fotos.at(-1).productos}/${s.maximo}`);

const oa = OAS.find((o) => o.id === '1m-17');
comprobar('el OA 17 lleva las 8 secciones nuevas y “Reacciones y ecuaciones”', oa.secciones.length === 9);
for (const q of ['fermentacion', 'combustion incompleta', 'clavo', 'repollo', 'lluvia acida', 'efecto invernadero', 'esmog', 'neutralisacion', 'catalizador', 'levadura', 'calefactor', 'OA 17']) {
  comprobar(`buscar “${q}” encuentra el OA 17`, buscarOA(q).some((o) => o.id === '1m-17'), buscarOA(q).map((o) => o.id).join(' ') || 'nada');
}

console.log(mal ? `\n${mal} fallas` : '\nTodo bien');
process.exit(mal ? 1 : 0);
