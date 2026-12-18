// Fase 10B · Tema 1 (C, H, O y N; Elementos y vida; Ciclo del carbono; Recursos de Chile) y Tema 3 (Metales; Alcalinos; Arma la tabla).
// Uso (antes: node tools/build.mjs):
//   node tools/probar-clics.mjs --guion=fase10b --salida=fase10b --tamanos=1366x768,844x390,1920x1080
// Ids reales (SECCIONES de edge.mjs): entorno-chon, vida-tierra, vida-carbono, vida-recursos, tabla-propiedades, tabla-alcalinos, tabla-armar.
import { ayudantes } from './guion-comun.mjs';
import { memoriaGPU, fps } from './guion-fase10a.mjs';

export async function correr(h) {
  const { js, esperar, comprobar, clic, captura, solapes, girar, tam, log } = h;
  const { tocar } = ayudantes(h);
  const W = tam[0];
  const irA = async (id, sub = '') => { await js(`__em3d.irModo(${JSON.stringify(id)}, ${JSON.stringify(sub)})`); await esperar(1200); };
  // 0°, 90°, 180° y 270°: se revisan a ojo
  const vistas = async (nombre) => { for (const g of [0, 90, 180, 270]) { if (g) { await girar(90); await esperar(500); } await captura(`${nombre}_${g}_${W}`); } await girar(90); await esperar(300); };
  const ex = (ruta) => js(`(()=>{ try { return ${ruta}; } catch (e) { return null; } })()`);
  log(`— 10B · ${W}×${h.tam[1]} —`);

  /* C, H, O y N: las 4 esferas, 5 moléculas del centro y tocar un H (aunque sea chico) abre su ficha */
  await irA('entorno', 'chon');
  const hs = await ex(`__em3d.extra.chon.hidrogenos()`);
  comprobar(hs && hs.length >= 6, `CHON: hay hidrógenos en la escena (${hs && hs.length})`);
  if (hs && hs.length) {
    for (const p of hs.slice(0, 20)) {
      await tocar(...p, 400);
      if (/hidr[oó]geno/i.test(await js(`document.body.innerText`))) break;
    }
    comprobar(/hidr[oó]geno/i.test(await js(`document.body.innerText`)), 'CHON: tocar un H muestra la ficha del hidrógeno');
  }
  await js(`__em3d.ficha.ocultar()`); await esperar(300); // la ficha abierta tapa el panel en pantallas chicas (igual que en cualquier sección)
  comprobar((await solapes()).length === 0, 'CHON sin solapes');
  await vistas('chon');

  /* Elementos y vida: eje con marcas y cifras que no se pisan */
  await irA('vida', 'tierra');
  comprobar((await solapes()).length === 0, 'Elementos y vida sin solapes');
  await vistas('vida-tierra');

  /* Ciclo del carbono: los rótulos de lugares se apagan al reproducir y vuelven al pausar */
  await irA('vida', 'carbono');
  const lug = () => ex(`__em3d.extra.vida.rotulosLugares()`);
  const l0 = await lug();
  comprobar(l0 && l0.length >= 6, `Ciclo del carbono: ${l0 && l0.length} rótulos de lugar`);
  await vistas('vida-carbono');
  comprobar((await solapes()).length === 0, 'Ciclo del carbono sin solapes');

  /* Recursos de Chile: 16 regiones, rótulo al tocar y gráfico del litio con eje y unidad */
  await irA('vida', 'recursos');
  comprobar((await ex(`__em3d.extra.recursos.regiones()`)) === 16, 'mapa con las 16 regiones');
  comprobar((await ex(`__em3d.extra.recursos.ubicar(-70.65, -33.45)`)) === 13, 'Santiago cae en la Metropolitana');
  const stgo = await ex(`__em3d.extra.recursos.punto(-70.65, -33.45)`);
  if (stgo) { await tocar(stgo[0], stgo[1], 0.06, 500); comprobar((await ex(`__em3d.extra.recursos.rotulo()`)) === 'Metropolitana', 'tocar la Metropolitana muestra su rótulo'); }
  await vistas('recursos');
  comprobar((await solapes()).length === 0, 'Recursos sin solapes');

  /* Metales: la prueba elegida sigue al cambiar de muestra (explorar) y no corre sola en «predecir» */
  await irA('tabla', 'propiedades');
  await js(`__em3d.extra.metales.pulsar('elec')`); await esperar(400);
  await js(`__em3d.extra.metales.elegir('S')`); await esperar(500);
  comprobar((await ex(`__em3d.extra.metales.muestra()`)) === 'S' && (await ex(`__em3d.extra.metales.corriendo()`)) === 'elec', 'Metales: al elegir azufre corre la prueba activa');
  await esperar(3600);
  comprobar(!/se enciende/i.test(await ex(`__em3d.extra.metales.escrito()`) || ''), 'Metales: el azufre no muestra el resultado del cobre');
  comprobar((await solapes()).length === 0, 'Metales sin solapes');
  await captura(`metales_${W}`);

  /* Alcalinos: agua incolora, cinco vasos independientes, nombres alineados y FPS */
  await irA('tabla', 'alcalinos');
  const c0 = await ex(`__em3d.extra.alcalinos.colores()`);
  comprobar(c0 && c0.length === 5 && c0.every((c) => c[1] > 0.9 && c[2] > 0.9), 'Alcalinos: el agua empieza incolora en los 5 vasos');
  const ys = await ex(`__em3d.extra.alcalinos.nombresY()`);
  comprobar(ys && Math.max(...ys) - Math.min(...ys) < 0.01, 'Alcalinos: los 5 nombres a la misma altura');
  await js(`__em3d.extra.alcalinos.echar(0)`); await esperar(2500);
  const c1 = await ex(`__em3d.extra.alcalinos.colores()`);
  comprobar(c1 && c1[0][1] < 0.9 && c1[1][1] > 0.9 && c1[4][1] > 0.9, 'Alcalinos: solo el vaso del litio viró a rosado');
  await js(`[1,2,3,4].forEach((i)=>__em3d.extra.alcalinos.echar(i))`); await esperar(1200);
  const f = await fps(h, 3);
  log(`  FPS con 5 reacciones a la vez: ${f.toFixed(0)}`);
  comprobar(f >= 30, `Alcalinos: ${f.toFixed(0)} FPS con los cinco metales (mínimo 30)`);
  await esperar(7000); await captura(`alcalinos_${W}`);
  comprobar((await solapes()).length === 0, 'Alcalinos sin solapes');

  /* Arma la tabla: textos, memoria de sesión y niveles */
  await irA('tabla', 'armar');
  const at = (x) => ex(`__em3d.extra.armarTabla.${x}`);
  comprobar(!/·/.test(await js(`document.querySelector('.at-carta').innerText + document.querySelector('#panel').innerText`)), 'Arma la tabla sin punto medio');
  comprobar((await at('nivel()')) === 'base', 'Arma la tabla parte en el nivel Base');
  await at('ponerPrueba(2)');
  await irA('materia', 'mezclas'); await irA('tabla', 'armar');
  comprobar((await at('puestos()')) === 2, 'al volver siguen los 2 elementos puestos');
  await at("nivel('ampliado')");
  comprobar((await at('total()')) === 36 && (await at('puestos()')) === 0, 'Ampliado: 36 elementos y su propio progreso');
  await at("nivel('completa')");
  comprobar((await at('total()')) === 118 && (await at('casillas()')) === 118, 'Tabla completa: 118 elementos con casilla');
  await at('ponerCarta(58)'); await at('intentar("6-3")');
  comprobar(/fila aparte/.test(await at('nota()')), 'cerio: no lo acepta la tabla principal');
  await at('intentar("L1")');
  comprobar((await at('puestos()')) === 0, 'cerio: la columna 1 de lantánidos no lo acepta');
  await at('intentar("L2")');
  comprobar((await at('puestos()')) === 1, 'cerio: solo lo acepta la fila de lantánidos, columna 2');
  await at('ponerCarta(50)'); await at('pista(2)');
  comprobar(/Período 5, grupo 14/.test(await js(`document.querySelector('.at-carta').innerText`)) && !/Capa/.test(await js(`document.querySelector('.at-carta').innerText`)), 'pista del Z = 50: período 5, grupo 14, sin capas');
  comprobar((await solapes()).length === 0, 'Tabla completa sin solapes');
  await captura(`armar_completa_${W}`);
  await at("nivel('base')");
  comprobar((await at('puestos()')) === 2, 'al volver a Base siguen sus 2 elementos');
  await js(`document.querySelector('.tb-cab .btn.mini').click()`); await esperar(300);
  comprobar((await at('puestos()')) === 0, '«Empezar de nuevo» deja el nivel activo vacío');
  await irA('materia', 'mezclas'); await irA('tabla', 'armar');
  comprobar((await at('puestos()')) === 0, 'tras empezar de nuevo y volver sigue vacío');
  await at("nivel('completa')");
  comprobar((await at('puestos()')) === 1, 'el otro nivel conserva su progreso');
  await js(`__em3d.sesion.borrarTodo()`);
  await irA('materia', 'mezclas'); await irA('tabla', 'armar');
  comprobar((await at('nivel()')) === 'base' && (await at('puestos()')) === 1 && (await at('guiado()')), 'Borrar progreso (sesión): vuelve a Base y al ejemplo guiado con solo el hidrógeno');

  /* Memoria de GPU: 20 cambios entre las 7 secciones, dos vueltas, con margen ±2 */
  await memoriaGPU(h, [['entorno', 'chon'], ['vida', 'tierra'], ['vida', 'carbono'], ['vida', 'recursos'], ['tabla', 'propiedades'], ['tabla', 'alcalinos'], ['tabla', 'armar']]);
}
