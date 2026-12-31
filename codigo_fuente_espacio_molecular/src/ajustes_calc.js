// Ajustes por categorías y la tecla del botón Inicio (1.6.0), la parte sin página. La lista manda: la ventana (extras.js) arma lo que dice aquí y el
// buscador (indice.js) ofrece lo mismo, así que un ajuste nuevo se agrega una sola vez. Lo prueba tools/pruebas/ajustes.mjs.

/** Cada categoría con sus ajustes: [id, título, qué hace, otras palabras con que se busca]. web: solo existe en la página web */
export const GRUPOS_AJUSTES = [
  { id: 'apariencia', t: 'Apariencia', l: [
    ['paleta', 'Paleta de colores', 'El fondo, los paneles y las letras', 'tema, temas, modo oscuro, modo claro, alto contraste, colores de la app'],
    ['atomos', 'Colores de los átomos', 'Los de siempre, distinguibles o con el símbolo', 'daltonismo, señas, ver como una persona con daltonismo, simulador, colores distinguibles'],
    ['menus', 'Tamaño de los menús', 'Normal o grande', 'botones grandes, agrandar los botones, escala'],
    ['letreros', 'Letreros 3D', 'Cuándo se ven los nombres en la escena', 'etiquetas, nombres, al pasar'],
    ['frases', 'Frases de ayuda', 'Las que acompañan a cada escena', 'cartel, avisos, mensajes'],
    ['escena', 'Piso y partículas', 'Lo que rodea al modelo', 'suelo, sombras, polvo, puntos del fondo, particulas de fondo'],
  ] },
  { id: 'lectura', t: 'Lectura y voz', l: [
    ['leer', 'Cómo quiero leer', 'Letra, espacios y regla de lectura', 'atkinson, dislexia, letra legible, mas espacio, letra grande, regla de lectura, accesibilidad, interlineado'],
    ['voz', 'Lectura en voz alta', 'Qué voz lee y a qué velocidad', 'voz, narrador, escuchar, velocidad de la voz'],
    ['sonido', 'Sonidos de la app', 'Encenderlos o apagarlos', 'audio, volumen, silencio, parlante'],
  ] },
  { id: 'movimiento', t: 'Movimiento y 3D', l: [
    ['movimiento', 'Movimiento', 'Todo, suave o quieto, y «Necesito calma»', 'animaciones, mareo, reducir movimiento, menos movimiento, accesibilidad'],
    ['dedos', 'Dos dedos en el trackpad', 'Girar la vista o acercarla', 'touchpad, panel tactil, magic mouse, orbitar, zoom'],
    ['calidad', 'Calidad gráfica', 'Nitidez de la imagen y rendimiento', 'lento, anda lento, rendimiento, tarjeta de video, nitidez, resolucion, pixelado, borroso, ahorro, bateria, se calienta'],
    ['cuadros', 'Cuadros por segundo', 'Fluidez y gasto de batería', 'fps, bateria, fluidez, hz'],
  ] },
  { id: 'teclado', t: 'Teclado', l: [
    ['sueltas', 'Atajos de una letra', 'Activados, apagados o con Alt', 'teclas, atajos de teclado, dictado por voz, accesibilidad, wcag'],
    ['casa', 'Tecla del botón Inicio', 'Una tecla para volver a la pantalla de inicio', 'casa, boton casa, portada, volver al inicio, atajo, asignar tecla'],
    ['teclas', 'Teclas para moverse y barra rápida', 'En el Laboratorio y en Formación de enlaces', 'wasd, cambiar teclas, controles, configurar teclas, moverse'],
  ] },
  { id: 'clase', t: 'Clase', l: [
    ['sala', 'En el Modo docente', 'Letra de la sala, respuestas y minutos', 'proyector, tamaño de la letra, mostrar respuestas, reloj, minutos, secuencia de clase'],
    ['notacion', 'Notación de los cálculos', 'Cifras, fracciones y unidades', 'cifras significativas, division, resta, decimales, analisis dimensional, fraccion'],
    ['curso', 'En los celulares del curso', 'El código para dejarles la app guardada', 'preparar el curso, qr, instalar en los celulares'],
  ] },
  { id: 'app', t: 'La app', l: [
    ['abrir', 'Al abrir la aplicación', 'Partir en la portada o donde quedó', 'ultimo modo usado, entrar directo, inicio'],
    ['instalar', 'Usar como aplicación', 'Instalarla y usarla sin internet', 'instalar, sin internet, sin conexion, icono', 'web'],
    ['datos', 'Datos guardados en este computador', 'Borrar lo construido, el avance o el cuaderno', 'borrar, borrar datos, borrar cuaderno, borrar avance, progreso, privacidad, reiniciar'],
    ['uso', 'Versión y aviso de uso', 'Qué versión es y cómo se puede usar', 'licencia, derechos, autor, version, permiso'],
  ] },
];
/** En qué categoría está un ajuste (o la misma, si ya es una categoría). null si no existe */
export const grupoDe = (id) => { const g = GRUPOS_AJUSTES.find((x) => x.id === id && !x.l.some(([k]) => k === id)) || GRUPOS_AJUSTES.find((x) => x.l.some(([k]) => k === id)); return g ? g.id : null; };
export const todosLosAjustes = () => GRUPOS_AJUSTES.flatMap((g) => g.l.map(([id, t, d, alt, solo]) => ({ id, t, d, alt, solo, grupo: g.id, donde: g.t })));

/* ---------- la tecla del botón Inicio ---------- */
// Lo que ya hace cada tecla, en toda la app o en alguna sección. Las de moverse y la barra rápida se cambian en Ajustes: esas llegan aparte
const USADAS = {
  c: 'centrar la vista', h: 'ocultar los botones', u: 'el sonido', n: 'el cuaderno', t: 'el ticket de salida', g: 'el glosario', o: '«Para docentes»', i: '«Practicar sin nombres»', y: 'la pizarra', q: '«Compartir»',
  '/': 'el buscador', '?': 'la ayuda', '+': 'acercar', '=': 'acercar', '-': 'alejar', _: 'alejar', ',': 'el ejemplo anterior', '.': 'el ejemplo siguiente',
  w: 'moverse', a: 'moverse', s: 'moverse', d: 'moverse', e: 'la barra rápida', v: 'el Laboratorio', r: 'el Laboratorio', l: 'el Laboratorio', m: 'el Laboratorio', x: 'el Laboratorio', f: 'el Laboratorio', p: 'la pregunta del Modo docente', b: 'oscurecer la pantalla',
};
const FUNCION = { F1: 'la ayuda', F2: 'el Modo docente', F4: 'el Modo docente', F8: 'esto mismo', F11: 'la pantalla completa' };
const PERMITIDAS = { Home: 'Inicio', Insert: 'Insert' }; // teclas con nombre que ni la app ni el navegador ocupan en una escena
export const nombreCasa = (t) => (t ? PERMITIDAS[t] || t.toUpperCase() : '');
/** ¿Esta tecla escribe un solo signo? Entonces obedece a «Atajos de una letra» (WCAG 2.1.4) */
export const esDeUnaLetra = (t) => [...String(t || '')].length === 1;
/**
 * ¿Sirve esta pulsación para el botón Inicio? e: el evento; suyas: { 'KeyW': 'Avanzar', … }, las que la persona puede haber cambiado.
 * Devuelve { tecla } o { no: 'por qué' }. Con { espera: true } solo se apretó un modificador: se sigue esperando
 */
export function revisarTecla(e, suyas = {}) {
  const k = String(e.key || '');
  if (/^(Shift|Control|Alt|Meta|AltGraph|CapsLock|NumLock|Dead|Unidentified|Process)$/.test(k) || !k) return { espera: true };
  if (e.ctrlKey || e.metaKey || e.altKey) return { no: 'Elija una tecla sola, sin Ctrl ni Alt: esas combinaciones son del navegador.' };
  if (PERMITIDAS[k]) return { tecla: k };
  if (/^F\d+$/.test(k)) return { no: FUNCION[k] ? `${k} ya es de ${FUNCION[k]}.`.replace('de el ', 'del ').replace('ya es de esto mismo', 'ya lleva a la pantalla de inicio') : `${k} es del navegador.` };
  if (!esDeUnaLetra(k) || k === ' ') return { no: 'Esa tecla sirve para moverse por la página. Elija una letra.' };
  const t = k.toLowerCase(), codigo = String(e.code || '').replace(/(Shift|Control|Alt|Meta)(Left|Right)$/, '$1');
  if (/\d/.test(t)) return { no: 'Los números eligen los momentos y la barra rápida.' };
  if (suyas[codigo]) return { no: `La ${t.toUpperCase()} ya se usa en «${suyas[codigo]}».` };
  if (USADAS[t]) return { no: `La ${t.toUpperCase()} ya se usa para ${USADAS[t]}.` };
  if (!/^[a-zñ]$/.test(t)) return { no: 'Ese signo cambia de lugar según el teclado. Elija una letra.' };
  return { tecla: t };
}
/** Las letras que quedan libres, para decirlas cuando se elige una ocupada */
export const libres = (suyas = {}) => [...'abcdefghijklmnñopqrstuvwxyz'].filter((t) => !USADAS[t] && !suyas[`Key${t.toUpperCase()}`]);
/** ¿Esta pulsación es la del botón Inicio? Nunca con Ctrl, Alt o Windows, ni si otro control ya la usó, ni al dejarla apretada */
export const esCasa = (e, tecla) => !!tecla && !e.defaultPrevented && !e.repeat && !e.ctrlKey && !e.metaKey && !e.altKey && (esDeUnaLetra(tecla) ? String(e.key).toLowerCase() === tecla : e.key === tecla);
/** Lo guardado puede venir dañado o de otra versión: se usa solo si de verdad sirve */
export const casaGuardada = (v, suyas = {}) => (typeof v === 'string' && v && revisarTecla({ key: v, code: esDeUnaLetra(v) ? `Key${v.toUpperCase()}` : v }, suyas).tecla) || '';
