// Fuerzas eléctricas (1.6.0): la carga se conserva, los papelitos suben y bajan sin repetirse solos, los globos se balancean hasta parar y el campo
// eléctrico se dibuja con sus flechas de + a −. Con clics reales.
//
//   ELE=consigna,papelitos,globos,lana,campo,quieto node tools/probar-clics.mjs --guion=electrica --tamanos=1366x768,390x844 --salida=ele
//   A pedido: ELE=capturas (los cuatro experimentos, con y sin campo) · ELE=temas (el campo en las 6 paletas)
const CAPAS = `[...document.querySelectorAll('.capas-caja')].some((e) => e.getClientRects().length > 0)`;
const PARTES = {}, A_PEDIDO = ['capturas', 'temas'], X = '__em3d.extra.electrica';

export async function correr(h) {
  const pedidas = (process.env.ELE || '').split(',').filter(Boolean), [W, H] = h.tam;
  for (const [n, f] of Object.entries(PARTES)) {
    if (pedidas.length ? !pedidas.includes(n) : A_PEDIDO.includes(n)) continue;
    h.log(`— ${n}`); h.donde(`electrica:${n}`); const antes = h.errores.length, m = `${W}x${H}`;
    h.cierraCapas = async () => { if (await h.js(CAPAS)) await h.clic('.capas-b', '', { pausa: 250 }); }; // en celular el interruptor vive en «Capas»
    await f({ ...h, W, H, m, bien: (v, t) => h.comprobar(v, `${m}: ${t}`), ...utiles(h) });
    h.comprobar(h.errores.length === antes, `${m}: ${n}: sin errores de consola${h.errores.length > antes ? `: ${h.errores.slice(antes).join(' | ')}` : ''}`);
  }
}
function utiles(h) {
  const { js, clic, esperar, c } = h;
  return {
    raton: (type, x, y, extra = {}) => c.enviar('Input.dispatchMouseEvent', { type, x, y, ...extra }),
    enPantalla: (x, y, z = 0) => js(`(()=>{const a=__em3d, q=a.camera.position.clone().set(${x},${y},${z}).project(a.camera), r=a.renderer.domElement.getBoundingClientRect(); return [r.left+(q.x+1)/2*r.width, r.top+(1-q.y)/2*r.height];})()`),
    entrar: async () => { await js(`__em3d.irModo('materia','estados')`); await esperar(300); await h.ir('experimentos-electrica', 900); await h.panel('oculto'); },
    modo: (n) => clic('#barra .segb', n, { pausa: 500 }),
    boton: async (n, pausa = 100) => { const si = await clic('#barra .btn', n, { pausa }); await h.cierraCapas(); return si; },
    campo: async () => { await clic('.interr', 'Ver campo eléctrico', { pausa: 500 }); await h.cierraCapas(); },
    hasta: async (que, tope = 6000) => { const t0 = Date.now(); while (Date.now() - t0 < tope) { if (await js(que)) return true; await esperar(80); } return false; },
  };
}

PARTES.capturas = async (h) => {
  const { entrar, modo, boton, campo, captura, esperar, mouseFuera, m } = h, nom = process.env.ELE_NOMBRE || 'escena';
  await entrar(); await boton('Frotar', 1300); await mouseFuera(); await captura(`${nom}-frotar-1-frotando_${m}`); await esperar(2600); await captura(`${nom}-frotar-2-cargado_${m}`); await campo(); await mouseFuera(); await captura(`${nom}-frotar-3-campo_${m}`);
  await modo('Papelitos'); await esperar(500); await mouseFuera(); await captura(`${nom}-papelitos-1-lejos_${m}`); await boton('Atraer los papelitos', 1600); await mouseFuera(); await captura(`${nom}-papelitos-2-subiendo_${m}`); await esperar(1800); await captura(`${nom}-papelitos-3-pegados_${m}`);
  await modo('Dos globos'); await esperar(1800); await mouseFuera(); await captura(`${nom}-globos-campo_${m}`); await campo(); await mouseFuera(); await captura(`${nom}-globos-sin-campo_${m}`); await campo();
  await modo('Globo y lana'); await esperar(150); await captura(`${nom}-lana-campo_${m}`); await esperar(2500); await captura(`${nom}-lana-juntos_${m}`);
  await boton('Descargar', 2500); await modo('Dos globos'); await boton('Frotar los dos globos', 1300); await captura(`${nom}-globos-frotando_${m}`); await modo('Globo y lana'); await boton('Descargar', 600); await boton('Frotar', 1200); await captura(`${nom}-lana-frotando_${m}`);
};

// Qué hay que hacer va fijo arriba; «Globo» acompaña al globo, y la cuenta de electrones no se mueve ni se apaga mientras se frota o se arrastra
PARTES.consigna = async (h) => {
  const { entrar, modo, boton, bien, js, esperar, raton, enPantalla } = h;
  const mira = () => js(`(()=>{ const a = __em3d, c = document.querySelector('#arribaCentro .consigna'), r = c && c.getBoundingClientRect(), S = []; a.scene.updateMatrixWorld();
    a.scene.traverseVisible((o) => { if (o.isSprite && o.userData.letrero && /Globo|Frotar/.test(o.userData.dice || '')) { const p = o.getWorldPosition(new a.THREE.Vector3()); S.push({ t: o.userData.dice, x: +p.x.toFixed(2), y: +p.y.toFixed(2), o: +o.material.opacity.toFixed(2) }); } });
    return { texto: c ? c.textContent : '', caja: r ? [r.left, r.top, r.width, r.height].map(Math.round).join() : '', q: S.find((s) => s.t.startsWith('Globo:')), nom: S.find((s) => s.t === 'Globo'), otros: S.filter((s) => /Frotar/.test(s.t)).length, y: ${X}.centro(0)[1], xg: ${X}.centro(0)[0] }; })()`);
  const revisar = (L, que) => {
    bien(L.every((e) => e.caja && e.caja === L[0].caja && e.texto === L[0].texto), `${que}: la consigna «${L[0].texto}» no se mueve ni cambia`);
    bien(L.every((e) => e.q && e.q.x === L[0].q.x && e.q.y === L[0].q.y && e.q.o > 0.9), `${que}: la cuenta queda en su lugar y a la vista (${[...new Set(L.map((e) => e.q ? e.q.t.replace(/\D*(\d+).*/, '$1') + '/' + e.q.o : 'no está'))].join(' ')})`);
    bien(L.every((e) => e.nom && Math.abs(e.nom.x - e.xg) < 0.02 && e.nom.o > 0.9), `${que}: «Globo» sigue sobre el globo`); bien(L.every((e) => !e.otros), `${que}: la consigna no está además en la escena`);
  };
  await entrar(); await esperar(400); bien((await mira()).texto === 'Frotar el globo con la lana', 'consigna de «Frotar»');
  await boton('Frotar', 50); const A = []; for (let i = 0; i < 14; i++) { A.push(await mira()); await esperar(180); } revisar(A, 'frotando'); bien(new Set(A.map((e) => e.q && e.q.t)).size >= 4, 'la cuenta sube de a uno');
  await boton('Descargar', 1200); const [x, y] = await enPantalla(0, 1.9, 0); await raton('mouseMoved', x, y); await raton('mousePressed', x, y, { button: 'left', buttons: 1, clickCount: 1 });
  const B = []; for (let i = 0; i < 16; i++) { await raton('mouseMoved', x + Math.sin(i * 1.2) * 45, y + Math.min(i, 6) * 22, { button: 'left', buttons: 1 }); await esperar(90); B.push(await mira()); } await raton('mouseReleased', x, y, { button: 'left', clickCount: 1 }); revisar(B, 'arrastrando');
  for (const [n, t] of [['Papelitos', 'Un globo cargado atrae papelitos'], ['Dos globos', 'Dos globos con la misma carga'], ['Globo y lana', 'Globo (−) y lana (+)']]) { await modo(n); bien((await mira()).texto === t, `${n}: su propia consigna`); }
  await js(`__em3d.irModo('materia','estados')`); await esperar(400); bien(await js(`!document.querySelector('.consigna')`), 'al salir de la sección, la consigna se va');
};

// La carga pasa de la lana al globo, se conserva al cambiar de experimento, y los papelitos solo se mueven cuando se pide
PARTES.papelitos = async (h) => {
  const { entrar, modo, boton, bien, js, esperar, hasta, captura, m } = h, estados = () => js(`${X}.estados()`), cuenta = (e, q) => e.filter((x) => x === q).length;
  await entrar(); await modo('Papelitos'); bien(await js(`${X}.carga()`) === 0, 'parte neutro');
  await boton('Acercar sin frotar', 2200); bien(cuenta(await estados(), 'mesa') === 16, 'neutro y cerca: ningún papelito se mueve');
  await boton('Frotar y acercar', 300); bien(await hasta(`${X}.carga() === -6`, 5000), 'frotado con la lana, queda con 6 electrones de más');
  bien(await hasta(`${X}.papeles() >= 10`, 6000), `al volver los atrae (${await js(`${X}.papeles()`)})`); await hasta(`!${X}.estados().some((x) => x === 'sube' || x === 'cae')`, 5000); let e = await estados(); bien(cuenta(e, 'sube') + cuenta(e, 'cae') === 0 && cuenta(e, 'pegado') >= 10, `quedan pegados y quietos (${cuenta(e, 'pegado')})`);
  const n0 = cuenta(e, 'pegado'); await captura(`papelitos-pegados_${m}`);
  // al soltarlos caen una vez y se quedan en la mesa: antes volvían a subir solos, sin parar
  await boton('Soltar los papelitos', 0); const vistos = new Set(); let subio = false;
  for (let i = 0; i < 60; i++) { (await estados()).forEach((x) => { vistos.add(x); if (x === 'sube') subio = true; }); await esperar(100); }
  e = await estados(); bien(vistos.has('cae') && !subio && cuenta(e, 'mesa') === 16, `soltados: caen y en 6 segundos ninguno vuelve a subir (${cuenta(e, 'mesa')} en la mesa)`);
  bien(await js(`${X}.carga()`) === -6 && (await js(`${X}.centro(0)[1]`)) > 1, 'el globo sube y conserva su carga'); await captura(`papelitos-soltados_${m}`);
  bien(await hasta(`!${X}.vive()`, 4000), 'y la escena queda en reposo');
  await boton('Atraer los papelitos', 1200); await hasta(`${X}.papeles() >= 10 && !${X}.estados().some((x) => x === 'sube' || x === 'cae')`, 6000); e = await estados();
  bien(cuenta(e, 'pegado') >= 10 && cuenta(e, 'sube') + cuenta(e, 'cae') === 0, `se pueden atraer otra vez, cuando se quiera (antes ${n0}, ahora ${cuenta(e, 'pegado')}: depende de dónde cayó cada uno)`);
  // la carga heredada: al pasar a otro experimento y volver sigue ahí, y el texto lo dice
  await modo('Dos globos'); bien(await js(`${X}.carga()`) === -6, 'al cambiar de experimento conserva la carga'); await modo('Papelitos'); bien(/ya tiene carga −6/.test(await js(`document.getElementById('panel').textContent`)) && cuenta(await estados(), 'mesa') === 16, 'al volver, el globo espera arriba y se dice de dónde viene su carga');
  bien(/Globo: −6 · Lana: \+6\. La suma sigue siendo 0/.test(await js(`document.getElementById('panel').textContent`)), 'la cuenta de la carga está a la vista en «Leer»');
  await boton('Atraer los papelitos', 2600); await boton('Descargar', 0); await esperar(2500); e = await estados(); bien(await js(`${X}.carga()`) === 0 && cuenta(e, 'mesa') === 16, 'al descargarlo, los suelta');
};

// Dos globos: se separan, se balancean y paran solos; al acercarlos con la mano y soltarlos responden sin quedar clavados
PARTES.globos = async (h) => {
  const { entrar, modo, boton, bien, js, esperar, hasta, enPantalla, raton, m, captura } = h;
  await entrar(); await modo('Dos globos'); bien(await hasta(`!${X}.vive()`, 8000), 'neutros, cuelgan juntos y quietos');
  // un registro dentro de la página, cuadro a cuadro: dónde va cada globo
  const seguir = (ms) => js(`new Promise((s)=>{ const L=[], t0=performance.now(), f=()=>{ L.push([performance.now()-t0, ${X}.centro(0)[0], ${X}.centro(1)[0], ${X}.rapidez(), ${X}.aire()]); performance.now()-t0<${ms} ? requestAnimationFrame(f) : s(L); }; f(); })`, true);
  const leer = (L) => { let sube = 0, ult = L[0][2]; const topes = []; let parada = 0, larga = 0; for (const [t, , b, v] of L) { const s = Math.abs(b - ult) > 1e-4 ? Math.sign(b - ult) : 0; if (s && sube && s !== sube) topes.push(+ult.toFixed(2)); if (s) sube = s; ult = b; if (v < 0.004) { if (!parada) parada = t; larga = Math.max(larga, t - parada); } else parada = 0; } return { topes, larga, aire: Math.min(...L.map((x) => x[4])), par: Math.max(...L.map((x) => Math.abs(x[1] + x[2]))) }; };
  await boton('Frotar los dos globos', 0); bien(await hasta(`${X}.carga() === -6`, 5000), 'la lana los frota por abajo: cada uno queda con −6');
  let r = leer(await seguir(9000)); bien(r.topes.length >= 3, `se separan y se balancean (${r.topes.slice(0, 6).join(' → ')})`); bien(r.larga < 250, `sin quedar clavados a mitad de camino (la pausa más larga, ${Math.round(r.larga)} ms)`); bien(r.aire >= -1e-6, 'nunca se atraviesan'); bien(r.par < 0.05, 'los dos por igual');
  await captura(`globos-separados_${m}`);
  // la mano lleva el rojo contra el azul y lo suelta
  const [x, y] = await enPantalla(...await js(`${X}.centro(0)`)), [x2, y2] = await enPantalla(...await js(`${X}.centro(1)`));
  await raton('mouseMoved', x, y); await raton('mousePressed', x, y, { button: 'left', clickCount: 1 }); for (let i = 1; i <= 16; i++) { await raton('mouseMoved', x + (x2 - x) * 0.55 * i / 16, y + (y2 - y) * i / 16, { button: 'left', buttons: 1 }); await esperar(30); }
  const b1 = (await js(`${X}.centro(1)`))[0]; bien(await js(`${X}.tomado()`), 'el globo se toma con el mouse'); await captura(`globos-acercando_${m}`);
  await raton('mouseReleased', x + (x2 - x) * 0.55, y2, { button: 'left', clickCount: 1 }); r = leer(await seguir(7000)); bien(r.topes.length >= 2 && r.larga < 250, `al soltarlo vuelve balanceándose (${r.topes.slice(0, 5).join(' → ')}; el azul estaba en ${b1.toFixed(2)})`); bien(r.aire >= -1e-6, 'sin atravesarse');
  await boton('Descargar', 0); r = leer(await seguir(6000)); bien(r.topes.length >= 2, `al descargarlos caen, chocan y rebotan suave (${r.topes.slice(0, 6).join(' → ')})`); bien(await hasta(`!${X}.vive()`, 20000), 'y terminan en reposo'); await esperar(1500);
  const f = () => js('__em3d.renderer.info.render.frame'), f0 = await f(); await esperar(1500); const dibuja = (await f()) - f0; bien(dibuja === 0, `quietos, la app descansa (${dibuja} cuadros en 1,5 s)`);
};

PARTES.lana = async (h) => {
  const { entrar, modo, boton, bien, js, hasta, esperar } = h; await entrar(); await modo('Globo y lana'); await boton('Frotar', 0);
  let toca = false, lejos = 9, hondo = 0; for (let i = 0; i < 45; i++) { const [c, a] = await js(`[${X}.centro(0), ${X}.aire()]`); if (c[0] > 2.9) toca = true; if (toca) lejos = Math.min(lejos, c[0]); if (a < -1e-6) hondo = Math.min(hondo, a); await esperar(90); if (i > 40 && lejos < 1) break; }
  bien(hondo === 0, `no se mete en la lana (${hondo.toFixed(4)})`); bien(toca, 'el globo va hasta la lana y se frota contra ella'); bien(await js(`${X}.carga()`) === -6, 'pasan 6 electrones'); bien(lejos < 1.5, `la mano lo aleja (${lejos.toFixed(2)}) y lo suelta`);
  bien(await hasta(`${X}.centro(0)[0] > 2.6`, 6000), 'y la lana lo atrae: vuelve solo'); bien(await hasta(`!${X}.vive()`, 20000), 'queda en reposo junto a ella');
};

// El interruptor: apagado al entrar, dibuja líneas con flechas de + a − y no deja nada en la memoria
PARTES.campo = async (h) => {
  const { entrar, modo, boton, campo, bien, js, esperar, hasta, captura, m } = h, info = () => js(`(()=>{ const c=${X}.campo(), i=__em3d.renderer.info; return { lineas:c.lineas, flechas:c.flechas, geo:i.memory.geometries, tex:i.memory.textures, prog:i.programs.length, tri:i.render.triangles, llam:i.render.calls }; })()`);
  await entrar(); bien((await js(`document.querySelectorAll('.interr').length && [...document.querySelectorAll('.interr')].find((b)=>/campo eléctrico/.test(b.textContent)).getAttribute('aria-pressed')`)) === 'false' && (await info()).lineas === 0, 'viene apagado');
  await campo(); bien((await info()).lineas === 0 && /Sin carga de más no hay campo/.test(await js(`document.getElementById('panel').textContent`)), 'con el globo neutro no dibuja nada y dice por qué');
  await boton('Frotar', 3600); let i = await info(); bien(i.lineas >= 20 && i.flechas >= 15, `al frotar aparecen ${i.lineas} líneas con ${i.flechas} flechas`);
  const orden = () => js(`(()=>{ const L=${X}.campo().L, c=${X}.centro(0), g=${X}.modo()==='globos'?${X}.centro(1):null, d=(p,k,q)=>Math.hypot(p[k]-q[0],p[k+1]-q[1],p[k+2]-q[2]); return L.map((l)=>{ const n=l.p.length-3; return { llega: Math.min(d(l.p,n,c), g?d(l.p,n,g):9), cruza: g ? (()=>{ let a=0,b=0; for (let k=0;k<l.p.length;k+=3) { if (l.p[k]<-1e-3) a=1; if (l.p[k]>1e-3) b=1; } return a&&b; })() : false, sale: l.sale }; }); })()`);
  let o = await orden(); bien(o.every((l) => l.llega < 1.1), 'todas terminan en el globo negativo: las flechas van de + a −'); bien(o.filter((l) => l.sale > 0).length >= 8, `${o.filter((l) => l.sale > 0).length} salen de la lana positiva`);
  for (const [n, k] of [['Papelitos', 20], ['Dos globos', 40], ['Globo y lana', 20]]) { await modo(n); await esperar(1200); i = await info(); bien(i.lineas >= k && i.lineas <= 52, `${n}: ${i.lineas} líneas · ${i.tri} triángulos en ${i.llam} llamadas`); bien(i.tri < 60000, `${n}: dentro del presupuesto de 60.000 triángulos`); o = await orden(); if (n === 'Dos globos') bien(o.every((l) => !l.cruza && l.sale < 0), 'Dos globos: ninguna une los dos ni pasa al otro lado: se apartan'); }
  await captura(`campo-lana_${m}`);
  // encender y apagar muchas veces, y cambiar de experimento: la memoria no crece
  await campo(); await esperar(500); bien((await info()).lineas === 0, 'al apagarlo desaparece'); const antes = await info();
  for (let k = 0; k < 6; k++) { await js(`[...document.querySelectorAll('.interr')].find((b)=>/campo eléctrico/.test(b.textContent)).click()`); await esperar(160); } for (const n of ['Frotar', 'Papelitos', 'Dos globos', 'Globo y lana']) await modo(n); await esperar(500); const despues = await info();
  bien(despues.geo <= antes.geo && despues.tex <= antes.tex + 4 && despues.prog === antes.prog, `0 fugas: geometrías ${antes.geo} → ${despues.geo}, texturas ${antes.tex} → ${despues.tex}, programas ${antes.prog} → ${despues.prog}`);
};

// Con «Todo quieto» lo que se echó a andar termina: antes el péndulo quedaba clavado en el aire a los 2,5 segundos
PARTES.quieto = async (h) => {
  const { entrar, modo, boton, bien, js, hasta } = h;
  await js(`localStorage.setItem('em3d-accesibilidad', JSON.stringify({ v: 1, mov: 'quieto' }))`); await h.abrirPagina(); await entrar();
  bien((await js(`document.documentElement.dataset.mov`)) === '0', 'la app parte en «Todo quieto»'); await modo('Dos globos'); await boton('Frotar los dos globos', 0);
  bien(await hasta(`${X}.carga() === -6`, 6000), 'el frotado termina'); bien(await hasta(`!${X}.vive()`, 12000), 'y los globos paran solos'); const [a, b] = await js(`[${X}.centro(0)[0], ${X}.centro(1)[0]]`); bien(b - a > 5 && Math.abs(a + b) < 0.05, `separados y parejos, no a medio camino (${(b - a).toFixed(2)})`);
  await js(`localStorage.removeItem('em3d-accesibilidad')`); await h.abrirPagina();
};

PARTES.temas = async (h) => {
  const { js, entrar, modo, boton, campo, esperar, captura, bien, m } = h;
  for (const t of ['claro', 'noche', 'pizarra', 'papel', 'contraste', 'daltonismo']) {
    await js(`localStorage.setItem('em3d-ajustes', JSON.stringify({ tema: '${t}' }))`); await h.abrirPagina(); await entrar(); await boton('Frotar', 3300); await campo(); await modo('Dos globos'); await esperar(1500); await h.mouseFuera(); await captura(`campo-tema-${t}_${m}`);
  }
  await js(`localStorage.removeItem('em3d-ajustes')`); await h.abrirPagina(); bien(true, 'los 6 temas');
};
