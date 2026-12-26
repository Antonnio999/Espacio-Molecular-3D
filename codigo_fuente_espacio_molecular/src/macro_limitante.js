// Modelo macroscópico del reactivo limitante (Fase 9B): una valla de hierro y una nube de moléculas de O₂.
//   4 Fe + 3 O₂ → 2 Fe₂O₃
// El estudiante elige los gramos de hierro y los mol de O₂ que hay; el cálculo del O₂ que pide el hierro se escribe con la
// cadena de análisis dimensional de notacion_vista (g Fe → mol Fe → mol O₂) y cambia sola si se cambia la notación.
// Si falta O₂, la valla se oxida solo hasta donde alcanza y el letrero dice que el O₂ es el reactivo limitante.
// Es una parte más de «Reactivo limitante» (estequiometria/limitante, vía conPartes): 1 unidad = 1 cm. Cada molécula de O₂
// dibujada vale 0,01 mol. Rótulos con letrero() de taller (userData.letrero = true) y toques con alPasar / alTocar (interaccion.js).
import * as THREE from 'three';
import { crearChoques } from './choques3d_calc.js';
import { h, seccion, segmentado, reproductor, ponerTexto, num, IC } from './ui.js';
import { texto } from './modos/comun.js';
import { cajaDe, v3 } from './modos/escenas/taller.js';
import { rotulo, deslizador, COLOR_ROJO } from './modos/escenas/estequio_comun.js';
import { bloqueCalculo, ponerCalculo } from './notacion_vista.js';
import { crearPiezas } from './piezas.js';
import { ponerAvisoModelo } from './avisos_modelo.js';
import { GEO, matElemento } from './graficos.js';
import { valla, exprO2Necesario, O2_OPCIONES, LIMITES_VALLA as L } from './macro_calc.js';

// letreros de este modelo: más altos en el mundo 3D que los de otras escenas (el vaso y la valla son altos y, con el
// celular acostado, la escena se ve muy reducida). Misma lógica de rotulo / escribir de estequio_comun.
const K_LETRERO = 2.3;
const altoLetrero = (t) => K_LETRERO * (0.52 + 0.44 * (String(t).split('\n').length - 1));
const rotuloG = (tl, t, x, y, o = {}) => rotulo(tl, t, x, y, { ...o, alto: altoLetrero(t) });
const escribirG = (tl, s, t) => {
  if (s.userData.texto === t) return;
  const lineas = String(t).split('\n').length;
  s.userData.alto = altoLetrero(t); s.userData.minPx = 24 * lineas;
  tl.escribir(s, t);
};
const X_VALLA = -5, CAJA_O2 = { x0: 3.4, x1: 10.6, y0: 1.2, y1: 7.6, z: 3.2 }, MAX_MOL = 50;
const suave = (t) => { t = Math.max(0, Math.min(1, t)); return t * t * (3 - 2 * t); };
const barrasDe = (g) => (g <= 0 ? 0 : Math.max(3, Math.min(8, 3 + Math.floor(g / 20))));
const coma = (s) => String(s).replace('.', ',');

export function macroLimitante(app, fin) {
  return (tl, zona) => {
    const P = crearPiezas(app);
    const est = { gFe: 10, nO2: '0,20', r: valla({ gFe: 10, nO2: '0,20' }), listo: false };
    ponerAvisoModelo(app, 'estequiometria/limitante#valla');

    /* ----- el montaje: mesón, valla (una por cantidad de barras, guardadas) y nube de O₂ ----- */
    const base = P.caja(25, 1.2, 11, 0.35, P.mat.madera());
    base.position.set(-0.5, -0.6, 0); tl.raiz.add(base);
    P.sombrear(base);
    const vallas = new Map(); // barras → grupo
    let actual = null;
    function ponerValla(barras) {
      if (actual) actual.visible = false;
      if (!barras) { actual = null; return; }
      if (!vallas.has(barras)) {
        const v = P.valla({ barras, alto: 8.5, separacion: 1.4, grosor: 0.8 });
        v.position.set(X_VALLA, 0, 0); tl.raiz.add(v); P.sombrear(v); vallas.set(barras, v);
      }
      actual = vallas.get(barras); actual.visible = true;
    }
    const contactoV = P.contacto(7, 2.2, 0.03); contactoV.position.x = X_VALLA; tl.raiz.add(contactoV);
    // nube de O₂: cada molécula son dos esferas pegadas (InstancedMesh); las que se gastan viajan a la valla y se achican
    const matO = matElemento('O');
    const atomos = new THREE.InstancedMesh(GEO.esferaB, matO, MAX_MOL * 2);
    atomos.frustumCulled = false; atomos.count = 0;
    tl.raiz.add(atomos);
    const mol = Array.from({ length: MAX_MOL }, (_, j) => ({
      p: new THREE.Vector3(CAJA_O2.x0 + ((j * 0.618) % 1) * (CAJA_O2.x1 - CAJA_O2.x0), CAJA_O2.y0 + ((j * 0.414) % 1) * (CAJA_O2.y1 - CAJA_O2.y0), -CAJA_O2.z + ((j * 0.732) % 1) * CAJA_O2.z * 2),
      v: new THREE.Vector3(Math.sin(j * 7.1), Math.cos(j * 3.3), Math.sin(j * 1.9)).multiplyScalar(0.9),
      a: j * 1.7, b: j * 0.9, w: 0.6 + (j % 5) * 0.2,
      meta: new THREE.Vector3(0, 1.8 + ((j * 0.37) % 1) * 5.5, 0.6),
    }));
    // chocan entre ellas y con las paredes; la que ya viaja a la valla deja su lugar
    mol.forEach((M, j) => { M.c = { p: M.p, v: M.v, q: new THREE.Quaternion().setFromEuler(new THREE.Euler(M.a, M.b, 0)), w: new THREE.Vector3(0.8, 0.5, 0), m: 1, bolas: [[-0.4, 0, 0, 0.46], [0.4, 0, 0, 0.46]], fuera: true }; });
    const orilla = (s) => ({ x: s < 0 ? CAJA_O2.x0 - 0.7 : CAJA_O2.x1 + 0.7, y: s < 0 ? CAJA_O2.y0 - 0.7 : CAJA_O2.y1 + 0.7, z: s * (CAJA_O2.z + 0.5) });
    const choques = crearChoques({ cuerpos: mol.map((M) => M.c), min: orilla(-1), max: orilla(1) });
    // marco transparente de la zona de O₂ (para que se entienda que es un gas en un recipiente)
    const caja = new THREE.LineSegments(P.guardar(new THREE.EdgesGeometry(new THREE.BoxGeometry(CAJA_O2.x1 - CAJA_O2.x0 + 1.4, CAJA_O2.y1 - CAJA_O2.y0 + 1.4, CAJA_O2.z * 2 + 1))),
      P.guardar(new THREE.LineBasicMaterial({ color: '#8C9BB8', transparent: true, opacity: 0.55 })));
    caja.position.set((CAJA_O2.x0 + CAJA_O2.x1) / 2, (CAJA_O2.y0 + CAJA_O2.y1) / 2, 0); tl.raiz.add(caja);

    /* ----- letreros ----- */
    const lFe = rotuloG(tl, ' ', X_VALLA, 10.9, { prio: 2 });
    const lO2 = rotuloG(tl, ' ', (CAJA_O2.x0 + CAJA_O2.x1) / 2, 10.9, { prio: 2 });
    const lEstado = rotuloG(tl, ' ', 0.5, -2.1, { prio: 2 });

    /* ----- panel ----- */
    const rep = reproductor({ pasos: [{ t: 'Se oxida', dur: 6 }], accion: { texto: 'Oxidar', icono: IC.play } });
    const estado = h('p', { class: 'nota-estado', role: 'status' });
    const bCadena = bloqueCalculo(null);
    const dFe = deslizador({ etiqueta: 'Hierro', min: 0, max: L.gMax, paso: L.gPaso, valor: est.gFe, texto: (v) => `${num(v, 0)} g`, alCambiar: (v) => { est.gFe = v; cambiar(); } });
    const segO2 = segmentado(O2_OPCIONES.map((o) => [o, `${o} mol`]), est.nO2, (v) => { est.nO2 = v; cambiar(); });
    zona.append(
      texto('<b>4 Fe + 3 O₂ → 2 Fe₂O₃</b>: el hierro se oxida con el oxígeno. ¿Alcanza el O₂ para todo el hierro?'),
      dFe, h('div', { 'data-dock': '' }, h('span', { class: 'dk-t' }, 'O₂ disponible'), segO2), h('div', { 'data-dock': '' }, rep), estado,
      seccion('El cálculo', bCadena));

    function cambiar() {
      const r = est.r = valla({ gFe: est.gFe, nO2: est.nO2 });
      ponerValla(barrasDe(est.gFe));
      escribirG(tl, lFe, est.gFe > 0 ? `Hierro (Fe)\n${num(est.gFe, 0)} g` : 'Hierro (Fe)\n0 g');
      escribirG(tl, lO2, `Oxígeno (O₂)\n${coma(est.nO2)} mol`);
      est.nMol = Math.round(Number(est.nO2.replace(',', '.')) * 100);
      est.nGasta = Math.round(r.n.necesario * r.n.avance * 100);   // moléculas que se gastan en total
      turnos.length = 0; mol.forEach((M, j) => { M.c.fuera = j >= est.nMol; }); choques.acomodar();
      // la cadena g Fe → mol Fe → mol O₂ con la notación elegida, y la comparación con lo que hay
      ponerCalculo(bCadena, exprO2Necesario(est.gFe), { d: 3, titulo: `O₂ que necesitan ${num(est.gFe, 0)} g de hierro` });
      rep.reiniciar(); est.listo = false;
      dibujar(0);
      fin.decir(r.sinHierro ? 'Sin hierro no hay reacción. Suba el hierro con el deslizador.' : 'Elija el hierro y el O₂ y apriete <b>Oxidar</b>. ¿Qué se acaba primero?');
      app.despertar(400);
    }

    const m4 = new THREE.Matrix4(), q = new THREE.Quaternion(), pos = new THREE.Vector3(), esc = new THREE.Vector3(), eje = new THREE.Vector3(), tmp = new THREE.Vector3();
    const turnos = []; // en qué orden se van las moléculas
    // dibuja la nube y la valla para un avance k de la reacción (0 a 1)
    function dibujar(k) {
      const r = est.r, n = est.nMol, nG = est.nGasta;
      if (actual) actual.userData.poner(r.n.avance * k);
      atomos.count = n * 2;
      // se gastan nG, una tras otra. Parte siempre la que está más cerca de la valla: tiene el camino libre y no cruza por dentro de otra
      while (turnos.length < Math.min(nG, Math.ceil(k * nG))) {
        let cual = -1;
        for (let j = 0; j < n; j++) if (!turnos.includes(j) && (cual < 0 || mol[j].p.x < mol[cual].p.x)) cual = j;
        if (cual < 0) break;
        turnos.push(cual);
      }
      for (let j = 0; j < n; j++) {
        const M = mol[j], turno = turnos.indexOf(j);
        const u = turno < 0 ? 0 : suave(k * nG - turno);
        // primero sale derecho hacia la valla y después toma su altura
        pos.set(M.p.x + (X_VALLA + 3.5 - M.p.x) * u, M.p.y + (M.meta.y - M.p.y) * u * u, M.p.z + (M.meta.z - M.p.z) * u * u);
        const s = 0.46 * (1 - u * u);
        M.c.fuera = u > 0; q.copy(M.c.q);
        eje.set(0.4, 0, 0).applyQuaternion(q);
        for (const lado of [1, -1]) {
          esc.setScalar(Math.max(0.0001, s));
          m4.compose(tmp.copy(pos).addScaledVector(eje, lado), q, esc);
          atomos.setMatrixAt(j * 2 + (lado > 0 ? 0 : 1), m4);
        }
      }
      atomos.instanceMatrix.needsUpdate = true;
    }

    function textoEstado(k, fin_) {
      const r = est.r;
      if (r.sinHierro) return ['Sin hierro no hay reacción', false, 'Sin hierro no hay reacción: no hay nada que se oxide, y el O₂ queda como estaba.'];
      if (r.sinO2) return ['Sin O₂ no hay reacción', false, 'Sin O₂ no hay reacción.'];
      if (!fin_) return [k > 0 ? 'Se oxida…' : `Hay ${num(est.gFe, 0)} g de Fe y ${coma(est.nO2)} mol de O₂`, false,
        k > 0 ? 'El hierro se va cubriendo de óxido, de abajo hacia arriba.' : 'Todo listo para oxidar.'];
      if (r.limitante === 'O2') return ['El O₂ es el reactivo limitante', true, `El O₂ es el reactivo limitante: alcanza para oxidar ${num(r.n.gFeUsado, 1)} g de los ${num(est.gFe, 0)} g de hierro. Sobran ${num(est.gFe - r.n.gFeUsado, 1)} g de Fe sin oxidar.`];
      if (r.limitante === 'exacto') return ['No sobra nada', false, `El hierro y el O₂ se acaban a la vez: se forman ${num(r.n.gOxido, 1)} g de Fe₂O₃.`];
      return ['El hierro es el reactivo limitante', true, `El hierro es el reactivo limitante: se oxida todo y se forman ${num(r.n.gOxido, 1)} g de Fe₂O₃. Sobran ${num(r.n.sobraO2, 3)} mol de O₂ (${num(r.n.sobraO2 * 32, 1)} g).`];
    }

    // el raycast de una InstancedMesh usa su esfera de contorno: se fija a toda la zona del O₂ (las moléculas se mueven)
    atomos.boundingSphere = new THREE.Sphere(new THREE.Vector3((CAJA_O2.x0 + CAJA_O2.x1) / 2, (CAJA_O2.y0 + CAJA_O2.y1) / 2, 0), 8);
    est.nMol = 20; cambiar();
    app.extra.macroValla = { entrada: () => ({ gFe: est.gFe, nO2: est.nO2 }), resultado: () => est.r, rep };
    const objetivos = () => [actual, atomos].filter(Boolean);
    return {
      dir: v3(0.1, 0.28, 1),
      caja: () => cajaDe(-12, -3.1, 12, 11.9, 5),
      actualizar(dt) {
        const t = rep.actualizar(Math.min(dt, 1 / 20));
        const k = t.total ? t.t / t.total : 0;
        dibujar(k);
        // la nube se agita sola (movimiento al azar dentro de su recipiente)
        const tt = Math.min(dt, 0.05);
        for (let j = 0; j < est.nMol; j++) {
          const M = mol[j];
          M.v.x += Math.sin(app.t * M.w + j) * tt * 2; M.v.y += Math.cos(app.t * M.w * 1.3 + j) * tt * 2; M.v.z += Math.sin(app.t * M.w * 0.7 + j * 2) * tt * 2;
          M.v.clampLength(0.5, 1.6); M.c.w.clampLength(0.2, 1.2);
        }
        choques.avanzar(tt);
        const [corto, rojo, largo] = textoEstado(k, t.fin || est.r.sinHierro || est.r.sinO2);
        lEstado.userData.extra = rojo ? COLOR_ROJO : {};
        escribirG(tl, lEstado, corto);
        ponerTexto(estado, largo); estado.hidden = false;
        if (t.fin && !est.listo) {
          est.listo = true;
          fin.decir(`${largo} Cambie el hierro o el O₂ y vuelva a oxidar.`);
        }
        if (!t.fin) est.listo = false;
        app.despertar(120); // la nube siempre se mueve: mientras esta parte está en pantalla se dibuja
      },
      alPasar(ray) { return objetivos().some((o) => ray.intersectObject(o, true).length) ? 'pointer' : false; },
      alTocar(ray) {
        const sobreValla = actual && ray.intersectObject(actual, true).length;
        const sobreO2 = ray.intersectObject(atomos, false).length;
        if (!sobreValla && !sobreO2) { app.ficha.ocultar(); return false; }
        const r = est.r;
        app.ficha.mostrar(sobreValla ? {
          titulo: 'La valla de hierro',
          html: `<p><b>${num(est.gFe, 0)} g de hierro</b> son ${num(r.n.molFe, 3)} mol de Fe (55,85 g/mol).</p>`
            + `<p>Para oxidarse por completo piden ${num(r.n.necesario, 3)} mol de O₂ (3 mol de O₂ por cada 4 mol de Fe).</p>`
            + `<p>El óxido se forma de abajo hacia arriba: es una maqueta acelerada.</p>`,
        } : {
          titulo: 'Las moléculas de oxígeno',
          html: `<p>Hay <b>${coma(est.nO2)} mol de O₂</b>. Cada molécula dibujada vale 0,01 mol, solo para poder contarlas.</p>`
            + `<p>Con ${num(est.gFe, 0)} g de hierro se gastan ${num(r.n.necesario * r.n.avance, 3)} mol de O₂.</p>`,
        });
        return true;
      },
      salir() {
        ponerAvisoModelo(app, 'estequiometria/limitante');
        P.dispose();
        atomos.dispose();
        app.extra.macroValla = null;
      },
    };
  };
}
