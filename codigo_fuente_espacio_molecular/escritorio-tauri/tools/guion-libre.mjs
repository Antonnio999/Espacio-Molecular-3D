// Laboratorio libre (1.6.0): la ficha compacta que no mueve la cámara, «Ver ficha completa», «Leer más» y los nombres por enlaces reales.
//
//   LIB=camara,barra,foco,ficha,nombres,lectura,temas node tools/probar-clics.mjs --guion=libre --tamanos=1366x768,390x844 --salida=libre-lote
//   A pedido: LIB=memoria · LIB=capturas
const Q = JSON.stringify, PARTES = {}, A_PEDIDO = ['memoria', 'capturas'], TEMAS = ['claro', 'noche', 'pizarra', 'papel', 'contraste', 'daltonismo'];
export async function correr(h) {
  const pedidas = (process.env.LIB || '').split(',').filter(Boolean), [W, H] = h.tam;
  for (const [n, f] of Object.entries(PARTES)) {
    if (pedidas.length ? !pedidas.includes(n) : A_PEDIDO.includes(n)) continue;
    h.log(`— ${n}`); h.donde(`libre:${n}`); const antes = h.errores.length, u = utiles(h, `${W}x${H}`);
    await f({ ...h, ...u, W, H, cel: W <= 760 || H <= 520 });
    u.bien(h.errores.length === antes, `${n}: sin errores de consola${h.errores.length > antes ? `: ${h.errores.slice(antes).join(' | ')}` : ''}`);
  }
}
const VISTA = `(()=>{const a=__em3d,c=a.camera,d=a.desfase(),r=(v)=>+v.toFixed(4); return JSON.stringify([c.position.toArray().map(r),a.controls.target.toArray().map(r),[d.x,d.y,d.mx,d.my].map(Math.round),c.view&&c.view.enabled?[c.view.offsetX,c.view.offsetY].map(Math.round):0,r(c.fov)])})()`;
function utiles(h, m) {
  const { js, esperar, ir } = h, W = '__em3d.extra.mundoLab';
  return {
    m, bien: (si, que) => h.comprobar(si, `${m}: ${que}`), vista: () => js(VISTA),
    // parte siempre de lo mismo y con la vista ya quieta
    async entrar(armar = '') {
      await js(`(()=>{localStorage.removeItem('em3d-lab');__em3d.extra.labBorrado=true;})()`); await ir('inicio-tarjetas', 300); await ir('libre', 1100);
      if (armar) { await js(`(()=>{const w=${W}; w.limpiar(); const A=(s,...p)=>w.agregarAtomo(s,__em3d.controls.target.clone().add({x:p[0],y:p[1],z:p[2]||0})), U=(i,j,o=1)=>{for(let k=0;k<o;k++)w.enlazar(w.atomos[i],w.atomos[j],{guardar:false,colocar:false})}; ${armar}; for(let g=0;g<200;g++)w.actualizar(1/60); __em3d.encuadrar(w.caja()); })()`); await esperar(1100); }
      await h.mouseFuera(); await esperar(200);
    },
    // un toque de verdad sobre el átomo i, en un punto donde de verdad está el lienzo
    async tocarAtomo(i) {
      const p = await js(`(()=>{const a=__em3d,x=${W}.atomos[${i}],q=x.p.clone().project(a.camera),r=a.renderer.domElement.getBoundingClientRect(),X=r.left+(q.x+1)/2*r.width,Y=r.top+(1-q.y)/2*r.height; return [X,Y,document.elementFromPoint(X,Y)===a.renderer.domElement]})()`);
      if (!p[2]) return false; await h.clicEn(p[0], p[1]); await esperar(900); await h.mouseFuera(); await esperar(250); return true;
    },
    seVe: () => js(`!document.getElementById('ficha').hidden`),
    ficha: () => js(`(()=>{const f=document.getElementById('ficha'); return f.hidden?null:{ h:f.querySelector('h2').innerText.replace(/\\s+/g,' ').trim(), t:f.querySelector('.ficha-cuerpo').innerText.replace(/\\s+/g,' ').trim(), abiertos:f.querySelectorAll('details[open]').length, details:[...f.querySelectorAll('summary')].map(s=>s.textContent), filas:[...f.querySelectorAll('.fl-atomo dt')].map(s=>s.textContent) }})()`),
    async abrir(t) { await js(`[...document.querySelectorAll('#ficha summary')].find(s=>s.textContent===${Q(t)}).scrollIntoView({block:'nearest'})`); await esperar(150); await h.clic('#ficha summary', t, { pausa: 400 }); },
    // el átomo de ese elemento más fácil de tocar: que no lo tape otro ni un recuadro
    cual: (s) => js(`(()=>{const a=__em3d,w=${W},r=a.renderer.domElement.getBoundingClientRect(); return w.atomos.findIndex(x=>{ if(${Q(s)}&&x.s!==${Q(s)}) return false; const q=x.p.clone().project(a.camera),X=r.left+(q.x+1)/2*r.width,Y=r.top+(1-q.y)/2*r.height; return document.elementFromPoint(X,Y)===a.renderer.domElement && !w.atomos.some(y=>y!==x&&y.p.distanceTo(a.camera.position)<x.p.distanceTo(a.camera.position)&&Math.hypot(...['x','y'].map(k=>y.p.clone().project(a.camera)[k]-q[k]))<.05) })})()`),
  };
}

PARTES.camara = async (h) => {
  const { entrar, tocarAtomo, vista, bien, clic, cual, seVe, js, esperar, cel, panel, abrir } = h;
  await entrar(); const v0 = await vista(); let n = 0;
  for (const s of ['O', 'C', 'Na', 'Cl']) { const i = await cual(s); if (i < 0) continue; if (await tocarAtomo(i)) { n++; bien(await seVe(), `tocar ${s} abre su ficha`); bien((await vista()) === v0, `tocar ${s} no mueve la vista`); if (cel) { await clic('#ficha .cerrar', '', { pausa: 500 }); } } }
  bien(n >= 2, `${n} átomos tocados`);
  if (cel) await tocarAtomo(await cual(''));
  for (const t of await js(`[...document.querySelectorAll('#ficha summary')].map(s=>s.textContent)`)) { await abrir(t); bien((await vista()) === v0, `desplegar «${t}» no mueve la vista`); }
  await clic('#ficha .cerrar', '', { pausa: 800 }); bien(!(await seVe()) && (await vista()) === v0, 'cerrar la ficha no mueve la vista');
  if (cel) await clic('#btnInfo', '', { pausa: 900 }); else await clic('.lab-fila button', '¿Qué construí?', { pausa: 900 }); // en el celular (1.7.0) es el botón «Info» bien((await seVe()) && (await vista()) === v0, '«¿Qué construí?» tampoco'); await clic('#ficha .cerrar', '', { pausa: 500 });
  // con «Leer» abierto: en el celular la ficha lo cierra, y la vista igual se queda
  await panel('abierto'); await esperar(1000); const v1 = await vista(), j = await cual('');
  if (j >= 0 && await tocarAtomo(j)) { bien((await vista()) === v1, 'con «Leer» abierto, tocar un átomo no mueve la vista'); await clic('#ficha .cerrar', '', { pausa: 800 }); bien((await vista()) === v1, 'y al cerrar tampoco'); } else h.log('  (con «Leer» abierto no queda un átomo a la vista)');
  // pero la vista sigue respondiendo a lo demás
  await panel(cel ? 'abierto' : 'oculto'); await esperar(900); await panel(cel ? 'oculto' : 'abierto'); await esperar(900);
  await js(`__em3d.encuadrar(__em3d.extra.mundoLab.caja())`); await esperar(1000); bien((await vista()) !== v1, 'centrar la vista sigue funcionando');
  await js(`document.getElementById('btnCentrar').click()`); await esperar(500);
  // en otra sección la ficha sigue haciéndose su lugar, como siempre
  await h.ir('entorno-bio', 1200); bien(!(await js('__em3d.ficha.quieta')), 'fuera del Laboratorio la ficha funciona como antes');
};

/* ---------- la barra rápida: mostrarla y ocultarla con E no mueve la cámara ---------- */
const FINA = `(()=>{const a=__em3d,c=a.camera,d=a.desfase(); return JSON.stringify([c.position.toArray(),c.quaternion.toArray(),a.controls.target.toArray(),[d.x,d.y],c.view&&c.view.enabled?[c.view.offsetX,c.view.offsetY]:0,c.fov])})()`;
PARTES.barra = async (h) => {
  const { entrar, bien, js, esperar, cel, c, tocarAtomo, cual, clic } = h, tecla = async (key, code) => { for (const type of ['keyDown', 'keyUp']) await c.enviar('Input.dispatchKeyEvent', { type, key, code, text: type === 'keyDown' ? key : '', windowsVirtualKeyCode: key.toUpperCase().charCodeAt(0) }); };
  // en el celular (1.7.0) la barra rápida vive en la hoja «Átomos»: E la abre y la cierra. Acostado va al costado y el modelo se corre: al cerrarla vuelve a su lugar
  const seVe = () => js(cel ? `!document.getElementById('hojaAtomos').hidden` : `!document.getElementById('hotbar').hidden`), deLado = cel && h.tam[0] > h.tam[1];
  const lejos = (a, b) => Math.max(...JSON.parse(a).flat().map((v, i) => Math.abs(v - JSON.parse(b).flat()[i])));
  for (const s of cel ? ['libre'] : ['libre', 'enlace-formacion']) {
    if (s === 'libre') await entrar('A("C",-2,0);A("Na",2,0)'); else { await h.ir(s, 1500); }
    await esperar(500); if (!(await seVe())) { await tecla('e', 'KeyE'); await esperar(900); }
    if (deLado) { await tecla('e', 'KeyE'); await esperar(1200); }
    const v0 = await js(FINA), malos = []; let ve = await seVe(), cambios = 0;
    for (let i = 0; i < 7; i++) { await tecla('e', 'KeyE'); let peor = ''; for (const ms of deLado ? [1200] : [30, 120, 350, 400]) { await esperar(ms); const v = await js(FINA); if (deLado ? !(await seVe()) && lejos(v, v0) > 0.02 : v !== v0) peor = v; } const ya = await seVe(); if (ya !== ve) cambios++; ve = ya; if (peor) malos.push(`${i + 1}.ª: ${peor.slice(0, 120)}`); }
    bien(cambios === 7, `${s}: E muestra y oculta la barra (${cambios} de 7)`); bien(!malos.length, `${s}: en ninguna de las 7 la cámara cambió, ni en el último decimal${malos.length ? `: ${malos[0]} (antes ${v0.slice(0, 120)})` : ''}`);
    await h.captura(`barra-${ve ? 'visible' : 'oculta'}_${s}_${h.tam.join('x')}`);
    // con la ficha abierta, igual
    if (s === 'libre' && await tocarAtomo(await cual(''))) { const v1 = await js(FINA); await tecla('e', 'KeyE'); await esperar(700); await tecla('e', 'KeyE'); await esperar(deLado ? 1300 : 700); const v2 = await js(FINA); bien(deLado ? lejos(v2, v0) < 0.02 : v2 === v1 && v1 === v0, 'con la ficha abierta tampoco'); if (!cel) await clic('#ficha .cerrar', '', { pausa: 500 }); }
    await js(`document.getElementById('btnCentrar').click()`); await esperar(900); if (!(await seVe())) await tecla('e', 'KeyE');
  }
};

/* ---------- el recuadro del foco: con el teclado sí, pegado después de un clic no ---------- */
PARTES.foco = async (h) => {
  const { entrar, tocarAtomo, cual, bien, js, esperar, c, abrir, captura, clic, cel, m } = h, tecla = async (key, code, vk) => { for (const type of ['keyDown', 'keyUp']) await c.enviar('Input.dispatchKeyEvent', { type, key, code, text: type === 'keyDown' && key.length === 1 ? key : '', windowsVirtualKeyCode: vk }); await esperar(120); };
  const borde = () => js(`(() => { const e = document.activeElement, s = getComputedStyle(e); return { que: (e.textContent || '').trim().slice(0, 30), tag: e.tagName, ve: s.outlineStyle !== 'none' && parseFloat(s.outlineWidth) >= 2, visible: e.matches(':focus-visible') }; })()`);
  await entrar('A("C",-2,0);A("Na",2,0)'); await tocarAtomo(await cual('C')); await abrir('Ver ficha completa'); let b = await borde();
  bien(b.tag === 'SUMMARY' && !b.ve, 'después del clic, «Ver ficha completa» no tiene borde'); if (!cel) { await tecla('w', 'KeyW', 87); await tecla('d', 'KeyD', 68); await tecla('e', 'KeyE', 69); } b = await borde();
  bien(!b.ve, `ni al mover la vista con W, D o E${b.visible ? ' (el navegador sí quería dibujarlo)' : ''}`); await captura(`clic-sin-borde_${m}`);
  if (cel) return;
  const atras = async () => { for (const type of ['keyDown', 'keyUp']) await c.enviar('Input.dispatchKeyEvent', { type, key: 'Tab', code: 'Tab', windowsVirtualKeyCode: 9, modifiers: 8 }); await esperar(120); };
  await atras(); b = await borde(); bien(b.ve && b.tag !== 'SUMMARY', `con Mayús + Tab, el control anterior sí lo muestra (${b.tag})`); await tecla('Tab', 'Tab', 9); b = await borde(); bien(b.tag === 'SUMMARY' && b.ve, 'y con Tab «Ver ficha completa» se ve enfocada'); await captura(`tab-con-borde_${m}`);
  const abierto = () => js(`document.activeElement.parentElement.open`), a0 = await abierto(); await tecla('Enter', 'Enter', 13); b = await borde(); bien(b.ve, 'Enter la usa sin perder el recuadro'); void a0;
  // tocar otra vez, con el mouse, lo que tenía el foco del teclado: el recuadro se va
  await clic('#ficha summary', 'Ver ficha completa', { pausa: 300 }); b = await borde(); bien(!b.ve, 'un clic encima lo quita'); await tecla('Enter', 'Enter', 13); b = await borde(); bien(b.ve, 'y si después se usa con Enter, vuelve');
  // los demás que se despliegan, en otras partes de la app
  const mal = []; let n = 0;
  for (const s of ['nomenclatura-fabrica', 'enlace-formacion', 'circuitos-casa', 'nomenclatura-estados']) {
    await h.ir(s, 900); await h.panel('abierto'); await esperar(300);
    const cuantos = await js(`[...document.querySelectorAll('summary, [aria-expanded]:not(input)')].filter((e) => e.offsetWidth && !e.disabled && !e.closest('#menu, #barraSup, #marco')).map((e, i) => { e.dataset.pf = i; return i; }).length`);
    for (let i = 0; i < Math.min(8, cuantos); i++) {
      const r = await js(`(() => { const e = document.querySelector('[data-pf="${i}"]'); if (!e || !e.offsetWidth) return null; e.scrollIntoView({ block: 'center' }); const r = e.getBoundingClientRect(), x = r.left + Math.min(30, r.width / 2), y = r.top + r.height / 2, t = document.elementFromPoint(x, y); return t && (t === e || e.contains(t)) ? [x, y, (e.title || e.textContent).trim().slice(0, 24)] : null; })()`);
      if (!r) continue; await h.clicEn(r[0], r[1]); await esperar(150); await tecla('w', 'KeyW', 87); b = await borde(); if (/^(BODY|INPUT)$/.test(b.tag)) continue; n++; // al abrir el menú el foco pasa a su buscador: ahí el recuadro corresponde
      if (b.ve) mal.push(`${s}: ${r[2]}`);
    }
  }
  bien(n > 3 && !mal.length, `${n} controles que se despliegan, tocados con el mouse: ninguno queda con borde${mal.length ? `: ${mal.join(' · ')}` : ''}`);
};

PARTES.ficha = async (h) => {
  const { entrar, tocarAtomo, bien, clic, cual, ficha, js, solapes } = h;
  await entrar('A("C",-2,0);A("Na",2,0)');
  await tocarAtomo(await cual('C')); let f = await ficha();
  bien(f && f.h === 'Carbono C', `título: ${f && f.h}`);
  bien(f.filas.join('|') === 'Número atómico (Z)|Electrones de valencia|Enlaces que suele formar', `a la vista, lo esencial: ${f.filas.join(', ')}`);
  const alt = await js(`['h2','.voz-ir','.cerrar'].map(q=>{const r=document.querySelector('#ficha .ficha-cab '+q).getBoundingClientRect();return [Math.round(r.top+r.height/2),Math.round(r.height)]})`);
  bien(alt.every((y) => Math.abs(y[0] - alt[2][0]) <= 3), `el título, «Escuchar» y la X quedan a la misma altura (${alt.map((y) => y.join('/'))})`);
  bien(f.abiertos === 0 && f.details.join() === 'Ver ficha completa' && !/Masa atómica|Configuración/.test(f.t), 'parte cerrada: la masa, el grupo y el estado no se ven');
  bien(/4 electrones disponibles/.test(f.t), 'dice cuántos electrones le quedan para enlazarse');
  bien(!(await solapes()).length, `sin solapes ${(await solapes()).join(' · ')}`);
  await clic('#ficha summary', 'Ver ficha completa', { pausa: 400 }); f = await ficha();
  bien(['Masa atómica', 'Grupo · período', 'Tipo', 'Estado a 25 °C', 'Configuración', 'Electronegatividad'].every((t) => f.t.includes(t)), 'desplegada: están todos los datos de antes');
  bien(!(await solapes()).length, `desplegada, sin solapes ${(await solapes()).join(' · ')}`);
  await js(`document.querySelector('#ficha summary').focus()`); await h.c.enviar('Input.dispatchKeyEvent', { type: 'keyDown', key: 'Enter', code: 'Enter', windowsVirtualKeyCode: 13, text: '\r' }); await h.c.enviar('Input.dispatchKeyEvent', { type: 'keyUp', key: 'Enter', code: 'Enter', windowsVirtualKeyCode: 13 }); await h.esperar(250);
  bien((await ficha()).abiertos === 0, 'también se pliega con el teclado');
  const chico = await js(`[...document.querySelectorAll('#ficha summary, #ficha button')].filter(e=>{const r=e.getBoundingClientRect();return r.width&&(r.height<24||r.width<24)}).map(e=>e.textContent)`); bien(!chico.length, `controles de 24 px o más ${chico.join()}`);
};

const H6 = 'A("H",-3,1);A("H",-3,-1);A("H",-2,1.4)';
PARTES.nombres = async (h) => {
  const { entrar, tocarAtomo, bien, abrir, cual, ficha, js } = h;
  const casos = [
    ['agua', 'A("O",0,0);A("H",1,0);A("H",-1,0);U(0,1);U(0,2)', 'O', /^Agua H₂?2?O/, /En la vida real/],
    ['dióxido de carbono', 'A("C",0,0);A("O",1.3,0);A("O",-1.3,0);U(0,1,2);U(0,2,2)', 'C', /^Dióxido de carbono/, /En la vida real/],
    ['etanol', `A("C",-1.4,0);A("C",0,0);A("O",1.4,0);${H6};A("H",0,1.2);A("H",0,-1.2);A("H",2.4,.5);U(0,1);U(1,2);U(0,3);U(0,4);U(0,5);U(1,6);U(1,7);U(2,8)`, 'O', /^Etanol/, /En la vida real/],
    ['dimetil éter', `A("C",-1.4,0);A("O",0,0);A("C",1.4,0);${H6};A("H",2.4,1);A("H",2.4,-1);A("H",1.4,1.4);U(0,1);U(1,2);U(0,3);U(0,4);U(0,5);U(2,6);U(2,7);U(2,8)`, 'O', /^Estructura personalizada C2H6O/, /isómero/],
    ['O–C–O a medio armar', 'A("C",0,0);A("O",1.4,0);A("O",-1.4,0);U(0,1);U(0,2)', 'C', /^Molécula a medio armar/, /todavía les falta compartir electrones/],
    ['combinación libre', `A("C",-.8,0);A("C",.8,0);A("Cl",-2,1);A("F",2,1);A("H",-1.6,-1);A("H",-.8,1.2);A("H",1.6,-1);A("H",.8,1.2);U(0,1);U(0,2);U(1,3);U(0,4);U(0,5);U(1,6);U(1,7)`, 'Cl', /^Estructura personalizada C2H4ClF/, /sin una ficha en la app/],
  ];
  for (const [n, armar, s, titulo, texto] of casos) {
    await entrar(armar); const i = await cual(s); if (!(await tocarAtomo(i))) { bien(false, `${n}: no se pudo tocar`); continue; }
    if ((await js(`[...document.querySelectorAll('#ficha summary')].some(s=>s.textContent==='Leer más')`))) await abrir('Leer más');
    const f = await ficha(), k = (f ? f.h : '').replace(/[₀-₉]/g, (c) => '₀₁₂₃₄₅₆₇₈₉'.indexOf(c));
    bien(!!f && titulo.test(k), `${n}: ${f && f.h}`); bien(!!f && texto.test(f.t), `${n}: ${f && f.t.slice(0, 90)}…`);
    if (/personalizada|medio armar/.test(k)) bien(!/En la vida real/.test(f.t), `${n}: no se le pone la descripción de otra sustancia`);
  }
};

const CABE = `(()=>{const F=document.getElementById('ficha'),R=F.getBoundingClientRect(),mal=[]; for(const e of F.querySelectorAll('*')){const r=e.getBoundingClientRect(); if(!r.width||![...e.childNodes].some(n=>n.nodeType===3&&n.data.trim())) continue; if(r.right>R.right+1||r.left<R.left-1||(e.scrollWidth>e.clientWidth+1&&e.clientWidth&&getComputedStyle(e).display!=='inline')) mal.push(e.textContent.trim().slice(0,30)); const s=parseFloat(getComputedStyle(e).fontSize); if(s<11.9&&!e.closest('sub,sup')) mal.push('letra de '+s+' px: '+e.textContent.trim().slice(0,20)); } if(R.left<-1||R.right>innerWidth+1||R.top<-1||R.bottom>innerHeight+1) mal.push('fuera de la pantalla'); return mal})()`;
PARTES.lectura = async (h) => {
  const { js, entrar, tocarAtomo, bien, cual, abrir, abrirPagina, solapes } = h;
  for (const [n, a] of [['Atkinson y más espacio', { lectura: 'espacio' }], ['Letra grande', { lectura: 'grande' }]]) {
    await js(`localStorage.setItem('em3d-accesibilidad', JSON.stringify(${Q(a)}))`); await abrirPagina();
    await entrar('A("O",0,0);A("H",1,0);A("H",-1,0);U(0,1);U(0,2)'); await tocarAtomo(await cual('O'));
    for (const t of ['Leer más', 'Ver ficha completa']) await abrir(t);
    const mal = await js(CABE); bien(!mal.length, `${n}: nada cortado ${mal.join(' · ')}`); const s = await solapes(); bien(!s.length, `${n}: sin solapes ${s.join(' · ')}`);
  }
  await js(`localStorage.removeItem('em3d-accesibilidad')`); await abrirPagina();
};
const CONTRASTE = `(()=>{const lz=document.createElement('canvas');lz.width=lz.height=1;const x=lz.getContext('2d',{willReadFrequently:true}),rgb=(c)=>{x.clearRect(0,0,1,1);x.fillStyle=c;x.fillRect(0,0,1,1);const d=x.getImageData(0,0,1,1).data;return[d[0],d[1],d[2],d[3]/255]},lum=(c)=>{const[r,g,b]=c.map(v=>{v/=255;return v<=.03928?v/12.92:((v+.055)/1.055)**2.4});return .2126*r+.7152*g+.0722*b},fondo=(e)=>{const p=[];for(;e;e=e.parentElement){const c=rgb(getComputedStyle(e).backgroundColor);if(c[3]>0){p.push(c);if(c[3]>.995)break}}let f=[255,255,255];for(const c of p.reverse())f=f.map((v,i)=>v*(1-c[3])+c[i]*c[3]);return f};
  let peor=99;const mal=[];for(const e of document.querySelectorAll('#ficha *')){if(!e.getClientRects().length||![...e.childNodes].some(n=>n.nodeType===3&&n.data.trim()))continue;const f=fondo(e),t=rgb(getComputedStyle(e).color).slice(0,3),[p,q]=[lum(t),lum(f)].sort((a,b)=>b-a),k=(p+.05)/(q+.05);const g=parseFloat(getComputedStyle(e).fontSize)>=18.7&&+getComputedStyle(e).fontWeight>=700;if(g){if(k<3)mal.push(k.toFixed(2)+' '+e.textContent.trim());continue}peor=Math.min(peor,k);if(k<4.5)mal.push(k.toFixed(2)+' '+e.textContent.trim().slice(0,24))}return{peor:+peor.toFixed(2),mal}})()`;
PARTES.temas = async (h) => {
  const { js, entrar, tocarAtomo, bien, cual, clic, abrirPagina } = h;
  for (const t of TEMAS) {
    await js(`localStorage.setItem('em3d-ajustes', JSON.stringify({ tema: '${t}' }))`); await abrirPagina();
    let peor = 99; const mal = [];
    for (const s of ['O', 'C', 'Na']) { await entrar(`A("${s}",0,0);A("H",1.2,0);U(0,1)`); await tocarAtomo(await cual(s)); for (const q of ['Leer más', 'Ver ficha completa']) await js(`[...document.querySelectorAll('#ficha summary')].find(s=>s.textContent===${Q(q)})?.click()`); await h.esperar(200); const c = await js(CONTRASTE); peor = Math.min(peor, c.peor); mal.push(...c.mal); }
    bien(!mal.length, `tema ${t}: contraste de la ficha ${peor}:1 ${mal.join(' · ')}`);
  }
  await js(`localStorage.removeItem('em3d-ajustes')`); await abrirPagina();
};
PARTES.memoria = async (h) => {
  const { js, entrar, bien } = h; await entrar();
  const cuenta = () => js(`(()=>{const m=__em3d.renderer.info.memory; return [m.geometries,m.textures,document.querySelectorAll('*').length]})()`), vuelta = (n) => js(`(async()=>{const w=__em3d.extra.mundoLab; for(let i=0;i<${n};i++){ for(const a of w.atomos.slice(0,6)){ w.seleccionar(a); __em3d.interaccion.alSeleccionar(a); document.querySelectorAll('#ficha details').forEach(d=>{d.open=true}); await new Promise(r=>requestAnimationFrame(r)); } __em3d.ficha.ocultar(); } })()`);
  await vuelta(3); const a = await cuenta(); await vuelta(30); const b = await cuenta(); bien(b.every((v, i) => v <= a[i] + 2), `180 fichas abiertas y cerradas: ${a} → ${b}`);
};
PARTES.capturas = async (h) => {
  const { entrar, tocarAtomo, cual, captura, abrir, m } = h;
  await entrar(); await tocarAtomo(await cual('O')); await captura(`libre-ficha-compacta-${m}`);
  await abrir('Leer más'); await abrir('Ver ficha completa'); await captura(`libre-ficha-desplegada-${m}`);
};
