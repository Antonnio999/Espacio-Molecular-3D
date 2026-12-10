// Fase 4: compara el recorrido de las 41 pantallas de Electron con el de Tauri (salidas de recorrer.mjs).
//   node tools/comparar-recorrido.mjs --electron=verificacion\fase4\recorrido\electron --tauri=verificacion\fase4\recorrido\tauri --salida=verificacion\fase4\recorrido
// Por pantalla: ¿mismo modo y mismos textos? ¿misma escena 3D (objetos y triángulos)? ¿cuántos píxeles cambian?
// Arma hojas con las dos capturas lado a lado (Electron a la izquierda, Tauri a la derecha) para revisarlas a ojo.
// Solo para verificación.
import fs from 'node:fs';
import path from 'node:path';
import { leerPng, escribirPng, achicar } from './png.mjs';

const arg = Object.fromEntries(process.argv.slice(2).map((a) => { const m = a.match(/^--([^=]+)=(.*)$/); return m ? [m[1], m[2]] : [a, '']; }));
const E = path.resolve(arg.electron), T = path.resolve(arg.tauri), SALIDA = path.resolve(arg.salida);
const re = JSON.parse(fs.readFileSync(path.join(E, 'resultados.json'), 'utf8'));
const rt = JSON.parse(fs.readFileSync(path.join(T, 'resultados.json'), 'utf8'));
fs.mkdirSync(path.join(SALIDA, 'hojas'), { recursive: true });

/** Porcentaje de píxeles que cambian de verdad (alguno de los colores difiere en más de 24 de 255). */
function diferencia(a, b) {
  if (a.ancho !== b.ancho || a.alto !== b.alto) return null;
  let n = 0;
  for (let i = 0; i < a.rgba.length; i += 4) {
    if (Math.abs(a.rgba[i] - b.rgba[i]) > 24 || Math.abs(a.rgba[i + 1] - b.rgba[i + 1]) > 24 || Math.abs(a.rgba[i + 2] - b.rgba[i + 2]) > 24) n++;
  }
  return +(100 * n / (a.ancho * a.alto)).toFixed(2);
}

const filas = [], miniaturas = [];
for (const pe of re.pantallas) {
  const pt = rt.pantallas.find((x) => x.n === pe.n) || {};
  const f = `${String(pe.n).padStart(2, '0')}.png`;
  const fila = { n: pe.n, pantalla: pe.sub || pe.modo, falloElectron: pe.fallo || null, falloTauri: pt.fallo || null,
    mismoModo: pe.hash === pt.hash, mismosTextos: pe.textoHash === pt.textoHash, textoLargo: [pe.textoLargo, pt.textoLargo],
    objetos: [pe.objetos, pt.objetos], triangulos: [pe.triangulos, pt.triangulos], canvas: [pe.canvas, pt.canvas] };
  if (fs.existsSync(path.join(E, f)) && fs.existsSync(path.join(T, f))) {
    const a = leerPng(path.join(E, f)), b = leerPng(path.join(T, f));
    fila.pixelesDistintosPct = diferencia(a, b);
    miniaturas.push({ n: pe.n, nombre: fila.pantalla, a: achicar(a, 4), b: achicar(b, 4) });
  }
  fila.erroresElectron = re.errores.filter((x) => x.pantalla.startsWith(String(pe.n).padStart(2, '0') + ' ')).length;
  fila.erroresTauri = rt.errores.filter((x) => x.pantalla.startsWith(String(pe.n).padStart(2, '0') + ' ')).length;
  filas.push(fila);
}

// hojas de 4 pantallas: cada fila = Electron | Tauri, separadas por una franja gris
const POR_HOJA = 4;
for (let h = 0; h * POR_HOJA < miniaturas.length; h++) {
  const grupo = miniaturas.slice(h * POR_HOJA, (h + 1) * POR_HOJA);
  const w = grupo[0].a.ancho, al = grupo[0].a.alto, sep = 6;
  const ancho = 2 * w + sep, alto = grupo.length * (al + sep);
  const rgba = new Uint8Array(ancho * alto * 4).fill(150);
  grupo.forEach((g, k) => {
    for (const [img, x0] of [[g.a, 0], [g.b, w + sep]]) {
      for (let y = 0; y < img.alto; y++) for (let x = 0; x < img.ancho; x++) {
        const i = 4 * (y * img.ancho + x), j = 4 * ((k * (al + sep) + y) * ancho + x0 + x);
        rgba[j] = img.rgba[i]; rgba[j + 1] = img.rgba[i + 1]; rgba[j + 2] = img.rgba[i + 2]; rgba[j + 3] = 255;
      }
    }
  });
  const nombre = `hoja-${String(h + 1).padStart(2, '0')}-pantallas-${grupo[0].n}-a-${grupo[grupo.length - 1].n}.png`;
  escribirPng(path.join(SALIDA, 'hojas', nombre), { ancho, alto, rgba });
}

const res = {
  fecha: new Date().toISOString(), pantallas: filas.length,
  fallasElectron: filas.filter((f) => f.falloElectron).length, fallasTauri: filas.filter((f) => f.falloTauri).length,
  mismoModo: filas.filter((f) => f.mismoModo).length, mismosTextos: filas.filter((f) => f.mismosTextos).length,
  mismaEscena: filas.filter((f) => f.objetos[0] === f.objetos[1] && f.triangulos[0] === f.triangulos[1]).length,
  erroresConsola: { electron: re.errores.length, tauri: rt.errores.length },
  erroresTauri: rt.errores, erroresElectron: re.errores, filas,
};
fs.writeFileSync(path.join(SALIDA, 'comparacion.json'), JSON.stringify(res, null, 2));
console.log(`${res.pantallas} pantallas · fallas: Electron ${res.fallasElectron}, Tauri ${res.fallasTauri} · mismo modo: ${res.mismoModo} · mismos textos: ${res.mismosTextos} · misma escena 3D: ${res.mismaEscena}`);
console.log(`errores o avisos en la consola: Electron ${res.erroresConsola.electron}, Tauri ${res.erroresConsola.tauri}`);
for (const f of filas) {
  const marca = (!f.mismoModo || !f.mismosTextos || f.objetos[0] !== f.objetos[1] || f.falloTauri || f.erroresTauri) ? '  <-- revisar' : '';
  console.log(`${String(f.n).padStart(2)} ${f.pantalla.padEnd(42)} textos ${f.mismosTextos ? 'iguales ' : 'DISTINTOS'} objetos ${String(f.objetos[0]).padStart(4)}/${String(f.objetos[1]).padEnd(4)} triángulos ${f.triangulos[0]}/${f.triangulos[1]} píxeles ${f.pixelesDistintosPct} %${marca}`);
}
