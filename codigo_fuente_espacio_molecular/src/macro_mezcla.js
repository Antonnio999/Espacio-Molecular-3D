// Modelo macroscópico: sal o azúcar de mesa disolviéndose en agua (Fase 9B). Un vaso de vidrio con agua y un montoncito de
// cristales (InstancedMesh, hasta 400). El estudiante elige los gramos de soluto (también 0 g) y los mL de agua; la masa
// total y la concentración se escriben con la notación que eligió el profesor (notacion_vista) y cambian solas al
// cambiar la opción en Ajustes. El texto siempre dice que el soluto SE DISUELVE (no que desaparece). 1 unidad = 1 cm.
import * as THREE from 'three';
import { h, seccion, segmentado, ponerTexto, num } from './ui.js';
import { texto, liberarGrupo } from './modos/comun.js';
import { taller, v3 } from './modos/escenas/taller.js';
import { rotulo, deslizador } from './modos/escenas/estequio_comun.js';
import { bloqueCalculo, ponerCalculo, ponerAviso } from './notacion_vista.js';
import { crearPiezas, liquido, enLiquido, CRISTAL } from './piezas.js';
import { PERFILES } from './arte3d.js';
import { mezcla, exprMasaAgua, exprMasaTotal, exprConcentracion, SOLUTOS, LIMITES_MEZCLA as L } from './macro_calc.js';
import { sonido } from './sonido.js';
import { crearCruce } from './sonido_app.js';

// letreros de este modelo: más altos en el mundo 3D que los de otras escenas (el vaso y la valla son altos y, con el
// celular acostado, la escena se ve muy reducida). Misma lógica de rotulo / escribir de estequio_comun.
const K_LETRERO = 1.9;
const altoLetrero = (t) => K_LETRERO * (0.52 + 0.44 * (String(t).split('\n').length - 1));
const rotuloG = (tl, t, x, y, o = {}) => rotulo(tl, t, x, y, { ...o, alto: altoLetrero(t) });
const escribirG = (tl, s, t) => {
  if (s.userData.texto === t) return;
  const lineas = String(t).split('\n').length;
  s.userData.alto = altoLetrero(t); s.userData.minPx = 24 * lineas;
  tl.escribir(s, t);
};
const MAX_PART = 400;
const DUR = 5.5;          // segundos que tardan en disolverse los cristales
const RADIO = 3.9, ALTO = 8;
const suave = (t) => { t = Math.max(0, Math.min(1, t)); return t * t * (3 - 2 * t); };

export function crearMacroMezcla(app) {
  const g = new THREE.Group(); app.scene.add(g);
  const P = crearPiezas(app);
  const tl = taller(g);
  const raiz = new THREE.Group(); g.add(raiz);

  /* ----- el montaje: mesón de madera, vaso con agua y cristales ----- */
  const base = P.caja(16, 1.2, 10, 0.35, P.mat.madera());
  base.position.y = -0.6; raiz.add(base);
  const vaso = P.recipiente({ tipo: 'vaso', radio: RADIO, alto: ALTO });
  raiz.add(vaso);
  const { radio: ri, base: fondo } = vaso.userData.interior;
  const contacto = P.contacto(RADIO + 0.4, RADIO + 0.4, 0.03);
  raiz.add(contacto);
  P.sombrear(base); P.sombrear(vaso);

  // el agua sigue la pared del vaso, con el borde levantado contra el vidrio (menisco)
  const kit = { raiz, guardar: P.guardar };
  const agua = liquido(kit, PERFILES.vaso(RADIO, ALTO, 0.18, 0.35), { color: '#4C9BE0', opacidad: 0.36, orden: 1 });

  // cristales: cubos de sal o granos con caras de azúcar. Se pintan después del agua, para verlos enteros; el color de cada uno varía un poquito
  const geos = { sal: P.guardar(CRISTAL.cubo()), azucar: P.guardar(CRISTAL.grano()) };
  const matCristal = enLiquido(P.mat.cristal()); matCristal.flatShading = true;
  const cristales = new THREE.InstancedMesh(geos.sal, matCristal, MAX_PART); cristales.renderOrder = 1.5;
  cristales.frustumCulled = false; cristales.count = 0;
  const colores = new THREE.Color();
  for (let i = 0; i < MAX_PART; i++) { const v = 0.9 + 0.1 * Math.sin(i * 12.9898); colores.setScalar(v); cristales.setColorAt(i, colores); }
  raiz.add(cristales);
  // lugar fijo de cada cristal en el montoncito del fondo (espiral áurea, en capas, más alto al centro)
  const sitio = [], giro = [];
  for (let i = 0; i < MAX_PART; i++) {
    const capa = Math.floor(i / 170), k = i % 170;
    const r = 0.22 * Math.sqrt(k + 0.5), a = k * 2.39996 + capa * 0.9;
    const y = fondo + 0.2 + capa * 0.34 + Math.max(0, 1 - r / (ri - 0.3)) * 0.5;
    sitio.push(new THREE.Vector3(Math.cos(a) * r, y, Math.sin(a) * r));
    giro.push(new THREE.Quaternion().setFromEuler(new THREE.Euler(i * 0.7, i * 1.3, i * 0.4)));
  }

  /* ----- letreros ----- */
  const lSoluto = rotuloG(tl, ' ', -4.7, 5.6, { prio: 2, lado: 'der' });
  const lAgua = rotuloG(tl, ' ', 4.7, 3.4, { prio: 2, lado: 'izq' });
  const lEstado = rotuloG(tl, ' ', 0, -2.4, { prio: 2 });

  /* ----- panel y cálculos ----- */
  const est = { soluto: 'sal', g: 10, mL: 100, T: 0, nivel: 0, nivelMeta: 0, m: mezcla({ soluto: 'sal', g: 10, mL: 100 }) };
  const aviso = h('p', { class: 'nota-estado', role: 'status' });
  const bAgua = bloqueCalculo(null), bTotal = bloqueCalculo(null), bConc = bloqueCalculo(null);
  const dG = deslizador({ etiqueta: 'Soluto', min: 0, max: L.gMax, paso: L.gPaso, valor: est.g, texto: (v) => `${num(v, 0)} g`, alCambiar: (v) => { est.g = v; cambiar(); } });
  const dMl = deslizador({ etiqueta: 'Agua', min: L.mlMin, max: L.mlMax, paso: L.mlPaso, valor: est.mL, texto: (v) => `${num(v, 0)} mL`, alCambiar: (v) => { est.mL = v; cambiar(); } });
  const tipo = segmentado([['sal', 'Sal de mesa'], ['azucar', 'Azúcar de mesa']], est.soluto, (v) => { est.soluto = v; cambiar(); });
  const panelSec = seccion('Disolver en agua',
    texto('Elija cuánto <b>soluto</b> y cuánta <b>agua</b> mezclar. La densidad del agua es 1,00 g/mL: cada mL pesa 1 g.'),
    tipo, dG, dMl, aviso, bAgua, bTotal, bConc,
    texto('La masa total es la suma de las masas: <b>la masa se conserva</b> aunque el soluto se disuelva y ya no se vea.', 'suave'));
  app.panel.prepend(panelSec);

  function cambiar() {
    est.m = mezcla({ soluto: est.soluto, g: est.g, mL: est.mL });
    est.T = 0;
    const m = est.m, S = m.S;
    escribirG(tl, lSoluto, `${S.rotulo}\n${S.formula} · ${num(m.g, 0)} g`);
    escribirG(tl, lAgua, `Agua\n${num(m.mL, 0)} mL`);
    // las cuentas, con la notación elegida en Ajustes
    ponerCalculo(bAgua, exprMasaAgua(m), { d: 2, titulo: 'Masa del agua' });
    ponerCalculo(bTotal, exprMasaTotal(m), { d: 2, titulo: 'Masa total de la mezcla' });
    if (m.hayAgua) ponerCalculo(bConc, exprConcentracion(m), { d: 2, titulo: 'Concentración de la solución (% m/m)' });
    else ponerAviso(bConc, 'Sin agua no hay solución.');
    est.nivelMeta = m.mL / (Math.PI * ri * ri);          // cm de altura: 1 mL = 1 cm³
    est.nPart = Math.min(MAX_PART, Math.round(m.g * 6.5));
    est.nDis = m.g > 0 ? Math.round(est.nPart * m.n.disuelto / m.g) : 0;
    // forma del cristal según el soluto
    cristales.geometry = geos[soluto()];
    est.tam = soluto() === 'sal' ? 0.2 : 0.23;
    cristales.material.color.set(m.S.id === 'sal' ? '#F5F7FA' : '#FFF1D6');
    dibujarCristales(0);
    app.despertar(600);
  }
  const soluto = () => est.soluto;

  const m4 = new THREE.Matrix4(), esc = new THREE.Vector3(), pos = new THREE.Vector3();
  function dibujarCristales(T) {
    const n = est.nPart, quedan = n - est.nDis;
    cristales.count = n;
    for (let i = 0; i < n; i++) {
      let f = 1;
      if (i >= quedan) { // los de arriba se disuelven primero; cada uno tarda un poco más que el anterior
        const orden = (n - 1 - i) / Math.max(1, est.nDis);
        f = 1 - suave((T / DUR - orden * 0.55) / 0.45);
      }
      esc.setScalar(est.tam * f);
      pos.copy(sitio[i]);
      m4.compose(pos, giro[i], esc);
      cristales.setMatrixAt(i, m4);
    }
    cristales.instanceMatrix.needsUpdate = true;
    if (cristales.instanceColor) cristales.instanceColor.needsUpdate = true;
  }

  function mensaje(T) {
    const m = est.m;
    let t, corto;
    if (m.sinSoluto) { t = `Solo hay agua: ${num(m.mL, 0)} mL pesan ${num(m.n.masaAgua, 0)} g. Agregue ${m.S.nombre.toLowerCase()} con el deslizador.`; corto = 'Solo agua'; }
    else if (T < DUR && est.nDis > 0) { t = 'Los cristales se están disolviendo: se separan y se reparten entre las moléculas de agua.'; corto = 'Se disuelve…'; }
    else if (m.saturada) {
      t = `Ya no se disuelve más: en ${num(m.mL, 0)} mL de agua se disuelven como máximo ${num(m.n.disuelto, 1)} g y ${num(m.n.sedimento, 1)} g quedan en el fondo sin disolver.`; corto = 'Solución saturada';
    } else { t = 'Se disolvió todo: la solución es transparente y el soluto sigue ahí, repartido, aunque ya no se vea.'; corto = 'Se disolvió todo'; }
    ponerTexto(aviso, t); aviso.hidden = false;
    escribirG(tl, lEstado, corto);
  }

  cambiar();

  const cruza = crearCruce();
  const api = {
    grupo: g, vaso,
    caja: () => new THREE.Box3(v3(-9, -3.6, -5.5), v3(9, 9.4, 5.5)),
    dir: v3(0.12, 0.3, 1),
    actualizar(dt) {
      est.T += Math.min(dt, 0.1);
      // disolver no suelta gas, así que no hay burbujas: caen los cristales, se siente el agua y al final el vaso
      const oye = [cruza('cae', est.T, 0.25), cruza('medio', est.T, DUR * 0.45), cruza('fin', est.T, DUR)];
      if (est.nDis > 0) { if (oye[0]) sonido.tocar('cristal'); if (oye[1]) sonido.tocar('gota', { nivel: 0.6 }); if (oye[2]) sonido.tocar('vidrio', { nivel: 0.7 }); }
      // el agua sube o baja de a poco hasta el nivel que pide el deslizador
      const dn = est.nivelMeta - est.nivel;
      est.nivel = Math.abs(dn) < 0.005 ? est.nivelMeta : est.nivel + dn * Math.min(1, dt * 8);
      agua.malla.visible = est.nivel > 0.01;
      if (agua.malla.visible && est.nivel !== est.pintado) { est.pintado = est.nivel; agua.nivel(fondo + est.nivel); }
      const disolviendo = est.T < DUR + 0.1 && est.nDis > 0;
      if (disolviendo || est.pend) dibujarCristales(Math.min(est.T, DUR + 0.1)); // un último cuadro al terminar
      est.pend = disolviendo;
      mensaje(est.T);
      if (disolviendo || dn !== 0) app.despertar();
    },
    alPasar(ray) { return ray.intersectObject(vaso, true).length ? 'pointer' : false; },
    alTocar(ray) {
      if (!ray.intersectObject(vaso, true).length) { app.ficha.ocultar(); return false; }
      const m = est.m;
      app.ficha.mostrar({
        titulo: 'El vaso con agua',
        html: `<p><b>${m.S.rotulo}</b> en ${num(m.mL, 0)} mL de agua.</p>`
          + `<p>Masa total: ${num(m.n.masaTotal, 0)} g (${num(m.g, 0)} g de soluto + ${num(m.n.masaAgua, 0)} g de agua).</p>`
          + `<p>Los cristales se disuelven: se separan en partículas muy chicas que se reparten entre las moléculas de agua. La masa no cambia.</p>`,
      });
      return true;
    },
    quitar() {
      panelSec.remove();
      P.dispose(); tl.salir();
      liberarGrupo(app, g);
      cristales.dispose();
    },
  };
  return api;
}
