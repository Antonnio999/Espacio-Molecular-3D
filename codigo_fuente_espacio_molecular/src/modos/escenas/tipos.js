// OA 17 · Tipos de reacción: síntesis, descomposición, sustitución y doble sustitución. Arriba, el esquema con bloques
// (A + B → AB); abajo, las moléculas de un ejemplo real que se desarman y se vuelven a armar con los mismos átomos.
import * as THREE from 'three';
import { h, seccion, boton, reproductor, carrusel, ponerTexto, IC } from '../../ui.js';
import { texto, miniAtomos, liberarGrupo } from '../comun.js';
import { cierre, taller, cajaDe, v3 } from './taller.js';
import { montar, enTramo, reordenar, atomosDe, PASOS_ENLACES, relatoEnlaces } from './reac_comun.js';
import { REACC, ecuacion } from './reac_datos.js';

const B = { A: '#2563D9', B: '#F08A24', C: '#1F8A4C', D: '#8E44AD' };
const IZQ = -5.6, DER = 3.2; // dónde empieza cada lado del esquema

// de: dónde parte cada bloque · a: dónde termina (x relativa a cada lado)
export const TIPOS = [
  { id: 'sintesis', n: 'Síntesis', mini: ['Mg', 'O'], forma: 'A + B → AB', verbo: 'Quemar magnesio',
    que: 'Dos sustancias se unen y forman una sola.', ej: 'Una cinta de magnesio arde con luz muy blanca y queda un polvo blanco: óxido de magnesio. (También se usa en bengalas.) Se dibuja un par de iones; el sólido real es una red.',
    bloques: [['A', 0, 1.6], ['B', 1.6, 2.45]],
    lugares: { r: [[-6.6, 0.3], [-6.6, -1.5], [-3.8, -0.6]], p: [[3.6, 0.3], [3.6, -1.5]] },
    cambio: { q: 'CaO + CO₂ → CaCO₃ … ¿de qué tipo es?', op: ['Síntesis', 'Descomposición', 'Sustitución'], ok: 0, si: 'Dos sustancias formaron una sola: carbonato de calcio.' } },
  { id: 'descomposicion', n: 'Descomposición', mini: ['O', 'H'], forma: 'AB → A + B', verbo: 'Descomponer',
    que: 'Una sustancia se separa en dos o más sustancias.', ej: 'El agua oxigenada de la herida burbujea: se descompone en agua y oxígeno. La sangre tiene una enzima que lo acelera.',
    bloques: [['A', 0, 0], ['B', 0.85, 2]],
    lugares: { r: [[-5.2, 0.4], [-5.2, -1.6]], p: [[2.6, 0.4], [2.6, -1.6], [5.6, -0.6]] },
    cambio: { q: 'CaCO₃ → CaO + CO₂ (al calentar la caliza) … ¿de qué tipo es?', op: ['Síntesis', 'Descomposición', 'Doble sustitución'], ok: 1, si: 'De una sustancia salieron dos.' } },
  { id: 'sustitucion', n: 'Sustitución', mini: ['Fe', 'Cu'], forma: 'A + BC → AC + B', verbo: 'Sumergir el hierro',
    que: 'Un elemento ocupa el lugar de otro dentro de un compuesto.', ej: 'Un clavo de hierro en sulfato de cobre: el hierro ocupa el lugar del cobre y el cobre queda como metal.',
    bloques: [['A', 0, 0], ['B', 2, 2.4], ['C', 2.85, 0.85]],
    lugares: { r: [[-6.3, -0.6], [-3.6, -0.6]], p: [[3, -0.6], [6, -0.6]] },
    cambio: { q: 'Zn + 2 HCl → ZnCl₂ + H₂ … ¿de qué tipo es?', op: ['Descomposición', 'Síntesis', 'Sustitución'], ok: 2, si: 'El zinc ocupó el lugar del hidrógeno.' } },
  { id: 'doble', n: 'Doble sustitución', mini: ['Na', 'Cl'], forma: 'AB + CD → AD + CB', verbo: 'Mezclar',
    que: 'Dos compuestos intercambian una parte.', ej: 'El ácido clorhídrico con la soda cáustica forman sal de mesa y agua. Esta doble sustitución se llama neutralización.',
    bloques: [['A', 0, 0], ['B', 0.85, 3.05], ['C', 2.1, 2.2], ['D', 2.95, 0.85]],
    lugares: { r: [[-6.2, -0.6], [-3.4, -0.6]], p: [[3, -0.6], [6, -0.6]] },
    cambio: { q: 'AgNO₃ + NaCl → AgCl + NaNO₃ … ¿de qué tipo es?', op: ['Doble sustitución', 'Sustitución', 'Síntesis'], ok: 0, si: 'Los dos compuestos intercambiaron sus partes y apareció un precipitado.' } },
];

export function escenaTipos(app, grupo) {
  const tl = montar(app, grupo, cajaDe(-8, -3.8, 8, 3.8, 1));
  const fin = cierre(app, 'cotidianas/tipos', TIPOS.map((t) => ({ id: t.id, ...t.cambio, no: `Recuerde la forma de cada tipo. Por ejemplo, ${t.n.toLowerCase()}: ${t.forma}.` })));
  let tipo = TIPOS[0], sub = null, tls = null, reac = null, bloques = [], letreroEc = null, mas = [], listo = false;
  const rep = reproductor({ pasos: PASOS_ENLACES, accion: { texto: TIPOS[0].verbo, icono: IC.play } });
  const car = carrusel(app, { etiqueta: 'Tipo de reacción', valor: tipo.id, unidad: 'tipos', alCambiar: (id) => poner(id), items: TIPOS.map((t) => ({ id: t.id, t: t.n, sub: t.forma, mini: miniAtomos(t.mini) })) });
  const que = h('p', { class: 'ptxt' }), ej = h('p', { class: 'ptxt suave' }), cuenta = h('div', { class: 'leyenda' }), relato = relatoEnlaces(fin);
  app.panel.append(
    texto('Muchas reacciones siguen uno de estos <b>cuatro moldes</b>.'),
    h('div', { 'data-dock': '' }, car, rep),
    seccion('Cómo es', que, ej),
    seccion('Átomos (antes = después)', cuenta),
    texto('La <b>combustión</b> es un caso aparte muy común: algo reacciona con oxígeno y se libera energía, porque formar los enlaces nuevos entrega más de la que cuesta romper los de antes.', 'suave'),
    h('div', { 'data-quedar': '' }, boton('Ver combustión ›', () => app.irModo('cotidianas', 'combustion')), boton('Ver neutralización ›', () => app.irModo('cotidianas', 'neutralizacion'))));

  function poner(id) {
    tipo = TIPOS.find((t) => t.id === id);
    if (sub) { liberarGrupo(app, sub); tls.salir(); }
    sub = new THREE.Group(); tl.raiz.add(sub); tls = taller(sub);
    reac = reordenar(tls.raiz, id, tipo.lugares, 0.68);
    // esquema de bloques: parten a la izquierda y terminan a la derecha, ordenados de otra manera
    bloques = tipo.bloques.map(([letra, de, a]) => {
      const g = new THREE.Group(); tls.raiz.add(g);
      tls.caja(0.82, 0.82, 0.5, tls.mat({ color: B[letra], roughness: 0.45 }), 0, 0, 0, g);
      // la letra va pegada a su bloque: no se corre como los demás letreros
      const c = tls.cartel(letra, 0.5, 0, 0, 0.4, {}, g); c.userData.letrero = false; c.userData.minPx = 23;
      return { g, de: IZQ + de, a: DER + a };
    });
    const signo = (x, txt) => tls.cartel(txt, 0.5, x, 2.1, 0.3);
    mas = [];
    if (tipo.bloques.length > 2 || id === 'sintesis') mas.push({ s: signo(IZQ + { sintesis: 0.8, sustitucion: 1, doble: 1.47 }[id], '+'), de: true });
    if (id !== 'sintesis') mas.push({ s: signo(DER + { descomposicion: 1, sustitucion: 1.65, doble: 1.52 }[id], '+'), de: false });
    tls.cartel(tipo.forma, 0.62, 0, 3.3, 0);
    tls.cartel('→', 0.7, -0.4, 2.1, 0);
    letreroEc = tls.cartel(ecuacion(id), 0.56, 0, -3.35, 0.4);
    const a = atomosDe(REACC[id].r);
    cuenta.innerHTML = '';
    Object.entries(a).forEach(([s, n]) => cuenta.append(h('div', { class: 'ley' }, s, h('b', {}, `${n} = ${atomosDe(REACC[id].p)[s]}`))));
    ponerTexto(que, tipo.que); ponerTexto(ej, tipo.ej);
    rep.configurar(PASOS_ENLACES, { texto: tipo.verbo, icono: IC.play });
    listo = false;
    car.poner(id);
    relato.partir(`<b>${tipo.n}: ${tipo.forma}.</b> Apriete <b>${tipo.verbo}</b>.`);
  }
  poner(tipo.id);
  app.extra.vida = { tipo: () => tipo.id, t: () => rep.estado().t };

  return {
    actualizar(dt) {
      const e = rep.actualizar(Math.min(dt, 1 / 20));
      const k = e.total ? e.t / e.total : 0;
      relato.seguir(e);
      reac.poner(k);
      const q = enTramo(k, 0.12, 0.92);
      bloques.forEach((b, i) => { b.g.position.set(b.de + (b.a - b.de) * q, 2.1 + Math.sin(Math.PI * q) * (i % 2 ? -0.75 : 0.45), i * 0.02); });
      mas.forEach((m) => { m.s.visible = m.de ? k < 0.12 : k > 0.92; });
      if (e.fin && !listo) { listo = true; fin.preguntar(tipo.id); }
      if (!e.fin) listo = false;
    },
    caja: () => cajaDe(-8, -3.8, 8, 3.8, 1),
    salir() { if (sub) { liberarGrupo(app, sub); tls.salir(); } tl.salir(); fin.quitar(); },
  };
}
