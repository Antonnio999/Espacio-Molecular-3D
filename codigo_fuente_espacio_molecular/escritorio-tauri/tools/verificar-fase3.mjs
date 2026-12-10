// Fase 3: verificación en pantalla de los dos arreglos, en la app real (Electron 1.0.2 = antes, Tauri = después).
//   1) etanol, benceno y glucosa en el Laboratorio libre: ¿se "duermen"? ¿qué ángulos tienen sus carbonos?
//   2) el final de Ajustes: ¿aparece el texto "null"?
// Solo para verificación: no forma parte de la app ni del instalador.
//
//   node tools/verificar-fase3.mjs --exe=src-tauri\target\release\espacio-molecular-3d.exe --datos=verificacion\.datos-medicion\tauri --salida=verificacion\fase3\despues-tauri
//   node tools/verificar-fase3.mjs --app=electron --exe="%LOCALAPPDATA%\Programs\Espacio Molecular 3D\Espacio Molecular 3D.exe" --datos=verificacion\.datos-medicion\electron --salida=verificacion\fase3\antes-electron
//
// Abre una ventana menos de 1 minuto. Nunca la trae al frente ni simula teclas. Electron usa su propia carpeta de
// datos de prueba y se comprueba que lo guardado por el docente no cambie.
import { spawn, execFileSync } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';
import { Cdp, esperar, pagina, JS_VISIBLE, jsIr } from './cdp.mjs';

const arg = Object.fromEntries(process.argv.slice(2).map((a) => { const m = a.match(/^--([^=]+)=(.*)$/); return m ? [m[1], m[2]] : [a.replace(/^--/, ''), 'si']; }));
const APP = arg.app || 'tauri', EXE = arg.exe, PUERTO = APP === 'electron' ? 9222 : 9223;
const SALIDA = path.resolve(arg.salida || `verificacion/fase3/${APP}`);
const DATOS = arg.datos ? path.resolve(arg.datos) : null;
if (!['electron', 'tauri'].includes(APP) || !EXE || !fs.existsSync(EXE) || !DATOS) { console.error('Uso: [--app=electron] --exe=<.exe> --datos=<carpeta> --salida=<carpeta>'); process.exit(2); }
fs.mkdirSync(SALIDA, { recursive: true });
const REAL = path.join(process.env.APPDATA, 'Espacio Molecular 3D', 'Local Storage', 'leveldb');
const fotoReal = () => (fs.existsSync(REAL) ? JSON.stringify(fs.readdirSync(REAL).map((f) => [f, fs.statSync(path.join(REAL, f)).mtimeMs])) : null);
const realAntes = fotoReal();

const env = { ...process.env, EM3D_WEB: 'http://127.0.0.1:9/', EM3D_PUERTO_DEPURACION: String(PUERTO), EM3D_SIN_OCLUSION: 'CalculateNativeWinOcclusion' };
if (APP === 'tauri') env.EM3D_DATOS = DATOS;
const args = APP === 'electron' ? [`--remote-debugging-port=${PUERTO}`, `--user-data-dir=${DATOS}`, '--disable-features=CalculateNativeWinOcclusion'] : [];
const hijo = spawn(EXE, args, { env, stdio: 'ignore' });

// Moléculas: se agregan, se despiertan (como al entrar al laboratorio o al arrastrarlas) y se espera 4 s.
const JS_MOLECULAS = `(async()=>{
  const app=__em3d, m=app.extra.mundoLab, V=app.THREE.Vector3;
  m.limpiar();
  const L=[['etanol',-7,0,0],['benceno',0,0,0],['glucosa',8,0,0]];
  for (const [k,x,y,z] of L) m.agregarMolecula(k,new V(x,y,z));
  app.encuadrar(m.caja(), new V(0.15,0.22,1));
  for (const c of m.comps) c.dormido=false;
  await new Promise(z=>setTimeout(z,4000));
  const nombre={9:'etanol',12:'benceno',24:'glucosa'};
  return m.comps.map(c=>{
    const ang=[];
    for (const a of c.atomos) {
      if (a.s!=='C') continue;
      const vec=a.enl.map(e=>e.a===a?e.b:e.a);
      for (let i=0;i<vec.length;i++) for (let j=i+1;j<vec.length;j++) {
        const u=vec[i].p.clone().sub(a.p).normalize(), v=vec[j].p.clone().sub(a.p).normalize();
        ang.push(Math.acos(Math.max(-1,Math.min(1,u.dot(v))))*180/Math.PI);
      }
    }
    ang.sort((x,y)=>x-y);
    return { molecula:nombre[c.atomos.length]||c.atomos.length+' átomos', dormida:!!c.dormido,
      angulosCarbonoMin:+ang[0].toFixed(1), angulosCarbonoMax:+ang[ang.length-1].toFixed(1) };
  });
})()`;
const JS_AJUSTES = `(async()=>{
  document.getElementById('btnAjustes').click(); await new Promise(z=>setTimeout(z,2500));
  const a=document.getElementById('ajustes');
  for (const el of [a, ...a.querySelectorAll('*')]) if (el.scrollHeight > el.clientHeight + 4) el.scrollTop = el.scrollHeight;
  await new Promise(z=>setTimeout(z,500));
  const w=document.createTreeWalker(a, NodeFilter.SHOW_TEXT); let nulos=0, n;
  while ((n=w.nextNode())) if (n.nodeValue.trim()==='null') nulos++;
  const t=a.innerText.trim();
  return { textosNull:nulos, terminaEn:t.slice(-60) };
})()`;
// donde estaba el "null": justo antes del título "Cuadros por segundo"
const JS_ZONA_NULL = `(async()=>{
  const a=document.getElementById('ajustes');
  const h=[...a.querySelectorAll('h3')].find(x=>x.textContent.trim()==='Cuadros por segundo');
  if(!h) return null;
  h.scrollIntoView({block:'center'}); await new Promise(z=>setTimeout(z,500));
  const antes=h.previousSibling; return antes ? (antes.nodeType===3 ? 'texto: '+JSON.stringify(antes.nodeValue) : 'elemento <'+antes.nodeName.toLowerCase()+'>') : null;
})()`;

const res = { app: APP, exe: EXE, fecha: new Date().toISOString() };
let c = null;
try {
  const p = await pagina(PUERTO, 60000);
  c = await Cdp.conectar(p.webSocketDebuggerUrl);
  while (!(await c.eval(JS_VISIBLE).catch(() => false))) await esperar(50);
  await esperar(1500);
  res.version = await c.eval(`(document.querySelector('meta[name="version"]')||{}).content||document.documentElement.dataset.version||null`).catch(() => null);
  await c.eval(jsIr('Laboratorio libre', null));
  await esperar(1500);
  res.moleculas = await c.eval(JS_MOLECULAS);
  console.log('moléculas:', JSON.stringify(res.moleculas));
  await c.captura(path.join(SALIDA, '01-etanol-benceno-glucosa.png'));
  res.ajustes = await c.eval(JS_AJUSTES);
  console.log('ajustes:', JSON.stringify(res.ajustes));
  await c.captura(path.join(SALIDA, '02-final-de-ajustes.png'));
  res.antesDeCuadrosPorSegundo = await c.eval(JS_ZONA_NULL);
  console.log('justo antes de "Cuadros por segundo":', res.antesDeCuadrosPorSegundo);
  await c.captura(path.join(SALIDA, '03-donde-estaba-el-null.png'));
} finally {
  if (c) c.cerrar();
  try { execFileSync('taskkill', ['/PID', String(hijo.pid), '/T', '/F'], { stdio: 'ignore' }); } catch { /* ya cerrada */ }
}
await esperar(2500);
res.datosRealesIntactos = fotoReal() === realAntes;
console.log('datos reales de Electron intactos:', res.datosRealesIntactos);
fs.writeFileSync(path.join(SALIDA, 'resultados.json'), JSON.stringify(res, null, 2));
console.log('listo:', SALIDA);
