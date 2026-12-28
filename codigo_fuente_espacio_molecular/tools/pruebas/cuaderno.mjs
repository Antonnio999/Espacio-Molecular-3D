// Cuaderno de laboratorio: el CSV que abre Excel en español de Chile, nombres de archivo, topes y lectura de tablas.
//   node --no-warnings tools/pruebas/cuaderno.mjs
import * as C from '../../src/cuaderno_calc.js';

let mal = 0, n = 0;
const caso = (que, real, esperado) => {
  n++;
  if (JSON.stringify(real) !== JSON.stringify(esperado)) { mal++; console.log(`MAL  ${que}\n   dio:      ${JSON.stringify(real)}\n   esperaba: ${JSON.stringify(esperado)}`); }
};

/* ---------- CSV ---------- */
const csv = C.armarCSV([['a', 'b'], [1.5, 'x;y']]);
caso('BOM al principio', csv.charCodeAt(0), 0xFEFF);
caso('en bytes es EF BB BF', [...new TextEncoder().encode(csv).slice(0, 3)], [0xEF, 0xBB, 0xBF]);
caso('separador ; y líneas CRLF', csv.slice(1), 'a;b\r\n1,5;"x;y"\r\n');
caso('coma decimal en números', C.celdaCSV(3.1416), '3,1416');
caso('número negativo sin apóstrofo', [C.celdaCSV(-3.5), C.celdaCSV('-3,5'), C.celdaCSV('+2'), C.celdaCSV('-3.5')], ['-3,5', '-3,5', '+2', '-3.5']);
caso('menos tipográfico pasa a número', C.celdaCSV('−12,4'), '-12,4');
caso('miles con punto sigue siendo número', C.celdaCSV('-1.234,5'), '-1.234,5');
caso('fórmulas quedan como texto', ['=1+1', '+A1', '-cmd', '@SUMA(A1)', ' =2', '\t=3'].map(C.celdaCSV), ["'=1+1", "'+A1", "'-cmd", "'@SUMA(A1)", "' =2", "'\t=3"]);
caso('fórmula con ; y comillas', C.celdaCSV('=HIPERVINCULO("x";"y")'), '"\'=HIPERVINCULO(""x"";""y"")"');
caso('comillas y saltos de línea', C.celdaCSV('dijo "hola"\nfin'), '"dijo ""hola""\nfin"');
caso('tildes y subíndices pasan igual', C.celdaCSV('Ácido sulfúrico H₂SO₄'), 'Ácido sulfúrico H₂SO₄');
caso('vacíos', [C.celdaCSV(null), C.celdaCSV(undefined), C.celdaCSV(NaN), C.celdaCSV(0)], ['', '', '', '0']);

/* ---------- el cuaderno completo ---------- */
const t0 = new Date(2026, 11, 17, 10, 42).getTime();
const entradas = [
  { tipo: 'nota', fecha: t0, seccion: 'Enlace iónico', oa: 'OA 13', titulo: 'Mi predicción', texto: '=el sodio cede un electrón' },
  { tipo: 'datos', fecha: t0, seccion: 'Temperatura y equilibrio', oa: 'OA 11', titulo: 'Temperaturas', texto: '', tabla: { titulo: 'Temperaturas', columnas: ['segundos', 'agua (°C)'], filas: [[0, 80], [1.5, 61.2]] } },
];
const todo = C.csvDelCuaderno(entradas);
const lineas = todo.slice(1).split('\r\n');
caso('cabecera del cuaderno', lineas[0], 'Fecha;Hora;Sección;OA;Tipo;Título;Texto');
caso('la nota', lineas[1], "17-12-2026;10:42;Enlace iónico;OA 13;Nota;Mi predicción;'=el sodio cede un electrón");
caso('los datos van aparte', lineas.slice(3, 8), ['', 'Datos: Temperaturas;Temperatura y equilibrio;17-12-2026 10:42', 'segundos;agua (°C)', '0;80', '1,5;61,2']);
caso('CSV de una sola tabla', C.csvDeTabla(entradas[1].tabla).slice(1), 'segundos;agua (°C)\r\n0;80\r\n1,5;61,2\r\n');

/* ---------- nombres de archivo ---------- */
caso('nombre del CSV', C.nombreArchivo('', 'csv', t0), 'Cuaderno 2026-12-17 10.42.csv');
caso('nombre con sección', C.nombreArchivo('Enlace iónico', 'png', t0), 'Cuaderno · Enlace iónico 2026-12-17 10.42.png');
caso('sin caracteres prohibidos', /[<>:"/\\|?*]/.test(C.nombreArchivo('¿Binario: o/ternario?', 'png', t0)), false);

/* ---------- topes ---------- */
const lleno = (tipo, k) => Array.from({ length: k }, () => ({ tipo }));
caso('tope de imágenes', [C.puedeAgregar(lleno('captura', 39), 'captura').ok, C.puedeAgregar(lleno('captura', 40), 'captura').ok], [true, false]);
caso('las notas no cuentan como imágenes', C.puedeAgregar(lleno('captura', 40), 'nota').ok, true);
caso('tope de entradas', [C.puedeAgregar(lleno('nota', 299), 'nota').ok, C.puedeAgregar(lleno('nota', 300), 'nota').ok], [true, false]);
const muchas = Array.from({ length: 1300 }, (_, i) => [i]);
const pocas = C.limitarFilas(muchas);
caso('500 filas como máximo, con la primera y la última', [pocas.length, pocas[0][0], pocas[499][0]], [500, 0, 1299]);

/* ---------- gráfico en vivo ---------- */
caso('columnas con unidad y valores', C.tablaDeGrafico({ titulo: 'pH del vaso', ejeX: 'gotas agregadas', unidad: '', decimales: 1, series: [{ nombre: 'pH' }], hist: [{ t: 0, v: [13] }, { t: 2.345, v: [12.345] }] }),
  { titulo: 'pH del vaso', columnas: ['gotas agregadas', 'pH'], filas: [[0, 13], [2.35, 12.3]] });
caso('dos curvas en °C', C.tablaDeGrafico({ titulo: 'T', ejeX: 'segundos', unidad: '°C', series: [{ nombre: 'caliente' }, { nombre: 'fría' }], hist: [{ t: 1, v: [50, 20] }] }).columnas, ['segundos', 'caliente (°C)', 'fría (°C)']);

/* ---------- lector de .tablita (una tabla de mentira con lo mínimo que lee) ---------- */
const celda = (tag, t, colSpan = 1) => ({ tagName: tag, textContent: t, colSpan });
const fila = (celdas, thead = false) => ({ querySelectorAll: () => celdas, closest: (s) => (s === 'thead' && thead ? {} : null) });
const tabla = (filas) => ({ querySelectorAll: () => filas });
caso('tabla con thead y columna de botones vacía', C.tablaDeElemento(tabla([
  fila([celda('TH', 'Grupo'), celda('TH', ' Antes (g) '), celda('TH', '')], true),
  fila([celda('TD', 'Grupo 1'), celda('TD', '12,5'), celda('TD', '')]),
  fila([celda('TD', 'Grupo 2'), celda('TD', '12,4'), celda('TD', '')]),
]), 'Datos de laboratorio'), { titulo: 'Datos de laboratorio', columnas: ['Grupo', 'Antes (g)'], filas: [['Grupo 1', '12,5'], ['Grupo 2', '12,4']] });
caso('tabla sin encabezado y con colspan', C.tablaDeElemento(tabla([fila([celda('TD', 'a'), celda('TD', 'b')]), fila([celda('TD', 'c', 2)])]), 'x'),
  { titulo: 'x', columnas: ['Columna 1', 'Columna 2'], filas: [['a', 'b'], ['c', '']] });
caso('con los nombres tapados se guarda el texto de verdad', C.tablaDeElemento(tabla([fila([celda('TH', '…')], true), fila([celda('TD', '…')])]), 'Gases', (c) => (c.tagName === 'TH' ? 'Gas' : 'Nitrógeno')),
  { titulo: 'Gases', columnas: ['Gas'], filas: [['Nitrógeno']] });
caso('primera fila de solo th sirve de encabezado', C.tablaDeElemento(tabla([fila([celda('TH', 'n'), celda('TH', 'masa')]), fila([celda('TD', '1'), celda('TD', '2')])]), 't').columnas, ['n', 'masa']);

console.log(mal ? `\n${mal} fallas de ${n}` : `bien ${n} casos\n\nTodo bien`);
process.exit(mal ? 1 : 0);
