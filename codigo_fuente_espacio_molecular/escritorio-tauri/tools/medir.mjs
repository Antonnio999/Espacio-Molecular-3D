// Mide la app de escritorio (Electron o Tauri) con el mismo método, para la tabla "Electron vs. Tauri".
// Solo para verificación: no forma parte de la app ni del instalador.
//
//   node tools/medir.mjs --app=electron --exe="C:\...\Espacio Molecular 3D.exe" --salida=verificacion/fase1/electron
//   node tools/medir.mjs --app=tauri    --exe="...\target\debug\Espacio Molecular 3D.exe" --salida=verificacion/fase1/tauri --solo=capturas
//
// Qué mide:
//   arranque  tiempo desde que se lanza el .exe hasta que la pantalla de inicio se dibuja (la pantalla de carga empieza a irse)
//   ram       suma de TODO el árbol de procesos (app + procesos del navegador/WebView2), en reposo y tras 2 min en el laboratorio
//   cuadros   mediana y p95 del tiempo entre cuadros dibujados en 3 escenas fijas (3 tomas de 30 s cada una)
//   gpu       el nombre de la tarjeta de video que muestra Ajustes
//   --solo=gpu  uso de la tarjeta (motor 3D) de TODO el árbol de procesos de la app: promedio y máximo de 1 muestra por
//             segundo durante 20 s en la portada y en las 3 escenas (--seg-gpu=N para cambiarlo); no mide arranque ni cuadros
//   capturas  portada, Ajustes y las 3 escenas (contenido de la página)
//
// La medición completa se niega a empezar si otro programa usa la tarjeta de video (por ejemplo, un juego):
// abre ventanas de la app durante unos 6 minutos por app y necesita el PC libre.
//
// Electron: se lanza con su propia carpeta de datos (--user-data-dir) para NO tocar lo guardado por el docente.
// Tauri: la compilación de desarrollo o la de medición ya usa una carpeta de datos aparte.
// En los dos casos EM3D_WEB apunta a una dirección local cerrada: la app no descarga nada mientras se mide.
import { spawn, execFileSync } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';
import { Cdp, esperar, pagina as paginaEn, JS_VISIBLE, jsIr as JS_IR } from './cdp.mjs';
const pagina = (msMax) => paginaEn(PUERTO, msMax);

const arg = Object.fromEntries(process.argv.slice(2).map((a) => {
  const m = a.match(/^--([^=]+)=(.*)$/);
  return m ? [m[1], m[2]] : [a.replace(/^--/, ''), 'si'];
}));
const APP = arg.app;
const EXE = arg.exe;
const PUERTO = Number(arg.puerto || (APP === 'electron' ? 9222 : 9223));
const SALIDA = path.resolve(arg.salida || `verificacion/${APP}`);
const DATOS = arg.datos ? path.resolve(arg.datos) : null;
const ARRANQUES = Number(arg.arranques || 5);
const SEG = Number(arg.seg || 30);
const TOMAS = Number(arg.tomas || 3);
const SOLO = arg.solo || 'todo'; // 'todo' | 'capturas' | 'gpu'
const SEG_GPU = Number(arg['seg-gpu'] || 20);
if (!['electron', 'tauri'].includes(APP) || !EXE || !fs.existsSync(EXE)) {
  console.error('Uso: --app=electron|tauri --exe=<ruta del .exe> --salida=<carpeta> [--datos=<carpeta>] [--solo=capturas]');
  process.exit(2);
}
if (APP === 'electron' && !DATOS) { console.error('Electron necesita --datos=<carpeta> para no tocar lo guardado.'); process.exit(2); }
// --limpio: se parte con la carpeta de datos vacía (las dos apps en el mismo estado: sin paleta ni modo guardados).
// Solo se borra una carpeta que esté dentro de verificacion\.datos-medicion de esta copia.
if (arg.limpio && DATOS) {
  const permitida = path.resolve('verificacion', '.datos-medicion') + path.sep;
  if (!DATOS.startsWith(permitida)) { console.error('--limpio solo borra carpetas dentro de', permitida); process.exit(2); }
  fs.rmSync(DATOS, { recursive: true, force: true });
}
fs.mkdirSync(SALIDA, { recursive: true });
const registro = [];
const log = (...x) => { const t = x.join(' '); registro.push(t); console.log(t); };

/* ---------- lanzar y cerrar ---------- */
// Chromium deja de dibujar una ventana tapada por otra: eso arruina la medición de cuadros. Para las DOS apps por igual
// se desactiva esa detección (CalculateNativeWinOcclusion). En Tauri el nombre llega por EM3D_SIN_OCLUSION (solo
// compilaciones de desarrollo y de medición). El script NUNCA trae la ventana al frente ni simula teclas: el PC puede
// estar en uso.
const SIN_OCLUSION = 'CalculateNativeWinOcclusion';
function lanzar() {
  const args = APP === 'electron' ? [`--remote-debugging-port=${PUERTO}`, `--user-data-dir=${DATOS}`, `--disable-features=${SIN_OCLUSION}`] : [];
  const env = { ...process.env, EM3D_WEB: 'http://127.0.0.1:9/', EM3D_PUERTO_DEPURACION: String(PUERTO), EM3D_SIN_OCLUSION: SIN_OCLUSION };
  if (APP === 'tauri' && DATOS) env.EM3D_DATOS = DATOS; // carpeta de datos dentro de la copia (como --user-data-dir)
  return spawn(EXE, args, { env, detached: false, stdio: 'ignore', windowsHide: false });
}
// Los números solo sirven con el PC libre: si otro programa (por ejemplo, un juego) usa la tarjeta de video, no se mide.
function gpuDeOtros() {
  // dwm (el escritorio de Windows) siempre usa un poco: no cuenta. Se informa lo que haya sobre 2 % y se detiene sobre 10 %.
  const ps = `$s=(Get-Counter '\\GPU Engine(*engtype_3D)\\Utilization Percentage' -SampleInterval 1 -MaxSamples 3 -ErrorAction SilentlyContinue).CounterSamples;
  $t=@{}; foreach($x in $s){ if($x.InstanceName -match 'pid_(\\d+)_'){ $t[$matches[1]]+=$x.CookedValue/3 } };
  $t.GetEnumerator() | Where-Object { $_.Value -gt 2 } | ForEach-Object { $n=(Get-Process -Id $_.Key -ErrorAction SilentlyContinue).ProcessName; if($n -ne 'dwm'){ "$n=$([math]::Round($_.Value))" } }`;
  try { return execFileSync('powershell', ['-NoProfile', '-Command', ps], { encoding: 'utf8', stdio: ['ignore', 'pipe', 'ignore'] }).trim().split(/\r?\n/).filter(Boolean); } catch { return []; }
}
const pesado = (lista) => lista.filter((x) => Number(x.split('=').pop()) > 10);
// Uso del motor 3D de la tarjeta sumando todos los procesos de la app (el .exe y sus descendientes: navegador/WebView2,
// proceso de la GPU, página…), como la columna "GPU" del Administrador de tareas. Una muestra por segundo.
function gpuArbol(pid, seg) {
  const ps = `$todos=Get-CimInstance Win32_Process | Select-Object ProcessId,ParentProcessId
  $arbol=@{}; $cola=New-Object System.Collections.Generic.Queue[int]; $cola.Enqueue(${pid})
  while($cola.Count){ $id=$cola.Dequeue(); if($arbol[$id]){continue}; $arbol[$id]=1; $todos | Where-Object { $_.ParentProcessId -eq $id } | ForEach-Object { $cola.Enqueue([int]$_.ProcessId) } }
  $v=@(); foreach($set in (Get-Counter '\\GPU Engine(*engtype_3D)\\Utilization Percentage' -SampleInterval 1 -MaxSamples ${seg} -ErrorAction SilentlyContinue)){
    $t=0; foreach($x in $set.CounterSamples){ if($x.InstanceName -match 'pid_(\\d+)_' -and $arbol[[int]$matches[1]]){ $t+=$x.CookedValue } }; $v+=$t }
  [pscustomobject]@{procesos=$arbol.Count; muestras=$v.Count; promedio=[math]::Round((($v|Measure-Object -Average).Average),1); maximo=[math]::Round((($v|Measure-Object -Maximum).Maximum),1)} | ConvertTo-Json -Compress`;
  return JSON.parse(execFileSync('powershell', ['-NoProfile', '-Command', ps], { encoding: 'utf8', stdio: ['ignore', 'pipe', 'ignore'] }));
}
function vivo(pid) {
  try { return execFileSync('tasklist', ['/FI', `PID eq ${pid}`, '/NH'], { encoding: 'utf8' }).includes(String(pid)); } catch { return false; }
}
async function cerrar(hijo) {
  try { execFileSync('taskkill', ['/PID', String(hijo.pid), '/T', '/F'], { stdio: 'ignore' }); } catch { /* ya cerrada */ }
  for (let i = 0; i < 100 && vivo(hijo.pid); i++) await esperar(100);
  await esperar(2500); // que se liberen el candado de una sola instancia y la carpeta de datos
}

/* ---------- RAM del árbol de procesos ---------- */
function ram(pid, muestras = 10) {
  const ps = `
$ErrorActionPreference='Stop'; $res=@()
for($k=0;$k -lt ${muestras};$k++){
  $todos=Get-CimInstance Win32_Process | Select-Object ProcessId,ParentProcessId,Name,CommandLine,WorkingSetSize,PrivatePageCount
  $priv=@{}; Get-CimInstance Win32_PerfFormattedData_PerfProc_Process | ForEach-Object { $priv[[int]$_.IDProcess]=[int64]$_.WorkingSetPrivate }
  $cola=New-Object System.Collections.Generic.Queue[int]; $cola.Enqueue(${pid}); $vistos=@{}; $f=@()
  while($cola.Count){ $id=$cola.Dequeue(); if($vistos[$id]){continue}; $vistos[$id]=1
    $p=$todos | Where-Object { $_.ProcessId -eq $id }; if(-not $p){continue}
    $tipo= if($p.CommandLine -match '--type=([a-z-]+)'){$matches[1]}else{'principal'}
    $f+=[pscustomobject]@{pid=$id;nombre=$p.Name;tipo=$tipo;ws=[int64]$p.WorkingSetSize;wsPriv=[int64]$priv[$id];commit=[int64]$p.PrivatePageCount}
    $todos | Where-Object { $_.ParentProcessId -eq $id } | ForEach-Object { $cola.Enqueue([int]$_.ProcessId) } }
  $res+=[pscustomobject]@{procesos=$f.Count;ws=($f|Measure-Object ws -Sum).Sum;wsPriv=($f|Measure-Object wsPriv -Sum).Sum;commit=($f|Measure-Object commit -Sum).Sum;detalle=$f}
  Start-Sleep -Milliseconds 700 }
$res | ConvertTo-Json -Depth 4 -Compress`;
  const salida = execFileSync('powershell', ['-NoProfile', '-Command', ps], { encoding: 'utf8', maxBuffer: 64 * 1024 * 1024 });
  const L = [].concat(JSON.parse(salida));
  const med = (k) => { const v = L.map((x) => x[k]).sort((a, b) => a - b); return v[v.length >> 1]; };
  const MB = (b) => Math.round(b / 1048576 * 10) / 10;
  return {
    procesos: med('procesos'), wsPrivMB: MB(med('wsPriv')), wsMB: MB(med('ws')), commitMB: MB(med('commit')), muestras: L.length,
    detalle: L[L.length >> 1].detalle.map((p) => ({ ...p, ws: MB(p.ws), wsPriv: MB(p.wsPriv), commit: MB(p.commit) })),
  };
}

/* ---------- helpers dentro de la página ---------- */
const JS_LAB = `(async()=>{
  const app=__em3d, m=app.extra.mundoLab, V=app.THREE.Vector3; if(!m) throw new Error('no hay laboratorio');
  m.limpiar();
  const L=['glucosa','glucosa','glucosa','glucosa','adenina','adenina','glicerol','glicerol','benceno','benceno','butirico','alanina'];
  L.forEach((k,i)=>m.agregarMolecula(k,new V(((i%4)-1.5)*7,(Math.floor(i/4)-1)*6,0)));
  app.encuadrar(m.caja(), new V(0.15,0.22,1));
  await new Promise(z=>setTimeout(z,3000)); return m.atomos.length;})()`;
const JS_CUADROS = (seg) => `(async()=>{
  const a=__em3d, r=a.renderer, f=r.render, t=[], lt=[]; let po=null;
  if(a.reposo) a.reposo.activo=false; // se miden cuadros seguidos, también en las escenas quietas
  r.render=function(s,c){t.push(performance.now()); return f.call(this,s,c);};
  try{po=new PerformanceObserver(l=>l.getEntries().forEach(e=>lt.push(e.duration))); po.observe({type:'longtask'});}catch(_){}
  await new Promise(z=>setTimeout(z,${seg}*1000)); r.render=f; if(po) po.disconnect(); if(a.reposo) a.reposo.activo=true;
  const d=t.slice(1).map((x,i)=>x-t[i]).sort((x,y)=>x-y), q=p=>d.length?+d[Math.min(d.length-1,Math.floor(p*(d.length-1)))].toFixed(2):null;
  return {cuadros:d.length, medianaMs:q(.5), p95Ms:q(.95), p99Ms:q(.99), maxMs:d.length?+d[d.length-1].toFixed(1):null,
    tareasLargas:lt.length, fpsApp:Math.round(a.calidad.fps), nitidez:a.calidad.actual, visible:document.visibilityState};})()`;
const JS_INFO = `(()=>{const gl=document.createElement('canvas').getContext('webgl2'); const x=gl&&gl.getExtension('WEBGL_debug_renderer_info');
  return {ua:navigator.userAgent, dpr:devicePixelRatio, pantalla:screen.width+'x'+screen.height, ventana:innerWidth+'x'+innerHeight,
    gpuApp:__em3d.gpu, sinTarjeta:__em3d.sinTarjeta, glRenderer:x?gl.getParameter(x.UNMASKED_RENDERER_WEBGL):null,
    escritorio:typeof window.escritorio, marca:window.__EM3D_ESCRITORIO__||null, url:location.href, historial:history.length};})()`;
const JS_AJUSTES = `(async()=>{document.getElementById('btnAjustes').click(); await new Promise(z=>setTimeout(z,2500));
  const t=document.getElementById('ajustes').innerText; const m=t.match(/Ahora:[^\\n]*/); return m?m[0]:t.slice(0,300);})()`;
const JS_CERRAR_AJUSTES = `(()=>{const a=document.getElementById('ajustes'); const b=a.querySelector('.cerrar'); if(b) b.click(); else a.hidden=true; return a.hidden;})()`;
const CALIDAD_FIJA = `(()=>{__em3d.calidad.poner('alta'); return __em3d.calidad.actual;})()`;

const mediana = (v) => { const s = [...v].sort((a, b) => a - b); return s[s.length >> 1]; };

/* ---------- programa ---------- */
const res = { app: APP, exe: EXE, fecha: new Date().toISOString(), metodo: {
  arranque: 'ms desde spawn() del .exe hasta que la página dibuja su primer cuadro (#carga recibe la clase "fuera"); sondeo cada 10 ms por DevTools Protocol',
  ram: 'suma del árbol de procesos (proceso raíz = el .exe lanzado, más todos sus descendientes); mediana de 10 muestras; wsPriv = "Memoria" del Administrador de tareas',
  cuadros: 'intervalos entre llamadas reales a renderer.render; calidad fijada en "alta" (misma nitidez en ambas apps); 3 tomas de 30 s por escena',
} };

if (APP === 'electron') {
  const real = path.join(process.env.APPDATA, 'Espacio Molecular 3D', 'Local Storage', 'leveldb');
  res.datosRealesAntes = fs.existsSync(real) ? fs.readdirSync(real).map((f) => [f, fs.statSync(path.join(real, f)).mtimeMs]) : null;
}

if (SOLO === 'todo' || SOLO === 'gpu') {
  const otros = gpuDeOtros();
  if (pesado(otros).length && !arg.forzar) {
    console.error(`Otro programa está usando la tarjeta de video (${otros.join(', ')}): los números no servirían. Se mide con el PC libre.`);
    process.exit(3);
  }
  res.gpuDeOtrosAlEmpezar = otros;
}
if (SOLO === 'todo') {
  log(`== Arranque (${ARRANQUES} veces)`);
  res.arranques = [];
  res.desgloses = [];
  for (let i = 0; i < ARRANQUES; i++) {
    const t0 = performance.now();
    const epoca0 = Date.now();
    const hijo = lanzar();
    let c = null, ms = null, d = null;
    try {
      const p = await pagina(60000);
      c = await Cdp.conectar(p.webSocketDebuggerUrl);
      while (performance.now() - t0 < 60000) {
        const v = await c.eval(JS_VISIBLE).catch(() => false);
        if (v) { ms = Math.round(performance.now() - t0); break; }
        await esperar(10);
      }
      // desglose: motor (hasta que la página empieza a cargar) · carga de la página · hasta el primer cuadro
      const n = await c.eval(`(()=>{const n=performance.getEntriesByType('navigation')[0]||{};return {origen:performance.timeOrigin,dcl:n.domContentLoadedEventEnd,carga:n.loadEventEnd}})()`).catch(() => null);
      if (n && ms) {
        const motor = Math.round(n.origen - epoca0);
        d = { motorMs: motor, paginaListaMs: Math.round(n.dcl), cargaCompletaMs: Math.round(n.carga), primerCuadroMs: ms - motor };
      }
    } finally { if (c) c.cerrar(); }
    res.arranques.push(ms);
    res.desgloses.push(d);
    log(`  arranque ${i + 1}: ${ms} ms`, d ? JSON.stringify(d) : '');
    // ("Local State" se escribe recién al cerrar si la carpeta es nueva; "Local Storage" aparece al abrir)
    if (i === 0 && APP === 'electron' && !['Local State', 'Local Storage'].some((f) => fs.existsSync(path.join(DATOS, f)))) {
      await cerrar(hijo);
      throw new Error('Electron no usó la carpeta de datos aparte: se detiene la medición para no tocar lo guardado.');
    }
    await cerrar(hijo);
  }
  res.arranqueMedianaCalienteMs = mediana(res.arranques.slice(1));
  if (arg['solo-arranque']) {
    fs.writeFileSync(path.join(SALIDA, 'arranque.json'), JSON.stringify(res, null, 2));
    log('listo (solo arranque):', SALIDA);
    process.exit(0);
  }
}

log('== Sesión de medición');
const hijo = lanzar();
const p = await pagina(60000);
const c = await Cdp.conectar(p.webSocketDebuggerUrl);
await c.enviar('Page.enable');
while (!(await c.eval(JS_VISIBLE).catch(() => false))) await esperar(50);
await esperar(1500);
res.info = await c.eval(JS_INFO);
log('  info', JSON.stringify(res.info));
await c.captura(path.join(SALIDA, '01-portada.png'));
if (SOLO === 'gpu') {
  await esperar(5000);
  res.gpuPortada = gpuArbol(hijo.pid, SEG_GPU);
  log(`  GPU en la portada: promedio ${res.gpuPortada.promedio} %, máximo ${res.gpuPortada.maximo} % (${res.gpuPortada.procesos} procesos)`);
}

if (SOLO === 'todo') {
  log('  reposo en la portada (60 s)…');
  await esperar(60000);
  res.visibleAlMedirReposo = await c.eval('document.visibilityState');
  res.ramReposo = ram(hijo.pid);
  log(`  RAM reposo: ${res.ramReposo.wsPrivMB} MB privados (${res.ramReposo.procesos} procesos), commit ${res.ramReposo.commitMB} MB`);
}

res.ajustes = await c.eval(JS_AJUSTES);
log('  Ajustes:', res.ajustes);
await c.captura(path.join(SALIDA, '02-ajustes-gpu.png'));
await c.eval(JS_CERRAR_AJUSTES);

const escenas = [
  ['03-laboratorio', 'Laboratorio libre', null, true],
  ['04-tabla3d', 'Tabla periódica', 'Tabla periódica 3D', false],
  ['05-enlace-redes', 'Enlace químico', 'Redes cristalinas', false],
];
res.escenas = {};
for (const [nombre, modo, sub, lab] of escenas) {
  log(`== Escena ${nombre}`);
  const hash = await c.eval(JS_IR(modo, sub));
  const tEntrada = performance.now();
  const e = { hash };
  if (lab) e.atomos = await c.eval(JS_LAB);
  e.nitidez = await c.eval(CALIDAD_FIJA);
  await esperar(3000);
  await c.captura(path.join(SALIDA, nombre + '.png'));
  if (SOLO === 'todo') {
    e.tomas = [];
    for (let k = 0; k < TOMAS; k++) {
      const r = await c.eval(JS_CUADROS(SEG)); e.tomas.push(r); log(`  toma ${k + 1}:`, JSON.stringify(r));
    }
    e.medianaMs = mediana(e.tomas.map((x) => x.medianaMs));
    e.p95PeorMs = Math.max(...e.tomas.map((x) => x.p95Ms));
    if (lab) {
      const falta = 120000 - (performance.now() - tEntrada);
      if (falta > 0) await esperar(falta);
      e.visibleAlMedirRam = await c.eval('document.visibilityState');
      e.ram2min = ram(hijo.pid);
      log(`  RAM tras 2 min en el laboratorio: ${e.ram2min.wsPrivMB} MB privados (${e.ram2min.procesos} procesos)`);
    }
  }
  if (SOLO === 'gpu') {
    e.gpu = gpuArbol(hijo.pid, SEG_GPU);
    log(`  GPU: promedio ${e.gpu.promedio} %, máximo ${e.gpu.maximo} % (${e.gpu.procesos} procesos)`);
  }
  res.escenas[nombre] = e;
}
res.gpuDeOtrosAlTerminar = SOLO === 'todo' ? gpuDeOtros() : undefined;
c.cerrar();
await cerrar(hijo);

if (APP === 'electron') {
  const real = path.join(process.env.APPDATA, 'Espacio Molecular 3D', 'Local Storage', 'leveldb');
  const despues = fs.existsSync(real) ? fs.readdirSync(real).map((f) => [f, fs.statSync(path.join(real, f)).mtimeMs]) : null;
  res.datosRealesIntactos = JSON.stringify(despues) === JSON.stringify(res.datosRealesAntes);
  log('  datos reales de Electron intactos:', res.datosRealesIntactos);
}
fs.writeFileSync(path.join(SALIDA, 'resultados.json'), JSON.stringify(res, null, 2));
fs.writeFileSync(path.join(SALIDA, 'registro.txt'), registro.join('\n') + '\n');
log('listo:', SALIDA);
