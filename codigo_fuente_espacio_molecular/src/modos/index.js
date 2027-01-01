import { libre } from './libre.js';
import { entorno } from './entorno.js';
import { modelos } from './modelos.js';
import { atomo } from './atomo.js';
import { tabla } from './tabla.js';
import { enlace } from './enlace.js';
import { fuerzas } from './fuerzas.js';
import { reacciones } from './reacciones.js';
import { desafios } from './desafios.js';
import { inicio } from './inicio.js';
import { materia } from './materia.js';
import { experimentos } from './experimentos.js';
import { circuitos } from './circuitos.js';
import { cotidianas } from './cotidianas.js';
import { estequiometria } from './estequiometria.js';
import { sustancias } from './sustancias.js';
import { vida } from './vida.js';
import { cargas } from './cargas.js';
import { generacion } from './generacion.js';
import { conservacion } from './conservacion.js';
import { nomenclatura } from './nomenclatura.js';

const I = (d) => `<svg viewBox="0 0 24 24">${d}</svg>`;

export const GRUPOS = [
  { id: 'lab', nombre: 'Explorar' },
  { id: 't1', nombre: 'Tema 1 · Elementos químicos en el entorno' },
  { id: 't2', nombre: 'Tema 2 · Los modelos atómicos' },
  { id: 't3', nombre: 'Tema 3 · Tabla periódica' },
  { id: 't4', nombre: 'Tema 4 · Enlace químico' },
  { id: 'exp', nombre: 'Experimentos' },
  { id: 'm1', nombre: '1.° medio' }, // 1.7.0: los 5 módulos de 1.° medio, en el orden de siempre (OA 17, 18, 18, 19 y 20). Ningún id cambió
  { id: 'mas', nombre: 'Práctica' },
];

export const MODOS = [
  { id: 'libre', grupo: 'lab', nombre: 'Laboratorio libre', desc: 'Espacio vacío para construir átomos y moléculas', mod: libre,
    icono: I('<circle cx="7" cy="8" r="3"/><circle cx="17" cy="8" r="3"/><circle cx="12" cy="17" r="3"/><path d="M9.5 9.5l1.4 5M14.5 9.5l-1.4 5"/>') },
  { id: 'materia', grupo: 't1', nombre: '¿Qué es la materia?', desc: 'Partículas en movimiento, estados y mezclas', mod: materia,
    icono: I('<path d="M9 3h6M10 3v6l-5 9a2 2 0 0 0 1.8 3h10.4a2 2 0 0 0 1.8-3l-5-9V3"/><circle cx="10" cy="16" r="1.2"/><circle cx="14" cy="14" r="1.2"/><circle cx="13" cy="18" r="1.2"/>'),
    subs: [{ id: 'estados', nombre: 'Estados de la materia' }, { id: 'mezclas', nombre: 'Sustancias puras y mezclas' }] },
  { id: 'entorno', grupo: 't1', nombre: 'Elementos en el entorno', desc: 'De qué está hecho el universo, el aire y los seres vivos', mod: entorno,
    icono: I('<circle cx="12" cy="12" r="8"/><path d="M4 12h16M12 4c3 3 3 13 0 16M12 4c-3 3-3 13 0 16"/>'),
    subs: [{ id: 'universo', nombre: 'Universo' }, { id: 'cuerpo', nombre: 'Cuerpo humano' }, { id: 'aire', nombre: 'Aire' }, { id: 'corteza', nombre: 'Corteza terrestre' }, { id: 'chon', nombre: 'C, H, O y N en la naturaleza' }, { id: 'bio', nombre: 'Biomoléculas' }, { id: 'litio', nombre: 'Litio: del salar a la batería' }] },
  { id: 'vida', grupo: 't1', nombre: 'Elementos y vida', desc: 'Ciclos, cadenas de carbono, elementos traza y recursos de Chile (OA 15)', mod: vida,
    icono: I('<path d="M5 19C5 10 11 5 20 5c0 9-5 15-14 14"/><path d="M5 19c3-5 6-7 10-9"/>'),
    subs: [{ id: 'tierra', nombre: 'La Tierra y los seres vivos' }, { id: 'carbono', nombre: 'Ciclo del carbono' }, { id: 'nitrogeno', nombre: 'Ciclo del nitrógeno' }, { id: 'cadenas', nombre: 'Carbono y silicio' }, { id: 'traza', nombre: 'Elementos traza' }, { id: 'recursos', nombre: 'Recursos de Chile' }] },
  { id: 'modelos', grupo: 't2', nombre: 'Modelos atómicos', desc: 'De Demócrito al modelo mecanocuántico, con sus experimentos', mod: modelos,
    icono: I('<circle cx="12" cy="12" r="2"/><ellipse cx="12" cy="12" rx="9" ry="3.6"/><ellipse cx="12" cy="12" rx="9" ry="3.6" transform="rotate(60 12 12)"/><ellipse cx="12" cy="12" rx="9" ry="3.6" transform="rotate(120 12 12)"/>'),
    subs: [{ id: 'cuatro', nombre: 'Los cuatro elementos' }, { id: 'democrito', nombre: 'Demócrito y Leucipo' }, { id: 'leyes', nombre: 'Lavoisier y Proust' }, { id: 'dalton', nombre: 'Dalton' }, { id: 'thomson', nombre: 'Thomson' }, { id: 'millikan', nombre: 'Millikan' }, { id: 'rutherford', nombre: 'Rutherford' }, { id: 'bohr', nombre: 'Bohr' }, { id: 'cuantico', nombre: 'Mecanocuántico' }, { id: 'chadwick', nombre: 'Chadwick' }, { id: 'comparar', nombre: 'Comparar modelos' }] },
  { id: 'atomo', grupo: 't2', nombre: 'Arma un átomo', desc: 'Partículas subatómicas, isótopos y configuración electrónica', mod: atomo,
    icono: I('<circle cx="12" cy="12" r="3"/><circle cx="12" cy="12" r="8" stroke-dasharray="2 3"/><circle cx="20" cy="12" r="1.4"/>'),
    subs: [{ id: 'armar', nombre: 'Arma un átomo' }, { id: 'isotopos', nombre: 'Isótopos y masa atómica' }, { id: 'particulas', nombre: 'Partículas: masa y tamaño' }] },
  { id: 'tabla', grupo: 't3', nombre: 'Tabla periódica', desc: 'Su historia, propiedades periódicas y metales vs. no metales', mod: tabla,
    icono: I('<rect x="3" y="5" width="4" height="4"/><rect x="17" y="5" width="4" height="4"/><rect x="3" y="10" width="4" height="4"/><rect x="8" y="10" width="4" height="4"/><rect x="12.5" y="10" width="4" height="4"/><rect x="17" y="10" width="4" height="4"/><rect x="3" y="15" width="18" height="4"/>'),
    subs: [{ id: 'tabla3d', nombre: 'Tabla periódica 3D' }, { id: 'historia', nombre: 'Historia de la tabla periódica' }, { id: 'propiedades', nombre: 'Metales, no metales y metaloides' }, { id: 'alcalinos', nombre: 'Alcalinos en agua' }, { id: 'armar', nombre: 'Arma la tabla' }] },
  { id: 'sustancias', grupo: 't4', nombre: 'Átomos y sustancias', desc: 'Del vaso al átomo, elemento, compuesto o mezcla y alótropos (OA 13)', mod: sustancias,
    icono: I('<circle cx="6.5" cy="6.5" r="3"/><circle cx="17.5" cy="7" r="3"/><circle cx="11" cy="9.5" r="3"/><path d="M4 20h16M7 20l2-5h6l2 5"/>'),
    subs: [{ id: 'zoom', nombre: 'Del vaso al átomo' }, { id: 'clasificar', nombre: '¿Elemento, compuesto o mezcla?' }, { id: 'alotropos', nombre: 'Alótropos' }] },
  { id: 'enlace', grupo: 't4', nombre: 'Enlace químico', desc: 'Octeto, tipos de enlace, iones, metales y redes', mod: enlace,
    icono: I('<circle cx="6" cy="12" r="3.5"/><circle cx="18" cy="12" r="3.5"/><path d="M9.5 10.8h5M9.5 13.2h5"/>'),
    subs: [{ id: 'formacion', nombre: 'Formación de enlaces (arrastrar átomos)' }, { id: 'octeto', nombre: 'Estabilidad: octeto y dueto' }, { id: 'prediccion', nombre: '¿Qué enlace se forma?' }, { id: 'covalente', nombre: 'Enlace covalente' }, { id: 'ionico', nombre: 'Enlace iónico' }, { id: 'metalico', nombre: 'Enlace metálico' }, { id: 'redes', nombre: 'Redes cristalinas' }, { id: 'propiedades', nombre: 'Iónicos y covalentes en la práctica' }] },
  { id: 'fuerzas', grupo: 't4', nombre: 'Geometría e interacciones', desc: 'Formas de las moléculas, polaridad y fuerzas entre moléculas', mod: fuerzas,
    icono: I('<circle cx="12" cy="8" r="3"/><circle cx="6" cy="16" r="2.2"/><circle cx="18" cy="16" r="2.2"/><path d="M10.3 10.3L7.4 14.3M13.7 10.3l2.9 4"/>'),
    subs: [{ id: 'geometria', nombre: 'Geometría molecular' }, { id: 'polaridad', nombre: 'Polaridad' }, { id: 'puentes', nombre: 'Puentes de hidrógeno' }, { id: 'dipolo', nombre: 'Fuerzas dipolo-dipolo' }] },
  { id: 'experimentos', grupo: 'exp', nombre: 'Experimentos', desc: 'Fuerzas eléctricas (OA 8), color de las llamas y calor, para explorar con el mouse', mod: experimentos,
    icono: I('<path d="M9 3h6M10 3v5.5L5.2 17.4A2.4 2.4 0 0 0 7.3 21h9.4a2.4 2.4 0 0 0 2.1-3.6L14 8.5V3"/><path d="M7.5 14.5h9"/>'),
    subs: [{ id: 'electrica', nombre: 'Fuerzas eléctricas (OA 8 Física)' }, { id: 'globo', nombre: 'Electricidad estática' }, { id: 'llama', nombre: 'Luz y color: ensayo a la llama' }, { id: 'calor', nombre: 'Transferencia de calor' }, { id: 'conveccion', nombre: 'Convección y radiación', en: 'calor' }, { id: 'temperatura', nombre: 'Temperatura y equilibrio' }] },
  { id: 'cargas', grupo: 'exp', nombre: 'Electrizar y riesgos', desc: 'Electroscopio por contacto e inducción; rayos, autos y bencineras (OA 8 Física)', mod: cargas,
    icono: I('<path d="M13 2L5 14h6l-1 8 9-13h-6z"/>'),
    subs: [{ id: 'electroscopio', nombre: 'El electroscopio' }, { id: 'riesgos', nombre: 'Riesgos eléctricos' }] },
  { id: 'circuitos', grupo: 'exp', nombre: 'Circuitos y casa', desc: 'Serie y paralelo, multímetro, tablero de la casa y boleta de la luz (OA 10 Física)', mod: circuitos,
    icono: I('<path d="M4 7h5M15 7h5v10H4V7M4 12H4"/><circle cx="12" cy="7" r="3"/><path d="M8 17v3M16 17v3"/>'),
    subs: [{ id: 'circuito', nombre: 'Circuitos en serie y paralelo' }, { id: 'casa', nombre: 'La electricidad de la casa' }] },
  { id: 'generacion', grupo: 'exp', nombre: 'Generar electricidad', desc: 'Pilas, panel solar, generador de las centrales y la matriz de Chile (OA 9 Física)', mod: generacion,
    icono: I('<circle cx="12" cy="12" r="3"/><path d="M12 2v3M12 19v3M2 12h3M19 12h3M5 5l2 2M17 17l2 2M19 5l-2 2M7 17l-2 2"/>'),
    subs: [{ id: 'pila', nombre: 'Pilas y baterías' }, { id: 'panel', nombre: 'Panel fotovoltaico' }, { id: 'generador', nombre: 'Generador y centrales' }, { id: 'matriz', nombre: 'La matriz de Chile' }] },
  { id: 'cotidianas', grupo: 'm1', nombre: 'Reacciones en la vida diaria', desc: 'Fermentación, combustión, oxidación y ácidos (OA 17)', mod: cotidianas,
    icono: I('<path d="M12 3c1 4 6 6 6 11a6 6 0 0 1-12 0c0-2.5 1.2-4 2.4-5 .1 2 1 3 2.1 3C12 12 10 8 12 3z"/><circle cx="10.5" cy="16" r="1"/><circle cx="13.8" cy="15" r="1"/>'),
    subs: [{ id: 'evidencias', nombre: 'Panel de evidencias' }, { id: 'fermentacion', nombre: 'Fermentación' }, { id: 'combustion', nombre: 'Combustión completa e incompleta' }, { id: 'oxidacion', nombre: 'Oxidación: los tres clavos' }, { id: 'rapidez', nombre: 'Rapidez y choques' }, { id: 'tipos', nombre: 'Tipos de reacción' }, { id: 'neutralizacion', nombre: 'Ácidos, bases y neutralización' }, { id: 'atmosfera', nombre: 'Invernadero, lluvia ácida y esmog' }] },
  { id: 'reacciones', grupo: 'm1', nombre: 'Reacciones y ecuaciones', desc: 'Balancear y ver cómo se reordenan los átomos', mod: reacciones,
    icono: I('<path d="M3 12h14M13 8l4 4-4 4"/><circle cx="20" cy="12" r="1.5"/>') },
  { id: 'conservacion', grupo: 'm1', nombre: 'Conservación de la masa', desc: 'Abierto o cerrado, el asado y datos de laboratorio (OA 18)', mod: conservacion,
    icono: I('<path d="M10 3h4M11 3v4l-4 7a2 2 0 0 0 1.8 3h6.4a2 2 0 0 0 1.8-3l-4-7V3"/><path d="M4 20h16"/>'),
    subs: [{ id: 'abierto', nombre: 'Abierto o cerrado' }, { id: 'asado', nombre: '¿Adónde fue la masa?' }, { id: 'datos', nombre: 'Datos de laboratorio' }] },
  { id: 'nomenclatura', grupo: 'm1', nombre: 'Compuestos y nomenclatura', desc: 'Compuestos binarios y ternarios, sus nombres y los de la casa (OA 19)', mod: nomenclatura,
    icono: I('<circle cx="7.5" cy="9" r="4.5"/><circle cx="17" cy="9" r="4.5"/><path d="M7.5 7v4M5.5 9h4M15 9h4M4 18h16M7 21h10"/>'),
    subs: [{ id: 'fabrica', nombre: 'Fábrica de compuestos' }, { id: 'estados', nombre: 'Estados de oxidación' }, { id: 'formacion', nombre: 'Árbol de formación' }, { id: 'clasificar', nombre: '¿Binario o ternario?' }, { id: 'nombres', nombre: 'Practicar nombres' }, { id: 'casa', nombre: 'Compuestos de la casa' }, { id: 'pigmentos', nombre: 'La caja de pigmentos' }] },
  { id: 'estequiometria', grupo: 'm1', nombre: 'Estequiometría', desc: 'Mol, masa molar, limitante, rendimiento y fórmula empírica (OA 20)', mod: estequiometria,
    icono: I('<path d="M12 4v16M7 20h10M4 7h16"/><path d="M4 7l-2.5 6h5zM20 7l-2.5 6h5z"/>'),
    subs: [{ id: 'mol', nombre: 'El mol: la docena química' }, { id: 'molar', nombre: 'Masa molar' }, { id: 'proporciones', nombre: 'Proporciones en mol y en gramos' }, { id: 'limitante', nombre: 'Reactivo limitante' }, { id: 'rendimiento', nombre: 'Rendimiento' }, { id: 'fotosintesis', nombre: 'Fotosíntesis en gramos' }, { id: 'formula', nombre: 'Fórmula empírica y molecular' }] },
  { id: 'desafios', grupo: 'mas', nombre: 'Desafíos', desc: 'Retos para practicar con el simulador', mod: desafios,
    icono: I('<path d="M8 4h8v4a4 4 0 0 1-8 0zM6 5H3v2a3 3 0 0 0 3 3M18 5h3v2a3 3 0 0 1-3 3M12 12v4M8 20h8"/>') },
  { id: 'inicio', grupo: 'oculto', nombre: 'Pantalla de inicio', desc: '', mod: inicio, icono: '' },
];
