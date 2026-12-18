// Que se sienta como una aplicación y no como una página web:
// sin el menú del navegador al hacer clic derecho (en su lugar, un menú propio), sin seleccionar texto
// por accidente, sin arrastrar imágenes, sin que un archivo soltado reemplace la app y sin atajos del navegador.
import { EN_EXE, cerrarApp } from './extras.js';
import { MAC, rotulo } from './plataforma.js';

const editable = (el) => !!(el && el.closest && el.closest('input, textarea, select, [contenteditable="true"], .permitir-texto'));

let menu = null, abajo = null;

function cerrarMenu() { if (menu) { menu.remove(); menu = null; } }

function abrirMenu(x, y) {
  cerrarMenu();
  const enInicio = document.getElementById('app').classList.contains('en-portada');
  const pantallaCompleta = window.__em3d && window.__em3d.enPantallaCompleta ? window.__em3d.enPantallaCompleta() : !!document.fullscreenElement;
  const op = (texto, tecla, accion, visible = true) => visible ? { texto, tecla, accion } : null;
  const clic = (id) => () => { const b = document.getElementById(id); if (b) b.click(); };
  const items = [
    op('Volver a la pantalla de inicio', rotulo('inicio'), clic('btnInicio'), !enInicio),
    op('Centrar la vista', 'C', clic('btnCentrar'), !enInicio),
    op('Guardar una imagen de la vista', '', clic('btnCaptura'), !enInicio),
    op(pantallaCompleta ? 'Salir de pantalla completa' : 'Pantalla completa', rotulo('completa'), clic('btnCompleta')),
    op('Modo presentación', rotulo('presentar'), clic('btnPresentar'), !enInicio),
    '-',
    op('Cómo se usa', rotulo('ayuda'), clic('btnAyuda')),
    op('Ajustes', '', clic('btnAjustes')),
    EN_EXE ? '-' : null,
    op('Cerrar la aplicación', MAC ? '⌘Q' : 'Alt+F4', cerrarApp, EN_EXE), // en macOS se cierra con ⌘Q
  ].filter(Boolean);
  menu = document.createElement('div');
  menu.className = 'menu-propio';
  menu.setAttribute('role', 'menu');
  for (const it of items) {
    if (it === '-') { const s = document.createElement('div'); s.className = 'mp-sep'; menu.append(s); continue; }
    const b = document.createElement('button');
    b.type = 'button'; b.setAttribute('role', 'menuitem');
    const t = document.createElement('span'); t.textContent = it.texto; b.append(t);
    if (it.tecla) { const k = document.createElement('kbd'); k.textContent = it.tecla; b.append(k); }
    b.addEventListener('click', () => { cerrarMenu(); it.accion(); });
    menu.append(b);
  }
  document.getElementById('app').append(menu);
  // que no se salga de la ventana
  const r = menu.getBoundingClientRect();
  menu.style.left = Math.max(6, Math.min(x, innerWidth - r.width - 6)) + 'px';
  menu.style.top = Math.max(6, Math.min(y, innerHeight - r.height - 6)) + 'px';
  const primero = menu.querySelector('button'); if (primero) primero.focus({ preventScroll: true });
}

// ¿el clic fue sobre el espacio 3D (o el fondo de la portada) y no sobre un control?
const enEspacio = (sobre) => !!sobre && (sobre.tagName === 'CANVAS' || sobre.id === 'portada' || (sobre.closest && sobre.closest('#portada') && !sobre.closest('button, .tarjeta, .pt-temas')));

export function iniciarComoApp() {
  // clic derecho: nunca el menú del navegador; sobre el espacio 3D (sin arrastrar) aparece el menú propio
  window.addEventListener('pointerdown', (e) => {
    if (menu && !menu.contains(e.target)) cerrarMenu();
    if (e.button === 2) abajo = { x: e.clientX, y: e.clientY };
    // el clic con la rueda del mouse no activa el desplazamiento automático del navegador
    if (e.button === 1 && !editable(e.target)) e.preventDefault();
  }, true);
  window.addEventListener('contextmenu', (e) => {
    if (!editable(e.target)) e.preventDefault();
    // En Mac, ⌃ + clic es el clic secundario y no manda button 2: llega solo este evento (con ctrlKey) y abre el mismo menú propio
    if (MAC && e.ctrlKey && !editable(e.target) && enEspacio(e.target)) abrirMenu(e.clientX, e.clientY);
  });
  // el menú se abre al soltar el botón derecho sin haberlo arrastrado (arrastrar con el derecho desplaza la vista)
  window.addEventListener('pointerup', (e) => {
    if (e.button !== 2 || !abajo) return;
    const quieto = Math.hypot(e.clientX - abajo.x, e.clientY - abajo.y) < 6;
    abajo = null;
    const sobre = document.elementFromPoint(e.clientX, e.clientY);
    if (enEspacio(sobre) && quieto) abrirMenu(e.clientX, e.clientY);
  }, true);
  window.addEventListener('keydown', (e) => {
    if (menu && e.key === 'Escape') { cerrarMenu(); e.preventDefault(); e.stopPropagation(); return; }
    if (menu && (e.key === 'ArrowDown' || e.key === 'ArrowUp')) {
      const bs = [...menu.querySelectorAll('button')]; const i = bs.indexOf(document.activeElement);
      bs[(i + (e.key === 'ArrowDown' ? 1 : bs.length - 1)) % bs.length].focus(); e.preventDefault(); e.stopPropagation(); return;
    }
    // atajos del navegador que no tienen sentido en la app (guardar página, imprimir, buscar, recargar, zoom de la página…)
    const ctrl = e.ctrlKey || e.metaKey;
    const k = (e.key || '').toLowerCase();
    if ((ctrl && ['s', 'p', 'f', 'g', 'u', 'o', 'r', 'j', 'h', 'd', '+', '-', '=', '0'].includes(k)) || ['F3', 'F5', 'F7', 'F12'].includes(e.key) || (ctrl && e.shiftKey && ['i', 'j', 'c'].includes(k))) {
      e.preventDefault();
    }
  }, true);
  window.addEventListener('wheel', (e) => { if (e.ctrlKey) e.preventDefault(); }, { passive: false }); // sin zoom de la página
  window.addEventListener('blur', cerrarMenu);
  window.addEventListener('resize', cerrarMenu);
  // nada se arrastra fuera de la app y un archivo soltado encima no la reemplaza
  window.addEventListener('dragstart', (e) => { if (e.target && (e.target.tagName === 'IMG' || e.target.tagName === 'A')) e.preventDefault(); });
  window.addEventListener('dragover', (e) => e.preventDefault());
  window.addEventListener('drop', (e) => e.preventDefault());
}
