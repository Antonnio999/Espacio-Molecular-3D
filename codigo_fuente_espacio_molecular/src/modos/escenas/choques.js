// OA 17 · Rapidez de una reacción: teoría de choques. Temperatura, cantidad de partículas, catalizador y superficie de
// contacto, con gráfico en vivo y la curva de la prueba anterior para comparar. Desde la 1.7.0 parte en el experimento de la papa (espuma.js) y esta
// caja es «Ver el modelo»: su botón conserva la clave de antes, porque de ella dependen los enlaces y QR de la 1.6.0.
import * as THREE from 'three';
import { h, seccion, segmentado, interruptor, reproductor, ponerTexto, IC } from '../../ui.js';
import { texto, lista } from '../comun.js';
import { cierre, conPartes, cajaDe, v3 } from './taller.js';
import { graficoVivo } from './grafico_vivo.js';
import { simular, productosEn, superficie, CAJA, DURA, PASO, RADIO, UNION, LADO, cubos } from './choques_calc.js';
import { sonido } from '../../sonido.js';
import { papa } from './espuma.js';

const NOMBRE = { fria: 'fría', templada: 'templada', caliente: 'caliente' };

// una escena de choques: tipo 'gas' (A + B → AB) o 'solido' (A se encuentra con un sólido B)
function montaje(app, fin, tipo) {
  return (tl, zona) => {
    const gas = tipo === 'gas';
    const st = { temp: 'templada', muchas: false, catalizador: false, trozos: 1 };
    const marco = tl.mat({ color: '#8A93A3', metalness: 0.4, roughness: 0.4 });
    const W = CAJA.x1 - CAJA.x0, H = CAJA.y1 - CAJA.y0, cx = (CAJA.x0 + CAJA.x1) / 2, cy = (CAJA.y0 + CAJA.y1) / 2;
    [[cx, CAJA.y0 - 0.06, W + 0.24, 0.12], [cx, CAJA.y1 + 0.06, W + 0.24, 0.12], [CAJA.x0 - 0.06, cy, 0.12, H], [CAJA.x1 + 0.06, cy, 0.12, H]]
      .forEach(([x, y, w, al]) => tl.caja(w, al, 0.6, marco, x, y, 0));
    const fondo = tl.basico({ color: '#FF8A1F', transparent: true, opacity: 0, depthWrite: false });
    tl.caja(W, H, 0.05, fondo, cx, cy, -0.5);
    const mA = tl.mat({ color: '#2563D9', roughness: 0.35 }), mB = tl.mat({ color: '#F08A24', roughness: 0.35 }), mHalo = tl.basico({ color: '#1F8A4C', transparent: true, opacity: 0.3, depthWrite: false });
    const N = 40;
    const bolas = Array.from({ length: N }, () => tl.bola(RADIO, mA, 0, 0, 0));
    const geoCubo = tl.guardar(new THREE.BoxGeometry(LADO * 0.92, LADO * 0.92, LADO * 0.92));
    // el producto es la A y la B que chocaron, ahora unidas: cada una conserva su color. El halo verde, detrás, solo avisa «producto»
    const socios = Array.from({ length: N }, () => (gas ? tl.bola(RADIO, mB, 0, 0, 0) : tl.malla(geoCubo, mB, 0, 0, 0)));
    const halos = Array.from({ length: N }, () => { const o = tl.bola(1, mHalo, 0, 0, 0); o.scale.set(RADIO * 2.35, RADIO * 1.8, 0.01); return o; });
    const piezas = gas ? [] : Array.from({ length: 64 }, () => tl.malla(geoCubo, mB, 0, 0, 0));
    // leyenda de colores sobre la caja
    const cuboB = (x) => { const o = tl.malla(geoCubo, mB, x, 3.2, 0); o.scale.setScalar(0.9); return o; };
    const ley = (x, dibujar, t, ancho = 0.35) => { dibujar(x); tl.cartel(t, 0.5, x + ancho, 3.2, 0).center.set(0, 0.5); };
    ley(CAJA.x0 + 0.3, (x) => tl.bola(0.2, mA, x, 3.2, 0), 'A');
    ley(CAJA.x0 + 2, (x) => (gas ? tl.bola(0.2, mB, x, 3.2, 0) : cuboB(x)), gas ? 'B' : 'B (sólido)');
    ley(CAJA.x0 + 5.2, (x) => { tl.bola(0.2, mA, x - 0.13, 3.2, 0); if (gas) tl.bola(0.2, mB, x + 0.15, 3.2, 0.04); else cuboB(x + 0.2); const o = tl.bola(1, mHalo, x + 0.02, 3.2, -0.3); o.scale.set(0.54, 0.38, 0.01); }, gas ? 'producto AB' : 'producto', 0.6);
    const contador = tl.cartel(' ', 0.52, 0, -3.55, 0);

    let sim = null, antes = null, t = 0, listo = false, mirando = null;
    const rep = reproductor({ pasos: [{ t: 'Dejar que choquen', dur: DURA }], accion: { texto: 'Mezclar', icono: IC.play } });
    const g = graficoVivo(app, {
      titulo: 'Producto que se forma', ejeX: 'segundos', ejeY: 'productos', x: [0, DURA], y: [0, gas ? 20 : 40], unidad: '', decimales: 0,
      series: [{ nombre: 'Ahora', color: '#1F8A4C' }],
      alExplorar: (x) => { if (mirando === null) mirando = rep.estado().t; rep.fijar(Math.max(0.001, x)); },
      alSalir: () => { if (mirando === null) return; rep.fijar(mirando); mirando = null; },
      puedeExplorar: () => !rep.estado().andando,
    });
    const condiciones = () => (gas ? `temperatura ${NOMBRE[st.temp]}, ${st.muchas ? 'muchas' : 'pocas'} partículas${st.catalizador ? ', con catalizador' : ''}`
      : `${{ 1: 'un trozo', 4: 'en trozos', 16: 'molido' }[st.trozos]}, temperatura ${NOMBRE[st.temp]}`);
    let condAnterior = '';
    function armar() {
      if (sim && rep.estado().t > 2) { // la prueba que se hizo queda dibujada para comparar
        const hasta = rep.estado().t;
        antes = [];
        for (let x = 0; x <= hasta + 1e-6; x += 0.5) antes.push([x, productosEn(sim, x)]);
        condAnterior = sim.condiciones;
      }
      sim = simular({ tipo, ...st });
      sim.condiciones = condiciones();
      rep.reiniciar(); mirando = null; listo = false;
      g.limpiar(); g.referencia(antes);
      piezas.forEach((c) => { c.visible = true; });
      if (!gas) cubos(st.trozos).forEach((c, i) => piezas[i].position.set(c.x, c.y, 0));
      fin.decir(gas ? 'Apriete <b>Mezclar</b>. Después cambie <b>una sola cosa</b> y compare las curvas.' : 'El sólido tiene la misma cantidad de B en los tres casos. Apriete <b>Mezclar</b> y compare.');
    }
    const estado = h('p', { class: 'nota-estado', role: 'status' });
    const seg = (ops, v, poner) => segmentado(ops, v, (x) => { poner(x); armar(); });
    const controles = [
      seccion('Temperatura', seg([['fria', 'Fría'], ['templada', 'Templada'], ['caliente', 'Caliente']], 'templada', (v) => { st.temp = v; })),
      ...(gas ? [seccion('Partículas', seg([['no', 'Pocas'], ['si', 'Muchas']], 'no', (v) => { st.muchas = v === 'si'; }))] : [seccion('Sólido B', seg([['1', 'Un trozo'], ['4', 'En trozos'], ['16', 'Molido']], '1', (v) => { st.trozos = +v; }))]),
    ];
    zona.append(
      texto(gas ? 'Para reaccionar, las partículas tienen que <b>chocar</b> y hacerlo <b>con suficiente energía</b>. No todos los choques sirven.'
        : 'A solo puede chocar con los cubitos de B que están <b>por fuera</b>: la <b>superficie de contacto</b>.'),
      ...controles,
      h('div', { 'data-dock': '' }, rep, ...(gas ? [interruptor('Catalizador', false, (v) => { st.catalizador = v; armar(); })] : [])),
      estado,
      lista(gas ? ['En la casa: el refrigerador hace más lenta la descomposición de la comida.', 'En el cuerpo: las <b>enzimas</b> son catalizadores.']
        : ['Una pastilla efervescente molida burbujea antes que entera.', 'Se hacen astillas para prender el fuego.']));
    armar();
    app.extra.vida = { parte: tipo, productos: () => sim.fotos[Math.round(rep.estado().t / PASO)]?.productos ?? sim.fotos[sim.fotos.length - 1].productos, cond: () => ({ ...st }), anterior: () => (antes ? antes[antes.length - 1][1] : null), superficie: () => superficie(st.trozos), t: () => rep.estado().t };
    let oido = null; // [choques, productos] del cuadro anterior
    return {
      caja: () => cajaDe(-6, -4, 6, 3.6, 0.8),
      actualizar(dt) {
        dt = Math.min(dt, 1 / 20); t += dt;
        const e = rep.actualizar(dt);
        const f = sim.fotos[Math.min(sim.fotos.length - 1, Math.round(e.t / PASO))];
        bolas.forEach((b, i) => {
          const est = i < sim.n ? f.est[i] : 3;
          b.visible = est !== 3; socios[i].visible = halos[i].visible = est === 2;
          if (est === 3) return;
          // al unirse nadie cambia de color: la que sigue moviéndose es la misma A (o B) de la partida
          const eraB = sim.fotos[0].est[i] === 1, x = f.pos[2 * i], y = f.pos[2 * i + 1];
          b.material = eraB ? mB : mA;
          b.position.set(x, y, 0);
          if (est !== 2) return;
          // unido es más ancho que una partícula sola: junto a la pared se dibuja un poco más adentro, para no atravesarla
          const M = RADIO * (1 + UNION), xu = Math.max(CAJA.x0 + M, Math.min(CAJA.x1 - M, x));
          b.position.x = xu - RADIO * UNION; halos[i].position.set(xu, y, -RADIO - 0.03); // detrás: así no tiñe a A ni a B
          if (gas) socios[i].material = eraB ? mA : mB;
          socios[i].position.set(xu + RADIO * (gas ? UNION : 0.85), y, gas ? 0 : 0.05);
        });
        piezas.forEach((c, k) => { c.visible = f.vivos ? f.vivos[k] : true; });
        fondo.opacity = st.temp === 'caliente' ? 0.12 : 0;
        if (st.temp === 'fria') { fondo.color.set('#2B6FE0'); fondo.opacity = 0.1; } else fondo.color.set('#FF8A1F');
        if (e.andando && oido && f.choques >= oido[0]) { // un pulso por choque; si dio producto, el encaje
          if (f.productos > oido[1]) sonido.tocar('enlace', { nivel: 0.6 }); else if (f.choques > oido[0]) sonido.tocar('choque', { x: Math.random() });
        }
        oido = [f.choques, f.productos];
        g.poner(e.t, [f.productos]);
        g.frase(e.nuevo ? (antes ? `Línea punteada: la prueba anterior (${condAnterior}).` : 'La curva sube más rápido cuando la reacción es más rápida.')
          : antes ? `Punteada: ${condAnterior}. Continua: ${sim.condiciones}.` : `Condiciones: ${sim.condiciones}.`);
        tl.escribir(contador, `Productos: ${f.productos} · choques entre A y B: ${f.choques}`);
        ponerTexto(estado, e.fin ? `En ${DURA} segundos se formaron ${f.productos} productos.` : e.nuevo ? 'Todo listo para mezclar.' : 'Cuente cuántos choques dan producto.');
        estado.hidden = false;
        if (e.fin && !listo) {
          listo = true;
          if (!gas) fin.preguntar('superficie'); else if (st.catalizador) fin.preguntar('cata'); else fin.preguntar('rapidez');
        }
      },
      salir() { g.quitar(); },
    };
  };
}

export function escenaChoques(app, grupo) {
  app.limitarGiro(v3(0, 0.1, 1), 45);
  const fin = cierre(app, 'cotidianas/rapidez', [
    { id: 'rapidez', q: '¿Cuándo es más rápida una reacción?', op: ['Cuando hay más choques con suficiente energía', 'Cuando las partículas están quietas', 'Cuando hace más frío'], ok: 0,
      si: 'Más temperatura o más partículas significa más choques útiles cada segundo.', no: 'Compare las curvas al cambiar la temperatura.' },
    { id: 'cata', q: '¿Qué hace un catalizador?', op: ['Facilita que los choques den producto, sin gastarse', 'Agrega más partículas de A', 'Cambia el producto por otro'], ok: 0,
      si: 'Baja la energía que necesita el choque. Al final se forma lo mismo, pero antes.', no: 'Mire cuántos choques sirven con y sin catalizador.' },
    { id: 'superficie', q: '¿Por qué el sólido molido reacciona más rápido?', op: ['Porque tiene más superficie donde chocar', 'Porque hay más cantidad de B', 'Porque pesa menos'], ok: 0,
      si: 'Es la misma cantidad de B, pero con muchas más caras a la vista.', no: 'Cuente los cubitos: son los mismos en los tres casos.' },
  ]);
  const esc = conPartes(app, grupo, [['espuma', 'Papa y espuma', papa(app, fin)], ['factores', 'Ver el modelo', montaje(app, fin, 'gas')], ['superficie', 'Superficie', montaje(app, fin, 'solido')]], { titulo: 'Rapidez de reacción' }), [papas, caja] = ['espuma', 'factores'].map((id) => app.panel.querySelector(`[data-vistas] [data-v="${id}"]`)); // se buscan ahora: después pasan a la barra
  caja.dataset.clave = 'Temperatura y más'; papas.dataset.viaja = ''; app.ganchos.alAbrirEnlace = (trae) => { if (!trae) caja.click(); }; // un enlace de antes abre donde abría
  return { ...esc, salir() { esc.salir(); fin.quitar(); } };
}
