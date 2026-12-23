// Arranque y cierre del Edge de prueba (sin ventana). Lo comparten verificar-v2.mjs y probar-clics.mjs.
// Solo cierra el navegador que él mismo abrió, y borra su perfil de prueba.
import { spawn } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';
import { pathToFileURL } from 'node:url';
import { Cdp, esperar } from './cdp.mjs';

export const SECCIONES = [
  'inicio-tarjetas', 'inicio-mapa',
  'libre', 'materia-estados', 'materia-mezclas',
  'entorno-universo', 'entorno-cuerpo', 'entorno-aire', 'entorno-corteza', 'entorno-chon', 'entorno-bio', 'entorno-litio',
  'vida-tierra', 'vida-carbono', 'vida-nitrogeno', 'vida-cadenas', 'vida-traza', 'vida-recursos',
  'modelos-cuatro', 'modelos-democrito', 'modelos-leyes', 'modelos-dalton', 'modelos-thomson', 'modelos-millikan', 'modelos-rutherford', 'modelos-bohr', 'modelos-cuantico', 'modelos-chadwick', 'modelos-comparar',
  'atomo-armar', 'atomo-isotopos', 'atomo-particulas',
  'tabla-tabla3d', 'tabla-historia', 'tabla-propiedades', 'tabla-alcalinos', 'tabla-armar',
  'sustancias-zoom', 'sustancias-clasificar', 'sustancias-alotropos',
  'enlace-formacion', 'enlace-octeto', 'enlace-prediccion', 'enlace-covalente', 'enlace-ionico', 'enlace-metalico', 'enlace-redes', 'enlace-propiedades',
  'fuerzas-geometria', 'fuerzas-polaridad', 'fuerzas-puentes', 'fuerzas-dipolo',
  'experimentos-electrica', 'experimentos-globo', 'experimentos-llama', 'experimentos-calor', 'experimentos-conveccion', 'experimentos-temperatura', 'cargas-electroscopio', 'cargas-riesgos', 'circuitos-circuito', 'circuitos-casa',
  'generacion-pila', 'generacion-panel', 'generacion-generador', 'generacion-matriz',
  'cotidianas-evidencias', 'cotidianas-fermentacion', 'cotidianas-combustion', 'cotidianas-oxidacion', 'cotidianas-rapidez', 'cotidianas-tipos', 'cotidianas-neutralizacion', 'cotidianas-atmosfera',
  'reacciones',
  'estequiometria-mol', 'estequiometria-molar', 'estequiometria-proporciones', 'estequiometria-limitante', 'estequiometria-rendimiento', 'estequiometria-fotosintesis', 'estequiometria-formula',
  'conservacion-abierto', 'conservacion-asado', 'conservacion-datos',
  'nomenclatura-fabrica', 'nomenclatura-estados', 'nomenclatura-formacion', 'nomenclatura-clasificar', 'nomenclatura-nombres', 'nomenclatura-casa',
  'desafios',
];

// --parte=2/3: el segundo tercio de la lista, para repartir un recorrido largo entre varias copias (cada una con su --puerto)
export function parteDe(lista, parte) {
  const m = /^(\d+)\/(\d+)$/.exec(parte || '');
  if (!m) return lista;
  const [i, n] = [+m[1], +m[2]];
  if (i < 1 || i > n) { console.error(`--parte=${parte} no existe`); process.exit(2); }
  return lista.slice(Math.floor(lista.length * (i - 1) / n), Math.floor(lista.length * i / n));
}

// cajas de la interfaz que no se deben pisar entre sí
export const JS_SOLAPES = `(()=>{
  const sel = '#panel, #vistaCtl, #btnMenu, #arribaCentro .selector-grande, #arribaCentro .btn-centro, #arribaCentro .instruccion, #arribaCentro .franja, #arribaCentro .fila-centro, #anuncio, .preguntas-btn, .preguntas-caja, #graficoVivo, #barra > *, .panel-der, #ficha, #hotbar, #desafio, .ficha-enlace, .geo-flotante, .pt-marca h1, .pt-filtro, .pt-tarjetas, .pt-mapa, .pt-pie, .pt-inst, .pt-esquina, .pt-temas, .tablero';
  // La portada de un celular chico se desliza (con-scroll): se mide con ella al final, donde la paleta fija no debe
  // tapar nada; lo que queda más arriba o más abajo se alcanza deslizando, no está “fuera de la pantalla”
  const portada = document.getElementById('portada'), desliza = !!portada && !portada.hidden && portada.classList.contains('con-scroll');
  const antes = desliza ? portada.scrollTop : 0;
  if (desliza) portada.scrollTop = portada.scrollHeight;
  const alcanzable = (e) => desliza && portada.contains(e) && !e.closest('.pt-temas');
  const cajas = [...new Set(document.querySelectorAll(sel))].filter(e => !e.hidden && e.getBoundingClientRect().width > 0 && getComputedStyle(e).visibility !== 'hidden')
    .map(e => ({ n: (e.id || e.className || e.tagName).toString().split(' ')[0], r: e.getBoundingClientRect(), e }));
  const out = [];
  for (let i = 0; i < cajas.length; i++) for (let j = i + 1; j < cajas.length; j++) {
    const a = cajas[i], b = cajas[j];
    if (a.e.contains(b.e) || b.e.contains(a.e)) continue;
    const ix = Math.min(a.r.right, b.r.right) - Math.max(a.r.left, b.r.left), iy = Math.min(a.r.bottom, b.r.bottom) - Math.max(a.r.top, b.r.top);
    if (ix > 2 && iy > 2) out.push(a.n + ' ∩ ' + b.n + ' (' + Math.round(ix) + '×' + Math.round(iy) + ')');
  }
  const W = innerWidth, H = innerHeight;
  for (const a of cajas) if (a.r.left < -1 || a.r.right > W + 1 || (!alcanzable(a.e) && (a.r.top < -1 || a.r.bottom > H + 1))) out.push(a.n + ' se sale de la pantalla');
  if (desliza) portada.scrollTop = antes;
  return out;
})()`;

/**
 * Abre Edge sin ventana con la página de prueba cargada.
 * Devuelve { c, errores, donde(d), tam([w, h]), ir(seccion), terminar(codigo) }.
 */
export async function abrirEdge({ aqui, pagina, url = '', puerto = 9336, prefijo = 'v2' }) {
  const SUELTO = pagina;
  if (!url && !fs.existsSync(SUELTO)) { console.error('Falta', SUELTO, '→ correr antes: node tools/build.mjs'); process.exit(2); }
  const PERFIL = path.join(aqui, 'verificacion', `.perfil-${prefijo}-${process.pid}`);
  fs.rmSync(PERFIL, { recursive: true, force: true });
  // un Edge de una prueba anterior en el mismo puerto contestaría por el nuevo: mejor avisar
  const ocupado = await fetch(`http://127.0.0.1:${puerto}/json/version`).then(() => true, () => false);
  if (ocupado) { console.error(`El puerto ${puerto} ya está ocupado (¿quedó una prueba anterior abierta?)`); process.exit(2); }

  const nav = ['C:\\Program Files (x86)\\Microsoft\\Edge\\Application\\msedge.exe', 'C:\\Program Files\\Microsoft\\Edge\\Application\\msedge.exe'].find((r) => fs.existsSync(r));
  if (!nav) { console.error('No se encontró Microsoft Edge'); process.exit(2); }
  const edge = spawn(nav, ['--headless=new', `--remote-debugging-port=${puerto}`, `--user-data-dir=${PERFIL}`, '--window-size=1920,1080',
    '--no-first-run', '--no-default-browser-check', '--disable-extensions', '--ignore-gpu-blocklist', '--enable-gpu', '--hide-scrollbars', 'about:blank'], { stdio: 'ignore' });

  let c = null, cerrando = false;
  // se cierra el navegador entero (con sus procesos hijos) y se borra el perfil de prueba
  const terminar = async (codigo) => {
    if (cerrando) return; cerrando = true;
    try { if (c) await Promise.race([c.enviar('Browser.close'), esperar(3000)]); } catch { /* nada */ }
    try { edge.kill(); } catch { /* nada */ }
    await esperar(600);
    try { fs.rmSync(PERFIL, { recursive: true, force: true, maxRetries: 8, retryDelay: 400 }); } catch { /* quedó en uso */ }
    process.exit(codigo);
  };
  // si la prueba falla a medio camino (o la detienen), el navegador de prueba no queda abierto
  for (const ev of ['uncaughtException', 'unhandledRejection']) process.once(ev, (e) => { console.error(e); terminar(3); });
  for (const ev of ['SIGINT', 'SIGTERM', 'SIGHUP']) process.once(ev, () => terminar(4));

  let hoja = null;
  for (let i = 0; i < 200 && !hoja; i++) {
    try { hoja = (await (await fetch(`http://127.0.0.1:${puerto}/json/list`)).json()).find((t) => t.type === 'page'); } catch { /* todavía no */ }
    if (!hoja) await esperar(100);
  }
  if (!hoja) { console.error('Edge no abrió el puerto de pruebas'); await terminar(3); }

  c = await Cdp.conectar(hoja.webSocketDebuggerUrl);
  const errores = [];
  let dondeAhora = 'carga';
  await c.enviar('Runtime.enable');
  await c.enviar('Log.enable');
  await c.enviar('Page.enable');
  c.on('Runtime.exceptionThrown', (p) => errores.push(`[${dondeAhora}] excepción: ${p.exceptionDetails.exception?.description || p.exceptionDetails.text}`));
  c.on('Runtime.consoleAPICalled', (p) => { if (p.type === 'error' || p.type === 'warning' || p.type === 'assert') errores.push(`[${dondeAhora}] console.${p.type}: ${p.args.map(a => a.value ?? a.description).join(' ')}`); });
  c.on('Log.entryAdded', (p) => { if (p.entry.level === 'error') errores.push(`[${dondeAhora}] ${p.entry.text} ${p.entry.url || ''}`); });

  const tam = async ([w, h]) => { await c.enviar('Emulation.setDeviceMetricsOverride', { width: w, height: h, deviceScaleFactor: 1, mobile: false }); await esperar(350); };
  const lista = async () => {
    for (let i = 0; i < 150; i++) {
      await esperar(100);
      if (await c.eval(`!!window.__em3d && !document.getElementById('carga')`).catch(() => false)) return true;
    }
    return false;
  };
  const abrirPagina = async () => { await c.enviar('Page.navigate', { url: url || pathToFileURL(SUELTO).href }); await lista(); };
  const ir = async (seccion, pausa = 1300) => {
    const [id, ...resto] = seccion.split('-');
    dondeAhora = seccion;
    await c.eval(`__em3d.irModo(${JSON.stringify(id)}, ${resto.length ? JSON.stringify(resto.join('-')) : 'null'})`);
    await esperar(pausa);
  };
  await tam([1366, 768]);
  await abrirPagina();

  return { c, errores, tam, ir, terminar, abrirPagina, lista, donde: (d) => { dondeAhora = d; } };
}
