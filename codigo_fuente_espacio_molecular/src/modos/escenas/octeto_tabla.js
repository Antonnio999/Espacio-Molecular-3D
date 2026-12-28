// La tabla de «Estabilidad: octeto y dueto», en la propia escena: se toca una casilla y se encienden solo ese elemento y su gas
// noble; el resto queda en un mismo tono tranquilo. Al lado va la lectura directa: los dos con sus electrones de valencia y la
// frase que dice cuántos tiene y cuántos le faltan, cede o comparte. Se acomoda a tres formas: normal, alta (celular vertical) y
// baja (celular acostado).
import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/examples/jsm/geometries/RoundedBoxGeometry.js';
import { EL, esNoble } from '../../quimica.js';
import { FICHAS, NO_DISP, columna, planOcteto, lecturaOcteto, puntosLewis } from '../../octeto_calc.js';
import { spriteTexto } from '../../graficos.js';
import { sinOrilla } from '../../arte3d.js';
import { crearAtlas, uvDe, tapasJuntas, coloresUI, escribir, letra, recuadro, parrafo, banda } from '../casillas.js';

const ESCALA = 2.1, ALTO = 0.2, SUBE = 0.3, INCLINA = 0.16, LADO = 0.92; // LADO: lo que mide la casilla dentro de su lugar de 1 × 1
// R: cuánto se estiran las filas para usar el alto libre. La tarjeta de la lectura va en el hueco del período 1 (normal), sobre la
// tabla (alta) o a su derecha (baja)
const FORMAS = {
  normal: (R) => ({ w: 200, h: 200 * R, nombre: true, rotulo: 0.27, tarjeta: { x0: -2.94, x1: 2.94, z0: -R / 2 - 1.2, z1: R / 2 - 0.38, px: 200, lado: true } }),
  alta: (R) => ({ w: 132, h: 132 * R, nombre: false, rotulo: 0.46, ayuda: true, tarjeta: { x0: -4.04, x1: 4.04, z0: -R / 2 - 5.3, z1: -R / 2 - 0.62, px: 130 } }),
  baja: (R) => ({ w: 150, h: 150 * R, nombre: false, rotulo: 0.34, ayuda: true, tarjeta: { x0: 4.3, x1: 9.9, z0: -0.86, z1: 3.5, px: 150 } }),
};
/** La forma que conviene para un espacio libre de ancho × alto: [cuál, R] */
export function formaDe(ancho, alto, celularAlto) {
  if (ancho > alto * 2.05) return ['baja', 1];
  const libre = 8.3 * alto / ancho, tramo = (r, min, max) => Math.round(Math.min(max, Math.max(min, r)) * 10) / 10;
  return celularAlto && alto > ancho ? ['alta', tramo((libre - 5.3) / 4, 1.2, 2)] : ['normal', tramo((libre - 1.2) / 4, 1, 1.4)];
}

/** Un elemento con sus electrones de valencia como puntos de Lewis. c: { tinta, punto }; vivo: además marca los que faltan o se van */
function pintarLewis(g, s, w, h, c, { nombre = true, vivo = false, numero = true, tapado = false } = {}) {
  const alta = h > w * 1.3, P = puntosLewis(s), se = vivo && P[0].tipo === 'cede'; // con lugar para la flecha del que se va
  const tam = w * (alta ? 0.44 : nombre ? 0.36 : 0.42) * (se && s.length > 1 ? 0.86 : 1), cy = h * (nombre ? 0.51 : alta ? 0.59 : 0.55), r = w * (nombre ? 0.038 : 0.052);
  g.fillStyle = c.tinta; g.textBaseline = 'middle';
  if (numero) { g.textAlign = 'left'; escribir(g, String(EL[s].z), w * 0.07, w * (nombre ? 0.13 : 0.16), w * 0.4, 800, w * (nombre ? 0.15 : 0.22), 0.01); }
  g.textAlign = 'center';
  if (nombre && !tapado) escribir(g, EL[s].n, w / 2, h * 0.9, w * 0.9, 800, w * 0.135, 0.01);
  letra(g, 900, tam);
  const ancho = g.measureText(s).width;
  if (tapado) banda(g, (w - tam) / 2, cy - tam * 0.3, tam, tam * 0.6); else g.fillText(s, w / 2, cy + tam * 0.04);
  const rx = Math.min(w * 0.5 - r * 1.8, Math.max(ancho / 2 + r * 2.7, w * 0.27)), ry = tam * 0.5 + r * 1.9, par = r * 1.55;
  g.fillStyle = g.strokeStyle = c.punto;
  for (const p of P) {
    const [ux, uy] = [[0, -1], [1, 0], [0, 1], [-1, 0]][p.lado], d = p.par * par;
    const x = w / 2 + ux * rx + (ux ? 0 : d), y = cy + uy * ry + (ux ? d : 0);
    g.beginPath(); g.arc(x, y, p.tipo === 'falta' ? r * 0.86 : r, 0, 7);
    if (p.tipo !== 'falta') g.fill();
    else if (vivo) { g.lineWidth = r * 0.42; g.stroke(); }
    const a = r * 1.5, b = Math.min(r * 3.7, ux ? w / 2 - rx - r * 1.3 : 9);
    if (p.tipo === 'cede' && vivo && b > r * 2.5) { // el que se va, con una flecha corta hacia afuera
      const q = r * 1.05, X = (k, l = 0) => x + ux * k - uy * l, Y = (k, l = 0) => y + uy * k + ux * l;
      g.lineWidth = r * 0.55; g.lineCap = g.lineJoin = 'round';
      g.beginPath(); g.moveTo(X(a), Y(a)); g.lineTo(X(b), Y(b)); g.moveTo(X(b - q, q), Y(b - q, q)); g.lineTo(X(b), Y(b)); g.lineTo(X(b - q, -q), Y(b - q, -q)); g.stroke();
    }
  }
}

export function crearTablaOcteto(app, padre, [forma, R]) {
  const F = FORMAS[forma](R), UI = coloresUI(), g = new THREE.Group(), des = [];
  g.scale.setScalar(ESCALA); g.rotation.x = Math.PI / 2 - INCLINA; g.userData.tabla = true; padre.add(g);
  const guardar = (x) => { des.push(x); return x; };
  const mate = (color) => guardar(sinOrilla(new THREE.MeshStandardMaterial({ color, roughness: 0.65, metalness: 0, envMapIntensity: 0.5 })));
  const lugar = (s) => ({ x: columna(s) - 4.5, z: (EL[s].p - 1) * R });
  const caja = (w, h, d, color, y = 0, x = 0, z = 0) => {
    const m = new THREE.Mesh(guardar(new RoundedBoxGeometry(w, h, d, 2, Math.min(h * 0.45, 0.07))), mate(color));
    m.position.set(x, y + h / 2, z); g.add(m);
    return m;
  };
  const mezcla = (a, b, k) => '#' + new THREE.Color(a).lerp(new THREE.Color(b), k).getHexString();
  // un solo tono para todas las casillas; los gases nobles, apenas teñidos: son la meta
  const fondo = (s) => (esNoble(s) ? mezcla(UI.sup, UI.ok, UI.oscuro ? 0.03 : 0.07) : NO_DISP.includes(s) ? UI.sup2 : UI.sup);
  const canto = UI.oscuro ? mezcla(UI.sup, UI.tinta, 0.2) : mezcla(UI.sup2, UI.tinta, 0.18);
  caja(8.14, 0.1, 4 * R + 0.14, UI.sup2, -0.1, 0, 1.5 * R);
  const cubos = new THREE.InstancedMesh(guardar(new RoundedBoxGeometry(LADO, ALTO, LADO + R - 1, 2, 0.06)), mate(canto), FICHAS.length), m4 = new THREE.Matrix4();
  const atlas = { n: FICHAS.length, cols: 9, w: F.w, h: F.h };
  // «Interrogar»: en las casillas quedan solo los puntos; lo que está pintado aparte lleva su ficha
  let conoce = app.interrogar && app.interrogar.tapa('formulas') ? () => false : null;
  const hoja = guardar(crearAtlas({ ...atlas, dibujar: (c, i, w, h) => {
    const s = FICHAS[i], fuera = NO_DISP.includes(s);
    c.fillStyle = fondo(s); recuadro(c, 0, 0, w, h, w * 0.08); c.fill();
    pintarLewis(c, s, w, h, { tinta: fuera ? UI.suave : UI.tinta, punto: fuera ? UI.suave : UI.vivo }, { nombre: F.nombre, tapado: !!conoce && !conoce(s) });
  } }));
  app.ganchos.tapar = (v) => { conoce = v.activo && v.que !== 'numeros' ? v.conoce : null; hoja.userData.repintar(); app.despertar(); };
  const tapas = tapasJuntas(FICHAS.length, LADO, LADO + R - 1, (i) => uvDe(i, atlas), guardar(new THREE.MeshBasicMaterial({ map: hoja, transparent: true, toneMapped: false })));
  guardar(tapas.malla.geometry);
  FICHAS.forEach((s, i) => { const p = lugar(s); cubos.setMatrixAt(i, m4.makeTranslation(p.x, ALTO / 2, p.z)); tapas.poner(i, p.x, ALTO + 0.004, p.z); });
  g.add(cubos, tapas.malla);

  // una cara plana con su propio dibujo, tendida sobre la tabla
  const cara = (w, h, px, pintar) => {
    const cv = document.createElement('canvas'); cv.width = Math.round(w * px); cv.height = Math.round(h * px);
    const c = cv.getContext('2d'), t = guardar(new THREE.CanvasTexture(cv)); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8;
    const geo = guardar(new THREE.PlaneGeometry(w, h)); geo.rotateX(-Math.PI / 2);
    const m = new THREE.Mesh(geo, guardar(new THREE.MeshBasicMaterial({ map: t, transparent: true, toneMapped: false }))); m.renderOrder = 2;
    return { m, pintar: (...a) => { c.setTransform(1, 0, 0, 1, 0, 0); c.clearRect(0, 0, cv.width, cv.height); c.scale(px, px); pintar(c, w, h, ...a); t.needsUpdate = true; } };
  };
  // las dos casillas encendidas: el elemento elegido y su gas noble. Suben y crecen un poco
  const encendida = (bg, tinta) => {
    const e = new THREE.Group(), w = LADO + 0.04, h = LADO + R - 1 + 0.04;
    const cubo = new THREE.Mesh(guardar(new RoundedBoxGeometry(w, ALTO, h, 2, 0.06)), mate(mezcla(bg, '#000000', 0.25))); cubo.position.y = ALTO / 2;
    const f = cara(w, h, F.w, (c, a, b, s) => { c.fillStyle = bg; recuadro(c, 0, 0, a, b, a * 0.08); c.fill(); pintarLewis(c, s, a, b, { tinta, punto: tinta }, { nombre: F.nombre, vivo: true }); });
    f.m.position.y = ALTO + 0.004; e.add(cubo, f.m); e.visible = false; g.add(e);
    return { e, s: null, k: 0, poner(s) { this.s = s; this.k = 0; e.visible = !!s; if (s) { Object.assign(f.m.userData, { pintado: true, dice: `${s}\n${EL[s].n}`, prio: 2 }); f.pintar(s); const p = lugar(s); e.position.set(p.x, 0, p.z); } } };
  };
  const elegida = encendida(UI.vivo, UI.sobreVivo), noble = encendida(UI.ok, UI.sobreOk);
  // el borde de la casilla que se está señalando
  const borde = new THREE.Mesh(guardar(new RoundedBoxGeometry(LADO + 0.1, ALTO, LADO + R - 0.9, 2, 0.06)), guardar(sinOrilla(new THREE.MeshBasicMaterial({ color: UI.vivo, toneMapped: false }))));
  borde.visible = false; g.add(borde);

  // el número del grupo A dice cuántos electrones de valencia hay en la columna
  for (let c = 1; c <= 8; c++) {
    const s = spriteTexto(`${c}A`, F.rotulo, { color: '#586378', tam: 44, peso: 900 });
    s.userData.minPx = 12; s.position.set(c - 4.5, 0.12, (c === 1 || c === 8 ? -R / 2 : R / 2) - 0.02 - F.rotulo * 0.6); g.add(s);
  }

  /* ---------- la lectura directa ---------- */
  const T = F.tarjeta, tw = T.x1 - T.x0, th = T.z1 - T.z0;
  caja(tw, 0.1, th, UI.borde, 0, (T.x0 + T.x1) / 2, (T.z0 + T.z1) / 2);
  const tarjeta = cara(tw - 0.05, th - 0.05, T.px, (c, w, h, s) => {
    const plan = planOcteto(s), L = lecturaOcteto(s), solo = esNoble(s), m = 0.15;
    c.fillStyle = UI.sup; recuadro(c, 0, 0, w, h, 0.09); c.fill();
    const ficha = (q, x, y, lado, bg, tinta) => { c.save(); c.translate(x, y); c.fillStyle = bg; recuadro(c, 0, 0, lado, lado, lado * 0.09); c.fill(); pintarLewis(c, q, lado, lado, { tinta, punto: tinta }, { vivo: true }); c.restore(); };
    const suyo = solo ? [UI.ok, UI.sobreOk] : [UI.vivo, UI.sobreVivo];
    const frase = [[L.quien + ':', 900, solo ? UI.ok : UI.vivo], [L.tiene, 700, UI.tinta], ['→', 900, UI.tinta], [L.hace, 900, UI.tinta], [L.como, 700, UI.tinta],
      ...(solo ? [[L.para, 700, UI.tinta]] : [[L.para.replace(L.gas, '').trim(), 700, UI.tinta], [L.gas, 900, UI.ok]])].filter(([t]) => t);
    if (T.lado) { // a lo ancho: el elemento, la frase y el gas noble
      const lado = Math.min(h - m * 2, 1.38), x = m + lado + m, y = (h - lado) / 2;
      ficha(s, m, y, lado, ...suyo);
      if (!solo) ficha(plan.noble, w - m - lado, y, lado, UI.ok, UI.sobreOk);
      parrafo(c, frase, x, m, w - x - (solo ? m : m * 2 + lado), h - m * 2, { max: 0.21, min: 0.12, centrado: true });
      return;
    }
    // hacia abajo: los dos elementos con lo que los separa y, debajo, la frase completa
    const lado = h * 0.44;
    ficha(s, m, m, lado, ...suyo);
    if (!solo) ficha(plan.noble, w - m - lado, m, lado, UI.ok, UI.sobreOk);
    const x = m * 2 + lado, aw = solo ? w - x - m : w - x * 2;
    parrafo(c, [[L.hace, 900, UI.tinta]], x, m, aw, solo ? lado : lado * 0.62, { max: 0.5, min: 0.2, centrado: true });
    if (!solo) { c.fillStyle = c.strokeStyle = UI.suave; const y = m + lado * 0.76, a = x + aw * 0.18, b = x + aw * 0.82; c.lineWidth = 0.05; c.lineCap = c.lineJoin = 'round'; c.beginPath(); c.moveTo(a, y); c.lineTo(b, y); c.moveTo(b - 0.16, y - 0.13); c.lineTo(b, y); c.lineTo(b - 0.16, y + 0.13); c.stroke(); }
    parrafo(c, frase, m, m + lado + 0.06, w - m * 2, h - lado - m * 2, { max: 0.42, min: 0.2, centrado: true });
  });
  tarjeta.m.position.set((T.x0 + T.x1) / 2, 0.104, (T.z0 + T.z1) / 2); g.add(tarjeta.m);
  if (F.ayuda) { // en el hueco del período 1, cómo se leen los puntos
    const a = cara(5.9, R - F.rotulo - 0.16, forma === 'alta' ? 110 : 130, (c, w, h) => {
      const t = Math.min(h * 0.36, 0.34); c.textBaseline = 'middle'; c.textAlign = 'left';
      [['electrón de valencia', 1], ['lugar que le falta llenar', 0]].forEach(([q, lleno], i) => {
        const y = h * (i ? 0.74 : 0.26); letra(c, 800, t);
        const x = (w - c.measureText(q).width) / 2 + t * 0.4;
        c.fillStyle = c.strokeStyle = UI.vivo; c.beginPath(); c.arc(x - t * 0.75, y, t * (lleno ? 0.3 : 0.26), 0, 7); if (lleno) c.fill(); else { c.lineWidth = t * 0.13; c.stroke(); }
        c.fillStyle = UI.tinta; c.fillText(q, x, y);
      });
    });
    a.pintar(); a.m.position.set(0, 0.01, -F.rotulo / 2 - 0.04); g.add(a.m);
  }

  // la caja para el encuadre, en coordenadas del mundo
  const alto0 = Math.min(T.z0, -R / 2 - 0.05 - F.rotulo), bajo = 3.5 * R + 0.07;
  const total = new THREE.Box3(new THREE.Vector3(-4.08, -0.1, alto0), new THREE.Vector3(Math.max(4.08, T.x1), ALTO, bajo));
  g.updateMatrix();
  { const c = total.getCenter(new THREE.Vector3()).applyMatrix4(g.matrix); g.position.sub(c); g.position.y -= 1.5; g.updateMatrixWorld(true); }
  const mundo = total.clone().applyMatrix4(g.matrixWorld);
  const inv = new THREE.Matrix4(), rayo = new THREE.Ray();
  return {
    forma, R, grupo: g, fichas: FICHAS.length, caja: () => mundo.clone(),
    poner(s) {
      const n = planOcteto(s).noble;
      if (elegida.s === s) return;
      if (s === n) { elegida.poner(null); noble.poner(s); } else { elegida.poner(s); if (noble.s !== n) noble.poner(n); }
      const L = lecturaOcteto(s); Object.assign(tarjeta.m.userData, { pintado: true, dice: `${L.quien}: ${L.tiene} → ${L.hace}`, prio: 1 });
      tarjeta.pintar(s); borde.visible = false;
    },
    // qué casilla toca el rayo (o ninguna)
    enRayo(ray) {
      rayo.copy(ray.ray).applyMatrix4(inv.copy(g.matrixWorld).invert());
      const k = (ALTO - rayo.origin.y) / rayo.direction.y; if (!(k > 0)) return null;
      const x = rayo.origin.x + rayo.direction.x * k, z = rayo.origin.z + rayo.direction.z * k;
      return FICHAS.find((s) => { const p = lugar(s); return Math.abs(x - p.x) < 0.5 && Math.abs(z - p.z) < 0.5 * R; }) || null;
    },
    senalar(s) { if (s === elegida.s || s === noble.s) s = null; borde.visible = !!s; if (s) { const p = lugar(s); borde.position.set(p.x, ALTO / 2 - 0.03, p.z); } },
    // dónde está una casilla en el mundo (para probarla con un toque de verdad)
    punto: (s) => { const p = lugar(s); return new THREE.Vector3(p.x, ALTO, p.z).applyMatrix4(g.matrixWorld).toArray(); },
    actualizar(dt) {
      for (const q of [elegida, noble]) {
        if (!q.s || q.k >= 1) continue;
        q.k = Math.min(1, q.k + dt * 3.2);
        const k = 1 - (1 - q.k) ** 3; q.e.position.y = SUBE * k; q.e.scale.setScalar(0.92 + 0.12 * k);
      }
    },
    salir() { cubos.dispose(); g.traverse((o) => { if (o.isSprite) o.material.dispose(); }); des.forEach((x) => x.dispose()); g.removeFromParent(); },
  };
}
