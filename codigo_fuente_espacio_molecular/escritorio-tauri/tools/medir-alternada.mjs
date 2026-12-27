// Fluidez de dos versiones de la app, una después de la otra y varias vueltas: así lo que haga el PC mientras tanto les pega
// a las dos por igual. Milisegundos por cuadro completo (cálculos + dibujo + espera a la tarjeta), llamadas y triángulos.
// Edge sin ventana, con reloj simulado como medir-webgl.mjs.
//
//   node tools/medir-alternada.mjs --base=dist/antes_1.4.0.html --salida=pv-abcde-alternada
//   node tools/medir-alternada.mjs --base=… --tamanos=1920x1080,celular --vueltas=5 --solo=carbono,nitrogeno-p5
//
// celular: 390×844 a densidad 3, con dedo y el procesador 4 veces más lento. «-paneo» arrastra con el botón derecho en cada
// cuadro; «-zoom» acerca con la rueda y sigue acercando y alejando (sin botones apretados: con uno apretado la app ignora la rueda).
import { spawn, execFileSync } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';
import { pathToFileURL } from 'node:url';
import { Cdp, esperar } from './cdp.mjs';

const AQUI = path.resolve(import.meta.dirname, '..'), FUENTE = path.resolve(AQUI, '..');
const arg = (n, d) => { const a = process.argv.find((x) => x.startsWith(`--${n}=`)); return a ? a.slice(n.length + 3) : d; };
const SALIDA = path.join(AQUI, 'verificacion', arg('salida', 'alternada')), PERFIL = path.join(AQUI, 'verificacion', `.perfil-alt-${process.pid}`), PUERTO = Number(arg('puerto', '9337'));
const VERSIONES = [['base', arg('base', 'dist/antes_1.4.0.html')], ['nueva', arg('archivo', 'dist/Espacio_Molecular_3D.html')]].filter(([, f]) => f).map(([n, f]) => [n, path.resolve(FUENTE, f)]);
const TAMANOS = arg('tamanos', '1920x1080,celular').split(','), VUELTAS = Number(arg('vueltas', '5')), CUADROS = Number(arg('cuadros', '120')), SOLO = arg('solo', '').split(',').filter(Boolean);
// [nombre, módulo, parte, paso de la línea de tiempo que se aprieta (0: ninguno; -1: el botón grande), movimiento de la cámara]
const E = [
  ['estados', 'materia', 'estados'], ['cuerpo', 'entorno', 'cuerpo'], ['litio', 'entorno', 'litio'], ['tierra', 'vida', 'tierra'], ['traza', 'vida', 'traza'], ['recursos', 'vida', 'recursos'],
  ['carbono', 'vida', 'carbono'], ...[1, 2, 3, 4, 5, 6, 7].map((i) => [`carbono-p${i}`, 'vida', 'carbono', i]), ['nitrogeno', 'vida', 'nitrogeno'], ...[1, 2, 3, 4, 5, 6].map((i) => [`nitrogeno-p${i}`, 'vida', 'nitrogeno', i]),
  ['alcalinos', 'tabla', 'alcalinos'], ['geometria', 'fuerzas', 'geometria'], ['polaridad', 'fuerzas', 'polaridad'], ['globos', 'experimentos', 'globo'], ['casa', 'circuitos', 'casa'], ['calor', 'experimentos', 'calor'],
  ['tabla3d', 'tabla', 'tabla3d'], ['octeto', 'enlace', 'octeto'], ['formacion', 'enlace', 'formacion'], ['generador', 'generacion', 'generador', -1],
  ...[['estados', 'materia', 'estados'], ['litio', 'entorno', 'litio'], ['carbono', 'vida', 'carbono'], ['nitrogeno', 'vida', 'nitrogeno'], ['tabla3d', 'tabla', 'tabla3d'], ['casa', 'circuitos', 'casa']].flatMap(([n, m, p]) => [[`${n}-paneo`, m, p, 0, 'paneo'], [`${n}-zoom`, m, p, 0, 'zoom']]),
].filter(([n]) => !SOLO.length || SOLO.includes(n));

// uso de la tarjeta por programa, para no medir con el PC ocupado
const gpuDeOtros = () => {
  const ps = `$s=(Get-Counter '\\GPU Engine(*engtype_3D)\\Utilization Percentage' -SampleInterval 1 -MaxSamples 3 -ErrorAction SilentlyContinue).CounterSamples; $t=@{}; foreach($x in $s){ if($x.InstanceName -match 'pid_(\\d+)_'){ $t[$matches[1]]+=$x.CookedValue/3 } };
  $t.GetEnumerator() | Where-Object { $_.Value -gt 1 } | ForEach-Object { "$((Get-Process -Id $_.Key -ErrorAction SilentlyContinue).ProcessName)=$([math]::Round($_.Value))" }`;
  try { return execFileSync('powershell', ['-NoProfile', '-Command', ps], { encoding: 'utf8', stdio: ['ignore', 'pipe', 'ignore'] }).trim().split(/\r?\n/).filter(Boolean); } catch { return []; }
};
const PREPARAR = `(()=>{
  let s = 1; Math.random = () => { s = (s + 0x6D2B79F5) | 0; let t = Math.imul(s ^ (s >>> 15), 1 | s); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
  window.__semilla = (n) => { s = n | 0; };
  const real = performance.now.bind(performance); let reloj = 1000, cola = [];
  window.requestAnimationFrame = (f) => cola.push(f); performance.now = () => reloj; window.__real = real;
  window.__paso = (n = 1) => { for (let i = 0; i < n; i++) { reloj += 1000 / 60; const q = cola; cola = []; for (const f of q) f(reloj); } };
  try { localStorage.clear(); } catch (_) {}
})()`;
// un cuadro de cámara: arrastre con el botón derecho o rueda, como los manda el navegador
const MOVER = `(tipo, i) => {
  const e = __em3d.renderer.domElement, r = e.getBoundingClientRect(), x = r.left + r.width * 0.5, y = r.top + r.height * 0.45, a = i / 24 * Math.PI * 2;
  const rueda = (d) => e.dispatchEvent(new WheelEvent('wheel', { deltaY: d, clientX: x, clientY: y, bubbles: true, cancelable: true }));
  if (tipo === 'zoom') rueda(i % 40 < 24 ? -100 : 100);
  if (window.__dedo !== null && (tipo === 'paneo' || i % 3 === 0)) e.dispatchEvent(new PointerEvent('pointermove', { pointerId: window.__dedo, pointerType: 'mouse', button: -1, buttons: 2, clientX: x + 90 * Math.sin(a), clientY: y + 50 * Math.cos(a), bubbles: true, cancelable: true }));
}`;

const otros = gpuDeOtros();
if (otros.some((x) => !x.startsWith('dwm') && Number(x.split('=').pop()) > 5) && !process.argv.includes('--forzar')) { console.error(`La tarjeta de video está ocupada (${otros.join(', ')}): se mide con el PC libre.`); process.exit(3); }
for (const [, f] of VERSIONES) if (!fs.existsSync(f)) { console.error('Falta', f); process.exit(2); }
fs.mkdirSync(SALIDA, { recursive: true });
const exe = ['C:\\Program Files (x86)\\Microsoft\\Edge\\Application\\msedge.exe', 'C:\\Program Files\\Microsoft\\Edge\\Application\\msedge.exe'].find((r) => fs.existsSync(r));
const edge = spawn(exe, ['--headless=new', '--mute-audio', `--remote-debugging-port=${PUERTO}`, `--user-data-dir=${PERFIL}`, '--window-size=1920,1080', '--no-first-run', '--no-default-browser-check', '--disable-extensions', '--ignore-gpu-blocklist', '--enable-gpu', '--hide-scrollbars', 'about:blank'], { stdio: 'ignore' });
let c = null;
const terminar = async (codigo) => {
  try { await Promise.race([c.enviar('Browser.close'), esperar(3000)]); } catch { /* nada */ }
  try { edge.kill(); } catch { /* nada */ }
  await esperar(600); try { fs.rmSync(PERFIL, { recursive: true, force: true, maxRetries: 5, retryDelay: 300 }); } catch { /* en uso */ }
  process.exit(codigo);
};
for (const ev of ['uncaughtException', 'unhandledRejection']) process.once(ev, (e) => { console.error(e); terminar(3); });
for (let i = 0, p; i < 200 && !c; i++) { try { p = (await (await fetch(`http://127.0.0.1:${PUERTO}/json/list`)).json()).find((t) => t.type === 'page'); if (p) c = await Cdp.conectar(p.webSocketDebuggerUrl); } catch { /* todavía no */ } await esperar(100); }
const errores = [], js = (x) => c.eval(x);
await c.enviar('Runtime.enable'); await c.enviar('Page.enable');
c.on('Runtime.exceptionThrown', (p) => errores.push(p.exceptionDetails.exception?.description || p.exceptionDetails.text));
await c.enviar('Page.addScriptToEvaluateOnNewDocument', { source: PREPARAR });
const med = (L) => { const o = [...L].sort((a, b) => a - b); return o[Math.floor((o.length - 1) / 2)]; };
const lineas = [], log = (s) => { console.log(s); lineas.push(s); fs.writeFileSync(path.join(SALIDA, 'comparacion-alternada.txt'), lineas.join('\n') + '\n'); };

const datos = {};
for (const T of TAMANOS) {
  const cel = T === 'celular', [w, h] = cel ? [390, 844] : T.split('x').map(Number), D = datos[T] = {};
  await c.enviar('Emulation.setDeviceMetricsOverride', { width: w, height: h, screenWidth: w, screenHeight: h, deviceScaleFactor: cel ? 3 : 1, mobile: cel });
  await c.enviar('Emulation.setTouchEmulationEnabled', { enabled: cel, maxTouchPoints: cel ? 5 : 1 });
  let gpu = '';
  for (let v = 0; v < VUELTAS; v++) for (const [ver, archivo] of v % 2 ? [...VERSIONES].reverse() : VERSIONES) {
    await c.enviar('Emulation.setCPUThrottlingRate', { rate: 1 });
    await c.enviar('Page.navigate', { url: 'about:blank' }); await esperar(200);
    await c.enviar('Page.navigate', { url: pathToFileURL(archivo).href });
    for (let i = 0; i < 200; i++) { await esperar(100); if (await js(`(()=>{ if(!window.__em3d) return false; __paso(1); const e=document.getElementById('carga'); return !e||e.classList.contains('fuera'); })()`).catch(() => false)) break; }
    gpu = await js('__em3d.gpu'); if (cel) await c.enviar('Emulation.setCPUThrottlingRate', { rate: 4 });
    for (const [nombre, modo, parte, paso = 0, mueve = ''] of E) {
      await js(`(()=>{const a=__em3d; a.irModo('inicio','tarjetas'); __paso(3); __semilla(20261210); a.t=0; a.irModo('${modo}','${parte}'); a.calidad.poner('alta'); a.ajustar();})()`);
      await esperar(350);
      for (let i = 0; i < 40 && !(await js(`(()=>{const a=__em3d, r=a.renderer.info.render, f=r.frame; a.despertar?.(); __paso(1); return r.frame>f;})()`)); i++) await esperar(100);
      await js('__paso(90)'); // los letreros y la cámara llegan a su lugar
      if (paso) {
        const hay = await js(`(()=>{const b=${paso > 0 ? `document.querySelectorAll('#barra .rp-paso')[${paso - 1}]` : `document.querySelector('#barra .baccion')`}; if (!b) return false; b.click(); __paso(20); return true;})()`);
        if (!hay) continue;
      }
      await esperar(150); await js('__paso(10)');
      if (mueve) {
        await js(`(()=>{ window.__dedo=null; __em3d.renderer.domElement.addEventListener('pointerdown', (e)=>{ window.__dedo=e.pointerId; }, { once:true, capture:true }); })()`);
        const [x, y] = [w * 0.5, h * 0.45];
        if (mueve === 'zoom') { if (!cel) await c.enviar('Input.dispatchMouseEvent', { type: 'mouseMoved', x, y, buttons: 0 }); } else if (cel) continue; // en el celular no hay botón derecho: solo el zoom
        else { await c.enviar('Input.dispatchMouseEvent', { type: 'mouseMoved', x, y, buttons: 0 }); await c.enviar('Input.dispatchMouseEvent', { type: 'mousePressed', x, y, button: 'right', buttons: 2, clickCount: 1 }); }
        await js(`(()=>{ const m=${MOVER}; for (let i=0;i<${mueve === 'zoom' ? 60 : 6};i++) { if ('${mueve}'==='zoom') __em3d.renderer.domElement.dispatchEvent(new WheelEvent('wheel',{deltaY:-100,clientX:${x},clientY:${y},bubbles:true,cancelable:true})); else m('paneo',i); __paso(1); } })()`);
        await esperar(150);
      }
      const m = await js(`(()=>{const a=__em3d, gl=a.renderer.getContext(), px=new Uint8Array(4), ms=[], mover=${mueve ? MOVER : 'null'}, r=a.renderer.info.render; let tri=0, ll=0; if(a.reposo) a.reposo.activo=false; const p0=a.camera.position.clone(), q0=a.controls ? a.controls.target.clone() : null; let corrio=0;
        for(let i=0;i<${CUADROS};i++){const t0=__real(); if(mover) mover('${mueve}',i); __paso(1); gl.readPixels(0,0,1,1,gl.RGBA,gl.UNSIGNED_BYTE,px); ms.push(__real()-t0); if(r.triangles>tri) tri=r.triangles; if(r.calls>ll) ll=r.calls; corrio=Math.max(corrio, a.camera.position.distanceTo(p0));}
        if(a.reposo) a.reposo.activo=true; ms.sort((x,y)=>x-y); return { ms:ms[ms.length>>1], p95:ms[Math.floor(ms.length*0.95)], tri, ll, corrio:+corrio.toFixed(2) };})()`);
      if (mueve === 'paneo' && !cel) await c.enviar('Input.dispatchMouseEvent', { type: 'mouseReleased', x: w * 0.5, y: h * 0.45, button: 'right', buttons: 0, clickCount: 1 });
      if (!v && ver === 'nueva') await c.captura(path.join(SALIDA, `${nombre}_${T}.png`));
      ((D[nombre] ??= {})[ver] ??= []).push(m);
    }
  }
  log(`— ${T} · ${VUELTAS} vueltas de ${CUADROS} cuadros · ${gpu} · otros programas en la tarjeta: [${otros.join(', ')}]`);
  log(`${'escena'.padEnd(16)} ${VERSIONES.map(([v]) => v.padEnd(46)).join(' ')}`);
  for (const [n, d] of Object.entries(D)) log(`${n.padEnd(16)} ${VERSIONES.map(([v]) => { const L = d[v]; return (L ? `${med(L.map((x) => x.ms)).toFixed(2)} ms (p95 ${med(L.map((x) => x.p95)).toFixed(2)}) · ${Math.max(...L.map((x) => x.ll))} ll · ${Math.max(...L.map((x) => x.tri))} tri${L[0].corrio > 0.05 && /-(paneo|zoom)/.test(n) ? ` · cámara ${L[0].corrio}` : ''}` : 'no está').padEnd(46); }).join(' ')}`);
}
log(`errores: ${errores.length}`); errores.slice(0, 10).forEach(log);
fs.writeFileSync(path.join(SALIDA, 'datos.json'), JSON.stringify(datos, null, 1));
terminar(errores.length ? 1 : 0);
