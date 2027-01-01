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
  'nomenclatura-fabrica', 'nomenclatura-estados', 'nomenclatura-formacion', 'nomenclatura-clasificar', 'nomenclatura-nombres', 'nomenclatura-casa', 'nomenclatura-pigmentos',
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
  // en escritorio y sala el riel y la barra son una sola pieza; en el celular, cada cápsula cuenta por su lado
  const cel = !!window.__em3d && __em3d.compacto();
  const sel = (cel ? '#btnMenu, #btnCasa, #arribaIzq > .panel-cab, #vistaCtl, #pie > *, #barra > *, ' : '#arribaIzq, #barra, ') + '#btnFigura, #pizBarra, #hojaAtomos, #panel, #arribaCentro .selector-grande, #arribaCentro .btn-centro, #arribaCentro .instruccion, #arribaCentro .consigna, #arribaCentro .franja, #arribaCentro .fila-centro, #anuncio, .preguntas-caja, #graficoVivo, .panel-der, #ficha, #hotbar, .ecf, #desafio, .ficha-enlace, .pt-marca h1, .pt-filtro, .pt-tarjetas, .pt-mapa, .pt-pie, .pt-inst, .pt-esquina, .pt-temas, .tablero, #docTitulo, #docSalir, #docFranja, #docPregunta, #verUI, #menu, #desLista, .nom-tablon, #itrBarra';
  // el menú se abre a propósito encima de los recuadros: solo no debe tapar su propio botón ni salirse de la pantalla
  const hoja = (e) => e.matches('#panel, .panel-der, #graficoVivo, #ficha, .preguntas-caja'), tablero = (e) => e.matches('.tablero');
  const encima = (e) => e.id === 'menu', conMenu = (e) => e.id === 'btnMenu' || e.id === 'arribaIzq';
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
    // celular: la hoja que la persona abrió sube por encima del tablero, igual que sobre la escena 3D; con su × vuelve a verse
    if (cel && ((hoja(a.e) && tablero(b.e)) || (hoja(b.e) && tablero(a.e)))) continue;
    if ((encima(a.e) && !conMenu(b.e)) || (encima(b.e) && !conMenu(a.e))) continue;
    const ix = Math.min(a.r.right, b.r.right) - Math.max(a.r.left, b.r.left), iy = Math.min(a.r.bottom, b.r.bottom) - Math.max(a.r.top, b.r.top);
    if (ix > 2 && iy > 2) out.push(a.n + ' ∩ ' + b.n + ' (' + Math.round(ix) + '×' + Math.round(iy) + ')');
  }
  const W = innerWidth, H = innerHeight;
  // las piezas del Modo docente solo existen dentro del modo (y no con todo oculto ni en la portada); el riel, solo fuera
  const raizApp = document.getElementById('app'), sala = raizApp.matches('.docente:not(.en-portada, .sin-ui)');
  for (const e of document.querySelectorAll(sala ? '#arribaIzq, #pie, #chipPreset' : '.doc-ui')) if (e.checkVisibility({ visibilityProperty: true }) && e.getBoundingClientRect().width > 0) out.push((e.id || e.className) + (sala ? ' a la vista en el Modo docente' : ' a la vista fuera del Modo docente'));
  for (const a of cajas) if (a.r.left < -1 || a.r.right > W + 1 || (!alcanzable(a.e) && (a.r.top < -1 || a.r.bottom > H + 1))) out.push(a.n + ' se sale de la pantalla');
  if (desliza) portada.scrollTop = antes;
  return out;
})()`;

// Lo que JS_SOLAPES no ve: botones cortados o fuera de la vista, contenido que no se alcanza deslizando y cajas aplastadas.
// Devuelve [{ tipo, que, det }]: «tipo» y «que» identifican la falla; «det» son las medidas.
export const JS_VISTA = `(()=>{
  const out = [], app = document.getElementById('app'), W = innerWidth, H = innerHeight;
  const nombre = (e) => { const ba = e.querySelector('.ba-txt'); return (((ba && ba.textContent) || e.getAttribute('aria-label') || e.textContent || e.title || '').replace(/\\s+/g, ' ').trim().slice(0, 32)) || clase(e); };
  const clase = (e) => e.id ? '#' + e.id : '.' + (e.className.baseVal ?? e.className ?? e.tagName).toString().split(' ').filter(Boolean).slice(0, 2).join('.');
  const seVe = (e) => { const r = e.getBoundingClientRect(); return r.width > 1 && r.height > 1 && e.checkVisibility({ visibilityProperty: true, opacityProperty: true }); };
  const pon = (tipo, que, det) => { if (!out.some((x) => x.tipo === tipo && x.que === que)) out.push({ tipo, que, det }); };
  const ventana = [...document.querySelectorAll('#ayuda, #guia, #ajustes, [role=dialog][aria-modal=true]')].find((e) => !e.hidden && seVe(e));
  const portada = document.getElementById('portada'), raiz = ventana || (portada && !portada.hidden ? portada : app);

  /* 1. botones: lo que se ve de cada uno, recortado por sus cajas y por la pantalla */
  for (const e of raiz.querySelectorAll('.baccion, .btn, .segb, .rp-b, .rp-paso, .chip, .interr, .cnt-b, .cb, .rb, .vbtn, .hoja-x, .doc-b, .cl-op')) {
    if (!seVe(e)) continue;
    const r = e.getBoundingClientRect(), v = { l: r.left, t: r.top, r: r.right, b: r.bottom };
    let deslizaX = false, deslizaY = false;
    for (let p = e.parentElement; p && p !== document.documentElement; p = p.parentElement) {
      const s = getComputedStyle(p), q = p.getBoundingClientRect();
      const recX = s.overflowX !== 'visible', recY = s.overflowY !== 'visible';
      if (/auto|scroll/.test(s.overflowX) && p.scrollWidth > p.clientWidth + 1) deslizaX = true;
      if (/auto|scroll/.test(s.overflowY) && p.scrollHeight > p.clientHeight + 1) deslizaY = true;
      if (recX) { v.l = Math.max(v.l, q.left); v.r = Math.min(v.r, q.right); }
      if (recY) { v.t = Math.max(v.t, q.top); v.b = Math.min(v.b, q.bottom); }
      if (s.position === 'fixed') break;
    }
    v.l = Math.max(v.l, 0); v.t = Math.max(v.t, 0); v.r = Math.min(v.r, W); v.b = Math.min(v.b, H);
    const faltaX = r.width - Math.max(0, v.r - v.l), faltaY = r.height - Math.max(0, v.b - v.t);
    if (faltaX <= 3 && faltaY <= 3) continue;
    const det = 'falta ' + Math.round(faltaX) + '×' + Math.round(faltaY) + ' de ' + Math.round(r.width) + '×' + Math.round(r.height);
    // el botón principal de la sección se tiene que ver entero sin deslizar; los demás, al menos alcanzarse deslizando
    const principal = e.classList.contains('baccion') && e.closest('#barra, #arribaCentro');
    if (principal) pon('principal-fuera', nombre(e), det);
    else if ((faltaX > 3 && !deslizaX) || (faltaY > 3 && !deslizaY)) pon('cortado', nombre(e), det);
  }

  /* 2 y 3. cajas que se deslizan: nada parte antes de su comienzo, ni queda aplastado dentro */
  for (const p of [raiz, ...raiz.querySelectorAll('*')]) {
    if (!(p instanceof HTMLElement) || !p.clientHeight) continue;
    const s = getComputedStyle(p), dY = /auto|scroll/.test(s.overflowY), dX = /auto|scroll/.test(s.overflowX);
    if ((!dY && !dX) || !seVe(p)) continue;
    const q = p.getBoundingClientRect(), z = p.offsetHeight ? q.height / p.offsetHeight : 1;
    const y0 = q.top + p.clientTop * z - p.scrollTop * z, x0 = q.left + p.clientLeft * z - p.scrollLeft * z;
    for (const h of p.children) {
      if (!(h instanceof HTMLElement)) continue;
      const k = getComputedStyle(h), ve = seVe(h);
      // (una caja aplastada puede haber quedado en 0 px de alto: no por eso deja de contar)
      if (!ve && (k.display === 'none' || k.visibility === 'hidden' || !h.scrollHeight)) continue;
      if (/absolute|fixed|sticky/.test(k.position)) continue;
      const r = h.getBoundingClientRect();
      if (ve && dY && r.top < y0 - 3) pon('inalcanzable', clase(p) + ' › ' + clase(h), Math.round(y0 - r.top) + ' px por arriba');
      if (ve && dX && r.left < x0 - 3) pon('inalcanzable', clase(p) + ' › ' + clase(h), Math.round(x0 - r.left) + ' px por la izquierda');
      const columna = s.display.includes('flex') && s.flexDirection.startsWith('column');
      if (dY && columna && k.overflowY !== 'visible' && +k.flexShrink > 0 && h.scrollHeight > h.clientHeight + 4) {
        const tope = parseFloat(k.maxHeight); // con un alto máximo propio, deslizarse es a propósito
        if (!(tope && h.offsetHeight >= tope - 2)) pon('aplastada', clase(p) + ' › ' + clase(h), 'se ven ' + h.clientHeight + ' de ' + h.scrollHeight + ' px');
      }
    }
  }
  return out;
})()`;

// Cuánto espacio recibe el modelo: zona libre (en % de la pantalla) y alto en píxeles de la caja encuadrada.
// «sinSitio»: la interfaz deja tan poco alto que areaLibre() se rinde y entrega la pantalla completa.
export const JS_ESPACIO = `(()=>{
  const a = __em3d; if (a.modoId === 'inicio') return null;
  const z = a.areaLibre(), W = z.W, H = z.H, c = a.libreCfg, b = document.getElementById('barra');
  const sinSitio = !!z.entera && !!b && !b.hidden && b.offsetHeight > 0;
  let alto = null;
  if (c && c.caja) {
    a.camera.updateMatrixWorld(); let y0 = Infinity, y1 = -Infinity;
    for (let i = 0; i < 8; i++) {
      const v = c.caja.min.clone().set(i & 1 ? c.caja.max.x : c.caja.min.x, i & 2 ? c.caja.max.y : c.caja.min.y, i & 4 ? c.caja.max.z : c.caja.min.z).project(a.camera);
      const y = (1 - v.y) / 2 * H; y0 = Math.min(y0, y); y1 = Math.max(y1, y);
    }
    alto = Math.round(y1 - y0);
  }
  return { libre: Math.round(1000 * (z.x1 - z.x0) * (z.y1 - z.y0) / (W * H)) / 10, sinSitio, alto, distancia: Math.round(a.camera.position.distanceTo(a.controls.target) * 100) / 100 };
})()`;

/**
 * Abre Edge sin ventana con la página de prueba cargada.
 * El ambiente (vapor, corrientes, autos al fondo) parte congelado, para que todo se repita igual; con --ambiente=vivo se deja correr.
 * Con tactil: true, los tamaños de celular se prueban como con el dedo (la página se recarga al pasar de uno a otro).
 * dpr: cuántos píxeles reales tiene cada punto de la pantalla del celular · agente: { userAgent, platform } para presentarse como otro equipo.
 * Devuelve { c, errores, donde(d), tam([w, h]), ir(seccion), terminar(codigo) }.
 */
export async function abrirEdge({ aqui, pagina, url = '', puerto = 9336, prefijo = 'v2', tactil = false, dpr = 1, agente = null, sinApp = false }) {
  const SUELTO = pagina;
  if (!url && !fs.existsSync(SUELTO)) { console.error('Falta', SUELTO, '→ correr antes: node tools/build.mjs'); process.exit(2); }
  const PERFIL = path.join(aqui, 'verificacion', `.perfil-${prefijo}-${process.pid}`);
  fs.rmSync(PERFIL, { recursive: true, force: true });
  // un Edge de una prueba anterior en el mismo puerto contestaría por el nuevo: mejor avisar
  const ocupado = await fetch(`http://127.0.0.1:${puerto}/json/version`).then(() => true, () => false);
  if (ocupado) { console.error(`El puerto ${puerto} ya está ocupado (¿quedó una prueba anterior abierta?)`); process.exit(2); }

  const nav = ['C:\\Program Files (x86)\\Microsoft\\Edge\\Application\\msedge.exe', 'C:\\Program Files\\Microsoft\\Edge\\Application\\msedge.exe'].find((r) => fs.existsSync(r));
  if (!nav) { console.error('No se encontró Microsoft Edge'); process.exit(2); }
  const opciones = ['--headless=new', `--remote-debugging-port=${puerto}`, `--user-data-dir=${PERFIL}`, '--window-size=1920,1080',
    '--no-first-run', '--no-default-browser-check', '--disable-extensions', '--mute-audio', '--ignore-gpu-blocklist', '--enable-gpu', '--hide-scrollbars', 'about:blank'];
  // ninguna prueba suena por los parlantes, ni las que activan el sonido de la app
  if (!opciones.includes('--mute-audio')) { console.error('Falta --mute-audio: las pruebas van siempre en silencio'); process.exit(2); }
  const edge = spawn(nav, opciones, { stdio: 'ignore' });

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
  // la voz de Windows sale por los parlantes sin pasar por el volumen del navegador: en las pruebas no hay voces y nadie habla
  await c.enviar('Page.addScriptToEvaluateOnNewDocument', { source: `Object.defineProperty(window, 'speechSynthesis', { configurable: true, value: { dePrueba: true, paused: false, getVoices: () => [], addEventListener() {}, removeEventListener() {}, cancel() {}, speak() {}, pause() {}, resume() {} } });` });
  c.on('Runtime.exceptionThrown', (p) => errores.push(`[${dondeAhora}] excepción: ${p.exceptionDetails.exception?.description || p.exceptionDetails.text}`));
  c.on('Runtime.consoleAPICalled', (p) => { if (p.type === 'error' || p.type === 'warning' || p.type === 'assert') errores.push(`[${dondeAhora}] console.${p.type}: ${p.args.map(a => a.value ?? a.description).join(' ')}`); });
  c.on('Log.entryAdded', (p) => { if (p.entry.level === 'error') errores.push(`[${dondeAhora}] ${p.entry.text} ${p.entry.url || ''}`); });

  if (agente) await c.enviar('Emulation.setUserAgentOverride', agente);
  let conDedo = false;
  // otro: { dpr, agente } cambia de teléfono sin abrir otro Edge (la página se recarga: la app mira el equipo al partir)
  const tam = async ([w, h], otro = null) => {
    if (otro) { dpr = otro.dpr; await c.enviar('Emulation.setUserAgentOverride', otro.agente); conDedo = null; }
    const dedo = tactil && Math.min(w, h) <= 520;
    await c.enviar('Emulation.setDeviceMetricsOverride', { width: w, height: h, screenWidth: w, screenHeight: h, deviceScaleFactor: dedo ? dpr : 1, mobile: dedo });
    if (dedo !== conDedo) {
      conDedo = dedo; // la app decide si es táctil al cargar
      await c.enviar('Emulation.setTouchEmulationEnabled', { enabled: dedo, maxTouchPoints: dedo ? 5 : 1 });
      await abrirPagina();
      if (await c.eval(`document.documentElement.classList.contains('tactil')`) !== dedo) throw new Error(`La emulación táctil no quedó ${dedo ? 'activada' : 'desactivada'}`);
    }
    await esperar(350);
  };
  const lista = async () => {
    for (let i = 0; i < 150; i++) {
      await esperar(100);
      if (await c.eval(`!!window.__em3d && !document.getElementById('carga')`).catch(() => false)) {
        if (!process.argv.includes('--ambiente=vivo')) await c.eval('__em3d.ambiente && __em3d.ambiente.congelar()');
        return true;
      }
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
  // espera a que la cámara llegue, en vez de una pausa fija (con un tope, por si la escena nunca se detiene)
  const quieta = async (tope = 1500, asiento = 220) => {
    const fin = Date.now() + tope;
    while (Date.now() < fin && await c.eval('!!__em3d.viajando')) await esperar(40);
    await esperar(asiento);
  };
  // Modo docente (1.4.0): entra o sale sin pasar por «Elegir la clase»
  const docente = async (si) => { await c.eval(`__em3d.ponerDocente(${!!si})`); await esperar(80); await quieta(); };
  await tam([1366, 768]);
  if (!sinApp) await abrirPagina(); // sinApp: solo el navegador, para mostrar otra página

  return { c, errores, silencio: opciones.includes('--mute-audio'), tam, ir, quieta, docente, terminar, abrirPagina, lista, donde: (d) => { dondeAhora = d; } };
}

// Cuánto de la pantalla tapa la interfaz, en %: la misma cuenta con que se midió la 1.3.0 (cuadritos de 8 px con algo pintado
// encima del lienzo). «marco» es la parte que ponen las piezas del Modo docente; el resto es contenido de la sección.
export const JS_MEDIR = () => `(()=>{
  const W=innerWidth,H=innerHeight,P=8,cw=Math.ceil(W/P),ch=Math.ceil(H/P),g=new Uint8Array(cw*ch),d=new Uint8Array(cw*ch),app=document.getElementById('app');
  const vis=(e)=>{const s=getComputedStyle(e);return s.visibility!=='hidden'&&s.display!=='none'&&+s.opacity>0.05;};
  const pinta=(r,doc)=>{const x0=Math.max(0,Math.floor(r.left/P)),x1=Math.min(cw,Math.ceil(r.right/P)),y0=Math.max(0,Math.floor(r.top/P)),y1=Math.min(ch,Math.ceil(r.bottom/P));for(let y=y0;y<y1;y++)for(let x=x0;x<x1;x++){g[y*cw+x]=1;if(doc)d[y*cw+x]=1;}};
  const rec=(e,clip,doc)=>{ if(e.id==='lienzo'||!vis(e))return; doc=doc||e.classList.contains('doc-ui'); const r=e.getBoundingClientRect(),s=getComputedStyle(e);
    const q={left:Math.max(r.left,clip.left),top:Math.max(r.top,clip.top),right:Math.min(r.right,clip.right),bottom:Math.min(r.bottom,clip.bottom)};
    const hay=q.right>q.left&&q.bottom>q.top, bg=/rgba?\\(([^)]+)\\)/.exec(s.backgroundColor),a=bg?(bg[1].split(',').length>3?+bg[1].split(',')[3]:1):0;
    const txt=[...e.childNodes].some(n=>n.nodeType===3&&n.textContent.trim());
    if(hay&&(a>0.25||s.backgroundImage!=='none'||txt||e.tagName==='svg'||e.tagName==='CANVAS'))pinta(q,doc);
    const c2=/(auto|scroll|hidden|clip)/.test(s.overflow+s.overflowY)?q:clip;
    if(e.tagName!=='svg')for(const h of e.children)rec(h,c2,doc);
  };
  for(const h of app.children)rec(h,{left:0,top:0,right:W,bottom:H},false);
  const por=(k)=>Math.round(1000*k.reduce((a,b)=>a+b,0)/k.length)/10;
  return {tapado:por(g),marco:por(d)};
})()`;
