// Cargas + y − sobre superficies curvas (1.6.0): el globo de «Electricidad estática» y los de «Fuerzas eléctricas» mirados de frente, de lado,
// en 3/4, por detrás, desde arriba y desde abajo. Ninguna ficha se mete en la goma ni cambia la silueta del globo.
//
//   CAR=fuera,temas node tools/probar-clics.mjs --guion=cargas --tamanos=1366x768,844x390 --salida=cargas-lote
//   A pedido: CAR=capturas · CAR=otras CAR_ESCENAS=cargas-electroscopio
import { enGlobo } from '../../src/cargas_globo_calc.js';
const Q = JSON.stringify, PARTES = {}, A_PEDIDO = ['capturas', 'otras'];
export const ANGULOS = { frente: [0, 6], tres4: [45, 14], perfil: [90, 4], atras: [180, 8], arriba: [20, 68], abajo: [-30, -28] };

export async function correr(h) {
  const pedidas = (process.env.CAR || '').split(',').filter(Boolean), [W, H] = h.tam;
  for (const [n, f] of Object.entries(PARTES)) {
    if (pedidas.length ? !pedidas.includes(n) : A_PEDIDO.includes(n)) continue;
    h.log(`— ${n}`); h.donde(`cargas:${n}`); const antes = h.errores.length;
    await f({ ...h, W, H, m: `${W}x${H}`, ...utiles(h) });
    h.comprobar(h.errores.length === antes, `${n}: sin errores de consola${h.errores.length > antes ? `: ${h.errores.slice(antes).join(' | ')}` : ''}`);
  }
}
function utiles(h) {
  const { js, esperar } = h;
  return {
    // la cámara, mirando el centro del globo desde ese ángulo (en grados) y a esa distancia
    async mirar(centro, [giro, alto], d = 6.4) {
      await js(`(()=>{const a=__em3d, g=${giro}*Math.PI/180, e=${alto}*Math.PI/180, [x,y,z]=${Q(centro)}; a.controls.autoRotate=false;
        a.controls.target.set(x,y,z); a.camera.position.set(x+Math.sin(g)*Math.cos(e)*${d}, y+Math.sin(e)*${d}, z+Math.cos(g)*Math.cos(e)*${d}); a.controls.update(); a.despertar(900);})()`);
      await esperar(420);
    },
  };
}

PARTES.capturas = async (h) => {
  const { js, ir, esperar, panel, captura, mirar, mouseFuera } = h, nom = process.env.CAR_NOMBRE || 'despues';
  await ir('experimentos-globo'); await panel('oculto'); await h.clic('#barra button', 'Frotar el globo rojo').catch(() => 0); await esperar(4200); await mouseFuera();
  for (const [k, a] of Object.entries(ANGULOS)) { await mirar(await js(`__em3d.extra.globo.centro('rojo')`), a); await captura(`${nom}-globo-${k}`); }
  await ir('experimentos-electrica'); await panel('oculto'); await esperar(500);
  for (const [k, a] of Object.entries(ANGULOS)) { await mirar(await js('__em3d.extra.electrica.centro(0)'), a); await captura(`${nom}-electrica-${k}`); }
};

// Las demás escenas con signos sobre superficies curvas, desde tres ángulos
PARTES.otras = async (h) => {
  const { js, ir, panel, captura, mirar, mouseFuera } = h, nom = process.env.CAR_NOMBRE || 'despues';
  for (const s of (process.env.CAR_ESCENAS || 'cargas-electroscopio,cargas-riesgos,enlace-ionico,modelos-thomson,generacion-generador,generacion-panel').split(',')) {
    await ir(s, 1500); await panel('oculto'); await mouseFuera();
    const [x, y, z, d] = await js(`(()=>{const a=__em3d,t=a.controls.target;return [t.x,t.y,t.z,a.camera.position.distanceTo(t)*.8]})()`);
    for (const k of ['frente', 'tres4', 'perfil']) { await mirar([x, y, z], ANGULOS[k], d); await captura(`${nom}-${s}-${k}`); }
  }
};

// la orilla de cada ficha que se ve, en el sistema del globo que tiene más cerca
const ORILLAS = `(()=>{ const a=__em3d, globos=[], fichas=[]; a.scene.updateMatrixWorld(true);
  a.scene.traverseVisible((o)=>{ if (!o.isMesh || o.userData.derivado || o.userData.cercana) return; if (o.geometry.type==='LatheGeometry' && !o.isInstancedMesh && o.geometry.boundingBox===null) o.geometry.computeBoundingBox(); if (!o.isInstancedMesh && o.geometry.type==='LatheGeometry' && Math.abs(o.geometry.boundingBox.min.y+1.62)<.01) globos.push(o); if (o.isInstancedMesh && o.geometry.type==='CircleGeometry') fichas.push(o); });
  const V=()=>a.camera.position.clone(), M=a.camera.matrixWorld.clone(), out=[];
  for (const f of fichas) for (let i=0;i<f.count;i++) { f.getMatrixAt(i,M); M.premultiply(f.matrixWorld); const c=V().setFromMatrixPosition(M), r=V().setFromMatrixScale(M).x; if (r<.05) continue;
    let g=null, d=9; for (const b of globos) { const e=c.distanceTo(V().setFromMatrixPosition(b.matrixWorld)); if (e<d) { d=e; g=b; } } if (!g || d>1.75) continue;
    const l=[]; for (let k=0;k<12;k++) { const p=V().set(Math.cos(k*Math.PI/6),Math.sin(k*Math.PI/6),0).applyMatrix4(M); g.worldToLocal(p); l.push([p.x,p.y,p.z]); } out.push(l); }
  return { globos: globos.length, out }; })()`;
PARTES.fuera = async (h) => {
  const { js, ir, esperar, mirar, comprobar, clic, mouseFuera, m } = h;
  for (const [sec, centro, boton, carga] of [['experimentos-globo', `__em3d.extra.globo.centro('rojo')`, 'Frotar el globo rojo', `__em3d.extra.globo.carga('rojo')`], ['experimentos-electrica', '__em3d.extra.electrica.centro(0)', 'Frotar', '__em3d.extra.electrica.carga()']]) {
    await ir(sec, 900); let n = 0, peor = 9, veces = 0;
    const medir = async () => { const r = await js(ORILLAS); veces++; for (const l of r.out) { n++; for (const p of l) peor = Math.min(peor, enGlobo(...p).d); } return r; };
    for (const a of Object.values(ANGULOS)) { await mirar(await js(centro), a); await medir(); }
    await js(`__em3d.irModo(${Q(sec.split('-')[0])}, ${Q(sec.split('-')[1])})`); await esperar(700);
    await clic(sec.endsWith('globo') ? '#barra button' : '#barra .btn', boton, { pausa: 60 }); await mouseFuera();
    for (let i = 0; i < 24; i++) { await medir(); await esperar(110); } // mientras se frota, con electrones de viaje
    await esperar(900); const r = await medir(), q = await js(carga);
    comprobar(r.globos > 0 && n > 200, `${m}: ${sec}: ${n} fichas medidas en ${veces} momentos`);
    comprobar(peor > -0.004, `${m}: ${sec}: ninguna se mete en la goma, ni al frotar (la más justa, ${peor.toFixed(4)})`);
    comprobar(q < 0, `${m}: ${sec}: al frotar queda con carga ${q}`);
  }
};
PARTES.temas = async (h) => {
  const { js, ir, mirar, captura, comprobar, m } = h, PONER = (t) => `localStorage.setItem('em3d-ajustes', JSON.stringify({ tema: '${t}' }))`;
  for (const t of ['claro', 'noche', 'pizarra', 'papel', 'contraste', 'daltonismo']) {
    await js(PONER(t)); await h.abrirPagina(); await ir('experimentos-electrica', 900); await h.panel('oculto'); await mirar(await js('__em3d.extra.electrica.centro(0)'), ANGULOS.tres4); await captura(`tema-${t}-${m}`);
  }
  await js(PONER('claro')); await h.abrirPagina(); comprobar(true, `${m}: los 6 temas`);
};
