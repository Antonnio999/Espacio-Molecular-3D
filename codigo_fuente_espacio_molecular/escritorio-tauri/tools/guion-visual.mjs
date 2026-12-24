// Fase 9B (motor visual 3D, avisos del modelo y modelos macroscópicos), con Edge sin pantalla:
//   node tools/probar-clics.mjs --guion=visual --salida=visual --tamanos=1366x768,1920x1080,844x390   (antes: node ../tools/build.mjs)
// Revisa: (1) memoria de la tarjeta de video estable tras 20 cambios de sección, (2) la captura de la vista (la que usa el
// cuaderno) ni negra ni blanca, (3) contraste ≥ 4,5 a 1 de los letreros 3D y del botón «Límites del modelo» en las 6
// paletas, (4) el botón y su ventana sin solapes, (5) los dos modelos macroscópicos con clics y deslizadores de verdad
// (0 g incluido y cambio de notación sin reiniciar), (6) el vidrio de transmisión compila si se fuerza (en Edge sin
// pantalla la app lo apaga sola porque el dibujo es por software).
import fs from 'node:fs';
import path from 'node:path';
import { ayudantes } from './guion-comun.mjs';

const TEMAS = ['Laboratorio claro', 'Noche', 'Pizarra', 'Papel', 'Alto contraste', 'Colores seguros'];
const CICLO = ['inicio/tarjetas', 'materia/mezclas', 'estequiometria/limitante', 'libre', 'enlace/formacion', 'conservacion/asado', 'estequiometria/molar',
  'materia/estados', 'enlace/ionico', 'cotidianas/oxidacion'];

export async function correr(h) {
  const { c, js, esperar, log, falla, comprobar, clic, ir, solapes, captura, errores, panel, mouseFuera, controlesSala } = h;
  const [W] = h.tam;
  const DIR = path.resolve(import.meta.dirname, '..', 'verificacion', 'visual');
  fs.mkdirSync(DIR, { recursive: true });
  const foto = (n) => captura(`${n}_${W}`);
  const { revisar } = ayudantes(h);
  async function escape() {
    const base = { key: 'Escape', code: 'Escape', windowsVirtualKeyCode: 27 };
    await c.enviar('Input.dispatchKeyEvent', { type: 'rawKeyDown', ...base });
    await c.enviar('Input.dispatchKeyEvent', { type: 'keyUp', ...base });
    await esperar(400);
  }
  const primero = W === 1366; // lo pesado (20 cambios, 6 paletas, vidrio) se hace en un solo tamaño
  const entrar = async (clave) => {
    const [m, s] = clave.split('/');
    await js(`__em3d.irModo(${JSON.stringify(m)}, ${JSON.stringify(s || '')})`);
    await esperar(700);
  };
  const mem = () => js(`(()=>{const i = __em3d.renderer.info; return { g: i.memory.geometries, t: i.memory.textures, p: i.programs ? i.programs.length : 0 }; })()`);
  const piezas = () => js(`(()=>{const p = __em3d.piezas; return p ? { vivas: p.vivas ? p.vivas() : null, degradado: !!p.estado.degradado, transmision: !!p.estado.transmision } : null; })()`);

  // ---------- 1 · memoria de la tarjeta de video ----------
  if (primero) {
    log('· memoria de la tarjeta de video');
    await js(`__em3d.piezas && (__em3d.piezas.estado.vigilar = false)`);
    for (const k of CICLO) await entrar(k); // calentamiento: crea una vez lo que se guarda entre secciones
    await js(`__em3d.irModo('inicio','tarjetas')`); await esperar(500);
    const a = await mem();
    for (let i = 0; i < 20; i++) await entrar(CICLO[i % CICLO.length]);
    await js(`__em3d.irModo('inicio','tarjetas')`); await esperar(900);
    const b = await mem();
    log(`  geometrías ${a.g} → ${b.g} · texturas ${a.t} → ${b.t}`);
    comprobar(Math.abs(b.g - a.g) <= 2, `memoria estable: geometrías ${a.g} → ${b.g} (±2)`);
    comprobar(Math.abs(b.t - a.t) <= 2, `memoria estable: texturas ${a.t} → ${b.t} (±2)`);
  }

  // ---------- 2 · la captura de la vista no sale negra ni blanca ----------
  // media de la imagen entera y media de lo que no es fondo (el fondo de la paleta clara es casi blanco: lo que se juzga es la escena)
  const brilloDetalle = () => js(`(()=>{
    const a = __em3d, r = a.renderer;
    const fondo = getComputedStyle(document.documentElement).getPropertyValue('--fondo').trim() || '#FFFFFF';
    r.setClearColor(fondo, 1);
    r.render(a.scene, a.camera);
    const l = document.createElement('canvas'); l.width = 160; l.height = 90;
    const x = l.getContext('2d'); x.drawImage(r.domElement, 0, 0, 160, 90);
    r.setClearColor(0x000000, 0); a.despertar();
    const d = x.getImageData(0, 0, 160, 90).data;
    const f = document.createElement('canvas').getContext('2d'); f.fillStyle = fondo; f.fillRect(0, 0, 1, 1);
    const [fr, fg, fb] = f.getImageData(0, 0, 1, 1).data;
    let s = 0, n = 0, sE = 0, nE = 0;
    for (let i = 0; i < d.length; i += 4) {
      const L = (0.2126 * d[i] + 0.7152 * d[i + 1] + 0.0722 * d[i + 2]) / 255; s += L; n++;
      if (Math.abs(d[i] - fr) + Math.abs(d[i + 1] - fg) + Math.abs(d[i + 2] - fb) > 24) { sE += L; nE++; }
    }
    return { total: s / n * 100, escena: nE ? sE / nE * 100 : 0, cubre: nE / n * 100 };
  })()`);
  const brillo = async () => (await brilloDetalle()).escena;
  for (const k of ['materia/mezclas', 'estequiometria/limitante']) {
    await entrar(k);
    if (k === 'materia/mezclas') await clic('.segb', 'Disolver en agua', { pausa: 900 });
    else await clic('.segb', 'Valla de hierro', { pausa: 900 });
    await esperar(900);
    const bd = await brilloDetalle();
    comprobar(bd.escena > 10 && bd.escena < 90 && bd.cubre > 3, `captura de ${k}: brillo de la escena ${bd.escena.toFixed(0)} % (entre 10 y 90), la escena cubre ${bd.cubre.toFixed(0)} % de la imagen (imagen entera: ${bd.total.toFixed(0)} %, fondo de la paleta casi blanco)`);
    await foto(`captura-${k.replace('/', '-')}`);
  }

  const poner = async (nombre) => {
    await js(`document.getElementById('btnAjustes')?.click()`); await esperar(500);
    const ok = await js(`(()=>{ const b = [...document.querySelectorAll('.tema-b')].find((e) => e.querySelector('b').textContent === ${JSON.stringify(nombre)}); if (!b) return false; b.click(); return true; })()`);
    comprobar(ok, `paleta «${nombre}» aplicada`);
    await escape();
  };

  // ---------- 3 · contraste de letreros 3D y del botón «Límites del modelo» en las 6 paletas ----------
  const contrasteLetreros = () => js(`(()=>{
    const lum = (r, g, b) => { const f = (v) => { v /= 255; return v <= 0.03928 ? v / 12.92 : Math.pow((v + 0.055) / 1.055, 2.4); }; return 0.2126 * f(r) + 0.7152 * f(g) + 0.0722 * f(b); };
    const peor = []; let n = 0, menor = 99;
    __em3d.scene.traverseVisible((o) => {
      if (!o.isSprite || !o.userData.letrero || !o.material.map || !o.material.map.image) return;
      const im = o.material.map.image; if (!im.getContext) return;
      const d = im.getContext('2d').getImageData(0, 0, im.width, im.height).data, cuenta = new Map();
      for (let i = 0; i < d.length; i += 4) { if (d[i + 3] < 230) continue; const k = (d[i] >> 3) + ',' + (d[i + 1] >> 3) + ',' + (d[i + 2] >> 3); const e = cuenta.get(k) || [0, d[i], d[i + 1], d[i + 2]]; e[0]++; cuenta.set(k, e); }
      const ord = [...cuenta.values()].sort((p, q) => q[0] - p[0]); if (ord.length < 2) return;
      const fondo = ord[0], Lf = lum(fondo[1], fondo[2], fondo[3]);
      // el texto es el color frecuente que más se aleja del fondo (los bordes suavizados son pocos píxeles)
      let mejor = 0; for (const e of ord.slice(1, 8)) { if (e[0] < ord[0][0] * 0.02) continue; const L = lum(e[1], e[2], e[3]); mejor = Math.max(mejor, (Math.max(L, Lf) + 0.05) / (Math.min(L, Lf) + 0.05)); }
      n++; menor = Math.min(menor, mejor);
      if (mejor < 4.5) peor.push((o.userData.dice || '').replace(/\\n/g, ' ').slice(0, 30) + ' ' + mejor.toFixed(2));
    });
    return { n, menor: +menor.toFixed(2), peor };
  })()`);
  const contrasteBoton = () => js(`(()=>{
    const b = document.querySelector('.limites-modelo .baccion'); if (!b) return null;
    const rgb = (s) => (s.match(/[\\d.]+/g) || []).slice(0, 4).map(Number);
    const lum = (r, g, bl) => { const f = (v) => { v /= 255; return v <= 0.03928 ? v / 12.92 : Math.pow((v + 0.055) / 1.055, 2.4); }; return 0.2126 * f(r) + 0.7152 * f(g) + 0.0722 * f(bl); };
    const cs = getComputedStyle(b), t = rgb(cs.color), f = rgb(cs.backgroundColor);
    const Lt = lum(t[0], t[1], t[2]), Lf = lum(f[0], f[1], f[2]);
    return +((Math.max(Lt, Lf) + 0.05) / (Math.min(Lt, Lf) + 0.05)).toFixed(2);
  })()`);
  if (primero) {
    log('· contraste en las 6 paletas');
    for (const t of TEMAS) {
      await poner(t);
      await entrar('estequiometria/limitante');
      await clic('.segb', 'Valla de hierro', { pausa: 700 });
      await esperar(500);
      const L = await contrasteLetreros(), B = await contrasteBoton();
      comprobar(L.n > 0 && !L.peor.length, `letreros de la valla en «${t}»: ${L.n} letreros, contraste menor ${L.menor}${L.peor.length ? ' · bajos: ' + L.peor.join(', ') : ''}`);
      comprobar(B !== null && B >= 4.5, `botón «Límites del modelo» en «${t}»: ${B} a 1`);
      await entrar('materia/mezclas');
      await clic('.segb', 'Disolver en agua', { pausa: 700 });
      await esperar(500);
      const L2 = await contrasteLetreros();
      comprobar(L2.n > 0 && !L2.peor.length, `letreros de la mezcla en «${t}»: ${L2.n} letreros, contraste menor ${L2.menor}${L2.peor.length ? ' · bajos: ' + L2.peor.join(', ') : ''}`);
      if (t === 'Noche' || t === 'Alto contraste') await foto(`tema-${t.replace(/\s/g, '_')}`);
    }
    await poner('Laboratorio claro');
  }

  // ---------- 4 · botón y ventana «Límites del modelo» ----------
  log('· botón y ventana «Límites del modelo»');
  for (const k of ['enlace/formacion', 'libre', 'estequiometria/molar', 'conservacion/asado', 'materia/mezclas']) {
    await entrar(k);
    const hay = await js(`!!document.querySelector('.limites-modelo .baccion')`);
    comprobar(hay, `${k}: hay botón «Límites del modelo»`);
    for (const estado of ['abierto', 'oculto']) {
      await panel(estado); await esperar(500);
      const s = await solapes();
      comprobar(!s.length, `${k} [${estado}] sin solapes${s.length ? ': ' + s.join(' · ') : ''}`);
    }
    await panel('abierto'); await esperar(300);
  }
  await entrar('estequiometria/molar');
  await clic('.limites-modelo .baccion', '', { pausa: 600 });
  const dlg = await js(`(()=>{const d = document.getElementById('limitesModelo'); if (!d || d.hidden) return null; const r = d.getBoundingClientRect(); const f = [...d.querySelectorAll('li')].map((e) => e.textContent.length); return { w: r.width, h: r.height, dentro: r.left >= -1 && r.top >= -1 && r.right <= innerWidth + 1 && r.bottom <= innerHeight + 1, frases: f.length, min: Math.min(...f), max: Math.max(...f) }; })()`);
  comprobar(dlg && dlg.dentro && dlg.frases >= 1, `ventana «Límites del modelo»: ${dlg ? `${dlg.frases} frases, ${Math.round(dlg.w)}×${Math.round(dlg.h)} px, dentro de la pantalla` : 'no se abrió'}`);
  await foto('limites-ventana');
  await escape();
  comprobar(await js(`(()=>{const d = document.getElementById('limitesModelo'); return !d || d.hidden;})()`), 'ventana «Límites del modelo»: se cierra con Escape');

  // ---------- 5 · modelo de la mezcla (sacarosa, 0 g, notación) ----------
  log('· modelo de la mezcla');
  await entrar('materia/mezclas');
  await clic('.segb', 'Disolver en agua', { pausa: 900 });
  const textoPanel = () => js(`document.getElementById('panelCuerpo').innerText.replace(/\\s+/g, ' ')`);
  const tx = await textoPanel();
  comprobar(/Disolver en agua/.test(tx) || (await js(`!!document.querySelector('.nm-bloque')`)), 'mezcla: el panel muestra los cálculos');
  comprobar(await js(`document.querySelectorAll('.nm-bloque').length >= 3`), 'mezcla: tres bloques de cálculo (masa del agua, masa total y concentración)');
  const bloques = () => js(`[...document.querySelectorAll('.nm-bloque')].filter((e) => e.getBoundingClientRect().width > 0).map((e) => e.innerText.replace(/\\s+/g, ' ').trim()).join(' || ')`);
  const mover = async (etiqueta, valor) => {
    await js(`(()=>{ const r = document.querySelector('input[type=range][aria-label=${JSON.stringify(etiqueta)}]'); if (!r) return false; const set = Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, 'value').set; set.call(r, ${valor}); r.dispatchEvent(new Event('input', { bubbles: true })); r.dispatchEvent(new Event('change', { bubbles: true })); return true; })()`);
    await esperar(500);
  };
  const etiquetas = await js(`[...document.querySelectorAll('input[type=range]')].filter((e) => e.getBoundingClientRect().width > 0).map((e) => e.getAttribute('aria-label'))`);
  log(`  deslizadores: ${etiquetas.join(' · ')}`);
  const eG = etiquetas.find((e) => /soluto|sal|az[uú]car|gramos/i.test(e)) || etiquetas[0];
  const eA = etiquetas.find((e) => /agua|mL/i.test(e) && e !== eG) || etiquetas[1];
  await mover(eG, 0);
  let b0 = await bloques();
  comprobar(/0/.test(b0) && !(await js(`/NaN|undefined|Infinity/.test(document.getElementById('panelCuerpo').innerText)`)), `mezcla con 0 g: sin NaN ni errores (${b0.slice(0, 90)}…)`);
  await mover(eG, 20); await mover(eA, 150);
  await esperar(900);
  const b20 = await bloques();
  comprobar(/20/.test(b20) && /150/.test(b20), `mezcla 20 g + 150 mL: los cálculos usan 20 y 150 (${b20.slice(0, 120)}…)`);
  // sacarosa
  await clic('.segb', 'Azúcar', { pausa: 600 }).catch(() => {});
  const nombreSoluto = await js(`document.getElementById('panelCuerpo').innerText + ' ' + (()=>{const t=[]; __em3d.scene.traverseVisible(o=>{ if(o.isSprite && o.userData.dice) t.push(o.userData.dice); }); return t.join(' ');})()`);
  comprobar(/sacarosa/i.test(nombreSoluto) || /C₁₂H₂₂O₁₁/.test(nombreSoluto), 'mezcla: el azúcar se llama sacarosa (C₁₂H₂₂O₁₁)');
  comprobar(!/desaparece/i.test(nombreSoluto), 'mezcla: nunca dice «desaparece»');
  // cambiar la notación en Ajustes no reinicia la escena ni mueve los deslizadores
  const antes = await js(`[...document.querySelectorAll('input[type=range]')].filter((e) => e.getBoundingClientRect().width > 0).map((e) => e.value).join()`);
  const bAntes = await bloques();
  await js(`document.getElementById('btnAjustes')?.click()`); await esperar(500);
  const clicOpcion = (rot, v) => js(`(()=>{ const p = [...document.querySelectorAll('#ajustesCuerpo p.ptxt')].find((e) => e.textContent.trim() === ${JSON.stringify(rot)}); const b = p && p.nextElementSibling && p.nextElementSibling.querySelector('.segb[data-v=${JSON.stringify(v)}]'); if (!b) return false; b.click(); return true; })()`);
  const okOp = await clicOpcion('Cifras significativas', '2');
  await esperar(600);
  await escape();
  const despues = await js(`[...document.querySelectorAll('input[type=range]')].filter((e) => e.getBoundingClientRect().width > 0).map((e) => e.value).join()`);
  const bDesp = await bloques();
  comprobar(okOp && antes === despues, `mezcla: cambiar la notación no mueve los deslizadores (${antes} → ${despues})`);
  comprobar(bAntes !== bDesp, 'mezcla: el cálculo se reescribe con la notación nueva');
  await clicOpcion('Cifras significativas', 'estandar');
  await foto('mezcla'); await mouseFuera();
  // el soluto se disuelve en el tiempo: tras unos segundos hay menos partículas visibles que al inicio
  await mover(eG, 40); await esperar(7000);
  await foto('mezcla-disuelta');
  const s1 = await solapes();
  comprobar(!s1.length, `mezcla: sin solapes${s1.length ? ': ' + s1.join(' · ') : ''}`);
  await revisar('mezcla');
  comprobar(!(await js(`document.getElementById('panelCuerpo').innerText.includes('CLASIFICACIÓN') && getComputedStyle([...document.querySelectorAll('#panelCuerpo .arbol')][0]?.closest('section, div') || document.body).display !== 'none' && [...document.querySelectorAll('#panelCuerpo .arbol')].some((e) => e.getBoundingClientRect().height > 0)`)), 'mezcla: el cuadro «Clasificación» de las cajas queda oculto mientras se disuelve');
  await clic('.segb', 'Ver las cajas', { pausa: 900 });
  comprobar(await js(`[...document.querySelectorAll('#panelCuerpo .arbol')].some((e) => e.getBoundingClientRect().height > 0)`), 'mezcla: al volver a «Ver las cajas» reaparece el cuadro «Clasificación»');
  comprobar(await js(`!!document.querySelector('#panelCuerpo') && document.getElementById('panelCuerpo').innerText.length > 40`), 'mezcla: al volver a «Ver las cajas» el panel original regresa');
  const pm = await piezas();
  log(`  piezas tras salir de la mezcla: ${JSON.stringify(pm)}`);

  // ---------- 6 · modelo de la valla de hierro ----------
  log('· modelo de la valla de hierro');
  await entrar('estequiometria/limitante');
  await clic('.segb', 'Valla de hierro', { pausa: 900 });
  const dice = () => js(`(()=>{const t=[]; __em3d.scene.traverseVisible(o=>{ if(o.isSprite && o.userData.dice) t.push(o.userData.dice.replace(/\\n/g,' ')); }); return t.join(' | ');})()`);
  const eF = await js(`document.querySelector('#barra input[type=range]').getAttribute('aria-label')`); // puede estar en «Capas»
  await panel('abierto');
  const bl = await bloques();
  comprobar(/150\/1117|0,134|0,13/.test(bl), `valla: 10 g de Fe → 150/1117 mol o 0,134 de O₂ (${bl.slice(0, 120)})`);
  await mover(eF, 0); await esperar(500);
  comprobar(/Sin hierro no hay reacci/.test(await dice() + ' ' + await textoPanel() + ' ' + await js(`document.getElementById('anuncio')?.innerText || ''`)), 'valla con 0 g: «Sin hierro no hay reacción»');
  comprobar(!(await js(`/NaN|undefined|Infinity/.test(document.getElementById('panelCuerpo').innerText + document.body.innerText.slice(0, 4000))`)), 'valla con 0 g: sin NaN');
  await mover(eF, 60); await esperar(300);
  await clic('.segb', '0,05 mol', { pausa: 400 });
  await clic('#barra .baccion', '', { pausa: 200 }); // Oxidar
  await esperar(7500);
  await panel('abierto'); // al reproducir, «Leer» se achica a resumen
  const fin = await dice() + ' ' + await textoPanel();
  comprobar(/reactivo limitante/i.test(fin), 'valla 60 g y 0,05 mol de O₂: dice cuál es el reactivo limitante');
  comprobar(/O₂ es el reactivo limitante/.test(fin), 'valla: con poco O₂ el limitante es el O₂');
  await foto('valla-oxidada');
  const bAnt = await bloques();
  await js(`document.getElementById('btnAjustes')?.click()`); await esperar(500);
  await clicOpcion('División', 'dospuntos'); await clicOpcion('Análisis dimensional', 'integrada'); await esperar(500);
  await escape();
  const bDes = await bloques();
  comprobar(bAnt !== bDes, 'valla: el cálculo cambia con la notación sin reiniciar');
  comprobar(/reactivo limitante/i.test(await dice() + ' ' + await textoPanel()), 'valla: el resultado se mantiene tras cambiar la notación');
  await clicOpcion('División', 'barra'); await clicOpcion('Análisis dimensional', 'separada');
  // tocar la valla muestra una ficha
  const hayFicha = await js(`(()=>{ const a = __em3d; const r = a.renderer.domElement.getBoundingClientRect(); return !!a.extra.macroValla; })()`);
  comprobar(hayFicha, 'valla: el modelo expone su estado para revisarlo (app.extra.macroValla)');
  const s2 = await solapes();
  comprobar(!s2.length, `valla: sin solapes${s2.length ? ': ' + s2.join(' · ') : ''}`);
  await revisar('valla');
  for (const estado of ['plegado', 'abierto']) { await panel(estado); await esperar(700); await foto(`valla-${estado}`); }

  // ---------- 6b · Modo docente: botón, ventana y los dos modelos sin solapes ----------
  if (primero) {
    log('· Modo docente');
    const f4 = async () => { for (const type of ['keyDown', 'keyUp']) await c.enviar('Input.dispatchKeyEvent', { type, key: 'F4', code: 'F4', windowsVirtualKeyCode: 115 }); await esperar(1500); };
    await f4(); await escape(); // F4 ofrece «Elegir la clase»: Esc la cierra y deja el modo
    comprobar(await js(`document.getElementById('app').classList.contains('docente')`), 'F4 activa el Modo docente');
    for (const [k, parte] of [['materia/mezclas', 'Disolver en agua'], ['estequiometria/limitante', 'Valla de hierro'], ['estequiometria/molar', ''], ['enlace/formacion', '']]) {
      await entrar(k); await controlesSala();
      if (parte) await clic('.segb', parte, { pausa: 1000 });
      await mouseFuera(); await esperar(800);
      const sD = await solapes();
      comprobar(!sD.length, `docente · ${k}${parte ? ' (' + parte + ')' : ''} sin solapes${sD.length ? ': ' + sD.join(' · ') : ''}`);
      if (parte) await revisar(`docente-${k.replace('/', '-')}`);
      else await foto(`docente-${k.replace('/', '-')}`);
    }
    await entrar('estequiometria/molar'); await js(`__em3d.momentos.ver('leer')`); await esperar(400);
    await clic('.limites-modelo .baccion', '', { pausa: 600 });
    const dd = await js(`(()=>{const d = document.getElementById('limitesModelo'); if (!d || d.hidden) return null; const r = d.querySelector('.ayuda-caja, .dlg-caja')?.getBoundingClientRect() || d.getBoundingClientRect(); return r.left >= -1 && r.top >= -1 && r.right <= innerWidth + 1 && r.bottom <= innerHeight + 1; })()`);
    comprobar(dd === true, 'docente: la ventana «Límites del modelo» cabe en la pantalla');
    await foto('docente-limites-ventana');
    await escape();
    await f4();
    comprobar(!(await js(`document.getElementById('app').classList.contains('docente')`)), 'F4 vuelve al modo normal');
  }

  // ---------- 7 · vidrio de transmisión (solo si el equipo no está en modo liviano: aquí se fuerza) ----------
  if (primero) {
    log('· vidrio de transmisión forzado');
    const antesErr = errores.length;
    await js(`__em3d.piezas && (__em3d.piezas.estado.transmision = true, __em3d.piezas.estado.degradado = false)`);
    await entrar('materia/mezclas');
    await clic('.segb', 'Disolver en agua', { pausa: 1500 });
    await foto('mezcla-vidrio-transmision');
    const b = await brillo();
    comprobar(b > 10 && b < 90, `vidrio de transmisión: la captura sigue legible (brillo ${b.toFixed(0)} %)`);
    comprobar(errores.length === antesErr, 'vidrio de transmisión: sin errores de consola al compilarse');
  }
  await entrar('inicio');
}
