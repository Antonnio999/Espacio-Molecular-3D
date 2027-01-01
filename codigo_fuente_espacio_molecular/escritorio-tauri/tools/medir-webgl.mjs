// Rendimiento WebGL de las secciones con muchas piezas repetidas, SIN abrir ventanas (Edge sin pantalla, con la tarjeta
// de video del PC). Por cada sección anota llamadas de dibujo, triángulos, milisegundos por cuadro y cuántos cuadros se
// dibujan en reposo, y saca una captura repetible (azar con semilla y reloj simulado) para comparar antes y después.
//
//   node tools/medir-webgl.mjs --salida=fase3-v2/antes        (antes: node ../tools/build.mjs)
//   node tools/medir-webgl.mjs --salida=fase3-v2/despues
//   node tools/medir-webgl.mjs --solo=salar,carbono        (solo algunas escenas, por su nombre de la lista)
//
// En reposo se mira dos veces: a los 10 s sin tocar nada (las escenas quietas) y a los 45 s (las que tienen movimiento de
// adorno, como Litio: ese movimiento tiene que descansar solo).
//
// Capturas, medidas.json e informe.txt en verificacion\<salida>\ (fuera de git).
import { spawn, execFileSync } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';
import { pathToFileURL } from 'node:url';
import { Cdp, esperar } from './cdp.mjs';
import { leerPng } from './png.mjs';

const AQUI = path.resolve(import.meta.dirname, '..');
const FUENTE = path.resolve(AQUI, '..');
const arg = (n, d) => { const a = process.argv.find(x => x.startsWith(`--${n}=`)); return a ? a.slice(n.length + 3) : d; };
const SALIDA = path.join(AQUI, 'verificacion', arg('salida', 'fase3-v2/antes'));
const PERFIL = path.join(AQUI, 'verificacion', `.perfil-medir-${process.pid}`);
const SUELTO = path.resolve(FUENTE, arg('archivo', 'dist/Espacio_Molecular_3D.html'));
const PUERTO = 9337;
const TAMANOS = arg('tamanos', '1366x768,1920x1080').split(',').map((t) => t.split('x').map(Number));
const CUADROS = Number(arg('cuadros', '240'));
const SOLO = arg('solo', '').split(',').filter(Boolean);
// [nombre, modo, parte, pasos de más en el carrusel, botón que se toca al entrar]
const ESCENAS = [
  ['redes-nacl', 'enlace', 'redes', 0], ['redes-diamante', 'enlace', 'redes', 1], ['redes-grafito', 'enlace', 'redes', 2], ['redes-cobre', 'enlace', 'redes', 3],
  ['estados', 'materia', 'estados', 0], ['mezclas', 'materia', 'mezclas', 0], ['aire', 'entorno', 'aire', 0],
  ['puentes', 'fuerzas', 'puentes', 0], ['biomoleculas', 'entorno', 'bio', 0],
  // 1.° medio (1.7.0): la cocina
  ['combustion', 'cotidianas', 'combustion', 0], ['combustion-poco', 'cotidianas', 'combustion', 0, 'Poco'],
  // y su Tanda 2: el matraz en la balanza y las cinco botellas
  ['matraz', 'conservacion', 'abierto', 0], ['matraz-lleno', 'conservacion', 'abierto', 0, `=__em3d.extra.vida.errar('tapon-salta');`], ['matraz-globo', 'conservacion', 'abierto', 0, `=__em3d.extra.vida.errar('empuje');`],
  ['globos', 'estequiometria', 'limitante', 0, `=document.querySelector('.segb[data-v="globos"]').click(); __paso(3); __em3d.extra.vida.errar('mas-es-mas');`],
  // y la Tanda 3: la mesa de cargas y la caja de pigmentos
  ['mesa-sal', 'nomenclatura', 'fabrica', 0], ...[['mesa-caoh2', `cat: 'Ca2', an: 'OH', nC: 1, nA: 2`], ['mesa-al2so43', `cat: 'Al3', an: 'SO4', nC: 2, nA: 3`]].map(([n, x]) => [n, 'nomenclatura', 'fabrica', 0, `=__em3d.extra.vida.mesa.esc.montar({ ${x} }); __paso(240);`]),
  // y la Tanda 4: la campana de «Reacciones» y el reactor
  ['campana', 'reacciones', null, 0], ['campana-fin', 'reacciones', null, 0, `=__em3d.extra.vida.campana().rep.fijar(1e6); __paso(200);`], ['balanceo-butano', 'reacciones', null, 0, `=__em3d.modoActivo.elegirPorId(__em3d, 'butano'); __em3d.ganchos.resolver(); __paso(200);`],
  ['reactor', 'estequiometria', 'proporciones', 0, 'Reactor'], ['reactor-lleno', 'estequiometria', 'proporciones', 0, `=[...document.querySelectorAll('.segb')].find((b) => b.textContent.trim() === 'Reactor').click(); __paso(60); __em3d.extra.vida.montar({ id: 'amoniaco', a: 6, b: 18 }); __paso(240);`],
  // y la Tanda 6: los dos platos con 1 mol y los completos con sus moléculas
  ['platos', 'estequiometria', 'mol', 0, 'En la balanza'], ['platos-dos', 'estequiometria', 'mol', 0, `=[...document.querySelectorAll('.segb')].find((b) => b.textContent.trim() === 'En la balanza').click(); __paso(60); __em3d.extra.vida.montar({ f: ['H2O', 'C12H22O11'], mol: 2 }); __paso(240);`],
  ['completos', 'estequiometria', 'limitante', 0], ['completos-mol', 'estequiometria', 'limitante', 0, `=__em3d.extra.vida.montar({ pan: 4, vienesa: 12, mol: true }); __paso(240);`],
  // y la Tanda 5: la placa en la costa, la papa y los casos de evidencias
  ['costa', 'cotidianas', 'oxidacion', 0, 'Costa y altura'], ['costa-huasco', 'cotidianas', 'oxidacion', 0, `=[...document.querySelectorAll('.segb')].find((b) => b.textContent.trim() === 'Costa y altura').click(); __paso(60); __em3d.extra.vida.montar({ h: 8, s: 8 }); __paso(240);`], ['costa-sucia', 'cotidianas', 'oxidacion', 0, `=[...document.querySelectorAll('.segb')].find((b) => b.textContent.trim() === 'Costa y altura').click(); __paso(60); __em3d.extra.vida.errar('pintar-sucio'); __paso(240);`],
  ['espuma', 'cotidianas', 'rapidez', 0], ['espuma-dos', 'cotidianas', 'rapidez', 0, `=__em3d.extra.vida.montar({ antes: { que: 'mn', temp: 30, trozos: 'trozos' }, ahora: { que: 'cruda', temp: 30, trozos: 'molido' } }); __paso(240);`],
  ['evidencias', 'cotidianas', 'evidencias', 0], ['evid-papel', 'cotidianas', 'evidencias', 0, `=__em3d.extra.vida.montar({ caso: 'papel' }); __paso(240);`], ['evid-hervir', 'cotidianas', 'evidencias', 0, `=__em3d.extra.vida.montar({ caso: 'hervir' }); __paso(240);`],
  ['pigmentos', 'nomenclatura', 'pigmentos', 0], ['pigmentos-moler', 'nomenclatura', 'pigmentos', 0, 'Preparar pintura'], ['pigmentos-cien', 'nomenclatura', 'pigmentos', 0, `=__em3d.extra.vida.montar({ pig: 'cds', anios: 100, todos: true }); __paso(200);`],
  // dioramas y laboratorio (1.4.1)
  ['salar', 'entorno', 'litio', 0], ['planta', 'entorno', 'litio', 0, '2 · Planta'], ['bateria', 'entorno', 'litio', 0, '3 · Batería'],
  ['atmosfera', 'cotidianas', 'atmosfera', 0], ['lluvia', 'cotidianas', 'atmosfera', 0, 'Lluvia ácida'], ['esmog', 'cotidianas', 'atmosfera', 0, 'Esmog'],
  ['carbono', 'vida', 'carbono', 0], ['nitrogeno', 'vida', 'nitrogeno', 0], ['tierra', 'vida', 'tierra', 0], ['traza', 'vida', 'traza', 0], ['recursos', 'vida', 'recursos', 0], ['neutralizacion', 'cotidianas', 'neutralizacion', 0],
  ['rendimiento', 'estequiometria', 'rendimiento', 0], ['llama', 'experimentos', 'llama', 0], ['generador', 'generacion', 'generador', 0],
  // centrales en marcha, panel, pila y experimentos históricos (1.4.1)
  ...['agua', 'viento', 'vapor', 'nuclear', 'geotermica'].map((n, i) => ['gen-' + n, 'generacion', 'generador', i, 'Hacer girar']),
  ['panel', 'generacion', 'panel', 0, 'Pasar el día'], ['pila', 'generacion', 'pila', 0, 'Conectar la pila'], ['limones', 'generacion', 'pila', 2, 'Conectar la pila'],
  ['fotosintesis', 'estequiometria', 'fotosintesis', 0, 'Hacer fotosíntesis'], ['thomson', 'modelos', 'thomson', 0], ['millikan', 'modelos', 'millikan', 0], ['chadwick', 'modelos', 'chadwick', 0, 'Lanzar'],
  // modelos atómicos, Demócrito, tipos de reacción, clasificar y calor (1.4.1). Un «=» al comienzo: en vez de tocar un botón, corre eso
  ['rutherford', 'modelos', 'rutherford', 0], ['rutherford-mod', 'modelos', 'rutherford', 0, 'Modelo'], ['bohr', 'modelos', 'bohr', 0], ['bohr-mod', 'modelos', 'bohr', 0, 'Modelo'],
  ['cuantico', 'modelos', 'cuantico', 0], ['cuantico-mod', 'modelos', 'cuantico', 0, 'Modelo'], ['democrito', 'modelos', 'democrito', 0], ['democrito-max', 'modelos', 'democrito', 0, '=__em3d.ganchos.cortar(); __em3d.ganchos.completar();'],
  ['democrito-mod', 'modelos', 'democrito', 0, 'Modelo'], ['tipos', 'cotidianas', 'tipos', 0], ['clasificar', 'nomenclatura', 'clasificar', 0], ['calor', 'experimentos', 'calor', 0],
  // cargas dibujadas sobre superficies curvas (1.6.0)
  ['globo', 'experimentos', 'globo', 0], ['electroscopio', 'cargas', 'electroscopio', 0], ['electrica', 'experimentos', 'electrica', 0],
  // con «Ver campo eléctrico» encendido: un globo con la lana, y dos globos (el que más líneas dibuja)
  ...[['campo-frotar', 'Frotar', 'Frotar'], ['campo-globos', 'Dos globos', 'Frotar los dos globos']].map(([n, modo, frota]) => [n, 'experimentos', 'electrica', 0,
    `=const toca=(s,t)=>[...document.querySelectorAll(s)].find((x)=>x.textContent.trim()===t).click(); toca('.segb','${modo}'); __paso(3); toca('.btn','${frota}'); __em3d.ganchos.completar(); toca('.interr','Ver campo eléctrico');`]),
].filter(([n]) => !SOLO.length || SOLO.includes(n));

// Los números solo sirven con el PC libre: si otro programa usa la tarjeta de video, no se mide (--forzar para saltarlo).
function gpuDeOtros() {
  const ps = `$s=(Get-Counter '\\GPU Engine(*engtype_3D)\\Utilization Percentage' -SampleInterval 1 -MaxSamples 3 -ErrorAction SilentlyContinue).CounterSamples;
  $t=@{}; foreach($x in $s){ if($x.InstanceName -match 'pid_(\\d+)_'){ $t[$matches[1]]+=$x.CookedValue/3 } };
  $t.GetEnumerator() | Where-Object { $_.Value -gt 2 } | ForEach-Object { $n=(Get-Process -Id $_.Key -ErrorAction SilentlyContinue).ProcessName; if($n -ne 'dwm'){ "$n=$([math]::Round($_.Value))" } }`;
  try { return execFileSync('powershell', ['-NoProfile', '-Command', ps], { encoding: 'utf8', stdio: ['ignore', 'pipe', 'ignore'] }).trim().split(/\r?\n/).filter(Boolean); } catch { return []; }
}

// azar con semilla y reloj propio: los cuadros avanzan solo cuando la prueba lo pide
const PREPARAR = `(()=>{
  let s = 1;
  Math.random = () => { s = (s + 0x6D2B79F5) | 0; let t = Math.imul(s ^ (s >>> 15), 1 | s); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
  window.__semilla = (n) => { s = n | 0; };
  const real = performance.now.bind(performance);
  let reloj = 1000, cola = [];
  window.requestAnimationFrame = (f) => cola.push(f);
  performance.now = () => reloj;
  window.__real = real;
  window.__paso = (n = 1) => { for (let i = 0; i < n; i++) { reloj += 1000 / 60; const q = cola; cola = []; for (const f of q) f(reloj); } };
  try { localStorage.clear(); } catch (_) {}
})()`;

const otros = gpuDeOtros();
if (otros.some((x) => Number(x.split('=').pop()) > 10) && !process.argv.includes('--forzar')) {
  console.error(`Otro programa está usando la tarjeta de video (${otros.join(', ')}): los números no servirían. Se mide con el PC libre.`);
  process.exit(3);
}
if (!fs.existsSync(SUELTO)) { console.error('Falta', SUELTO, '→ correr antes: node tools/build.mjs'); process.exit(2); }
fs.mkdirSync(SALIDA, { recursive: true });
fs.rmSync(PERFIL, { recursive: true, force: true });
const nav = ['C:\\Program Files (x86)\\Microsoft\\Edge\\Application\\msedge.exe', 'C:\\Program Files\\Microsoft\\Edge\\Application\\msedge.exe'].find((r) => fs.existsSync(r));
if (!nav) { console.error('No se encontró Microsoft Edge'); process.exit(2); }
const edge = spawn(nav, ['--headless=new', `--remote-debugging-port=${PUERTO}`, `--user-data-dir=${PERFIL}`, '--window-size=1920,1080',
  '--no-first-run', '--no-default-browser-check', '--disable-extensions', '--mute-audio', '--ignore-gpu-blocklist', '--enable-gpu', '--hide-scrollbars', 'about:blank'], { stdio: 'ignore' });
let c = null;
const terminar = async (codigo) => {
  try { await Promise.race([c.enviar('Browser.close'), esperar(3000)]); } catch { /* nada */ }
  try { edge.kill(); } catch { /* nada */ }
  await esperar(600);
  try { fs.rmSync(PERFIL, { recursive: true, force: true, maxRetries: 5, retryDelay: 300 }); } catch { /* quedó en uso */ }
  process.exit(codigo);
};
for (const ev of ['uncaughtException', 'unhandledRejection']) process.once(ev, (e) => { console.error(e); terminar(3); });

async function paginaVacia() {
  for (let i = 0; i < 200; i++) {
    try { const p = (await (await fetch(`http://127.0.0.1:${PUERTO}/json/list`)).json()).find((t) => t.type === 'page'); if (p) return p; } catch { /* todavía no */ }
    await esperar(100);
  }
  throw new Error('Edge no abrió el puerto de pruebas');
}

const informe = [];
const log = (s) => { console.log(s); informe.push(s); };
const errores = [];
c = await Cdp.conectar((await paginaVacia()).webSocketDebuggerUrl);
await c.enviar('Runtime.enable'); await c.enviar('Log.enable'); await c.enviar('Page.enable');
c.on('Runtime.exceptionThrown', (p) => errores.push(`excepción: ${p.exceptionDetails.exception?.description || p.exceptionDetails.text}`));
c.on('Runtime.consoleAPICalled', (p) => { if (p.type === 'error' || p.type === 'warning' || p.type === 'assert') errores.push(`console.${p.type}: ${p.args.map(a => a.value ?? a.description).join(' ')}`); });
c.on('Log.entryAdded', (p) => { if (p.entry.level === 'error') errores.push(p.entry.text); });
await c.enviar('Page.addScriptToEvaluateOnNewDocument', { source: PREPARAR });

// La prueba más estricta de que se ve igual: la misma escena, en el mismo instante, dibujada con las piezas sueltas
// (sin instanciar) y con las InstancedMesh. Devuelve el porcentaje de píxeles que cambian (null si no hay instanciado).
async function equivalencia(nombre) {
  const dibujar = (suelto) => c.eval(`(()=>{const a=__em3d; const lotes=a.scene.children.filter(o=>o.userData.derivado&&o.children.length); if(!lotes.length) return false;
    lotes.forEach(o=>o.visible=!${suelto}); if(${suelto}) a.camera.layers.enable(1); else a.camera.layers.disable(1); a.renderer.render(a.scene,a.camera); return true;})()`);
  if (!(await dibujar(false))) return null;
  const A = path.join(SALIDA, `.inst-${nombre}.png`), B = path.join(SALIDA, `.suelto-${nombre}.png`);
  await c.captura(A);
  await dibujar(true);
  await c.captura(B);
  await dibujar(false);
  const a = leerPng(A), b = leerPng(B);
  let n = 0;
  for (let i = 0; i < a.rgba.length; i += 4) if (Math.max(Math.abs(a.rgba[i] - b.rgba[i]), Math.abs(a.rgba[i + 1] - b.rgba[i + 1]), Math.abs(a.rgba[i + 2] - b.rgba[i + 2])) > 12) n++;
  fs.rmSync(A); fs.rmSync(B);
  return +(100 * n / (a.ancho * a.alto)).toFixed(3);
}

const res = { fecha: new Date().toISOString(), cuadros: CUADROS, gpuDeOtros: otros, tamanos: {} };
for (const [w, h] of TAMANOS) {
  await c.enviar('Emulation.setDeviceMetricsOverride', { width: w, height: h, deviceScaleFactor: 1, mobile: false });
  await c.enviar('Page.navigate', { url: 'about:blank' });
  await esperar(300);
  await c.enviar('Page.navigate', { url: pathToFileURL(SUELTO).href });
  for (let i = 0; i < 200; i++) {
    await esperar(100);
    if (await c.eval(`(()=>{ if(!window.__em3d) return false; window.__paso(1); const e=document.getElementById('carga'); return !e||e.classList.contains('fuera'); })()`).catch(() => false)) break;
  }
  res.gpu = await c.eval(`__em3d.gpu + (__em3d.sinTarjeta ? ' (SIN tarjeta de video)' : '')`);
  log(`— ${w}×${h} · ${res.gpu}`);
  const filas = res.tamanos[`${w}x${h}`] = {};
  for (const [nombre, modo, parte, pasos, toca] of ESCENAS) {
    await c.eval(`(()=>{const a=__em3d; a.irModo('inicio','tarjetas'); __paso(5); window.__semilla(20261210); a.t=0; a.polvo.rotation.y=0; a.irModo(${JSON.stringify(modo)}, ${JSON.stringify(parte)}); a.calidad.poner('alta'); a.ajustar();})()`);
    await esperar(500); // los programas de dibujo se preparan en segundo plano
    // si todavía se ve la escena anterior, se espera: si no, los números serían los de ella
    for (let i = 0; i < 40 && !(await c.eval(`(()=>{const a=__em3d, r=a.renderer.info.render, f=r.frame; if(a.despertar) a.despertar(); __paso(1); return r.frame>f;})()`)); i++) await esperar(100);
    if (pasos) { await c.eval(`(()=>{__paso(3); for(let i=0;i<${pasos};i++) __em3d.carrusel.paso(1);})()`); await esperar(300); }
    if (toca && toca[0] === '=') await c.eval(`(()=>{${toca.slice(1)} __paso(3);})()`);
    else if (toca) await c.eval(`(()=>{const b=[...document.querySelectorAll('#barra button, #panel button')].find((x)=>x.textContent.trim()===${JSON.stringify(toca)}); b.click(); __paso(3);})()`);
    await c.eval('__paso(360)');
    await esperar(400);
    await c.eval('__paso(2)');
    const info = await c.eval(`(()=>{const a=__em3d; if(a.despertar) a.despertar(); __paso(1); const r=a.renderer.info.render; return {llamadas:r.calls, triangulos:r.triangles};})()`);
    await c.captura(path.join(SALIDA, `${nombre}_${w}x${h}.png`));
    const distinto = await equivalencia(`${nombre}_${w}x${h}`);
    // costo de un cuadro completo (cálculos + dibujo + espera a la tarjeta de video), con la pausa de reposo apagada
    const t = await c.eval(`(()=>{const a=__em3d, gl=a.renderer.getContext(), px=new Uint8Array(4), ms=[]; if(a.reposo) a.reposo.activo=false;
      for(let i=0;i<${CUADROS};i++){const t0=__real(); __paso(1); gl.readPixels(0,0,1,1,gl.RGBA,gl.UNSIGNED_BYTE,px); ms.push(__real()-t0);}
      if(a.reposo) a.reposo.activo=true; ms.sort((x,y)=>x-y); const q=(p)=>+ms[Math.floor(p*(ms.length-1))].toFixed(2);
      return {mediana:q(.5), p95:q(.95), media:+(ms.reduce((s,x)=>s+x,0)/ms.length).toFixed(2)};})()`);
    // reposo: sin tocar nada, ¿cuántos de 180 cuadros (3 s) se dibujan?
    const reposo = await c.eval(`(()=>{const a=__em3d; __paso(240); const r=a.renderer.info.render, f0=r.frame; __paso(180); return a.renderer.info.render.frame-f0;})()`);
    // y a los 45 s sin tocar nada (de a partes, para no trabar la página)
    let reposo45 = reposo;
    if (reposo) { for (let i = 0; i < 6; i++) await c.eval('__paso(300)'); reposo45 = await c.eval(`(()=>{const r=__em3d.renderer.info.render, f0=r.frame; __paso(180); return __em3d.renderer.info.render.frame-f0;})()`); }
    filas[nombre] = { ...info, distintoSinInstanciar: distinto, ms: t.mediana, msMedia: t.media, msP95: t.p95, dibujadosEnReposo: reposo, dibujadosA45s: reposo45 };
    log(`${nombre.padEnd(15)} llamadas ${String(info.llamadas).padStart(4)} · triángulos ${String(info.triangulos).padStart(7)} · ${t.mediana.toFixed(2)} ms (p95 ${t.p95.toFixed(2)}) · en reposo dibuja ${reposo}/180 (a los 45 s, ${reposo45})${distinto === null ? '' : ` · distinto de sin instanciar: ${distinto} % de píxeles`}`);
  }
}
log(`errores de consola: ${errores.length}`);
errores.slice(0, 20).forEach(log);
res.errores = errores;
fs.writeFileSync(path.join(SALIDA, 'medidas.json'), JSON.stringify(res, null, 1));
fs.writeFileSync(path.join(SALIDA, 'informe.txt'), informe.join('\n') + '\n');
terminar(errores.length ? 1 : 0);
