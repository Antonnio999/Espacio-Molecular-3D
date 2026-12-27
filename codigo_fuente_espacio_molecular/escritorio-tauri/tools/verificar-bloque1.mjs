// Verificación de los arreglos de pulido 1.1.0 (bloque 1), en la app real, partiendo con los datos vacíos
// (como una instalación nueva):
//   - Ajustes: número de versión, que no aparezca "null" y cuántos cuadros por segundo vienen por defecto;
//   - Laboratorio libre: las moléculas grandes (glucosa, adenina, fosfato de sodio, una red de diamante y benceno, una tras
//     otra) aparecen completas en la parte visible, nunca detrás del panel izquierdo ni de las barras;
//   - Formación de enlaces: la ficha de la derecha no tapa los botones de la barra de abajo;
//   - etanol, benceno y glucosa se estabilizan ("se duermen") con ángulos correctos;
//   - Tabla periódica: la barra de abajo con sus cinco opciones cabe;
//   - cero errores en la consola.
// Se repite con la ventana de 1920×1080 y de 1366×768. Solo para verificación: no va en la app ni en el instalador.
//
// En un navegador sin ventana, con el archivo suelto:
//   node tools/verificar-bloque1.mjs --html=..\dist\Espacio_Molecular_3D.html --salida=verificacion\bloque1\archivo-suelto
// En la app de escritorio (compilación de medición; abre su ventana ~2 minutos, nunca la trae al frente):
//   node tools/verificar-bloque1.mjs --exe=src-tauri\target\release\espacio-molecular-3d.exe --salida=verificacion\bloque1\tauri
import { spawn, execFileSync } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';
import { pathToFileURL } from 'node:url';
import { Cdp, esperar, JS_VISIBLE, jsIr } from './cdp.mjs';

const arg = Object.fromEntries(process.argv.slice(2).map((a) => { const m = a.match(/^--([^=]+)=(.*)$/); return m ? [m[1], m[2]] : [a.replace(/^--/, ''), 'si']; }));
const HTML = arg.html ? path.resolve(arg.html) : null, EXE = arg.exe ? path.resolve(arg.exe) : null;
const SALIDA = arg.salida ? path.resolve(arg.salida) : null;
if ((!HTML || !fs.existsSync(HTML)) === (!EXE || !fs.existsSync(EXE)) || !SALIDA) {
  console.error('Uso: (--html=<archivo.html> | --exe=<.exe>) --salida=<carpeta> [--navegador=edge|chrome]');
  process.exit(2);
}
const DATOS = path.join(path.resolve('verificacion', '.datos-medicion'), `bloque1-${HTML ? 'navegador' : 'tauri'}`);
fs.rmSync(DATOS, { recursive: true, force: true });
fs.mkdirSync(DATOS, { recursive: true });
fs.mkdirSync(SALIDA, { recursive: true });

let hijo, PUERTO;
if (HTML) {
  const rutas = { edge: ['C:\\Program Files (x86)\\Microsoft\\Edge\\Application\\msedge.exe', 'C:\\Program Files\\Microsoft\\Edge\\Application\\msedge.exe'], chrome: ['C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe'] };
  const nav = rutas[arg.navegador || 'edge'].find((r) => fs.existsSync(r));
  if (!nav) { console.error('No encontré el navegador'); process.exit(2); }
  PUERTO = 9232;
  hijo = spawn(nav, ['--headless=new', `--remote-debugging-port=${PUERTO}`, `--user-data-dir=${DATOS}`, '--window-size=1920,1080', '--no-first-run',
    '--no-default-browser-check', '--disable-extensions', '--mute-audio', '--ignore-gpu-blocklist', '--enable-gpu', '--hide-scrollbars', pathToFileURL(HTML).href], { stdio: 'ignore' });
} else {
  PUERTO = 9223;
  hijo = spawn(EXE, [], { stdio: 'ignore', env: { ...process.env, EM3D_DATOS: DATOS, EM3D_WEB: 'http://127.0.0.1:9/', EM3D_PUERTO_DEPURACION: String(PUERTO), EM3D_SIN_OCLUSION: 'CalculateNativeWinOcclusion' } });
}

const res = { origen: HTML || EXE, fecha: new Date().toISOString(), pruebas: [], errores: [] };
const fallas = [];
let c = null, actual = 'arranque';
const anotar = (nombre, ok, datos) => { res.pruebas.push({ nombre, ok, ...datos }); if (!ok) fallas.push(nombre); console.log(ok ? 'OK   ' : 'FALLA', nombre, JSON.stringify(datos)); };

// rectángulo en pantalla de los átomos agregados desde el índice i0 (con su radio dibujado) y lo que tapa la vista
const jsCajaAtomos = (i0) => `(()=>{
  const app=__em3d, m=app.extra.mundoLab, cam=app.camera, L=app.renderer.domElement.getBoundingClientRect(), T=app.THREE;
  let x0=1e9,x1=-1e9,y0=1e9,y1=-1e9;
  for (const a of m.atomos.slice(${i0})) {
    const p=a.p.clone(), q=p.clone().project(cam), d=cam.position.distanceTo(p);
    const r=(a.mesh?a.mesh.scale.x:0.5)/(d*Math.tan(cam.fov*Math.PI/360))*L.height/2;
    const x=L.left+(q.x+1)/2*L.width, y=L.top+(1-q.y)/2*L.height;
    x0=Math.min(x0,x-r); x1=Math.max(x1,x+r); y0=Math.min(y0,y-r); y1=Math.max(y1,y+r);
  }
  const caja=(el)=>{ if(!el||el.hidden||el.offsetParent===null) return null; const r=el.getBoundingClientRect(); return r.width&&r.height?r:null; };
  const pan=caja(document.getElementById('panel')), arriba=caja(app.centro.firstElementChild);
  let abajo=L.bottom; for (const el of [...app.barra.children, document.getElementById('hotbar')]) { const r=caja(el); if(r&&r.top>L.top+L.height/2) abajo=Math.min(abajo,r.top); }
  const riel=caja(document.getElementById('arribaIzq')), izq=pan&&pan.height>200?pan.right:riel?riel.right:L.left;
  return { atomos:m.atomos.length-${i0}, caja:[x0,y0,x1,y1].map(Math.round), libre:[izq,arriba?arriba.bottom:L.top,L.right,abajo].map(Math.round),
    visible: x0>=izq-1 && x1<=L.right+1 && y0>=(arriba?arriba.bottom:L.top)-1 && y1<=abajo+1 };
})()`;
const jsClicTexto = (sel, t) => `(()=>{const b=[...document.querySelectorAll(${JSON.stringify(sel)})].find(x=>x.textContent.trim()===${JSON.stringify(t)}); if(!b) return false; b.click(); return true;})()`;

async function ventana(ancho, alto) {
  await c.enviar('Emulation.setDeviceMetricsOverride', { width: ancho, height: alto, deviceScaleFactor: 1, mobile: false });
  await esperar(800);
}

try {
  let ws = null;
  const fin = performance.now() + 60000;
  while (!ws && performance.now() < fin) {
    try {
      const lista = await (await fetch(`http://127.0.0.1:${PUERTO}/json/list`)).json();
      const p = lista.find((t) => t.type === 'page' && (HTML ? t.url.startsWith('file:') : /index\.html/.test(t.url)));
      if (p) ws = p.webSocketDebuggerUrl;
    } catch { /* todavía no abre el puerto */ }
    if (!ws) await esperar(100);
  }
  if (!ws) throw new Error('No apareció la página en el puerto de depuración');
  c = await Cdp.conectar(ws);
  c.on('Runtime.exceptionThrown', (e) => res.errores.push({ en: actual, tipo: 'excepción', texto: (e.exceptionDetails.exception?.description || e.exceptionDetails.text || '').slice(0, 300) }));
  c.on('Runtime.consoleAPICalled', (e) => { if (['error', 'warning', 'assert'].includes(e.type)) res.errores.push({ en: actual, tipo: e.type, texto: e.args.map((a) => a.value ?? a.description ?? '').join(' ').slice(0, 300) }); });
  c.on('Log.entryAdded', (e) => { if (['error', 'warning'].includes(e.entry.level)) res.errores.push({ en: actual, tipo: `log-${e.entry.level}`, texto: `${e.entry.text} ${e.entry.url || ''}`.slice(0, 300) }); });
  await c.enviar('Runtime.enable');
  await c.enviar('Log.enable');
  while (!(await c.eval(JS_VISIBLE).catch(() => false))) await esperar(50);
  await esperar(1500);

  for (const [ancho, alto] of [[1920, 1080], [1366, 768]]) {
    const tam = `${ancho}x${alto}`;
    await ventana(ancho, alto);

    // 1) Ajustes (primera vez: datos vacíos, como recién instalada)
    actual = `${tam} ajustes`;
    const aj = await c.eval(`(async()=>{ document.getElementById('btnAjustes').click(); await new Promise(z=>setTimeout(z,600));
      const t=document.getElementById('ajustesCuerpo').innerText;
      const fps=[...document.querySelectorAll('#ajustesCuerpo .segb')].filter(b=>/parejos|máximo/i.test(b.textContent)).map(b=>[b.textContent.trim(), b.getAttribute('aria-pressed')]);
      return { null: /\\bnull\\b/.test(t), version: (t.match(/versión [0-9]+(\\.[0-9]+)*/)||[null])[0], fpsGuardado: __em3d.ajustes.fps, opcionesFps: fps }; })()`);
    await c.captura(path.join(SALIDA, `${tam}-ajustes.png`));
    await c.eval(`(()=>{document.getElementById('cerrarAjustes').click(); return true;})()`);
    anotar(`${tam} Ajustes sin "null"`, !aj.null, {});
    anotar(`${tam} Ajustes muestra la versión 1.1.0`, aj.version === 'versión 1.1.0', { texto: aj.version });
    const marcado = (aj.opcionesFps.find((o) => o[1] === 'true') || [null])[0];
    anotar(`${tam} FPS por defecto`, aj.fpsGuardado === '60' && /60 parejos/.test(marcado || ''), { guardado: aj.fpsGuardado, marcado });

    // 2) Laboratorio libre: moléculas grandes desde la biblioteca, como lo haría el docente
    actual = `${tam} laboratorio`;
    await c.eval(jsIr('Laboratorio libre', null));
    await c.eval(jsClicTexto('#panel .segb, #panel button', 'Moléculas'));
    await esperar(400);
    for (const nombre of ['Glucosa', 'Adenina', 'Fosfato de sodio', 'Diamante', 'Benceno']) {
      const i0 = await c.eval('__em3d.extra.mundoLab.atomos.length');
      const ok = await c.eval(`(()=>{const b=[...document.querySelectorAll('.bib-it')].find(x=>[x.querySelector('span'),x.querySelector('b')].some(e=>e&&e.textContent.trim()===${JSON.stringify(nombre)})); if(!b) return false; b.click(); return true;})()`);
      if (!ok) { anotar(`${tam} ${nombre} en la biblioteca`, false, {}); continue; }
      await esperar(1600); // la cámara se mueve en 0,7 s
      const caja = await c.eval(jsCajaAtomos(i0));
      anotar(`${tam} ${nombre} aparece completa y visible`, caja.visible && caja.atomos > 0, caja);
      if (nombre === 'Glucosa') await c.captura(path.join(SALIDA, `${tam}-laboratorio-glucosa.png`));
    }

    // 3) etanol, benceno y glucosa se estabilizan (solo una vez)
    if (ancho === 1920) {
      actual = 'moléculas que se duermen';
      const mol = await c.eval(`(async()=>{
        const app=__em3d, m=app.extra.mundoLab, V=app.THREE.Vector3;
        m.limpiar();
        for (const [k,x] of [['etanol',-7],['benceno',0],['glucosa',8]]) m.agregarMolecula(k,new V(x,0,0));
        app.encuadrar(m.caja(), new V(0.15,0.22,1));
        for (const c of m.comps) c.dormido=false;
        await new Promise(z=>setTimeout(z,4000));
        return m.comps.map(c=>{ const ang=[];
          for (const a of c.atomos) { if (a.s!=='C') continue; const vec=a.enl.map(e=>e.a===a?e.b:e.a);
            for (let i=0;i<vec.length;i++) for (let j=i+1;j<vec.length;j++) { const u=vec[i].p.clone().sub(a.p).normalize(), v=vec[j].p.clone().sub(a.p).normalize(); ang.push(Math.acos(Math.max(-1,Math.min(1,u.dot(v))))*180/Math.PI); } }
          return { atomos:c.atomos.length, dormido:!!c.dormido, angMin:+Math.min(...ang).toFixed(1), angMax:+Math.max(...ang).toFixed(1) }; });
      })()`);
      await c.captura(path.join(SALIDA, 'moleculas-estables.png'));
      const nombres = { 9: 'etanol', 12: 'benceno', 24: 'glucosa' };
      for (const m of mol) anotar(`${nombres[m.atomos] || m.atomos + ' átomos'} se duerme`, m.dormido, m);
    }

    // 4) Formación de enlaces: la ficha no tapa la barra de abajo
    actual = `${tam} formación de enlaces`;
    await c.eval(jsIr('Enlace químico', 'Formación de enlaces (arrastrar átomos)'));
    await c.eval(`__em3d.carrusel.elegir('H₂O')`);
    await esperar(2500);
    const tapa = await c.eval(`(()=>{
      const card=document.querySelector('.ficha-enlace'); if(!card||card.hidden) return { ficha:false };
      const R=card.getBoundingClientRect(), choques=[];
      for (const b of document.querySelectorAll('#barra button, #hotbar button')) { if(b.offsetParent===null) continue; const r=b.getBoundingClientRect();
        if (r.right>R.left && r.left<R.right && r.bottom>R.top && r.top<R.bottom) choques.push(b.textContent.trim().slice(0,30)); }
      return { ficha:true, fichaCaja:[R.left,R.top,R.right,R.bottom].map(Math.round), tapa:choques };
    })()`);
    await c.captura(path.join(SALIDA, `${tam}-formacion-enlaces.png`));
    anotar(`${tam} ficha de Formación de enlaces no tapa botones`, tapa.ficha && tapa.tapa.length === 0, tapa);

    // 5) Tabla periódica: la barra de "Colorear por" cabe
    actual = `${tam} tabla periódica`;
    await c.eval(jsIr('Tabla periódica', 'Tabla periódica 3D'));
    await esperar(800);
    const dock = await c.eval(`(()=>{
      const L=document.getElementById('barra').getBoundingClientRect(), bs=[...document.querySelectorAll('#barra .segb, #barra .interr')].filter(b=>b.offsetParent!==null);
      const fuera=bs.filter(b=>{const r=b.getBoundingClientRect(); return r.left<L.left-1||r.right>L.right+1||r.right>innerWidth;}).map(b=>b.textContent.trim());
      return { botones:bs.length, fuera };
    })()`);
    await c.captura(path.join(SALIDA, `${tam}-tabla-periodica.png`));
    anotar(`${tam} barra de la Tabla periódica cabe`, dock.botones >= 5 && dock.fuera.length === 0, dock);
  }
} catch (e) {
  fallas.push(`se detuvo: ${e.message}`);
  console.log('FALLA se detuvo:', e.message);
} finally {
  if (c) c.cerrar();
  try { execFileSync('taskkill', ['/PID', String(hijo.pid), '/T', '/F'], { stdio: 'ignore' }); } catch { /* ya cerrado */ }
}
anotar('cero errores en la consola', res.errores.length === 0, { errores: res.errores.slice(0, 5) });
res.fallas = fallas;
fs.writeFileSync(path.join(SALIDA, 'resultados.json'), JSON.stringify(res, null, 2));
console.log(fallas.length ? `\n${fallas.length} FALLAS` : `\nTodo bien: ${res.pruebas.length} pruebas`);
process.exit(fallas.length ? 1 : 0);
