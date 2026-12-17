// OA 8: el electroscopio conserva la carga, queda con el signo correcto y los riesgos tienen un texto por paso.
//   node --no-warnings tools/pruebas/cargas.mjs
import * as C from '../../src/modos/escenas/cargas_calc.js';

let mal = 0;
const comprobar = (ok, nombre, detalle = '') => { if (!ok) mal++; console.log(`${ok ? 'bien' : 'MAL '} ${nombre}${ok ? '' : ` → ${detalle}`}`); };
const final = (m, mat) => C.estado(m, mat, C.METODOS[m].pasos.length - 1, 1);

for (const mat of ['plastico', 'vidrio']) {
  const signo = C.VARILLAS[mat].signo;
  // conservación y rangos en todos los instantes
  for (const m of Object.keys(C.METODOS)) {
    let bien = true, electroscopioSolo = true;
    C.METODOS[m].pasos.forEach((_, p) => {
      for (let k = 0; k <= 1.0001; k += 0.02) {
        const e = C.estado(m, mat, p, k);
        if (e.hojas + e.esfera !== e.n || Math.abs(e.hojas) > C.BASE || Math.abs(e.esfera) > C.BASE || e.angulo < 0 || e.angulo > 52.001) bien = false;
        // el electroscopio solo gana o pierde carga si algo lo toca
        if (m === 'acercar' && e.n !== 0) electroscopioSolo = false;
      }
    });
    comprobar(bien, `${mat} · ${m}: hojas + esfera = total, dentro de lo que se dibuja`);
    if (m === 'acercar') comprobar(electroscopioSolo, `${mat}: sin tocar, la carga total sigue en 0`);
  }
  // contacto: la varilla y el electroscopio se reparten la carga sin crear ni perder electrones
  const inicial = -signo * C.EN_VARILLA;
  let conserva = true;
  for (let k = 0; k <= 1; k += 0.05) { const e = C.estado('contacto', mat, 2, k); if (Math.abs(e.n + e.varilla - inicial) > 1) conserva = false; }
  comprobar(conserva, `${mat}: contacto conserva los electrones entre varilla y electroscopio`);

  const a = C.estado('acercar', mat, 1, 1);
  comprobar(a.angulo > 20 && Math.sign(a.hojas) === -signo && Math.sign(a.esfera) === signo, `${mat}: al acercar, hojas con el signo de la varilla y esfera contrario`, `${a.hojas} ${a.esfera}`);
  comprobar(final('acercar', mat).angulo === 0, `${mat}: al alejar se cierran`);
  const c = final('contacto', mat);
  comprobar(Math.sign(-c.n) === signo && c.angulo > 15, `${mat}: por contacto queda del MISMO signo y abierto`, `${c.n}`);
  const d = C.estado('induccion', mat, 2, 1);
  comprobar(d.angulo === 0 && d.dedo, `${mat}: con el dedo las hojas se cierran`, `${d.angulo}`);
  const i = final('induccion', mat);
  comprobar(Math.sign(-i.n) === -signo && i.angulo > 15, `${mat}: por inducción queda de signo CONTRARIO y abierto`, `${i.n}`);
  comprobar(i.varilla === inicial, `${mat}: por inducción la varilla no pierde carga`);
  comprobar(C.METODOS.induccion.pasos.every((_, p) => C.frase('induccion', mat, p).length > 30), `${mat}: cada paso explica`);
}
comprobar(C.txCarga(4) === '−4' && C.txCarga(-4) === '+4' && C.txCarga(0) === '0 (neutra)', 'electrones de más = carga negativa');

for (const r of C.RIESGOS) {
  const ops = r.opciones ? r.opciones.map((o) => o[0]) : ['unica'];
  comprobar(ops.every((o) => C.frasesDe(r, o).length === r.pasos.length), `${r.id}: un texto por paso`);
  comprobar(r.consejos.length === 3, `${r.id}: tres consejos`);
}
console.log(mal ? `\n${mal} fallas` : '\nTodo bien');
process.exit(mal ? 1 : 0);
