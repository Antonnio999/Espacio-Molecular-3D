// Bloque E3 del pulido 1.4.1: el botón ♂/♀ al pie de la escena, con clics reales, en las 6 paletas y en computador y celular.
//   node tools/probar-clics.mjs --guion=bloquee3 --salida=pulido-bloque-e3 --tamanos=1366x768,1920x1080,844x390,390x844
const NOMBRE = { claro: 'Laboratorio claro', noche: 'Noche', pizarra: 'Pizarra', papel: 'Papel', contraste: 'Alto contraste', daltonismo: 'Colores seguros' };
const MINIMO = 3.2; // contraste del símbolo y del borde

export async function correr(h) {
  const { js, esperar, ir, tam, captura, comprobar, clic, clicEn, solapes, docente, controlesSala, log } = h;
  const [W, H] = tam, cel = await js('__em3d.compacto()'), vertical = cel && W < H;
  const foto = (n) => captura(`${n}_${W}x${H}`);
  const quien = () => js(`(()=>{ const v = []; __em3d.scene.traverse((o) => { if (o.userData.figura) v.push([o.userData.figura, o.visible]); }); return v.filter(([, s]) => s).map(([q]) => q).join(); })()`);
  // el símbolo contra el fondo del botón, y el borde contra lo que tiene por dentro y por fuera
  const ver = () => js(`(()=>{
    const b = document.getElementById('btnFigura'); if (!b) return null;
    const r = b.getBoundingClientRect(), s = getComputedStyle(b), q = document.elementFromPoint(r.left + r.width / 2, r.top + r.height / 2);
    const rgb = (t) => t.match(/[\\d.]+/g).slice(0, 3).map((x) => x * (t.startsWith('color(') ? 255 : 1)), lin = (v) => { v /= 255; return v <= 0.04045 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4; };
    const lum = (c) => 0.2126 * lin(c[0]) + 0.7152 * lin(c[1]) + 0.0722 * lin(c[2]), con = (a, c) => { const x = lum(a), y = lum(c); return (Math.max(x, y) + 0.05) / (Math.min(x, y) + 0.05); };
    const cielo = getComputedStyle(document.getElementById('app')).backgroundImage.match(/rgb\\([^)]+\\)/g) || [getComputedStyle(document.documentElement).backgroundColor], svg = [...b.querySelectorAll('svg')].filter((x) => x.getBoundingClientRect().width > 0);
    return { ve: r.width > 0, ancho: Math.round(r.width), alto: Math.round(r.height), derecha: Math.round(innerWidth - r.right), abajo: Math.round(innerHeight - r.bottom), mitad: r.top > innerHeight / 2 && r.left > innerWidth / 2,
      libre: !!q && b.contains(q), figura: b.dataset.figura, simbolos: svg.map((x) => x.dataset.de).join(), texto: b.textContent.trim(), nombre: b.getAttribute('aria-label') || '', titulo: b.title,
      simbolo: con(rgb(s.color), rgb(s.backgroundColor)), borde: Math.min(con(rgb(s.borderTopColor), rgb(s.backgroundColor)), ...cielo.map((c) => con(rgb(s.borderTopColor), rgb(c)))) };
  })()`);
  const tema = async (id) => {
    await js(`(()=>{ document.getElementById('btnAjustes').click(); [...document.querySelectorAll('#ajustes .tema-b')].find((e) => e.querySelector('b').textContent.trim() === ${JSON.stringify(NOMBRE[id])}).click(); document.getElementById('cerrarAjustes')?.click(); document.querySelector('#ajustes:not([hidden]) .dlg-x')?.click(); return true; })()`);
    await esperar(500);
  };

  for (const s of ['vida-tierra', 'vida-traza']) {
    log(`\n== ${s} ==`);
    await ir(s, 2600);
    let v = await ver();
    comprobar(!!v && v.ve && v.mitad && v.derecha <= 12, `el botón está abajo a la derecha de la escena (${v && `${v.ancho}×${v.alto}, a ${v.derecha} px del borde`})`);
    comprobar(v.ancho >= (cel ? 44 : 32) && v.alto >= (cel ? 44 : 32), `se aprieta bien: ${v.ancho}×${v.alto}`);
    comprobar(!v.texto && v.simbolos === v.figura, `muestra solo el símbolo (${v.simbolos})`);
    comprobar(!(await js(`[...document.querySelectorAll('#barra *, #panel *')].some((e) => !e.children.length && /^(Hombre|Mujer)$/.test(e.textContent.trim()))`)), 'ni la barra ni «Leer» llevan «Hombre / Mujer»');
    // dos toques: va y vuelve
    for (let i = 0; i < 2; i++) {
      const antes = await ver(); await clic('#btnFigura'); v = await ver();
      const otra = antes.figura === 'mujer' ? 'hombre' : 'mujer';
      comprobar(v.figura === otra && v.simbolos === otra && (await quien()) === otra, `un toque y la figura pasa de ${antes.figura} a ${otra}`);
      comprobar(v.titulo === v.nombre && v.nombre === (otra === 'mujer' ? 'La figura es una mujer. Cambiar a hombre' : 'La figura es un hombre. Cambiar a mujer'), `se anuncia: «${v.nombre}»`);
      const L = await solapes(); comprobar(!L.length, `sin solapes con ${otra}${L.length ? `: ${L.join(' · ')}` : ''}`);
      await foto(`${s}-${otra}`);
    }
    // con el teclado
    const antes = (await ver()).figura; await js(`document.getElementById('btnFigura').focus()`);
    for (const type of ['rawKeyDown', 'char', 'keyUp']) await h.c.enviar('Input.dispatchKeyEvent', { type, key: 'Enter', code: 'Enter', windowsVirtualKeyCode: 13, ...(type === 'char' ? { text: '\r' } : {}) });
    await esperar(250); comprobar((await ver()).figura !== antes && (await js(`document.activeElement.id`)) === 'btnFigura', 'con Enter también cambia y el foco se queda en el botón');
    await js(`document.activeElement.blur()`); await clic('#btnFigura');
    // los letreros de la escena no quedan debajo
    const pisa = await js(`(()=>{ const r = document.getElementById('btnFigura').getBoundingClientRect(), cx = r.left + r.width / 2, cy = r.top + r.height / 2, q = r.width / 2, a = __em3d, A = a.renderer.domElement.getBoundingClientRect(), k = A.height / (2 * Math.tan(a.camera.fov * Math.PI / 360)), p = a.camera.position.clone(), s = p.clone(), L = [];
      a.scene.traverseVisible((o) => { if (!o.isSprite || !o.userData.texto || o.material.opacity < 0.3) return; o.getWorldScale(s); o.getWorldPosition(p); const z = -p.clone().applyMatrix4(a.camera.matrixWorldInverse).z; p.project(a.camera); const x = A.left + (p.x + 1) / 2 * A.width, y = A.top + (1 - p.y) / 2 * A.height, w = s.x * k / z / 2, h = s.y * k / z / 2;
        const dx = Math.max(0, Math.abs(cx - x) - w), dy = Math.max(0, Math.abs(cy - y) - h); if (Math.hypot(dx, dy) < q - 3) L.push(o.userData.texto); }); return L; })()`);
    comprobar(!pisa.length, `ningún letrero queda bajo el botón${pisa.length ? `: ${pisa.join(' · ')}` : ''}`);
    if (cel) { // las hojas mandan: con una abierta encima, el botón se guarda
      await h.panel('abierto'); await esperar(400); v = await ver();
      const tapa = await js(`(()=>{ const p = document.getElementById('panel').getBoundingClientRect(), b = document.getElementById('btnFigura').getBoundingClientRect(); return b.width > 0 && p.right > b.left && p.left < b.right && p.bottom > b.top && p.top < b.bottom; })()`);
      comprobar(!tapa && (!vertical || !v.ve), `con «Leer» abierto no estorba (${v.ve ? 'a la vista, al lado' : 'guardado'})`); await foto(`${s}-leer`);
      await h.panel('oculto'); await esperar(300);
      if (s === 'vida-traza') { await clic('#btnHoja'); await esperar(300); comprobar(!(await ver()).ve, 'con el gráfico abierto se guarda'); await foto(`${s}-grafico`); await clic('#btnHoja'); await esperar(300); comprobar((await ver()).ve, 'al cerrarlo vuelve'); }
    }
    for (const t of Object.keys(NOMBRE)) {
      await tema(t); v = await ver();
      comprobar(v.simbolo >= MINIMO && v.borde >= MINIMO && v.libre, `${t}: símbolo ${v.simbolo.toFixed(1)} y borde ${v.borde.toFixed(1)} : 1`);
      if (t === 'noche' || (t === 'contraste' && s === 'vida-tierra')) await foto(`${s}-${t}`);
    }
    await tema('claro');
  }

  log('\n== sonido, Modo docente y otras secciones ==');
  comprobar(h.silencio, 'el Edge de prueba va con --mute-audio'); if (!h.silencio) return;
  await ir('vida-traza', 1500); await js(`__em3d.sonido.activar()`);
  const n = await js(`__em3d.sonido.pedidos`); await clic('#btnFigura'); await esperar(200);
  const r = (await js(`__em3d.sonido.registro()`)).slice(-Math.max(1, (await js(`__em3d.sonido.pedidos`)) - n));
  comprobar(r.length === 1 && r[0].startsWith('clic'), `suena como un botón, una sola vez (${r})`);
  await clic('#btnFigura'); await js(`__em3d.sonido.silenciar()`);
  await docente(true); await ir('vida-tierra', 1800); comprobar(!(await ver()).ve, 'en el Modo docente la escena parte limpia, sin el botón');
  await controlesSala(true); await esperar(400); const L = await solapes();
  comprobar((await ver()).ve && (await ver()).libre && !L.length, `con «Controles de la sección» vuelve${L.length ? `: ${L.join(' · ')}` : ''}`); await foto('docente-controles');
  await controlesSala(false); await docente(false);
  await ir('vida-carbono', 900); comprobar((await ver()) === null, 'en una sección sin figura no hay botón');
  await js(`localStorage.clear()`);
}
