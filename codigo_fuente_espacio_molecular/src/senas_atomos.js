// «Colores de los átomos» (Accesibilidad, 1.5.0): el cambio de paleta y las señas, que escriben el símbolo sobre cada átomo.
// Las señas no tocan las escenas: en cada dibujo se busca toda esfera hecha con el material de un elemento (matElemento), sola, en una
// InstancedMesh o dentro de una molécula de una pieza (enUna), y se le pone su símbolo al frente. Va todo en una malla por símbolo, así que mil
// átomos cuestan lo que unos pocos letreros. Lo que ya tiene su símbolo a la vista no se repite. Con las señas apagadas no hay costo.
import * as THREE from 'three';
import { colorDe } from './quimica.js';
import { cambiarPaleta, estiloSimbolo, texTexto } from './graficos.js';
import { enCadaCuadro } from './lotes.js';
import { achicaSimbolo } from './acercar_calc.js';
import { acceso, alCambiarAcceso } from './accesibilidad.js';
import { DALTONISMO } from './paleta_atomos.js';
import { repintarHotbar } from './hotbar.js';
import { LIVIANO, SOFTWARE } from './dispositivo.js';
import { aviso } from './ui.js';

const TOPE = LIVIANO ? 220 : 700;      // símbolos a la vez: los primeros que se encuentran a la vista
const DESDE = { pc: 26, cel: 22 };     // diámetro de la esfera en pantalla, en píxeles, desde el que se lee
const SIGNO = 16;                      // un + o un − se reconocen más chicos
const HOLGURA = 1.03;                  // va un poco por delante de la esfera
// alto del símbolo respecto del radio: en los átomos chicos llena más la esfera, para que la letra no baje de 12 px
const alto = (px) => 1.3 + 0.4 * Math.min(1, Math.max(0, (80 - px) / 40));
const PLANO = new THREE.PlaneGeometry(1, 1);
const sinToque = () => {};

function crearSenas(app) {
  const grupo = new THREE.Group(); grupo.userData.derivado = true; app.scene.add(grupo);
  const mallas = new Map(); // símbolo y color de su letra → { malla, asp, capacidad, n }
  const _c = new THREE.Vector3(), _i = new THREE.Matrix4(), _m = new THREE.Matrix4(), _p = new THREE.Vector3(), campo = new THREE.Frustum(), bola = new THREE.Sphere();
  const ojo = new THREE.Vector3(), X = new THREE.Vector3(), Y = new THREE.Vector3(), Z = new THREE.Vector3();
  let factor = 1, minimo = 26, van = 0, tapadas = false;
  const letras = new Map(); // color de la esfera → estilo de su símbolo
  const estilo = (tono) => { let e = letras.get(tono); if (!e) letras.set(tono, e = { ...estiloSimbolo(tono), tam: 128, padding: 16 }); return e; };
  function malla(s, tono) {
    const e = estilo(tono), k = s + e.color;
    let q = mallas.get(k);
    if (!q) {
      const map = texTexto(s, e);
      q = { mat: new THREE.MeshBasicMaterial({ map, transparent: true, depthWrite: false, toneMapped: false }), asp: map.userData.aspecto, malla: null, capacidad: 0, n: 0 };
      mallas.set(k, q);
    }
    if (q.n >= q.capacidad) {
      const antes = q.malla; q.capacidad = Math.max(16, q.capacidad * 2);
      q.malla = new THREE.InstancedMesh(PLANO, q.mat, q.capacidad);
      Object.assign(q.malla, { frustumCulled: false, renderOrder: 4, raycast: sinToque, matrixAutoUpdate: false }); q.malla.userData.derivado = true;
      if (antes) { q.malla.instanceMatrix.array.set(antes.instanceMatrix.array); grupo.remove(antes); antes.dispose(); }
      grupo.add(q.malla);
    }
    return q;
  }
  // un símbolo al frente de la esfera de centro _c y radio r
  function poner(s, tono, r) {
    if (van >= TOPE) return;
    const d = _c.distanceTo(ojo);
    const px = 2 * r * factor / d; // diámetro en pantalla
    if (d <= r || px < (s === '+' || s === '−' ? SIGNO : minimo) || !campo.intersectsSphere(bola.set(_c, r))) return;
    const q = malla(s, tono), al = alto(px) * r * achicaSimbolo(d, r, HOLGURA), an = al * q.asp;
    _p.subVectors(ojo, _c).multiplyScalar(r * HOLGURA / d).add(_c);
    const a = q.malla.instanceMatrix.array, i = q.n++ * 16; van++;
    a[i] = X.x * an; a[i + 1] = X.y * an; a[i + 2] = X.z * an; a[i + 3] = 0;
    a[i + 4] = Y.x * al; a[i + 5] = Y.y * al; a[i + 6] = Y.z * al; a[i + 7] = 0;
    a[i + 8] = Z.x; a[i + 9] = Z.y; a[i + 10] = Z.z; a[i + 11] = 0;
    a[i + 12] = _p.x; a[i + 13] = _p.y; a[i + 14] = _p.z; a[i + 15] = 1;
  }
  const yaTiene = (o) => o.userData.conSimbolo || (o.userData.atomo && o.userData.atomo.lab && o.userData.atomo.lab.visible) || o.children.some((x) => x.isSprite && x.visible);
  function revisar(o) {
    if (!o.isMesh || o.userData.derivado || o.userData.cercana || !o.material || Array.isArray(o.material) || van >= TOPE) return;
    const g = o.geometry, juntos = g.userData.simbolos, s = juntos ? null : o.userData.sena || o.material.userData.elemento;
    if ((!s && !juntos) || o.material.opacity < 0.5 || yaTiene(o)) return;
    if (s && g.type !== 'SphereGeometry') return; // las varillas usan el mismo material
    if (!g.boundingSphere) g.computeBoundingSphere();
    const n = o.isInstancedMesh ? o.count : 1, tono = s && `#${o.material.color.getHexString()}`;
    for (let k = 0; k < n; k++) {
      if (o.isInstancedMesh) { o.getMatrixAt(k, _i); _m.multiplyMatrices(o.matrixWorld, _i); } else _m.copy(o.matrixWorld);
      const e = _m.elements, esc = Math.hypot(e[0], e[1], e[2]);
      if (!(esc > 0)) continue;
      if (s) { _c.set(e[12], e[13], e[14]); poner(s, tono, esc * g.boundingSphere.radius); continue; }
      g.userData.bolas.forEach((b, j) => { if (juntos[j]) { _c.set(b[0], b[1], b[2]).applyMatrix4(_m); poner(juntos[j], colorDe(juntos[j]), b[3] * esc); } });
    }
  }
  return {
    cuantos: () => van,
    /** «Interrogar»: el símbolo sobre el átomo es justo la respuesta */
    tapar(si) { if (si === tapadas) return; tapadas = si; grupo.visible = !si; app.despertar(); },
    sincronizar(renderer, camera) {
      const v = camera.view, parte = v && v.enabled ? v.height / v.fullHeight : 1; // una baldosa de la lámina: los mismos símbolos que en la pantalla
      factor = camera.projectionMatrix.elements[5] * parte * renderer.domElement.clientHeight / 2; // píxeles por unidad a distancia 1
      minimo = app.compacto && app.compacto() ? DESDE.cel : DESDE.pc;
      ojo.setFromMatrixPosition(camera.matrixWorld);
      X.setFromMatrixColumn(camera.matrixWorld, 0); Y.setFromMatrixColumn(camera.matrixWorld, 1); Z.setFromMatrixColumn(camera.matrixWorld, 2);
      campo.setFromProjectionMatrix(_m.multiplyMatrices(camera.projectionMatrix, camera.matrixWorldInverse));
      van = 0; for (const q of mallas.values()) q.n = 0;
      app.scene.traverseVisible(revisar);
      for (const q of mallas.values()) { q.malla.count = q.n; q.malla.visible = q.n > 0; q.malla.instanceMatrix.needsUpdate = true; }
    },
    vaciar() { for (const q of mallas.values()) { grupo.remove(q.malla); q.malla.dispose(); q.mat.dispose(); } mallas.clear(); letras.clear(); van = 0; },
  };
}

/* ---------- «Ver como lo ve una persona con daltonismo» ---------- */
let visto = '', donde = '';
export const vistaDaltonica = () => visto;
/** Un filtro sobre toda la página, para mostrar y conversar. Se apaga solo al cambiar de sección; no se guarda */
export function verComo(app, id) {
  visto = DALTONISMO[id] ? id : ''; donde = `${app.modoId}/${app.subId || ''}`;
  const raiz = document.documentElement;
  document.getElementById('filtroVista')?.remove();
  if (!visto) { raiz.style.removeProperty('filter'); return; }
  const f = (i) => DALTONISMO[visto].m.slice(i, i + 3).join(' ');
  document.body.insertAdjacentHTML('beforeend', `<svg id="filtroVista" width="0" height="0" style="position:absolute" aria-hidden="true"><filter id="fVista" color-interpolation-filters="linearRGB"><feColorMatrix values="${f(0)} 0 0 ${f(3)} 0 0 ${f(6)} 0 0 0 0 0 1 0"/></filter></svg>`);
  raiz.style.filter = 'url(#fVista)';
}
export const vistaLenta = SOFTWARE; // sin tarjeta de video el filtro puede ir lento: se avisa en Ajustes

/** El único lugar que cambia la paleta: los materiales compartidos, la barra de elementos y la sección, todo de una vez */
export function iniciarSenas(app) {
  const senas = crearSenas(app); app.senas = senas;
  let sacar = null;
  const encender = (si) => { if (si && !sacar) sacar = enCadaCuadro(app, senas); else if (!si && sacar) { sacar(); sacar = null; senas.vaciar(); } };
  cambiarPaleta(acceso().color); encender(acceso().color === 'senas');
  /** Los símbolos sobre los átomos solo mientras se dibuja una lámina en gris (lamina.js), sin cambiar lo que la persona eligió */
  senas.prestar = (si) => { if (acceso().color !== 'senas') encender(si); };
  (app.alEntrar = app.alEntrar || []).push(() => {
    senas.vaciar(); // se rehacen solas con lo que muestra la sección nueva
    if (visto && donde !== `${app.modoId}/${app.subId || ''}`) { verComo(app, ''); aviso('Los colores de la pantalla volvieron a verse como siempre.', 'info', 3000); }
  });
  alCambiarAcceso((p, antes) => {
    if (p.color === antes.color) return;
    encender(p.color === 'senas');
    // «Distinguibles» y «Con señas» usan los mismos colores: entre esos dos no hace falta rehacer la sección
    if ((p.color === 'siempre') !== (antes.color === 'siempre')) { cambiarPaleta(p.color); repintarHotbar(); if (app.modoId) app.irModo(app.modoId, app.subId); }
    app.despertar();
  });
}
