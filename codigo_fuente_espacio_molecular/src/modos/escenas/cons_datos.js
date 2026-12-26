// OA 18 · Datos de laboratorio: cuatro grupos repitieron vinagre + bicarbonato. ¿Qué le pasó a cada uno?
import * as THREE from 'three';
import { h, seccion, segmentado, boton, ponerTexto } from '../../ui.js';
import { texto, crearClickeables } from '../comun.js';
import { definirHitos, hito } from '../../progreso.js';
import { cajaDe, v3 } from './taller.js';
import { montar, molecula, nube } from './reac_comun.js';
import { cifra, leerNumero, diagnostico, redondear } from './estequio_calc.js';
import { rotulo, escribir, COLOR_FUERTE } from './estequio_comun.js';
import { GRUPOS, CAUSAS, MEJORAS, cuentasGrupo } from './conservacion_calc.js';
import { balanza, matraz, PANTALLA, COLOR_OK } from './cons_comun.js';
import { preset } from './cons_balanza.js';
import { sonido } from '../../sonido.js';

const XS = [-5.4, -1.8, 1.8, 5.4], Y_BAL = -2.9, ESC = 0.72;
const dos = (x) => cifra(x, 2);
const MENSAJE = {
  dm: { bien: '✓ diferencia', sinCien: 'Reste las dos masas.', redondeo: 'Muy cerca: use dos decimales.', lejos: 'Diferencia: reste la masa después a la masa antes.', ilegible: 'Escriba un número, por ejemplo 0,25.', negativo: 'Escriba la diferencia sin signo.' },
  pct: { bien: '✓ porcentaje', sinCien: 'Falta multiplicar por 100.', redondeo: 'Muy cerca: use dos decimales.', lejos: 'Porcentaje = diferencia ÷ masa antes × 100.', ilegible: 'Escriba un número, por ejemplo 0,25.', negativo: 'El porcentaje va sin signo.' },
};

export function escenaDatos(app, grupo) {
  // celular vertical: los nombres van en tres líneas y más abajo, para que no rocen la pantalla de la balanza ni al vecino
  const angosto = matchMedia('(max-width: 520px)').matches;
  const caja = cajaDe(-7.3, angosto ? -6 : -4.2, 7.3, 2.9);
  const tl = montar(app, grupo, caja, [0, 0.12, 1], 40);
  const clics = crearClickeables(app);
  definirHitos('conservacion/datos', GRUPOS.length);
  let sel = 0;
  const estados = GRUPOS.map(() => ({ dm: '', pct: '', causa: null, ley: null, listo: false, txDm: '', txPct: '' }));

  /* ---------- las cuatro balanzas ---------- */
  const platos = [], pantallas = [];
  const bajo = matchMedia('(max-height: 520px)').matches; // celular acostado: el montaje se ve en el matraz
  GRUPOS.forEach((g, i) => {
    const bal = balanza(tl, XS[i], Y_BAL, { ancho: 2.9, plato: 1.15 });
    platos.push(bal.plato);
    const mz = matraz(tl, XS[i], bal.arriba, { escala: ESC, montaje: g.recipiente === 'tapon' && g.id === 'D' ? 'flojo' : g.recipiente, liquido: '#E6D48A' });
    if (g.id === 'C') mz.poner('globo', 1);
    pantallas.push(rotulo(tl, `${dos(g.antes)} g`, XS[i], Y_BAL + 0.39, { z: 1.2, prio: 3, extra: PANTALLA }));
    if (bajo) rotulo(tl, `Grupo ${g.id}`, XS[i], Y_BAL - 0.45, { prio: 2 });
    else if (angosto) rotulo(tl, `Grupo ${g.id}\n${g.montaje.replace(/ (\S+)$/, '\n$1')}`, XS[i], Y_BAL - 1.2, { prio: 2, alto: 1.44 });
    else rotulo(tl, `Grupo ${g.id}\n${g.montaje}`, XS[i], Y_BAL - 0.7, { prio: 2, alto: 0.96 });
    clics.agregar(bal.g, { nombre: `Grupo ${g.id}`, punto: null, alClic: () => elegir(i) });
    clics.agregar(mz.g, { nombre: `Grupo ${g.id}: ${g.montaje}`, punto: null, alClic: () => elegir(i) });
  });
  const titulo = rotulo(tl, 'Vinagre + 1,50 g de bicarbonato', 0, 2.6, { prio: 2, extra: COLOR_FUERTE });
  const relato = rotulo(tl, ' ', 0, angosto ? -5.7 : -4.45, { prio: 3, extra: COLOR_OK });
  // lo que pasó en cada uno: se ve cuando ya se respondió
  const fuera = GRUPOS.map(() => { const g = new THREE.Group(); tl.raiz.add(g); g.visible = false; return g; });
  const gasB = [0, 1, 2].map((i) => { const m = molecula('co2', 0.35, false); m.position.set(XS[1] + (i - 1) * 0.8, 0.45 + (i % 2) * 0.6, 0.3); m.rotation.z = i - 1; fuera[1].add(m); return m; });
  const gasD = [0, 1].map((i) => { const m = molecula('co2', 0.3, false); m.position.set(XS[3] + 0.75 + i * 0.45, 0.35 + i * 0.6, 0.3); m.rotation.z = 0.8 - i; fuera[3].add(m); return m; });
  const flechaM = tl.mat({ color: '#C8323C' });
  tl.varilla(v3(XS[2] + 1.15, 0.2, 0.3), v3(XS[2] + 1.15, 1.25, 0.3), 0.07, flechaM, fuera[2]);
  const punta = tl.malla(tl.guardar(new THREE.ConeGeometry(0.2, 0.4, 20)), flechaM, XS[2] + 1.15, 1.45, 0.3, fuera[2]);
  rotulo(tl, 'CO₂ salió', XS[1], 1.75, { padre: fuera[1], prio: 1 });
  rotulo(tl, 'Aire empuja', XS[2] + 0.4, 1.95, { padre: fuera[2], prio: 1 });
  rotulo(tl, 'Fuga', XS[3] + 0.9, 1.75, { padre: fuera[3], prio: 1 });
  rotulo(tl, '±0,01 g', XS[0], 1.3, { padre: fuera[0], prio: 1 });
  const burbujas = nube(tl, 10, tl.mat({ color: '#FFFFFF', transparent: true, opacity: 0.7 }));
  burbujas.poner(() => null);

  /* ---------- panel ---------- */
  const seg = segmentado(GRUPOS.map((g, i) => [String(i), `Grupo ${g.id}`]), '0', (v) => elegir(+v));
  const filas = h('tbody');
  const entDm = h('input', { type: 'text', inputmode: 'decimal', class: 'buscar', autocomplete: 'off', 'aria-label': 'Diferencia de masa en gramos' });
  const entPct = h('input', { type: 'text', inputmode: 'decimal', class: 'buscar', autocomplete: 'off', 'aria-label': 'Porcentaje de diferencia' });
  for (const e of [entDm, entPct]) e.addEventListener('keydown', (ev) => { if (ev.key === 'Enter') { ev.preventDefault(); comprobar(); } ev.stopPropagation(); });
  const causas = h('div', { class: 'cons-causas' }, ...CAUSAS.map(([id, t]) => { const b = boton(t, () => { estados[sel].causa = id; comprobar(); }); b.dataset.causa = id; return b; }));
  const ley = h('div', { style: { display: 'flex', gap: '8px' } }, ...[['si', 'Sí, se cumple'], ['no', 'No se cumple']].map(([id, t]) => { const b = boton(t, () => { estados[sel].ley = id; comprobar(); }); b.dataset.ley = id; return b; }));
  const res = h('p', { class: 'nota-estado', role: 'status' });
  const mejoras = h('div', { 'data-quedar': '', style: { display: 'flex', gap: '8px', flexWrap: 'wrap' } },
    ...MEJORAS.map((m) => boton(m.t, () => { preset.montaje = { reaccion: 'bicarbonato', ...m.montaje, dice: m.dice }; app.irModo('conservacion', 'abierto'); })));
  const bloqueMejora = h('div', { 'data-quedar': '', class: 'psec' }, h('h3', { class: 'ptit' }, 'Proponga una mejora'), texto('Elija una y pruébela en “Abierto o cerrado”.', 'suave'), mejoras);
  app.panel.append(
    texto('Cuatro grupos hicieron <b>la misma reacción</b> con distintos montajes y obtuvieron distintos resultados.'),
    h('div', { 'data-dock': '' }, seg),
    h('div', { 'data-quedar': '' }, h('table', { class: 'tablita compacta' }, h('thead', {}, h('tr', {}, h('th', {}, 'Grupo'), h('th', {}, 'Antes (g)'), h('th', {}, 'Después (g)'), h('th', {}, ''))), filas)),
    h('div', { 'data-quedar': '', class: 'psec est-resp' },
      h('h3', { class: 'ptit' }, 'Calcule usted'),
      texto('Diferencia (sin signo), en gramos:'), entDm,
      texto('Porcentaje de diferencia:'), entPct,
      boton('Comprobar', () => comprobar(), 'primario'),
      texto('¿Qué causó la diferencia?'), causas,
      texto('¿Se cumple la ley de conservación de la masa?'), ley,
      res),
    bloqueMejora,
    texto('Datos inventados. La balanza de la escena distingue 0,01 g.', 'suave'));

  function pintarTabla() {
    filas.innerHTML = '';
    GRUPOS.forEach((g, i) => filas.append(h('tr', { class: i === sel ? 'sel' : '' }, h('td', {}, g.id), h('td', {}, dos(g.antes)), h('td', {}, dos(g.despues)), h('td', {}, estados[i].listo ? '✓' : ''))));
  }
  function pintar() {
    const g = GRUPOS[sel], s = estados[sel];
    entDm.value = s.txDm; entPct.value = s.txPct;
    causas.querySelectorAll('button').forEach((b) => b.classList.toggle('primario', b.dataset.causa === s.causa));
    ley.querySelectorAll('button').forEach((b) => b.classList.toggle('primario', b.dataset.ley === s.ley));
    seg.poner(String(sel));
    pintarTabla();
    mostrarResultado();
    bloqueMejora.hidden = !estados.some((x) => x.listo);
    platos.forEach((m, i) => { m.color.set(i === sel ? '#F59E0B' : '#D5D9DE'); m.emissive.set(i === sel ? '#5A3A00' : '#000000'); });
    GRUPOS.forEach((gg, i) => {
      escribir(tl, pantallas[i], `${dos(gg.antes)} → ${estados[i].listo ? dos(gg.despues) : '?'} g`);
      fuera[i].visible = estados[i].listo;
    });
    escribir(tl, titulo, `Grupo ${g.id}: ${g.montaje.toLowerCase()} · ${dos(g.antes)} g → ${dos(g.despues)} g`);
    relato.visible = s.listo;
    escribir(tl, relato, `Grupo ${g.id}: ${g.fue}`);
  }
  function elegir(i) {
    if (i === sel) return;
    guardarTexto();
    sel = i;
    pintar();
    anunciar();
  }
  const guardarTexto = () => { estados[sel].txDm = entDm.value; estados[sel].txPct = entPct.value; };
  const revisar = (entrada, correcto, trampas) => {
    const dado = leerNumero(entrada);
    return diagnostico(Number.isFinite(dado) ? Math.abs(dado) : dado, correcto, trampas);
  };
  function mostrarResultado() {
    const g = GRUPOS[sel], s = estados[sel];
    const partes = [];
    if (s.dm) partes.push(MENSAJE.dm[s.dm]);
    if (s.pct) partes.push(MENSAJE.pct[s.pct]);
    if (s.causa) partes.push(s.causa === g.causa ? '✓ causa' : 'La causa no es esa: mire el montaje.');
    if (s.ley) partes.push(s.ley === 'si' ? '✓ se cumple' : 'La ley se cumple: lo que falta salió del matraz o es un efecto del aire o de la balanza.');
    const bien = s.listo;
    res.hidden = !partes.length;
    res.dataset.tipo = bien ? 'ok' : 'alerta';
    res.dataset.diag = bien ? 'bien' : 'pendiente';
    res.innerHTML = `<span class="ne-ico" aria-hidden="true"></span><span class="ne-txt">${bien ? `✓ Todo correcto. ${g.fue}` : partes.join(' · ')}</span>`;
  }
  function comprobar() {
    guardarTexto();
    const g = GRUPOS[sel], s = estados[sel], c = cuentasGrupo(g);
    s.dm = s.txDm.trim() ? revisar(s.txDm, c.dm, []) : '';
    s.pct = s.txPct.trim() ? revisar(s.txPct, redondear(c.pct, 4), [{ id: 'sinCien', valor: c.dm / g.antes }]) : '';
    const antes = s.listo;
    s.listo = s.dm === 'bien' && s.pct === 'bien' && s.causa === g.causa && s.ley === 'si';
    if (!s.listo) sonido.tocar('aviso'); else if (!antes) sonido.tocar('acierto');
    if (s.listo && !antes) hito('conservacion/datos', g.id);
    pintar();
    anunciar();
  }
  function anunciar() {
    const n = estados.filter((x) => x.listo).length, g = GRUPOS[sel];
    if (n === GRUPOS.length) app.anuncio.guia('¡Los cuatro grupos resueltos! Elija una mejora y pruébela en “Abierto o cerrado”.');
    else app.anuncio.guia(estados[sel].listo ? `Grupo ${g.id} resuelto. Siga con otro grupo (${n} de ${GRUPOS.length}).` : `Grupo ${g.id}: calcule la diferencia, el porcentaje y elija la causa.`);
  }
  pintar(); anunciar();

  app.ganchos.respuesta = () => `Grupo ${GRUPOS[sel].id}: ${GRUPOS[sel].fue}`;
  app.extra.vida = { grupo: () => GRUPOS[sel].id, resueltos: () => estados.filter((x) => x.listo).length, listo: () => estados[sel].listo };

  return {
    actualizar(dt, t) {
      clics.actualizar(dt, t);
      gasB.forEach((m, i) => { m.position.y = 0.45 + (i % 2) * 0.6 + Math.sin(t * 1.2 + i) * 0.1; });
      gasD.forEach((m, i) => { m.position.y = 0.35 + i * 0.6 + Math.sin(t * 1.5 + i) * 0.1; });
      punta.position.y = 1.45 + Math.sin(t * 2) * 0.05;
    },
    alPasar: (ray) => clics.alPasar(ray),
    alTocar: (ray) => clics.alTocar(ray),
    caja: () => caja,
    salir() { clics.limpiar(); app.anuncio.quitar(); tl.salir(); },
  };
}
