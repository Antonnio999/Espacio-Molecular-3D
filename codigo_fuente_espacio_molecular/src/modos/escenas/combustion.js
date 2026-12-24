// OA 17 · Combustión completa e incompleta: el mechero (con la loza fría que atrapa agua y hollín), el motor de un
// auto en cuatro tiempos (con y sin convertidor catalítico) y el calefactor en una pieza cerrada o ventilada.
import * as THREE from 'three';
import { h, seccion, segmentado, interruptor, reproductor, ponerTexto, IC } from '../../ui.js';
import { texto, lista } from '../comun.js';
import { cierre, conPartes, cajaDe, v3 } from './taller.js';
import { enTramo, reordenar, molecula, fuego, nube, azar, PASOS_ENLACES, relatoEnlaces } from './reac_comun.js';
import { ecuacion } from './reac_datos.js';
import { vidrio } from './util.js';

const AIRE = {
  mucho: { eq: 'completa', t: 'Combustión completa', color: ['#2458E6', '#4F8CFF', '#A9D4FF'], alto: 1.1, hollin: 0,
    lugares: { r: [[0.4, 0.2], [0.4, 1.7], [0.4, -1.3]], p: [[5.6, 0.2], [5.6, 1.7], [5.6, -1.3]] },
    que: 'Llama azul: hay oxígeno de sobra. Se forman CO₂ y agua.' },
  poco: { eq: 'incompleta', t: 'Combustión incompleta', color: ['#E8641C', '#FFB01F', '#FFE08A'], alto: 1.35, hollin: 0.35,
    lugares: { r: [[0, 1.2], [0, -0.6], [1.9, 1.7], [1.9, 0.2], [1.9, -1.3]], p: [[4.9, 1.2], [4.9, -0.6], [6.8, 2], [6.8, 0.8], [6.8, -0.4], [6.8, -1.6]] },
    que: 'Llama amarilla: falta oxígeno. Se forma monóxido de carbono (CO), que es venenoso, y algo de hollín.' },
  casi: { eq: 'hollin', t: 'Muy incompleta: hollín', color: ['#B83A12', '#E8761C', '#FFB347'], alto: 1.65, hollin: 1,
    lugares: { r: [[0.4, 0.9], [0.4, -0.9]], p: [[5.6, 1.7], [5.6, 0.2], [5.6, -1.3]] },
    que: 'Llama naranja que humea: casi no hay oxígeno. Queda carbono sin quemar (hollín).' },
};

function mechero(app, fin) {
  return (tl, zona) => {
    const PISO = -2.8, X = -4.6;
    const metal = tl.mat({ color: '#8A93A3', metalness: 0.7, roughness: 0.3 });
    tl.cil(0.9, 0.3, metal, X, PISO + 0.15, 0);
    tl.cil(0.26, 1.9, metal, X, PISO + 1.25, 0);
    const collar = tl.cil(0.36, 0.34, tl.mat({ color: '#C8803C', metalness: 0.6, roughness: 0.35 }), X, PISO + 0.8, 0);
    const hueco = tl.bola(0.15, tl.mat({ color: '#17202E' }), X, PISO + 0.8, 0.33);
    const llama = fuego(tl, AIRE.mucho.color, X, PISO + 2.55, 0, 1.1);
    // loza blanca y fría sobre la llama: junta gotas de agua y, si falta aire, hollín
    const loza = tl.mat({ color: '#F4F6FA', roughness: 0.35 });
    tl.cil(1.45, 0.16, loza, X, 1.75, 0);
    tl.caja(1.6, 0.14, 0.3, metal, X - 2.1, 1.75, 0);
    const gotas = nube(tl, 18, tl.mat({ color: '#2F86DE', roughness: 0.1, transparent: true, opacity: 0.9 }));
    const negro = tl.mat({ color: '#17181C', roughness: 1, transparent: true, opacity: 0.92 });
    const tizne = tl.cil(1, 0.05, negro, X, 1.64, 0);
    const humo = nube(tl, 26, tl.mat({ color: '#2E323B', transparent: true, opacity: 0.55, depthWrite: false }));
    tl.cartel('Loza fría', 0.42, X, 2.3, 0.8);
    const aireT = tl.cartel('Entrada de aire abierta', 0.42, X, PISO - 0.55, 0.9);
    const titulo = tl.cartel(AIRE.mucho.t, 0.54, 3.1, 3.35, 0);
    const ec = tl.cartel(ecuacion('completa'), 0.54, 3.1, -3.05, 0);
    let elegido = 'mucho', reac = null, sub = null, t = 0, listo = false;
    const probadas = new Set();
    const rep = reproductor({ pasos: PASOS_ENLACES, accion: { texto: 'Reaccionar', icono: IC.play } });
    const que = h('p', { class: 'ptxt' }), relato = relatoEnlaces(fin);
    const poner = (id) => {
      elegido = id;
      const a = AIRE[id];
      llama.color(a.color);
      if (sub) tl.raiz.remove(sub);
      sub = new THREE.Group(); tl.raiz.add(sub);
      reac = reordenar(sub, a.eq, a.lugares, 0.72);
      tl.escribir(titulo, a.t); tl.escribir(ec, ecuacion(a.eq));
      tl.escribir(aireT, id === 'mucho' ? 'Entrada de aire abierta' : id === 'poco' ? 'Entrada de aire a medias' : 'Entrada de aire cerrada');
      collar.rotation.y = id === 'mucho' ? 0 : id === 'poco' ? 0.7 : 1.6;
      hueco.visible = id !== 'casi'; hueco.scale.setScalar(id === 'mucho' ? 0.15 : 0.08);
      ponerTexto(que, a.que);
      rep.reiniciar(); listo = false;
      relato.partir(`<b>${a.t}.</b> Apriete <b>Reaccionar</b> y mire qué moléculas se forman.`);
    };
    zona.append(
      texto('Una <b>combustión</b> necesita combustible (aquí metano, el gas natural), <b>oxígeno</b> y calor para partir. Cambie cuánto aire entra.'),
      seccion('Aire que entra', segmentado([['mucho', 'Mucho'], ['poco', 'Poco'], ['casi', 'Muy poco']], 'mucho', poner)),
      h('div', { 'data-dock': '' }, rep), que,
      texto('Se libera energía porque formar los enlaces del CO₂ y del H₂O entrega más de la que cuesta romper los del combustible y del O₂.'),
      texto('El <b>CO</b> no tiene color ni olor: por eso los artefactos a gas necesitan ventilación y mantención.', 'suave'));
    zona.querySelectorAll('.psec').forEach((s) => { s.dataset.rotulo = ''; });
    poner('mucho');
    app.extra.vida = { parte: 'mechero', aire: () => elegido, color: () => '#' + llama.mats[0].color.getHexString(), t: () => rep.estado().t };
    return {
      caja: () => cajaDe(-8, -3.7, 8.1, 3.8, 1.2),
      actualizar(dt) {
        dt = Math.min(dt, 1 / 20); t += dt;
        const e = rep.actualizar(dt);
        relato.seguir(e);
        reac.poner(e.total ? e.t / e.total : 0);
        const a = AIRE[elegido];
        llama.vivir(t, a.alto);
        gotas.poner((i) => [X + Math.cos(i * 2.4) * 1.15 * Math.sqrt(azar(i)), 1.62 - 0.05 * azar(i, 2), Math.sin(i * 2.4) * 1.15 * Math.sqrt(azar(i)) + 0.1, 0.06 + 0.06 * azar(i, 3)]);
        tizne.visible = a.hollin > 0; tizne.scale.x = tizne.scale.z = 0.5 + 0.8 * a.hollin;
        negro.opacity = 0.45 + 0.5 * a.hollin;
        humo.poner((i) => {
          if (i >= 26 * a.hollin) return null;
          const f = (t * 0.4 + azar(i)) % 1, lado = azar(i, 2) < 0.5 ? -1 : 1;
          return [X + lado * (0.3 + 1.9 * f), PISO + 4 + 1.6 * f, (azar(i, 3) - 0.5), 0.07 + 0.16 * f];
        });
        if (e.fin && !listo) {
          listo = true; probadas.add(elegido);
          if (probadas.size >= 2) fin.preguntar('completa');
        }
      },
    };
  };
}

const TIEMPOS = [
  { t: 'Admisión', dur: 3, que: 'El pistón baja y entran aire (O₂ y N₂) y gasolina.' },
  { t: 'Compresión', dur: 3, que: 'El pistón sube y aprieta la mezcla.' },
  { t: 'Explosión', dur: 3, que: 'La chispa enciende la mezcla: los gases calientes empujan el pistón hacia abajo.' },
  { t: 'Escape', dur: 3.5, que: 'El pistón sube y saca los gases por el tubo de escape.' },
];

function motor(app, fin) {
  return (tl, zona) => {
    const X = -3.6, ARRIBA = 2.1;
    const vid = tl.guardar(vidrio()); vid.opacity = 0.2;
    tl.cil(1.6, 4.2, vid, X, 0, 0, undefined, { abierto: true }).renderOrder = 4;
    const acero = tl.mat({ color: '#8A93A3', metalness: 0.75, roughness: 0.3 });
    tl.caja(3.5, 0.28, 2.4, acero, X, ARRIBA + 0.14, 0);
    const piston = tl.cil(1.52, 0.8, acero, X, 0, 0);
    const eje = v3(X, -3.1, 0);
    const volante = tl.toro(0.75, 0.13, acero, X, -3.1, 0);
    const biela = tl.varilla(v3(X, 0, 0), eje, 0.14, acero);
    tl.cil(0.14, 0.5, tl.mat({ color: '#F4F6FA' }), X, ARRIBA + 0.5, 0);
    const chispa = fuego(tl, ['#E8401C', '#FF8A1F', '#FFE08A'], X, ARRIBA - 0.75, 0.2, 0.9);
    // tubos y convertidor
    tl.varilla(v3(X - 1.5, ARRIBA, 0), v3(X - 3.6, ARRIBA + 0.9, 0), 0.22, tl.mat({ color: '#7FA7D9', roughness: 0.5 }));
    const caño = tl.mat({ color: '#6E7480', metalness: 0.5, roughness: 0.5 });
    tl.varilla(v3(X + 1.5, ARRIBA, 0), v3(1, 1.35, 0), 0.22, caño);
    const conv = tl.caja(2, 1.15, 1.2, tl.mat({ color: '#2E8B57', roughness: 0.5 }), 1.9, 1.15, 0);
    tl.varilla(v3(2.8, 1.15, 0), v3(5, 1.15, 0), 0.22, caño);
    const convT = tl.cartel('Convertidor catalítico', 0.42, 1.9, 2.15, 0.5);
    const salida = tl.cartel(' ', 0.46, 4.4, -0.1, 0.6);
    const tiempoT = tl.cartel(' ', 0.54, 2.6, 3.45, 0);
    tl.cartel('gasolina ≈ octano\n2 C₈H₁₈ + 25 O₂ → 16 CO₂ + 18 H₂O', 0.9, 3, -2.6, 0);
    // moléculas que viven dentro del cilindro
    const meter = (k, n) => Array.from({ length: n }, (_, i) => { const m = molecula(k, 0.42, false); tl.raiz.add(m); m.userData.i = i; return m; });
    const entran = [...meter('o2', 6), ...meter('n2', 4), ...meter('c4h10', 2)];
    const salen = [...meter('co2', 4), ...meter('h2o', 4), ...meter('n2', 4)];
    const sucios = [...meter('co', 2), ...meter('no', 2)];
    const limpios = [...meter('co2', 2), ...meter('n2', 2)];
    let conCat = true, t = 0, listo = false;
    const rep = reproductor({ pasos: TIEMPOS, accion: { texto: 'Arrancar', icono: IC.play } });
    const que = h('p', { class: 'ptxt' });
    zona.append(
      texto('El motor de un auto aprovecha una combustión muy rápida: los gases calientes <b>empujan un pistón</b>.'),
      h('div', { 'data-dock': '' }, rep, interruptor('Convertidor catalítico', true, (v) => { conCat = v; })), que,
      lista(['La combustión real no es perfecta: salen además <b>CO</b>, óxidos de nitrógeno (<b>NO</b>) y restos de gasolina.', 'El <b>convertidor catalítico</b> transforma buena parte de ellos en CO₂ y N₂.']),
      texto('La gasolina es una mezcla; las moléculas dibujadas son un ejemplo.', 'suave'));
    fin.decir('Apriete <b>Arrancar</b> y siga los cuatro tiempos del motor.');
    app.extra.vida = { parte: 'motor', piston: () => +piston.position.y.toFixed(2), cat: () => conCat, t: () => rep.estado().t };
    const dentro = (m, alto, i) => m.position.set(X + Math.cos(i * 2.4) * 1.05 * Math.sqrt(azar(i, 4)), alto, Math.sin(i * 2.4) * 0.9 * Math.sqrt(azar(i, 4)));
    return {
      caja: () => cajaDe(-7.6, -4.1, 7.2, 3.9, 1.2),
      actualizar(dt) {
        dt = Math.min(dt, 1 / 20); t += dt;
        const e = rep.actualizar(dt);
        const paso = e.paso, k = e.k;
        // posición del pistón: baja al admitir y al explotar; sube al comprimir y al expulsar
        const abajo = paso === 0 ? enTramo(k, 0, 0.9) : paso === 1 ? 1 - enTramo(k, 0, 0.9) : paso === 2 ? enTramo(k, 0.15, 0.9) : 1 - enTramo(k, 0, 0.9);
        const yP = ARRIBA - 1.1 - 2 * abajo;
        piston.position.y = yP;
        const giro = e.t * Math.PI / 3;
        const muñon = v3(X + Math.sin(giro) * 0.75, eje.y + Math.cos(giro) * 0.75, 0);
        biela.visible = true;
        biela.position.set((X + muñon.x) / 2, (yP + muñon.y) / 2, 0);
        const largo = Math.hypot(muñon.x - X, yP - muñon.y);
        biela.scale.y = largo; biela.rotation.z = Math.atan2(muñon.x - X, yP - muñon.y) * 1;
        volante.rotation.z = -giro;
        const techo = ARRIBA - 0.35, piso = yP + 0.65, medio = (i) => piso + (techo - piso) * azar(i, 6);
        entran.forEach((m, i) => {
          m.visible = !e.nuevo && (paso < 2 || (paso === 2 && k < 0.15));
          if (!m.visible) return;
          if (paso === 0) {
            const q = enTramo(k, i * 0.04, 0.55 + i * 0.04);
            m.position.set(X - 3.3, ARRIBA + 0.8, 0).lerp(v3(X + (azar(i, 4) - 0.5) * 2, medio(i), (azar(i, 5) - 0.5) * 1.6), q);
          } else dentro(m, medio(i), i);
          m.rotation.z = t * 1.5 + i;
        });
        chispa.vivir(t, paso === 2 && !e.fin ? Math.max(0, 1 - Math.abs(k - 0.2) * 3) * 1.3 : 0);
        const hay = (paso === 2 && k >= 0.15) || paso === 3;
        const todo = [...salen, ...sucios];
        todo.forEach((m, i) => {
          m.visible = hay && !e.nuevo;
          if (!m.visible) return;
          if (paso === 2) dentro(m, medio(i), i);
          else {
            const q = enTramo(k, i * 0.035, 0.45 + i * 0.035);
            const boca = v3(X + 1.5, ARRIBA - 0.2, 0), fuera = v3(1, 1.35, 0);
            if (q < 0.45) { dentro(m, medio(i), i); m.position.lerp(boca, q / 0.45); }
            else m.position.copy(boca).lerp(fuera, (q - 0.45) / 0.55);
            m.visible = q < 0.999;
          }
          m.rotation.z = t * 2 + i;
        });
        const cola = paso === 3 ? enTramo(k, 0.55, 1) : 0;
        const finales = conCat ? limpios : sucios;
        limpios.forEach((m) => { m.visible = false; });
        if (cola > 0) finales.forEach((m, i) => { m.visible = true; m.position.set(3.1 + 2.3 * cola + i * 0.55 - 0.8, 1.15 + (i % 2 ? 0.55 : -0.55) * cola, 0.3); });
        conv.visible = convT.visible = conCat;
        salida.visible = paso === 3 && k > 0.6;
        tl.escribir(salida, conCat ? 'Salen: CO₂, H₂O y N₂' : 'Salen: CO₂, H₂O, N₂, CO y NO');
        tl.escribir(tiempoT, e.nuevo ? 'Motor detenido' : `Tiempo ${paso + 1}: ${TIEMPOS[paso].t}`);
        ponerTexto(que, e.nuevo ? 'Cuatro tiempos que se repiten miles de veces por minuto.' : TIEMPOS[paso].que);
        if (e.fin && !listo) { listo = true; fin.preguntar('motor'); }
        if (!e.fin) listo = false;
      },
    };
  };
}

function calefactor(app, fin) {
  return (tl, zona) => {
    const PISO = -2.8;
    const muro = tl.mat({ color: '#E8E2D4', roughness: 0.95 }), piso = tl.mat({ color: '#B98B5E', roughness: 0.9 });
    tl.caja(10.4, 0.2, 2.8, piso, -1.6, PISO - 0.1, 0);
    tl.caja(10.4, 5.6, 0.16, muro, -1.6, 0, -1.4);
    // ventana: una hoja se desliza al abrirla
    const marco = tl.mat({ color: '#6B4A2E', roughness: 0.8 }), cielo = tl.mat({ color: '#9FD3F5', emissive: new THREE.Color('#5FA8D8'), emissiveIntensity: 0.25 });
    tl.caja(2.6, 2, 0.1, cielo, -4.6, 0.7, -1.28);
    [[-4.6, 1.75, 2.8, 0.14], [-4.6, -0.35, 2.8, 0.14], [-6, 0.7, 0.14, 2.2], [-3.2, 0.7, 0.14, 2.2]].forEach(([x, y, w, al]) => tl.caja(w, al, 0.16, marco, x, y, -1.2));
    const hojaM = tl.guardar(vidrio()); hojaM.opacity = 0.55;
    const hoja = new THREE.Group(); tl.raiz.add(hoja); hoja.position.set(-5.3, 0.7, -1.14);
    tl.caja(1.35, 1.9, 0.05, hojaM, 0, 0, 0, hoja); tl.caja(0.12, 1.9, 0.1, marco, 0.68, 0, 0, hoja);
    const ventT = tl.cartel('Ventana cerrada', 0.42, -4.6, 2.3, -1);
    // estufa
    const lata = tl.mat({ color: '#3A4558', metalness: 0.4, roughness: 0.45 });
    tl.caja(1.7, 1.9, 0.9, lata, -0.4, PISO + 0.95, -0.4);
    const rejilla = tl.mat({ color: '#FF7A2F', emissive: new THREE.Color('#FF5A1F'), emissiveIntensity: 0.6 });
    tl.caja(1.3, 0.8, 0.06, rejilla, -0.4, PISO + 0.9, 0.08);
    const llama = fuego(tl, ['#2458E6', '#4F8CFF', '#A9D4FF'], -0.4, PISO + 0.72, 0.15, 0.55);
    tl.cartel('Calefactor a gas', 0.4, -0.4, PISO - 0.6, 0.9);
    // persona
    const piel = tl.mat({ color: '#D9A27C', roughness: 0.8 }), ropa = tl.mat({ color: '#2E6FB0', roughness: 0.85 });
    tl.cil(0.45, 1.5, ropa, 2.3, PISO + 0.75, 0); tl.bola(0.42, piel, 2.3, PISO + 1.95, 0);
    // detector y barras
    const det = tl.cil(0.32, 0.18, tl.mat({ color: '#F4F6FA' }), 1.9, 2.1, -1.2); det.rotation.x = Math.PI / 2;
    const luz = tl.mat({ color: '#2E8B57', emissive: new THREE.Color('#2E8B57'), emissiveIntensity: 0.8 });
    tl.bola(0.11, luz, 1.9, 2.1, -1.02);
    const detT = tl.cartel('Detector de CO', 0.44, 1.9, 2.75, -0.8);
    const barra = (x, color, rot) => {
      tl.caja(0.62, 4, 0.2, tl.mat({ color: '#D5DBE5' }), x, -0.6, -0.1);
      const lleno = tl.caja(0.54, 1, 0.3, tl.mat({ color }), x, -0.6, 0);
      tl.cartel(rot, 0.42, x, -3.3, 0.4);
      return { poner: (v) => { lleno.scale.y = Math.max(0.02, 4 * v); lleno.position.y = -2.6 + 2 * v; }, valor: tl.cartel(' ', 0.4, x, 1.85, 0.4) };
    };
    const o2 = barra(4.6, '#E5484D', 'Oxígeno'), co = barra(6.5, '#5B667A', 'CO');
    const moleculas = Array.from({ length: 16 }, (_, i) => { const m = molecula(i % 2 ? 'co' : 'co2', 0.34, false); tl.raiz.add(m); return m; });
    const aire = nube(tl, 18, tl.mat({ color: '#6FB4EC', transparent: true, opacity: 0.75 }));
    let abierta = false, t = 0, listo = false;
    const rep = reproductor({ pasos: [{ t: 'Primera hora', dur: 3 }, { t: 'Segunda hora', dur: 3 }, { t: 'Tercera hora', dur: 3 }], accion: { texto: 'Encender', icono: IC.play } });
    const estado = h('p', { class: 'nota-estado', role: 'status' });
    zona.append(
      texto('Un calefactor <b>sin salida al exterior</b> usa el oxígeno de la pieza y deja sus gases adentro.'),
      h('div', { 'data-dock': '' }, rep, interruptor('Abrir la ventana', false, (v) => { abierta = v; rep.reiniciar(); })), estado,
      lista(['El <b>monóxido de carbono</b> no se ve ni se huele. Da dolor de cabeza, mareo y sueño, y puede matar.', 'Ventilar, hacer mantención, no dormir con la estufa encendida y usar un detector de CO.', 'Los calefactores con tiro al exterior sacan los gases de la casa.']),
      texto('Los niveles de las barras son ilustrativos.', 'suave'));
    fin.decir('Deje la ventana cerrada y apriete <b>Encender</b>. Después pruebe con la ventana abierta.');
    app.extra.vida = { parte: 'calefactor', abierta: () => abierta, co: () => nivelCO, t: () => rep.estado().t };
    let nivelCO = 0;
    return {
      caja: () => cajaDe(-7, -3.7, 7.3, 3.2, 1.4),
      actualizar(dt) {
        dt = Math.min(dt, 1 / 20); t += dt;
        const e = rep.actualizar(dt);
        const horas = e.total ? e.t / e.total : 0;
        const falta = abierta ? 0.04 * horas : horas;
        nivelCO = +(abierta ? 0.06 * horas : enTramo(horas, 0.25, 1) * 0.85).toFixed(3);
        o2.poner(0.9 - 0.38 * falta); co.poner(0.03 + nivelCO);
        tl.escribir(o2.valor, falta > 0.6 ? 'poco' : falta > 0.25 ? 'bajando' : 'normal');
        tl.escribir(co.valor, nivelCO > 0.45 ? 'peligro' : nivelCO > 0.15 ? 'subiendo' : 'bajo');
        const prendida = !e.nuevo;
        llama.vivir(t, prendida ? 1 : 0);
        llama.color(falta > 0.45 ? ['#E8641C', '#FFB01F', '#FFE08A'] : ['#2458E6', '#4F8CFF', '#A9D4FF']);
        rejilla.emissiveIntensity = prendida ? 0.6 : 0.05;
        hoja.position.x += ((abierta ? -3.95 : -5.3) - hoja.position.x) * Math.min(1, dt * 5);
        tl.escribir(ventT, abierta ? 'Ventana abierta' : 'Ventana cerrada');
        const alarma = nivelCO > 0.45;
        luz.color.set(alarma ? '#E5484D' : '#2E8B57'); luz.emissive.copy(luz.color);
        luz.emissiveIntensity = alarma ? 0.5 + 0.7 * Math.abs(Math.sin(t * 6)) : 0.8;
        tl.escribir(detT, alarma ? '¡Alarma de CO!' : 'Detector de CO');
        moleculas.forEach((m, i) => {
          const esCO = i % 2 === 1;
          m.visible = prendida && i / 16 < (abierta ? 0.25 : horas) && (!esCO || (!abierta && falta > 0.3));
          if (!m.visible) return;
          const f = (t * 0.09 + azar(i)) % 1;
          m.position.set(-0.4 + (azar(i, 2) - 0.5) * 9 * Math.min(1, f * 2), PISO + 2.1 + 2.6 * Math.min(1, f * 1.6) * azar(i, 3) + 0.3 * Math.sin(t + i), (azar(i, 4) - 0.5) * 1.6);
          if (abierta) m.position.lerp(v3(-4.6, 0.7, -0.9), f);
          m.rotation.z = t + i;
        });
        aire.poner((i) => {
          if (!abierta) return null;
          const f = (t * 0.3 + azar(i)) % 1;
          return [-4.6 + 4.6 * f, 0.9 - 2.4 * f + (azar(i, 2) - 0.5), -0.9 + 1.3 * f, 0.09];
        });
        ponerTexto(estado, e.nuevo ? 'La pieza parte con aire limpio.' : alarma ? 'Peligro: se acumuló monóxido de carbono. Hay que apagar, salir y ventilar.'
          : abierta ? 'Entra aire nuevo y los gases salen: hay oxígeno suficiente.' : e.fin ? 'El oxígeno bajó.' : 'El oxígeno se va gastando y los gases se acumulan.');
        estado.hidden = false;
        if (e.fin && !listo) { listo = true; if (!abierta) fin.preguntar('co'); }
        if (!e.fin) listo = false;
      },
    };
  };
}

export function escenaCombustion(app, grupo) {
  app.limitarGiro(v3(0, 0.14, 1), 60);
  const fin = cierre(app, 'cotidianas/combustion', [
    { id: 'completa', q: '¿Cuándo se forman monóxido de carbono y hollín?', op: ['Cuando falta oxígeno', 'Cuando sobra oxígeno', 'Siempre, en cualquier llama'], ok: 0,
      si: 'Con oxígeno suficiente la combustión es completa: solo CO₂ y agua.', no: 'Compare la llama azul con la amarilla.' },
    { id: 'motor', q: '¿Qué empuja el pistón del motor?', op: ['Los gases calientes que forma la combustión', 'La chispa de la bujía', 'La gasolina líquida'], ok: 0,
      si: 'La combustión forma muchas moléculas de gas muy calientes, que empujan hacia abajo.', no: 'La chispa solo enciende. Mire el tercer tiempo.' },
    { id: 'co', q: '¿Por qué es tan peligroso el monóxido de carbono?', op: ['No se ve ni se huele: uno no se da cuenta', 'Tiene un olor muy fuerte', 'Solo afecta a las plantas'], ok: 0,
      si: 'Se pega a la sangre en lugar del oxígeno. Por eso hay que ventilar y usar detector.', no: 'Piense en cómo sabría que está en la pieza.' },
  ]);
  const esc = conPartes(app, grupo, [['mechero', 'El mechero', mechero(app, fin)], ['motor', 'El motor', motor(app, fin)], ['calefactor', 'El calefactor', calefactor(app, fin)]], { titulo: 'Combustión' });
  return { ...esc, salir() { esc.salir(); fin.quitar(); } };
}
