// Salir antes de tiempo (1.7.0): lo que queda «para un momento después» no puede preparar una escena que ya no está. Se empieza un desafío, o se manda
// una molécula al laboratorio, y se sale al tiro: sin errores, sin volver solo y con la sección a la que se llegó intacta. Y sin salir, funciona igual.
//
// Y en el celular (1.7.0): al abrir una hoja con su botón, un aviso pasajero no la deja corrida: antes se borraba a los 5 s y la hoja bajaba 60 px
// justo cuando se estaba leyendo o tocando. Los avisos de alerta sí se quedan.
// Y con todo quieto, una escena con líneas guía en sus letreros descansa: 0 cuadros. Antes seguía dibujando para siempre.
//
//   node tools/probar-clics.mjs --guion=salir --tamanos=1366x768,390x844,844x390 --salida=salir
const Y = (q) => `(()=>{ const e = document.querySelector('${q}'); if (!e || !e.checkVisibility()) return null; const r = e.getBoundingClientRect(); return [Math.round(r.top), Math.round(r.bottom)]; })()`;
export async function correr(h) {
  const { js, esperar, errores, clic } = h, [W, H] = h.tam, m = `${W}x${H}`, bien = (v, t) => h.comprobar(v, `${m}: ${t}`), donde = () => js(`__em3d.modoId`);
  await js(`window.__tarde = []; window.addEventListener('error', (e) => { if (!/^ResizeObserver loop/.test(e.message)) window.__tarde.push(e.message); }); /* esa es una nota del navegador, no un error */ window.addEventListener('unhandledrejection', (e) => window.__tarde.push(String(e.reason)))`);
  const limpio = async (que) => { await esperar(450); const e = await js('window.__tarde.splice(0)'), c = errores.splice(0); bien(!e.length && !c.length, `${que}: sin errores ${[...e, ...c].join(' | ').slice(0, 300)}`); };
  const empieza = (id) => js(`(async () => { __em3d.irModo('desafios'); await new Promise((r) => setTimeout(r, 400)); const b = [...document.querySelectorAll('button')].find((x) => x.textContent.includes(${JSON.stringify(id)})); if (!b) return false; b.click(); return true; })()`);
  for (const t of ['combustión del metano', 'síntesis del amoníaco', 'Balancee la fotosíntesis']) {
    bien(await empieza(t), `está el desafío «${t}»`); await js(`__em3d.irModo('materia', 'estados')`); await limpio(`empezar «${t}» y salir al tiro`); bien((await donde()) === 'materia', 'y se queda donde la persona fue');
  }
  bien(await empieza('combustión del metano'), 'sin salir, el desafío parte'); await esperar(700); bien((await donde()) === 'reacciones' && await js(`__em3d.modoActivo.estado().reac.id`) === 'metano', 'y queda preparado con su reacción'); await limpio('el desafío normal');
  // como lo hacen la tabla periódica, el buscador y el entorno: dejan dicho qué poner al llegar al laboratorio
  const mandar = `__em3d.extra.irA = (mundo) => { window.__puso = mundo.atomos.length; }; window.__puso = null; __em3d.irModo('libre')`;
  await js(`${mandar}; __em3d.irModo('materia', 'estados')`); await limpio('mandar algo al laboratorio y salir al tiro'); bien((await js('window.__puso')) === null, 'no se pone nada donde ya no hay laboratorio');
  await js(mandar); await esperar(500); bien((await js('window.__puso')) !== null, 'sin salir, llega al laboratorio'); await limpio('el laboratorio normal');
  await js(`__em3d.calma(true)`);
  for (const [modo, sub] of [['modelos', 'cuatro'], ['experimentos', 'calor'], ['generacion', 'matriz']]) {
    await js(`__em3d.irModo('${modo}', '${sub}')`); await esperar(4500); const lee = () => js('__em3d.renderer.info.render.frame'), a = await lee(); await esperar(1500); const d = (await lee()) - a;
    bien(d === 0, `${modo}/${sub}: quieta, con ${await js('__em3d.letreros.guias')} líneas guía, no dibuja (${d} cuadros en 1,5 s)`);
  }
  await js(`__em3d.calma(false)`); await limpio('tres escenas quietas');
  if (!(await js('__em3d.compacto()'))) return;
  for (const [modo, sub, boton, hoja] of [['experimentos', 'llama', '#btnVolver', '#panel'], ['cotidianas', 'combustion', '#btnAtomos', '#hojaAtomos'], ['cotidianas', 'combustion', '#btnHoja', '.panel-der:not(.oculto)'], ['enlace', 'formacion', '#btnHoja', '.panel-der:not(.oculto)'], ['libre', '', '#btnAtomos', '#hojaAtomos']]) {
    await js(`__em3d.irModo('${modo}', ${sub ? `'${sub}'` : 'undefined'})`); await esperar(700); const de = `${modo}/${sub} ${boton}`;
    if (!(await js(`(()=>{ const b = document.querySelector('${boton}'); return !!b && b.checkVisibility() && !b.disabled; })()`))) { bien(false, `${de}: su botón está a la vista`); continue; }
    const abrir = async (nivel) => { await js(`__em3d.anuncio.aviso('Aviso de prueba', '${nivel}', 1500)`); await esperar(200); await clic(boton); await esperar(450); return js(Y(hoja)); };
    const a = await abrir('info'); await esperar(1500); const b = await js(Y(hoja));
    bien(a && b && a.every((v, i) => Math.abs(v - b[i]) <= 2), `${de}: la hoja no se corre cuando se borra un aviso (${a} → ${b})`); await js('__em3d.cerrarHojas()'); await esperar(200);
    if (!sub.startsWith('combustion') || boton !== '#btnHoja') { await abrir('alerta'); bien(await js(`(()=>{ const a = document.getElementById('anuncio'); return a.checkVisibility() && a.textContent.includes('Aviso de prueba'); })()`), `${de}: un aviso de alerta sigue a la vista`); } /* «Retos» los quita todos a propósito */ await js('__em3d.anuncio.quitarAviso(), __em3d.cerrarHojas()'); await esperar(200);
  }
  await limpio('abrir hojas con avisos');
}
