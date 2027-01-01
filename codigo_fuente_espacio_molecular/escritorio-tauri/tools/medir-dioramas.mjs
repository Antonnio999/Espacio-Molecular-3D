// Los dioramas (Oleada 2) y los experimentos (Oleada 3) de la 1.4.1, vista por vista, SIN abrir ventanas (Edge sin pantalla): captura y medidas de cada uno.
//   - cuánto de la zona libre ocupa el contenido (sin contar el decorado ni los letreros): meta, 60 % del ancho o del alto
//   - llamadas de dibujo y triángulos: hasta 100 y 60.000 en escritorio, 60 y 30.000 en celular
//
//   node tools/medir-dioramas.mjs --salida=pv-o2-ocupa                     (antes: node ../tools/build.mjs)
//   --lista=lab                  las escenas de laboratorio (sin esto, los dioramas); --lista=todo, ambas
//   --vistas=salar,planta        solo esas (por su nombre o el de su sección)
//   --tamanos=1366x768,390x844   --temas=claro,noche   --tactil=si (celular de verdad: formas livianas)
//   --panel=cerrado              con «Leer» cerrado: se ve la escena entera
//   --limpia=si                  sin interfaz ni letreros (para mirar las siluetas)
//   --docente=si                 el primer momento del Modo docente de cada sección, ya terminado; --docente=entrada, lo que se ve al entrar
//   --archivo=dist/antes.html    otra compilación, para comparar
// Capturas e informe en verificacion\<salida>\ (fuera de git). Sale con código 1 si algo pasa su tope o hay errores de consola.
import fs from 'node:fs';
import path from 'node:path';
import { esperar } from './cdp.mjs';
import { abrirEdge } from './edge.mjs';

const AQUI = path.resolve(import.meta.dirname, '..');
const arg = (n, d) => { const a = process.argv.find((x) => x.startsWith(`--${n}=`)); return a ? a.slice(n.length + 3) : d; };
const si = (n) => arg(n, '') === 'si';
const SALIDA = path.join(AQUI, 'verificacion', arg('salida', 'dioramas'));
const TAMANOS = arg('tamanos', '1366x768,1920x1080,844x390,390x844').split(',').map((t) => t.split('x').map(Number));
const TEMAS = arg('temas', 'claro').split(','), QUE = arg('vistas', '').split(',').filter(Boolean);
const LIMPIA = si('limpia'), ENTRADA = arg('docente', '') === 'entrada', DOCENTE = si('docente') || ENTRADA, TACTIL = si('tactil');

// [nombre, sección, pasos]: un texto aprieta ese botón, { mes } mueve el deslizador, { t } deja el reproductor en ese segundo,
// { js } corre eso en la página y { ms } espera
const DIORAMAS = [
  ['salar', 'entorno-litio', []], ['salar-mes7', 'entorno-litio', [{ mes: 7 }]], ['salar-mes17', 'entorno-litio', [{ mes: 17 }]],
  ['planta', 'entorno-litio', ['2 · Planta']], ['bateria', 'entorno-litio', ['3 · Batería']],
  ['invernadero', 'cotidianas-atmosfera', []], ['invernadero-doble', 'cotidianas-atmosfera', ['El doble', { ms: 600 }]], ['lluvia', 'cotidianas-atmosfera', ['Lluvia ácida', { t: 9 }]], ['lluvia-fin', 'cotidianas-atmosfera', ['Lluvia ácida', { t: 10.5 }]],
  ['esmog', 'cotidianas-atmosfera', ['Esmog', { ms: 2600 }]], ['esmog-verano', 'cotidianas-atmosfera', ['Esmog', 'Verano', { ms: 2600 }]],
  ['carbono', 'vida-carbono', []], ['carbono-quema', 'vida-carbono', [{ t: 19.5 }]], ['carbono-aire', 'vida-carbono', ['El aire cambia', { t: 10 }]], ['nitrogeno', 'vida-nitrogeno', []], ['nitrogeno-mitad', 'vida-nitrogeno', [{ t: 6 }]],
  ['tierra', 'vida-tierra', []], ['tierra-oceano', 'vida-tierra', ['Agua']], ['tierra-aire', 'vida-tierra', ['Aire']],
  ['traza', 'vida-traza', []], ['recursos', 'vida-recursos', []],
  ['riesgos-rayo', 'cargas-riesgos', []], ['riesgos-auto', 'cargas-riesgos', [{ carrusel: 1 }]], ['riesgos-bencina', 'cargas-riesgos', [{ carrusel: 2 }]],
];
const LAB = [
  ['neutra', 'cotidianas-neutralizacion', []], ['neutra-fin', 'cotidianas-neutralizacion', [{ js: `for (let i = 0; i < 6; i++) [...document.querySelectorAll('#barra button')].find((b) => /siguiente vaso/.test(b.textContent))?.click()` }, { ms: 1500 }]], ['neutra-gotas', 'cotidianas-neutralizacion', [{ vista: 1 }, { ms: 900 }]],
  ['evidencias', 'cotidianas-evidencias', []], ['evidencias-fin', 'cotidianas-evidencias', [{ t: 99 }]],
  ['pila', 'generacion-pila', []], ['pila-anda', 'generacion-pila', [{ t: 5 }]],
  ['mol', 'estequiometria-mol', []], ['mol-convertir', 'estequiometria-mol', [{ vista: 1 }]],
  ['rendimiento', 'estequiometria-rendimiento', []], ['rendimiento-medio', 'estequiometria-rendimiento', [{ t: 6 }]], ['rendimiento-fin', 'estequiometria-rendimiento', [{ t: 99 }]],
  ['casa', 'nomenclatura-casa', []], ['zoom', 'sustancias-zoom', []], ['arbol', 'nomenclatura-formacion', []], ['arbol-fin', 'nomenclatura-formacion', [{ t: 99 }]],
  ['conserva', 'conservacion-abierto', []], ['conserva-fin', 'conservacion-abierto', [{ t: 99 }]], ['datos', 'conservacion-datos', []],
  ['llama', 'experimentos-llama', []], ['llama-na', 'experimentos-llama', [{ js: `__em3d.ganchos.enLlama('Na')` }, { ms: 900 }]],
  ['combustion', 'cotidianas-combustion', []], ['combustion-poco', 'cotidianas-combustion', ['Poco', { ms: 500 }]], ['combustion-casi', 'cotidianas-combustion', ['Muy poco', { ms: 500 }]],
  ['combustion-lleno', 'cotidianas-combustion', [{ js: "const r = document.querySelector('.kp input'); r.value = 95; r.dispatchEvent(new Event('input', { bubbles: true })); [...document.querySelectorAll('button')].find((b) => b.textContent.trim() === 'Ver todo junto').click(); document.querySelector('.reproductor').fijar(0);" }, { ms: 700 }]], // 1.° medio: la lupa con más moléculas
  // 1.° medio, Tanda 2: el peor caso de cada error y todo junto
  ['matraz-entrada', 'conservacion-abierto', []], ['matraz-salta', 'conservacion-abierto', [{ js: "__em3d.extra.vida.errar('tapon-salta')" }, { ms: 900 }]], ['matraz-globo', 'conservacion-abierto', [{ js: "__em3d.extra.vida.errar('empuje')" }, { ms: 900 }]],
  ['matraz-lleno', 'conservacion-abierto', [{ js: "document.querySelector('.segb[data-v=\"abierto\"]').click(); const r = document.querySelectorAll('.kp input')[1]; r.value = 5; r.dispatchEvent(new Event('input', { bubbles: true })); document.querySelector('.reproductor').fijar(1e6);" }, { ms: 900 }]],
  ['globos-entrada', 'estequiometria-limitante', [{ js: "document.querySelector('.segb[data-v=\"globos\"]').click()" }, { ms: 900 }]], ['globos-cinco', 'estequiometria-limitante', [{ js: "document.querySelector('.segb[data-v=\"globos\"]').click(); setTimeout(() => __em3d.extra.vida.errar('mas-es-mas'), 300);" }, { ms: 1300 }]],
  // 1.° medio, Tanda 3: la sal, los compuestos con más iones y cada pintura
  ['mesa-sal', 'nomenclatura-fabrica', [{ ms: 3600 }]], ['mesa-al2o3', 'nomenclatura-fabrica', [{ js: "__em3d.extra.vida.mesa.esc.montar({ cat: 'Al3', an: 'O', nC: 2, nA: 3 })" }, { ms: 3600 }]], ['mesa-fuerzas', 'nomenclatura-fabrica', [{ js: "__em3d.extra.vida.mesa.esc.montar({ cat: 'Al3', an: 'O', nC: 2, nA: 3 }); __em3d.extra.vida.mesa.fuerzas(true)" }, { ms: 3600 }]], ['mesa-caoh2', 'nomenclatura-fabrica', [{ js: "__em3d.extra.vida.mesa.esc.montar({ cat: 'Ca2', an: 'OH', nC: 1, nA: 2 })" }, { ms: 3600 }]], ['mesa-cuso4', 'nomenclatura-fabrica', [{ js: "__em3d.extra.vida.mesa.esc.montar({ cat: 'Cu2', an: 'SO4', nC: 1, nA: 1 })" }, { ms: 3600 }]], ['mesa-al2so43', 'nomenclatura-fabrica', [{ js: "__em3d.extra.vida.mesa.esc.montar({ cat: 'Al3', an: 'SO4', nC: 2, nA: 3 })" }, { ms: 3600 }]], ['mesa-nh42so4', 'nomenclatura-fabrica', [{ js: "__em3d.extra.vida.mesa.esc.montar({ cat: 'NH4', an: 'SO4', nC: 2, nA: 1 })" }, { ms: 3600 }]], ['mesa-llena', 'nomenclatura-fabrica', [{ js: "__em3d.extra.vida.mesa.esc.montar({ cat: 'NH4', an: 'PO4', nC: 8, nA: 8 })" }, { ms: 3600 }]], ['mesa-deshace', 'nomenclatura-fabrica', [{ js: "__em3d.extra.vida.mesa.esc.montar({ cat: 'NH4', an: 'OH', nC: 1, nA: 1 })" }, { ms: 3600 }]],
  // la Tanda 4: la campana y la ecuación de «Reacciones», y el reactor
  ['campana-entrada', 'reacciones', [{ ms: 900 }]], ['campana-fin', 'reacciones', [{ js: "const s = document.querySelector('.sel[aria-label=\"Reacción\"]'); s.value = 'butano'; s.dispatchEvent(new Event('change', { bubbles: true })); setTimeout(() => __em3d.extra.vida.campana().rep.fijar(1e6), 300);" }, { ms: 2600 }]],
  ['balanceo-butano', 'reacciones', [{ js: "__em3d.modoActivo.elegirPorId(__em3d, 'butano'); __em3d.ganchos.resolver()" }, { ms: 2600 }]], ['balanceo-h2o2', 'reacciones', [{ js: "__em3d.modoActivo.elegirPorId(__em3d, 'agua'); __em3d.extra.vida.errar('subindice')" }, { ms: 2600 }]],
  ...[['reactor-entrada', ''], ['reactor-sobra', "__em3d.extra.vida.montar({ id: 'amoniaco', a: 6, b: 6 })"], ['reactor-lleno', "__em3d.extra.vida.montar({ id: 'amoniaco', a: 6, b: 18 })"], ['reactor-agua', "__em3d.extra.vida.montar({ id: 'agua', a: 12, b: 6 })"]].map(([n, x]) => [n, 'estequiometria-proporciones', [{ js: `[...document.querySelectorAll('.segb')].find((b) => b.textContent.trim() === 'Reactor').click(); setTimeout(() => { ${x} }, 400);` }, { ms: 2800 }]]),
  ['pigmentos-entrada', 'nomenclatura-pigmentos', []], ['pigmentos-cds', 'nomenclatura-pigmentos', [{ js: "__em3d.extra.vida.montar({ todos: true, pig: 'cds' })" }, { ms: 3600 }]], ['pigmentos-cien', 'nomenclatura-pigmentos', [{ js: "__em3d.extra.vida.montar({ todos: true, pig: 'cds', anios: 100 })" }, { ms: 3600 }]], ['pigmentos-fe2o3', 'nomenclatura-pigmentos', [{ js: "__em3d.extra.vida.montar({ todos: true, pig: 'fe2o3' })" }, { ms: 3600 }]], ['pigmentos-mno2', 'nomenclatura-pigmentos', [{ js: "__em3d.extra.vida.montar({ todos: true, pig: 'mno2' })" }, { ms: 3600 }]], ['pigmentos-caco3', 'nomenclatura-pigmentos', [{ js: "__em3d.extra.vida.montar({ todos: true, pig: 'caco3' })" }, { ms: 3600 }]], ['pigmentos-cu2o', 'nomenclatura-pigmentos', [{ js: "__em3d.extra.vida.montar({ todos: true, pig: 'cu2o' })" }, { ms: 3600 }]], ['pigmentos-polvo', 'nomenclatura-pigmentos', [{ js: "__em3d.extra.vida.montar({ todos: true, pig: 'cds', proteccion: false, t: 1.5 })" }, { ms: 3600 }]],
  // la Tanda 5: la placa de acero, las dos probetas y los seis casos con la lupa abierta
  ...[['costa-entrada', ''], ['costa-huasco', "__em3d.extra.vida.montar({ h: 8, s: 8 })"], ['costa-sucia', "__em3d.extra.vida.errar('pintar-sucio')"], ['costa-azufre', "__em3d.extra.vida.montar({ muestra: 'azufre' })"]].map(([n, x]) => [n, 'cotidianas-oxidacion', [{ js: `[...document.querySelectorAll('.segb')].find((b) => b.textContent.trim() === 'Costa y altura').click(); setTimeout(() => { ${x} }, 300);` }, { ms: 2600 }]]),
  ['espuma-entrada', 'cotidianas-rapidez', [{ ms: 900 }]], ['espuma-dos', 'cotidianas-rapidez', [{ js: "__em3d.extra.vida.montar({ antes: { que: 'mn', temp: 30, trozos: 'trozos' }, ahora: { que: 'cruda', temp: 30, trozos: 'molido' } })" }, { ms: 2600 }]],
  ...['bicarbonato', 'cobre', 'cal', 'papel', 'hervir', 'hielo'].map((c) => [`caso-${c}`, 'cotidianas-evidencias', [{ js: `__em3d.extra.vida.montar({ caso: '${c}' }); document.querySelector('.reproductor').fijar(4.5)` }, { ms: 2600 }]]),
  ['motor', 'cotidianas-combustion', [{ vista: 1 }, { t: 7.2 }]], ['calefactor', 'cotidianas-combustion', [{ vista: 2 }, { t: 8 }]],
  ['asado', 'conservacion-asado', []], ['asado-medio', 'conservacion-asado', [{ t: 3 }]], ['asado-fin', 'conservacion-asado', [{ t: 99 }]],
  ['evid-papel', 'cotidianas-evidencias', [{ carrusel: 3 }, { t: 3.2 }]], ['evid-hervir', 'cotidianas-evidencias', [{ carrusel: 4 }, { t: 4.5 }]],
  ['cadenas', 'vida-cadenas', [{ vista: 1 }, { t: 3.6 }]], ['formula', 'estequiometria-formula', [{ t: 1.2 }]], ['circuito', 'circuitos-circuito', []], ['circuito-paralelo', 'circuitos-circuito', ['Paralelo', { ms: 500 }]], ['panel', 'generacion-panel', [{ t: 6 }]], ['hidro', 'generacion-generador', [{ t: 3 }]],
  ['leyes', 'modelos-leyes', []], ['leyes-medio', 'modelos-leyes', [{ t: 5 }]], ['proust', 'modelos-leyes', [{ vista: 1 }]], ['molar', 'estequiometria-molar', []], ['reacciones', 'cotidianas-tipos', []], ['dalton', 'modelos-dalton', [{ vista: 1 }]],
  ['prop', 'enlace-propiedades', []], ['prop-sal', 'enlace-propiedades', [{ js: '__em3d.ganchos.momento(2)' }, { ms: 1300 }]], ['prop-conduce', 'enlace-propiedades', [{ js: '__em3d.ganchos.momento(3)' }, { ms: 900 }]],
  ['prop-cobre', 'enlace-propiedades', [{ toca: [5.15, -1.7, 2.1] }, { toca: [-5.2, 1.3, 0] }, { ms: 1100 }]], ['prop-calor', 'enlace-propiedades', [{ toca: [2.65, -1.7, 2.1] }, { toca: [-0.6, -1.6, 0] }, { ms: 2300 }]], ['prop-hierve', 'enlace-propiedades', [{ toca: [3.9, -1.7, 2.1] }, { toca: [-0.6, -1.6, 0] }, { ms: 800 }]],
  ['neutra-medio', 'cotidianas-neutralizacion', [{ vista: 1 }, { js: `const b = () => [...document.querySelectorAll('#barra button')].find((x) => /Gota de base/.test(x.textContent)); let n = 0; const f = () => { b().click(); if (++n < 5) setTimeout(f, 600); }; f();` }, { ms: 3300 }]],
  ['rendimiento-disuelve', 'estequiometria-rendimiento', [{ t: 4.1 }]], ['rendimiento-filtra', 'estequiometria-rendimiento', [{ t: 10.2 }]], ['rendimiento-seca', 'estequiometria-rendimiento', [{ t: 13.9 }]],
  ['termica', 'generacion-generador', [{ carrusel: 2 }, { ms: 900 }]],
  ['conserva-medio', 'conservacion-abierto', [{ t: 4 }]],
  ['oxida', 'cotidianas-oxidacion', []], ['oxida-fin', 'cotidianas-oxidacion', [{ t: 99 }]], ['protege-fin', 'cotidianas-oxidacion', [{ vista: 1 }, { t: 99 }]],
  ['fermenta', 'cotidianas-fermentacion', []], ['fermenta-medio', 'cotidianas-fermentacion', [{ t: 7 }]], ['fermenta-fin', 'cotidianas-fermentacion', [{ t: 99 }]], ['pan', 'cotidianas-fermentacion', [{ vista: 1 }]], ['pan-horno', 'cotidianas-fermentacion', [{ vista: 1 }, { t: 9 }]],
  ['evid-bicarbonato', 'cotidianas-evidencias', [{ t: 5 }]], ['evid-cobre', 'cotidianas-evidencias', [{ carrusel: 1 }, { t: 6 }]], ['evid-cal', 'cotidianas-evidencias', [{ carrusel: 2 }, { t: 5 }]], ['evid-hielo', 'cotidianas-evidencias', [{ carrusel: 5 }, { t: 3 }]],
  ['motor-admision', 'cotidianas-combustion', [{ vista: 1 }, { t: 1.6 }]], ['motor-escape', 'cotidianas-combustion', [{ vista: 1 }, { t: 11 }]], ['calefactor-abierto', 'cotidianas-combustion', [{ vista: 2 }, 'Abrir la ventana', { t: 8 }]],
  ['equilibrio', 'experimentos-temperatura', []], ['equilibrio-fin', 'experimentos-temperatura', [{ t: 99 }]], ['escalas', 'experimentos-temperatura', [{ vista: 1 }]], ['escalas-0k', 'experimentos-temperatura', [{ vista: 1 }, '0 K', { ms: 1500 }]], ['aislantes', 'experimentos-temperatura', [{ vista: 2 }]], ['aislantes-tapa', 'experimentos-temperatura', [{ vista: 2 }, 'Con tapa', { t: 99 }]],
  ['calor', 'experimentos-calor', []], ['calor-taza', 'experimentos-calor', ['Meter todos a la taza', { ms: 7000 }]],
  ['conveccion', 'experimentos-conveccion', []], ['conveccion-tinta', 'experimentos-conveccion', ['Echar colorante', { ms: 5000 }]], ['radiacion', 'experimentos-conveccion', [{ vista: 2 }]], ['comparar', 'experimentos-conveccion', [{ vista: 3 }, { ms: 2500 }]],
  ['alcalinos', 'tabla-alcalinos', []], ['alcalinos-medio', 'tabla-alcalinos', [{ js: `[0, 1, 2].forEach((i) => __em3d.extra.alcalinos.echar(i))` }, { ms: 3000 }]], ['alcalinos-cesio', 'tabla-alcalinos', [{ js: `[2, 3, 4].forEach((i) => __em3d.extra.alcalinos.echar(i))` }, { ms: 1700 }]], ['alcalinos-fin', 'tabla-alcalinos', [{ js: `[0, 1, 2, 3, 4].forEach((i) => __em3d.extra.alcalinos.echar(i))` }, { ms: 11000 }]],
  ['metales', 'tabla-propiedades', []], ...[['brillo', 'brillo', 2600], ['elec', 'elec', 2600], ['calor', 'term', 2600], ['golpe', 'mal', 2600]].map(([n, k, ms]) => [`metales-${n}`, 'tabla-propiedades', [{ js: `__em3d.extra.metales.pulsar('${k}')` }, { ms }]]), ['metales-azufre', 'tabla-propiedades', [{ js: `__em3d.extra.metales.elegir('S'); __em3d.extra.metales.pulsar('mal')` }, { ms: 2600 }]],
  ['estados', 'materia-estados', []], ['estados-hielo', 'materia-estados', ['Hielo (−20 °C)', { js: '__em3d.ganchos.completar()' }, { ms: 2500 }]], ['estados-vapor', 'materia-estados', ['Vapor (120 °C)', { js: '__em3d.ganchos.completar()' }, { ms: 2500 }]], ['estados-hierve', 'materia-estados', ['Vapor (120 °C)', { ms: 9000 }]],
  ['disolver', 'materia-mezclas', ['Disolver en agua', { ms: 900 }]], ['disolver-azucar', 'materia-mezclas', ['Disolver en agua', { ms: 400 }, 'Azúcar de mesa', { ms: 1500 }]],
  ['mol-fin', 'estequiometria-mol', [{ t: 99 }]], ['molar-fin', 'estequiometria-molar', [{ js: `__em3d.ganchos.completa('C6H12O6')` }, { ms: 1500 }]], ['casa-elegido', 'nomenclatura-casa', [{ carrusel: 6 }, { ms: 700 }]],
  // centrales y experimentos históricos (Oleada 4)
  ['eolica', 'generacion-generador', [{ carrusel: 1 }, { t: 3 }]], ['termica-gira', 'generacion-generador', [{ carrusel: 2 }, { t: 3 }]], ['nuclear', 'generacion-generador', [{ carrusel: 3 }, { t: 3 }]], ['geotermica', 'generacion-generador', [{ carrusel: 4 }, { t: 3 }]],
  // en marcha de verdad (el agua, el viento y el vapor solo se ven mientras gira)
  ...['hidro', 'eolica', 'termica', 'nuclear', 'geotermica'].map((n, i) => [`${n}-marcha`, 'generacion-generador', [...(i ? [{ carrusel: i }] : []), 'Hacer girar', { ms: 1800 }]]),
  ['hidro-quieta', 'generacion-generador', []], ['eolica-quieta', 'generacion-generador', [{ carrusel: 1 }]], ['nuclear-quieta', 'generacion-generador', [{ carrusel: 3 }]], ['geotermica-quieta', 'generacion-generador', [{ carrusel: 4 }]],
  ['panel-alba', 'generacion-panel', []], ['panel-nublado', 'generacion-panel', ['Nublado', { t: 6 }]], ['panel-noche', 'generacion-panel', [{ t: 99 }]],
  ['pila-fin', 'generacion-pila', [{ t: 99 }]], ['limon', 'generacion-pila', [{ carrusel: 1 }, { t: 99 }]], ['limones', 'generacion-pila', [{ carrusel: 2 }, { t: 99 }]],
  ['foto', 'estequiometria-fotosintesis', []], ['foto-medio', 'estequiometria-fotosintesis', [{ t: 4 }]], ['foto-fin', 'estequiometria-fotosintesis', [{ t: 99 }]],
  ['thomson', 'modelos-thomson', []], ['millikan', 'modelos-millikan', []], ['chadwick', 'modelos-chadwick', []],
  ['foto-6mol', 'estequiometria-fotosintesis', ['6 mol', { t: 99 }]], ['foto-6mol-antes', 'estequiometria-fotosintesis', ['6 mol']],
  ['thomson-placas', 'modelos-thomson', ['Encender placas con carga', { ms: 1800 }]], ['thomson-canales', 'modelos-thomson', ['Rayos canales de Goldstein', { ms: 1200 }]], ['thomson-modelo', 'modelos-thomson', ['Modelo']],
  ['millikan-flota', 'modelos-millikan', [{ js: '__em3d.ganchos.momento(2)' }]], ['millikan-notas', 'modelos-millikan', [{ js: '__em3d.ganchos.momento(3)' }]],
  ['chadwick-anda', 'modelos-chadwick', [{ t: 6 }]], ['chadwick-placas', 'modelos-chadwick', ['Placas cargadas', { t: 6 }]], ['chadwick-sin', 'modelos-chadwick', ['Bloque de parafina', { t: 6 }]],
  ['completos', 'estequiometria-limitante', []], ['completos-fin', 'estequiometria-limitante', [{ t: 99 }]], ['completos-mol', 'estequiometria-limitante', [{ js: "__em3d.extra.vida.montar({ pan: 4, vienesa: 12, mol: true })" }]],
  ['platos', 'estequiometria-mol', ['En la balanza']], ['platos-dos', 'estequiometria-mol', ['En la balanza', { js: "__em3d.extra.vida.montar({ f: ['H2O', 'C12H22O11'], mol: 2 })" }]], ['platos-molar', 'estequiometria-molar', ['En la balanza', { js: "__em3d.extra.vida.montar({ f: ['H2O', 'NaCl'], mol: 1 })" }]], ['limitante-g', 'estequiometria-limitante', [{ vista: 2 }, { t: 3 }]],
];
// las 50 secciones que no se rehicieron en las Oleadas 2 a 4, tal como se ven al entrar: para mirarlas de una vez (--lista=catalogo)
const CATALOGO = `circuitos-casa circuitos-circuito cargas-riesgos cargas-electroscopio generacion-matriz experimentos-electrica cotidianas-rapidez materia-mezclas sustancias-zoom modelos-cuatro tabla-historia estequiometria-formula estequiometria-proporciones
  libre desafios atomo-particulas tabla-tabla3d fuerzas-geometria entorno-aire experimentos-globo nomenclatura-clasificar nomenclatura-fabrica nomenclatura-estados enlace-metalico cotidianas-tipos modelos-democrito
  entorno-universo entorno-cuerpo entorno-corteza entorno-chon entorno-bio vida-cadenas modelos-rutherford modelos-bohr modelos-cuantico atomo-armar atomo-isotopos sustancias-clasificar sustancias-alotropos enlace-formacion enlace-octeto enlace-prediccion enlace-covalente enlace-ionico enlace-redes fuerzas-polaridad fuerzas-puentes fuerzas-dipolo nomenclatura-formacion nomenclatura-nombres`.split(/\s+/).map((s) => [s, s, []]);
const LISTA = arg('lista', '');
const VISTAS = (LISTA === 'catalogo' ? CATALOGO : LISTA === 'lab' ? LAB : LISTA === 'todo' ? [...DIORAMAS, ...LAB] : DIORAMAS).filter(([n, s]) => (!QUE.length ? LISTA === 'catalogo' || !s.startsWith('cargas') : QUE.includes(n) || QUE.includes(s))).filter(([, , p]) => !DOCENTE || !p.length);

fs.mkdirSync(SALIDA, { recursive: true });
const nav = await abrirEdge({ aqui: AQUI, pagina: path.resolve(AQUI, '..', arg('archivo', 'dist/Espacio_Molecular_3D.html')), puerto: Number(arg('puerto', '9339')), prefijo: 'dioramas', tactil: TACTIL });
const { c, tam, ir, quieta } = nav;
const informe = [], medidas = [];
const log = (s) => { console.log(s); informe.push(s); };
let fallas = 0;
const TOPES = { combustion: [34000, 18000], matraz: [30000, 16000], globos: [36000, 18000], mesa: [32000, 17000], pigmentos: [30000, 16000], campana: [40000, 20000], balanceo: [40000, 20000], reactor: [40000, 20000], costa: [28000, 14000], espuma: [32000, 16000], caso: [34000, 18000], platos: [30000, 16000], completos: [28000, 15000] }; // los escenarios del kit de 1.° medio: [PC, celular]

async function paso(p) {
  if (typeof p === 'string') return c.eval(`(()=>{const t=${JSON.stringify(p)}; const b=[...document.querySelectorAll('#panel button, #barra button, #arribaCentro button')].find(x=>x.textContent.replace(/\\s+/g,' ').trim()===t); if(!b) throw new Error('no está '+t); b.click();})()`);
  if (p.mes !== undefined) return c.eval(`(()=>{const e=document.querySelector('input[aria-label=Mes]'); e.value=${p.mes}; e.dispatchEvent(new Event('input',{bubbles:true}));})()`);
  if (p.t !== undefined) { await esperar(500); return c.eval(`document.querySelector('.reproductor').fijar(${p.t})`); }
  if (p.vista !== undefined) return c.eval(`(()=>{const g=document.querySelector('#barra [data-vistas]')||document.querySelector('#barra .seg, #barra .chips, #panel .seg'); if(!g||!g.children[${p.vista}]) throw new Error('no hay vista ${p.vista}'); g.children[${p.vista}].click();})()`);
  if (p.js) return c.eval(`(()=>{${p.js}})()`);
  if (p.toca) { // un toque de verdad en ese punto de la escena
    const [x, y] = await c.eval(`(()=>{const a=__em3d, v=new (a.camera.position.constructor)(${p.toca}).project(a.camera), r=a.renderer.domElement.getBoundingClientRect(); return [r.left+(v.x+1)/2*r.width, r.top+(1-v.y)/2*r.height];})()`);
    for (const type of ['mouseMoved', 'mousePressed', 'mouseReleased']) await c.enviar('Input.dispatchMouseEvent', { type, x, y, button: type === 'mouseMoved' ? 'none' : 'left', clickCount: type === 'mouseMoved' ? 0 : 1 });
    return esperar(200);
  }
  if (p.carrusel) return c.eval(`__em3d.carrusel.paso(${p.carrusel})`);
  return esperar(p.ms);
}
// lo que se ve del contenido (mallas; ni letreros ni decorado), proyectado en la pantalla y comparado con la zona libre
const JS_OCUPA = `(()=>{
  const a=__em3d, A=a.areaLibre(), V=a.camera.position.constructor, v=new V(); a.camera.updateMatrixWorld();
  let x0=1e9,x1=-1e9,y0=1e9,y1=-1e9;
  const ver=(o)=>{ if(!o.visible||o===a.polvo||o===a.piso||o.userData.decorado) return;
    if(o.isMesh&&o.material.visible!==false&&(o.material.opacity===undefined||o.material.opacity>0.03)&&o.layers.mask){ let g; if(o.isInstancedMesh){o.computeBoundingBox(); g=o.boundingBox;} else { if(!o.geometry.boundingBox)o.geometry.computeBoundingBox(); g=o.geometry.boundingBox; }
      if(g&&g.max.x>=g.min.x&&(!o.isInstancedMesh||o.count)) for(let i=0;i<8;i++){ v.set(i&1?g.max.x:g.min.x,i&2?g.max.y:g.min.y,i&4?g.max.z:g.min.z).applyMatrix4(o.matrixWorld).project(a.camera); const x=(v.x+1)/2*A.W,y=(1-v.y)/2*A.H; x0=Math.min(x0,x);x1=Math.max(x1,x);y0=Math.min(y0,y);y1=Math.max(y1,y);} }
    o.children.forEach(ver); };
  a.scene.updateMatrixWorld(); a.scene.children.forEach(ver);
  const r=a.renderer.info.render, w=Math.min(x1,A.x1)-Math.max(x0,A.x0), h=Math.min(y1,A.y1)-Math.max(y0,A.y0);
  return { ancho: Math.round(100*w/(A.x1-A.x0)), alto: Math.round(100*h/(A.y1-A.y0)), llamadas: r.calls, triangulos: r.triangles };
})()`;

for (const tema of TEMAS) {
  if (tema !== 'claro' || DOCENTE) { await c.eval(`localStorage.setItem('em3d-ajustes', JSON.stringify({ v: 2, tema: '${tema}'${DOCENTE ? ', docente: true' : ''} }))`); await nav.abrirPagina(); }
  for (const t of TAMANOS) {
    await tam(t);
    const T = `${t[0]}x${t[1]}`, cel = Math.min(...t) <= 520;
    log(`— ${T} · ${tema}${DOCENTE ? ' · Modo docente' : ''}${TACTIL && cel ? ' · con el dedo' : ''}`);
    for (const [nombre, seccion, pasos] of VISTAS) {
      await ir('inicio-tarjetas', 60);
      await ir(seccion, 350);
      if (DOCENTE && !ENTRADA) { await c.eval('__em3d.momentos.ir(0)'); await esperar(200); await c.eval('__em3d.momentos.completar()'); }
      if (arg('panel', '') === 'cerrado') { await c.eval(`(()=>{ if (__em3d.panelTamano() !== 'cerrado') document.getElementById('btnOcultar').click(); })()`); await esperar(500); }
      for (const p of pasos) { await paso(p); await esperar(150); }
      if (LIMPIA) await c.eval(`(()=>{__em3d.letreros.poner('ninguno'); if(!document.getElementById('app').classList.contains('sin-ui')) document.getElementById('btnEsconder').click(); let e=document.getElementById('solo3d'); if(!e){e=document.createElement('style'); e.id='solo3d'; e.textContent='#app > *:not(#lienzo){visibility:hidden !important}'; document.head.append(e);} __em3d.reencuadrar();})()`);
      await quieta(2500, 500);
      await c.eval('new Promise((ok)=>{__em3d.despertar(300); requestAnimationFrame(()=>requestAnimationFrame(ok));})');
      const m = await c.eval(JS_OCUPA);
      await c.captura(path.join(SALIDA, `${nombre}_${T}${tema === 'claro' ? '' : `_${tema}`}${DOCENTE ? '_docente' : ''}${LIMPIA ? '_limpia' : ''}.png`));
      medidas.push({ nombre, seccion, tam: T, tema, ...m });
      const liviano = TACTIL && cel, mal = [];
      if (!LIMPIA && Math.max(m.ancho, m.alto) < 60) mal.push('ocupa menos de 60 %');
      // PIEZAS=1: además, qué mallas se llevan los triángulos
      if (process.env.PIEZAS) log(`      ${await c.eval(`(()=>{ const M = {}; __em3d.scene.traverseVisible((o) => { if (!o.isMesh) return; const g = o.geometry, n = (g.index ? g.index.count : g.attributes.position.count) / 3, k = (o.isInstancedMesh ? o.count + ' × ' : '') + g.type.replace('Geometry', '') + ' ' + Math.round(n), m = o.material; M[k] = (M[k] || 0) + n * (o.isInstancedMesh ? o.count : 1) * (m.side === 2 && m.transparent && !m.forceSinglePass ? 2 : 1); }); return Object.entries(M).sort((a, b) => b[1] - a[1]).slice(0, 26).map(([k, v]) => k + ' = ' + v).join(' · '); })()`)}`);
      const tope = TOPES[nombre.split('-')[0]] || [60000, 30000];
      if (m.llamadas > (liviano ? 60 : 100)) mal.push('llamadas'); if (m.triangulos > tope[liviano ? 1 : 0]) mal.push('triángulos');
      fallas += mal.length ? 1 : 0;
      log(`${mal.length ? 'FALLA' : 'ok   '} ${nombre.padEnd(16)} ancho ${String(m.ancho).padStart(3)} % · alto ${String(m.alto).padStart(3)} % · llamadas ${String(m.llamadas).padStart(3)} · triángulos ${String(m.triangulos).padStart(6)}${mal.length ? ` · ${mal.join(', ')}` : ''}`);
      if (LIMPIA) await c.eval(`(()=>{document.getElementById('solo3d').remove(); if(document.getElementById('app').classList.contains('sin-ui')) __em3d.verInterfaz(true); __em3d.letreros.poner('todos');})()`);
    }
  }
}
log(`\nVistas con algo fuera de su tope: ${fallas} · errores de consola: ${nav.errores.length}`);
nav.errores.slice(0, 20).forEach(log);
const F = path.join(SALIDA, 'medidas.json'); // se van sumando entre pasadas
const previas = fs.existsSync(F) ? JSON.parse(fs.readFileSync(F, 'utf8')) : [], clave = (m) => `${m.nombre}|${m.tam}|${m.tema}|${TACTIL}`;
const nuevas = medidas.map((m) => ({ ...m, tactil: TACTIL, docente: DOCENTE, limpia: LIMPIA }));
fs.writeFileSync(F, JSON.stringify([...previas.filter((p) => !nuevas.some((n) => clave(n) === clave(p) && p.tactil === n.tactil && p.docente === n.docente && p.limpia === n.limpia)), ...nuevas], null, 1));
fs.appendFileSync(path.join(SALIDA, 'informe.txt'), informe.join('\n') + '\n');
nav.terminar(fallas || nav.errores.length ? 1 : 0);
