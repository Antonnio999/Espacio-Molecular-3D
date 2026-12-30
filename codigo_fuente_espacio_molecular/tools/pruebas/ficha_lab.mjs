// La ficha del Laboratorio libre (1.6.0): qué muestra de entrada, qué queda detrás de cada desplegable y que abrirla o cerrarla no mueve la cámara.
import { mundoNuevo, THREE } from './sin-navegador.mjs';
import { quitaLugar, crearRetencion } from '../../src/quieta_calc.js';
const { mostrarFichaLab, esencial, completa } = await import('../../src/ficha_lab.js');
const { EL } = await import('../../src/quimica.js');
let ok = 0, mal = 0; const comprobar = (si, que) => { if (si) ok++; else { mal++; console.log('✗ ' + que); } };

/* 1. la cámara: una pantalla de mentira, con la zona libre según lo que esté abierto y una cámara que la sigue, como en main.js */
function pantalla({ quieta, celular }) {
  const p = { ancho: celular ? 390 : 1366, leer: true, ficha: false, camara: null, movio: 0 };
  const zona = (camara) => { let x1 = p.ancho; if (p.leer) x1 -= celular ? 200 : 350; if (quitaLugar({ abierta: p.ficha, quieta, camara })) x1 -= 320; return String(x1); };
  const R = crearRetencion(() => zona(true)); p.camara = zona(true); p.zonaLetreros = () => zona(false);
  p.cambio = () => { if (R.aguanta()) return; const z = zona(true); if (z !== p.camara) { p.camara = z; p.movio++; } };
  p.abrir = () => { const hacer = () => { if (celular) p.leer = false; p.ficha = true; p.cambio(); }; if (p.ficha) return; if (quieta) R.retener(hacer); else hacer(); p.cambio(); p.cambio(); };
  p.cerrar = () => { const hacer = () => { p.ficha = false; p.cambio(); }; if (quieta) R.retener(hacer); else hacer(); p.cambio(); p.cambio(); };
  return p;
}
for (const celular of [false, true]) {
  const d = celular ? 'celular' : 'computador', p = pantalla({ quieta: true, celular });
  for (let i = 0; i < 5; i++) { p.abrir(); comprobar(p.movio === 0, `${d}: abrir la ficha no mueve la cámara (vuelta ${i + 1})`); p.cerrar(); comprobar(p.movio === 0, `${d}: cerrarla tampoco (vuelta ${i + 1})`); }
  p.ancho = celular ? 844 : 1920; p.cambio(); comprobar(p.movio === 1, `${d}: al cambiar la pantalla la cámara sí se acomoda`);
  p.leer = !p.leer; p.cambio(); comprobar(p.movio === 2, `${d}: y con el panel «Leer» también`);
  p.abrir(); comprobar(Number(p.zonaLetreros()) < Number(p.camara), `${d}: los letreros sí esquivan la ficha`);
}
const otra = pantalla({ quieta: false, celular: false }); otra.abrir(); comprobar(otra.movio === 1, 'en las demás secciones la ficha se hace su lugar, como antes');

/* 2. lo que se lee. app de mentira que guarda la ficha */
const app = { ficha: { ult: null, mostrar(x) { app.ficha.ult = x; }, ocultar() { app.ficha.ult = null; } } };
const partes = (html) => ({ fuera: html.replace(/<details[\s\S]*?<\/details>/g, ''), dentro: [...html.matchAll(/<details class="([^"]*)"(\s+open)?><summary>([^<]*)<\/summary>([\s\S]*?)<\/details>/g)].map((m) => ({ clase: m[1], abierto: !!m[2], que: m[3], t: m[4] })) });
const poner = (sim, en = []) => { const w = mundoNuevo(), A = sim.map((e, i) => w.agregarAtomo(e, new THREE.Vector3(i * 1.6, (i % 3) * 0.7, (i % 2) * 0.5))); for (const [i, j, o = 1] of en) for (let k = 0; k < o; k++) w.enlazar(A[i], A[j], { guardar: false, colocar: false }); return { w, A }; };
const ver = (sim, en, i = 0) => { const { w, A } = poner(sim, en); mostrarFichaLab(app, w, A[i]); const f = app.ficha.ult; return { ...partes(f.html), titulo: f.titulo.replace(/<[^>]+>/g, '').replace(/\s+/g, ' ').trim(), html: f.html }; };

const c = ver(['C']);
comprobar(c.titulo === 'Carbono C', `título del átomo suelto: ${c.titulo}`);
for (const t of ['Número atómico (Z)', 'Electrones de valencia', 'Enlaces que suele formar', '4 electrones disponibles']) comprobar(c.fuera.includes(t), `a la vista: ${t}`);
for (const t of ['Masa atómica', 'Grupo · período', 'Tipo', 'Estado a 25 °C', 'Configuración', 'Electronegatividad']) comprobar(!c.fuera.includes(t) && c.dentro[0].t.includes(t), `solo en la ficha completa: ${t}`);
comprobar(c.dentro.length === 1 && c.dentro[0].que === 'Ver ficha completa' && !c.dentro[0].abierto, 'un solo desplegable, cerrado');
for (const s of Object.keys(EL)) { const t = esencial(s) + completa(s); comprobar(!/undefined|NaN|null/.test(t), `${s}: sin huecos en su ficha`); comprobar(new RegExp(`Número atómico \\(Z\\)</dt><dd>${EL[s].z}<`).test(t), `${s}: su número atómico`); }

const agua = ver(['O', 'H', 'H'], [[0, 1], [0, 2]]);
comprobar(/^Agua H2O$/.test(agua.titulo), `agua: ${agua.titulo}`);
comprobar(agua.dentro.map((d) => d.que).join() === 'Leer más,Ver ficha completa' && agua.dentro.every((d) => !d.abierto), 'agua: «Leer más» y «Ver ficha completa», cerrados');
comprobar(agua.dentro[0].t.includes('En la vida real') && /Masa molar/.test(agua.dentro[0].t) && agua.fuera.includes('Átomo tocado: oxígeno'), 'agua: «Leer más» trae su texto y sus datos');
const suelta = ver(['C', 'C', 'Cl', 'F', 'H', 'H', 'H', 'H'], [[0, 1], [0, 2], [1, 3], [0, 4], [0, 5], [1, 6], [1, 7]]);
comprobar(/^Estructura personalizada C2H4ClF$/.test(suelta.titulo) && suelta.fuera.includes('sin una ficha en la app') && !suelta.html.includes('En la vida real'), `combinación libre: ${suelta.titulo}`);
const eter = ver(['C', 'O', 'C', 'H', 'H', 'H', 'H', 'H', 'H'], [[0, 1], [1, 2], [0, 3], [0, 4], [0, 5], [2, 6], [2, 7], [2, 8]]);
comprobar(/isómero/.test(eter.fuera) && !/^Etanol/.test(eter.titulo) && !eter.html.includes('En la vida real'), `isómero del etanol: ${eter.titulo}`);
const medio = ver(['O', 'C', 'O'], [[0, 1], [1, 2]]); comprobar(/^Molécula a medio armar/.test(medio.titulo) && /todavía les falta/.test(medio.fuera), `a medio armar: ${medio.titulo}`);
const sal = ver(['Na', 'Cl'], [[0, 1]]); comprobar(/^Cloruro de sodio/.test(sal.titulo), `sal: ${sal.titulo}`);
mostrarFichaLab(app, mundoNuevo(), null); comprobar(app.ficha.ult === null, 'sin átomo, la ficha se cierra');
console.log(`ficha_lab: ${ok} bien, ${mal} mal`); process.exit(mal ? 1 : 0);
