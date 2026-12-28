// Ajustes por categorías y la tecla del botón Inicio: que no se pierda ningún ajuste ni clave, y que la tecla no choque ni moleste.
import fs from 'node:fs';
import { GRUPOS_AJUSTES, todosLosAjustes, grupoDe, revisarTecla, libres, esCasa, casaGuardada, nombreCasa, esDeUnaLetra } from '../../src/ajustes_calc.js';
import { filtrarTecla } from '../../src/accesibilidad_calc.js';
import './sin-navegador.mjs';
const { ACCIONES, teclas } = await import('../../src/controles.js');

let bien = 0, mal = 0; const ver = (si, que) => { if (si) bien++; else { mal++; console.log(`✗ ${que}`); } };
const src = (f) => fs.readFileSync(new URL(`../../src/${f}`, import.meta.url), 'utf8'), EX = src('extras.js'), AC = src('ajustes_acceso.js'), todo = todosLosAjustes();

/* ---------- las categorías ---------- */
ver(GRUPOS_AJUSTES.length >= 4 && GRUPOS_AJUSTES.length <= 6, 'entre 4 y 6 categorías');
for (const g of GRUPOS_AJUSTES) { ver(g.l.length >= 3 && g.l.length <= 6, `${g.t}: entre 3 y 6 ajustes`); ver(g.t.length <= 16, `${g.t}: el nombre cabe en una pestaña de celular`); }
ver(new Set([...todo.map((x) => x.id)]).size === todo.length, 'ningún ajuste repetido'); ver(todo.every((x) => x.t && x.d && x.alt && grupoDe(x.id) === x.grupo), 'todos con título, frase y categoría');
ver(GRUPOS_AJUSTES.every((g) => grupoDe(g.id)) && grupoDe('no-existe') === null, 'la categoría de cada cosa');

/* ---------- el inventario: lo que Ajustes tenía en la 1.5.0, donde está ahora ---------- */
const armado = [...EX.matchAll(/^ {4}(\w+): \(\) => /gm)].map((m) => m[1]);
ver(todo.every((x) => armado.includes(x.id)), `cada ajuste de la lista se arma (${todo.filter((x) => !armado.includes(x.id)).map((x) => x.id)})`); ver(armado.filter((k) => k in Object.fromEntries(todo.map((x) => [x.id, 1]))).length === todo.length, 'y ninguno se arma dos veces');
const cuerpo = EX.slice(EX.indexOf('export function abrirAjustes'), EX.indexOf('pantalla de inicio ----'));
for (const [que, donde, frag] of [
  ['paletas', cuerpo, 'selectorTemas(app'], ['propuesta de átomos distinguibles', cuerpo, 'propuestaColores(app)'], ['calidad', cuerpo, "cambiar('calidad', v)"], ['rendimiento', cuerpo, 'medidorRendimiento(app)'], ['ayuda sin tarjeta de video', cuerpo, 'ayudaSinTarjeta()'],
  ['cuadros por segundo', cuerpo, "cambiar('fps', v)"], ['letreros', cuerpo, 'app.ponerLetreros(v)'], ['sonido', cuerpo, 'interruptorSonido()'], ['frases de ayuda', cuerpo, 'app.anuncio.activas(v)'], ['tamaño de los menús', cuerpo, "cambiar('escala', v)"],
  ['dos dedos', cuerpo, 'a.dosDedos = v'], ['notación', cuerpo, 'ajustesNotacion(app)'], ['entrar directo', cuerpo, "cambiar('directo', v)"], ['piso', cuerpo, 'app.ponerPiso(v)'], ['partículas', cuerpo, "cambiar('polvo', v)"], ['teclas de moverse', cuerpo, 'ajustesTeclas(app'],
  ['señal sin internet', cuerpo, 'senalSinInternet(VERSION)'], ['instalar', cuerpo, 'botonInstalar()'], ['preparar el curso', cuerpo, 'prepararCurso('], ['borrar laboratorio', cuerpo, "borrar('lab')"], ['borrar desafíos', cuerpo, "borrar('desafios')"], ['borrar avance', cuerpo, 'borrarProgreso()'],
  ['borrar cuaderno, con segundo toque', cuerpo, "dataset.seguro !== '1'"], ['versión', cuerpo, '${VERSION}'], ['aviso de uso', cuerpo, '${DERECHOS} ${AVISO_USO} ${AVISO_PERMISO}'],
  ['cifras', EX, "poner('cifras'"], ['división', EX, "poner('division'"], ['resta', EX, "poner('resta'"], ['unidades', EX, "poner('unidades'"],
  ['perfiles de lectura', AC, 'Object.entries(PERFILES)'], ['letra', AC, "['legible', 'Más legible']"], ['los 4 deslizadores', AC, "['ancho', 'Largo del renglón'"], ['regla', AC, 'ponerAcceso({ regla: v })'], ['voz', src('voz.js'), 'export function ajustesVoz'], ['colores de los átomos', AC, "['senas', 'Con señas']"], ['simulador de daltonismo', AC, 'verComo(app, v)'],
  ['movimiento', AC, "['quieto', 'Quieto']"], ['Necesito calma', AC, 'interruptorCalma(app)'], ['atajos de una letra', AC, "['alt', 'Solo con Alt']"],
  ['letra de la sala', cuerpo, 'letraClase'], ['respuestas', cuerpo, 'ocultarRespuestas'], ['reloj de la clase', cuerpo, 'relojClase'],
]) ver(donde.includes(frag), `sigue estando: ${que}`);
for (const k of ['calidad', 'fps', 'escala', 'polvo', 'piso', 'directo', 'tema']) ver(new RegExp(`AJ_DEF = \\{[^}]*\\b${k}:`).test(EX), `la clave «${k}» conserva su nombre`);

/* ---------- la tecla ---------- */
const suyas = (app = { ajustes: {} }) => Object.fromEntries(Object.entries(teclas(app)).map(([k, c]) => [c, ACCIONES.find((x) => x[0] === k)[1]])), S = suyas(), tec = (key, x = {}) => ({ key, code: /^[a-z]$/i.test(key) ? `Key${key.toUpperCase()}` : key, ...x });
ver(revisarTecla(tec('k'), S).tecla === 'k' && revisarTecla(tec('K', { shiftKey: true }), S).tecla === 'k' && revisarTecla(tec('Home'), S).tecla === 'Home', 'K e Inicio sirven');
ver(libres(S).join('') === 'jkñz', `libres: ${libres(S).join(' ')}`); ver(libres(S).every((t) => revisarTecla(tec(t), S).tecla === t), 'las libres se aceptan');
for (const t of 'abcdefghilmnopqrstuvwxy/?+-,.0159') ver(!!revisarTecla(tec(t), S).no, `${t} está ocupada`);
for (const t of ['F1', 'F2', 'F3', 'F4', 'F5', 'F6', 'F7', 'F8', 'F9', 'F10', 'F11', 'F12', 'Escape', 'Enter', 'Tab', ' ', 'ArrowLeft', 'PageDown', 'Delete', 'Backspace']) ver(!!revisarTecla(tec(t), S).no, `${t} no se puede asignar`);
for (const x of [{ ctrlKey: true }, { altKey: true }, { metaKey: true }]) ver(!!revisarTecla(tec('k', x), S).no, `con ${Object.keys(x)[0]} no`);
ver(['Shift', 'Control', 'Alt', 'Dead'].every((k) => revisarTecla({ key: k }, S).espera), 'un modificador solo no cuenta: sigue esperando');
const otra = suyas({ ajustes: { teclas: { barra: 'KeyK' } } }); ver(/barra rápida/.test(revisarTecla(tec('k'), otra).no || '') && !libres(otra).includes('k'), 'si la K ya mueve algo, lo dice');
// las letras que de verdad atienden los módulos están en la lista de ocupadas
const atiende = new Set(); for (const f of ['main.js', 'clase.js', 'momentos.js', 'modos/atomo.js']) for (const m of src(f).matchAll(/\bk(?:\.toLowerCase\(\))? === '([a-z])'/g)) atiende.add(m[1]); for (const m of src('main.js').matchAll(/\{ v: 'mover', r: 'girar', l: 'enlazar', m: 'medir', x: 'borrar' \}/g)) if (m) [...'vrlmx'].forEach((t) => atiende.add(t));
ver(atiende.size > 14 && [...atiende].every((t) => !libres(S).includes(t)), `ninguna letra con otro uso se ofrece (${[...atiende].sort().join('')})`);
// cuándo se dispara
ver(esCasa(tec('k'), 'k') && esCasa(tec('K'), 'k') && esCasa(tec('Home'), 'Home'), 'se dispara'); ver(!esCasa(tec('k'), '') && !esCasa(tec('k'), undefined) && !esCasa(tec('j'), 'k'), 'sin tecla asignada, nunca');
for (const x of [{ ctrlKey: true }, { altKey: true }, { metaKey: true }, { repeat: true }, { defaultPrevented: true }]) ver(!esCasa(tec('k', x), 'k'), `no se dispara con ${Object.keys(x)[0]}`);
// WCAG 2.1.4
ver(filtrarTecla(tec('k'), 'no') === 'calla' && filtrarTecla(tec('k'), 'alt') === 'calla' && filtrarTecla(tec('k'), 'si') === 'pasa', 'la letra obedece a «Atajos de una letra»'); const r = filtrarTecla(tec('k', { altKey: true }), 'alt'); ver(r && r.key === 'k' && esCasa({ ...r }, 'k'), 'con Alt llega igual'); ver(filtrarTecla(tec('Home'), 'no') === 'pasa' && !esDeUnaLetra('Home') && esDeUnaLetra('ñ'), 'Inicio no es de una letra: sigue sirviendo');
// lo guardado
ver(casaGuardada('k', S) === 'k' && casaGuardada('Home', S) === 'Home' && casaGuardada(undefined, S) === '' && casaGuardada('c', S) === '' && casaGuardada(7, S) === '' && casaGuardada('F5', S) === '' && casaGuardada({}, S) === '', 'lo guardado se revisa al leerlo'); ver(nombreCasa('k') === 'K' && nombreCasa('Home') === 'Inicio' && nombreCasa('') === '', 'cómo se escribe');
ver(casaGuardada(JSON.parse(JSON.stringify({ teclaCasa: 'z' })).teclaCasa, S) === 'z', 'ida y vuelta por localStorage');

console.log(`ajustes: ${bien} bien, ${mal} mal`); process.exitCode = mal ? 1 : 0;
