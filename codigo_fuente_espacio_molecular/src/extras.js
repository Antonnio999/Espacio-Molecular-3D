// Pantalla de inicio, ajustes, modo presentación y capturas
import { h, aviso, segmentado, interruptor, boton } from './ui.js';
import { leer, escribir, borrar, guardarComo, fechaArchivo } from './almacen.js';
import { ajustesTeclas } from './controles.js';
import { TEMAS, TEMA3D } from './temas.js';
import { ponerTema3D } from './graficos.js';
import logoUOH from './img/logo_uoh.png'; // logo oficial de la Universidad de O'Higgins (va dentro de la app)

export const VERSION = '1.0';
export const AUTORIA = 'Espacio Molecular 3D · © 2026 Sebastián Ramírez · Todos los derechos reservados';
// ¿Se abrió desde Espacio Molecular 3D.exe? (el lanzador agrega ?exe=1)
export const EN_EXE = /[?&]exe=1/.test(location.search);
export function cerrarApp() {
  window.close();
  setTimeout(() => aviso('Para cerrar la aplicación, apriete <b>Alt + F4</b>.', 'info', 4000), 400);
}
const AJ_DEF = { calidad: 'alta', escala: 'normal', polvo: true, piso: false, directo: false, tema: 'claro' };

export function cargarAjustes() { return { ...AJ_DEF, ...(leer('ajustes', {}) || {}) }; }
export function guardarAjustes(app) { escribir('ajustes', app.ajustes); }

// Cambia la paleta de colores de toda la aplicación (paneles, fondo y etiquetas 3D)
export function aplicarTema(app, id, reconstruir) {
  const t = TEMAS.find(x => x.id === id) ? id : 'claro';
  if (t === 'claro') delete document.documentElement.dataset.tema; else document.documentElement.dataset.tema = t;
  ponerTema3D(t, TEMA3D[t]);
  if (app.polvo) app.polvo.material.opacity = t === 'contraste' ? 0.25 : 0.55;
  if (reconstruir && app.modoId) app.irModo(app.modoId, app.subId); // las etiquetas 3D se vuelven a dibujar con la nueva paleta
}
export function selectorTemas(app, compacto, alCambiar) {
  const cont = h('div', { class: compacto ? 'pt-temas' : 'temas', role: 'group', 'aria-label': 'Paleta de colores' });
  const nombre = h('b', { class: 'pt-tema-n' }, (TEMAS.find(t => t.id === app.ajustes.tema) || TEMAS[0]).nombre);
  if (compacto) cont.append(h('small', {}, 'Colores:'), nombre);
  const botones = TEMAS.map(t => {
    const mues = t.muestra.map(c => h('span', { style: { background: c } }));
    const b = compacto
      ? h('button', { class: 'tema-p', title: `${t.nombre}: ${t.uso}`, 'aria-label': t.nombre, 'aria-pressed': String(app.ajustes.tema === t.id) }, ...mues)
      : h('button', { class: 'tema-b', 'aria-pressed': String(app.ajustes.tema === t.id) }, h('span', { class: 'tema-mues' }, ...mues), h('b', {}, t.nombre), h('small', {}, t.uso));
    b.addEventListener('click', () => {
      app.ajustes.tema = t.id; guardarAjustes(app);
      botones.forEach(x => x.setAttribute('aria-pressed', String(x === b)));
      nombre.textContent = t.nombre;
      aplicarTema(app, t.id, true);
      if (alCambiar) alCambiar(t);
    });
    return b;
  });
  cont.append(...botones);
  return cont;
}

export function aplicarAjustes(app) {
  const a = app.ajustes;
  const dpr = window.devicePixelRatio || 1;
  app.renderer.setPixelRatio(a.calidad === 'alta' ? Math.min(dpr, 2) : a.calidad === 'media' ? Math.min(dpr, 1.25) : 1);
  app.polvo.visible = a.polvo;
  app.raiz.classList.toggle('grande', a.escala === 'grande');
  app.ajustar();
}

/* ---------- captura de imagen ---------- */
export async function capturar(app, nombre) {
  const r = app.renderer;
  const fondo = getComputedStyle(document.documentElement).getPropertyValue('--fondo').trim() || '#FFFFFF';
  r.setClearColor(fondo, 1);
  r.render(app.scene, app.camera);
  const lienzo = document.createElement('canvas');
  lienzo.width = r.domElement.width; lienzo.height = r.domElement.height;
  const cx = lienzo.getContext('2d');
  cx.drawImage(r.domElement, 0, 0);
  r.setClearColor(0x000000, 0);
  const t = Math.max(11, Math.round(lienzo.height * 0.014));
  cx.font = `700 ${t}px Nunito, sans-serif`; cx.textAlign = 'right'; cx.textBaseline = 'bottom';
  cx.fillStyle = 'rgba(23, 32, 46, 0.45)';
  cx.fillText(AUTORIA, lienzo.width - t, lienzo.height - t * 0.8);
  const pedido = new Promise((ok) => lienzo.toBlob(ok, 'image/png'));
  const blob = await pedido;
  if (!blob) { aviso('No se pudo crear la imagen.', 'alerta'); return; }
  const res = await guardarComo(`${nombre || 'Espacio Molecular 3D'} ${fechaArchivo()}.png`, blob, 'image/png', '.png', 'Imagen PNG');
  if (res === 'dialogo') aviso('Imagen guardada.', 'ok', 2400);
  else if (res === 'descarga') aviso('Imagen guardada en la carpeta Descargas.', 'ok', 2600);
}

/* ---------- modo presentación ---------- */
export function presentar(app, v) {
  const on = v === undefined ? !app.raiz.classList.contains('presentar') : v;
  app.raiz.classList.toggle('presentar', on);
  document.getElementById('salirPres').hidden = !on;
  setTimeout(() => app.ajustar(), 30);
}

/* ---------- ajustes ---------- */
export function abrirAjustes(app) {
  const caja = document.getElementById('ajustesCuerpo');
  caja.innerHTML = '';
  const a = app.ajustes;
  const cambiar = (k, v) => { a[k] = v; guardarAjustes(app); aplicarAjustes(app); };
  caja.append(
    h('h3', {}, 'Paleta de colores'),
    h('p', { class: 'ptxt suave' }, 'Elija la que mejor se vea en su sala. Cambia el fondo, los paneles, las letras y las etiquetas del espacio 3D.'),
    selectorTemas(app, false),
    h('h3', {}, 'Calidad gráfica'),
    segmentado([['alta', 'Alta'], ['media', 'Media'], ['baja', 'Baja']], a.calidad, (v) => cambiar('calidad', v)),
    h('p', { class: 'ptxt suave' }, 'Si el computador o el proyector andan lentos, baje la calidad.'),
    h('h3', {}, 'Tamaño de los menús'),
    segmentado([['normal', 'Normal'], ['grande', 'Grande (para proyectar)']], a.escala, (v) => cambiar('escala', v)),
    h('h3', {}, 'Al abrir la aplicación'),
    h('div', { class: 'interrs' },
      interruptor('Entrar directo al último modo usado', a.directo, (v) => cambiar('directo', v)),
      interruptor('Mostrar un piso con sombras', a.piso, (v) => { cambiar('piso', v); app.ponerPiso(v); }),
      interruptor('Partículas de fondo (dan profundidad al espacio)', a.polvo, (v) => cambiar('polvo', v))),
    h('h3', {}, 'Teclas para moverse y barra rápida'),
    h('p', { class: 'ptxt suave' }, 'Se usan en el Laboratorio libre y en Formación de enlaces. Toque una tecla para cambiarla.'),
    ajustesTeclas(app, () => guardarAjustes(app)),
    h('h3', {}, 'Datos guardados en este computador'),
    h('div', { class: 'acciones' },
      boton('Borrar lo construido en el laboratorio', function () { borrar('lab'); app.extra.labBorrado = true; this.textContent = '✓ Se borró lo construido en el laboratorio'; }),
      boton('Borrar el progreso de los desafíos', function () { borrar('desafios'); this.textContent = '✓ Se borró el progreso de los desafíos'; })),
    h('p', { class: 'ptxt suave' }, `Espacio Molecular 3D · versión ${VERSION}. Funciona sin internet. Lo construido y los ajustes se guardan solo en este computador.`),
    h('p', { class: 'ptxt suave' }, '© 2026 Sebastián Ramírez. Todos los derechos reservados. Prohibida su reproducción, distribución o modificación sin autorización del autor.'),
  );
  document.getElementById('ajustes').hidden = false;
}

/* ---------- pantalla de inicio ---------- */
export function construirPortada(app, MODOS, GRUPOS) {
  const p = document.getElementById('portada');
  const ult = leer('ultimo', null);
  const defUlt = ult && MODOS.find(m => m.id === ult.id && m.grupo !== 'oculto');
  const subUlt = defUlt && defUlt.subs ? defUlt.subs.find(s => s.id === ult.sub) : null;
  p.innerHTML = '';
  const tarjetas = MODOS.filter(m => m.grupo !== 'oculto' && m.id !== 'libre').map(m => {
    const g = GRUPOS.find(x => x.id === m.grupo);
    const tema = g ? (g.nombre.match(/^Tema \d/) || [g.id === 'exp' ? 'Experimentos' : 'Práctica'])[0] : '';
    return h('button', { class: 'tarjeta', onclick: () => app.irModo(m.id) },
      h('span', { class: 'tj-ico', html: m.icono }),
      h('span', { class: 'tj-txt' }, h('small', {}, tema), h('b', {}, m.nombre), h('span', {}, m.desc)));
  });
  p.append(
    h('div', { class: 'pt-caja' },
      h('div', { class: 'pt-marca' },
        h('div', { class: 'pt-logo', html: '<svg aria-hidden="true" xmlns="http://www.w3.org/2000/svg" viewBox="0 0 256 256"><defs><linearGradient id="emF" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#3D85FF"/><stop offset="1" stop-color="#1443B0"/></linearGradient><radialGradient id="emO" cx="0.36" cy="0.3" r="0.78"><stop offset="0" stop-color="#FF9A8F"/><stop offset="0.5" stop-color="#E8402F"/><stop offset="1" stop-color="#A11A15"/></radialGradient><radialGradient id="emH" cx="0.36" cy="0.3" r="0.8"><stop offset="0" stop-color="#FFFFFF"/><stop offset="0.6" stop-color="#EDF1F7"/><stop offset="1" stop-color="#AEB9CB"/></radialGradient></defs><rect x="6" y="6" width="244" height="244" rx="58" fill="url(#emF)"/><path d="M64 14h128a52 52 0 0 1 52 52v10C190 52 66 52 12 76V66a52 52 0 0 1 52-52z" fill="#FFFFFF" opacity="0.09"/><ellipse cx="128" cy="214" rx="84" ry="12" fill="#0B2C7A" opacity="0.35"/><g stroke="#DCE5F5" stroke-width="20" stroke-linecap="round"><line x1="128" y1="112" x2="58" y2="170"/><line x1="128" y1="112" x2="198" y2="170"/></g><circle cx="128" cy="108" r="54" fill="url(#emO)"/><circle cx="56" cy="172" r="33" fill="url(#emH)"/><circle cx="200" cy="172" r="33" fill="url(#emH)"/></svg>' }),
        h('div', {}, h('h1', {}, 'Espacio Molecular ', h('span', {}, '3D')), h('p', {}, 'Simulador de química · Ciencias Naturales 8.° básico'))),
      h('div', { class: 'pt-acc' },
        h('button', { class: 'pt-lab', onclick: () => app.irModo('libre') },
          h('b', {}, 'Laboratorio libre'), h('span', {}, 'Un espacio vacío para construir átomos y moléculas')),
        defUlt ? h('button', { class: 'pt-cont', onclick: () => app.irModo(defUlt.id, ult.sub) },
          h('small', {}, 'Continuar'), h('b', {}, subUlt ? `${defUlt.nombre} · ${subUlt.nombre}` : defUlt.nombre), h('span', {}, 'Enter')) : null),
      h('div', { class: 'pt-tarjetas' }, ...tarjetas),
      h('div', { class: 'pt-pie' },
        boton('Guía para el docente', () => { document.getElementById('guia').hidden = false; }),
        boton('Cómo se usa', () => { document.getElementById('ayuda').hidden = false; }),
        boton('Ajustes', () => abrirAjustes(app)),
        interruptor('Al abrir, entrar directo al último modo', app.ajustes.directo, (v) => { app.ajustes.directo = v; guardarAjustes(app); }),
        selectorTemas(app, true),
        EN_EXE ? boton('Cerrar la aplicación', cerrarApp, 'pt-salir') : null)),
  );
  const logo = h('img', { class: 'pt-inst', src: logoUOH, alt: "Universidad de O'Higgins", draggable: 'false' });
  logo.addEventListener('error', () => { logo.hidden = true; }); // si el archivo del logo no está, no se muestra nada
  p.append(logo, h('p', { class: 'pt-autor', title: 'Prohibida su reproducción, distribución o modificación sin autorización del autor.' }, 'Creado por Sebastián Ramírez · © 2026 · Todos los derechos reservados'));
  p.dataset.continuar = defUlt ? JSON.stringify([defUlt.id, ult.sub]) : '';
}
