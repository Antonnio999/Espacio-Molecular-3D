// Qué es un toque y qué es girar o acercar la escena (1.7.0): toque_calc.js, y que la app de verdad lo use. Con las hojas bajas del celular
import fs from 'node:fs';
import { crearGesto, alSoltarHoja, TOQUE, HOJA } from '../../src/toque_calc.js';
let bien = 0, mal = 0;
const ver = (ok, que) => { if (ok) bien++; else { mal++; console.error(`FALLA: ${que}`); } };
// un gesto escrito como lista: ['baja', id, x, y, t] · ['mueve', id, x, y] · ['sube', id, x, y, t] · ['corta', id]
const hacer = (pasos, g = crearGesto()) => { let uno = true; for (const [q, id, x, y, t] of pasos) { if (q === 'baja') { g.baja(id, x, y, t, uno); uno = false; } else if (q === 'mueve') g.mueve(id, x, y); else if (q === 'sube') g.sube(id, x, y, t); else g.corta(id); } return g; };

/* ---------- un dedo ---------- */
ver(hacer([['baja', 1, 100, 100, 0], ['sube', 1, 100, 100, 80]]).toque(), 'un dedo quieto y corto es un toque');
for (let a = 0; a < 360; a += 30) for (const [r, si] of [[3, true], [7.9, true], [8.1, false], [40, false]]) {
  const x = 200 + r * Math.cos(a * Math.PI / 180), y = 300 + r * Math.sin(a * Math.PI / 180);
  ver(hacer([['baja', 1, 200, 300, 0], ['mueve', 1, x, y], ['sube', 1, x, y, 120]]).toque() === si, `correrse ${r} px hacia ${a}° ${si ? 'todavía es' : 'ya no es'} un toque`);
}
ver(!hacer([['baja', 1, 100, 100, 0], ['mueve', 1, 160, 100], ['mueve', 1, 100, 100], ['sube', 1, 100, 100, 200]]).toque(), 'ir y volver al mismo lugar es un arrastre');
ver(!hacer([['baja', 1, 100, 100, 0], ['sube', 1, 130, 100, 60]]).toque(), 'soltar lejos no es un toque, aunque no haya llegado ningún movimiento');
ver(hacer([['baja', 1, 0, 0, 1000], ['sube', 1, 0, 0, 1000 + TOQUE.ms]]).toque() && !hacer([['baja', 1, 0, 0, 1000], ['sube', 1, 0, 0, 1001 + TOQUE.ms]]).toque(), 'medio segundo es lo más que dura un toque');
ver(!hacer([['baja', 1, 0, 0, 0]]).toque(50), 'con el dedo todavía apoyado no se decide nada');

/* ---------- dos dedos ---------- */
const pellizco = [['baja', 1, 100, 100, 0], ['baja', 2, 160, 100, 20], ['mueve', 1, 60, 100], ['mueve', 2, 200, 100], ['sube', 1, 60, 100, 200], ['sube', 2, 200, 100, 210]];
ver(!hacer(pellizco).toque() && hacer(pellizco).arrastre(), 'un pellizco no es un toque');
ver(!hacer([['baja', 1, 100, 100, 0], ['baja', 2, 160, 100, 20], ['sube', 2, 160, 100, 80], ['sube', 1, 100, 100, 90]]).toque(), 'dos dedos quietos tampoco');
{ const g = hacer([['baja', 1, 100, 100, 0], ['baja', 2, 160, 100, 20], ['sube', 2, 160, 100, 80]]); ver(!g.toque(90) && g.cuantos() === 1, 'levantar el segundo dedo no deja al primero como toque'); g.sube(1, 100, 100, 95); ver(!g.toque(), 'ni al levantarlo'); }
{ const g = hacer(pellizco); g.baja(3, 50, 50, 500, true); g.sube(3, 50, 50, 560); ver(g.toque() && !g.arrastre(), 'después de un pellizco, el toque que sigue sí cuenta'); }

/* ---------- cuando el sistema interrumpe ---------- */
ver(!hacer([['baja', 1, 0, 0, 0], ['corta', 1]]).toque(), 'un gesto que corta el sistema no es un toque');
{ const g = hacer([['baja', 1, 0, 0, 0]]); g.vacia(); ver(!g.cuantos() && !g.toque(10), 'al salir de la app no queda ningún dedo anotado'); }
{ const g = hacer([['baja', 1, 0, 0, 0]]); g.baja(7, 10, 10, 900, true); g.sube(7, 10, 10, 960); ver(g.toque(), 'un dedo que quedó anotado de antes no estropea el toque siguiente'); }
ver(!crearGesto().toque() && !crearGesto().arrastre(), 'sin dedos no hay toque ni arrastre');

/* ---------- los botones ---------- */
ver(!hacer([['baja', 1, 0, 0, 0], ['mueve', 1, 10, 0], ['sube', 1, 10, 0, 90]]).arrastre(), 'un dedo que tiembla 10 px igual aprieta el botón');
ver(hacer([['baja', 1, 0, 0, 0], ['mueve', 1, 16, 0], ['sube', 1, 16, 0, 90]]).arrastre(), 'uno que resbala 16 px no lo aprieta');
ver(!hacer([['baja', 1, 0, 0, 0], ['sube', 1, 0, 0, 1500]]).arrastre(), 'apretar un botón con calma también vale');

/* ---------- las hojas ---------- */
ver(HOJA.baja <= 0.42 && HOJA.alta < 0.8 && HOJA.alta > HOJA.baja, 'una hoja se abre hasta el 42 % y agrandada no tapa todo');
ver(alSoltarHoja(60, false) === 'cierra' && alSoltarHoja(200, false) === 'cierra', 'bajarla la cierra');
ver(alSoltarHoja(-40, false) === 'alta' && alSoltarHoja(60, true) === 'baja' && alSoltarHoja(200, true) === 'cierra', 'subirla la agranda; agrandada, bajarla poco la achica y bajarla mucho la cierra');
ver([-10, 0, 10, 40].every((d) => alSoltarHoja(d, false) === 'igual' && alSoltarHoja(d, true) === 'igual'), 'un roce en la cabecera la deja igual');

/* ---------- lo que usa la app ---------- */
const leer = (f) => fs.readFileSync(new URL(`../../src/${f}`, import.meta.url), 'utf8');
const css = leer('plantilla.html'), pagina = fs.readFileSync(new URL('../build.mjs', import.meta.url), 'utf8');
ver(/crearGesto/.test(leer('toque.js')) && /iniciarToque\(app\)/.test(leer('main.js')), 'la app sigue los dedos con este mismo cálculo');
for (const f of ['interaccion.js', 'modos/formacion.js', 'modos/libre.js', 'modos/fuerzas.js']) ver(/toque\.corto\(\)|\bT\.corto\(\)/.test(leer(f)), `${f} pregunta si fue un toque`);
ver(/alSoltarHoja/.test(leer('marco.js')), 'las hojas se sueltan con este mismo cálculo');
ver(css.includes(`max-height: min(${HOJA.baja * 100}%`) && css.includes(`.alta { max-height: min(${HOJA.alta * 100}%`), 'la página usa los mismos altos');
ver(/viewport-fit=cover/.test(pagina) && /height: 100dvh/.test(css) && /safe-area-inset-bottom/.test(css), 'pantalla completa y zonas seguras');
ver(/touch-action: none/.test(css) && /overscroll-behavior: contain/.test(css) && /-webkit-touch-callout: none/.test(css), 'el lienzo no deja que la página se mueva ni se seleccione');

console.log(`${bien} revisiones, ${mal} fallas`);
process.exit(mal ? 1 : 0);
