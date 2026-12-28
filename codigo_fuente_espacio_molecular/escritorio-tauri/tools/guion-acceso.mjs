// Accesibilidad (1.5.0, bloque B): Ajustes, atajos de una letra, girar con el teclado, lectura cómoda, calma, colores de los átomos y voz.
// Todo se prueba con clics y teclas de verdad, y se recarga la página para ver que cada elección queda guardada.
//
//   node tools/probar-clics.mjs --guion=acceso --tamanos=1366x768,390x844 --salida=b150
//   ACCESO=atajos,lectura node tools/probar-clics.mjs --guion=acceso --salida=b150        solo algunas partes
import { SECCIONES, parteDe } from './edge.mjs';

const PARTES = {};
const TECLA = { ArrowLeft: 37, ArrowUp: 38, ArrowRight: 39, ArrowDown: 40, Escape: 27, F1: 112, F2: 113, Pause: 19, Enter: 13 };

export async function correr(h) {
  const pedidas = (process.env.ACCESO || '').split(',').filter(Boolean), [W, H] = h.tam;
  const u = utiles(h, `${W}x${H}`);
  for (const [n, f] of Object.entries(PARTES)) {
    if (pedidas.length && !pedidas.includes(n)) continue;
    h.log(`— ${n}`); h.donde(`acceso:${n}`);
    await u.limpio();
    await f({ ...h, ...u, W, H, cel: W <= 760 || H <= 520 });
  }
  await u.limpio();
}

function utiles(h, medida) {
  const { js, c, esperar, comprobar, clic, solapes } = h;
  // una tecla de verdad, con sus modificadores
  const tecla = async (key, { alt = false, ctrl = false, codigo } = {}) => {
    const suelta = [...key].length === 1, code = codigo || (/^[a-z]$/i.test(key) ? `Key${key.toUpperCase()}` : /^\d$/.test(key) ? `Digit${key}` : key);
    const b = { key, code, windowsVirtualKeyCode: TECLA[key] || key.toUpperCase().charCodeAt(0), modifiers: (alt ? 1 : 0) + (ctrl ? 2 : 0) };
    await c.enviar('Input.dispatchKeyEvent', { type: suelta && !alt && !ctrl ? 'keyDown' : 'rawKeyDown', ...b, ...(suelta && !alt && !ctrl ? { text: key } : {}) });
    await c.enviar('Input.dispatchKeyEvent', { type: 'keyUp', ...b }); await esperar(120);
  };
  const recargar = async () => { await h.abrirPagina(); await esperar(300); };
  return {
    medida, tecla, recargar,
    bien: (si, que) => comprobar(si, `${medida}: ${que}`),
    limpio: async () => { await js(`['em3d-accesibilidad'].forEach((k) => localStorage.removeItem(k))`); await recargar(); },
    guardado: () => js(`JSON.parse(localStorage.getItem('em3d-accesibilidad') || 'null')`),
    raiz: () => js(`({ ...document.documentElement.dataset })`),
    ajustes: async () => { await js(`document.activeElement && document.activeElement.blur()`); if (await js(`document.getElementById('ajustes').hidden`)) await tecla('Escape'); await esperar(250); },
    // elegir en un grupo de Accesibilidad
    elegir: async (grupo, texto) => clic(`#ajustesCuerpo [aria-label="${grupo}"] :is(button, summary)`, texto, { pausa: 350 }),
    sinSolapes: async (que) => { const s = await solapes(); comprobar(!s.length, `${medida}: ${que}, nada encimado${s.length ? `: ${s.join(' · ')}` : ''}`); },
    // la cámara, para saber si algo la movió
    camara: () => js(`(()=>{const a=__em3d,p=a.camera.position,t=a.controls.target;return { p:[p.x,p.y,p.z], t:[t.x,t.y,t.z], d:p.distanceTo(t), az:a.controls.getAzimuthalAngle()*180/Math.PI, po:a.controls.getPolarAngle()*180/Math.PI };})()`),
  };
}

/* ---------- atajos de una letra y girar con el teclado ---------- */
PARTES.atajos = async ({ js, ir, esperar, tecla, bien, ajustes, elegir, guardado, recargar, camara, raiz, captura, medida, sinSolapes, cel }) => {
  await ir('modelos-bohr', 700);
  const sonido = () => js(`document.getElementById('btnSonido').getAttribute('aria-pressed')`), oculta = () => js(`document.getElementById('app').classList.contains('sin-ui')`);
  const s0 = await sonido(); await tecla('u'); const s1 = await sonido(); await tecla('u');
  bien(s0 !== s1 && await sonido() === s0, 'de fábrica, U cambia el sonido');
  await ajustes(); await sinSolapes('Ajustes'); await elegir('Atajos de una letra', 'Apagados');
  bien((await guardado()).teclas === 'no', 'apagarlos queda guardado');
  await captura(`atajos_${medida}`);
  await recargar(); await ir('modelos-bohr', 700);
  await tecla('u'); await tecla('h');
  bien(await sonido() === s0 && !(await oculta()) && (await raiz()).teclas === 'no', 'apagados, y después de recargar, U y H no hacen nada');
  if (!cel) bien(await js(`[...document.querySelectorAll('.tecla-esq[data-suelta]')].length > 0 && [...document.querySelectorAll('.tecla-esq[data-suelta]')].every((e) => !e.getClientRects().length)`), 'apagados: los botones no anuncian esas letras');
  await tecla('F2'); await esperar(500); const doc = await js(`__em3d.ajustes.docente`); await tecla('Escape'); await tecla('F2'); // al entrar ofrece elegir la clase await esperar(500);
  bien(doc && !(await js(`__em3d.ajustes.docente`)), 'apagados: F2 sigue entrando y saliendo del Modo docente');
  // escribir en una casilla no cambia
  await js(`__em3d.abrirGlosario()`); await esperar(300);
  const casilla = await js(`(()=>{const i=document.querySelector('.dlg-glosario input'); if(!i) return false; i.focus(); return true;})()`);
  for (const k of 'sal') await tecla(k);
  bien(casilla && await js(`document.querySelector('.dlg-glosario input').value`) === 'sal', 'apagados: en una casilla se escribe igual');
  await tecla('Escape'); await tecla('Escape'); await js(`document.getElementById('ajustes').hidden || __em3d.antesDeVentana()`);
  await ajustes(); await elegir('Atajos de una letra', 'Solo con Alt'); await tecla('Escape'); await esperar(200);
  await tecla('u'); const sola = await sonido(); await tecla('u', { alt: true }); const conAlt = await sonido(); await tecla('u', { alt: true });
  bien(sola === s0 && conAlt !== s0, 'con Alt: U sola no hace nada y Alt + U cambia el sonido');
  // girar
  await esperar(900); const a = await camara(); await tecla('ArrowRight', { alt: true }); await esperar(700); const b = await camara(); await tecla('ArrowUp', { alt: true }); await esperar(700); const d = await camara();
  const giro = ((b.az - a.az + 540) % 360) - 180;
  bien(Math.abs(giro - 15) < 1.5 && Math.abs(b.d - a.d) < 0.02 * a.d, `Alt + → gira 15° sin acercarse (${giro.toFixed(1)}°)`);
  bien(Math.abs(b.po - d.po - 15) < 1.5 || d.po < 3, `Alt + ↑ mira desde más arriba (${(b.po - d.po).toFixed(1)}°)`);
  bien(await js(`location.href.includes('Espacio_Molecular_3D') && __em3d.modoId === 'modelos'`), 'Alt + flechas no cambia de página');
};

/* ---------- lectura cómoda ---------- */
const LETRA = `(()=>{ const p = [...document.querySelectorAll('#panelCuerpo p.ptxt')].filter((e) => e.getClientRects().length).sort((a, b) => b.textContent.length - a.textContent.length)[0]; if (!p) return null; const s = getComputedStyle(p), t = parseFloat(s.fontSize), largo = (e) => { const r = document.createRange(), w = document.createTreeWalker(e, 4); let max = 0, n = 0, y = null; for (let t = w.nextNode(); t; t = w.nextNode()) for (let i = 0; i < t.length; i++) { r.setStart(t, i); r.setEnd(t, i + 1); const b = r.getBoundingClientRect(); if (!b.width) continue; if (y !== null && b.top > y + 3) n = 0; if (y === null || b.top > y + 3 || n === 0) y = b.bottom - 3; max = Math.max(max, ++n); } return max; };
  const c = document.getElementById('panelCuerpo'), P = document.getElementById('panel').getBoundingClientRect();
  return { tam: t, alto: parseFloat(s.lineHeight) / t, sep: (parseFloat(s.letterSpacing) || 0) / t, pal: (parseFloat(s.wordSpacing) || 0) / t, fam: s.fontFamily, izq: s.textAlign !== 'justify', letras: largo(p), sobra: c.scrollWidth - c.clientWidth, parte: P.width / innerWidth, altoPanel: P.height / innerHeight }; })()`;
PARTES.lectura = async ({ js, ir, esperar, tecla, bien, ajustes, elegir, guardado, recargar, captura, medida, sinSolapes, cel, panel, clicEn, docente, W, H }) => {
  const abre = async (s) => { await ir(s, 700); await panel('abierto'); await esperar(500); return js(LETRA); };
  const base = await abre('enlace-covalente');
  bien(base.izq && base.sep === 0 && base.letras <= 80, `de fábrica: a la izquierda y sin aire de más (${base.tam} px, ${base.letras} letras por renglón)`);
  await panel(cel ? 'oculto' : 'plegado');
  for (const [nombre, id, min] of [['Lectura cómoda', 'comoda', 1.1], ['Más espacio', 'espacio', 1.15], ['Letra grande', 'grande', 1.45]]) {
    await ajustes(); await elegir('Cómo quiero leer', nombre);
    const m = await js(`(()=>{const p=document.querySelector('.acc-muestra p'), s=getComputedStyle(p); return parseFloat(s.fontSize);})()`);
    if (id === 'espacio') { await js(`document.querySelector('.acc-perfiles').scrollIntoView()`); await esperar(200); await sinSolapes('Ajustes con la lectura elegida'); await captura(`lectura-ajustes_${medida}`); }
    await tecla('Escape'); await esperar(200);
    const e = await abre('enlace-covalente');
    bien(Math.abs(e.tam / base.tam - min) < 0.03 && Math.abs(m / base.tam - min) < 0.03, `${nombre}: la letra crece y la muestra lo anticipa (${base.tam} → ${e.tam.toFixed(1)} px)`);
    bien(e.letras <= 80 && e.sobra <= 1 && e.parte <= (cel ? 1 : 0.425), `${nombre}: ${e.letras} letras por renglón, nada se sale y el panel ocupa ${Math.round(e.parte * 100)} % del ancho`);
    if (id !== 'comoda') {
      const f = await js(`(()=>{ const p=[...document.querySelectorAll('#panelCuerpo p.ptxt')].filter((e)=>e.getClientRects().length)[0], x=document.createElement('canvas').getContext('2d'), w=(f)=>{x.font='40px '+f; return x.measureText('Il1 O0 agua').width;}; return { cargadas:[...document.fonts].filter((f)=>/Atkinson/.test(f.family)&&f.status==='loaded').map((f)=>f.weight), propia:w("'Atkinson Hyperlegible Next', monospace")!==w('monospace'), peso:getComputedStyle(p).fontWeight, fuera:performance.getEntriesByType('resource').filter((r)=>/^http/.test(r.name)&&!/version\\.json/.test(r.name)).length }; })()`);
      bien(f.propia && f.cargadas.includes(f.peso) && f.fuera === 0, `${nombre}: usa la letra Atkinson que va dentro (peso ${f.peso}), sin pedirla a internet (lo único que se consulta es si hay versión nueva)`);
    }
    if (id === 'espacio') {
      bien(e.alto >= 1.5 && e.sep >= 0.119 && e.pal >= 0.159, `${nombre}: aire de la norma (renglón ${e.alto.toFixed(2)}, letras ${e.sep.toFixed(2)}, palabras ${e.pal.toFixed(2)})`);
      const f = await js(`(()=>{const l=[...document.querySelectorAll('#panelCuerpo .fq')]; return { n:l.length, mal:l.filter((x)=>parseFloat(getComputedStyle(x).letterSpacing) || x.getClientRects().length > [...x.querySelectorAll('sub,sup')].length*2+1 || getComputedStyle(x).whiteSpace!=='nowrap').map((x)=>x.textContent), t:l.slice(0,6).map((x)=>x.textContent) };})()`);
      bien(f.n > 0 && !f.mal.length, `${nombre}: ${f.n} fórmulas enteras y sin separar (${f.t.join(', ')})${f.mal.length ? ` · mal: ${f.mal.join(', ')}` : ''}`);
    }
    await sinSolapes(`${nombre}, Leer abierto`); await captura(`lectura-${id}_${medida}`);
    if (id === 'espacio') { // en las fichas la letra trae normal y negrita: los datos no pueden salir todos en negrita
      await panel(cel ? 'oculto' : 'plegado'); await js(`__em3d.ficha.mostrar({ titulo: 'Agua', html: '<dl class="fl"><dt>Masa molar</dt><dd>18,02 g/mol</dd></dl><p class="nota">Forma puentes de hidrógeno.</p>' })`); await esperar(250);
      const d = await js(`['dt','dd','.nota'].map((q)=>{const s=getComputedStyle(document.querySelector('#ficha .ficha-cuerpo '+q)); return [s.fontWeight, /Atkinson/.test(s.fontFamily)];})`);
      bien(d.every((x) => x[1]) && d.map((x) => x[0]).join() === '400,700,400', `${nombre}: en la ficha, solo el dato va en negrita (${d.map((x) => x[0]).join(', ')})`);
      await captura(`lectura-ficha_${medida}`); await js(`__em3d.ficha.ocultar()`);
    }
    await panel(cel ? 'oculto' : 'plegado');
  }
  // queda guardado, y las secciones con más texto y tablas también caben
  await recargar(); const g = await guardado();
  bien(g.lectura === 'grande', 'el perfil sigue después de recargar');
  for (const s of cel ? ['vida-tierra', 'compuestos-nombres'] : ['vida-tierra', 'generacion-matriz', 'compuestos-nombres', 'materia-estados']) { const e = await abre(s); bien(!e || (e.sobra <= 1 && e.letras <= 80), `${s} con letra grande: nada se sale a lo ancho${e ? ` (${e.sobra} px, ${e.letras} letras)` : ''}`); await sinSolapes(`${s} con letra grande`); await panel(cel ? 'oculto' : 'plegado'); }
  // regla de lectura con el teclado
  await ajustes(); await elegir('Cómo quiero leer', 'Normal'); await elegir('Cómo quiero leer', 'Regla de lectura'); await tecla('Escape'); await esperar(200);
  await abre('modelos-leyes');
  const donde = await js(`(()=>{const p=[...document.querySelectorAll('#panelCuerpo p.ptxt')].filter((e)=>e.getClientRects().length)[0]; p.scrollIntoView({block:'nearest'}); const r=p.getBoundingClientRect(); return [r.left+20, r.top+8];})()`);
  await clicEn(...donde); await esperar(200);
  const uno = await js(`[...document.querySelectorAll('.lec-on')].map((e)=>e.textContent.slice(0,40))`);
  const cam = await js(`__em3d.controls.target.toArray().join()`); await tecla('ArrowDown'); await esperar(150);
  const dos = await js(`({ on:[...document.querySelectorAll('.lec-on')].map((e)=>e.textContent.slice(0,40)), opaco:+getComputedStyle([...document.querySelectorAll('.lec-b:not(.lec-on)')][0]).opacity })`);
  bien(uno.length === 1 && dos.on.length === 1 && dos.on[0] !== uno[0] && dos.opaco < 0.6 && cam === await js(`__em3d.controls.target.toArray().join()`), 'regla de lectura: ↓ pasa al párrafo siguiente, los demás se atenúan y la vista 3D no se mueve');
  await captura(`lectura-regla_${medida}`); await tecla('Escape');
  bien(await js(`!document.querySelector('.lec-on') && document.getElementById('ajustes').hidden`), 'regla de lectura: Esc la termina sin abrir Ajustes');
};

/* ---------- movimiento y «Necesito calma» ---------- */
// huella de lo que muestra el 3D, para saber si algo se movió sin que nadie toque nada
const HUELLA = `(()=>{ const a = __em3d, l = []; a.scene.traverseVisible((o) => { if (o.isMesh || o.isSprite || o.isPoints) { const e = o.matrixWorld.elements; l.push(Math.round((e[12] * 7 + e[13] * 11 + e[14] * 13 + e[0] * 3) * 200)); } }); return l.join(); })()`;
PARTES.calma = async ({ js, c, ir, esperar, tecla, bien, ajustes, elegir, guardado, recargar, raiz, clic, captura, medida, sinSolapes, cel, clicEn, W, H }) => {
  const quietud = async (ms = 1000) => { const a = await js(HUELLA), n = await js('__em3d.renderer.info.render.frame'); await esperar(ms); return { igual: a === await js(HUELLA), cuadros: await js('__em3d.renderer.info.render.frame') - n }; };
  await ir('materia-estados', 1200);
  bien(!(await quietud(500)).igual, 'de fábrica, las partículas del agua se mueven');
  await ajustes(); await elegir('Movimiento', 'Quieto'); await js(`document.querySelector('#ajustesCuerpo [aria-label="Movimiento"]').scrollIntoView()`); await esperar(150); await captura(`calma-ajustes_${medida}`); await tecla('Escape');
  await recargar(); await ir('materia-estados', 1200); await esperar(1700);
  bien((await guardado()).mov === 'quieto' && (await raiz()).mov === '0', 'Quieto sigue después de recargar');
  const q = await quietud(1500); bien(q.igual && q.cuadros <= 1, `Quieto: sin tocar nada no se mueve ni se dibuja (${q.cuadros} cuadros en 1,5 s)`);
  // girar la vista no echa a andar la escena, tocar un control sí
  await tecla('ArrowRight', { alt: true }); await esperar(300); bien((await quietud(500)).igual, 'Quieto: girar la vista no mueve la escena');
  // cámara: de una vez
  const viaje = await js(`(()=>{const a=__em3d; a.irA(a.controls.target.clone(), a.camera.position.distanceTo(a.controls.target)*1.4); return new Promise((ok)=>setTimeout(()=>ok(a.viajando),120));})()`);
  bien(viaje === false, 'Quieto: la vista cambia de una vez, sin deslizarse');
  // reproductor por pasos
  await ir('modelos-leyes', 1200);
  const rep = () => js(`(()=>{const b=document.querySelector('#barra .baccion'); return { t:b.querySelector('.ba-txt').textContent, e:b.dataset.estado, pasos:[...document.querySelectorAll('#barra .rp-paso')].map((x)=>x.classList.contains('ok')?'✓':x.getAttribute('aria-current')?'•':'-').join('') };})()`);
  const r0 = await rep(); await clic('#barra .baccion'); const r1 = await rep(); await clic('#barra .baccion'); const r2 = await rep(); await clic('#barra .baccion'); const r3 = await rep();
  bien(r1.t === 'Siguiente' && r1.pasos === '•--' && r2.pasos === '✓•-' && r3.pasos === '✓✓✓' && r3.e === 'hecho', `Quieto: el reproductor va paso a paso (${r0.t}: ${[r1, r2, r3].map((x) => x.pasos).join(' → ')})`);
  await captura(`calma-pasos_${medida}`);
  // suave
  await ajustes(); await elegir('Movimiento', 'Suave'); await tecla('Escape'); await esperar(200);
  const ritmo = (dt) => js(`__em3d.marcha(${dt})`);
  bien((await raiz()).mov === '1' && Math.abs(await ritmo(1) - 0.75) < 1e-9, 'Suave: lo que enseña va a 0,75×');
  // necesito calma, de un toque
  await ajustes(); await elegir('Movimiento', 'Todo'); await tecla('Escape'); await ir('materia-estados', 900); await tecla('u'); await esperar(200);
  await clic('#btnCalma'); await esperar(300);
  const g = await guardado();
  bien(!!g.calma && g.mov === 'todo' && await js(`document.getElementById('btnSonido').getAttribute('aria-pressed') === 'false' && !__em3d.polvo.visible && document.documentElement.hasAttribute('data-calma')`), 'Necesito calma: un toque en Más deja todo quieto, en silencio y sin polvo de fondo');
  await sinSolapes('con calma'); await captura(`calma-lista_${medida}`);
  await recargar(); await ir('materia-estados', 1200); await esperar(1700);
  bien((await quietud(700)).igual, 'Necesito calma: sigue después de recargar');
  await tecla('Pause'); await esperar(300);
  bien((await guardado()).calma === null && (await raiz()).mov === '2' && await js(`document.getElementById('btnSonido').getAttribute('aria-pressed')`) === 'true' && !(await quietud(400)).igual, 'Pausa: otro toque devuelve el sonido y el movimiento');
  await tecla('u');
  // lo que pide el sistema se respeta sin tocar nada, y en vivo
  await js(`localStorage.removeItem('em3d-accesibilidad')`); await recargar(); await ir('enlace-redes', 900);
  const antes = (await raiz()).mov; await c.enviar('Emulation.setEmulatedMedia', { features: [{ name: 'prefers-reduced-motion', value: 'reduce' }] });
  // el aviso del sistema llega con el cuadro siguiente: se espera a que llegue y se anota cuánto tardó
  const t0 = Date.now(); let tardo = -1;
  while (Date.now() - t0 < 4000) { if ((await raiz()).mov === '0') { tardo = Date.now() - t0; break; } await esperar(50); }
  const luego = (await raiz()).mov, gira = await js(`__em3d.controls.autoRotate`);
  bien(antes === '2' && luego === '0' && gira === false, `«Reducir movimiento» del sistema se nota al tiro, sin recargar (nivel ${antes} → ${luego} en ${tardo} ms, gira sola: ${gira}, el sistema pide: ${await js(`matchMedia('(prefers-reduced-motion: reduce)').matches`)})`);
  await c.enviar('Emulation.setEmulatedMedia', { features: [] });
};

// «reducir movimiento» del sistema, prendido y apagado varias veces: que nunca se pierda el cambio
PARTES.sistema = async ({ js, c, ir, esperar, bien, recargar, raiz }) => {
  const pedir = (v) => c.enviar('Emulation.setEmulatedMedia', { features: v ? [{ name: 'prefers-reduced-motion', value: 'reduce' }] : [] });
  await js(`localStorage.removeItem('em3d-accesibilidad')`); await recargar(); await ir('enlace-redes', 900);
  const tardes = [];
  for (let i = 0; i < 10; i++) {
    const quiere = i % 2 ? '2' : '0', t0 = Date.now(); await pedir(quiere === '0');
    while ((await raiz()).mov !== quiere && Date.now() - t0 < 3000) await esperar(30);
    const llego = (await raiz()).mov === quiere;
    tardes.push(llego ? Date.now() - t0 : -1); await esperar(120 + i * 40);
  }
  await pedir(false);
  bien(!tardes.includes(-1), `el cambio del sistema llega siempre (${tardes.join(', ')} ms)`);
};

/* ---------- colores de los átomos, señas y simulador ---------- */
// colores que muestra la escena, contando los que van por vértice o por pieza, para ver que no queden átomos viejos y nuevos mezclados
const TONOS = `(()=>{ const s = new Set(), a = __em3d; const hex = (r,g,b) => { const f=(v)=>Math.round(255*(v<=0.0031308?v*12.92:1.055*Math.pow(v,1/2.4)-0.055)); return '#'+[r,g,b].map((v)=>f(v).toString(16).padStart(2,'0')).join('').toUpperCase(); };
  a.scene.traverseVisible((o)=>{ if(!o.isMesh||!o.material||Array.isArray(o.material)) return; const g=o.geometry; if(!(g.type==='SphereGeometry'||g.userData.simbolos)) return; const c=g.attributes.color; if(o.material.vertexColors&&c){ for(let i=0;i<c.count;i+=7) s.add(hex(c.getX(i),c.getY(i),c.getZ(i))); } else if(o.material.color) s.add('#'+o.material.color.getHexString().toUpperCase()); }); return [...s]; })()`;
PARTES.colores = async ({ js, ir, esperar, tecla, bien, ajustes, elegir, guardado, recargar, captura, medida, sinSolapes, cel, clicEn }) => {
  const VIEJOS = ['#E5392E', '#3D6FE0', '#35B84A', '#8D58E3', '#F2C12E'], NUEVOS = ['#B10A0A', '#587CF7', '#4FEA9F', '#6F4BB4', '#F7DC22'];
  const mezcla = async () => { const t = await js(TONOS); return { v: t.filter((x) => VIEJOS.includes(x)), n: t.filter((x) => NUEVOS.includes(x)) }; };
  await ir('enlace-covalente', 1200);
  let m = await mezcla(); bien(m.v.length > 0 && !m.n.length, `de fábrica, los colores de siempre (${m.v})`);
  await ajustes(); await elegir('Colores de los átomos', 'Distinguibles'); await esperar(900);
  bien(await js(`!!document.querySelector('#ajustesCuerpo .acc-atomos') && document.getElementById('ajustes').open !== false`), 'el cambio se ve al tiro, con Ajustes abierto');
  await tecla('Escape'); await esperar(300);
  m = await mezcla(); bien(!m.v.length && m.n.length > 0, `Distinguibles: ningún átomo con el color viejo (${m.n})`);
  for (const s of ['modelos-leyes', 'materia-estados', 'vida-tierra', 'enlace-redes', 'reacciones-tipos']) { await ir(s, 1300); m = await mezcla(); bien(!m.v.length, `Distinguibles en ${s}: sin colores viejos mezclados (${m.v.join() || 'ninguno'})`); }
  // señas
  await ajustes(); await elegir('Colores de los átomos', 'Con señas'); await esperar(300); await js(`document.querySelector('#ajustesCuerpo [aria-label="Colores de los átomos"]').scrollIntoView()`); await esperar(150);
  await captura(`colores-ajustes_${medida}`); await tecla('Escape');
  await recargar(); await ir('enlace-redes', 2500);
  const n = await js('__em3d.senas.cuantos()'); bien((await guardado()).color === 'senas' && n > 0, `Con señas: sigue después de recargar y hay ${n} símbolos a la vista`);
  await captura(`colores-redes_${medida}`);
  await ir('materia-estados', 1800); await captura(`colores-agua_${medida}`); const nAgua = await js('__em3d.senas.cuantos()');
  await ir('enlace-covalente', 1500); const nCov = await js('__em3d.senas.cuantos()'); await captura(`colores-covalente_${medida}`); await sinSolapes('con señas');
  bien(nCov === 0, `donde el átomo ya tiene su símbolo, no se repite (${nCov}); en el agua van ${nAgua}`);
  // reposo: con señas también descansa
  await ajustes(); await elegir('Movimiento', 'Quieto'); await tecla('Escape'); await ir('materia-estados', 1500); await esperar(3000);
  const f0 = await js('__em3d.renderer.info.render.frame'); await esperar(1200); const f1 = await js('__em3d.renderer.info.render.frame'); bien(f1 - f0 <= 1, `con señas, la app también vuelve a reposo (${f1 - f0} cuadros)`);
  await ajustes(); await elegir('Movimiento', 'Según el equipo');
  // simulador
  await elegir('Colores de los átomos', 'Deuteranopía'); await esperar(300);
  bien(await js(`document.documentElement.style.filter.includes('fVista') && !!document.querySelector('#filtroVista feColorMatrix')`), 'Ver como… pone el filtro en toda la pantalla'); await tecla('Escape'); await captura(`colores-deutera_${medida}`);
  await ir('modelos-leyes', 900); bien(await js(`!document.documentElement.style.filter && !document.getElementById('filtroVista')`), 'Ver como… se apaga al cambiar de sección');
  // la propuesta con «Colores seguros»
  await js(`localStorage.removeItem('em3d-accesibilidad')`); await recargar(); await ir('enlace-covalente', 900); await ajustes();
  await js(`[...document.querySelectorAll('#ajustes .tema-b')].find((b)=>b.textContent.includes('Colores seguros')).click()`); await esperar(900);
  const hay = await js(`!document.querySelector('.acc-propuesta').hidden`); await captura(`colores-propuesta_${medida}`);
  await js(`[...document.querySelectorAll('.acc-propuesta button')][0].click()`); await esperar(900);
  bien(hay && (await guardado()).color === 'distinguibles' && (await guardado()).propuesto === true && await js(`document.querySelector('.acc-propuesta').hidden`), 'con «Colores seguros» se ofrece una vez y basta un toque');
  await js(`[...document.querySelectorAll('#ajustes .tema-b')][0].click()`); await esperar(600); await elegir('Colores de los átomos', 'De siempre'); await esperar(900); await tecla('Escape');
  m = await mezcla(); bien(m.v.length > 0 && !m.n.length, `al volver, los colores de siempre (${m.v})`);
};

// vistazo a las señas en otras secciones, y con la paleta «Noche»
PARTES.vistazo = async ({ js, ir, esperar, tecla, bien, ajustes, elegir, captura, medida, sinSolapes }) => {
  await ir('enlace-covalente', 900); await ajustes(); await elegir('Colores de los átomos', 'Con señas'); await esperar(300);
  await js(`[...document.querySelectorAll('#ajustes .tema-b')].find((b)=>b.textContent.includes('Noche')).click()`); await esperar(900); await tecla('Escape');
  for (const s of (process.env.VER || 'atomo-particulas,tabla-periodica,compuestos-nombres,vida-tierra').split(',')) {
    await ir(s, 2200); await captura(`senas-${s}_${medida}`); await sinSolapes(`${s} con señas`);
    bien(true, `${s}: ${await js('__em3d.senas.cuantos()')} símbolos`);
  }
};

// barrido: con «Distinguibles», ninguna sección con átomos se queda con un color viejo
PARTES.barrido = async ({ js, ir, esperar, tecla, bien, ajustes, elegir }) => {
  const VIEJOS = ['#E5392E', '#3D6FE0', '#35B84A', '#8D58E3', '#F2C12E', '#C0643A', '#C8803C', '#4E9A5A', '#58B368', '#F28C28', '#7A45C9'];
  await ir('enlace-covalente', 900); await ajustes(); await elegir('Colores de los átomos', 'Con señas'); await esperar(500); await tecla('Escape');
  const malas = [], cuenta = [], lista = process.env.VER ? process.env.VER.split(',') : parteDe(SECCIONES.filter((s) => !s.startsWith('inicio')), process.env.VER_PARTE || '');
  for (const s of lista) { await ir(s, 750); const t = (await js(TONOS)).filter((x) => VIEJOS.includes(x)); if (t.length) malas.push(`${s}: ${t}`); cuenta.push(`${s} ${await js('__em3d.senas.cuantos()')}`); }
  bien(!malas.length, `${lista.length} secciones sin colores viejos ${malas.join(' · ')}`);
  console.log('  símbolos:', cuenta.join(' · '));
};

// memoria: cambiar 20 veces de colores y volver no deja nada de más en la tarjeta de video
PARTES.memoria = async ({ js, ir, esperar, tecla, bien, ajustes, elegir }) => {
  const mide = () => js(`(()=>{ const m = __em3d.renderer.info.memory; return [m.geometries, m.textures, __em3d.renderer.info.programs.length]; })()`);
  for (const s of ['enlace-redes', 'vida-cadenas']) {
    await ir(s, 1500); await ajustes();
    const vuelta = async () => { await elegir('Colores de los átomos', 'Con señas'); await esperar(260); await elegir('Colores de los átomos', 'De siempre'); await esperar(260); };
    await vuelta(); await vuelta(); await esperar(700); const a = await mide();
    for (let i = 0; i < 10; i++) await vuelta();
    await esperar(700); const b = await mide(); await tecla('Escape');
    bien(b[0] <= a[0] + 1 && b[1] <= a[1] + 1 && b[2] <= a[2] + 1, `${s}: 20 cambios de colores sin acumular memoria (formas ${a[0]} → ${b[0]}, texturas ${a[1]} → ${b[1]}, programas ${a[2]} → ${b[2]})`);
  }
};

/* ---------- lectura en voz alta ---------- */
// Edge sin ventana no suena: se cambia el motor de voz por uno de mentira que anota lo que le piden decir y avisa como los de verdad
const VOCES = { equipo: [['Microsoft Catalina Online (Natural) - Spanish (Chile)', 'es-CL', false], ['Microsoft Helena - Spanish (Spain)', 'es-ES', true], ['Microsoft Sabina - Spanish (Mexico)', 'es-MX', true], ['Microsoft Zira - English (United States)', 'en-US', true]], ninguna: [], enLinea: [['Google español', 'es-ES', false]] };
const motorFalso = (lista, { dura = 60, mudo = false } = {}) => `(() => {
  const V = window.__voz = { dichas: [], ahora: null, reloj: 0, cortes: 0, mudo: ${mudo}, dura: ${dura} };
  const voces = ${JSON.stringify(lista)}.map(([name, lang, localService]) => ({ name, lang, localService, voiceURI: name }));
  const m = { paused: false, getVoices: () => voces, addEventListener() {}, removeEventListener() {}, resume() {},
    cancel() { const u = V.ahora; V.ahora = null; clearTimeout(V.reloj); if (u) { V.cortes++; setTimeout(() => u.onerror && u.onerror({ error: 'interrupted' }), 5); } },
    speak(u) { V.dichas.push({ t: u.text, voz: u.voice && u.voice.name, vel: u.rate }); if (V.mudo) return; V.ahora = u; V.reloj = setTimeout(() => { u.onstart && u.onstart({}); V.reloj = setTimeout(() => { V.ahora = null; u.onend && u.onend({}); }, V.dura); }, 10); } };
  Object.defineProperty(window, 'speechSynthesis', { configurable: true, value: m });
  window.SpeechSynthesisUtterance = class { constructor(t) { this.text = t; this.rate = 1; this.voice = null; } };
})()`;
const conVoz = ({ js, ir, esperar, bien, cel, panel }) => {
  const poner = (lista, o) => js(motorFalso(VOCES[lista], o));
  const E = () => js(`(() => { const v = document.querySelector('.voz'), on = document.querySelector('.lec-on'), l = CSS.highlights && CSS.highlights.get('voz-frase'); return { barra: !!v && v.getClientRects().length > 0, activa: __em3d.voz.activa(), sigue: v ? v.querySelector('.voz-sigue').getAttribute('aria-label') : '', vel: v ? v.querySelector('.voz-vel').textContent : '', on: on ? on.textContent.slice(0, 40) : '', frase: l ? [...l].map(String).join('') : '', n: __voz.dichas.length, ultima: (__voz.dichas.at(-1) || {}).t || '', suena: !!__voz.ahora, boton: document.getElementById('btnEscuchar').getClientRects().length > 0 }; })()`);
  const abrir = async (s) => { await ir(s, 700); await panel(cel ? 'abierto' : 'plegado'); await esperar(400); };
  const callada = async (que) => { await esperar(400); const a = await E(); await esperar(900); const b = await E(); bien(!b.activa && !b.barra && !b.suena && !b.on && !b.frase && a.n === b.n, `${que}: se calla, se va la barra y no queda nada marcado ni en la cola`); };
  return { poner, E, abrir, callada };
};
PARTES.voz = async (h) => {
  const { js, ir, esperar, tecla, bien, guardado, clic, captura, medida, sinSolapes, panel } = h, { poner, E, abrir, callada } = conVoz(h);
  // leer de corrido
  await abrir('modelos-leyes'); bien(await js(`speechSynthesis.dePrueba === true && !speechSynthesis.getVoices().length`), 'el Edge de prueba no tiene voz: nada sale por los parlantes'); await poner('equipo', { dura: 40 });
  await sinSolapes('el botón Escuchar'); await clic('#btnEscuchar', null, { pausa: 200 });
  const parte = await E(); bien(parte.activa && parte.barra && !parte.boton && parte.on, `Escuchar abre la explicación completa y muestra la barra (${parte.on}…)`);
  const total = await js(`document.querySelectorAll('#panelCuerpo p').length`);
  for (let i = 0; i < 80 && (await E()).activa; i++) await esperar(250);
  const dichas = await js(`__voz.dichas`); await callada('al terminar');
  bien(dichas.length >= Math.min(6, total) && dichas.every((d) => d.t.length <= 160) && !dichas.some((d) => /[₀-₉⁺⁻→]/.test(d.t)), `leyó todo: ${dichas.length} frases, la más larga de ${Math.max(...dichas.map((d) => d.t.length))} letras y sin signos raros`);
  bien(dichas.every((d, i) => !i || d.t !== dichas[i - 1].t), 'no repite frases'); bien(dichas.every((d) => /Sabina/.test(d.voz)), 'usa sola la voz del equipo más cercana, no la de internet');
  // pausar, seguir, saltar, velocidad
  await poner('equipo', { dura: 2500 }); await clic('#btnEscuchar', null, { pausa: 300 });
  const uno = await E(); bien(uno.frase && uno.on && uno.frase.length <= 200, `la frase que suena queda marcada («${uno.frase.slice(0, 50)}…»)`);
  await sinSolapes('la barra de lectura'); await captura(`voz-leer_${medida}`);
  await clic('.voz-sigue', null, { pausa: 300 }); const p = await E(); bien(p.activa && !p.suena && /Seguir/.test(p.sigue) && p.frase === uno.frase, 'Pausar calla y deja la frase marcada');
  await clic('.voz-sigue', null, { pausa: 300 }); const q = await E(); bien(q.suena && q.ultima === uno.ultima && /Pausar/.test(q.sigue), 'Seguir vuelve a decir la misma frase');
  if (await js(`document.querySelector('.voz-mas').getClientRects().length > 0`)) await clic('.voz-mas', null, { pausa: 200 });
  await clic('.voz [aria-label="Párrafo siguiente"]', null, { pausa: 300 }); const r = await E(); bien(r.on !== q.on && r.suena, `Párrafo siguiente (${r.on}…)`);
  await clic('.voz [aria-label="Párrafo anterior"]', null, { pausa: 300 }); bien((await E()).on === q.on, 'Párrafo anterior');
  await clic('.voz-vel', null, { pausa: 300 }); const v = await E(), d = await js(`__voz.dichas.at(-1)`); bien(v.vel === '1,25×' && d.vel === 1.25 && d.t === q.ultima && (await guardado()).voz.vel === 1.25, 'la velocidad cambia al momento y queda guardada');
  await clic('.voz-fin', null, { pausa: 200 }); await callada('Detener');
  // se calla sola
  await panel('abierto'); await clic('#btnEscuchar', null, { pausa: 300 }); await ir('materia-estados', 300); await callada('al cambiar de sección');
  await panel('abierto'); await clic('#btnEscuchar', null, { pausa: 300 }); await panel('oculto'); await callada('al cerrar Leer');
  await panel('abierto'); if (await js(`document.getElementById('btnSonido').getAttribute('aria-pressed') !== 'true'`)) await tecla('u');
  await clic('#btnEscuchar', null, { pausa: 300 }); await tecla('u'); await callada('al apagar el sonido con U');
  await clic('#btnEscuchar', null, { pausa: 300 }); await js(`window.dispatchEvent(new Event('pagehide'))`); await esperar(100); bien(!(await E()).suena, 'al cerrar la aplicación también se calla'); await js(`__em3d.voz.detener()`);
  // ficha y glosario
  await panel('oculto'); await ir('tabla-tabla3d', 900); await js(`__em3d.ficha.mostrar({ titulo: 'Agua <span class="sim">H<sub>2</sub>O</span>', html: '<dl class="fl"><dt>Masa molar</dt><dd>18,02 g/mol</dd><dt>Polaridad</dt><dd>Polar (tiene un lado δ− y otro δ+)</dd></dl><p class="nota">Forma puentes de hidrógeno.</p>' })`); await esperar(300);
  if (await js(`!!document.querySelector('#ficha .voz-ir')`)) { await poner('equipo', { dura: 1500 }); await clic('#ficha .voz-ir', null, { pausa: 300 }); const f = await E(); bien(f.activa && f.barra && f.ultima === 'Agua hache dos o', `la ficha se escucha desde su título («${f.ultima}»)`); bien(!(await js(`document.querySelector('#ficha .voz-ir').getClientRects().length`)), 'con la barra puesta, la ficha no repite el botón'); await sinSolapes('la ficha con su barra'); await captura(`voz-ficha_${medida}`); await js(`__em3d.ficha.ocultar ? __em3d.ficha.ocultar() : (document.getElementById('ficha').hidden = true)`); await callada('al cerrar la ficha'); }
  else bien(false, 'la ficha tiene su botón Escuchar');
  await js(`__em3d.abrirGlosario()`); await esperar(400); await poner('equipo', { dura: 1500 }); await clic('.gl-item .voz-ir', null, { pausa: 300 });
  const g = await E(); bien(g.activa && g.barra && g.ultima, `el glosario se escucha (${g.ultima})`); await captura(`voz-glosario_${medida}`); await tecla('Escape'); await callada('al cerrar el glosario');
};
PARTES.vozavisos = async (h) => {
  const { js, ir, esperar, tecla, bien, ajustes, elegir, guardado, recargar, clic, captura, medida, sinSolapes, panel, docente } = h, { poner, E, callada } = conVoz(h);
  // el motor no contesta: avisa y termina
  await js(`document.getElementById('ajustes').hidden || __em3d.antesDeVentana()`); await ir('modelos-leyes', 500); await panel('abierto'); await poner('equipo', { mudo: true }); await clic('#btnEscuchar', null, { pausa: 200 }); await esperar(6800);
  bien((await js(`__voz.dichas.length`)) === 2 && /no respondió/.test(await js(`document.body.innerText`)), 'si el motor no contesta, reintenta una vez y lo dice'); await callada('sin respuesta');
  // sin voces
  for (const [lista, que] of [['ninguna', 'sin voces'], ['enLinea', 'solo con voces en línea']]) {
    await panel('abierto'); await poner(lista); await clic('#btnEscuchar', null, { pausa: 2300 }); const t = await js(`(document.querySelector('.voz-falta') || {}).innerText || ''`);
    bien(/no tiene una voz en español instalada/.test(t) && !(await E()).activa && (await js(`__voz.dichas.length`)) === 0 && /internet/.test(t) === (lista === 'enLinea'), `${que}: lo explica y no manda nada a leer`);
    await sinSolapes(`el aviso ${que}`); await captura(`voz-${lista}_${medida}`); await clic('.voz-falta .btn', null, { pausa: 150 }); bien(!(await js(`document.querySelector('.voz-falta')`)), 'Entendido lo cierra');
  }
  // Ajustes
  await panel('oculto'); await poner('equipo', { dura: 300 }); await ajustes();
  const op = await js(`(() => { const s = document.querySelector('.acc-voz select'); s.scrollIntoView({ block: 'center' }); return [...s.options].map((o) => o.textContent); })()`);
  bien(op.length >= 1, `Ajustes ofrece ${op.length} voces: ${op.join(' / ')}`); await sinSolapes('Ajustes, lectura en voz alta'); await captura(`voz-ajustes_${medida}`);
  await elegir('Velocidad de la voz', '0,8×'); bien((await guardado()).voz.vel === 0.8, 'la velocidad de Ajustes queda guardada'); await tecla('Escape');
  await recargar(); bien((await guardado()).voz.vel === 0.8, 'y sigue después de recargar');
  // Modo docente: no parte sola y se pide en «⋯»
  await ir('modelos-leyes', 600); await poner('equipo', { dura: 2500 }); await docente(true); await esperar(500); const antes = await js(`__voz.dichas.length`);
  await clic('#docMas', null, { pausa: 350 }); await clic('button', 'Escuchar la explicación', { pausa: 500 }); const k = await E();
  bien(antes === 0 && k.activa && k.barra, 'Modo docente: parte solo al pedirla en «⋯»');
  const alto = await js(`Math.min(...[...document.querySelectorAll('.voz .voz-b')].filter((b) => b.getClientRects().length).map((b) => b.getBoundingClientRect().height))`); bien(alto >= 56, `Modo docente: botones de ${alto} px`);
  await sinSolapes('Modo docente con la barra'); await captura(`voz-docente_${medida}`); await tecla('b'); await callada('al oscurecer la pantalla'); await tecla('b'); await docente(false);
};
// lo que se diría en secciones con tablas, listas y ecuaciones: VER=seccion,seccion
PARTES.dicho = async ({ js, ir, esperar, bien, panel, log }) => {
  if (!process.env.VER) return;
  for (const s of process.env.VER.split(',')) {
    await ir(s, 600); await panel('abierto'); await esperar(300); await js(motorFalso(VOCES.equipo, { dura: 1 })); await js(`document.getElementById('btnEscuchar').click()`);
    for (let i = 0; i < 60 && await js(`__em3d.voz.activa()`); i++) await esperar(200);
    const d = await js(`__voz.dichas.map((x) => x.t)`); d.forEach((t) => log(`      ${t}`));
    bien(d.length > 0 && d.every((t) => t.length <= 160 && !/[₀-₉⁺⁻→⇌]|\p{Ll}\p{Lu}/u.test(t)), `${s}: ${d.length} frases`);
  }
};
