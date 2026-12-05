// Redes cristalinas para el mundo molecular
import * as THREE from 'three';
import { radioIon } from './quimica.js';

// Red tipo cloruro de sodio (catión y anión alternados)
export function redIonica(mundo, centro, cat = 'Na', an = 'Cl', carga = 1, n = 3) {
  const a = radioIon(cat) + radioIon(an);
  const at = [];
  const off = (n - 1) / 2;
  for (let i = 0; i < n; i++) for (let j = 0; j < n; j++) for (let k = 0; k < n; k++) {
    const esCat = (i + j + k) % 2 === 0;
    const p = new THREE.Vector3(i - off, j - off, k - off).multiplyScalar(a).add(centro);
    at.push(mundo.agregarAtomo(esCat ? cat : an, p, { fijo: true, qx: esCat ? carga : -carga }));
  }
  for (let x = 0; x < at.length; x++) for (let y = x + 1; y < at.length; y++) {
    if (Math.abs(at[x].p.distanceTo(at[y].p) - a) < 0.01) mundo.crearEnlace(at[x], at[y], 1, 'ion', { red: true });
  }
  return at;
}

// Diamante: cada carbono unido a otros cuatro en forma tetraédrica
export function redDiamante(mundo, centro, celdas = 2) {
  const a = 3.567;
  const base = [[0, 0, 0], [0, 0.5, 0.5], [0.5, 0, 0.5], [0.5, 0.5, 0]];
  const pts = [];
  for (let i = 0; i < celdas; i++) for (let j = 0; j < celdas; j++) for (let k = 0; k < celdas; k++) {
    for (const b of base) {
      for (const d of [[0, 0, 0], [0.25, 0.25, 0.25]]) {
        const v = new THREE.Vector3(i + b[0] + d[0], j + b[1] + d[1], k + b[2] + d[2]);
        if (v.x <= celdas + 1e-6 && v.y <= celdas + 1e-6 && v.z <= celdas + 1e-6) pts.push(v);
      }
    }
  }
  const off = celdas / 2;
  const unicos = [];
  pts.forEach(v => { if (!unicos.some(u => u.distanceTo(v) < 1e-3)) unicos.push(v); });
  const at = unicos.map(v => mundo.agregarAtomo('C', v.clone().subScalar(off).multiplyScalar(a).add(centro), { fijo: true }));
  const L = a * Math.sqrt(3) / 4;
  for (let x = 0; x < at.length; x++) for (let y = x + 1; y < at.length; y++) {
    if (Math.abs(at[x].p.distanceTo(at[y].p) - L) < 0.02) mundo.crearEnlace(at[x], at[y], 1, 'cov');
  }
  return at;
}

// Grafito: capas de hexágonos separadas por 335 pm
export function redGrafito(mundo, centro, capas = 3, nx = 4, nz = 3) {
  const d = 1.42, sep = 3.35;
  const at = [];
  for (let c = 0; c < capas; c++) {
    const capa = [];
    const corr = (c % 2) * d;
    for (let i = 0; i < nx; i++) for (let j = 0; j < nz; j++) {
      const x0 = i * d * Math.sqrt(3) + (j % 2) * d * Math.sqrt(3) / 2;
      const z0 = j * d * 1.5;
      for (const [dx, dz] of [[0, 0], [0, d]]) {
        const p = new THREE.Vector3(x0 + dx + corr * 0.0, (c - (capas - 1) / 2) * sep, z0 + dz + (c % 2 ? d : 0));
        if (!capa.some(q => q.distanceTo(p) < 0.05)) capa.push(p);
      }
    }
    const cen = capa.reduce((s, v) => s.add(v), new THREE.Vector3()).multiplyScalar(1 / capa.length);
    const A = capa.map(p => mundo.agregarAtomo('C', p.clone().sub(new THREE.Vector3(cen.x, 0, cen.z)).add(centro), { fijo: true }));
    for (let x = 0; x < A.length; x++) for (let y = x + 1; y < A.length; y++) {
      if (Math.abs(A[x].p.distanceTo(A[y].p) - d) < 0.03) mundo.crearEnlace(A[x], A[y], 1, 'cov');
    }
    at.push(...A);
  }
  return at;
}

// Metal: red de átomos sin enlaces dibujados
export function redMetal(mundo, centro, s = 'Cu', tipo = 'fcc', n = 3, radio = 1.28) {
  const a = tipo === 'fcc' ? radio * 2 * Math.SQRT2 : radio * 4 / Math.sqrt(3);
  const base = tipo === 'fcc' ? [[0, 0, 0], [0, 0.5, 0.5], [0.5, 0, 0.5], [0.5, 0.5, 0]] : [[0, 0, 0], [0.5, 0.5, 0.5]];
  const pts = [];
  for (let i = 0; i < n; i++) for (let j = 0; j < n; j++) for (let k = 0; k < n; k++) {
    for (const b of base) {
      const v = new THREE.Vector3(i + b[0], j + b[1], k + b[2]);
      pts.push(v);
    }
  }
  const off = (n - 0.5) / 2;
  return pts.map(v => mundo.agregarAtomo(s, v.subScalar(off).multiplyScalar(a).add(centro), { fijo: true }));
}
