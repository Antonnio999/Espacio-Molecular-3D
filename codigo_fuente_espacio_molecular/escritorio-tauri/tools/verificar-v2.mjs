// Verificación de la expansión v2.0 sobre el archivo suelto, SIN abrir ventanas (Edge sin pantalla):
// recorre todas las secciones y la pantalla de inicio, anota todo error de consola, revisa que los controles no se
// solapen con el panel abierto, plegado y oculto, y saca capturas.
//
//   node tools/verificar-v2.mjs                  (antes: node ../tools/build.mjs)
//   node tools/verificar-v2.mjs --salida=fase1-v2 --solo=modelos-cuatro --guion=cuatro
//   --paneles=abierto                            (solo un estado del panel)
//   --tema=noche                                 (otra paleta: noche, pizarra, papel, contraste, daltonismo)
//   --pausa=2600                                 (espera más antes de cada captura: la entrada de la cámara ya terminó)
//   --puerto=9341 --parte=1/3                    (para correr varias copias a la vez: cada una con su puerto, su parte y su --salida)
//
// Los clics de verdad (¿responde cada botón?) los revisa probar-clics.mjs.
// Capturas e informe en verificacion\<salida>\ (fuera de git).
import fs from 'node:fs';
import path from 'node:path';
import { esperar } from './cdp.mjs';
import { abrirEdge, SECCIONES, JS_SOLAPES, parteDe } from './edge.mjs';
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
const TAMANOS = arg('tamanos', '1366x768,1920x1080').split(',').map((t) => t.split('x').map(Number));
const PANELES = arg('paneles', 'abierto,plegado,oculto').split(',');

fs.mkdirSync(SALIDA, { recursive: true });
const informe = [];
const log = (s) => { console.log(s); informe.push(s); };

// --url=http://127.0.0.1:8765/ prueba la web servida (ver servidor-local.mjs) en vez del archivo suelto
const nav = await abrirEdge({ aqui: AQUI, pagina: SUELTO, url: arg('url', ''), puerto: Number(arg('puerto', '9336')), prefijo: 'v2' });
const { c, errores, tam, ir, terminar } = nav;
const TEMA = arg('tema', ''), PAUSA = Number(arg('pausa', '1300')), SUFIJO = TEMA ? `_${TEMA}` : '';
if (TEMA) { await c.eval(`localStorage.setItem('em3d-ajustes', JSON.stringify({ tema: ${JSON.stringify(TEMA)}, v: 2 }))`); await nav.abrirPagina(); }
const PERFIL_CAPTURAS = SALIDA;
const captura = async (nombre) => { await c.captura(path.join(SALIDA, `${nombre}.png`)); };

// estado del recuadro izquierdo, con sus propios botones
const panelEn = async (estado) => {
  await c.eval(`(()=>{const p=document.getElementById('panel'), b=(id)=>document.getElementById(id).click(), q=${JSON.stringify(estado)};
    if (q === 'oculto') { if (!p.classList.contains('oculto')) b('btnOcultar'); return; }
    if (p.classList.contains('oculto')) b('btnVolver');
    if (p.classList.contains('plegado') !== (q === 'plegado')) b('btnPanel');
  })()`);
  await esperar(500);
};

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

const lista = parteDe(SOLO ? SOLO.split(',') : SECCIONES, arg('parte', ''));
let conSolapes = 0;
const revisarSolapes = async (nombre) => {
  const solapes = await c.eval(JS_SOLAPES);
  if (solapes.length) { conSolapes++; log(`SOLAPE ${nombre}: ${solapes.join(' · ')}`); }
  return solapes.length;
};
for (const t of TAMANOS) {
  await tam(t);
  log(`— ${t[0]}×${t[1]}`);
  for (const s of lista) {
    await ir(s, PAUSA);
    const estados = s.startsWith('inicio') ? ['abierto'] : PANELES;
    for (const [i, estado] of estados.entries()) {
      if (!s.startsWith('inicio')) await panelEn(estado);
      if (i === 0) await captura(`${s}_${t[0]}x${t[1]}${SUFIJO}`);
      // si algo se pisa con el panel plegado u oculto, queda la captura de ese estado
      if (await revisarSolapes(`${s} [${estado}]`) && i > 0) await captura(`${s}_${estado}_${t[0]}x${t[1]}${SUFIJO}`);
    }
    if (estados.length > 1 || estados[0] !== 'abierto') await panelEn('abierto');
    // en la vista con que se entra a cada sección no debería haber letreros apagados por lejanos: se anota si los hay
    const lejanos = await c.eval('__em3d.letreros.lejanos || 0');
    if (lejanos) log(`letreros lejanos ${s}: ${lejanos}`);
    if (REPOSO) await revisarReposo(s);
  }
  if (GUION) {
    const guion = await import(`./guion-${GUION}.mjs`);
    await ir(guion.seccion);
    await guion.correr({ c, esperar, captura: async (n) => { await captura(`${n}_${t[0]}x${t[1]}`); await revisarSolapes(n); }, log, tam: t, marcar: nav.donde });
  }
}

if (REPOSO) log(`\nQuedan en reposo (${quietas.length}): ${[...new Set(quietas)].join(', ')} · imágenes congeladas que no coinciden: ${malas}`);
log(`\nSecciones recorridas: ${lista.length} en ${TAMANOS.length} tamaños (panel ${PANELES.join(', ')}) · pantallas con solapes: ${conSolapes} · errores de consola: ${errores.length}`);
errores.slice(0, 40).forEach(log);
fs.writeFileSync(path.join(SALIDA, 'informe.txt'), informe.join('\n') + '\n');
terminar(errores.length || malas ? 1 : 0);
