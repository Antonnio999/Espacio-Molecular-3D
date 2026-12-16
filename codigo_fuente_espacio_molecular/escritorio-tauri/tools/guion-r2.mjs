// Bloque R2 de AUDITORIA_REPARACION_111.md: encuadre dentro de la zona libre, letreros legibles, vueltas y brillo.
//   node tools/probar-clics.mjs --guion=r2 --salida=r2/pruebas          (antes: node ../tools/build.mjs)
//   R2=encuadre | letreros | vueltas | sombra  (variable de entorno) para correr solo una parte
//   R2_SOLO=tabla-tabla3d,fuerzas-dipolo  para mirar solo algunas secciones
import path from 'node:path';
import fs from 'node:fs';
import { SECCIONES } from './edge.mjs';
import { leerPng, escribirPng, achicar } from './png.mjs';

const PARTES = (process.env.R2 || 'encuadre,letreros,vueltas,sombra').split(',');
const SOLO = process.env.R2_SOLO ? process.env.R2_SOLO.split(',') : null;
const SALIDA = path.resolve(import.meta.dirname, '..', 'verificacion', 'r2', 'pruebas');

// vistas de cada sección que hay que encuadrar: [sección, nombre, pasos para llegar]
const boton = (t) => ({ boton: t });
const elegir = (sel, v) => ({ elegir: [sel, v] });
const HISTORIA = ['Döbereiner', 'Chancourtois', 'Newlands', 'Mendeléyev', 'Moseley'];
const VISTAS = [
  ['materia-mezclas'], ['entorno-universo'], ['entorno-cuerpo'], ['entorno-aire'], ['entorno-corteza'], ['entorno-chon'], ['entorno-bio'],
  ['entorno-litio', 'salar'], ['entorno-litio', 'planta', boton('2 · Planta')], ['entorno-litio', 'batería', boton('3 · Batería')],
  ['modelos-thomson', 'experimento'], ['modelos-thomson', 'modelo', boton('Modelo')], ['modelos-rutherford', 'experimento'],
  ['modelos-bohr', 'espectro'], ['modelos-bohr', 'átomo', boton('Modelo')],
  ['atomo-armar', 'carbono'], ['atomo-armar', 'hierro', elegir('.pd-sel', '26')],
  ['atomo-isotopos', 'inicial'], ['atomo-isotopos', 'hierro', elegir('#barra select', 'Fe')], ['atomo-particulas', 'balanza'],
  ['tabla-tabla3d'], ...HISTORIA.map((n) => ['tabla-historia', n, boton(n)]),
  ['experimentos-calor'], ['enlace-propiedades'], ['experimentos-globo'], ['experimentos-llama'], ['circuitos-casa'],
  ['fuerzas-geometria'], ['fuerzas-polaridad'], ['fuerzas-puentes'], ['fuerzas-dipolo'],
];

export async function correr(h) {
  const { js, esperar, log, comprobar, panel, ir, captura, ponerTam, c, mouseFuera } = h;
  fs.mkdirSync(SALIDA, { recursive: true });
  const vistas = VISTAS.filter(([s]) => !SOLO || SOLO.includes(s));
  const secciones = SOLO || SECCIONES;

  // llega a una vista: entra a la sección y hace sus pasos (botones del panel o la barra, listas desplegables)
  async function llegar(s, paso) {
    await ir(s, 900);
    if (!paso) return;
    if (paso.boton) await js(`(()=>{const t=${JSON.stringify(paso.boton)}; const b=[...document.querySelectorAll('#panel button, #barra button, #arribaCentro button')].find(x => x.textContent.replace(/\\s+/g,' ').trim().startsWith(t)); if(!b) throw new Error('no está el botón ' + t); b.click();})()`);
    else await js(`(()=>{const [q,v]=${JSON.stringify(paso.elegir)}; const e=document.querySelector(q); if(!e) throw new Error('no está ' + q); e.value=v; e.dispatchEvent(new Event('change', { bubbles: true }));})()`);
    await esperar(600);
  }

  /* ---------- 1. la caja pedida y lo que se ve quedan dentro de app.areaLibre() ---------- */
  const medirEncuadre = () => js(`(()=>{
    const a = __em3d, cfg = a.libreCfg, cv = a.renderer.domElement, W = cv.clientWidth, H = cv.clientHeight, A = a.areaLibre();
    a.camera.updateMatrixWorld();
    const V = a.camera.position.constructor;
    const enPantalla = (x, y, z) => { const v = new V(x, y, z).project(a.camera); return [(v.x + 1) / 2 * W, (1 - v.y) / 2 * H]; };
    if (!cfg) return null;
    const b = cfg.caja; let x0 = 1e9, x1 = -1e9, y0 = 1e9, y1 = -1e9;
    for (let i = 0; i < 8; i++) { const [x, y] = enPantalla(i & 1 ? b.max.x : b.min.x, i & 2 ? b.max.y : b.min.y, i & 4 ? b.max.z : b.min.z); x0 = Math.min(x0, x); x1 = Math.max(x1, x); y0 = Math.min(y0, y); y1 = Math.max(y1, y); }
    return { fuera: Math.round(Math.max(A.x0 - x0, x1 - A.x1, A.y0 - y0, y1 - A.y1, 0)), llena: +Math.max((x1 - x0) / (A.x1 - A.x0), (y1 - y0) / (A.y1 - A.y0)).toFixed(2) };
  })()`);

  async function encuadre() {
    log('\n== 1. Encuadre dentro de la zona libre (px que se sale · cuánto la llena) ==');
    for (const tam of [[1366, 768], [1920, 1080]]) {
      await ponerTam(tam);
      for (const [s, nombre, paso] of vistas) {
        await llegar(s, paso);
        const res = [];
        for (const estado of ['abierto', 'oculto']) {
          await panel(estado);
          await esperar(1000);
          const m = await medirEncuadre();
          res.push({ estado, m });
          await captura(`enc-${tam[0]}-${s}${nombre ? '-' + nombre : ''}-${estado}`);
        }
        await panel('abierto');
        const txt = res.map(({ estado, m }) => `${estado}: ${m ? `${m.fuera} px · ${m.llena}` : 'sin encuadre'}`).join(' | ');
        comprobar(res.every(({ m }) => m && m.fuera <= 2), `${tam[0]} ${s}${nombre ? ' (' + nombre + ')' : ''} → ${txt}`);
      }
    }
    await ponerTam([1366, 768]);
  }

  /* ---------- 2. ningún texto visible bajo 12 px a 1366 ---------- */
  async function letreros() {
    log('\n== 2. Letreros a 1366×768: ninguno visible bajo 12 px ==');
    await ponerTam([1366, 768]);
    const extra = vistas.filter(([, , paso]) => paso);
    let total = 0, chicos = 0, minimo = 99;
    for (const [s, nombre, paso] of [...secciones.map((s) => [s]), ...extra]) {
      await llegar(s, paso);
      await mouseFuera();
      await esperar(900);
      const L = await js(`__em3d.letreros.medir()`);
      const W = 1366, H = 768;
      const vis = L.filter((l) => l.op > 0.1 && l.x > 0 && l.x < W && l.y > 0 && l.y < H);
      const bajos = vis.filter((l) => l.h < 11.95);
      total += vis.length; chicos += bajos.length;
      vis.forEach((l) => { minimo = Math.min(minimo, l.h); });
      if (bajos.length) comprobar(false, `${s}${nombre ? ' (' + nombre + ')' : ''}: ${bajos.length} de ${vis.length} bajo 12 px: ${bajos.slice(0, 4).map((l) => `“${l.t}” ${l.h.toFixed(1)}`).join(', ')}`);
    }
    comprobar(chicos === 0, `${total} textos visibles medidos, el más chico de ${minimo.toFixed(1)} px`);
  }

  /* ---------- 3 y 4. vueltas a 0°, 90° y 180° y brillo de los objetos ---------- */
  // brillo medio de lo dibujado (sin letreros ni polvo de fondo): solo los píxeles opacos
  const brillo = () => js(`(()=>{
    const a = __em3d, r = a.renderer, gl = r.getContext(), ocultos = [];
    a.scene.traverse((o) => { if ((o.isSprite || o === a.polvo) && o.visible) { o.visible = false; ocultos.push(o); } });
    r.render(a.scene, a.camera);
    const W = gl.drawingBufferWidth, H = gl.drawingBufferHeight, px = new Uint8Array(W * H * 4);
    gl.readPixels(0, 0, W, H, gl.RGBA, gl.UNSIGNED_BYTE, px);
    ocultos.forEach((o) => { o.visible = true; });
    a.despertar(400);
    let n = 0, s = 0;
    for (let i = 0; i < px.length; i += 4) if (px[i + 3] > 200) { n++; s += 0.2126 * px[i] + 0.7152 * px[i + 1] + 0.0722 * px[i + 2]; }
    return { brillo: n ? s / n : 0, n, tope: a.giro ? 1 : 0 };
  })()`);
  const girarA = async (grados) => {
    await js(`(()=>{const a=__em3d, v=a.camera.position.clone().sub(a.controls.target); v.applyAxisAngle(a.camera.up.clone().set(0,1,0), ${grados} * Math.PI / 180); a.camera.position.copy(a.controls.target).add(v); a.controls.update(); a.despertar(900);})()`);
    await esperar(700);
  };

  async function vueltas() {
    log('\n== 3 y 4. Vueltas a 0°, 90° y 180° (capturas) y brillo a 180° respecto de 0° ==');
    await ponerTam([1366, 768]);
    const hojas = [];
    for (const s of secciones) {
      await ir(s, 1500);
      if (s.startsWith('inicio')) continue;
      await mouseFuera();
      const fila = [], m = [];
      for (const [i, g] of [0, 90, 90].entries()) {
        if (i) await girarA(g);
        m.push(await brillo());
        await esperar(250);
        const archivo = path.join(SALIDA, `giro-${s}-${i * 90}.png`);
        await c.captura(archivo);
        fila.push(archivo);
      }
      hojas.push([s, fila]);
      const [a, , b] = m;
      const rel = a.brillo ? Math.round(100 * b.brillo / a.brillo) : 100;
      const queda = a.n ? Math.round(100 * b.n / a.n) : 100;
      const texto = `${s}: brillo ${rel} % · superficie ${queda} %${a.tope ? ' · con tope de giro' : ''}`;
      if (a.tope) log(`  · ${texto}`);
      else comprobar(a.n < 500 || rel >= 65, texto);
    }
    // hojas de contacto para revisar a ojo: una fila por sección (0°, 90°, 180°)
    const POR_HOJA = 6, K = 3;
    for (let h0 = 0; h0 * POR_HOJA < hojas.length; h0++) {
      const grupo = hojas.slice(h0 * POR_HOJA, (h0 + 1) * POR_HOJA);
      let hoja = null;
      grupo.forEach(([, fila], f) => fila.forEach((archivo, col) => {
        const im = achicar(leerPng(archivo), K);
        if (!hoja) hoja = { ancho: im.ancho * 3 + 8, alto: (im.alto + 4) * grupo.length, rgba: new Uint8Array((im.ancho * 3 + 8) * (im.alto + 4) * grupo.length * 4).fill(90) };
        for (let y = 0; y < im.alto; y++) hoja.rgba.set(im.rgba.subarray(y * im.ancho * 4, (y + 1) * im.ancho * 4), ((f * (im.alto + 4) + y) * hoja.ancho + col * (im.ancho + 4)) * 4);
      }));
      const nombre = `hoja${SOLO ? '-solo' : ''}-${h0 + 1}.png`; // con R2_SOLO no se pisan las hojas completas
      escribirPng(path.join(SALIDA, nombre), hoja);
      log(`  ${nombre}: ${grupo.map(([s]) => s).join(', ')}`);
    }
  }

  /* ---------- la sombra del piso, con el sol que acompaña a la cámara ---------- */
  async function sombra() {
    log('\n== Piso con sombra, de frente y por detrás (capturas) ==');
    await ponerTam([1366, 768]);
    await ir('fuerzas-geometria', 1500);
    await js(`__em3d.ponerPiso(true)`);
    await mouseFuera();
    for (const [i, g] of [0, 180].entries()) {
      if (i) await girarA(g);
      await js(`__em3d.despertar(900)`); await esperar(700);
      await c.captura(path.join(SALIDA, `sombra-${g}.png`));
    }
    await js(`__em3d.ponerPiso(false)`);
    comprobar(true, 'capturas sombra-0.png y sombra-180.png (revisar a ojo)');
  }

  if (PARTES.includes('encuadre')) await encuadre();
  if (PARTES.includes('letreros')) await letreros();
  if (PARTES.includes('vueltas')) await vueltas();
  if (PARTES.includes('sombra')) await sombra();
}
