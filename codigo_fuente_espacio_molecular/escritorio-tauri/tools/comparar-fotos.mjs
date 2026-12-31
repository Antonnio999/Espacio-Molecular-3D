// Pone lado a lado el «antes» y el «después» de unas capturas (verificacion\<salida>\antes-X.png y despues-X.png) en una sola imagen.
//   node tools/comparar-fotos.mjs --salida=fix-movil-nitidez --fotos=metano-iphone-390x844@3 --recorte=150,380,870,700 [--zoom=1]
// recorte: x, y, ancho y alto en píxeles de la captura; sin él, la captura entera. Usa el Edge de prueba, sin ventana.
import fs from 'node:fs';
import path from 'node:path';
import { pathToFileURL } from 'node:url';
import { esperar } from './cdp.mjs';
import { abrirEdge } from './edge.mjs';
const AQUI = path.resolve(import.meta.dirname, '..'), arg = (n, d) => { const a = process.argv.find((x) => x.startsWith(`--${n}=`)); return a ? a.slice(n.length + 3) : d; };
const DIR = path.join(AQUI, 'verificacion', arg('salida', 'movil')), zoom = +arg('zoom', '1'), hoja = path.join(DIR, '.comparar.html');
fs.writeFileSync(hoja, '<!doctype html><meta charset="utf-8"><title>index.html</title><body>');
const { c, terminar } = await abrirEdge({ aqui: AQUI, pagina: hoja, url: 'about:blank', puerto: 9339, prefijo: 'fotos', sinApp: true }).catch((e) => { console.error(e); process.exit(3); });
for (const f of arg('fotos', '').split(',')) {
  const [antes, despues] = ['antes', 'despues'].map((e) => path.join(DIR, `${e}-${f}.png`)), b = fs.readFileSync(antes), W = b.readUInt32BE(16), H = b.readUInt32BE(20);
  const [x, y, w, h] = arg('recorte', `0,0,${W},${H}`).split(',').map(Number), an = Math.round(w * zoom), al = Math.round(h * zoom);
  const lado = (t, r) => `<figure style="margin:0"><figcaption style="font:700 26px Segoe UI;padding:10px 0">${t}</figcaption><div style="width:${an}px;height:${al}px;overflow:hidden;position:relative"><img src="${pathToFileURL(r).href}" style="position:absolute;left:${-x * zoom}px;top:${-y * zoom}px;width:${W * zoom}px;image-rendering:pixelated"></div></figure>`;
  fs.writeFileSync(hoja, `<!doctype html><meta charset="utf-8"><body style="margin:0;padding:0 16px 16px;display:flex;gap:16px;background:#fff">${lado('Antes (1.6.0)', antes)}${lado('Después', despues)}`);
  await c.enviar('Emulation.setDeviceMetricsOverride', { width: an * 2 + 48, height: al + 72, deviceScaleFactor: 1, mobile: false });
  await c.enviar('Page.navigate', { url: pathToFileURL(hoja).href }); await esperar(500);
  await c.eval('Promise.all([...document.images].map((i)=>i.decode()))'); await esperar(150);
  await c.captura(path.join(DIR, `comparacion-${f}.png`)); console.log(`comparacion-${f}.png`);
}
fs.rmSync(hoja, { force: true });
await terminar(0);
