// Fase 3: cuánto cuesta cada función por cuadro en el Laboratorio libre, DENTRO de la app (para decidir JS o WASM).
// Solo para verificación: no forma parte de la app ni del instalador.
//
//   node tools/perfilar.mjs --exe=src-tauri\target\release\espacio-molecular-3d.exe --datos=verificacion\.datos-medicion\tauri --salida=verificacion\fase3\perfil-tauri
//   node tools/perfilar.mjs --app=electron --exe="%LOCALAPPDATA%\Programs\Espacio Molecular 3D\Espacio Molecular 3D.exe" --datos=verificacion\.datos-medicion\electron --salida=verificacion\fase3\perfil-electron
//   (Electron = la 1.0.2 instalada, con su propia carpeta de datos de prueba: lo guardado por el docente no se toca)
//
// Dos casos, con las mismas 12 moléculas de medir.mjs (205 átomos):
//   uso normal  se agregan las moléculas y se despiertan una vez (como al entrar al laboratorio o al arrastrarlas):
//               se acomodan y se "duermen" (deja de calcularse su forma)
//   peor caso   todas despiertas en cada cuadro (como si se estuviera editando sin parar; así era siempre en la 1.0.2
//               con glucosa, benceno, adenina…, que nunca se dormían)
// En cada caso: tiempo de Mundo._relajar y de Mundo.actualizar por cuadro (cronómetro alrededor de cada llamada),
// tiempo entre cuadros (mediana y p95) y un perfil de CPU (DevTools) con las funciones que más tiempo usan.
// Usa la compilación de medición (puerto 9223) y una carpeta de datos de prueba; abre una ventana unos 2 minutos.
// Nunca trae la ventana al frente ni simula teclas.
import { spawn, execFileSync } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';
import { Cdp, esperar, pagina, JS_VISIBLE, jsIr } from './cdp.mjs';

const arg = Object.fromEntries(process.argv.slice(2).map((a) => { const m = a.match(/^--([^=]+)=(.*)$/); return m ? [m[1], m[2]] : [a.replace(/^--/, ''), 'si']; }));
const APP = arg.app || 'tauri', EXE = arg.exe, PUERTO = APP === 'electron' ? 9222 : 9223, SEG = Number(arg.seg || 10);
const SALIDA = path.resolve(arg.salida || 'verificacion/fase3/perfil');
const DATOS = arg.datos ? path.resolve(arg.datos) : null;
if (!['electron', 'tauri'].includes(APP) || !EXE || !fs.existsSync(EXE)) { console.error('Uso: [--app=electron] --exe=<.exe> --datos=<carpeta> --salida=<carpeta>'); process.exit(2); }
if (APP === 'electron' && !DATOS) { console.error('Electron necesita --datos=<carpeta> para no tocar lo guardado.'); process.exit(2); }
const REAL = path.join(process.env.APPDATA, 'Espacio Molecular 3D', 'Local Storage', 'leveldb');
const fotoReal = () => (fs.existsSync(REAL) ? JSON.stringify(fs.readdirSync(REAL).map((f) => [f, fs.statSync(path.join(REAL, f)).mtimeMs])) : null);
const realAntes = APP === 'electron' ? fotoReal() : null;
fs.mkdirSync(SALIDA, { recursive: true });

// mismo criterio que medir.mjs: con un juego u otro programa usando la tarjeta de video no se mide
const ps = `$s=(Get-Counter '\\GPU Engine(*engtype_3D)\\Utilization Percentage' -SampleInterval 1 -MaxSamples 3 -ErrorAction SilentlyContinue).CounterSamples;
$t=@{}; foreach($x in $s){ if($x.InstanceName -match 'pid_(\\d+)_'){ $t[$matches[1]]+=$x.CookedValue/3 } };
$t.GetEnumerator() | Where-Object { $_.Value -gt 10 } | ForEach-Object { $n=(Get-Process -Id $_.Key -ErrorAction SilentlyContinue).ProcessName; if($n -ne 'dwm'){ "$n=$([math]::Round($_.Value))" } }`;
const otros = execFileSync('powershell', ['-NoProfile', '-Command', ps], { encoding: 'utf8' }).trim();
if (otros) { console.error(`Otro programa usa la tarjeta de video (${otros}): no se mide.`); process.exit(3); }

const env = { ...process.env, EM3D_WEB: 'http://127.0.0.1:9/', EM3D_PUERTO_DEPURACION: String(PUERTO), EM3D_SIN_OCLUSION: 'CalculateNativeWinOcclusion' };
if (DATOS && APP === 'tauri') env.EM3D_DATOS = DATOS;
const args = APP === 'electron' ? [`--remote-debugging-port=${PUERTO}`, `--user-data-dir=${DATOS}`, '--disable-features=CalculateNativeWinOcclusion'] : [];
const hijo = spawn(EXE, args, { env, stdio: 'ignore' });
const res = { app: APP, exe: EXE, fecha: new Date().toISOString(), segundosPorCaso: SEG, casos: {} };
let c = null;
try {
  const p = await pagina(PUERTO, 60000);
  c = await Cdp.conectar(p.webSocketDebuggerUrl);
  while (!(await c.eval(JS_VISIBLE).catch(() => false))) await esperar(50);
  await esperar(1500);
  await c.eval(jsIr('Laboratorio libre', null));
  await c.eval(`(()=>{__em3d.calidad.poner('alta'); return __em3d.calidad.actual;})()`);
  await esperar(2000);
  await c.enviar('Profiler.enable');
  await c.enviar('Profiler.setSamplingInterval', { interval: 100 });

  // cronómetros alrededor de _relajar y actualizar (propiedades del objeto: al terminar se borran y queda el original)
  const JS_CASO = (peor) => `(async()=>{
    const app=__em3d, m=app.extra.mundoLab, V=app.THREE.Vector3;
    const rel=m._relajar, act=m.actualizar; let tRel=0, llamadas=0, enEste=0, conRel=0, tAct=0, nAct=0; const porCuadro=[];
    m._relajar=function(c,n){const t=performance.now(); rel.call(this,c,n); tRel+=performance.now()-t; llamadas++; enEste++;};
    m.actualizar=function(dt){ if(${peor}) for(const c of this.comps) c.dormido=false;
      enEste=0; const t=performance.now(); act.call(this,dt); const d=performance.now()-t; tAct+=d; nAct++; porCuadro.push(d); if(enEste) conRel++; };
    m.limpiar();
    const L=['glucosa','glucosa','glucosa','glucosa','adenina','adenina','glicerol','glicerol','benceno','benceno','butirico','alanina'];
    L.forEach((k,i)=>m.agregarMolecula(k,new V(((i%4)-1.5)*7,(Math.floor(i/4)-1)*6,0)));
    app.encuadrar(m.caja(), new V(0.15,0.22,1));
    for(const c of m.comps) c.dormido=false;
    const r=app.renderer, f=r.render, t=[]; r.render=function(s,c){t.push(performance.now()); return f.call(this,s,c);};
    await new Promise(z=>setTimeout(z, ${SEG}*1000));
    r.render=f; delete m._relajar; delete m.actualizar;
    const d=t.slice(1).map((x,i)=>x-t[i]).sort((x,y)=>x-y), q=(v,p)=>v.length?+v[Math.min(v.length-1,Math.floor(p*(v.length-1)))].toFixed(3):null;
    porCuadro.sort((x,y)=>x-y);
    return { atomos:m.atomos.length, cuadros:nAct, cuadrosConRelajacion:conRel, llamadasRelajar:llamadas,
      relajarMsPorCuadro:+(tRel/Math.max(1,nAct)).toFixed(4), actualizarMsPorCuadro:+(tAct/Math.max(1,nAct)).toFixed(4),
      actualizarP95Ms:q(porCuadro,.95), entreCuadrosMedianaMs:q(d,.5), entreCuadrosP95Ms:q(d,.95),
      dormidasAlFinal:m.comps.filter(c=>c.dormido).length+' de '+m.comps.length };
  })()`;

  // perfil de CPU: tiempo propio de cada función (sin contar las que llama), en ms por cuadro
  const resumirPerfil = (perfil, cuadros) => {
    const nodos = new Map(perfil.nodes.map((n) => [n.id, n]));
    const propio = new Map();
    perfil.samples.forEach((id, i) => {
      const n = nodos.get(id), cf = n.callFrame;
      const archivo = cf.url ? cf.url.split('/').pop() : '';
      const k = `${cf.functionName || '(anónima)'} ${archivo}:${cf.lineNumber + 1}`;
      propio.set(k, (propio.get(k) || 0) + (perfil.timeDeltas[i + 1] ?? 0) / 1000);
    });
    const total = [...propio.values()].reduce((a, b) => a + b, 0);
    return [...propio.entries()].sort((a, b) => b[1] - a[1]).slice(0, 15)
      .map(([k, ms]) => ({ funcion: k, msPorCuadro: +(ms / cuadros).toFixed(4), porcentaje: +(100 * ms / total).toFixed(1) }));
  };

  for (const [nombre, peor] of [['uso normal', false], ['peor caso', true]]) {
    console.log(`== ${nombre}`);
    const caso = await c.eval(JS_CASO(peor));
    console.log('  cronómetros:', JSON.stringify(caso));
    await c.enviar('Profiler.start');
    const casoP = await c.eval(JS_CASO(peor));
    const { profile } = await c.enviar('Profiler.stop');
    caso.perfilCpu = resumirPerfil(profile, casoP.cuadros);
    caso.perfilCpu.slice(0, 8).forEach((f) => console.log(`  ${f.msPorCuadro.toFixed(4)} ms/cuadro  ${f.porcentaje} %  ${f.funcion}`));
    res.casos[nombre] = caso;
  }
} finally {
  if (c) c.cerrar();
  try { execFileSync('taskkill', ['/PID', String(hijo.pid), '/T', '/F'], { stdio: 'ignore' }); } catch { /* ya cerrada */ }
}
if (APP === 'electron') {
  await esperar(2500);
  res.datosRealesIntactos = fotoReal() === realAntes;
  console.log('datos reales de Electron intactos:', res.datosRealesIntactos);
}
fs.writeFileSync(path.join(SALIDA, 'perfil.json'), JSON.stringify(res, null, 2));
console.log('listo:', SALIDA);
