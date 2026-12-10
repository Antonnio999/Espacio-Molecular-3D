// Pruebas de comportamiento de la app de escritorio Tauri sobre la compilación de medición
// (`cargo build --release --features medicion`: igual a producción, sin herramientas de desarrollo, con el puerto de
// pruebas en 127.0.0.1). Abre ventanas de la app durante unos 3 minutos: usar con el PC libre.
//
// Solo toca la app de prueba: la maneja por DevTools Protocol (dentro de su página) y, para los diálogos de guardar y
// abrir, por UI Automation SOLO sobre los diálogos de sus propios procesos (sin mover el mouse ni simular teclas en el
// escritorio). Sus datos van en verificacion\.datos-medicion\pruebas (nunca en los de una app instalada).
// La prueba de enlaces abre UNA página local (http://127.0.0.1:8765/...) en el navegador del sistema.
//
//   node tools/probar-escritorio.mjs --exe=src-tauri\target\release\espacio-molecular-3d.exe --salida=verificacion\fase2\pruebas
import { spawn, execFileSync } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';
import { Cdp, esperar, pagina, objetivos, JS_VISIBLE, jsIr } from './cdp.mjs';

const arg = Object.fromEntries(process.argv.slice(2).map((a) => { const m = a.match(/^--([^=]+)=(.*)$/); return m ? [m[1], m[2]] : [a.replace(/^--/, ''), true]; }));
const EXE = path.resolve(arg.exe || 'src-tauri/target/release/espacio-molecular-3d.exe');
const SALIDA = path.resolve(arg.salida || 'verificacion/fase2/pruebas');
const DATOS = path.resolve('verificacion/.datos-medicion/pruebas');
const PUERTO = 9223;
const WEB = 8765;
const SIN_RED = 'http://127.0.0.1:9/'; // nada escucha ahí: la búsqueda de versiones falla en silencio
const NUEVA = '2099-01-01 00:00:00';

if (!fs.existsSync(EXE)) { console.error('No está el ejecutable de prueba:', EXE); process.exit(2); }
fs.rmSync(DATOS, { recursive: true, force: true });
fs.mkdirSync(DATOS, { recursive: true });
fs.mkdirSync(SALIDA, { recursive: true });

const registro = [];
const resultados = [];
const log = (...a) => { const s = a.join(' '); console.log(s); registro.push(s); };
const corto = (d) => (d === undefined ? '' : ` · ${typeof d === 'string' ? d : JSON.stringify(d)}`);
function prueba(nombre, ok, detalle) {
  resultados.push({ nombre, ok: !!ok, detalle });
  log(`${ok ? 'BIEN ' : 'FALLA'} ${nombre}${corto(detalle)}`);
}

/* ---------- servidor local (imita GitHub Pages con una versión "más nueva") ---------- */
const pedidos = [];
const servidor = spawn(process.execPath, [path.join(import.meta.dirname, 'servidor-local.mjs'), '--carpeta=../dist/web', `--puerto=${WEB}`, `--simular-version=${NUEVA}`], { stdio: ['ignore', 'pipe', 'inherit'] });
servidor.stdout.on('data', (d) => pedidos.push(...String(d).split(/\r?\n/).filter(Boolean)));

/* ---------- procesos y ventanas ---------- */
function lanzar(web = SIN_RED) {
  const env = { ...process.env, EM3D_WEB: web, EM3D_PUERTO_DEPURACION: String(PUERTO), EM3D_DATOS: DATOS };
  delete env.EM3D_SIN_OCLUSION; // como en producción: una ventana minimizada o tapada deja de dibujar
  return spawn(EXE, [], { env, stdio: 'ignore' });
}
function vivo(pid) {
  try { return execFileSync('tasklist', ['/FI', `PID eq ${pid}`, '/NH'], { encoding: 'utf8' }).includes(String(pid)); } catch { return false; }
}
function ps(script) {
  return execFileSync('powershell', ['-NoProfile', '-Command', script], { encoding: 'utf8', stdio: ['ignore', 'pipe', 'pipe'] }).trim();
}
const USER32 = `Add-Type -Namespace W -Name U -MemberDefinition '[DllImport("user32.dll")] public static extern bool ShowWindow(IntPtr h, int c); [DllImport("user32.dll")] public static extern bool IsIconic(IntPtr h);'`;
/** 'minimizar' | 'estado' sobre la ventana principal de la app de prueba (por su número de proceso). */
function ventana(pid, accion) {
  const h = `$h=(Get-Process -Id ${pid}).MainWindowHandle`;
  if (accion === 'minimizar') return ps(`${USER32}; ${h}; [W.U]::ShowWindow($h, 6) | Out-Null; 'ok'`);
  return ps(`${USER32}; ${h}; if([W.U]::IsIconic($h)){'minimizada'}else{'normal'}`);
}
/** Pide cerrar la ventana como la X o Alt+F4 (WM_CLOSE) y devuelve cuánto tardó en terminar el proceso. */
async function cerrarConLaX(hijo) {
  // El tiempo se toma dentro de PowerShell: así no cuenta lo que tarda en abrirse PowerShell (0,3 a 1 s).
  // Se comprueba el título: la app también tiene una ventana auxiliar oculta (la de "una sola instancia", "…-siw").
  const t0 = performance.now();
  const r = ps(`$p = Get-Process -Id ${hijo.pid}; if ($p.MainWindowTitle -ne 'Espacio Molecular 3D') { 'otra ventana: ' + $p.MainWindowTitle } else { $s = [Diagnostics.Stopwatch]::StartNew(); $null = $p.CloseMainWindow(); $null = $p.WaitForExit(10000); $s.ElapsedMilliseconds }`);
  while (vivo(hijo.pid) && performance.now() - t0 < 10000) await esperar(50);
  const ms = /^\d+$/.test(r) ? Number(r) : Infinity;
  if (!Number.isFinite(ms)) log('  no se pudo cerrar con la X:', r);
  await esperar(1500); // que se suelte el candado de una sola instancia
  return ms;
}
async function matar(hijo) {
  try { execFileSync('taskkill', ['/PID', String(hijo.pid), '/T', '/F'], { stdio: 'ignore' }); } catch { /* ya cerrada */ }
  for (let i = 0; i < 100 && vivo(hijo.pid); i++) await esperar(100);
  await esperar(1500);
}
/** Llena y acepta el diálogo de Guardar/Abrir que abrió la app (solo diálogos de sus propios procesos). */
function dialogo(pidRaiz, archivo) {
  const script = `
Add-Type -AssemblyName UIAutomationClient; Add-Type -AssemblyName UIAutomationTypes
$todos = Get-CimInstance Win32_Process | Select-Object ProcessId, ParentProcessId
$arbol = @{}; $cola = New-Object System.Collections.Generic.Queue[int]; $cola.Enqueue(${pidRaiz})
while ($cola.Count) { $id = $cola.Dequeue(); if ($arbol[$id]) { continue }; $arbol[$id] = 1; $todos | Where-Object { $_.ParentProcessId -eq $id } | ForEach-Object { $cola.Enqueue([int]$_.ProcessId) } }
$A = [System.Windows.Automation.AutomationElement]; $S = [System.Windows.Automation.TreeScope]
$esDialogo = New-Object System.Windows.Automation.PropertyCondition($A::ClassNameProperty, '#32770')
$fin = (Get-Date).AddSeconds(20); $dlg = $null
while (-not $dlg -and (Get-Date) -lt $fin) {
  foreach ($w in $A::RootElement.FindAll($S::Children, [System.Windows.Automation.Condition]::TrueCondition)) {
    if (-not $arbol[[int]$w.Current.ProcessId]) { continue }
    if ($w.Current.ClassName -eq '#32770') { $dlg = $w; break }
    $d = $w.FindFirst($S::Children, $esDialogo); if ($d) { $dlg = $d; break }
  }
  if (-not $dlg) { Start-Sleep -Milliseconds 250 }
}
if (-not $dlg) { 'SIN_DIALOGO'; exit }
'titulo=' + $dlg.Current.Name
$dir = $dlg.FindAll($S::Descendants, (New-Object System.Windows.Automation.PropertyCondition($A::ClassNameProperty, 'ToolbarWindow32'))) | Where-Object { $_.Current.Name -like 'Direcci*' } | Select-Object -First 1
if ($dir) { 'carpeta=' + ($dir.Current.Name -replace '^[^:]+:\\s*', '') }
# Mensajes dirigidos SOLO a los controles de ese diálogo: los caracteres del nombre a su campo (WM_CHAR; con WM_SETTEXT
# el diálogo ignora el texto) y "clic" a su botón principal (BM_CLICK). No mueve el mouse ni usa el teclado.
Add-Type -Namespace W -Name M -MemberDefinition '[DllImport("user32.dll", CharSet=CharSet.Unicode)] public static extern IntPtr SendMessage(IntPtr h, int m, IntPtr w, System.Text.StringBuilder l); [DllImport("user32.dll")] public static extern IntPtr SendMessage(IntPtr h, int m, IntPtr w, IntPtr l); [DllImport("user32.dll")] public static extern bool PostMessage(IntPtr h, int m, IntPtr w, IntPtr l);'
$hDlg = [IntPtr]$dlg.Current.NativeWindowHandle
${archivo ? '' : "Start-Sleep -Milliseconds 500; [W.M]::PostMessage($hDlg, 0x0111, [IntPtr]2, [IntPtr]::Zero) | Out-Null; 'CANCELADO'; exit"}
$e = $null; $fin = (Get-Date).AddSeconds(5)
while (-not $e -and (Get-Date) -lt $fin) {
  $e = $dlg.FindAll($S::Descendants, (New-Object System.Windows.Automation.PropertyCondition($A::ClassNameProperty, 'Edit'))) | Where-Object { $_.Current.AutomationId -in '1001','1148' } | Select-Object -First 1
  if (-not $e) { Start-Sleep -Milliseconds 250 }
}
if (-not $e) { [W.M]::PostMessage($hDlg, 0x0111, [IntPtr]2, [IntPtr]::Zero) | Out-Null; 'SIN_CAMPO (se canceló)'; exit }
$ruta = '${String(archivo).replace(/'/g, "''")}'
$he = [IntPtr]$e.Current.NativeWindowHandle
[W.M]::SendMessage($he, 0x00B1, [IntPtr]0, [IntPtr]-1) | Out-Null
foreach ($ch in $ruta.ToCharArray()) { [W.M]::SendMessage($he, 0x0102, [IntPtr][int]$ch, [IntPtr]1) | Out-Null }
Start-Sleep -Milliseconds 300
$sb = New-Object System.Text.StringBuilder 2048; [W.M]::SendMessage($he, 0x000D, [IntPtr]2048, $sb) | Out-Null
# por seguridad: si el campo no quedó con la ruta de prueba exacta, se cancela (nunca se guarda en otra parte)
if ($sb.ToString() -ne $ruta) { [W.M]::PostMessage($hDlg, 0x0111, [IntPtr]2, [IntPtr]::Zero) | Out-Null; 'NOMBRE_DISTINTO (se canceló): ' + $sb.ToString(); exit }
$b = $dlg.FindFirst($S::Children, (New-Object System.Windows.Automation.PropertyCondition($A::AutomationIdProperty, '1')))
if (-not $b) { [W.M]::PostMessage($hDlg, 0x0111, [IntPtr]2, [IntPtr]::Zero) | Out-Null; 'SIN_BOTON (se canceló)'; exit }
[W.M]::SendMessage([IntPtr]$b.Current.NativeWindowHandle, 0x00F5, [IntPtr]::Zero, [IntPtr]::Zero) | Out-Null
'OK'`;
  try { return ps(script).split(/\r?\n/); } catch (e) { return ['ERROR ' + e.message]; }
}

/* ---------- la página ---------- */
async function abrir(web) {
  const hijo = lanzar(web);
  const p = await pagina(PUERTO, 60000);
  const c = await Cdp.conectar(p.webSocketDebuggerUrl);
  c.errores = [];
  c.on('Runtime.exceptionThrown', (e) => c.errores.push(e.exceptionDetails?.exception?.description || e.exceptionDetails?.text));
  c.on('Runtime.consoleAPICalled', (e) => { if (e.type === 'error') c.errores.push(e.args.map((a) => a.value ?? a.description).join(' ')); });
  await c.enviar('Runtime.enable');
  await c.enviar('Page.enable');
  const t0 = performance.now();
  while (!(await c.eval(JS_VISIBLE).catch(() => false)) && performance.now() - t0 < 60000) await esperar(50);
  await esperar(1000);
  return { hijo, c };
}
const MOD = { alt: 1, ctrl: 2, shift: 8 };
async function tecla(c, key, code, vk, modifiers = 0) {
  for (const type of ['rawKeyDown', 'keyUp']) await c.enviar('Input.dispatchKeyEvent', { type, key, code, windowsVirtualKeyCode: vk, nativeVirtualKeyCode: vk, modifiers });
  await esperar(150);
}
const boton = (texto) => `[...document.querySelectorAll('button')].find(b=>b.textContent.trim()===${JSON.stringify(texto)})`;
const textoVisible = (t) => `document.body.innerText.includes(${JSON.stringify(t)})`;
// el aviso de versión nueva va a la línea de estado del panel, que en la portada está oculto (igual en Electron)
const textoEnPagina = (t) => `document.body.textContent.includes(${JSON.stringify(t)})`;
async function esperarQue(c, expr, ms = 10000) {
  const t0 = performance.now();
  while (performance.now() - t0 < ms) { if (await c.eval(expr).catch(() => false)) return true; await esperar(150); }
  return false;
}
const PONER_LAB = (lista) => `(async()=>{const a=__em3d,m=a.extra.mundoLab,V=a.THREE.Vector3; m.limpiar();
  ${JSON.stringify(lista)}.forEach((k,i)=>m.agregarMolecula(k,new V(i*8,0,0))); a.encuadrar(m.caja());
  const g=JSON.parse(localStorage.getItem('em3d-lab')||'{"atomos":[]}');
  return {n:m.atomos.length, guardadoAntes:(g.atomos||[]).length};})()`;
const ATOMOS_GUARDADOS = `(JSON.parse(localStorage.getItem('em3d-lab')||'{"atomos":[]}').atomos||[]).length`;

let { hijo, c } = { hijo: null, c: null };
try {
  /* ===== 1. La página, el puente y las teclas ===== */
  log('== 1. Página, puente y teclas');
  ({ hijo, c } = await abrir());
  const info = await c.eval(`({marca:window.__EM3D_ESCRITORIO__, escritorio:typeof window.escritorio, congelado:Object.isFrozen(window.escritorio),
    origen:location.origin, url:location.href, seguro:isSecureContext, guardar:typeof window.showSaveFilePicker, historial:history.length,
    cerrar:!!${boton('Cerrar la aplicación')}})`);
  prueba('la página es la de escritorio (marca tauri, window.escritorio, origen http://em3d.localhost)',
    info.marca === 'tauri' && info.escritorio === 'object' && info.congelado && info.origen === 'http://em3d.localhost', info);
  prueba('contexto seguro: existe el diálogo de guardar del sistema (showSaveFilePicker)', info.seguro && info.guardar === 'function');
  prueba('aparece "Cerrar la aplicación" en la portada', info.cerrar);
  await c.captura(path.join(SALIDA, '01-portada.png'));

  await c.eval(jsIr('Tabla periódica', 'Tabla periódica 3D'));
  await c.eval('window.__marca = 123; true');
  const antes = await c.eval('({url:location.href, historial:history.length, dpr:devicePixelRatio})');
  await tecla(c, 'F5', 'F5', 116);
  await tecla(c, 'r', 'KeyR', 82, MOD.ctrl);
  await tecla(c, 'R', 'KeyR', 82, MOD.ctrl | MOD.shift);
  await esperar(1500);
  prueba('F5, Ctrl+R y Ctrl+Shift+R no recargan la página', (await c.eval('window.__marca')) === 123);
  await tecla(c, 'ArrowLeft', 'ArrowLeft', 37, MOD.alt);
  await tecla(c, 'BrowserBack', 'BrowserBack', 166);
  for (const type of ['mousePressed', 'mouseReleased']) await c.enviar('Input.dispatchMouseEvent', { type, x: 760, y: 420, button: 'back', buttons: 8, clickCount: 1 });
  for (const type of ['mousePressed', 'mouseReleased']) await c.enviar('Input.dispatchMouseEvent', { type, x: 760, y: 420, button: 'forward', buttons: 16, clickCount: 1 });
  await esperar(1500);
  const tras = await c.eval('({url:location.href, historial:history.length, marca:window.__marca})');
  prueba('Alt+←, la tecla "atrás" y los botones atrás/adelante del mouse no cambian de pantalla', tras.url === antes.url && tras.marca === 123, tras);
  await tecla(c, '=', 'Equal', 187, MOD.ctrl);
  await tecla(c, '-', 'Minus', 189, MOD.ctrl);
  await tecla(c, '=', 'Equal', 187, MOD.ctrl);
  await c.enviar('Input.dispatchMouseEvent', { type: 'mouseWheel', x: 760, y: 420, deltaX: 0, deltaY: -240, modifiers: MOD.ctrl });
  await esperar(800);
  const dpr = await c.eval('devicePixelRatio');
  prueba('Ctrl + / Ctrl − / Ctrl + rueda no agrandan la página', dpr === antes.dpr, { antes: antes.dpr, despues: dpr });
  const menu = await c.eval(`(()=>{const i=document.querySelector('input[type=search], input[type=text], input:not([type])'); const e=new MouseEvent('contextmenu',{bubbles:true,cancelable:true}); (i||document.body).dispatchEvent(e); return {campo:!!i, bloqueado:e.defaultPrevented};})()`);
  prueba('clic derecho: sin menú del navegador (tampoco en el buscador)', menu.bloqueado, menu);

  /* ===== 2. Pantalla completa ===== */
  log('== 2. Pantalla completa');
  await c.eval('window.__cambios=[]; escritorio.alCambiar(v=>__cambios.push(v)); true');
  const entra = await c.eval('escritorio.pantallaCompleta()');
  await esperar(1000);
  const e1 = await c.eval('(async()=>({estado:await escritorio.estado(), llena:innerWidth===screen.width&&innerHeight===screen.height, cambios:__cambios.slice()}))()');
  prueba('pantalla completa: entra, ocupa toda la pantalla y avisa a la página', entra === true && e1.estado && e1.llena && e1.cambios.includes(true), e1);
  await c.captura(path.join(SALIDA, '02-pantalla-completa.png'));
  await tecla(c, 'Escape', 'Escape', 27);
  await esperar(800);
  const e2 = await c.eval(`(async()=>({estado:await escritorio.estado(), ajustes:!document.getElementById('ajustes').hidden}))()`);
  prueba('Esc no saca de pantalla completa (abre Ajustes, como en Electron)', e2.estado === true, e2);
  if (e2.ajustes) await tecla(c, 'Escape', 'Escape', 27);
  await tecla(c, 'F11', 'F11', 122);
  await esperar(1000);
  const e3 = await c.eval('(async()=>({estado:await escritorio.estado(), cambios:__cambios.slice()}))()');
  prueba('F11 sale de pantalla completa y avisa a la página', e3.estado === false && e3.cambios[e3.cambios.length - 1] === false, e3);
  await c.eval('document.documentElement.requestFullscreen().then(()=>1,()=>0)', true, true);
  await esperar(1000);
  const e4 = await c.eval('escritorio.estado()');
  await c.eval('escritorio.pantallaCompleta()');
  await esperar(1000);
  const e5 = await c.eval('escritorio.estado()');
  prueba('requestFullscreen() de la página usa la pantalla completa de la ventana', e4 === true && e5 === false, { dentro: e4, despues: e5 });

  /* ===== 3. Minimizar y una sola copia abierta ===== */
  log('== 3. Minimizar y una sola instancia');
  ventana(hijo.pid, 'minimizar');
  await esperar(2000);
  const vis = await c.eval('document.visibilityState');
  prueba('minimizada: la página queda oculta ("hidden"), deja de dibujar y guarda', vis === 'hidden', vis);
  const segunda = lanzar();
  const t2 = performance.now();
  while (vivo(segunda.pid) && performance.now() - t2 < 15000) await esperar(100);
  const msSegunda = Math.round(performance.now() - t2);
  prueba('al abrirla otra vez no queda una segunda copia', !vivo(segunda.pid), `la segunda se cerró en ${msSegunda} ms`);
  await esperar(1500);
  const vis2 = await c.eval('document.visibilityState');
  const estadoVentana = ventana(hijo.pid, 'estado');
  prueba('…y la que estaba abierta se restaura y vuelve al frente', vis2 === 'visible' && estadoVentana === 'normal', { pagina: vis2, ventana: estadoVentana });
  if (vivo(segunda.pid)) await matar(segunda);

  /* ===== 4. Navegación y enlaces ===== */
  log('== 4. Navegación y enlaces');
  const url0 = await c.eval('location.href');
  await c.eval(`location.href='file:///C:/Windows/win.ini'; true`);
  await esperar(1500);
  prueba('no navega a archivos del computador', (await c.eval('location.href')) === url0);
  const n0 = (await objetivos(PUERTO)).filter((t) => t.type === 'page').length;
  await c.eval(`window.open('http://127.0.0.1:${WEB}/prueba-enlace-externo'); true`, true, true);
  const t4 = performance.now();
  while (!pedidos.some((p) => p.includes('/prueba-enlace-externo')) && performance.now() - t4 < 15000) await esperar(200);
  const n1 = (await objetivos(PUERTO)).filter((t) => t.type === 'page').length;
  prueba('un enlace a internet se abre en el navegador del sistema, no en una ventana de la app',
    pedidos.some((p) => p.includes('/prueba-enlace-externo')) && n1 === n0 && (await c.eval('location.href')) === url0, { paginasAntes: n0, paginasDespues: n1 });

  /* ===== 5. Guardar y abrir archivos (diálogos de Windows) ===== */
  log('== 5. Guardar y abrir archivos');
  await c.eval(jsIr('Laboratorio libre'));
  const lab = await c.eval(PONER_LAB(['benceno', 'glucosa']));
  await c.eval(`(()=>{const t=${boton('Acciones')}; if(t) t.click(); return !!t})()`);
  await esperar(500);
  const jsonArchivo = path.join(DATOS, 'Prueba de guardar.em3d.json');
  await c.eval(`${boton('Guardar construcción…')}.click(); true`, false, true);
  const d1 = dialogo(hijo.pid, jsonArchivo);
  log('  diálogo:', d1.join(' | '));
  const okJson = await esperarQue(c, textoVisible('Construcción guardada.'), 8000);
  let guardado = null;
  try { guardado = JSON.parse(fs.readFileSync(jsonArchivo, 'utf8')); } catch { /* no quedó */ }
  prueba('"Guardar construcción…" abre el diálogo "Guardar como" de Windows y guarda el archivo .em3d.json',
    d1.includes('titulo=Guardar como') && d1.includes('OK') && guardado?.app === 'Espacio Molecular 3D' && guardado?.atomos?.length === lab.n && okJson,
    { titulo: d1[0], atomos: lab.n, archivo: guardado?.atomos?.length, aviso: okJson });
  const documentos = ps(`[Environment]::GetFolderPath('MyDocuments')`);
  const carpeta1 = (d1.find((l) => l.startsWith('carpeta=')) || '').slice(8);
  prueba('la primera vez el diálogo parte en Documentos (como Electron), no en la carpeta de la app', carpeta1.toLowerCase() === documentos.toLowerCase(), { parte: carpeta1, documentos });
  await c.eval(`${boton('Guardar construcción…')}.click(); true`, false, true);
  const d0 = dialogo(hijo.pid, null);
  log('  diálogo:', d0.join(' | '));
  await esperar(1500);
  prueba('si se cancela el diálogo no pasa nada (sin errores)', d0.includes('CANCELADO') && c.errores.length === 0, { errores: c.errores });
  const pngArchivo = path.join(DATOS, 'Prueba de imagen.png');
  await c.eval(`${boton('Guardar imagen')}.click(); true`, false, true);
  const d2 = dialogo(hijo.pid, pngArchivo);
  log('  diálogo:', d2.join(' | '));
  const okPng = await esperarQue(c, textoVisible('Imagen guardada.'), 8000);
  const png = fs.existsSync(pngArchivo) ? fs.readFileSync(pngArchivo) : Buffer.alloc(0);
  prueba('"Guardar imagen" guarda un PNG con el diálogo "Guardar como"', d2.includes('titulo=Guardar como') && d2.includes('OK') && png.length > 10000 && png.subarray(1, 4).toString() === 'PNG' && okPng, { bytes: png.length, aviso: okPng });
  const carpeta2 = (d2.find((l) => l.startsWith('carpeta=')) || '').slice(8);
  prueba('la vez siguiente parte en la última carpeta usada', carpeta2.toLowerCase() === DATOS.toLowerCase(), { parte: carpeta2 });
  await c.eval(PONER_LAB(['alanina']));
  await c.eval(`${boton('Abrir construcción…')}.click(); true`, false, true);
  const d3 = dialogo(hijo.pid, jsonArchivo);
  log('  diálogo:', d3.join(' | '));
  const okAbrir = await esperarQue(c, textoVisible('Se abrió'), 8000);
  const nAbierto = await c.eval('__em3d.extra.mundoLab.atomos.length');
  prueba('"Abrir construcción…" abre el archivo guardado con el diálogo de Windows', d3.includes('OK') && okAbrir && nAbierto === lab.n, { esperado: lab.n, abierto: nAbierto });
  await c.captura(path.join(SALIDA, '03-construccion-abierta.png'));
  prueba('sin errores en la consola de la página', c.errores.length === 0, c.errores);

  /* ===== 6. Al cerrar se guarda lo construido ===== */
  log('== 6. Guardar al cerrar');
  let intento = 0, cierre = null, n6 = null;
  do {
    n6 = await c.eval(PONER_LAB(['adenina', 'glicerol', 'butirico']));
    cierre = await cerrarConLaX(hijo);
    intento++;
  } while (n6.guardadoAntes === n6.n && intento < 3); // si el guardado de cada 4 s se adelantó, se repite
  c.cerrar();
  prueba('la X (o Alt+F4) cierra la app de inmediato', !vivo(hijo.pid) && cierre < 500, `${cierre} ms`);
  ({ hijo, c } = await abrir());
  const n6b = await c.eval(ATOMOS_GUARDADOS);
  prueba('lo construido justo antes de cerrar con la X quedó guardado', n6b === n6.n, { construido: n6.n, guardadoAntesDeCerrar: n6.guardadoAntes, alVolver: n6b });
  await c.eval(jsIr('Laboratorio libre'));
  const n7 = await c.eval(PONER_LAB(['glucosa', 'glucosa']));
  await c.eval(`__em3d.irModo('inicio'); true`); // "Cerrar la aplicación" está en la portada
  await esperar(800);
  const t7 = performance.now(); // desde el clic
  await c.eval(`${boton('Cerrar la aplicación')}.click(); true`, false, true);
  while (vivo(hijo.pid) && performance.now() - t7 < 10000) await esperar(50);
  c.cerrar();
  prueba('"Cerrar la aplicación" cierra la app', !vivo(hijo.pid), `${Math.round(performance.now() - t7)} ms`);
  await esperar(1500);
  ({ hijo, c } = await abrir());
  const n7b = await c.eval(ATOMOS_GUARDADOS);
  prueba('…y también guarda lo construido', n7b === n7.n, { construido: n7.n, alVolver: n7b });
  await c.eval(`localStorage.setItem('em3d-prueba-origen','sigue'); true`);
  await cerrarConLaX(hijo); c.cerrar();

  /* ===== 7. Actualización desde el sitio (servidor local) ===== */
  log('== 7. Actualización');
  ({ hijo, c } = await abrir(`http://127.0.0.1:${WEB}/`));
  const nueva = path.join(DATOS, 'version-nueva', 'index.html');
  const t8 = performance.now();
  let vioAviso = false;
  while (performance.now() - t8 < 45000 && !(vioAviso && fs.existsSync(nueva))) {
    if (!vioAviso) vioAviso = await c.eval(textoEnPagina('Se descargó una versión nueva')).catch(() => false);
    await esperar(200);
  }
  const pidio = pedidos.filter((p) => /version\.json|index\.html/.test(p));
  prueba('busca la versión nueva, la descarga y avisa (sin interrumpir)', fs.existsSync(nueva) && vioAviso, { pedidos: pidio.map((p) => p.split(' ').slice(1).join(' ')), aviso: vioAviso });
  await c.captura(path.join(SALIDA, '04-aviso-version-nueva.png'));
  const versionAntes = await c.eval(`document.querySelector('meta[name="em3d-version"]').content`);
  await cerrarConLaX(hijo); c.cerrar();
  ({ hijo, c } = await abrir());
  const tras8 = await c.eval(`({version:document.querySelector('meta[name="em3d-version"]').content, origen:location.origin, marca:window.__EM3D_ESCRITORIO__,
    escritorio:typeof window.escritorio, guardado:localStorage.getItem('em3d-prueba-origen'), lab:${ATOMOS_GUARDADOS}})`);
  prueba('al abrir de nuevo usa la versión descargada, con el mismo origen y lo guardado intacto',
    tras8.version === NUEVA && versionAntes !== NUEVA && tras8.origen === 'http://em3d.localhost' && tras8.marca === 'tauri' && tras8.escritorio === 'object' && tras8.guardado === 'sigue' && tras8.lab === n7.n,
    { antes: versionAntes, ...tras8 });
  await c.captura(path.join(SALIDA, '05-version-nueva-abierta.png'));
  prueba('sin errores en la consola con la versión nueva', c.errores.length === 0, c.errores);
  await cerrarConLaX(hijo); c.cerrar();
} catch (e) {
  prueba('el guion de pruebas terminó sin fallar', false, e.stack || String(e));
} finally {
  if (hijo && vivo(hijo.pid)) await matar(hijo);
  servidor.kill();
}

const fallas = resultados.filter((r) => !r.ok).length;
log(`\n${resultados.length - fallas} de ${resultados.length} pruebas bien.`);
fs.writeFileSync(path.join(SALIDA, 'resultados.json'), JSON.stringify({ fecha: new Date().toISOString(), exe: EXE, resultados }, null, 2));
fs.writeFileSync(path.join(SALIDA, 'registro.txt'), registro.join('\n') + '\n');
process.exit(fallas ? 1 : 0);
