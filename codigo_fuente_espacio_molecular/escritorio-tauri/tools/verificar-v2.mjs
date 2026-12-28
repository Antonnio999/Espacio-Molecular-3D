// Verificación de la expansión v2.0 sobre el archivo suelto, SIN abrir ventanas (Edge sin pantalla):
// recorre todas las secciones y la pantalla de inicio, anota todo error de consola, revisa que los controles no se
// solapen con el panel abierto, plegado y oculto ni en el Modo docente, y saca capturas. También busca botones cortados o fuera
// de la vista, contenido que no se alcanza deslizando y cajas aplastadas (en las secciones y en las ventanas), y mide
// cuánto espacio recibe el modelo. Un letrero apagado por lejano al entrar a una sección también es una falla.
//
// Termina mal (código 1) si hay errores de consola o cualquier falla que no esté en tools/fallas-conocidas.json.
//
//   node tools/verificar-v2.mjs                  (antes: node ../tools/build.mjs)
//   node tools/verificar-v2.mjs --salida=fase1-v2 --solo=modelos-cuatro --guion=cuatro
//   --paneles=abierto                            (solo un estado: abierto, plegado, oculto, docente)
//   --docente=si                                 (con el Modo docente activado)
//   --tactil=si                                  (los tamaños de celular, como con el dedo)
//   --solo=ventanas                              (solo Ayuda, Guía, Ajustes, Cuaderno, Ticket, Glosario, Preset, Buscador, Compartir y menús)
//   --conocidas=no                               (cuenta como falla también lo que ya está en la lista)
//   --tema=noche                                 (otra paleta: noche, pizarra, papel, contraste, daltonismo)
//   --pausa=2600                                 (espera fija antes de cada captura; si no se pide, hasta que llegue la cámara)
//   --puerto=9341 --parte=1/3                    (para correr varias copias a la vez: cada una con su puerto, su parte y su --salida)
//
// Los clics de verdad (¿responde cada botón?) los revisa probar-clics.mjs.
// Capturas e informe en verificacion\<salida>\ (fuera de git).
import fs from 'node:fs';
import path from 'node:path';
import { esperar } from './cdp.mjs';
import { abrirEdge, SECCIONES, JS_SOLAPES, JS_VISTA, JS_ESPACIO, parteDe } from './edge.mjs';
import { leerConocidas, claveFalla } from './conocidas.mjs';
import { leerPng } from './png.mjs';

const AQUI = path.resolve(import.meta.dirname, '..');            // escritorio-tauri
const FUENTE = path.resolve(AQUI, '..');                         // codigo_fuente_espacio_molecular
const arg = (n, d) => { const a = process.argv.find(x => x.startsWith(`--${n}=`)); return a ? a.slice(n.length + 3) : d; };
const SALIDA = path.join(AQUI, 'verificacion', arg('salida', 'fase1-v2'));
const SOLO = arg('solo', '');
const GUION = arg('guion', '');
// --reposo=si: en cada sección que quede quieta, comprueba que la imagen congelada sea igual a una recién dibujada
const REPOSO = arg('reposo', '');
const SUELTO = path.resolve(FUENTE, arg('archivo', 'dist/Espacio_Molecular_3D.html'));
// otros tamaños: --tamanos=390x844,844x390
const TAMANOS = arg('tamanos', '1366x768,1920x1080,844x390,390x844').split(',').map((t) => t.split('x').map(Number));
const DOCENTE = arg('docente', '') === 'si', DEDO = arg('tactil', '') === 'si';
const PANELES = arg('paneles', DOCENTE ? 'docente' : 'abierto,plegado,oculto,docente').split(',');

fs.mkdirSync(SALIDA, { recursive: true });
const informe = [];
const log = (s) => { console.log(s); informe.push(s); };

// --url=http://127.0.0.1:8765/ prueba la web servida (ver servidor-local.mjs) en vez del archivo suelto
const nav = await abrirEdge({ aqui: AQUI, pagina: SUELTO, url: arg('url', ''), puerto: Number(arg('puerto', '9336')), prefijo: 'v2', tactil: DEDO });
const { c, errores, tam, ir, quieta, docente, terminar } = nav;
const TEMA = arg('tema', ''), PAUSA = Number(arg('pausa', '0')), SUFIJO = `${TEMA ? `_${TEMA}` : ''}${DOCENTE ? '_docente' : ''}${DEDO ? '_tactil' : ''}`;
if (TEMA || DOCENTE) { await c.eval(`localStorage.setItem('em3d-ajustes', JSON.stringify(${JSON.stringify({ v: 2, ...(TEMA ? { tema: TEMA } : {}), ...(DOCENTE ? { docente: true } : {}) })}))`); await nav.abrirPagina(); }
const PERFIL_CAPTURAS = SALIDA;
const captura = async (nombre) => { await c.captura(path.join(SALIDA, `${nombre}.png`)); };

// estado del panel «Leer», con sus propios botones: completo (abierto), resumen (plegado) o cerrado (oculto).
// En el celular es una hoja y no tiene resumen
const panelEn = async (estado) => {
  await c.eval(`(()=>{const a=__em3d, b=(id)=>document.getElementById(id).click(), q=${JSON.stringify({ abierto: 'completo', plegado: 'resumen', oculto: 'cerrado' })}[${JSON.stringify(estado)}];
    if (a.panelTamano() === q) return;
    if (q === 'cerrado') { b('btnOcultar'); return; }
    if (a.panelTamano() === 'cerrado') b('btnVolver');
    if (a.panelTamano() !== q) b('btnPanel');
  })()`);
  await esperar(180);
};
const panelAhora = () => c.eval(`(()=>{const p=document.getElementById('panel').classList; return p.contains('oculto') ? 'oculto' : p.contains('plegado') ? 'plegado' : 'abierto';})()`);

// píxeles distintos entre dos capturas
const distintos = (a, b) => { let n = 0; for (let i = 0; i < a.rgba.length; i += 4) if (Math.max(Math.abs(a.rgba[i] - b.rgba[i]), Math.abs(a.rgba[i + 1] - b.rgba[i + 1]), Math.abs(a.rgba[i + 2] - b.rgba[i + 2])) > 12) n++; return n; };
let quietas = [], malas = 0;
async function revisarReposo(s) {
  // sin el polvo del fondo (solo avanza cuando se dibuja) y sin la interfaz, que tiene sus propias transiciones
  await c.eval(`(()=>{const e=document.createElement('style'); e.id='solo3d'; e.textContent='#app > *:not(#lienzo){visibility:hidden !important}'; document.head.append(e); __em3d.polvo.visible=false; __em3d.despertar(100);})()`);
  await esperar(2500);
  const cuadro = () => c.eval('__em3d.renderer.info.render.frame');
  const f0 = await cuadro(); await esperar(1000);
  if (await cuadro() === f0) {
    const A = path.join(PERFIL_CAPTURAS, '.quieta.png'), B = path.join(PERFIL_CAPTURAS, '.redibujada.png');
    await c.captura(A);
    await c.eval('__em3d.despertar(200)'); await esperar(700);
    await c.captura(B);
    const n = distintos(leerPng(A), leerPng(B));
    quietas.push(s);
    if (n > 200) {
      // se guardan las dos para poder ver qué cambió
      malas++; fs.copyFileSync(A, path.join(SALIDA, `reposo-${s}-congelada.png`)); fs.copyFileSync(B, path.join(SALIDA, `reposo-${s}-redibujada.png`));
      log(`REPOSO ${s}: la imagen congelada difiere en ${n} píxeles de una recién dibujada`);
    }
    fs.rmSync(A, { force: true }); fs.rmSync(B, { force: true });
  }
  await c.eval(`(()=>{document.getElementById('solo3d').remove(); __em3d.polvo.visible=__em3d.ajustes.polvo; __em3d.despertar(100);})()`);
}

const lista = parteDe(SOLO ? SOLO.split(',').filter((x) => x !== 'ventanas') : SECCIONES, arg('parte', ''));
const VENTANAS = SOLO ? SOLO.split(',').includes('ventanas') : /^$|^1\//.test(arg('parte', '')); // en un recorrido por partes, con la primera

/* ---------- fallas de la vista: se comparan con la lista de conocidas, que solo puede achicarse ---------- */
const CONOCIDAS = arg('conocidas', '') === 'no' ? {} : leerConocidas();
const fallas = [], revisado = new Set(), espacio = {};
let config = '', conSolapes = 0;
const esConocida = (f) => !!CONOCIDAS[f.config]?.[f.seccion]?.includes(claveFalla(f));
const anotar = (seccion, estado, lista_) => {
  revisado.add(`${config}|${seccion}|${estado}`);
  let nuevas = 0;
  for (const x of lista_) {
    const f = { config, seccion, estado, ...x };
    fallas.push(f);
    const sabida = esConocida(f);
    if (!sabida) nuevas++;
    log(`${sabida ? 'conocida' : 'FALLA'} ${seccion} [${estado}] ${f.tipo}: ${f.que}${f.det ? ` (${f.det})` : ''}`);
  }
  return nuevas;
};
const revisarVista = async (seccion, estado, vista = true) => {
  const solapes = (await c.eval(JS_SOLAPES)).map((t) => {
    const m = /^(.*?)(?: \((\d+×\d+)\))?$/.exec(t);
    return { tipo: t.includes('∩') ? 'solape' : 'fuera', que: m[1], det: m[2] || '' };
  }).filter((x, k, L) => L.findIndex((y) => y.que === x.que) === k);
  if (solapes.length) conSolapes++;
  return anotar(seccion, estado, vista ? solapes.concat(await c.eval(JS_VISTA)) : solapes);
};

/* ---------- ventanas: Ayuda, Guía, Ajustes, menús y herramientas de la clase ---------- */
const FILAS_GUIA = `(()=>{const q=document.querySelector('#guia .tabla-env').getBoundingClientRect(); const L=[...document.querySelectorAll('#guia tbody tr')].map(e=>e.getBoundingClientRect()); return [L.filter(r=>r.height>0 && r.top>=q.top-1 && r.bottom<=q.bottom+1).length, L.length];})()`;
async function revisarVentanas(t) {
  await ir('enlace-ionico', 300); await quieta();
  for (const [n, abrir] of [
    ['menu', `document.getElementById('btnMenu').click()`], ['clase', `document.getElementById('btnClase').click()`],
    ['ayuda', `document.getElementById('btnAyuda').click()`], ['guia', `document.getElementById('btnAyuda').click(); document.getElementById('abrirGuia').click()`],
    ['ajustes', `document.getElementById('btnAjustes').click()`], ['cuaderno', '__em3d.abrirCuaderno()'], ['ticket', '__em3d.abrirTicket()'],
    ['glosario', '__em3d.abrirGlosario()'], ['preset', '__em3d.abrirPreset()'],
    ['buscador', '__em3d.abrirBuscador()'], ['compartir', '__em3d.compartir.abrir({ sala: false })'], ['compartir-sala', '__em3d.compartir.abrir({ sala: true })'], // (1.5.0)
  ]) {
    nav.donde(`ventana-${n}`);
    await c.eval(`(()=>{${abrir}; return 1;})()`); await esperar(320);
    // detrás de una ventana los recuadros no se tocan: los encimados solo se miran con los dos menús
    const L = n === 'menu' || n === 'clase' ? (await c.eval(JS_SOLAPES)).map((x) => ({ tipo: 'solape', que: x.replace(/ \(.*/, '') })) : [];
    L.push(...await c.eval(JS_VISTA));
    if (n === 'guia') { const [ven, hay] = await c.eval(FILAS_GUIA); log(`guía: ${ven} de ${hay} filas a la vista`); if (ven < hay) L.push({ tipo: 'filas-ocultas', que: 'tabla de modos y objetivos', det: `${ven} de ${hay}` }); }
    anotar(`ventana-${n}`, 'ventana', L);
    await captura(`ventana-${n}_${t[0]}x${t[1]}${SUFIJO}`);
    await c.eval('__em3d.antesDeVentana()'); await esperar(120);
  }
}

const mediana = (L) => { const o = [...L].sort((a, b) => a - b), k = o.length >> 1; return o.length ? (o.length % 2 ? o[k] : (o[k - 1] + o[k]) / 2) : 0; };
for (const t of TAMANOS) {
  await tam(t);
  config = `${t[0]}x${t[1]}${DOCENTE ? '-docente' : ''}${DEDO && Math.min(...t) <= 520 ? '-tactil' : ''}${TEMA ? `-${TEMA}` : ''}`;
  log(`— ${t[0]}×${t[1]}${DOCENTE ? ' · Modo docente' : ''}${config.includes('tactil') ? ' · con el dedo' : ''}`);
  const m = espacio[config] = {};
  // cada sección se mira primero como la encuentra la persona: con el resumen en escritorio; en la sala y el celular, cerrado
  if (lista.length) await ir('libre', 300);
  const celular = Math.min(...t) <= 520, entrada = celular || t[0] >= 1600 ? 'oculto' : 'plegado';
  for (const s of lista) {
    if (!s.startsWith('inicio') && !DOCENTE) await panelEn(entrada);
    if (PAUSA) await ir(s, PAUSA); else { await ir(s, 300); await quieta(); }
    const inicio = s.startsWith('inicio');
    if (!inicio) {
      m[s] = await c.eval(JS_ESPACIO);
      // en la vista con que se entra a cada sección no puede haber letreros apagados por lejanos: cuenta como falla (1.4.1)
      const lejanos = await c.eval('__em3d.letreros.lejanos || 0');
      if (lejanos) anotar(s, 'entrada', [{ tipo: 'letreros-lejanos', que: 'apagados al entrar', det: String(lejanos) }]);
    }
    if (REPOSO) await revisarReposo(s);
    await captura(`${s}_${t[0]}x${t[1]}${SUFIJO}`);
    for (const estado of inicio ? ['abierto'] : PANELES.filter((e) => !celular || e !== 'plegado')) {
      if (estado === 'docente') {
        if (!DOCENTE) { await panelEn(entrada); await docente(true); }
        const p = await c.eval(JS_ESPACIO);
        Object.assign(m[s], { altoDocente: p.alto, distanciaDocente: p.distancia });
      } else if (!inicio && await panelAhora() !== estado) await panelEn(estado);
      // si algo falla y no se sabía, queda la captura de ese estado
      if (await revisarVista(s, estado)) await captura(`${s}_${estado}_${t[0]}x${t[1]}${SUFIJO}`);
      if (estado === 'docente' && !DOCENTE) await docente(false);
    }
  }
  if (VENTANAS) await revisarVentanas(t);
  const L = Object.entries(m).filter(([, x]) => x);
  if (L.length) {
    const con = L.filter(([, x]) => !x.sinSitio).sort((a, b) => a[1].libre - b[1].libre);
    log(`Espacio que recibe el modelo: mediana ${mediana(con.map(([, x]) => x.libre)).toFixed(1)} % · menores: ${con.slice(0, 4).map(([s, x]) => `${s} ${x.libre} %`).join(', ')}${con.length < L.length ? ` · sin sitio: ${L.filter(([, x]) => x.sinSitio).map(([s]) => s).join(', ')}` : ''}`);
    const g = L.filter(([, x]) => x.alto && x.altoPresentar).map(([, x]) => (x.altoPresentar / x.alto - 1) * 100);
    if (g.length) log(`Presentar cambia el alto del modelo en: mediana ${mediana(g).toFixed(0)} %${m['enlace-ionico'] ? ` · Enlace iónico ${((m['enlace-ionico'].altoPresentar / m['enlace-ionico'].alto - 1) * 100).toFixed(0)} %` : ''}`);
  }
  if (GUION) {
    const guion = await import(`./guion-${GUION}.mjs`);
    await ir(guion.seccion);
    await guion.correr({ c, esperar, captura: async (n) => { await captura(`${n}_${t[0]}x${t[1]}`); if (await revisarVista(`guion-${GUION}`, n, false)) await captura(`${n}_${t[0]}x${t[1]}_falla`); }, log, tam: t, marcar: nav.donde });
  }
}

if (REPOSO) log(`\nQuedan en reposo (${quietas.length}): ${[...new Set(quietas)].join(', ')} · imágenes congeladas que no coinciden: ${malas}`);
const nuevas = fallas.filter((f) => !esConocida(f)), vistas = new Set(fallas.map((f) => `${f.config}|${f.seccion}|${claveFalla(f)}`));
let resueltas = 0;
for (const [k, ss] of Object.entries(CONOCIDAS)) for (const [s, L] of Object.entries(ss)) for (const f of L) if (revisado.has(`${k}|${s}|${f.split(' · ')[0]}`) && !vistas.has(`${k}|${s}|${f}`)) resueltas++;
log(`\nSecciones recorridas: ${lista.length} en ${TAMANOS.length} tamaños (${PANELES.join(', ')}) · pantallas con solapes: ${conSolapes} · errores de consola: ${errores.length}`);
log(`Fallas de la vista: ${nuevas.length} nuevas · ${fallas.length - nuevas.length} conocidas${resueltas ? ` · ${resueltas} de la lista ya no aparecen (quitarlas: node tools/conocidas.mjs --achicar=${arg('salida', 'fase1-v2')})` : ''}`);
errores.slice(0, 40).forEach(log);
fs.writeFileSync(path.join(SALIDA, 'informe.txt'), informe.join('\n') + '\n');
fs.writeFileSync(path.join(SALIDA, 'fallas.json'), JSON.stringify({ revisado: [...revisado], fallas, espacio, errores }, null, 1));
terminar(errores.length || malas || nuevas.length ? 1 : 0);
