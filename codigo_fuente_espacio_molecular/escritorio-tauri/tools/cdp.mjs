// Cliente mínimo del DevTools Protocol (el mismo que usa Chrome DevTools). Lo usan medir.mjs y probar-escritorio.mjs
// para hablar con la página de la app de prueba (Electron o la compilación de desarrollo/medición de Tauri) por
// 127.0.0.1. Solo pruebas: el ejecutable de producción no abre ese puerto.
import fs from 'node:fs';

export const esperar = (ms) => new Promise((z) => setTimeout(z, ms));

/** Espera a que aparezca la página de la app en el puerto de depuración. */
export async function pagina(puerto, msMax) {
  const fin = performance.now() + msMax;
  while (performance.now() < fin) {
    try {
      const r = await fetch(`http://127.0.0.1:${puerto}/json/list`);
      const p = (await r.json()).find((t) => t.type === 'page' && /index\.html/.test(t.url));
      if (p) return p;
    } catch { /* todavía no abre el puerto */ }
    await esperar(10);
  }
  throw new Error('No apareció la página de la app en el puerto de depuración');
}

/** Lista de páginas y ventanas abiertas (para comprobar que no se abrió otra). */
export async function objetivos(puerto) {
  const r = await fetch(`http://127.0.0.1:${puerto}/json/list`);
  return r.json();
}

export class Cdp {
  static conectar(url) {
    return new Promise((ok, mal) => {
      const c = new Cdp(); c.ws = new WebSocket(url); c.n = 0; c.pend = new Map(); c.oyentes = new Map();
      c.ws.onopen = () => ok(c);
      c.ws.onerror = (e) => mal(e);
      c.ws.onclose = () => { for (const [, [, f]] of c.pend) f(new Error('se cerró la conexión')); c.pend.clear(); };
      c.ws.onmessage = (m) => {
        const d = JSON.parse(m.data);
        if (d.id && c.pend.has(d.id)) { const [s, f] = c.pend.get(d.id); c.pend.delete(d.id); d.error ? f(new Error(d.error.message)) : s(d.result); }
        else if (d.method) for (const fn of c.oyentes.get(d.method) || []) fn(d.params);
      };
    });
  }
  enviar(method, params = {}) {
    const id = ++this.n;
    return new Promise((s, f) => { this.pend.set(id, [s, f]); this.ws.send(JSON.stringify({ id, method, params })); });
  }
  /** Escucha un evento del protocolo (por ejemplo, 'Page.fileChooserOpened'). */
  on(method, fn) { if (!this.oyentes.has(method)) this.oyentes.set(method, []); this.oyentes.get(method).push(fn); }
  /** Evalúa en la página. `gesto` = como si la persona hubiera hecho clic (lo piden los diálogos de guardar). */
  async eval(expr, awaitPromise = true, gesto = false) {
    const r = await this.enviar('Runtime.evaluate', { expression: expr, returnByValue: true, awaitPromise, userGesture: gesto });
    if (r.exceptionDetails) throw new Error(r.exceptionDetails.exception?.description || r.exceptionDetails.text);
    return r.result.value;
  }
  async captura(archivo) {
    const r = await this.enviar('Page.captureScreenshot', { format: 'png' });
    fs.writeFileSync(archivo, Buffer.from(r.data, 'base64'));
  }
  cerrar() { try { this.ws.close(); } catch { /* nada */ } }
}

/* ---------- helpers que se evalúan dentro de la página ---------- */
/** true cuando la app ya dibujó su primer cuadro (la pantalla de carga empieza a irse). */
export const JS_VISIBLE = `(()=>{const e=document.getElementById('carga');return !!(window.__em3d)&&(!e||e.classList.contains('fuera'))})()`;
/** Entra a un modo (y submodo) por el menú, como lo haría la persona. */
export const jsIr = (modo, sub) => `(async()=>{
  const app=__em3d; document.getElementById('btnMenu').click(); await new Promise(z=>setTimeout(z,200));
  const items=[...document.querySelectorAll('#menu .mitem')];
  const it=items.find(i=>i.querySelector('.mbtn b')?.textContent.trim()===${JSON.stringify(modo)});
  if(!it) throw new Error('No encontré el modo ${modo}');
  const b=${sub ? `[...it.querySelectorAll('.msub')].find(x=>x.textContent.trim()===${JSON.stringify(sub)})` : `it.querySelector('.mbtn')`};
  if(!b) throw new Error('No encontré ${sub || modo}');
  b.click(); await new Promise(z=>setTimeout(z,3500)); return location.hash;})()`;
