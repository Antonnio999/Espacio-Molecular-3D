// Referencia para las pruebas: Mundo._relajar tal como estaba en la versión 1.0.2 (src/mundo.js, commit 43f2b51),
// copiado sin cambios salvo una cosa: el tamaño del paso es un parámetro (`k`; en la 1.0.2 era 0,5), para comparar la
// versión optimizada con el mismo paso. Se llama con `this` = el mundo: relajarOriginal.call(mundo, c, n, k).
// Solo para pruebas: no forma parte de la app.
import * as THREE from 'three';
import { radioIon, radioVdw } from '../../src/quimica.js';

const _d = new THREE.Vector3(), _e = new THREE.Vector3(), _w = new THREE.Vector3(), _c = new THREE.Vector3();
const otro = (e, a) => (e.a === a ? e.b : e.a);
function anguloIdeal(dom, lp) {
  if (dom <= 2) return 180;
  if (dom === 3) return lp ? 118 : 120;
  if (dom === 4) return [109.5, 107, 104.5, 104.5][lp] ?? 109.5;
  return 90;
}

export function relajarOriginal(c, n, k = 0.5) {
    const A = c.atomos;
    if (A.length < 2 || c.fijo) { c.dormido = true; return; }
    const kb = 0.55, ka = 0.22, kr = 0.12;
    const vec = new Map(), vecCov = new Map();
    A.forEach(a => { vec.set(a, new Set(a.enl.map(e => otro(e, a)))); vecCov.set(a, new Set(a.enl.filter(e => e.t === 'cov').map(e => otro(e, a)))); });
    let maxF = 0;
    for (let it = 0; it < n; it++) {
      A.forEach(a => a.f.set(0, 0, 0));
      for (const e of c.enlaces) {
        _d.subVectors(e.b.p, e.a.p);
        const L = _d.length() || 1e-6;
        _d.multiplyScalar((L - this.largo(e)) * kb / L);
        e.a.f.add(_d); e.b.f.sub(_d);
      }
      for (const a of A) {
        const cov = a.enl.filter(e => e.t === 'cov');
        if (cov.length < 2) continue;
        const { lp, libres } = this.electrones(a);
        if (cov.length + lp + libres >= 5) { this._vsepr5(a, cov, lp + libres, ka); continue; }
        const th0 = THREE.MathUtils.degToRad(anguloIdeal(cov.length + lp + libres, lp));
        for (let i = 0; i < cov.length; i++) for (let j = i + 1; j < cov.length; j++) {
          const x = otro(cov[i], a), y = otro(cov[j], a);
          const u = _d.subVectors(x.p, a.p), lu = u.length() || 1e-6; u.multiplyScalar(1 / lu);
          const v = _e.subVectors(y.p, a.p), lv = v.length() || 1e-6; v.multiplyScalar(1 / lv);
          const cs = THREE.MathUtils.clamp(u.dot(v), -1, 1), th = Math.acos(cs);
          const f = ka * 1.6 * (th0 - th);
          if (Math.abs(f) < 1e-6) continue;
          const px = _w.copy(u).multiplyScalar(cs).sub(v);
          if (px.lengthSq() < 1e-10) { px.set(Math.random() - 0.5, Math.random() - 0.5, Math.random() - 0.5); px.addScaledVector(u, -px.dot(u)); }
          px.normalize();
          const py = _c.copy(v).multiplyScalar(cs).sub(u);
          if (py.lengthSq() < 1e-10) py.copy(px); else py.normalize();
          x.f.addScaledVector(px, f); y.f.addScaledVector(py, f);
          a.f.addScaledVector(px, -f).addScaledVector(py, -f);
        }
      }
      for (let i = 0; i < A.length; i++) for (let j = i + 1; j < A.length; j++) {
        const x = A[i], y = A[j];
        const mismoSigno = x.q && y.q && Math.sign(x.q) === Math.sign(y.q);
        let R;
        // dentro de un ion poliatómico (como el sulfato) los oxígenos con carga no se empujan como iones sueltos
        let covCerca = vecCov.get(x).has(y);
        if (!covCerca) for (const z of vecCov.get(x)) if (vecCov.get(z).has(y)) { covCerca = true; break; }
        if (covCerca) continue;
        if (mismoSigno) R = (radioIon(x.s) + radioIon(y.s)) * 1.35;
        else {
          const vx = vec.get(x);
          if (vx.has(y)) continue;
          let es13 = false;
          for (const z of vx) if (vec.get(z).has(y)) { es13 = true; break; }
          if (es13) continue;
          R = (radioVdw(x.s) + radioVdw(y.s)) * 0.82;
        }
        _d.subVectors(y.p, x.p);
        const L = _d.length() || 1e-6;
        if (L >= R) continue;
        _d.multiplyScalar(-(R - L) * kr / L);
        x.f.add(_d); y.f.sub(_d);
      }
      maxF = 0;
      for (const a of A) {
        const m = a.f.length();
        if (m > maxF) maxF = m;
        const paso = Math.min(0.12, m * k);
        if (m > 1e-9) a.p.addScaledVector(a.f, paso / m);
      }
    }
    if (maxF < 0.0025) c.dormido = true;
}
