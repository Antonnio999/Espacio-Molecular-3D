// Fase 4: recorre las 41 pantallas de la app (portada, Laboratorio libre, Reacciones, Desafíos y los 37 submodos)
// por el menú, como lo haría la persona. En cada una guarda una captura, los textos, datos de la escena 3D y los errores
// de la consola. Después, comparar-recorrido.mjs compara Electron con Tauri.
// Solo para verificación: no forma parte de la app ni del instalador.
//
//   node tools/recorrer.mjs --app=electron --exe="%LOCALAPPDATA%\Programs\Espacio Molecular 3D\Espacio Molecular 3D.exe" --datos=verificacion\.datos-medicion\recorrido-electron --salida=verificacion\fase4\recorrido\electron
//   node tools/recorrer.mjs --exe=src-tauri\target\release\espacio-molecular-3d.exe --datos=verificacion\.datos-medicion\recorrido-tauri --salida=verificacion\fase4\recorrido\tauri
//
// Parte con la carpeta de datos vacía (solo borra carpetas dentro de verificacion\.datos-medicion). Abre una ventana
// unos 4 minutos; nunca la trae al frente ni simula teclas. Electron usa su propia carpeta de datos de prueba y se
// comprueba que lo guardado por el docente no cambie.
import { spawn, execFileSync } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';
import { Cdp, esperar, pagina, JS_VISIBLE, jsIr } from './cdp.mjs';

const arg = Object.fromEntries(process.argv.slice(2).map((a) => { const m = a.match(/^--([^=]+)=(.*)$/); return m ? [m[1], m[2]] : [a.replace(/^--/, ''), 'si']; }));
const APP = arg.app || 'tauri', EXE = arg.exe, PUERTO = APP === 'electron' ? 9222 : 9223;
const SALIDA = path.resolve(arg.salida || `verificacion/fase4/recorrido/${APP}`);
const DATOS = arg.datos ? path.resolve(arg.datos) : null;
if (!['electron', 'tauri'].includes(APP) || !EXE || !fs.existsSync(EXE) || !DATOS) { console.error('Uso: [--app=electron] --exe=<.exe> --datos=<carpeta> --salida=<carpeta>'); process.exit(2); }
const permitida = path.resolve('verificacion', '.datos-medicion') + path.sep;
if (!DATOS.startsWith(permitida)) { console.error('--datos debe estar dentro de', permitida); process.exit(2); }
fs.rmSync(DATOS, { recursive: true, force: true });
fs.mkdirSync(SALIDA, { recursive: true });
const REAL = path.join(process.env.APPDATA, 'Espacio Molecular 3D', 'Local Storage', 'leveldb');
const fotoReal = () => (fs.existsSync(REAL) ? JSON.stringify(fs.readdirSync(REAL).map((f) => [f, fs.statSync(path.join(REAL, f)).mtimeMs])) : null);
const realAntes = fotoReal();

// [modo, submodo] tal como aparecen en el menú (src/modos/index.js)
const PANTALLAS = [
  ['Laboratorio libre', null],
  ['¿Qué es la materia?', 'Estados de la materia'], ['¿Qué es la materia?', 'Sustancias puras y mezclas'],
  ...['Universo', 'Cuerpo humano', 'Aire', 'Corteza terrestre', 'C, H, O y N en la naturaleza', 'Biomoléculas', 'Litio: del salar a la batería'].map((s) => ['Elementos en el entorno', s]),
  ...['Los cuatro elementos', 'Demócrito y Leucipo', 'Dalton', 'Thomson', 'Rutherford', 'Bohr', 'Mecanocuántico'].map((s) => ['Modelos atómicos', s]),
  ...['Arma un átomo', 'Isótopos y masa atómica', 'Partículas: masa y tamaño'].map((s) => ['Arma un átomo', s]),
  ...['Tabla periódica 3D', 'Historia de la tabla periódica', 'Metales, no metales y metaloides'].map((s) => ['Tabla periódica', s]),
  ...['Formación de enlaces (arrastrar átomos)', 'Estabilidad: octeto y dueto', '¿Qué enlace se forma?', 'Enlace covalente', 'Enlace iónico', 'Enlace metálico', 'Redes cristalinas', 'Iónicos y covalentes en la práctica'].map((s) => ['Enlace químico', s]),
  ...['Geometría molecular', 'Polaridad', 'Puentes de hidrógeno', 'Fuerzas dipolo-dipolo'].map((s) => ['Geometría e interacciones', s]),
  ...['Electricidad estática', 'Luz y color: ensayo a la llama', 'Transferencia de calor'].map((s) => ['Experimentos', s]),
  ['Reacciones y ecuaciones', null],
  ['Desafíos', null],
];

// datos de la pantalla: textos visibles (sin números, que cambian: cuadros por segundo, temperaturas…) y escena 3D
const JS_DATOS = `(()=>{
  const app=__em3d, r=app.renderer;
  const texto=(document.body.innerText||'').replace(/[0-9]+([.,][0-9]+)?/g,'#').replace(/[ \\t]+/g,' ');
  let h=0; for (const c of texto) h=(Math.imul(h,31)+c.codePointAt(0))>>>0;
  let objetos=0; app.scene.traverse(()=>objetos++);
  const p=document.getElementById('panel');
  return { hash:location.hash, panel:p?(p.innerText||'').split('\\n').slice(0,2).join(' · '):null, textoHash:h.toString(16),
    textoLargo:texto.length, objetos, dibujos:r.info.render.calls, triangulos:r.info.render.triangles,
    canvas:r.domElement.width+'x'+r.domElement.height, ventana:innerWidth+'x'+innerHeight };
})()`;

const env = { ...process.env, EM3D_WEB: 'http://127.0.0.1:9/', EM3D_PUERTO_DEPURACION: String(PUERTO), EM3D_SIN_OCLUSION: 'CalculateNativeWinOcclusion' };
if (APP === 'tauri') env.EM3D_DATOS = DATOS;
const args = APP === 'electron' ? [`--remote-debugging-port=${PUERTO}`, `--user-data-dir=${DATOS}`, '--disable-features=CalculateNativeWinOcclusion'] : [];
const hijo = spawn(EXE, args, { env, stdio: 'ignore' });
const res = { app: APP, exe: EXE, fecha: new Date().toISOString(), pantallas: [] };
let c = null, actual = 'arranque';
const errores = [];
try {
  const p = await pagina(PUERTO, 60000);
  c = await Cdp.conectar(p.webSocketDebuggerUrl);
  c.on('Runtime.exceptionThrown', (e) => errores.push({ pantalla: actual, tipo: 'excepción', texto: (e.exceptionDetails.exception?.description || e.exceptionDetails.text || '').slice(0, 300) }));
  c.on('Runtime.consoleAPICalled', (e) => { if (['error', 'warning', 'assert'].includes(e.type)) errores.push({ pantalla: actual, tipo: e.type, texto: e.args.map((a) => a.value ?? a.description ?? '').join(' ').slice(0, 300) }); });
  c.on('Log.entryAdded', (e) => { if (['error', 'warning'].includes(e.entry.level)) errores.push({ pantalla: actual, tipo: `log-${e.entry.level}`, texto: `${e.entry.text} ${e.entry.url || ''}`.slice(0, 300) }); });
  await c.enviar('Runtime.enable');
  await c.enviar('Log.enable');
  while (!(await c.eval(JS_VISIBLE).catch(() => false))) await esperar(50);
  await esperar(2000);
  // Electron tiene que estar usando la carpeta de datos de prueba (si no, se detiene sin tocar nada más)
  if (APP === 'electron' && !['Local State', 'Local Storage'].some((x) => fs.existsSync(path.join(DATOS, x)))) throw new Error('Electron no usó la carpeta de datos aparte: se detiene.');
  await c.eval(`(()=>{__em3d.calidad.poner('alta'); return __em3d.calidad.actual;})()`);
  await esperar(500);
  actual = '00 Portada';
  res.pantallas.push({ n: 0, modo: 'Portada', sub: null, ...(await c.eval(JS_DATOS)) });
  await c.captura(path.join(SALIDA, '00.png'));
  for (let i = 0; i < PANTALLAS.length; i++) {
    const [modo, sub] = PANTALLAS[i], n = i + 1;
    actual = `${String(n).padStart(2, '0')} ${sub || modo}`;
    let fila = { n, modo, sub };
    try {
      await c.eval(jsIr(modo, sub));
      await esperar(1000);
      fila = { ...fila, ...(await c.eval(JS_DATOS)) };
      await c.captura(path.join(SALIDA, `${String(n).padStart(2, '0')}.png`));
    } catch (e) { fila.fallo = String(e.message || e).slice(0, 300); }
    res.pantallas.push(fila);
    console.log(actual, fila.fallo ? `FALLÓ: ${fila.fallo}` : `${fila.hash} · ${fila.objetos} objetos · ${fila.triangulos} triángulos`);
  }
  await esperar(1000);
} finally {
  if (c) c.cerrar();
  try { execFileSync('taskkill', ['/PID', String(hijo.pid), '/T', '/F'], { stdio: 'ignore' }); } catch { /* ya cerrada */ }
}
res.errores = errores;
await esperar(2500);
if (APP === 'electron') res.datosRealesIntactos = fotoReal() === realAntes;
fs.writeFileSync(path.join(SALIDA, 'resultados.json'), JSON.stringify(res, null, 2));
console.log(`${res.pantallas.length} pantallas · ${res.pantallas.filter((x) => x.fallo).length} fallas · ${errores.length} errores o avisos en la consola`);
errores.slice(0, 15).forEach((e) => console.log('  consola:', JSON.stringify(e)));
if (APP === 'electron') console.log('datos reales de Electron intactos:', res.datosRealesIntactos);
