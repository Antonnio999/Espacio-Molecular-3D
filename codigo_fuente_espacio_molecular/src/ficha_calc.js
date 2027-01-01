// «Para docentes» (1.6.0), la parte sin página: junta la ficha de una sección con lo que la app ya sabe de ella (OA, momentos y fuentes)
// y la escribe como texto para copiar. Lo prueba tools/pruebas/fichas.mjs.
import { OAS, CURSOS, HABILIDADES_OA, rotuloOA, textoOficial } from './curriculo.js';
import { oasDeSeccion } from './ticket_datos.js';
import { MOMENTOS } from './momentos_datos.js';
import { claveSeccion } from './momentos_calc.js';
import { FICHAS } from './fichas_docente/index.js';
import { FUENTES, ADEMAS } from './fichas_docente/fuentes.js';
import { tablaDe } from './retos_calc.js';
import { RETOS_M1 } from './modos/escenas/retos_m1.js';

export const DURACIONES = [45, 90];
export const ETAPAS = ['Enganchar', 'Explorar', 'Explicar', 'Elaborar', 'Evaluar'];
export const TIPOS = ['Observar', 'Explicar', 'Aplicar'];
export const NIVELES = ['Lo que se ve', 'Las partículas', 'Cómo se escribe'];
export const AVISO_IDEAS = 'Son ideas que otros estudios encontraron, varios de ellos en otros países y con estudiantes mayores. Sirven para escuchar al curso, no para darlas por hechas.';
export const AVISO_5E = 'El 5E es una forma de ordenar la clase, no la única. Cambie los tiempos y el orden según su curso.';
export const AVISO_FICHA = 'El texto del OA es cita de las Bases Curriculares. El resto es una propuesta de esta app, no un documento del Mineduc.';
// referencias que valen para todas las fichas
export const MARCO = [
  'Ministerio de Educación de Chile (2015). Bases Curriculares 7.° básico a 2.° medio, Ciencias Naturales.',
  'Niveles: Johnstone, A. H. (1991). Journal of Computer Assisted Learning, 7(2), 75-83.',
  'Ciclo 5E: BSCS (2006). The BSCS 5E Instructional Model.',
];

export const seccionDe = (clave) => { const i = clave.indexOf('-'); return i < 0 ? [clave, null] : [clave.slice(0, i), clave.slice(i + 1)]; };
const oaDe = (id) => OAS.find((o) => o.id === id);
export const cursoDe = (o) => CURSOS.find((c) => c.id === o.curso).nombre;
export const momentosDe = (clave) => (MOMENTOS[clave] ? MOMENTOS[clave].m.map((x) => x.n) : []);

/** Las fichas completas de un OA, en el orden del currículum */
export const conFicha = (id) => oaDe(id).secciones.map(([m, s]) => claveSeccion(m, s)).filter((k) => FICHAS[k]);
/** [[OA, [claves]]]: cada ficha una sola vez, bajo su OA principal */
export const indiceFichas = () => OAS.map((o) => [o, conFicha(o.id).filter((k) => FICHAS[k].oa === o.id)]).filter(([, l]) => l.length);

/** Lo que hay que mostrar de una sección. f: null si todavía no tiene ficha completa */
export function armarFicha(modo, sub) {
  const clave = claveSeccion(modo, sub), f = FICHAS[clave] || null, ids = oasDeSeccion(modo, sub);
  // el repaso de 7.° no tiene un texto oficial propio en la app: si la sección trabaja otro OA, manda ese
  const id = f ? f.oa : ids.find((x) => textoOficial(oaDe(x))) || ids[0], o = id ? oaDe(id) : null;
  return {
    clave, f, oa: o, oficial: o && textoOficial(o), otros: ids.filter((x) => x !== id).map(oaDe),
    hab: f ? HABILIDADES_OA[o.curso][f.hab] : null, momentos: momentosDe(clave),
    // sin ficha: otras secciones del mismo OA que sí la tienen
    cerca: f ? [] : [...new Set(ids.flatMap(conFicha))],
    fuentes: f ? [...new Set([...f.creen.map((c) => c.f), ...(ADEMAS[clave] || [])])].map((k) => FUENTES[k].r) : [],
    tabla: RETOS_M1[clave] ? tablaDe([...(RETOS_M1[clave].mas || []), ...RETOS_M1[clave].retos]) : [], // qué mide cada reto (1.7.0)
  };
}
export const minutos = (f, dur) => f.t[DURACIONES.indexOf(dur)];
export const cita = (k) => FUENTES[k].c;

/** La ficha como texto, para pegarla en una planificación */
export function textoFicha(x, { nombre, nombreDe, dur = 45, nota = '' }) {
  const { f, oa, oficial } = x, l = [], t = (s) => l.push('', s.toUpperCase());
  l.push(`${nombre} · Para docentes`);
  if (oa) {
    t('Qué se trabaja'); l.push(`${rotuloOA(oa)} · ${cursoDe(oa)} · ${oa.eje}`, oficial ? oficial.texto : oa.texto, ...(oficial ? oficial.puntos : []).map((p) => `- ${p}`));
    if (x.hab) l.push(`Habilidad: ${x.hab}`);
  }
  if (f) {
    t('Antes conviene saber'); l.push(...f.antes.map(([s, k]) => `- ${s} (${nombreDe(k)})`));
    t('Lo que suelen creer');
    f.creen.forEach((c, i) => l.push(`${i + 1}. Suelen pensar: ${c.dice} (${cita(c.f)})`, `   Por qué parece razonable: ${c.porque}`, `   Cómo mostrarlo aquí${c.m ? ` (${x.momentos[c.m - 1]})` : ''}: ${c.muestra}`, `   Pregunta que lo detecta: ${c.q}`, `   Respuesta: ${c.r}`));
  }
  if (nota) { t('Lo vi en mi curso'); l.push(nota); }
  if (f) {
    t('Tres preguntas'); f.preg.forEach(([q, r], i) => l.push(`- ${TIPOS[i]}: ${q}`, `  Respuesta: ${r}`));
    t(`Secuencia 5E, ${dur} minutos`); f.c5.forEach(([s, m], i) => l.push(`- ${ETAPAS[i]} (${minutos(f, dur)[i]} min): ${s}${m ? ` [${x.momentos[m - 1]}]` : ''}`, ...(i === 3 && dur === 90 ? [`  Además: ${f.mas}`] : [])));
    t('Los tres niveles'); f.niveles.forEach((s, i) => l.push(`- ${NIVELES[i]}: ${s}`));
    t('Más apoyo o más desafío'); l.push(`- Más apoyo: ${f.apoyo}`, `- Más desafío: ${f.desafio}`);
    if (x.tabla.length) { t('Qué mide cada reto'); l.push(...x.tabla.map((r) => `- Nivel ${r.nivel}, ${r.nombre}: ${r.demuestra} Indicador: ${r.indicador} (Mineduc, 2016b, pág. ${r.pagina}). Se responde: ${r.maneras.toLowerCase()}. ${r.variantes} variantes.`)); }
    t('Fuentes'); l.push(...x.fuentes, ...MARCO, AVISO_IDEAS);
  }
  l.push('', AVISO_FICHA, 'Espacio Molecular 3D');
  return l.join('\n');
}
