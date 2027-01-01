// C2 · La caja de pigmentos (1.7.0, OA 19): qué polvo es, cómo se llama en los tres sistemas, cuánto tiene cada elemento y qué le pasa con los años. Un
// solo estado del que salen el cuadro, los medidores, la lupa y los nombres. Sin página ni gráficos: la prueba es tools/pruebas/pigmentos.mjs.
// Los años, la luz y la humedad siguen un modelo sencillo de esta app [Diseño]: sirve para comparar, no para fechar un cuadro.
import { combinarIones, deducirEO, ionAnion, ionCation } from './nomenclatura_calc.js';

// El manganeso(IV) no está entre los iones de la Fábrica: su óxido se declara aquí, con la misma forma que los demás
const MN = { c: { formula: 'MnO2', clase: 'binario', familia: 'óxido', comun: 'pirolusita', enlace: 'iónico', eo: { Mn: 4, O: -2 }, tambien: {}, nombres: { tradicional: null, stock: 'óxido de manganeso(IV)', sistematica: 'dióxido de manganeso' } }, cat: { ...ionCation('Mn2'), id: 'Mn4', carga: 4, tx: 'Mn⁴⁺' }, an: ionAnion('O'), nC: 1, nA: 2 };
// color: [nombre del color, tono, tono claro] · trama: el dibujo que lo distingue aunque no se vea el color · zona: lo que pinta en el cuadro
const P = (id, r, nombre, corto, color, tono, trama, zona, uso) => ({ id, r, f: r.c.formula, nombre, corto, color, tono, trama, zona, uso });
export const PIGMENTOS = [
  P('cds', combinarIones('Cd2', 'S'), 'amarillo de cadmio', 'Amarillo', 'amarillo', '#F5B400', 'rayas', 'El sol', 'Se fabrica desde el siglo XIX. Lo usaron Van Gogh, Picasso y Matisse.'),
  P('fe2o3', combinarIones('Fe3', 'O'), 'ocre rojo', 'Ocre', 'café rojizo', '#A4452A', 'puntos', 'Los cerros', 'Es el mineral hematita. Está en las pinturas rupestres.'),
  P('mno2', MN, 'negro de manganeso', 'Negro', 'negro', '#2F2A28', 'cruces', 'El tronco', 'Es el mineral pirolusita. También se usó en cuevas.'),
  P('caco3', combinarIones('Ca2', 'CO3'), 'blanco de cal', 'Blanco', 'blanco', '#F7F4EA', 'lisa', 'La casa', 'Es caliza molida. Sirve también para encalar muros.'),
  P('cu2o', combinarIones('Cu1', 'O'), 'cuprita', 'Cuprita', 'rojo rubí', '#9B1C31', 'cuadros', 'El techo', 'Es un mineral de cobre, de color rojo rubí.'),
];
export const pigmento = (id) => PIGMENTOS.find((p) => p.id === id);
export const ANIOS = [0, 50, 100];
export const ECUACION = 'CdS + 2 O₂ → CdSO₄';
/** Siempre a la vista, sin abrir «Leer». Fuente: ATSDR (s. f.) */
export const AVISO = {
  titulo: 'El cadmio es tóxico.', corto: 'Esto no se hace en el liceo.',
  largo: 'Respirar su polvo daña los pulmones. Con una exposición larga enferma los riñones, debilita los huesos y puede causar cáncer.',
};
/** Las dos explicaciones publicadas (Physics World, 2015; Pouyet y otros, 2015). Van siempre juntas */
export const EXPLICACIONES = [
  'La luz y el aire húmedo cambiaron el CdS en CdSO₄, que no tiene color.',
  'Ese sulfato ya estaba: son restos de cuando se fabricó el pigmento.',
];
export const PREGUNTA = '¿Cómo se podrían distinguir?';

/** Qué parte del amarillo ya cambió (0 a 1). En este modelo hacen falta las dos cosas: luz y humedad */
export const cambio = (id, anios, luz, humedad) => (id === 'cds' && luz && humedad ? (0.8 * Math.min(100, Math.max(0, anios))) / 100 : 0);
const N = 5; // partículas de CdS en la lupa: con 5, el 40 % y el 80 % son partículas enteras

/** pintura({ pig, anios, luz, humedad, proteccion, moliendo }) → todo lo que muestra la escena */
export function pintura({ pig = 'fe2o3', anios = 0, luz = true, humedad = true, proteccion = true, moliendo = false } = {}) {
  const p = pigmento(pig), f = cambio(pig, anios, luz, humedad), n = Math.round(N * f), polvo = !moliendo ? 0 : proteccion ? 4 : 90;
  return {
    pig: p, anios, luz, humedad, proteccion, f, error: pig === 'cds' && moliendo && !proteccion ? 'polvo-cadmio' : f > 0 ? 'palidece' : null,
    macro: { tono: p.tono, palidez: f, para: pig === 'cds' && !proteccion },
    medidas: { polvo, queda: Math.round(100 * (1 - f)), anios },
    particulas: n ? { suelta: true, antes: [['cds', N], ['o2', 2 * n]], despues: [...(N > n ? [['cds', N - n]] : []), ['cdso4', n]] } : null,
    simbolos: { formula: p.f, nombres: p.r.c.nombres, eo: eoDe(p.f), ecuacion: n ? ECUACION : '' },
    explicaciones: f > 0 ? EXPLICACIONES : [],
  };
}
/** Estado de oxidación de cada elemento: { Mn: 4, O: −2 } */
export const eoDe = (formula) => deducirEO(formula).eo;
const signo = (q) => `${q < 0 ? '−' : '+'}${Math.abs(q)}`;
export const textoEO = (formula) => Object.entries(eoDe(formula)).sort((a, b) => b[1] - a[1]).map(([s, q]) => `${s} ${signo(q)}`).join(' · ');
/** La cuenta con que se saca: carga del elemento, cuántos átomos hay y cuánto suman los demás */
export function cuentaEO(formula, el) {
  const { eo, suma } = deducirEO(formula), q = eo[el], n = suma.find(([x]) => x === q)[1];
  return { eo: q, n, resto: -q * n };
}
