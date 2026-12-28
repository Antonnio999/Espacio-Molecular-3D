// La web guardada en el equipo (PWA): la señal «✓ Lista para usar sin internet», la versión nueva que espera a que la acepten, la tarjeta para
// instalarla en el celular y «Preparar el curso». © 2026 Sebastián Ramírez · Todos los derechos reservados.
//
// Las reglas de qué se guarda y cuándo se cambia viven en web/sw.plantilla.js; aquí solo se le pregunta y se muestra lo que responde.
// El archivo suelto (file://) y la app de Windows no pasan por aquí: ya están completos en el equipo y no registran nada.
import { h, IC, boton, aviso, abrirDialogo, crearDialogo } from './ui.js';
import { leer, escribir } from './almacen.js';

export const ES_WEB = !window.__EM3D_ESCRITORIO__ && (location.protocol === 'https:' || location.hostname === 'localhost' || location.hostname === '127.0.0.1') && !!document.querySelector('link[rel="manifest"]');
const mm = (q) => { try { return window.matchMedia(q).matches; } catch (_) { return false; } };
export const INSTALADA = mm('(display-mode: standalone)') || mm('(display-mode: fullscreen)') || navigator.standalone === true;
const ES_IOS = /iPad|iPhone|iPod/.test(navigator.userAgent) || (navigator.platform === 'MacIntel' && (navigator.maxTouchPoints || 0) > 1);
const meta = document.querySelector('meta[name="em3d-version"]'), FECHA = meta ? meta.content : ''; // la de esta página, la misma que lleva su service worker
const HORA = 3600 * 1000;

let app = null, reg = null, pedidoInstalar = null;
let copia = 'no', avance = 0;  // 'no', 'guardando' o 'lista'
let nueva = null;              // la versión que ya se guardó y espera: { w, app }
let abrio = false, acepto = false, alCambiar = null, revisado = 0;

/* ---------- la señal ---------- */
/** «✓ Lista para usar sin internet», en la portada y en Ajustes. Solo aparece cuando la copia se comprobó. */
export function senalSinInternet(version = '') {
  const e = h('span', { class: 'sin-red', 'data-version': version, hidden: true }); pintarSenal(e); return e;
}
function pintarSenal(e) {
  e.hidden = copia === 'no'; e.classList.toggle('lista', copia === 'lista');
  e.textContent = copia === 'lista' ? `✓ Lista para usar sin internet${e.dataset.version ? ` · versión ${e.dataset.version}` : ''}` : `Guardando… ${avance} %`;
}
function pintar() { document.querySelectorAll('.sin-red').forEach(pintarSenal); }
const ponerCopia = (c) => { if (copia === c) return; copia = c; pintar(); if (alCambiar) alCambiar(); };

/* ---------- hablar con el service worker ---------- */
function preguntar(w, tipo, tope = 4000) {
  return new Promise((ok) => {
    const canal = new MessageChannel(), reloj = setTimeout(() => ok(null), tope);
    canal.port1.onmessage = (e) => { clearTimeout(reloj); ok(e.data); };
    try { w.postMessage({ tipo, fecha: FECHA }, [canal.port2]); } catch (_) { clearTimeout(reloj); ok(null); }
  });
}
async function comprobarCopia() {
  const w = reg && reg.active; if (!w) return;
  if (abrio) w.postMessage({ tipo: 'abrio', fecha: FECHA });
  const r = await preguntar(w, 'estado', 90000); // si la copia faltaba, la vuelve a guardar antes de responder
  ponerCopia(r && r.lista ? 'lista' : 'no');
}
async function mirarEspera() {
  const w = reg && reg.waiting; if (!w) return;
  const i = await preguntar(w, 'info');
  if (!i || reg.waiting !== w) return;
  if (i.fecha === FECHA) { w.postMessage({ tipo: 'usar' }); return; } // la página abierta ya es esa: no hay nada que recargar ni que preguntar
  nueva = { w, app: i.app }; if (alCambiar) alCambiar();
}
const llego = (w) => new Promise((ok) => { if (!w || w.state === 'installed' || w.state === 'activated') { ok(); return; } w.addEventListener('statechange', function f() { if (w.state === 'installing') return; w.removeEventListener('statechange', f); ok(); }); });

/** Lo llama main.js cuando ya se dibujó el primer cuadro: la copia de esta versión abre bien y la anterior se puede borrar. */
export function avisarQueAbrio() { abrio = window.__em3dAbrio = true; if (reg && reg.active) reg.active.postMessage({ tipo: 'abrio', fecha: FECHA }); }

export function iniciarSinInternet(a) {
  app = a;
  if (!ES_WEB) return;
  window.addEventListener('beforeinstallprompt', (e) => { e.preventDefault(); pedidoInstalar = e; refrescarInstalar(); });
  window.addEventListener('appinstalled', () => { pedidoInstalar = null; refrescarInstalar(); aviso('Listo: la aplicación quedó instalada. La próxima vez ábrala desde su ícono.', 'ok', 5000); });
  if (!INSTALADA && enCelular()) { const t = leer('instalar', null) || {}; if (!t.no && !(t.n >= 2)) escribir('instalar', { n: (t.n || 0) + 1 }); }
  if (!('serviceWorker' in navigator)) return;
  const sw = navigator.serviceWorker;
  sw.addEventListener('message', (e) => { const d = e.data || {}; if (d.tipo === 'guardando' && copia !== 'lista') { avance = d.avance; if (copia === 'guardando') pintar(); else ponerCopia('guardando'); } });
  sw.addEventListener('controllerchange', () => { if (acepto) location.reload(); else { nueva = null; comprobarCopia(); if (alCambiar) alCambiar(); } });
  sw.register('sw.js').then((r) => {
    reg = r; revisado = Date.now();
    const seguir = async (w) => { await llego(w); if (reg.waiting) mirarEspera(); else if (!reg.active) ponerCopia('no'); };
    if (r.installing) seguir(r.installing);
    r.addEventListener('updatefound', () => seguir(r.installing));
    mirarEspera(); comprobarCopia();
    sw.ready.then(() => { if (copia !== 'lista') comprobarCopia(); });
    if (INSTALADA && navigator.storage && navigator.storage.persist) navigator.storage.persist().catch(() => {}); // que el celular no la borre si falta espacio
  }).catch(() => {}); // navegación privada, sin espacio o bloqueado: la página funciona igual, con internet
  // una app instalada puede pasar días abierta: al volver a ella se mira si hay algo nuevo, a lo más una vez por hora
  document.addEventListener('visibilitychange', () => { if (document.visibilityState !== 'visible' || !reg || Date.now() - revisado < HORA) return; revisado = Date.now(); reg.update().catch(() => {}); });
}

/* ---------- la versión nueva ---------- */
/** La que ya está guardada y espera, o null. Con el Modo docente encendido no se avisa: la clase no se interrumpe. */
export const enEspera = () => (nueva && !(app && app.ajustes.docente) ? nueva : null);
export const alCambiarCopia = (f) => { alCambiar = f; };
/** Cambia a la versión nueva y recarga. Solo se llama cuando la persona toca el botón. */
export async function usarNueva() {
  acepto = true;
  try {
    if (reg && !reg.waiting) { // version.json ya la anuncia, pero todavía no está guardada
      await Promise.race([reg.update(), new Promise((z) => setTimeout(z, 8000))]);
      if (reg.installing) await Promise.race([llego(reg.installing), new Promise((z) => setTimeout(z, 60000))]);
    }
    if (reg && reg.waiting) {
      reg.waiting.postMessage({ tipo: 'usar' }); // al tomar el mando, 'controllerchange' recarga
      setTimeout(() => location.reload(), 4000); return;
    }
    if (reg && reg.active) await preguntar(reg.active, 'internet', 1500); // no se pudo guardar: al recargar, esta vez se le pide a internet
  } catch (_) { /* sin internet: se recarga la que hay */ }
  location.reload();
}

/* ---------- instalar ---------- */
const enCelular = () => mm('(max-width: 760px)') || mm('(max-height: 520px)');
const puedeInstalar = () => ES_WEB && !INSTALADA && (!!pedidoInstalar || ES_IOS);
function refrescarInstalar() {
  document.querySelectorAll('.btn-instalar').forEach((b) => { b.hidden = !puedeInstalar(); });
  document.querySelectorAll('.pt-instalar').forEach((t) => { t.hidden = !tocaTarjeta(); });
}
async function instalar() {
  if (pedidoInstalar) {
    const p = pedidoInstalar; pedidoInstalar = null;
    try { p.prompt(); await p.userChoice; } catch (_) { /* se arrepintió */ }
    refrescarInstalar(); return;
  }
  if (ES_IOS) aviso('En el iPhone o iPad: toque el botón <b>Compartir</b> (el cuadrado con una flecha hacia arriba) y elija <b>Agregar a pantalla de inicio</b>.', 'info', 9000);
}
export function botonInstalar(clase = '') {
  const b = boton('⤓ Instalar como app', instalar, 'btn-instalar ' + clase, 'Abre Espacio Molecular 3D en su propia ventana, sin la barra del navegador, y funciona sin internet');
  b.hidden = !puedeInstalar();
  return b;
}
// en el celular de pie, desde la segunda visita y hasta que la cierren (con el celular acostado taparía la escena: la esconde el CSS)
const tocaTarjeta = () => { const t = leer('instalar', null); return puedeInstalar() && !!t && t.n >= 2 && !t.no; };
export function tarjetaInstalar() {
  const t = h('div', { class: 'pt-instalar', role: 'group', 'aria-label': 'Instalar en el celular' },
    h('p', {}, h('b', {}, 'Téngala en su celular.'), ' Abre desde un ícono y, una vez guardada, no gasta datos.'),
    boton('Instalar', instalar, 'primario'),
    h('button', { class: 'btn pt-inst-x', type: 'button', title: 'No volver a mostrar', 'aria-label': 'No volver a mostrar', html: IC.x, onclick: () => { escribir('instalar', { ...(leer('instalar', null) || {}), no: 1 }); t.hidden = true; } }));
  t.hidden = !tocaTarjeta();
  return t;
}

/* ---------- «Preparar el curso»: una pantalla para proyectar, con el código y los tres pasos ---------- */
const DIBUJO = {
  camara: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M7 3h10a2 2 0 0 1 2 2v14a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2z"/><path d="M8.5 8V6.5H10M14 6.5h1.5V8M8.5 14v1.5H10M14 15.5h1.5V14"/><path class="ic-p" d="M12 11h.01"/></svg>',
  menu: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M7 3h10a2 2 0 0 1 2 2v14a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2z"/><path d="M12 7v7M9 11.5l3 3 3-3M8.5 17.5h7"/></svg>',
  compartir: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M8.5 10H6v11h12V10h-2.5"/><path d="M12 15V3M8.5 6.5 12 3l3.5 3.5"/></svg>',
  icono: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M7 3h10a2 2 0 0 1 2 2v14a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2z"/><path d="M8.8 12.2l2.2 2.2 4.3-4.6"/></svg>',
};
const PASOS = {
  Android: [['camara', 'Apunte la cámara al código y abra la página.'], ['menu', 'Toque «Instalar». Si no aparece, está en el menú ⋮ de Chrome.'], ['icono', 'Ábrala desde su ícono. Al pie de la portada dirá «✓ Lista para usar sin internet».']],
  iPhone: [['camara', 'Apunte la cámara al código y ábralo en Safari.'], ['compartir', 'Toque Compartir y luego «Agregar a pantalla de inicio».'], ['icono', 'Ábrala desde su ícono. Al pie de la portada dirá «✓ Lista para usar sin internet».']],
};
let curso = null;
export function prepararCurso(origen) {
  if (!curso) {
    curso = crearDialogo('prepararCurso', 'Preparar el curso', 'cur-caja'); curso.pie.hidden = true;
    const lista = ([equipo, pasos]) => h('section', { class: 'cur-eq' }, h('h3', {}, equipo), h('ol', {}, ...pasos.map(([d, t]) => h('li', {}, h('span', { class: 'cur-dib', html: DIBUJO[d] }), h('span', {}, t)))));
    curso.cuerpo.append(h('p', { class: 'ptxt cur-intro' }, 'Con internet, cada celular guarda la aplicación una sola vez. Después abre sin conexión y no gasta datos.'),
      h('div', { class: 'cur-todo' }, h('div', { class: 'cur-qr' }), h('div', { class: 'cur-pasos' }, ...Object.entries(PASOS).map(lista))), h('p', { class: 'ptxt suave cur-dir' }));
  }
  const base = app.compartir.base;
  curso.cuerpo.querySelector('.cur-qr').replaceChildren(app.compartir.dibujo(base, 'Espacio Molecular 3D'));
  curso.cuerpo.querySelector('.cur-dir').textContent = `O escriba la dirección: ${base.replace(/^https?:\/\/|\/$/g, '')}`;
  abrirDialogo(curso.el, { origen: origen || document.activeElement, alCerrar: () => app.despertar() });
}
