// Ticket de salida: forma del banco, elección de preguntas, secciones por objetivo y texto para copiar.
//   node --no-warnings tools/pruebas/ticket.mjs
import fs from 'node:fs';
import { BANCO, oasDeSeccion, claveTicket, elegirPreguntas, textoTicket, SEMAFORO, REFLEXIONES } from '../../src/ticket_datos.js';
import { OAS } from '../../src/curriculo.js';

let mal = 0, n = 0;
const comprobar = (que, ok, detalle = '') => { n++; if (!ok) { mal++; console.log(`MAL  ${que}${detalle ? ` → ${detalle}` : ''}`); } };

comprobar('13 objetivos', OAS.length === 13);
for (const o of OAS) comprobar(`${o.id}: 5 preguntas o más`, BANCO.filter((p) => p.oa === o.id).length >= 5);
comprobar('65 preguntas', BANCO.length === 65, String(BANCO.length));
comprobar('sin ids repetidos', new Set(BANCO.map((p) => p.id)).size === BANCO.length);
comprobar('sin preguntas repetidas', new Set(BANCO.map((p) => p.q)).size === BANCO.length);
for (const p of BANCO) {
  comprobar(`${p.id}: 3 o 4 alternativas`, p.op.length === 3 || p.op.length === 4, String(p.op.length));
  comprobar(`${p.id}: la correcta está entre ellas`, Number.isInteger(p.ok) && p.ok >= 0 && p.ok < p.op.length, String(p.ok));
  comprobar(`${p.id}: sin alternativas repetidas`, new Set(p.op.map((t) => t.toLowerCase())).size === p.op.length);
  comprobar(`${p.id}: explicación de una línea`, p.por.length >= 20 && p.por.length <= 130, String(p.por.length));
  comprobar(`${p.id}: pregunta que cabe en la pantalla`, p.q.length <= 170, String(p.q.length));
}
// la correcta no está siempre en el mismo lugar
const lugares = [0, 1, 2].map((k) => BANCO.filter((p) => p.ok === k).length);
comprobar('la correcta se reparte', lugares.every((k) => k >= 5), lugares.join('/'));

// cada sección con objetivo encuentra su banco
let secciones = 0;
for (const o of OAS) for (const [m, s] of o.secciones) {
  secciones++;
  const l = oasDeSeccion(m, s);
  comprobar(`${m}/${s || ''} encuentra ${o.id}`, l.includes(o.id), l.join(' '));
}
comprobar('el Laboratorio libre está en 3 objetivos', oasDeSeccion('libre', null).length === 3, oasDeSeccion('libre', null).join(' '));
comprobar('Desafíos no tiene objetivo', oasDeSeccion('desafios', null).length === 0);
comprobar('la pantalla de inicio no tiene objetivo', oasDeSeccion('inicio', 'tarjetas').length === 0);

// elegir: dos distintas, repetible, y la correcta sigue siendo la misma frase aunque se ordene distinto
for (const semilla of [1, 2, 3, 40, 500]) {
  const l = elegirPreguntas('8-13', 2, semilla);
  comprobar(`semilla ${semilla}: 2 preguntas distintas`, l.length === 2 && l[0].id !== l[1].id);
  for (const p of l) { const o = BANCO.find((x) => x.id === p.id); comprobar(`semilla ${semilla}: la correcta se conserva (${p.id})`, p.op[p.ok] === o.op[o.ok]); }
  comprobar(`semilla ${semilla}: se repite igual`, JSON.stringify(l) === JSON.stringify(elegirPreguntas('8-13', 2, semilla)));
}

// claves aparte: ninguna clave de ticket se confunde con una de sección (“modo/parte”)
for (const o of OAS) comprobar(`clave ${claveTicket(o.id)} aparte`, claveTicket(o.id) === `ticket:${o.id}` && !claveTicket(o.id).includes('/'));
const progreso = fs.readFileSync(new URL('../../src/progreso.js', import.meta.url), 'utf8');
const ticket = fs.readFileSync(new URL('../../src/ticket.js', import.meta.url), 'utf8');
comprobar('el ticket no usa el avance de las secciones', !/from '\.\/progreso\.js'/.test(ticket) && !/ticket/i.test(progreso));

// el texto que se copia
const preguntas = elegirPreguntas('8-14', 2, 7);
const txt = textoTicket({ fecha: '17-12-2026', seccion: 'Tabla periódica 3D', oa: 'OA 14', preguntas, respuestas: [preguntas[0].ok, null], semaforo: 'amarillo', tipo: 'duda', reflexion: ' Los grupos ' });
comprobar('texto: encabezado y sección', txt.startsWith('Ticket de salida · Espacio Molecular 3D\nFecha: 17-12-2026\nSección: Tabla periódica 3D\nObjetivo: OA 14'), txt);
comprobar('texto: marca la buena y la sin responder', txt.includes('✓') && txt.includes('(sin responder)'));
comprobar('texto: semáforo y reflexión', txt.includes('🟡 Lo entendí a medias') && txt.includes('Algo que todavía no entiendo: Los grupos'));
comprobar('texto sin resultados', !textoTicket({ preguntas, respuestas: [0, 0], conResultado: false }).match(/[✓✗]/));
comprobar('tres colores y tres reflexiones', SEMAFORO.length === 3 && REFLEXIONES.length === 3);

console.log(`Preguntas: ${BANCO.length} · secciones con objetivo: ${secciones}`);
console.log(mal ? `\n${mal} fallas de ${n}` : `bien ${n} casos\n\nTodo bien`);
process.exit(mal ? 1 : 0);
