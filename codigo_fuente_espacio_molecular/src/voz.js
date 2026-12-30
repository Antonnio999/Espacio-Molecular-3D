// Lectura en voz alta (1.5.0): lee la explicación, las fichas y el glosario con las voces que ya trae el equipo, sin internet. Aquí van la cola,
// la barra y las marcas; cómo se dice cada cosa y qué voz conviene está en voz_calc.js.
//   - Va frase por frase: así ningún navegador se corta y siempre se sabe cuál está sonando. Pausar es callar y volver a decir la misma frase,
//     porque la pausa del navegador no es confiable en todas partes. Si el motor no contesta, se reintenta una vez y después se avisa.
//   - Se calla sola al cambiar de sección, cerrar el recuadro, apagar el sonido, pedir calma, oscurecer la pantalla o cerrar la app.
//   - Una voz en línea nunca se usa si la persona no la eligió en Ajustes: manda el texto a internet.
import { h, aviso, segmentado, boton } from './ui.js';
import { acceso, ponerAcceso, alCambiarAcceso } from './accesibilidad.js';
import { VELOCIDADES_VOZ } from './accesibilidad_calc.js';
import { aFrases, elegirVoz, ordenarVoces } from './voz_calc.js';
import { bloquesDe, textoDe, rangoDe, activar } from './lectura.js';
import { sonido } from './sonido.js';

const dibujo = (d) => `<svg viewBox="0 0 24 24" aria-hidden="true">${d}</svg>`;
export const IC_VOZ = dibujo('<path d="M4 6h11M4 11h5M4 16h4"/><path d="M12 13.5v3h2.2l3.3 2.6v-8.2l-3.3 2.6z"/><path d="M20 12.7a3.6 3.6 0 0 1 0 4.6"/>');
const IC = { ant: dibujo('<path d="M7 6v12M18 6l-8 6 8 6z"/>'), sig: dibujo('<path d="M17 6v12M6 6l8 6-8 6z"/>'), sigue: dibujo('<path d="M8 5v14l11-7z"/>'), pausa: dibujo('<path d="M8 5v14M16 5v14"/>'), fin: dibujo('<path d="M7 7h10v10H7z"/>'), mas: dibujo('<path stroke-width="3.4" d="M5 12h.01M12 12h.01M19 12h.01"/>') };
const ESPERA_VOCES = 2000, PARTE = 3000; // ms que se esperan las voces, y que se espera a que una frase empiece a sonar

const motor = () => (typeof window !== 'undefined' && window.SpeechSynthesisUtterance && window.speechSynthesis) || null;
const voces = () => { try { return (motor() && motor().getVoices()) || []; } catch (_) { return []; } };
// en varios navegadores la lista llega un momento después de pedirla
function esperarVoces() {
  const m = motor();
  if (!m || voces().length) return Promise.resolve(voces());
  return new Promise((ok) => {
    const fin = () => { clearTimeout(t); if (m.removeEventListener) m.removeEventListener('voiceschanged', fin); ok(voces()); };
    const t = setTimeout(fin, ESPERA_VOCES);
    if (m.addEventListener) m.addEventListener('voiceschanged', fin);
  });
}
const rotuloVel = (v) => `${String(v).replace('.', ',')}×`;
const PASOS_WINDOWS = ['Abra <b>Configuración</b> de Windows, <b>Hora e idioma</b>, <b>Voz</b>.', 'En <b>Administrar voces</b>, toque <b>Agregar voces</b> y elija una en español.', 'Cierre esta aplicación y vuelva a abrirla.'];

export function iniciarVoz(app) {
  const panel = document.getElementById('panel'), cuerpo = document.getElementById('panelCuerpo'), pie = document.getElementById('panelPie'), ficha = document.getElementById('ficha'), btn = document.getElementById('btnEscuchar');
  let L = null, turno = 0, reloj = 0; // L: lo que se está leyendo; turno: lo que diga un turno viejo ya no cuenta
  btn.innerHTML = `${IC_VOZ}<span>Escuchar</span>`;

  /* ---------- barra ---------- */
  const b = (clase, nombre, ic, f) => h('button', { class: `voz-b ${clase}`, title: nombre, 'aria-label': nombre, html: ic, onclick: f });
  const bSigue = b('voz-sigue', 'Pausar', IC.pausa, () => (L && L.pausa ? seguir() : pausar()));
  const bVel = h('button', { class: 'voz-b voz-vel voz-extra', onclick: () => { const i = VELOCIDADES_VOZ.indexOf(acceso().voz.vel); ponerAcceso({ voz: { ...acceso().voz, vel: VELOCIDADES_VOZ[(i + 1) % VELOCIDADES_VOZ.length] } }); } });
  const bMas = b('voz-mas', 'Más controles', IC.mas, () => { const si = barra.classList.toggle('todo'); bMas.setAttribute('aria-expanded', String(si)); });
  const barra = h('div', { class: 'voz', role: 'group', 'aria-label': 'Lectura en voz alta', 'aria-live': 'off' },
    b('voz-extra', 'Párrafo anterior', IC.ant, () => saltar(-1)), bSigue, b('voz-extra', 'Párrafo siguiente', IC.sig, () => saltar(1)), bVel, bMas, b('voz-fin', 'Detener la lectura', IC.fin, () => detener({ foco: true })));
  function pintar() {
    const si = !!L && !L.pausa;
    bSigue.innerHTML = si ? IC.pausa : IC.sigue; bSigue.title = si ? 'Pausar' : 'Seguir leyendo'; bSigue.setAttribute('aria-label', bSigue.title);
    bVel.textContent = rotuloVel(acceso().voz.vel); bVel.title = 'Velocidad'; bVel.setAttribute('aria-label', `Velocidad: ${rotuloVel(acceso().voz.vel)}`);
    barra.classList.toggle('pausada', !!L && L.pausa);
    btn.hidden = !!L && L.donde === panel;
  }
  /* ---------- marcas ---------- */
  const luces = typeof CSS !== 'undefined' && CSS.highlights && typeof Highlight === 'function' ? CSS.highlights : null; // marca la frase sin tocar la página
  function marcar(f) {
    if (!luces) return;
    const r = f && L && L.t && rangoDe(L.t, f.i, f.fin);
    if (r) luces.set('voz-frase', new Highlight(r)); else luces.delete('voz-frase');
  }
  /* ---------- cola ---------- */
  const callar = () => { turno++; clearTimeout(reloj); reloj = 0; try { if (motor()) motor().cancel(); } catch (_) { /* sin motor no hay nada que callar */ } };
  const seVe = (e) => e.isConnected && e.getClientRects().length > 0;
  function abrir(n) { // un párrafo
    const l = L.lista(), el = l[n];
    if (!el) { detener({ foco: true }); return; }
    L.n = n; L.k = 0; L.t = textoDe(el); L.frases = aFrases(L.t.texto);
    activar(el);
    decir();
  }
  function decir() {
    if (!L || L.pausa) return;
    const f = L.frases[L.k], yo = ++turno;
    clearTimeout(reloj);
    if (!f) { abrir(L.n + 1); return; }
    marcar(f); pintar();
    const u = L.u = new window.SpeechSynthesisUtterance(f.dice), vel = acceso().voz.vel; // se guarda: si el navegador la borra, no avisa que terminó
    u.voice = L.voz.voz; u.lang = L.voz.voz.lang; u.rate = vel;
    const sigue = () => { if (yo !== turno || !L) return; L.k++; decir(); };
    const falla = () => {
      if (yo !== turno || !L) return;
      callar();
      if (L.fallas++ < 1) { reloj = setTimeout(decir, 120); return; }
      detener({ foco: true }); aviso('La voz de este equipo no respondió. Puede elegir otra en Ajustes, Lectura y voz.', 'info', 6000);
    };
    u.onstart = () => { if (yo !== turno || !L) return; L.fallas = 0; clearTimeout(reloj); reloj = setTimeout(sigue, 5000 + f.dice.length * 170 / vel); }; // si nunca avisa que terminó, se sigue igual
    u.onend = sigue;
    u.onerror = (e) => { if (yo !== turno || !L) return; if (e.error === 'canceled' || e.error === 'interrupted') pausar(); else falla(); };
    reloj = setTimeout(falla, PARTE);
    try { if (motor().paused) motor().resume(); motor().speak(u); } catch (_) { falla(); }
  }
  // tras callar, el motor necesita un instante antes de recibir otra frase
  const deNuevo = (f) => { callar(); if (L && !L.pausa) reloj = setTimeout(f, 60); };
  function pausar() { if (!L || L.pausa) return; L.pausa = true; callar(); pintar(); }
  function seguir() { if (!L) return; L.pausa = false; pintar(); deNuevo(decir); }
  function saltar(d) { if (!L) return; const n = Math.max(0, L.n + d); L.pausa = false; pintar(); deNuevo(() => abrir(n)); }
  // mientras se lee: si se cierra el recuadro o se cambia lo que muestra, se calla
  const ojo = new MutationObserver(() => { if (L && !seVe(L.zona)) detener(); });
  function detener({ foco = false } = {}) {
    if (!L) return;
    const vuelve = foco && barra.contains(document.activeElement) ? L.origen : null;
    callar(); ojo.disconnect(); marcar(null); activar(null); L = null;
    barra.remove(); pintar();
    if (vuelve && seVe(vuelve)) vuelve.focus({ preventScroll: true });
  }
  /** zona: lo que tiene que seguir a la vista · donde y antes: dónde va la barra · lista(): los párrafos */
  async function escuchar({ zona, donde, antes = null, lista, origen }) {
    detener(); quitarFalta(); callar();
    const yo = turno;
    if (!voces().length) { await esperarVoces(); if (yo !== turno || !seVe(zona)) return; }
    const voz = elegirVoz(voces(), acceso().voz.id);
    if (!voz) { sinVoz(donde, antes); return; }
    if (!lista().length) { aviso('Aquí no hay un texto para leer.', 'info', 3000); return; }
    L = { zona, donde, lista, origen, voz, n: 0, k: 0, frases: [], t: null, pausa: false, fallas: 0, u: null };
    barra.classList.remove('todo'); bMas.setAttribute('aria-expanded', 'false');
    donde.insertBefore(barra, antes);
    ojo.observe(donde.closest('.dlg') || donde, { attributes: true, childList: true, subtree: true, attributeFilter: ['hidden', 'class'] });
    const conTeclado = origen && origen === document.activeElement;
    abrir(0);
    if (conTeclado) bSigue.focus({ preventScroll: true });
  }
  /* ---------- sin voces ---------- */
  let falta = null;
  function quitarFalta() { if (falta) { falta.remove(); falta = null; } }
  function sinVoz(donde, antes) {
    const hay = ordenarVoces(voces()).length > 0, windows = /Windows/.test(navigator.userAgent);
    falta = h('div', { class: 'voz-falta', role: 'status' }, h('div', {},
      h('p', { class: 'ptxt' }, h('b', {}, 'Este equipo no tiene una voz en español instalada.')),
      windows ? h('ol', { class: 'ptxt', html: PASOS_WINDOWS.map((t) => `<li>${t}</li>`).join('') }) : h('p', { class: 'ptxt' }, 'Se agrega en los ajustes del equipo, en la parte de idioma o de voz.'),
      hay ? h('p', { class: 'ptxt suave' }, 'Hay voces que funcionan con internet. Si quiere usar una, elíjala en Ajustes, Lectura y voz.') : null),
      boton('Entendido', () => quitarFalta(), 'mini'));
    donde.insertBefore(falta, antes);
  }

  /* ---------- dónde se puede escuchar ---------- */
  app.voz = {
    detener, activa: () => !!L,
    panel(origen = btn) {
      app.panelEn('completo');
      escuchar({ zona: cuerpo, donde: panel, antes: pie, origen, lista: () => bloquesDe(cuerpo) });
    },
    boton: (f, clase = '') => h('button', { class: `btn voz-ir ${clase}`, html: `${IC_VOZ}<span>Escuchar</span>`, onclick: (e) => f(e.currentTarget) }),
    ficha(origen) { const z = ficha.querySelector('.ficha-cuerpo'); escuchar({ zona: z, donde: ficha, origen, lista: () => [ficha.querySelector('.ficha-cab h2'), ...bloquesDe(z)] }); },
    termino(art, origen) { escuchar({ zona: art, donde: art, origen, lista: () => [...art.querySelectorAll('h3, h3 ~ p:not(.gl-ver), header ~ p:not(.gl-ver)')] }); },
    /** La pregunta que se proyecta: solo lo que ya está a la vista, nunca una respuesta guardada */
    pregunta(caja, origen) { escuchar({ zona: caja, donde: caja, origen, lista: () => [...caja.querySelectorAll('.doc-q, .doc-pista, .doc-op, .doc-r p')] }); },
    /** El texto de una región del mapa, sin sus referencias, que leídas en voz alta no se entienden, ni lo que está plegado */
    region(zona, cont, origen) { escuchar({ zona, donde: zona, antes: cont, origen, lista: () => [...cont.querySelectorAll('.reg-entrada, section:not(.reg-fuentes) :is(h3, h4, p:not(.reg-de))')].filter((e) => !e.closest('details:not([open]) > :not(summary)')) }); },
    /** Una frase de muestra, para elegir la voz en Ajustes */
    probar() {
      detener(); callar();
      const v = elegirVoz(voces(), acceso().voz.id); if (!v) return false;
      const u = new window.SpeechSynthesisUtterance('Así suena. El agua es hache dos o.'); u.voice = v.voz; u.lang = v.voz.lang; u.rate = acceso().voz.vel; app.voz.muestra = u;
      reloj = setTimeout(() => { reloj = 0; motor().speak(u); }, 60);
      return true;
    },
  };
  btn.addEventListener('click', () => app.voz.panel());
  (app.alEntrar = app.alEntrar || []).push(() => { detener(); quitarFalta(); callar(); });
  sonido.alCambiar((si) => { if (!si) { detener(); callar(); } });
  alCambiarAcceso((p, antes) => {
    pintar();
    if (p.calma && !antes.calma) { detener(); return; }
    if (!L || (p.voz.vel === antes.voz.vel && p.voz.id === antes.voz.id)) return;
    L.voz = elegirVoz(voces(), p.voz.id) || L.voz;
    deNuevo(decir); // la misma frase, con la voz o la velocidad nueva
  });
  window.addEventListener('pagehide', callar); // el motor es del navegador: seguiría hablando con la app cerrada
  voces(); // se piden al partir: así ya están cuando se toque «Escuchar»
  pintar();
}

/** La parte de Ajustes, Lectura y voz */
export function ajustesVoz(app, grupo, nota) {
  const elige = h('select', { class: 'sel', 'aria-label': 'Voz' }), dice = nota('');
  elige.addEventListener('change', () => { ponerAcceso({ voz: { ...acceso().voz, id: elige.value } }); pintar(); app.voz.probar(); });
  const vel = segmentado(VELOCIDADES_VOZ.map((v) => [v, rotuloVel(v)]), acceso().voz.vel, (v) => ponerAcceso({ voz: { ...acceso().voz, vel: v } }));
  vel.setAttribute('aria-label', 'Velocidad de la voz');
  const probar = boton('Probar la voz', () => { app.voz.probar(); }), fila = h('div', { class: 'acc-voz' }, elige, probar);
  function pintar() {
    const l = ordenarVoces(voces()), sola = elegirVoz(voces()), ahora = elegirVoz(voces(), acceso().voz.id);
    fila.hidden = vel.hidden = !l.length;
    elige.replaceChildren(h('option', { value: '' }, sola ? `Automática (${sola.nombre})` : 'Ninguna'), ...l.map((v) => h('option', { value: v.id }, `${v.nombre}${v.enLinea ? ' (en línea)' : ''}`)));
    elige.value = l.some((v) => v.id === acceso().voz.id) ? acceso().voz.id : '';
    probar.disabled = !ahora;
    dice.textContent = !l.length ? 'Este equipo no tiene una voz en español instalada. Al tocar «Escuchar» se explica cómo agregarla.'
      : ahora && ahora.enLinea ? 'Esta voz necesita internet y manda a un servidor el texto que lee.'
        : 'El botón «Escuchar» lee la explicación, las fichas y el glosario con las voces de este equipo, sin internet. Las que dicen «en línea» mandan el texto a un servidor: solo se usan si usted las elige.';
  }
  pintar(); esperarVoces().then(pintar);
  return grupo('Lectura en voz alta', fila, vel, dice);
}
