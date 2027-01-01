// Laboratorio libre: el espacio vacío para construir y estudiar
import * as THREE from 'three';
import { Mundo } from '../mundo.js';
import { h, aviso, seccion, parrafo, boton, notaEstado, destinoAvisos, interruptor, pestanasTeclado, escribiendo, formulaHTML } from '../ui.js';
import { paletaElementos, bibliotecaMoleculas, controlesVista, accionesMundo, agregarElemento, agregarMoleculaEnVista, lugarLibre, mostrarAgregados } from '../panel_lab.js';
import { mostrarFichaLab } from '../ficha_lab.js';
import { redIonica, redDiamante, redGrafito, redMetal } from '../redes.js';
import { buscadorArmar, queConstrui } from '../lab_herramientas.js';
import { ICONOS, NOMBRES } from '../interaccion.js';
import { vista } from './comun.js';
import { EL, colorDe, radioCov } from '../quimica.js';
import { activarHotbar, desactivarHotbar, marcar } from '../hotbar.js';
import { TACTIL } from '../dispositivo.js';
import { spriteTexto } from '../graficos.js';
import { leer, escribir, guardarComo, fechaArchivo } from '../almacen.js';
import { rotulo } from '../plataforma.js';
import { VER } from '../armado_calc.js';
import { MOLECULAS } from '../data/moleculas.js';

// Valida una construcción guardada (del autoguardado o de un archivo)
function valida(d) {
  if (!d || !Array.isArray(d.atomos) || !Array.isArray(d.enlaces)) return false;
  if (d.atomos.length > 2500) return false;
  const n = d.atomos.length;
  return d.atomos.every(a => a && EL[a.s] && Array.isArray(a.p) && a.p.length === 3 && a.p.every(Number.isFinite))
    && d.enlaces.every(e => Array.isArray(e) && e[0] >= 0 && e[0] < n && e[1] >= 0 && e[1] < n && e[0] !== e[1] && [1, 2, 3].includes(e[2]));
}
let ultimoGuardado = '', reloj = 0;
// Durante un desafío del laboratorio se trabaja en un espacio aparte, que no se guarda al cerrar la app:
// lo construido antes queda guardado tal cual y vuelve al salir del desafío
let enDesafio = false, guardadoDesafio = null;
// lo que había en el espacio antes de recorrer los momentos del Modo docente: vuelve al salir del modo o de la sección
let previo = null, conNombres = false;
// lo que la persona tenía armado, mientras mira lo que le compartieron en un enlace: no se toca, y vuelve al salir de la sección.
// Si cambió lo que le compartieron, al volver a entrar se recupera con «Deshacer»
let propio = null, cambiado = null;
function autoguardar() {
  if (!mundo || previo || propio) return; // lo que arma un momento de la clase o trae un enlace no reemplaza lo que ya estaba guardado
  if (enDesafio) { guardadoDesafio = mundo.serializar(); return; }
  const d = mundo.serializar();
  const txt = JSON.stringify(d);
  if (txt === ultimoGuardado) return;
  ultimoGuardado = txt;
  escribir('lab', d);
}
window.addEventListener('pagehide', autoguardar);
document.addEventListener('visibilitychange', () => { if (document.hidden) autoguardar(); });

// Las moléculas que eligió el profesor en un preset de clase: botones aparte, arriba de la biblioteca (que sigue completa)
function moleculasDeLaClase(app, mundo, alSel) {
  const ids = app.presetContenido ? app.presetContenido('libre') : [];
  const ms = ids.map((k) => MOLECULAS.find((m) => m.k === k)).filter(Boolean);
  if (!ms.length) return null;
  return seccion('Moléculas de la clase', h('div', { class: 'bib-grid pr-clase' }, ...ms.map((m) =>
    h('button', { class: 'bib-it', title: m.d, onclick: () => agregarMoleculaEnVista(app, mundo, m.k, alSel) }, h('b', { html: formulaHTML(m.f) }), h('span', {}, m.n)))));
}

// Guardar la construcción en un archivo .json (el botón de “Archivo” y el atajo ⌘S o Ctrl+S)
async function guardarConstruccion() {
  if (!mundo) return;
  if (!mundo.atomos.length) { aviso('El espacio está vacío: no hay nada que guardar.', 'info'); return; }
  const d = { app: 'Espacio Molecular 3D', formato: 1, ...mundo.serializar() };
  const r = await guardarComo(`Construcción ${fechaArchivo()}.em3d.json`, JSON.stringify(d), 'application/json', '.json', 'Construcción de Espacio Molecular 3D');
  if (r === 'dialogo') aviso('Construcción guardada.', 'ok', 2400);
  else if (r === 'descarga') aviso('Construcción guardada en la carpeta Descargas.', 'ok', 2600);
}

function seccionArchivo(app, alSel) {
  const entrada = h('input', { type: 'file', accept: '.json,application/json', hidden: true });
  entrada.addEventListener('change', () => {
    const f = entrada.files && entrada.files[0];
    entrada.value = '';
    if (!f) return;
    const lector = new FileReader();
    lector.onload = () => {
      let d = null;
      try { d = JSON.parse(String(lector.result)); } catch (_) { d = null; }
      if (!valida(d)) { aviso('Ese archivo no es una construcción de Espacio Molecular 3D.', 'alerta'); return; }
      mundo.guardar();
      mundo.cargar(d);
      app.ficha.ocultar();
      app.encuadrar(mundo.caja());
      aviso(`Se abrió “${f.name.replace(/\.json$/i, '').replace(/\.em3d$/i, '')}”. Puede deshacer con ${rotulo('deshacer')}.`, 'ok');
    };
    lector.readAsText(f);
  });
  return seccion('Archivo',
    h('div', { class: 'acciones' },
      boton('Guardar construcción…', guardarConstruccion, 'primario', `Guarda lo que hay en el espacio en un archivo para abrirlo después o en otro computador (${rotulo('guardar')})`),
      boton('Abrir construcción…', () => entrada.click(), '', 'Abre un archivo guardado antes'),
      boton('Guardar imagen', () => app.capturar('Laboratorio libre'), '', 'Guarda una imagen PNG de la vista actual'),
      entrada),
    parrafo('Lo que construye se guarda solo en este computador y vuelve a aparecer al abrir la aplicación. Para llevarlo a otro computador o a un pendrive, use “Guardar construcción”. Para mandarlo a un celular, <b>Compartir esta vista</b> hace un código QR.', 'suave'));
}

let mundo = null;
let guardado = null;
let filaCentro = null;

/* ---------- colocar con la barra rápida: vista previa bajo el cursor y clic para soltar ---------- */
let esperaDedo = false, appL = null, coloc = null, ultimo = null, ultimoEsp = null, alSelL = null;
const rayL = new THREE.Raycaster(), vL = new THREE.Vector2();
function planoL(e) {
  const r = appL.renderer.domElement.getBoundingClientRect();
  vL.set(((e.clientX - r.left) / r.width) * 2 - 1, -((e.clientY - r.top) / r.height) * 2 + 1);
  rayL.setFromCamera(vL, appL.camera);
  const n = new THREE.Vector3(); appL.camera.getWorldDirection(n);
  const p = new THREE.Vector3();
  return rayL.ray.intersectPlane(new THREE.Plane().setFromNormalAndCoplanarPoint(n, appL.controls.target), p) ? p : null;
}
const enLienzo = (e) => document.elementFromPoint(e.clientX, e.clientY) === appL.renderer.domElement;
function cercanoParaUnir(p, s) {
  // el átomo más cercano que podría unirse al nuevo (para unirlos al soltar)
  let mejor = null, dm = Infinity;
  for (const a of mundo.atomos) {
    const d = a.p.distanceTo(p);
    if (d < 2.4 && d < dm && mundo.puedeEnlazar(a, { s, enl: [], q: 0, p }).ok) { dm = d; mejor = a; }
  }
  return mejor;
}
function empezarColocarLab(s, modo = 'clic') {
  terminarColocarLab(false);
  const g = new THREE.Group();
  const esf = new THREE.Mesh(new THREE.SphereGeometry(1, 24, 16), new THREE.MeshStandardMaterial({ color: colorDe(s), transparent: true, opacity: 0.4, depthWrite: false }));
  esf.scale.setScalar(0.2 + 0.42 * radioCov(s));
  const t = spriteTexto(`${s} · ${TACTIL ? 'toque para soltar' : 'clic para soltar'}`, 0.32, { color: '#1E5AA8', fondo: 'rgba(255,255,255,0.92)', borde: '#9DB8E8', tam: 44, peso: 900, padding: 14, depthTest: false, orden: 20 });
  t.position.y = 0.9;
  g.add(esf, t); g.visible = false;
  appL.scene.add(g);
  coloc = { s, g, esf, modo };
  // bajo el cursor; si el cursor está fuera del espacio, la vista previa aparece al centro y lo sigue apenas entre
  let p = ultimo && enLienzo(ultimo) ? planoL(ultimo) : null;
  if (!p && modo === 'clic') p = (ultimoEsp && planoL(ultimoEsp)) || appL.controls.target.clone();
  if (p) { g.position.copy(p); g.visible = true; }
  aviso(modo === 'arrastre'
    ? `Suelte el ${EL[s].n.toLowerCase()} donde quiera dentro del espacio. Si lo suelta junto a un átomo con electrones sin pareja, se unen.`
    : TACTIL ? `Toque el espacio donde quiera dejar el ${EL[s].n.toLowerCase()}. Si lo deja junto a un átomo con electrones sin pareja, se unen.`
      : `Mueva el ${EL[s].n.toLowerCase()} y haga clic donde quiera soltarlo. Si lo suelta junto a un átomo con electrones sin pareja, se unen. Esc cancela.`, 'info');
}
function terminarColocarLab(desmarcar = true) {
  if (coloc) { appL.scene.remove(coloc.g); coloc.esf.geometry.dispose(); coloc.esf.material.dispose(); coloc.g.children[1].material.dispose(); coloc = null; }
  if (desmarcar) marcar(-1);
}
function movL(e) {
  ultimo = { clientX: e.clientX, clientY: e.clientY };
  const enEsp = enLienzo(e);
  if (enEsp) ultimoEsp = ultimo;
  if (!coloc) return;
  const p = enEsp ? planoL(e) : null;
  if (p) { coloc.g.position.copy(p); coloc.g.visible = true; } else if (coloc.modo === 'arrastre') coloc.g.visible = false;
}
function bajarL(e) {
  esperaDedo = false;
  if (!coloc || appL.pizarra.activa || appL.toque.reenvia || e.button > 0 || !enLienzo(e)) return;
  // con el dedo se coloca al levantarlo, y solo si fue un toque: antes de poner el átomo se puede girar o acercar la vista
  if (e.pointerType === 'touch') { esperaDedo = appL.toque.dedos() === 1; return; }
  const p = planoL(e); if (!p) return;
  e.stopPropagation(); e.preventDefault();
  colocarEn(p);
}
// arrastre desde la barra rápida o la tabla: al soltar en el espacio se coloca; en una casilla solo se guarda ahí
function soltarL(e) {
  if (esperaDedo && coloc && e.pointerType === 'touch') {
    esperaDedo = false;
    const p = appL.toque.corto() && enLienzo(e) ? planoL(e) : null;
    if (p) { appL.toque.usar(); colocarEn(p); }
    return;
  }
  if (!coloc || coloc.modo !== 'arrastre') return;
  const sobre = document.elementFromPoint(e.clientX, e.clientY);
  if (sobre && sobre.closest && sobre.closest('#hotbar')) { terminarColocarLab(); return; }
  const p = enLienzo(e) ? planoL(e) : null;
  if (p) { e.stopPropagation(); e.preventDefault(); colocarEn(p); return; }
  coloc.modo = 'clic';
  aviso(TACTIL ? `Toque el espacio para dejar el ${EL[coloc.s].n.toLowerCase()}.` : `Haga clic en el espacio para soltar el ${EL[coloc.s].n.toLowerCase()}. Esc cancela.`, 'info');
}
function colocarEn(p) {
  const s = coloc.s;
  terminarColocarLab();
  mundo.guardar();
  const vecino = cercanoParaUnir(p, s);
  const a = mundo.agregarAtomo(s, p);
  if (vecino) {
    const r = mundo.enlazar(vecino, a, { guardar: false, colocar: true });
    if (r && r.msg) aviso(r.msg, r.ok ? 'ok' : 'alerta');
  } else aviso(`Se colocó un átomo de ${EL[s].n.toLowerCase()}.`, 'ok');
  mundo.seleccionar(a); if (alSelL) alSelL(a);
}
function cancelL() {
  if (!coloc || coloc.modo !== 'arrastre') return;
  coloc.modo = 'clic';
  aviso(`Toque el espacio donde quiera dejar el ${EL[coloc.s].n.toLowerCase()}.`, 'info');
}
function teclaL(e) {
  if (escribiendo(e)) return;
  if (e.key === 'Escape' && coloc) { terminarColocarLab(); aviso('Se canceló la colocación.', 'info'); e.stopPropagation(); }
}


export const libre = {
  entrar(app) {
    mundo = new Mundo(app, { rep: app.extra.rep || 'kit' });
    app.extra.mundoLab = mundo;
    const alSel = (a) => mostrarFichaLab(app, mundo, a);
    app.ficha.quieta = true; // tocar un átomo no mueve la vista
    appL = app; alSelL = alSel;
    app.inmersiva = true;
    activarHotbar({
      alElegir: (s) => empezarColocarLab(s, 'clic'),
      alArrastrar: (s) => { if (!coloc || coloc.s !== s || coloc.modo !== 'arrastre') empezarColocarLab(s, 'arrastre'); },
      alCancelar: cancelL,
    });
    window.addEventListener('pointermove', movL, true);
    window.addEventListener('pointerdown', bajarL, true);
    window.addEventListener('pointerup', soltarL, true);
    window.addEventListener('keydown', teclaL, true);
    enDesafio = !!app.extra.labDesafio;
    if (app.extra.labDesafioNuevo) { guardadoDesafio = null; app.extra.labDesafioNuevo = false; }
    if (app.extra.labBorrado) { guardado = null; app.extra.labBorrado = false; }
    else if (!guardado) { const g = leer('lab', null); if (valida(g) && g.atomos.length) guardado = g; }
    let cargado = false, vacio = false;
    if (enDesafio) {
      // el desafío parte con el laboratorio limpio (o con lo que se llevaba hecho en este mismo desafío)
      if (guardadoDesafio && valida(guardadoDesafio) && guardadoDesafio.atomos.length) { try { mundo.cargar(guardadoDesafio); } catch (_) { mundo.limpiar(); } }
      vacio = !mundo.atomos.length;
      cargado = true;
      setTimeout(() => aviso('Laboratorio limpio para el desafío. Lo que tenía construido quedó guardado y vuelve cuando sale del desafío.', 'info', 6000), 300);
    } else if (guardado) { try { mundo.cargar(guardado); cargado = true; } catch (_) { mundo.limpiar(); } }
    if (!cargado) {
      mundo.agregarMolecula('h2o', new THREE.Vector3(-3.2, 0.4, 0));
      mundo.agregarMolecula('co2', new THREE.Vector3(0.6, -0.8, 1));
      mundo.agregarMolecula('ch4', new THREE.Vector3(4.2, 0.6, -0.5));
      mundo.agregarAtomo('Na', new THREE.Vector3(-1.4, 2.6, -1));
      mundo.agregarAtomo('Cl', new THREE.Vector3(1.4, 2.8, -1.2));
      mundo.agregarAtomo('O', new THREE.Vector3(-4.6, -2.6, 0.5));
      mundo.agregarAtomo('C', new THREE.Vector3(2.4, -3.2, 0.2));
    }
    mundo.historial = []; mundo.futuro = [];
    let dePartida = !cargado; // la escena de ejemplo no es de nadie: no hay nada que cuidar
    if (cambiado && !enDesafio) {
      const c = cambiado; cambiado = null; mundo.historial.push(c);
      setTimeout(() => { if (mundo && mundo.historial[0] === c) aviso(`Volvió lo que usted tenía armado. Con ${rotulo('deshacer')} recupera lo que cambió en lo que le compartieron.`, 'info', 6000); }, 300);
    }
    app.alGuardar = guardarConstruccion; // ⌘S o Ctrl+S
    app.interaccion.activar(mundo, { alSeleccionar: alSel });
    app.interaccion.cede = () => !!coloc; // con un átomo por colocar, el dedo sobre otro no lo toma
    const irA = app.extra.irA;
    if (irA) { app.extra.irA = null; setTimeout(() => { if (mundo) irA(mundo, alSel); }, 30); } // si alcanzó a salir del laboratorio, no hay dónde ponerla

    const redes = [
      ['Cloruro de sodio', () => { mundo.guardar(); const i0 = mundo.atomos.length; redIonica(mundo, lugarLibre(app, mundo, 4, 4), 'Na', 'Cl', 1, 3); mundo.setRep('compacto'); app.extra.rep = 'compacto'; mostrarAgregados(app, mundo, i0); aviso('Red iónica de NaCl: cada ion queda rodeado por 6 iones de carga opuesta.', 'ok'); }, 'Red iónica'],
      ['Óxido de magnesio', () => { mundo.guardar(); const i0 = mundo.atomos.length; redIonica(mundo, lugarLibre(app, mundo, 4, 4), 'Mg', 'O', 2, 3); mostrarAgregados(app, mundo, i0); aviso('Red iónica de MgO, con iones Mg²⁺ y O²⁻.', 'ok'); }, 'Red iónica'],
      ['Diamante', () => { mundo.guardar(); const i0 = mundo.atomos.length; redDiamante(mundo, lugarLibre(app, mundo, 4, 4), 2); mostrarAgregados(app, mundo, i0); aviso('Diamante: cada carbono forma 4 enlaces covalentes en forma de tetraedro.', 'ok'); }, 'Red covalente'],
      ['Grafito', () => { mundo.guardar(); const i0 = mundo.atomos.length; redGrafito(mundo, lugarLibre(app, mundo, 5, 5)); mostrarAgregados(app, mundo, i0); aviso('Grafito: capas de hexágonos de carbono que se deslizan entre sí.', 'ok'); }, 'Red covalente en capas'],
      ['Cobre', () => { mundo.guardar(); const i0 = mundo.atomos.length; redMetal(mundo, lugarLibre(app, mundo, 4, 4), 'Cu', 'fcc', 2); mostrarAgregados(app, mundo, i0); aviso('Red metálica de cobre (cúbica centrada en las caras).', 'ok'); }, 'Red metálica'],
    ];

    // data-armado: controles que «Compartir» no anota uno por uno, porque lo que cambian en la escena ya viaja con lo armado
    const tabs = h('div', { class: 'tabs', 'data-armado': '', role: 'tablist', 'aria-label': 'Herramientas del laboratorio' });
    const cuerpo = h('div', { class: 'tab-cuerpo', 'data-armado': '', id: 'lib-cuerpo', role: 'tabpanel' });
    const vistas = {
      elementos: () => [
        parrafo('Toque un elemento para dejarlo en el espacio. Si antes tocó un átomo con electrones sin pareja, el nuevo se une a él.'),
        paletaElementos((s) => agregarElemento(app, mundo, s, alSel)),
        parrafo('Consejo: toque un carbono y luego cuatro veces el H para armar metano.', 'suave'),
      ],
      moleculas: () => [parrafo('Moléculas listas para estudiar. Aparecen cerca del centro de la vista.'), moleculasDeLaClase(app, mundo, alSel), bibliotecaMoleculas((k) => agregarMoleculaEnVista(app, mundo, k, alSel), undefined, redes)].filter(Boolean),
      vista: () => [controlesVista(app, mundo, { auto: false })],
      acciones: () => [accionesMundo(app, mundo, alSel), seccionArchivo(app, alSel)],
    };
    const poner = (k) => {
      tabs.querySelectorAll('button').forEach(b => b.setAttribute('aria-selected', String(b.dataset.k === k)));
      cuerpo.innerHTML = ''; cuerpo.append(...vistas[k]());
    };
    [['elementos', 'Elementos'], ['moleculas', 'Moléculas'], ['vista', 'Vista'], ['acciones', 'Acciones']].forEach(([k, t]) => {
      const b = h('button', { role: 'tab', 'aria-selected': 'false', onclick: () => poner(k) }, t);
      b.dataset.k = k; tabs.append(b);
    });
    pestanasTeclado(tabs, 'lib-cuerpo');
    const nota = notaEstado();
    app.panel.append(nota, tabs, cuerpo);
    // interruptor de geometría a la vista (no escondido en un panel): activo cada vez que se entra
    mundo.setVer('auto', true);
    const geoTxt = h('small', {});
    const ponerGeoTxt = (v) => { geoTxt.textContent = v ? 'Los átomos se ordenan según la repulsión de sus pares de electrones (TRPEV).' : 'Geometría libre: los átomos quedan donde usted los deje, por ejemplo en línea recta.'; };
    const geoSw = interruptor('Geometría real', true, (v) => { mundo.setVer('auto', v); ponerGeoTxt(v); geoCaja.classList.toggle('apagada', !v); aviso(v ? 'Geometría real activada: cada molécula toma su forma (angular, trigonal, tetraédrica…).' : 'Geometría libre: los átomos ya no se reacomodan solos.', 'info'); }, 'Activa o desactiva el orden automático de los átomos');
    const geoCaja = h('div', { class: 'geo-flotante', 'data-armado': '', role: 'group', 'aria-label': 'Geometría de las moléculas' }, geoSw, geoTxt);
    ponerGeoTxt(true);
    // arriba al centro: buscador que arma la molécula, "¿Qué construí?" y el interruptor de geometría
    // (durante un desafío no se muestra el buscador: armaría la respuesta)
    filaCentro = h('div', { class: 'fila-centro lab-fila', 'data-reserva': '' },
      enDesafio ? null : buscadorArmar((x) => {
        if (x.armar) { x.armar(); return; }
        const nuevos = agregarMoleculaEnVista(app, mundo, x.k, alSel);
        mostrarAgregados(app, mundo, mundo.atomos.length - nuevos.length); // ya con la ficha abierta: que no quede detrás
        aviso(`Se armó ${x.n.toLowerCase()}.`, 'ok', 2400);
      }, redes),
      boton('¿Qué construí?', () => queConstrui(app, mundo), 'btn-centro', 'Nombre, fórmula y tipo de enlace de la pieza tocada'),
      geoCaja);
    app.centro.append(filaCentro);
    destinoAvisos(nota);
    poner('elementos');
    const geometria = (v) => { mundo.setVer('auto', v); geoSw.poner(v); ponerGeoTxt(v); geoCaja.classList.toggle('apagada', !v); };
    Object.assign(app.ganchos, {
      // cada momento arma lo suyo desde cero: el agua, o un carbono con cuatro hidrógenos en cruz que toman su forma real
      momento: (k) => {
        if (!previo) { autoguardar(); previo = mundo.serializar(); conNombres = mundo.ver.nombres; }
        terminarColocarLab(); app.ficha.ocultar();
        mundo.limpiar(); mundo.setVer('nombres', k === 3);
        if (k === 1) { geometria(true); mundo.agregarMolecula('h2o', new THREE.Vector3()); } else {
          geometria(false);
          const c = mundo.agregarAtomo('C', new THREE.Vector3());
          for (const [x, y, z] of [[1.1, 0, 0.12], [0, 1.1, -0.12], [-1.1, 0, 0.12], [0, -1.1, -0.12]]) mundo.enlazar(c, mundo.agregarAtomo('H', new THREE.Vector3(x, y, z)), { guardar: false, colocar: false });
          geometria(true);
          if (k === 3) { for (let g = 0; g < 400; g++) mundo.actualizar(1 / 60); mundo.seleccionar(c); queConstrui(app, mundo); }
        }
        app.encuadrar(mundo.caja(), new THREE.Vector3(0.15, 0.22, 1), 1);
      },
      // deshacer todavía recupera lo que se armó en la clase
      dejar: () => { if (!previo) return; mundo.guardar(); mundo.setVer('nombres', conNombres); mundo.cargar(previo); previo = null; app.ficha.ocultar(); app.encuadrar(mundo.caja(), new THREE.Vector3(0.15, 0.22, 1)); },
    });
    // lo que hay en el espacio, para el enlace y el QR de «Compartir» (estado_escena.js)
    app.ganchos.armado = {
      leer() {
        if (!mundo.atomos.length) return null;
        mundo.compDe(mundo.atomos[0]); // deja al día las moléculas
        const { atomos, enlaces } = mundo.serializar(), seMueve = (c) => mundo.ver.auto && !c.dormido && !c.fijo && c.atomos.length > 1;
        return { atomos: mundo.atomos.map((a, i) => ({ s: a.s, p: a.p.toArray(), qx: atomos[i].qx, f: atomos[i].f, m: seMueve(a.comp) ? 1 : 0 })), enlaces, rep: mundo.rep, ver: { ...mundo.ver } };
      },
      lejos: () => app.lejosDe(mundo.caja()),
      prestado: () => !!propio,
      poner(d) {
        if (!propio && !dePartida && mundo.atomos.length) propio = mundo.serializar();
        dePartida = false;
        terminarColocarLab(); app.ficha.ocultar(); mundo.limpiar();
        mundo.rep = d.rep; for (const k of VER) if (k !== 'auto') mundo.setVer(k, d.ver[k]);
        geometria(d.ver.auto);
        mundo.cargar(d);
        d.atomos.forEach((a, i) => { if (a.m) mundo.atomos[i].comp.dormido = false; }); // lo que se estaba acomodando, termina de hacerlo
        mundo.historial = []; mundo.futuro = [];
        if (!propio) app.extra.rep = d.rep;
        app.encuadrar(mundo.caja(), new THREE.Vector3(0.15, 0.22, 1));
      },
    };
    const herramientas = app.interaccion.barraHerramientas(); herramientas.dataset.armado = '';
    app.barra.append(herramientas);
    // en el celular la escena queda libre: elementos, herramientas y geometría esperan en la hoja «Átomos», y «¿Qué construí?» es «Info»
    app.atomos.poner({
      titulo: enDesafio ? 'Átomos y herramientas' : 'Armar moléculas', piezas: [[herramientas, app.barra], [geoCaja, filaCentro]],
      herramienta: () => (app.interaccion.herr === 'mover' ? null : { nombre: NOMBRES[app.interaccion.herr], html: ICONOS[app.interaccion.herr] }),
      info: { titulo: '¿Qué construí?', alTocar: () => (document.getElementById('ficha').hidden ? queConstrui(app, mundo) : app.ficha.ocultar()) },
    });
    ultimoGuardado = JSON.stringify(mundo.serializar()); reloj = 0;
    if (!cargado || vacio) vista(app, new THREE.Vector3(0, 0, 0), 17, new THREE.Vector3(0.15, 0.22, 1));
    else if (!irA) app.encuadrar(mundo.caja(), new THREE.Vector3(0.15, 0.22, 1));
  },
  salir(app) {
    terminarColocarLab(); app.interaccion.cede = null;
    app.atomos.quitar(); desactivarHotbar(); app.inmersiva = false; app.ficha.quieta = false;
    window.removeEventListener('pointermove', movL, true);
    window.removeEventListener('pointerdown', bajarL, true);
    window.removeEventListener('pointerup', soltarL, true);
    window.removeEventListener('keydown', teclaL, true);
    app.alGuardar = null;
    if (filaCentro) { filaCentro.remove(); filaCentro = null; }
    if (propio) {
      if (mundo.historial.length && !enDesafio) cambiado = previo || mundo.serializar();
      if (enDesafio) guardadoDesafio = propio; else guardado = propio;
      propio = previo = null;
    } else if (previo) { if (enDesafio) guardadoDesafio = previo; else guardado = previo; previo = null; }
    else if (enDesafio) guardadoDesafio = mundo.serializar(); // solo en memoria: no se guarda al cerrar
    else { autoguardar(); guardado = mundo.serializar(); }
    mundo.destruir();
    mundo = null;
  },
  actualizar(app, dt) {
    if (!mundo) return;
    mundo.actualizar(dt);
    reloj += dt;
    if (reloj > 4) { reloj = 0; autoguardar(); }
  },
  caja() { return mundo ? mundo.caja() : null; },
};
