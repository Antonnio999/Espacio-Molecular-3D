// «Crear lámina» (1.6.0, bloque F): una imagen limpia y grande de la escena, desde el mismo ángulo que se ve, para guías, pruebas y
// presentaciones. Sin internet y sin agrandar el lienzo de la app (en equipos modestos eso bota la tarjeta de video): la hoja se dibuja por
// baldosas de 1024 px en una memoria aparte y se arma en un lienzo común. Los letreros no se estiran: se vuelven a escribir al tamaño final.
// Mientras la ventana está abierta la escena queda quieta: se guarda justo el instante que se ve. Las cuentas están en lamina_calc.js.
import * as THREE from 'three';
import { h, aviso, abrirDialogo, cerrarDialogo, crearDialogo, segmentado, interruptor, copiarTexto, notaEstado } from './ui.js';
import { guardarComo, fechaArchivo } from './almacen.js';
import { AUTORIA } from './extras.js';
import { EL, colorDe } from './quimica.js';
import { TEMA3D } from './temas.js';
import { prestarTema3D, temaActual, tema3D, texTexto } from './graficos.js';
import { TAMANOS, FONDOS, ETIQUETAS, TOPE_CELULAR, medidas, mosaico, encaje, contorno, ajustar, barraEscala, reparto, agrandes, desfases, opacidadDe, pasarPixeles, enGris, conDatos, descripcion } from './lamina_calc.js';

const LADO = 1024, CAPA_LINEAS = 9, PREVIA = 1100; // píxeles de una baldosa; capa para dibujar solo las líneas; lado mayor de la vista previa
const LETRA_MAX = 4096;                            // ancho máximo de la textura de un letrero
const PM_POR_UNIDAD = 100;                         // en el mundo molecular, una unidad son 100 pm
const FICHAS = { '--sup': '#FFFFFF', '--vivo': '#17202E', '--tinta': '#17202E', '--ok': '#17202E', '--sobre-ok': '#FFFFFF' }; // números sobre papel
const ceder = () => new Promise((ok) => setTimeout(ok));

export function iniciarLamina(app) {
  const { renderer, scene } = app, $ = (id) => document.getElementById(id);
  const op = { tamano: '', fondo: 'blanco', etiquetas: '', titulo: true, leyenda: true, escala: true, credito: true, gris: false, rayado: true };
  let hoja = null, turno = 0, ocupada = null, prestados = false, texto = '';

  const nombreEscena = () => app.nombreSeccion(app.modoId, app.subId);
  const ejemplo = () => { const c = app.carrusel, x = c && c.isConnected && c.items ? c.items.find((q) => q.id === c.valor()) : null; return x ? String(x.t) : ''; };
  const tapando = () => app.interrogar.activo && !prestados; // la persona ya estaba con los nombres tapados

  /* ---------- qué hay en la escena ---------- */
  const deLetrero = (o) => o.isSprite && o.userData.letrero && !!o.userData.lt;
  const principal = (o) => (o.userData.prio || 0) > 0;
  function mirar() {
    const r = { letreros: [], textos: [], lineas: [], puntos: [], luces: [], elementos: new Map() };
    const suma = (s, n = 1) => { if (EL[s]) r.elementos.set(s, (r.elementos.get(s) || 0) + n); };
    scene.traverseVisible((o) => {
      if (o.isLight) { r.luces.push(o); return; }
      if (o.isSprite) { if (o.userData.opt && typeof o.userData.dice === 'string') r.textos.push(o); if (deLetrero(o)) r.letreros.push(o); return; }
      if (o.isLine) { r.lineas.push(o); return; }
      if (o.isPoints) { r.puntos.push(o); return; }
      if (!o.isMesh || !o.material || Array.isArray(o.material) || o.userData.derivado || o.material.opacity < 0.5 || !o.layers.mask) return;
      if (o.geometry.userData.simbolos) o.geometry.userData.simbolos.forEach((s) => s && suma(s));
      else if (o.geometry.type === 'SphereGeometry' && o.material.userData.elemento) suma(o.material.userData.elemento, o.isInstancedMesh ? o.count : 1);
    });
    return r;
  }
  const elementos = () => [...mirar().elementos].sort((a, b) => b[1] - a[1]).slice(0, 10).map(([s]) => s);
  // La barra de escala solo se ofrece cuando es verdad: una molécula suelta, unida por pares compartidos y con sus largos de enlace. Vale a la
  // distancia de su centro. En lo demás (dibujos, varias moléculas, modelos por capas) la lámina dice que no está a escala
  function aEscala() {
    const m = app.interaccion.mundo;
    if (!m || m.pasoAPaso || !m.enlaces || !m.enlaces.length || m.comps.length !== 1 || m.enlaces.some((e) => e.t === 'ion') || !m.grupo.visible) return 0;
    const c = new THREE.Vector3(); for (const a of m.atomos) c.add(a.p); c.divideScalar(m.atomos.length);
    const prof = -c.applyMatrix4(m.grupo.matrixWorld).applyMatrix4(app.camera.matrixWorldInverse).z;
    return prof > app.camera.near ? app.vista.h / (2 * prof * Math.tan(THREE.MathUtils.degToRad(app.camera.fov) / 2)) / PM_POR_UNIDAD : 0;
  }

  /* ---------- la escena, lista para la hoja. Devuelve cómo dejar todo igual que antes ---------- */
  function preparar({ m, fondo, etiquetas, gris }, s) {
    const deshacer = [], pon = (o, k, v) => { const antes = o[k]; o[k] = v; deshacer.push(() => { o[k] = antes; }); };
    const limpio = fondo !== 'tema', tema = temaActual(), claro = limpio && TEMA3D[tema].oscuro; // sobre blanco, letra y luces de una paleta clara
    if (gris && app.senas && !app.interrogar.activo) { app.senas.prestar(true); deshacer.push(() => app.senas.prestar(false)); }
    if (claro) {
      const de = TEMA3D[tema], a = TEMA3D.claro, cambia = new Map([[de.tinta, a.tinta], [de.guia, a.guia], [de.halo, a.halo]].map(([x, y]) => [new THREE.Color(x).getHex(), y])), vistos = new Set();
      prestarTema3D('claro'); app.luz.aplicar();
      deshacer.push(() => { prestarTema3D(tema); app.luz.aplicar(); });
      // piezas pintadas con la tinta de la paleta oscura (un marco, una flecha blanca): sobre papel no se verían
      scene.traverseVisible((o) => { const q = o.material; if (!q || Array.isArray(q) || !q.color || o.isSprite || vistos.has(q)) return; vistos.add(q); const n = cambia.get(q.color.getHex()); if (n) { const antes = q.color.clone(); q.color.set(n); deshacer.push(() => q.color.copy(antes)); } });
    }
    if (app.polvo) pon(app.polvo, 'visible', false);
    if (limpio) for (const o of scene.children) if (o.userData.telon) pon(o, 'visible', false);
    if (etiquetas === 'principales') for (const o of mirar().letreros) if (!principal(o)) pon(o, 'visible', false);
    app.letreros.actualizar(0); // las líneas guía, con la tinta y los letreros de ahora
    app.camera.updateMatrixWorld(); scene.updateMatrixWorld();
    const hay = mirar();
    const letras = escribirLetreros(hay, s, m, claro, deshacer);
    // puntos: su tamaño va en píxeles de la pantalla
    const vistos = new Set();
    for (const o of hay.puntos) if (!vistos.has(o.material)) { vistos.add(o.material); pon(o.material, 'size', o.material.size * s / renderer.getPixelRatio()); }
    app.nitidez.para(s);
    deshacer.push(() => app.nitidez.para(0));
    return { hay, letras, volver() { while (deshacer.length) deshacer.pop()(); app.letreros.actualizar(0); app.camera.updateMatrixWorld(); } };
  }

  // Cada texto se escribe de nuevo con los píxeles que va a ocupar en la hoja y, si quedaría chico para leerlo, se agranda donde haya lugar
  const _p = new THREE.Vector3(), _s = new THREE.Vector3(), _v = new THREE.Vector3();
  function escribirLetreros(hay, s, m, otraTinta, deshacer) {
    const { w: W, h: H } = app.vista, ppu1 = H / (2 * Math.tan(THREE.MathUtils.degToRad(app.camera.fov) / 2)), l = [];
    for (const o of hay.textos) {
      if (!o.layers.mask || o.material.opacity < 0.04) continue;
      o.getWorldPosition(_p); o.getWorldScale(_s);
      const prof = o.material.sizeAttenuation ? -_v.copy(_p).applyMatrix4(app.camera.matrixWorldInverse).z : 1;
      if (prof <= app.camera.near) continue;
      _p.project(app.camera);
      const k = ppu1 / prof * s, w = _s.x * k, al = _s.y * k, c = o.center;
      l.push({ o, w, h: al, x: (_p.x + 1) / 2 * W * s - c.x * w, y: (1 - _p.y) / 2 * H * s - (1 - c.y) * al, ax: c.x, ay: 1 - c.y, letra: al * (o.userData.letra || 1), prio: o.userData.prio || 0 });
    }
    // el letrero se mide sin su halo: que se toquen dos halos no molesta
    const cajas = l.filter((q) => q.o.userData.letrero).sort((a, b) => b.prio - a.prio || b.h - a.h);
    if (m.letra) agrandes(cajas.map((q) => { const b = (q.o.userData.orilla || 0) * q.h; return { ...q, x: q.x + b, y: q.y + b, w: q.w - 2 * b, h: q.h - 2 * b, ax: (q.ax * q.w - b) / (q.w - 2 * b), ay: (q.ay * q.h - b) / (q.h - 2 * b) }; }), m.letra).forEach((k, i) => {
      if (k === 1) return;
      const { o } = cajas[i], antes = o.scale.clone(); cajas[i].letra *= k;
      o.scale.multiplyScalar(k); o.scale.z = antes.z; deshacer.push(() => o.scale.copy(antes));
    });
    const hechas = new Map();
    for (const { o, letra } of l) {
      const u = o.userData, d0 = Math.ceil(letra * 1.05 / u.tam * 2) / 2, normal = o.material.map.image.width / (u.dens || 1), d = Math.max(1, Math.min(d0, LETRA_MAX / normal));
      if (d <= (u.dens || 1) && !otraTinta) continue;
      const clave = `${u.dice}|${d}|${JSON.stringify(u.opt)}`, antes = o.material.map;
      let t = hechas.get(clave);
      if (!t) { hechas.set(clave, t = texTexto(u.dice, { ...u.opt, dens: d, suelta: true })); t.anisotropy = antes.anisotropy; }
      o.material.map = t; deshacer.push(() => { o.material.map = antes; });
    }
    deshacer.unshift(() => { for (const t of hechas.values()) t.dispose(); }); // al final de todo, cuando ya nadie las usa
    app.letreros.guiar(); // las líneas llegan hasta el borde del letrero como quedó
    return cajas.filter((q) => q.o.material.opacity > 0.5).map((q) => ({ t: q.o.userData.dice, px: q.letra })); // para las pruebas: cuánto mide la letra de cada uno
  }

  // Hasta dónde llega lo dibujado, en píxeles de la pantalla: se mira en chico, sin el fondo ni las partículas
  function lleno() {
    const { w, h } = app.vista, k = Math.min(1, 420 / Math.max(w, h)), W = Math.max(1, Math.round(w * k)), H = Math.max(1, Math.round(h * k)), rt = new THREE.WebGLRenderTarget(W, H), d = new Uint8Array(W * H * 4);
    const fuera = [app.polvo, ...scene.children.filter((o) => o.userData.telon)].filter((o) => o && o.visible), sombra = renderer.shadowMap.autoUpdate;
    for (const o of fuera) o.visible = false;
    try { renderer.shadowMap.autoUpdate = false; renderer.setRenderTarget(rt); renderer.setClearColor(0x000000, 0); renderer.render(scene, app.camera); renderer.readRenderTargetPixels(rt, 0, 0, W, H, d); }
    finally { renderer.setRenderTarget(null); renderer.shadowMap.autoUpdate = sombra; for (const o of fuera) o.visible = true; rt.dispose(); }
    const c = contorno(d, W, H), r = c && { x0: c.x0 * w, x1: c.x1 * w, y0: c.y0 * h, y1: c.y1 * h };
    for (const b of app.interrogar.activo ? app.interrogar.estado().botones : []) if (r) { r.x0 = Math.min(r.x0, b.x); r.y0 = Math.min(r.y0, b.y); r.x1 = Math.max(r.x1, b.x + (b.w || 30)); r.y1 = Math.max(r.y1, b.y + (b.h || 30)); }
    for (const b of op.rayado && app.pizarra.hay() ? app.pizarra.lleno() : []) if (r) { r.x0 = Math.max(0, Math.min(r.x0, b.x0)); r.y0 = Math.max(0, Math.min(r.y0, b.y0)); r.x1 = Math.min(w, Math.max(r.x1, b.x1)); r.y1 = Math.min(h, Math.max(r.y1, b.y1)); }
    return r;
  }

  /* ---------- el dibujo por baldosas ---------- */
  async function dibujar(cx, m, en, listo, { gris, sigue }) {
    const { hay } = listo, lado = Math.min(LADO, renderer.capabilities.maxTextureSize), bw = Math.min(lado, m.W), bh = Math.min(lado, m.H);
    const rt = new THREE.WebGLRenderTarget(bw, bh, { samples: 4, colorSpace: THREE.SRGBColorSpace, internalFormat: 'RGBA8', generateMipmaps: false, stencilBuffer: false });
    rt.isXRRenderTarget = true; // así three.js le aplica los mismos ajustes de color que a la pantalla, con los mismos programas de dibujo
    const cam = app.camera.clone(), crudo = new Uint8Array(bw * bh * 4), img = new ImageData(bw, bh), hojita = document.createElement('canvas');
    hojita.width = bw; hojita.height = bh;
    const hx = hojita.getContext('2d'), grosor = en.s, lineas = hay.lineas.filter((o) => o.layers.mask && !Array.isArray(o.material)), corridas = desfases(grosor), gordas = corridas.length > 1 && lineas.length > 0;
    const capas = new Map(), opaco = new Map(), alPreparar = scene.onBeforeRender, sombra = renderer.shadowMap.autoUpdate, nada = () => {};
    if (gordas) {
      for (const o of [...lineas, ...hay.luces]) capas.set(o, o.layers.mask);
      for (const o of lineas) { o.layers.mask = 1 << CAPA_LINEAS; const q = o.material; if (!opaco.has(q)) { opaco.set(q, q.opacity); if (q.transparent) { const v = q.vertexColors ? 0.7 : 1; q.opacity = opacidadDe(q.opacity * v, grosor) / v; } } }
      for (const o of hay.luces) o.layers.mask |= 1 << CAPA_LINEAS; // las mismas luces en las dos pasadas: si no, habría que preparar otros programas
    }
    renderer.shadowMap.autoUpdate = false; renderer.shadowMap.needsUpdate = true; // las sombras se calculan una vez
    try {
      for (const b of mosaico(m.W, m.H, lado)) {
        if (!sigue()) return false;
        const { w: vw, h: vh } = app.vista, d = app.desfase(), ver = (dx, dy) => cam.setViewOffset(vw, vh, en.x - d.x + (b.x + dx) / en.s, en.y - d.y + (b.y + dy) / en.s, bw / en.s, bh / en.s);
        renderer.setRenderTarget(rt); renderer.setClearColor(0x000000, 0);
        cam.layers.set(0); ver(0, 0); renderer.render(scene, cam);
        if (gordas) {
          scene.onBeforeRender = nada; renderer.autoClear = false; cam.layers.set(CAPA_LINEAS);
          for (const [dx, dy] of corridas) { ver(dx, dy); renderer.render(scene, cam); }
          renderer.autoClear = true; scene.onBeforeRender = alPreparar;
        }
        renderer.readRenderTargetPixels(rt, 0, 0, bw, bh, crudo);
        renderer.setRenderTarget(null);
        pasarPixeles(crudo, img.data, bw, bh, gris); hx.putImageData(img, 0, 0);
        cx.drawImage(hojita, 0, 0, b.w, b.h, b.x, b.y, b.w, b.h);
        await ceder(); // que la app no se trabe entre una baldosa y otra
      }
      return true;
    } finally {
      renderer.setRenderTarget(null); renderer.autoClear = true; scene.onBeforeRender = alPreparar;
      for (const [o, v] of capas) o.layers.mask = v;
      for (const [q, v] of opaco) q.opacity = v;
      renderer.shadowMap.autoUpdate = sombra; renderer.shadowMap.needsUpdate = true;
      rt.dispose(); hojita.width = hojita.height = 0;
    }
  }

  // el fondo de la app: el mismo degradado de la pantalla (--fondo-app en plantilla.html)
  function pintarFondo(cx, W, H, gris) {
    const css = getComputedStyle(app.raiz), t = css.backgroundImage, tono = (c) => (gris ? enGris(`#${new THREE.Color(c).getHexString()}`) : c);
    const paradas = [...t.matchAll(/(rgba?\([^)]+\)|#[0-9a-f]{3,8})\s+([\d.]+)%/gi)].map((x) => [x[1], x[2] / 100]);
    if (paradas.length < 2) { cx.fillStyle = tono(css.backgroundColor === 'rgba(0, 0, 0, 0)' ? '#FFFFFF' : css.backgroundColor); cx.fillRect(0, 0, W, H); return; }
    cx.save(); cx.translate(W / 2, H * 0.42); cx.scale(W / 2 * Math.SQRT2, H * 0.58 * Math.SQRT2);
    const g = cx.createRadialGradient(0, 0, 0, 0, 0, 1); for (const [c, k] of paradas) g.addColorStop(k, tono(c));
    cx.fillStyle = g; cx.fillRect(-1, -1, 2, 2); cx.restore();
  }

  /* ---------- la lámina entera ---------- */
  const fuente = (px, peso = 700) => `${peso} ${px}px Nunito, "Segoe UI", system-ui, sans-serif`;
  /** Arma la lámina con las opciones o. chica: solo para la vista previa. Devuelve { lienzo, m, texto } o null si se canceló */
  async function componer(o, { chica = false, sigue = () => true } = {}) {
    const v = { w: app.vista.w, h: app.vista.h, dpr: renderer.getPixelRatio() };
    const m = medidas(o.tamano, v, app.compacto() ? TOPE_CELULAR : 0);
    if (chica) { const k = Math.min(1, PREVIA / Math.max(m.W, m.H)); m.letra *= k; m.W = Math.round(m.W * k); m.H = Math.round(m.H * k); }
    const numeros = app.interrogar.activo, limpio = o.fondo !== 'tema', tema = limpio && tema3D().oscuro ? TEMA3D.claro : tema3D();
    const lienzo = document.createElement('canvas'); lienzo.width = m.W; lienzo.height = m.H;
    const cx = lienzo.getContext('2d');
    if (!cx) return null;
    if (o.fondo === 'blanco') { cx.fillStyle = '#FFFFFF'; cx.fillRect(0, 0, m.W, m.H); } else if (o.fondo === 'tema') pintarFondo(cx, m.W, m.H, o.gris);

    // la orilla: se mide lo escrito y se reparte; en lo que queda va el modelo
    const titulo = o.titulo ? nombreEscena() : '', pxPm = o.escala ? aEscala() : 0, base = reparto({ W: m.W, H: m.H });
    const els = o.leyenda && !numeros ? elementos() : [], mide = (t, f) => { cx.font = f; return cx.measureText(t).width; };
    const f = fuente(base.letra), punto = base.letra * 1.5, anchos = els.map((s) => punto + base.letra * 0.45 + mide(EL[s].n, f));
    const SIN = 'Esquema: no está a escala', NOTA = 'distancia entre átomos unidos', cabe = m.W * 0.16;
    const anchoEscala = !o.escala ? 0 : pxPm ? cabe + base.letra * 6 + mide(NOTA, f) : mide(SIN, f);
    const r = reparto({ W: m.W, H: m.H, titulo: !!titulo, leyenda: anchos, escala: anchoEscala, credito: o.credito ? mide(AUTORIA, f) : 0 });
    // «Pantalla» es la vista tal cual; en las demás hojas, el modelo llena el hueco: el mismo ángulo y la misma distancia, sin el aire que sobra
    const en = m.id === 'pantalla' ? { s: m.W / v.w, x: 0, y: 0 } : encaje(ajustar(app.letreros.zona().area, lleno()), r.hueco);

    const listo = preparar({ m, ...o }, en.s);
    let bien = false, leidos = [];
    try {
      leidos = listo.hay.letreros.filter((s) => s.layers.mask && s.material.opacity > 0.2 && s.visible).map((s) => s.userData.dice);
      bien = await dibujar(cx, m, en, listo, { gris: o.gris, sigue });
    } finally { listo.volver(); }
    if (!bien) return null;
    if (numeros) { cx.save(); cx.scale(en.s, en.s); cx.translate(-en.x, -en.y); app.interrogar.pintarEn(cx, v.w, v.h, limpio || o.gris ? FICHAS : null); cx.restore(); }
    if (o.rayado && app.pizarra.hay()) { cx.save(); cx.scale(en.s, en.s); cx.translate(-en.x, -en.y); app.pizarra.pintarEn(cx, v.w, v.h, { claro: limpio, gris: o.gris }); cx.restore(); }

    /* título, leyenda, escala y crédito */
    const tinta = o.gris ? enGris(tema.tinta) : tema.tinta, halo = o.gris ? enGris(tema.halo) : tema.halo;
    const escribir = (t, x, y, px, lado, peso) => { cx.font = fuente(px, peso); cx.textAlign = lado; cx.textBaseline = 'middle'; cx.lineJoin = 'round'; cx.lineWidth = px * 0.24; cx.strokeStyle = halo; cx.strokeText(t, x, y); cx.fillStyle = tinta; cx.fillText(t, x, y); };
    if (titulo) { let px = r.grande; while (px > r.letra && mide(titulo, fuente(px, 900)) > m.W - 2 * r.margen) px -= 1; escribir(titulo, r.titulo.x, r.titulo.y, px, 'center', 900); }
    els.forEach((s, i) => {
      const { x, y } = r.leyenda[i], c = colorDe(s), tono = o.gris ? enGris(c) : c, n = new THREE.Color(c), claro = 0.2126 * n.r + 0.7152 * n.g + 0.0722 * n.b > 0.3;
      cx.beginPath(); cx.arc(x + punto / 2, y, punto / 2, 0, Math.PI * 2); cx.fillStyle = tono; cx.fill(); cx.lineWidth = Math.max(1, r.u * 1.4); cx.strokeStyle = tinta; cx.stroke();
      cx.font = fuente(punto * (s.length > 1 ? 0.55 : 0.66), 900); cx.textAlign = 'center'; cx.textBaseline = 'middle'; cx.fillStyle = claro ? '#17202E' : '#FFFFFF'; cx.fillText(s, x + punto / 2, y + punto * 0.04);
      escribir(EL[s].n, x + punto + r.letra * 0.45, y, r.letra, 'left');
    });
    let dichoEscala = '';
    if (o.escala) {
      const b = pxPm ? barraEscala(pxPm * en.s, cabe) : null, { x, y } = r.escala;
      if (b) {
        const g = Math.max(2, r.u * 3), al = r.letra * 0.55;
        for (const [c, k] of [[halo, g * 2.4], [tinta, g]]) { cx.strokeStyle = c; cx.lineWidth = k; cx.lineCap = 'butt'; cx.beginPath(); cx.moveTo(x, y - al); cx.lineTo(x, y + al); cx.moveTo(x, y); cx.lineTo(x + b.px, y); cx.moveTo(x + b.px, y - al); cx.lineTo(x + b.px, y + al); cx.stroke(); }
        dichoEscala = `La barra de escala mide ${b.texto}`;
        escribir(`${b.texto} · ${NOTA}`, x + b.px + r.letra * 0.7, y, r.letra, 'left');
      } else { dichoEscala = 'Es un esquema: no está a escala'; escribir(SIN, x, y, r.letra, 'left'); }
    }
    if (o.credito) escribir(AUTORIA, r.credito.x, r.credito.y, r.letra, 'right');
    const n = numeros ? app.interrogar.estado() : null;
    return { lienzo, m, s: en.s, letras: listo.letras, texto: descripcion({ titulo: nombreEscena(), ejemplo: numeros ? '' : ejemplo(), letreros: leidos, numeros: n && !n.completo ? n.de - n.van : 0, leyenda: els.map((s) => EL[s].n.toLowerCase()), escala: dichoEscala }) };
  }
  // una a la vez: la vista previa que quedó vieja se abandona y se espera a que suelte la escena
  async function enTurno(f) {
    const yo = ++turno;
    while (ocupada) await ocupada;
    if (yo !== turno) return null;
    let fin; ocupada = new Promise((ok) => { fin = ok; });
    try { return await f(() => yo === turno); } finally { ocupada = null; fin(); repintar(); }
  }
  // la pantalla se vuelve a dibujar igual que antes (la app está en pausa detrás de la ventana)
  const repintar = () => { app.luz.seguir(); renderer.setClearColor(0x000000, 0); renderer.render(scene, app.camera); app.despertar(); };
  async function enPNG(l) {
    const blob = await new Promise((ok) => l.lienzo.toBlob(ok, 'image/png')); l.lienzo.width = l.lienzo.height = 0;
    if (!blob) return null;
    const textos = { Title: `${nombreEscena()} · Espacio Molecular 3D`, Description: l.texto, Software: 'Espacio Molecular 3D' };
    if (op.credito) Object.assign(textos, { Author: 'Sebastián Ramírez', Copyright: AUTORIA });
    return new Blob([conDatos(new Uint8Array(await blob.arrayBuffer()), { ppp: l.m.ppp, textos })], { type: 'image/png' });
  }
  const crear = () => enTurno(async (sigue) => { const l = await componer(op, { sigue }); return l && enPNG(l); });
  // la pauta: el mismo encuadre con los nombres a la vista junto a su número. En la pantalla no se destapa nada
  const crearPauta = () => enTurno((sigue) => app.interrogar.conTodo(async () => { const l = await componer(op, { sigue }); return l && enPNG(l); }));

  /* ---------- la ventana ---------- */
  let previa, sTam, sFon, sEti, notaEti, notaCred, iLey, iEsc, iTit, iCred, iGris, iRay, nota, bGuardar, bCopiar, bEnviar, bPauta, desc, detalle;
  const decir = (t, tipo = 'ok') => { nota.textContent = t; nota.dataset.tipo = tipo; nota.hidden = !t; };
  const grupo = (nombre, ...hijos) => h('div', { class: 'lam-g' }, h('b', { class: 'lam-t' }, nombre), ...hijos);
  function armar() {
    hoja = crearDialogo('lamina', 'Crear lámina', 'lam-caja');
    previa = h('canvas', { class: 'lam-previa', role: 'img', 'aria-label': 'Vista previa' });
    const cambia = (k) => (v) => { op[k] = v; pintar(); };
    sTam = segmentado(TAMANOS.map((x) => [x.id, x.t]), op.tamano, cambia('tamano')); sTam.setAttribute('aria-label', 'Tamaño');
    sFon = segmentado(FONDOS, op.fondo, cambia('fondo')); sFon.setAttribute('aria-label', 'Fondo');
    sEti = segmentado(ETIQUETAS, 'todas', ponerEtiquetas); sEti.setAttribute('aria-label', 'Letreros');
    detalle = h('p', { class: 'ptxt suave lam-det' }); notaEti = h('p', { class: 'ptxt suave lam-det', hidden: true });
    notaCred = h('p', { class: 'ptxt suave lam-det', hidden: true }, 'Sin el crédito en la imagen, indique la autoría en su documento: lo pide la licencia.');
    iTit = interruptor('Título', op.titulo, cambia('titulo')); iLey = interruptor('Colores de los átomos', op.leyenda, cambia('leyenda')); iEsc = interruptor('Escala', op.escala, cambia('escala'));
    iCred = interruptor('Crédito', op.credito, (v) => { op.credito = v; notaCred.hidden = v; pintar(); }); iGris = interruptor('Se imprimirá en gris', op.gris, cambia('gris'), 'Pasa los colores a gris y escribe el símbolo sobre cada átomo'); iRay = interruptor('Lo rayado', op.rayado, cambia('rayado'), 'Los trazos de la pizarra');
    bGuardar = h('button', { class: 'btn primario', 'data-foco': '', onclick: guardar }, 'Guardar imagen');
    bCopiar = h('button', { class: 'btn', onclick: copiar }, 'Copiar imagen');
    bEnviar = h('button', { class: 'btn lam-enviar', onclick: enviar }, 'Compartir…');
    bPauta = h('button', { class: 'btn', title: 'Dos imágenes iguales: una con números y otra con los nombres', onclick: guardarDos }, 'Lámina + pauta');
    desc = h('button', { class: 'btn', title: 'Un texto que cuenta qué se ve, para quien no puede ver la imagen', onclick: async () => { decir(await copiarTexto(texto) ? 'Descripción copiada: péguela como texto alternativo de la imagen.' : 'No se pudo copiar la descripción.', 'ok'); } }, 'Copiar descripción');
    nota = notaEstado('lam-nota');
    hoja.cuerpo.append(h('div', { class: 'lam-dos' }, h('div', { class: 'lam-ver' }, previa, detalle),
      h('div', { class: 'lam-op' }, grupo('Tamaño', sTam), grupo('Fondo', sFon), grupo('Letreros', sEti, notaEti), grupo('Además', h('div', { class: 'interrs lam-mas' }, iTit, iLey, iEsc, iCred, iGris, iRay), notaCred))));
    hoja.pie.append(nota, desc, bPauta, bEnviar, bCopiar, bGuardar); hoja.pie.classList.add('lam-pie');
    window.addEventListener('resize', () => { if (hoja.el.hidden) return; clearTimeout(armar.t); armar.t = setTimeout(() => { if (!hoja.el.hidden) { asentar(); pintar(); } }, 260); });
  }
  const marcar = (seg, v, libres) => { for (const b of seg.children) { b.hidden = libres ? !libres.includes(b.dataset.v) : false; } seg.poner(v); };
  // los letreros llegan a su lugar antes de dibujar (la app está en pausa y no se los movería)
  function asentar() { app.camera.updateMatrixWorld(); scene.updateMatrixWorld(); for (let i = 0; i < 14; i++) app.letreros.actualizar(0.1); if (app.interrogar.activo) app.interrogar.actualizar(1); }
  function ponerEtiquetas(v) {
    op.etiquetas = v;
    if (!tapando()) {
      const quiere = v === 'numeros';
      if (quiere !== app.interrogar.activo) { prestados = quiere; app.interrogar.poner(quiere); }
      if (!quiere) prestados = false;
    }
    app.letreros.forzar(v === 'ninguna' ? 'ninguno' : 'todos');
    asentar(); pintar();
  }
  function alDia() {
    const tapa = tapando(), l = mirar().letreros, n = l.filter(principal).length, hay = ['todas'];
    if (n && n < l.length) hay.push('principales');
    hay.push('ninguna', 'numeros');
    if (tapa) marcar(sEti, op.etiquetas, ['numeros']); else marcar(sEti, op.etiquetas, hay.includes(op.etiquetas) ? hay : [...hay, op.etiquetas]);
    notaEti.hidden = !tapa;
    notaEti.textContent = 'Los nombres siguen tapados. La pauta con las respuestas va en otra imagen y no se muestra aquí.';
    bPauta.hidden = !app.interrogar.activo || app.interrogar.estado().completo || !app.interrogar.estado().de;
    iLey.hidden = app.interrogar.activo || !elementos().length;
    iGris.poner(op.gris); iTit.poner(op.titulo); iLey.poner(op.leyenda); iEsc.poner(op.escala); iCred.poner(op.credito); iRay.poner(op.rayado); iRay.hidden = !app.pizarra.hay(); notaCred.hidden = op.credito;
    bCopiar.hidden = !(navigator.clipboard && navigator.clipboard.write && window.ClipboardItem);
    bEnviar.hidden = !puedeEnviar();
  }
  const puedeEnviar = () => { try { return app.compacto() && !!navigator.canShare && navigator.canShare({ files: [new File([new Blob(['x'])], 'a.png', { type: 'image/png' })] }); } catch (_) { return false; } };
  async function pintar() {
    decir(''); alDia(); previa.classList.add('lam-espera');
    const o = { ...op };
    try {
      const l = await enTurno((sigue) => componer(o, { chica: true, sigue }));
      if (!l) return; // ya viene otra
      previa.width = l.lienzo.width; previa.height = l.lienzo.height; previa.getContext('2d').drawImage(l.lienzo, 0, 0); l.lienzo.width = 0;
      previa.style.setProperty('--prop', `${previa.width} / ${previa.height}`);
      const m = medidas(o.tamano, { w: app.vista.w, h: app.vista.h, dpr: renderer.getPixelRatio() }, app.compacto() ? TOPE_CELULAR : 0), cm = (x) => String(Math.round(x / m.ppp * 25.4) / 10).replace('.', ',');
      texto = l.texto; previa.setAttribute('aria-label', `Vista previa. ${l.texto}`); previa.classList.toggle('lam-vacia', o.fondo === 'transparente'); previa.classList.remove('lam-espera');
      detalle.textContent = `${m.W} × ${m.H} píxeles${m.ppp ? ` · ${cm(m.W)} × ${cm(m.H)} cm en papel` : ''}`;
    } catch (e) { fallo(e); }
  }
  const fallo = (e) => { console.warn('No se pudo crear la lámina:', e); decir('No se pudo crear la imagen en este equipo. Pruebe con un tamaño más chico.', 'alerta'); };
  // mientras se arma la imagen los botones esperan; el resto de la ventana sigue respondiendo
  async function trabajar(f) {
    const l = [bGuardar, bCopiar, bEnviar, bPauta, ...[sTam, sFon, sEti].flatMap((s) => [...s.children]), iTit, iLey, iEsc, iCred, iGris, iRay], foco = document.activeElement;
    decir('Creando la imagen…', 'info'); for (const b of l) b.disabled = true;
    try { await f(); } catch (e) { fallo(e); } finally { for (const b of l) b.disabled = false; if (foco && foco.isConnected && !hoja.el.hidden && document.activeElement === document.body) foco.focus({ preventScroll: true }); }
  }
  const nombre = (que) => `${que} ${app.interrogar.activo && que !== 'Pauta' ? 'con números ' : ''}${nombreEscena()} ${fechaArchivo()}.png`;
  const alArchivo = (blob, que) => guardarComo(nombre(que), blob, 'image/png', '.png', 'Imagen PNG');
  const dicho = (r) => decir(!r ? '' : r === 'dialogo' ? 'Imagen guardada.' : 'Imagen guardada en la carpeta Descargas.');
  const guardar = () => trabajar(async () => { const b = await crear(); if (!b) { decir(''); return; } dicho(await alArchivo(b, 'Lámina')); });
  const guardarDos = () => trabajar(async () => {
    const a = await crear(), b = a && await crearPauta(); if (!b) { decir(''); return; }
    const r = await alArchivo(a, 'Lámina'); if (!r) { decir(''); return; }
    const q = await alArchivo(b, 'Pauta'); decir(q ? 'Se guardaron las dos: la lámina con números y su pauta.' : 'Se guardó la lámina. La pauta no.', q ? 'ok' : 'alerta');
  });
  // el portapapeles recibe la imagen «por llegar»: si se esperara a tenerla lista, el navegador ya no lo permitiría
  const copiar = () => trabajar(async () => {
    try { await navigator.clipboard.write([new ClipboardItem({ 'image/png': crear().then((b) => b || Promise.reject(new Error('cancelada'))) })]); decir('Imagen copiada: péguela en su documento o presentación.'); } catch (e) { console.warn('Copiar la lámina:', e && e.message); decir('Este navegador no dejó copiar la imagen. Use «Guardar imagen».', 'alerta'); }
  });
  const enviar = () => trabajar(async () => {
    const b = await crear(); if (!b) return;
    try { await navigator.share({ files: [new File([b], nombre('Lámina'), { type: 'image/png' })], title: nombreEscena() }); decir(''); } catch (e) { if (e && e.name === 'AbortError') decir(''); else decir('No se pudo compartir. Use «Guardar imagen».', 'alerta'); }
  });

  function abrir() {
    if (app.modoId === 'inicio') { aviso('Entre primero a una sección: la lámina muestra lo que se ve en ella.', 'info', 3600); return; }
    if (!hoja) armar();
    if (!op.tamano) op.tamano = 'diapositiva';
    prestados = false;
    op.etiquetas = app.interrogar.activo ? 'numeros' : app.letreros.nivel === 'ninguno' ? 'ninguna' : 'todas';
    app.pausar(true);
    app.letreros.forzar(op.etiquetas === 'ninguna' ? 'ninguno' : 'todos'); asentar();
    sTam.poner(op.tamano); sFon.poner(op.fondo); decir('');
    abrirDialogo(hoja.el, { foco: bGuardar, alCerrar: cerrar });
    pintar();
  }
  function cerrar() {
    turno++; // lo que se estuviera dibujando se abandona
    const fin = () => {
      if (prestados) { prestados = false; app.interrogar.poner(false); }
      app.letreros.forzar(app.interrogar.activo ? 'todos' : null);
      previa.width = previa.height = 1; app.pausar(false); app.despertar();
    };
    if (ocupada) ocupada.then(fin); else fin();
  }
  $('btnCaptura').addEventListener('click', () => abrir());
  app.lamina = {
    abrir, cerrar: () => { if (hoja && !hoja.el.hidden) cerrarDialogo(); },
    // para las pruebas: la imagen con esas opciones, sin pasar por la ventana
    crear: (o = {}) => { Object.assign(op, { etiquetas: app.interrogar.activo ? 'numeros' : 'todas', tamano: 'diapositiva' }, o); return crear(); }, crearPauta,
    componer: (o, x) => enTurno((sigue) => componer({ ...op, etiquetas: 'todas', tamano: 'diapositiva', ...o }, { sigue, ...x })),
    asentar, opciones: () => ({ ...op }), get ocupada() { return !!ocupada; }, get texto() { return texto; },
  };
  return app.lamina;
}
