// Cargas + y − sobre superficies curvas (1.6.0): el globo de «Electricidad estática» y los de «Fuerzas eléctricas» mirados de frente, de lado,
// en 3/4, por detrás, desde arriba y desde abajo. Cada una es un botón curvo pegado a la goma: su orilla
// queda dentro de ella y su cara, apenas por fuera. No hay separación desde ningún ángulo.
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
  await mirar(await js('__em3d.extra.electrica.centro(0)'), [90, 4], 2.9); await captura(`${nom}-electrica-perfil-cerca`);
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

// cada botón que está puesto sobre un globo, en el sistema de ese globo: 12 puntos de su orilla y 12 de su cara
const BOTONES = `(()=>{ const a=__em3d, globos=[], fichas=[]; a.scene.updateMatrixWorld(true);
  a.scene.traverseVisible((o)=>{ if (!o.isMesh || o.userData.derivado || o.userData.cercana) return; const g=o.geometry; if (g.type==='LatheGeometry' && !o.isInstancedMesh && !g.boundingBox) g.computeBoundingBox();
    if (!o.isInstancedMesh && g.type==='LatheGeometry' && Math.abs(g.boundingBox.min.y+1.62)<.01) globos.push(o); if (o.isInstancedMesh && o.material.emissiveMap) fichas.push(o); });
  const V=()=>a.camera.position.clone(), M=a.camera.matrixWorld.clone(), out=[];
  for (const f of fichas) { const P=f.geometry.attributes.position, L=[]; for (let v=0;v<P.count;v++) { const u=Math.hypot(P.getX(v),P.getY(v)); if (u>.999) L.push([v,1]); else if (u>.8&&u<.9) L.push([v,0]); }
    for (let i=0;i<f.count;i++) { f.getMatrixAt(i,M); M.premultiply(f.matrixWorld); const c=V().setFromMatrixPosition(M), r=V().setFromMatrixScale(M).x; if (r<.05) continue;
      let g=null, d=9; for (const b of globos) { const e=c.distanceTo(V().setFromMatrixPosition(b.matrixWorld)); if (e<d) { d=e; g=b; } } if (!g || d>1.75) continue;
      const orilla=[], cara=[]; L.forEach(([v,o],k)=>{ if (k%2) return; const p=V().fromBufferAttribute(P,v).applyMatrix4(M); g.worldToLocal(p); (o?orilla:cara).push([p.x,p.y,p.z]); }); const q=g.worldToLocal(c.clone()); out.push({ centro:[q.x,q.y,q.z], orilla, cara }); } }
  return { globos: globos.length, out }; })()`;
PARTES.fuera = async (h) => {
  const { js, ir, esperar, mirar, comprobar, clic, mouseFuera, m } = h;
  for (const [sec, centro, boton, carga] of [['experimentos-globo', `__em3d.extra.globo.centro('rojo')`, 'Frotar el globo rojo', `__em3d.extra.globo.carga('rojo')`], ['experimentos-electrica', '__em3d.extra.electrica.centro(0)', 'Frotar', '__em3d.extra.electrica.carga()']]) {
    await ir(sec, 900); let n = 0, veces = 0, separa = -9, hunde = 9, sale = 0, adentro = 9;
    const puesto = (l) => Math.abs(enGlobo(...l.centro).d) < 0.0008; // más lejos todavía viene por el aire y se está acostando
    const medir = async () => { const r = await js(BOTONES); veces++; for (const l of r.out) { if (!puesto(l)) { adentro = Math.min(adentro, enGlobo(...l.centro).d); continue; } n++;
      for (const p of l.orilla) { const d = enGlobo(...p).d; if (d > separa) { separa = d; if (process.env.CAR_VER) h.log(`   ${veces}: centro ${l.centro.map((v) => v.toFixed(3))} a ${enGlobo(...l.centro).d.toFixed(5)} · orilla ${d.toFixed(4)}`); } } for (const p of l.cara) { const d = enGlobo(...p).d; hunde = Math.min(hunde, d); sale = Math.max(sale, d); } } return r; };
    for (const a of Object.values(ANGULOS)) { await mirar(await js(centro), a); await medir(); }
    await js(`__em3d.irModo(${Q(sec.split('-')[0])}, ${Q(sec.split('-')[1])})`); await esperar(700);
    await clic(sec.endsWith('globo') ? '#barra button' : '#barra .btn', boton, { pausa: 60 }); await mouseFuera();
    for (let i = 0; i < 24; i++) { await medir(); await esperar(110); } // mientras se frota, con electrones de viaje
    await esperar(900); const r = await medir(), q = await js(carga);
    comprobar(r.globos > 0 && n > 200, `${m}: ${sec}: ${n} cargas medidas en ${veces} momentos`);
    comprobar(separa < 0, `${m}: ${sec}: 0 separación: la orilla de todas queda dentro de la goma (la que menos, a ${(-separa).toFixed(4)})`);
    comprobar(hunde > 0.004 && sale < 0.04, `${m}: ${sec}: y su cara, por fuera, entre ${hunde.toFixed(4)} y ${sale.toFixed(4)}`);
    comprobar(adentro > -0.004, `${m}: ${sec}: los electrones que viajan nunca se meten en el globo${adentro < 9 ? ` (el más cercano, a ${adentro.toFixed(3)})` : ''}`);
    comprobar(q < 0, `${m}: ${sec}: al frotar queda con carga ${q}`);
    // desde cualquier lado se ven cargas: ninguna cara del globo queda vacía
    const lados = await js(`(()=>{ const c=__em3d.scene.position.clone(); return 1; })()`) && Object.entries(ANGULOS).map(([k, [g, e]]) => { const a = g * Math.PI / 180, b = e * Math.PI / 180, v = [Math.sin(a) * Math.cos(b), Math.sin(b), Math.cos(a) * Math.cos(b)]; return [k, r.out.filter((l) => { const nn = enGlobo(...l.centro).n; return Math.abs(nn.x * v[0] + nn.z * v[2]) > 0 && (nn.x * v[0] + nn.y * v[1] + nn.z * v[2]) > 0.35; }).length]; });
    comprobar(lados.every(([, c]) => c >= 5), `${m}: ${sec}: se ven cargas desde todos lados (${lados.map(([k, c]) => `${k} ${c}`).join(', ')})`);
  }
};

// El electroscopio: los mismos botones, pegados a la esfera y a las hojas, también mientras las hojas se abren
const DE_METAL = `(()=>{ const x=__em3d.extra.vida, C=x.cargas(), a=__em3d, M=a.camera.matrixWorld.clone(), V=()=>a.camera.position.clone(); a.scene.updateMatrixWorld(true); const r={ mas:0, menos:0, esfera:0, separa:-9, sale:0, cara:9 };
  for (const [k,f] of [['mas',C.mas],['menos',C.menos]]) { const P=f.geometry.attributes.position; for (let i=0;i<f.count;i++) { f.getMatrixAt(i,M); M.premultiply(f.matrixWorld); if (V().setFromMatrixScale(M).x<.05) continue; r[k]++;
    const c=V().setFromMatrixPosition(M).sub(V().set(0,C.CY,0)); if (Math.abs(c.length()-C.RE)>.002) continue; r.esfera++;
    for (let v=0;v<P.count;v++) { const u=Math.hypot(P.getX(v),P.getY(v)), d=V().fromBufferAttribute(P,v).applyMatrix4(M).sub(V().set(0,C.CY,0)).length()-C.RE; if (u>.999) r.separa=Math.max(r.separa,d); else { r.sale=Math.max(r.sale,d); if (u<.9) r.cara=Math.min(r.cara,d); } } } }
  return { ...r, angulo:x.angulo(), hojas:x.hojas() }; })()`;
PARTES.electroscopio = async (h) => {
  const { js, ir, esperar, captura, comprobar, clic, mouseFuera, panel, m } = h; await ir('cargas-electroscopio', 900); await panel('oculto');
  for (const [met, corto] of [['Por contacto', 'contacto'], ['Por inducción', 'induccion']]) for (const mat of ['Plástico (−)', 'Vidrio (+)']) {
    await clic('#barra .segb', met, { pausa: 200 }); await clic('#barra .segb', mat, { pausa: 200 }); if (await js(`[...document.querySelectorAll('.capas-caja')].some((e) => e.getClientRects().length > 0)`)) await clic('.capas-b', '', { pausa: 250 }); await clic('.baccion', 'Hacer el experimento', { pausa: 100 }); await mouseFuera(); let separa = -9, sale = 0, cara = 9, abre = 0, n = 0;
    for (let i = 0; i < 45; i++) { const r = await js(DE_METAL); separa = Math.max(separa, r.separa); sale = Math.max(sale, r.sale); cara = Math.min(cara, r.cara); abre = Math.max(abre, r.angulo); n += r.esfera; if (i === 22) await captura(`electroscopio-${corto}-${mat[0] === 'P' ? 'plastico' : 'vidrio'}_${m}`); await esperar(200); if (i > 30 && await js(`__em3d.extra.vida.angulo()`) === abre && await js(`!document.querySelector('.baccion[data-estado="corriendo"]')`)) break; }
    comprobar(n > 200 && separa < 0 && cara > 0.004 && sale < 0.03, `${m}: ${met}, ${mat}: pegadas a la esfera (orilla a ${(-separa).toFixed(4)} bajo el metal; cara entre ${cara.toFixed(4)} y ${sale.toFixed(4)}) y las hojas se abren ${abre}°`);
  }
};

PARTES.temas = async (h) => {
  const { js, ir, mirar, captura, comprobar, m } = h, PONER = (t) => `localStorage.setItem('em3d-ajustes', JSON.stringify({ tema: '${t}' }))`;
  for (const t of ['claro', 'noche', 'pizarra', 'papel', 'contraste', 'daltonismo']) {
    await js(PONER(t)); await h.abrirPagina(); await ir('experimentos-electrica', 900); await h.panel('oculto'); await mirar(await js('__em3d.extra.electrica.centro(0)'), ANGULOS.tres4); await captura(`tema-${t}-${m}`);
  }
  await js(PONER('claro')); await h.abrirPagina(); comprobar(true, `${m}: los 6 temas`);
};
