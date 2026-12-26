// OA 17 · Tipos de reacción: síntesis, descomposición, sustitución y doble sustitución. Arriba, el esquema con bloques
// (A + B → AB); abajo, las moléculas de un ejemplo real que se desarman y se vuelven a armar con los mismos átomos.
import * as THREE from 'three';
import { alFrente } from '../../graficos.js';
import { h, seccion, boton, reproductor, carrusel, ponerTexto, IC } from '../../ui.js';
import { texto, miniAtomos, liberarGrupo } from '../comun.js';
import { cierre, taller, cajaDe, v3, altaLibre, porForma } from './taller.js';
import { montar, enTramo, reordenar, atomosDe, PASOS_ENLACES, relatoEnlaces } from './reac_comun.js';
import { REACC, ecuacion } from './reac_datos.js';
import { cajita, juntar, mesa, matMadera, sinToque } from '../../piezas.js';

const B = { A: '#2563D9', B: '#F08A24', C: '#1F8A4C', D: '#8E44AD' };
const LADO = 0.82; // lo que mide un bloque
// Dónde va cada cosa. r: reactantes · p: productos · mol: centro de la fila de moléculas · bloq: centro de su esquema.
// En un celular vertical sobra alto: los reactantes van arriba y los productos abajo, y todo se ve al doble de tamaño
const ANCHA = { caja: [-7.6, -3.6, 7.6, 3.85], forma: [0, 3.4], ec: [0, -3.15], signo: '→', flecha: [0, 2.1], r: { mol: [-4.1, -0.45], bloq: [-4.1, 2.1] }, p: { mol: [4.1, -0.45], bloq: [4.1, 2.1] }, piso: -1.3, fondo: 4, arco: 0, letra: 1 };
const ALTA = { caja: [-4.1, -5.3, 4.1, 7.3], forma: [0, 6.8], ec: [0, -4.75], signo: '↓', flecha: [0, 1.05], r: { mol: [0, 3.35], bloq: [0, 5.35] }, p: { mol: [0, -2.3], bloq: [0, -0.35] }, piso: -1.3, fondo: 2.7, arco: 3.1, letra: 1.35 };

// de: dónde parte cada bloque · a: dónde termina (en fila; cada lado se centra solo) · lugares: x de cada molécula en su bandeja
export const TIPOS = [
  { id: 'sintesis', n: 'Síntesis', mini: ['Mg', 'O'], forma: 'A + B → AB', verbo: 'Quemar magnesio',
    que: 'Dos sustancias se unen y forman una sola.', ej: 'Una cinta de magnesio arde con luz muy blanca y queda un polvo blanco: óxido de magnesio. (También se usa en bengalas.) Se dibuja un par de iones; el sólido real es una red.',
    bloques: [['A', 0, 1.6], ['B', 1.6, 2.45]],
    lugares: { r: [-2.1, -0.9, 1.4], p: [-1.4, 1.4] },
    cambio: { q: 'CaO + CO₂ → CaCO₃ … ¿de qué tipo es?', op: ['Síntesis', 'Descomposición', 'Sustitución'], ok: 0, si: 'Dos sustancias formaron una sola: carbonato de calcio.' } },
  { id: 'descomposicion', n: 'Descomposición', mini: ['O', 'H'], forma: 'AB → A + B', verbo: 'Descomponer',
    que: 'Una sustancia se separa en dos o más sustancias.', ej: 'El agua oxigenada de la herida burbujea: se descompone en agua y oxígeno. La sangre tiene una enzima que lo acelera.',
    bloques: [['A', 0, 0], ['B', 0.85, 2]],
    lugares: { r: [-1.45, 1.45], p: [-2.05, 0, 2.05] },
    cambio: { q: 'CaCO₃ → CaO + CO₂ (al calentar la caliza) … ¿de qué tipo es?', op: ['Síntesis', 'Descomposición', 'Doble sustitución'], ok: 1, si: 'De una sustancia salieron dos.' } },
  { id: 'sustitucion', n: 'Sustitución', mini: ['Fe', 'Cu'], forma: 'A + BC → AC + B', verbo: 'Sumergir el hierro',
    que: 'Un elemento ocupa el lugar de otro dentro de un compuesto.', ej: 'Un clavo de hierro en sulfato de cobre: el hierro ocupa el lugar del cobre y el cobre queda como metal.',
    bloques: [['A', 0, 0], ['B', 2, 2.4], ['C', 2.85, 0.85]],
    lugares: { r: [-1.9, 0.8], p: [-0.8, 1.9] },
    cambio: { q: 'Zn + 2 HCl → ZnCl₂ + H₂ … ¿de qué tipo es?', op: ['Descomposición', 'Síntesis', 'Sustitución'], ok: 2, si: 'El zinc ocupó el lugar del hidrógeno.' } },
  { id: 'doble', n: 'Doble sustitución', mini: ['Na', 'Cl'], forma: 'AB + CD → AD + CB', verbo: 'Mezclar',
    que: 'Dos compuestos intercambian una parte.', ej: 'El ácido clorhídrico con la soda cáustica forman sal de mesa y agua. Esta doble sustitución se llama neutralización.',
    bloques: [['A', 0, 0], ['B', 0.85, 3.05], ['C', 2.1, 2.2], ['D', 2.95, 0.85]],
    lugares: { r: [-1.4, 1.4], p: [-1.4, 1.4] },
    cambio: { q: 'AgNO₃ + NaCl → AgCl + NaNO₃ … ¿de qué tipo es?', op: ['Doble sustitución', 'Sustitución', 'Síntesis'], ok: 0, si: 'Los dos compuestos intercambiaron sus partes y apareció un precipitado.' } },
];

// El mesón con sus dos bandejas (celeste para lo que reacciona, verde para lo que se forma) y un atril para los bloques de cada lado
function armarBase(tl, F) {
  const capa = new THREE.Group(); tl.raiz.add(capa);
  const juntos = F === ANCHA, W = 6.3, D = F.fondo - 0.9, lados = [[F.r, '#A9C1DC'], [F.p, '#A8CBB4']];
  if (juntos) mesa(tl, { ancho: 15, fondo: F.fondo, alto: 0.32, y: F.r.mol[1] + F.piso, apoyos: lados.map(([l]) => [l.mol[0], 0, 3.2, 1.7]), padre: capa });
  for (const [l, tono] of lados) {
    const [x, y] = l.mol, y0 = y + F.piso;
    if (!juntos) mesa(tl, { ancho: 7.4, fondo: F.fondo, alto: 0.32, x, y: y0, apoyos: [[0, 0, 3.2, 1.1]], padre: capa });
    const b = new THREE.Mesh(tl.guardar(juntar([[cajita(W, 0.1, D, 0.04), [x, y0 + 0.08, 0]],
      ...[-1, 1].flatMap((s) => [[cajita(W + 0.12, 0.26, 0.14, 0.06), [x, y0 + 0.16, s * D / 2]], [cajita(0.14, 0.26, D + 0.12, 0.06), [x + s * W / 2, y0 + 0.16, 0]]])])), tl.mat({ color: tono, roughness: 0.4 }));
    capa.add(sinToque(b));
  }
  // atril: una repisa angosta entre dos parantes, con los bloques parados encima
  const atril = (x, y, w, piso) => { const y0 = y - LADO / 2, alto = y0 + 0.28 - piso; return [[cajita(w, 0.12, 1.1, 0.05), [x, y0 - 0.06, 0]], [cajita(w, 0.24, 0.1, 0.04), [x, y0 + 0.06, -0.52]], ...[-1, 1].map((s) => [cajita(0.16, alto, 0.3, 0.05), [x + s * w / 2, piso + alto / 2, -0.42]])]; };
  capa.add(sinToque(new THREE.Mesh(tl.guardar(juntar(juntos ? atril(0, F.r.bloq[1], 14.66, F.r.mol[1] + F.piso) : lados.flatMap(([l]) => atril(l.bloq[0], l.bloq[1], 6.9, l.mol[1] + F.piso)))), matMadera(tl, '#B98F62'))));
}

export function escenaTipos(app, grupo) {
  const forma = () => (altaLibre(app) ? ALTA : ANCHA), caja = () => cajaDe(...forma().caja, 1);
  let F = forma();
  const tl = montar(app, grupo, caja());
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

  function poner(id, seguir = false) {
    tipo = TIPOS.find((t) => t.id === id);
    if (sub) { liberarGrupo(app, sub); tls.salir(); }
    sub = new THREE.Group(); tl.raiz.add(sub); tls = taller(sub);
    armarBase(tls, F);
    const enFila = (l, xs) => xs.map((x) => [l.mol[0] + x, l.mol[1]]);
    reac = reordenar(tls.raiz, id, { r: enFila(F.r, tipo.lugares.r), p: enFila(F.p, tipo.lugares.p) }, 0.9);
    reac.g.traverse((s) => { if (s.isSprite) alFrente(s, 1.16); }); // más separado de la esfera: a los lados, la M de Mg se hundía en ella
    // esquema de bloques: parten donde los reactantes y terminan donde los productos, ordenados de otra manera
    const medio = (k) => { const xs = tipo.bloques.map((b) => b[k]); return (Math.min(...xs) + Math.max(...xs)) / 2; };
    const X = { r: F.r.bloq[0] - medio(1), p: F.p.bloq[0] - medio(2) };
    const cubo = tls.guardar(cajita(LADO, LADO, LADO, 0.07));
    bloques = tipo.bloques.map(([letra, de, a]) => {
      const g = new THREE.Group(); tls.raiz.add(g);
      tls.malla(cubo, tls.mat({ color: B[letra], roughness: 0.45 }), 0, 0, 0, g);
      // la letra va pegada a su bloque: no se corre como los demás letreros
      const c = tls.cartel(letra, 0.5, 0, 0, LADO / 2 + 0.02, {}, g); c.userData.letrero = false; c.userData.minPx = 23;
      return { g, de: v3(X.r + de, F.r.bloq[1]), a: v3(X.p + a, F.p.bloq[1]) };
    });
    const signo = (l, x, txt) => tls.cartel(txt, 0.5, X[l] + x, F[l].bloq[1], 0.3);
    mas = [];
    if (tipo.bloques.length > 2 || id === 'sintesis') mas.push({ s: signo('r', { sintesis: 0.8, sustitucion: 1, doble: 1.47 }[id], '+'), de: true });
    if (id !== 'sintesis') mas.push({ s: signo('p', { descomposicion: 1, sustitucion: 1.65, doble: 1.52 }[id], '+'), de: false });
    tls.cartel(tipo.forma, 0.62 * F.letra, F.forma[0], F.forma[1], 0);
    tls.cartel(F.signo, 0.7 * F.letra, F.flecha[0], F.flecha[1], 0);
    letreroEc = tls.cartel(ecuacion(id), 0.56 * F.letra, F.ec[0], F.ec[1], 0.4);
    const a = atomosDe(REACC[id].r);
    cuenta.innerHTML = '';
    Object.entries(a).forEach(([s, n]) => cuenta.append(h('div', { class: 'ley' }, s, h('b', {}, `${n} = ${atomosDe(REACC[id].p)[s]}`))));
    ponerTexto(que, tipo.que); ponerTexto(ej, tipo.ej);
    if (seguir) return; // solo cambió de forma: la reacción sigue donde iba
    rep.configurar(PASOS_ENLACES, { texto: tipo.verbo, icono: IC.play });
    listo = false;
    car.poner(id);
    relato.partir(`<b>${tipo.n}: ${tipo.forma}.</b> Apriete <b>${tipo.verbo}</b>.`);
  }
  // al girar el celular, o al abrir «Leer», la escena se arma de nuevo con la otra forma
  const repartir = porForma(app, [], () => { F = forma(); poner(tipo.id, true); app.encuadrarLibre(caja(), v3(0, 0.14, 1)); }, undefined, altaLibre);
  repartir(); poner(tipo.id);
  app.extra.vida = { tipo: () => tipo.id, t: () => rep.estado().t };

  return {
    actualizar(dt) {
      repartir();
      const e = rep.actualizar(Math.min(dt, 1 / 20));
      const k = e.total ? e.t / e.total : 0;
      relato.seguir(e);
      reac.poner(k);
      const q = enTramo(k, 0.12, 0.92);
      // cada bloque por su camino y por delante del atril; en el celular vertical bajan por los costados, sin tapar las moléculas
      const s = Math.sin(Math.PI * q);
      bloques.forEach((b, i) => { b.g.position.lerpVectors(b.de, b.a, q); b.g.position.x += s * F.arco * (i % 2 ? 1 : -1); b.g.position.y += F.arco ? 0 : s * (i % 2 ? -0.75 : 0.45); b.g.position.z = s * 1.1 + i * 0.02; });
      // en el celular vertical los átomos bajan de un mesón al otro pasando por delante, no a través
      reac.g.position.z = F.arco ? 2.3 * Math.min(1, 2.4 * Math.sin(Math.PI * enTramo(k, 0.2, 0.97))) : 0;
      mas.forEach((m) => { m.s.visible = m.de ? k < 0.12 : k > 0.92; });
      if (e.fin && !listo) { listo = true; fin.preguntar(tipo.id); }
      if (!e.fin) listo = false;
    },
    caja,
    salir() { if (sub) { liberarGrupo(app, sub); tls.salir(); } tl.salir(); fin.quitar(); },
  };
}
