// Los selectores de la barra de abajo al cambiar de vista. En cada sección se aprieta, con clics reales, cada opción de cada
// selector (también los guardados en «Capas») y se revisa que la barra tenga justo los controles de esa vista:
//   1. ninguno sobra: cada control de la barra tiene su marca en el panel (.dk-ph); uno de la vista anterior ya no la tiene
//   2. en «Capas» no queda ningún control que la sección ya quitó, ni un rótulo repetido en la barra
//   3. el selector de vistas (o el primero que se ve al entrar) sigue siempre a la vista
//   4. al volver a la opción del comienzo, la barra queda como al entrar (si mide lo mismo: a veces se va algo del lado)
// Nació de una falla de la 1.4.0: en Atmósfera, en celular vertical, la barra se quedaba con los botones de la vista anterior.
//
//   node tools/probar-clics.mjs --guion=vistas --tamanos=390x844,844x390,1366x768 --salida=vistas
//   VISTAS=cotidianas-atmosfera,entorno-litio (variable de entorno) para revisar solo algunas · --parte=1/3: un tercio
import { SECCIONES, parteDe } from './edge.mjs';

const TODAS = SECCIONES.filter((s) => !s.startsWith('inicio'));
const PARTE = (process.argv.find((x) => x.startsWith('--parte=')) || '').slice(8);
const PEDIDAS = parteDe(process.env.VISTAS ? process.env.VISTAS.split(',') : TODAS, PARTE);
// la barra se acomoda unos 60 ms después de soltar el botón y en el cuadro siguiente: se espera eso y nada más
const ASENTAR = `new Promise((ok) => setTimeout(() => requestAnimationFrame(() => requestAnimationFrame(() => requestAnimationFrame(() => ok(true)))), 110))`;

// donde de verdad no hay lugar y el selector queda en «Capas»: el ciclo del carbono tiene seis pasos; en las otras dos, el
// gráfico abierto a la derecha le quita ancho a la barra; en Formación de enlaces la barra rápida va al lado y ocupa más de la
// mitad (la herramienta siempre estuvo en «Capas» en ese tamaño, y los ejemplos ternarios eligen la suya solos)
const SIN_LUGAR = { '844x390': ['vida-carbono', 'estequiometria-proporciones', 'estequiometria-limitante', 'enlace-formacion'] };

const ESTADO = `(()=>{
  const barra = document.getElementById('barra'), dock = barra.querySelector(':scope > .dock'), txt = (e) => (e.textContent || '').replace(/\\s+/g, ' ').trim();
  const seVe = (e) => e.getClientRects().length > 0;
  const nombre = (e) => e.matches('.seg, .chips') ? [...e.children].map(txt).join('/') : (e.getAttribute('aria-label') || txt(e)).slice(0, 40);
  const huecos = dock ? [...dock.querySelectorAll('.dk-hueco')] : [];
  const grupos = [...barra.querySelectorAll('.seg, .chips')].filter((g) => g.children.length > 1).map((g) => ({
    id: nombre(g), vistas: g.hasAttribute('data-vistas'), ve: seVe(g), guardado: !!g.closest('.capas-caja'), elegida: [...g.children].findIndex((b) => b.getAttribute('aria-pressed') === 'true'), n: g.children.length }));
  const rotulos = dock ? [...dock.querySelectorAll('.dk-t')].filter((t) => seVe(t) && !t.closest('.capas-caja')) : [];
  return {
    grupos, ancho: barra.clientWidth,
    enBarra: dock ? dock.querySelectorAll('.dk-auto').length : 0, marcas: document.querySelectorAll('#panelCuerpo .dk-ph').length,
    huerfanos: dock ? [...dock.querySelectorAll('.capas-caja > .dk-guardado')].filter((f) => !huecos.some((m) => m._de === f.lastElementChild)).map((f) => nombre(f.lastElementChild || f)) : [],
    repetidos: rotulos.map(txt).filter((t, i, L) => t && L.indexOf(t) !== i),
    // lo que se ve en la barra y lo que está en «Capas», en orden
    orden: [...barra.querySelectorAll('.seg, .chips, .interr, .baccion, .carrusel, .capas-b, .btn:not(.capas-b)')].filter((e) => e.closest('.capas-caja') || seVe(e))
      .map((e) => (e.closest('.capas-caja') ? 'capas:' : '') + (e.matches('.carrusel') ? 'carrusel' : e.matches('.baccion') ? 'acción' : nombre(e))).join(' | '),
  };
})()`;

export async function correr(h) {
  const { js, log, falla, clic, captura, ir, tam } = h;
  const W = tam.join('x');
  let revisadas = 0, toques = 0;
  const malas = new Map();
  for (const s of PEDIDAS) {
    await ir(s, 350); await js(ASENTAR);
    const inicio = await js(ESTADO);
    const principal = inicio.grupos.find((g) => g.vistas) || inicio.grupos.find((g) => g.ve);
    if (!inicio.grupos.length) continue;
    revisadas++;
    const mal = [];
    const revisar = (e, cuando, conPrincipal) => {
      if (e.enBarra > e.marcas) mal.push(`${cuando}: sobran ${e.enBarra - e.marcas} controles de otra vista en la barra`);
      if (e.enBarra < e.marcas) mal.push(`${cuando}: faltan ${e.marcas - e.enBarra} controles en la barra`);
      if (e.huerfanos.length) mal.push(`${cuando}: en «Capas» quedó lo que ya no existe: ${e.huerfanos.join(', ')}`);
      if (e.repetidos.length) mal.push(`${cuando}: rótulo repetido: ${e.repetidos.join(', ')}`);
      const esta = principal && e.grupos.find((g) => g.id === principal.id);
      if (conPrincipal && principal && !(esta && (esta.ve || (esta.guardado && (SIN_LUGAR[W] || []).includes(s))))) mal.push(`${cuando}: desapareció el selector «${principal.id}»`);
    };
    revisar(inicio, 'al entrar', true);
    // aprieta la opción k del selector «id», como lo haría la persona (abre «Capas» si está ahí)
    const elegir = async (id, k) => {
      const hay = await js(`(()=>{ document.querySelectorAll('[data-vista]').forEach((e) => e.removeAttribute('data-vista'));
        const g = [...document.querySelectorAll('#barra .seg, #barra .chips')].find((g) => [...g.children].map((e) => (e.textContent || '').replace(/\\s+/g, ' ').trim()).join('/') === ${JSON.stringify(id)});
        const b = g && g.children[${k}], caja = b && b.closest('.capas-caja');
        if (!b || b.disabled || (caja && caja.hidden ? b.closest('[hidden]') !== caja : !b.getClientRects().length)) return false; b.dataset.vista = '1'; return true; })()`);
      if (!hay) return false;
      toques++;
      const ok = await clic('#barra [data-vista="1"]', '', { pausa: 0 });
      await js(ASENTAR);
      return ok;
    };
    for (const g of inicio.grupos) {
      for (let k = 0; k < g.n; k++) {
        if (k === g.elegida) continue;
        if (!(await elegir(g.id, k))) continue; // la opción está apagada o ese selector no va en la vista actual
        const e = await js(ESTADO), antes = mal.length;
        revisar(e, `«${g.id}» → opción ${k + 1}`, g === principal);
        if (mal.length > antes && !malas.has(s)) await captura(`${s}_${W}`);
      }
      // de vuelta en la del comienzo
      if (g.elegida < 0) continue;
      if (await elegir(g.id, g.elegida)) {
        await js(`(()=>{ const b = document.querySelector('.capas-b[aria-expanded="true"]'); if (b) b.click(); })()`); await js(ASENTAR);
        const e = await js(ESTADO);
        if (e.ancho === inicio.ancho && e.orden !== inicio.orden) mal.push(`«${g.id}» de vuelta: la barra no quedó como al entrar\n        antes: ${inicio.orden}\n        ahora: ${e.orden}`);
      }
      if (mal.length) { await ir(s, 350); await js(ASENTAR); } // el siguiente selector parte de una barra limpia
    }
    if (mal.length) { malas.set(s, mal); falla(`${s} [${W}]\n      ${mal.join('\n      ')}`); } else log(`  ✓ ${s}: ${inicio.grupos.length} ${inicio.grupos.length === 1 ? 'selector' : 'selectores'}${inicio.grupos.some((g) => g.guardado) ? ' (con «Capas»)' : ''}`);
  }
  log(`\n${W}: ${revisadas} secciones con selector, ${toques} toques, ${malas.size} con falla${malas.size ? `: ${[...malas.keys()].join(', ')}` : ''}`);
}
