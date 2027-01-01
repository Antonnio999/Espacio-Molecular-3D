// D1 · Balanza de 1 mol, lado a lado (1.7.0, OA 20). Una balanza de dos platos con una balanza digital igual en cada uno: se pone 1 mol de dos
// sustancias y se ve que hay el mismo número de partículas, con distinta masa y distinto volumen. Todo sale de mol_balanza_calc.js. La usan dos
// secciones: «El mol» y «Masa molar», que además deja la suma de masas atómicas junto a su plato. Usa el kit de 1.° medio (kit_*.js).
import * as THREE from 'three';
import { h, segmentado, reproductor, IC } from '../../ui.js';
import { texto } from '../comun.js';
import { LIVIANO } from '../../dispositivo.js';
import { temaActual } from '../../graficos.js';
import { nivelMovimiento } from '../../accesibilidad.js';
import { cajita, copias, juntar, geoViga, geoPoste, matMetal } from '../../piezas.js';
import { acabado, vidrio, conFondo } from '../../arte3d.js';
import { enTramo } from './reac_comun.js';
import { cifra, cientifica } from './estequio_calc.js';
import { escribir } from './estequio_comun.js';
import { MUESTRAS } from './estequio_datos.js';
import { CUBO, MAX_MOL, PARTES, POR_CM, gramosDe, masaComun, pesar, errorDe, vaiven, sumaDe, molTexto, cuentaDe } from './mol_balanza_calc.js';
import { diorama } from './kit_diorama.js';
import { balanza, perilla, cantidades } from './kit_medidor.js';
import { montaje, prediccion } from './kit_montaje.js';

export const CORTOS = { C: 'Carbono', H2O: 'Agua', NaCl: 'Sal', C12H22O11: 'Azúcar', Al: 'Aluminio', Fe: 'Hierro', Cu: 'Cobre' };
const el = (f) => `${f === 'NaCl' ? 'la' : 'el'} ${CORTOS[f].toLowerCase()}`, del = (f) => `de ${el(f)}`.replace('de el ', 'del ');

// cubo de una muestra, con las aristas rebajadas: lado en unidades de la escena. El agua va dentro de una caja de vidrio
const METAL = ['Cu', 'Al', 'Fe'], CRISTALINO = ['NaCl', 'C12H22O11'];
export function cubo(tl, m, padre) {
  const g = new THREE.Group(); padre.add(g);
  const agua = m.f === 'H2O';
  const mat = tl.mat(agua ? { color: '#4C9BE0', roughness: 0.06, transparent: true, opacity: 0.4, depthWrite: false } : METAL.includes(m.f) ? acabado('metal', m.color) : CRISTALINO.includes(m.f) ? acabado('cristal', m.color) : { color: m.color, roughness: 0.8 });
  tl.malla(tl.guardar(cajita(1, 1, 1, 0.045)), mat, 0, agua ? 0.55 : 0.5, 0, g).renderOrder = agua ? 2 : 0;
  if (agua) conFondo(tl.malla(tl.guardar(cajita(1.12, 1.16, 1.12, 0.05)), tl.guardar(vidrio()), 0, 0.58, 0, g)).renderOrder = 3;
  return g;
}

// Regla 4: predecir «pesan igual» hace que la balanza se incline; igualar las masas deja ver en la lupa que ya no hay el mismo número
const PAR = ['Fe', 'C12H22O11'];
export const ERRORES = {
  'pesa-igual': { nombre: 'Un mol no pesa siempre lo mismo', efecto: (e) => e.montar({ f: PAR, mol: 1, predijo: 'no' }), seVe: 'Un plato baja de golpe.', explica: 'Un mol es la misma cantidad de partículas, no la misma masa: cada partícula de azúcar pesa más que un átomo de hierro.', corrige: 'Mire la lupa: hay el mismo número en los dos platos.' },
  'igual-masa': { nombre: 'Misma masa no es mismo número', efecto: (e) => e.montar({ f: PAR, masa: true }), seVe: 'La balanza queda pareja y la lupa muestra dos grupos distintos.', explica: 'Si las partículas de una sustancia pesan más, hacen falta menos para juntar los mismos gramos.', corrige: 'Vuelva a «1 mol» y compare los gramos.' },
  'mas-grande': { nombre: 'Más grande no es más pesado', efecto: (e) => e.montar({ f: ['Al', 'Cu'], mol: 1, predijo: '0' }), seVe: 'Baja el cubo más chico.', explica: 'El tamaño del cubo es su volumen. La masa depende también de la densidad.', corrige: 'Compare los gramos y los cm³ de cada plato.' },
};

/* ---------- la lupa: dos cubos de 5 × 5 × 5 ----------
   Solo se ven tres caras: se dibujan las dos capas de adelante y de cada bolita, la mitad que mira a la cámara */
const PASO = 0.37, GX = Math.cos(0.5), GY = Math.sin(0.5), IX = Math.cos(0.42), IY = Math.sin(0.42);
function bolitas(tl, x, padre) {
  const geo = juntar([[new THREE.SphereGeometry(1, LIVIANO ? 9 : 14, LIVIANO ? 3 : 4, 0, Math.PI * 2, 0, Math.PI / 2).rotateX(Math.PI / 2)]]), m = tl.mat({ roughness: 0.5 }), c = copias(tl.guardar, geo, m, CUBO, padre); let va = '';
  return { poner(color, n) {
    const k = `${color}|${n}`; if (k === va) return; va = k; m.color.set(color); const pisos = Math.ceil(n / 25);
    c.poner((i) => {
      if (i >= n) return null; const a = i % 5, b = Math.floor(i / 25), d = 4 - Math.floor((i % 25) / 5); if (a < 3 && d < 3 && b < pisos - 2) return null; // detrás de otras
      const X = (a - 2) * PASO, Y = (b - 2) * PASO, Z = (d - 2) * PASO, u = X * GX - Z * GY, w = X * GY + Z * GX; return [x + u, Y * IX - w * IY, Y * IY + w * IX, 0.172];
    });
  } };
}

/** balanzaDeMol(app, fin, { seccion, retos }) → la parte «En la balanza» de una sección. seccion: 'estequiometria/mol' o 'estequiometria/molar' */
export function balanzaDeMol(app, fin, { seccion, retos }) {
  const MOLAR = seccion.endsWith('molar'), X = 2.15, EJE = 1.28;
  return (tl, zona) => {
    const f = [...PARTES[MOLAR ? 'molar' : 'mol']]; let g2 = f.map((q) => gramosDe(q, 1)), modo = '1', e = pesar({ f, g: g2 }), forzado = null, dicho = '', clave = '', visto = 0;
    const M = montaje(app, tl, {
      aviso: [`${seccion}#balanza`, seccion], que: 'la balanza', caja: [-4, MOLAR ? -2.8 : -1.9, 4, 5.1], desde: [0, 1.9, 0.6], titulo: 'La misma parte de cada muestra', errores: ERRORES, montar,
      lugar: (q, baja) => (q ? { g: [0, MOLAR ? -3.95 : -3.9], lupa: [0, 4.4, 0.95] } : { g: [baja ? -5.3 : -4.3, MOLAR ? -1.9 : -2.35, 1.14], lupa: [4.2, 0.15, 1] }),
      foto: () => ({ f: [...f], g: e.lados.map((q) => +q.g.toFixed(2)), baja: e.baja, giro: +visto.toFixed(3), bolas: e.lados.map((q) => q.bolas) }), retos, estadoReto: () => ({ f: [...f], g: [...g2], fin: rep.estado().fin }),
    }), { g } = M, calma = () => nivelMovimiento() < 2;

    /* ---------- la mesa y la balanza de dos platos, con una digital encima de cada uno ---------- */
    diorama(tl, { ancho: 7.6, fondo: 2.7, capas: [[0.16, '#D9C3A0'], [0.3, '#8C97A8']], apoyos: [[0, 0, 0.8, 0.8]], padre: g });
    tl.malla(tl.guardar(geoPoste(EJE, { r: 0.12, pie: 0.75 })), matMetal(tl), 0, 0, 0, g);
    const viga = tl.malla(tl.guardar(juntar([[geoViga(2 * X + 0.3, 0.26, 0.16)], [new THREE.CylinderGeometry(0.17, 0.17, 0.3, 18).rotateX(Math.PI / 2)], [new THREE.ConeGeometry(0.06, 0.75, 8).rotateZ(Math.PI), [0, -0.4, 0.12]]])), tl.mat({ color: '#C9A24B', roughness: 0.35, metalness: 0.6 }), 0, EJE, 0, g);
    const geoApoyo = tl.guardar(juntar([[new THREE.CylinderGeometry(0.07, 0.07, 0.34, 10), [0, 0.17, 0]], [cajita(1.5, 0.08, 1.3, 0.03), [0, 0.38, 0]]]));
    const P = [-1, 1].map((s, i) => {
      const q = new THREE.Group(); g.add(q); tl.malla(geoApoyo, matMetal(tl), 0, 0, 0, q);
      const b = balanza(tl, { nombre: i ? 'Plato derecho' : 'Plato izquierdo', unidad: 'g', max: 690, d: 1, y: 0.42, ancho: 2.3, alto: 0.36, hondo: 1.8, cuadrado: [2.2, 0.08, 1.7], padre: q });
      const visor = tl.cartel(' ', 0.42, 0, 0.62, 0.98, { color: '#F1FFF7', contorno: '#1B2433', fijo: true }, q), tVol = tl.cartel(' ', 0.4, 0, 0, 0, {}, q), casa = new THREE.Group(); q.add(casa);
      const raya = tl.malla(tl.guardar(juntar([[new THREE.BoxGeometry(0.05, 1, 0.05), [0, 0.5, 0]]])), tl.basico({ color: '#FFFF00', toneMapped: false }), 0, 0, 0, q); raya.visible = false;
      const tDe = tl.cartel(' ', 0.44, s * X, -0.62, 1.35, {}, g); tDe.center.set(0.5, 1); tVol.center.set(0.5, 0); // crecen hacia afuera: agrandados en el celular no tapan la mesa ni los cubos
      return { s, q, b, visor, tVol, casa, raya, piso: 0.9, cubos: {}, tDe };
    });
    P.forEach((p) => { p.hay = (q) => { for (const [k, c] of Object.entries(p.cubos)) c.visible = k === q; return p.cubos[q] || (p.cubos[q] = cubo(tl, MUESTRAS.find((m) => m.f === q), p.casa)); }; });
    const B = [-1.41, 1.27].map((x) => bolitas(tl, x, M.L.g)), tN = [-1.28, 1.12].map((x) => tl.cartel(' ', 0.42, x, -1.75, 0.3, {}, M.L.g));
    M.letras(...P.flatMap((p) => [p.visor, p.tVol, p.tDe]), ...tN);

    /* ---------- controles ---------- */
    const rep = reproductor({ pasos: [{ t: 'Poner', dur: 3.4 }], accion: { texto: 'Poner', icono: IC.play } });
    const LADO = ['izquierdo', 'derecho'], sel = LADO.map((l, i) => h('select', { class: 'sel', 'aria-label': `En el plato ${l}`, onchange: (ev) => cambiar(i, ev.target.value) }, ...MUESTRAS.map((m) => h('option', { value: m.f }, CORTOS[m.f]))));
    const k = LADO.map((l, i) => perilla({ etiqueta: l === 'derecho' ? 'Derecho' : 'Izquierdo', nombre: `Gramos en el plato ${l}`, min: 1, max: 100, paso: 0.1, salto: 1, valor: 50, texto: (v) => `${cifra(v, 1)} g`, menos: 'Menos gramos', mas: 'Más gramos', alCambiar: (v) => { g2[i] = v; modo = null; aplicar(); } }));
    const segC = segmentado([['0.5', '½ mol'], ['1', '1 mol'], ['2', '2 mol'], ['masa', 'Igual masa']], '1', (v) => { modo = v; repartir(); aplicar(); });
    const C = cantidades(k, 'Cuánto va en cada plato', ['Cantidad', segC]); C.el.classList.add('mb-par'); C.el.prepend(h('div', { class: 'kp-sel mb-que', role: 'group', 'aria-label': 'Qué se compara' }, sel[0], h('span', { 'aria-hidden': 'true' }, 'y'), sel[1]));
    const pre = prediccion(app, 'Predigo que baja', 'Predigo que baja el plato', [['0', 'Izquierdo'], ['no', 'Ninguno'], ['1', 'Derecho']]);
    zona.append(
      MOLAR ? texto('La <b>masa molar</b> es lo que marca la balanza con 1 mol. Se calcula sumando las masas de los átomos de la fórmula: la suma queda junto a su plato.')
        : texto('En la ferretería nadie cuenta mil tornillos: los <b>pesa</b>. Si cada uno tiene 5 g, 5.000 g son mil tornillos. Con los átomos se hace lo mismo.'),
      pre.el, h('div', { 'data-dock': '' }, rep), M.boton, M.notaCasa, M.ecH,
      texto('Un <b>mol</b> son exactamente <b>6,02214076 × 10²³</b> partículas, sean de lo que sean (BIPM, s. f.).'),
      texto('Los cubos están a escala entre sí: cada uno ocupa lo que le toca a esa masa. Las dos balanzas digitales son iguales y no inclinan la de platos.', 'suave'));

    /* ---------- lo que se hace ---------- */
    function repartir() { if (modo === 'masa') { const m = masaComun(f); g2 = [m, m]; } else if (modo) g2 = f.map((q) => gramosDe(q, +modo)); }
    const decirInicio = () => M.inicio(fin, MOLAR ? 'Va 1 mol de cada una. Prediga qué plato baja y apriete <b>Poner</b>.' : '<b>Hay 1 mol de cada una.</b> Prediga qué plato baja y apriete <b>Poner</b>.');
    function cambiar(i, q) { f[i] = q; if (!modo) modo = '1'; repartir(); pre.borrar(); rep.reiniciar(); visto = 0; aplicar(); decirInicio(); }
    function aplicar(toca = true) {
      e = pesar({ f, g: g2 }); forzado = null; clave = dicho = ''; segC.poner(modo); f.forEach((q, i) => { sel[i].value = q; k[i].tope(Math.ceil(gramosDe(q, MAX_MOL) * 10) / 10); k[i].poner(g2[i]); });
      if (toca) M.capas.avanzar(rep.estado().fin ? 2 : 1); app.ficha.ocultar(); ver(); app.despertar();
    }
    /** deja los platos como los pide un reto o un error, ya puestos. mol: lo mismo en los dos · masa: los mismos gramos · g: los que sean */
    function montar({ f: q = f, mol = null, masa = false, g: gr = null, predijo: p = null }) {
      f.splice(0, 2, ...q); modo = gr ? null : masa ? 'masa' : mol ? String(mol) : '1'; if (gr) g2 = [...gr]; repartir(); pre.borrar(); rep.reiniciar(); aplicar(false); forzado = p; M.capas.avanzar(2); rep.fijar(1e6); visto = e.giro; ver();
    }
    function nombrar() {
      const ec = M.pista.ec, corta = M.alta || M.baja; /* en el celular no caben cinco líneas bajo cada plato */ e.lados.forEach((q, i) => { const s = !MOLAR || !ec ? null : corta ? [sumaDe(q.f).map((l) => l.split(' × ')[0]).join('+')] : sumaDe(q.f); escribir(tl, P[i].tDe, `${CORTOS[q.f]} · ${molTexto(q.n)} mol${s ? `\n${s.join('\n')}\n= ${cifra(q.M)} g/mol` : ''}`, 0.42); });
    }
    // todo lo que se ve sale del mismo estado; solo se dibuja si algo cambió
    function ver() {
      const s = rep.estado(), q = s.t / s.total, c = `${f}|${g2}|${q.toFixed(4)}|${visto.toFixed(4)}|${M.pista.ec}|${M.alta}${M.baja}`; if (c === clave) return; clave = c;
      const cae = s.fin ? 0 : 1 - enTramo(q, 0, 0.3), fuerte = temaActual() === 'contraste'; viga.rotation.z = -visto;
      P.forEach((p, i) => {
        const l = e.lados[i], m = p.hay(l.f), alto = l.lado; p.q.position.set(p.s * X * Math.cos(visto), EJE - p.s * X * Math.sin(visto), 0); m.scale.setScalar(alto); p.casa.position.y = p.piso + 0.55 * cae;
        const arriba = p.casa.position.y + alto * (l.f === 'H2O' ? 1.16 : 1), marca = cae > 0.02 ? 0 : l.g; p.b.poner(Math.round(marca * 10) / 10); tl.escribir(p.visor, `${cifra(marca, 1)} g`); p.b.decir(`${cifra(l.cm3, 1)} cm³`);
        tl.escribir(p.tVol, fuerte ? `${cifra(l.cm3, 1)} cm³ · alto ${cifra(alto / POR_CM, 1)} cm` : `${cifra(l.cm3, 1)} cm³`); p.tVol.position.y = arriba + 0.1;
        p.raya.visible = fuerte; p.raya.scale.y = alto; p.raya.position.set(p.s * (alto / 2 + 0.16), p.casa.position.y, alto / 2);
        const solo = M.alta || M.baja; B[i].poner(l.m.color, l.bolas); tN[i].position.x = (solo ? [-1.28, 1.12] : [-1.36, 0.94])[i]; /* con palabras, más al centro: el borde de la lupa se cierra abajo */ tl.escribir(tN[i], solo ? String(l.bolas) : `${l.bolas} de ${CORTOS[l.f].toLowerCase()}`);
      });
      nombrar(); const [a, b] = e.lados; M.contar(a.bolas === b.bolas ? 'Mismo número de partículas' : `Hay más partículas ${del((a.bolas > b.bolas ? a : b).f)}`);
      M.ecuacion('mol × masa molar = gramos', e.lados.map((l) => `${cuentaDe(l)}${MOLAR ? ` (${sumaDe(l.f).join(' + ')})` : ''} → ${cientifica(l.N, 2)} ${l.m.que}`).join(' · '));
    }
    function decir() {
      const [a, b] = e.lados, baja = e.baja === null ? null : e.lados[e.baja], mas = a.n > b.n ? a : b, real = e.baja === null ? 'no' : String(e.baja);
      const t = e.igualMasa ? (e.igualNumero ? '<b>Pesan lo mismo y hay el mismo número de partículas.</b>' : `<b>Pesan lo mismo, pero no hay el mismo número:</b> hay más partículas ${del(mas.f)}.`)
        : `<b>Baja ${el(baja.f)}.</b> ${e.igualNumero ? 'Hay el mismo número de partículas en cada plato, pero las suyas pesan más.' : `Y hay más partículas ${del(mas.f)}.`}`;
      if (t === dicho) return; dicho = t; fin.decir(t + pre.dice(real, (q) => (q === 'no' ? 'que no bajaría ninguno' : `que bajaría el ${LADO[q]}`)), '', { conservar: true });
    }
    M.listo({ medidores: P.map((p) => p.b), nota: 'Los gramos y los cm³ son de cada muestra a temperatura ambiente.', numero: 'Lo que marca cada plato', piezas: [[C.el, C.casa]] });
    aplicar(false); decirInicio();

    app.extra.vida = { parte: 'balanza', t: () => rep.estado().t, estado: () => e, prediccion: () => pre.fija, lados: () => P.map((p, i) => p.cubos[f[i]].scale.y), giro: () => visto, mol: () => e.lados[0].n, gramos: () => e.lados[0].g, particulas: () => e.lados[0].N, ...M.vida };
    const esc = {
      caja: M.caja, dir: M.dir, alPasar: M.pasar, alTocar: M.tocar,
      actualizar(dt) {
        dt = Math.min(dt, 1 / 20); M.colocar(); let s = rep.actualizar(dt); if (!nivelMovimiento() && !s.nuevo && !s.fin) { rep.fijar(1e6); s = rep.estado(); } // en calma, ya asentada
        const q = s.t / s.total; if (s.andando) M.capas.avanzar(1); pre.seguir(s.nuevo);
        // recién puestas, la balanza se pasa un poco y vuelve; después sigue a los gramos. En calma queda asentada de una vez
        const meta = q <= 0.3 ? 0 : calma() || s.fin ? e.giro : e.giro * vaiven((q - 0.3) / 0.7), suave = s.fin && !calma() && Math.abs(meta - visto) > 1e-3; visto = suave ? visto + (meta - visto) * (1 - Math.exp(-9 * dt)) : meta; if (suave) app.despertar();
        ver(); M.L.mirar(app.camera);
        const [a, b] = e.lados, n = (v) => cifra(v, 1); M.num.poner(s.nuevo ? `${CORTOS[a.f]} y ${CORTOS[b.f].toLowerCase()}` : `${n(a.g)} y ${n(b.g)} g`, s.nuevo ? `${molTexto(a.n)} mol y ${molTexto(b.n)} mol` : e.igualNumero ? 'mismo número de partículas' : e.igualMasa ? 'misma masa' : 'distinto número');
        M.nota.poner(s.fin ? errorDe(e, forzado ?? (e.igualNumero || e.igualMasa ? pre.fija : null)) : null);
        if (s.fin) { if (!dicho) { M.capas.avanzar(1); M.capas.avanzar(2); } decir(); } else if (dicho && s.nuevo) { dicho = ''; fin.ocultar(); }
      },
      salir() { C.quitar(); M.salir(); },
    };
    return esc;
  };
}
