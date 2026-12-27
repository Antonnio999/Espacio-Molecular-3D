// Fase 10A · pruebas puras: letreros con tope, reproductor que pausa al elegir paso, registro de efímeros.
import assert from 'node:assert/strict';
import { factorAlto, pisa, dentro, elegirHueco, tapado, tapaCaja, masCercano, topeAgranda, decidirLugar, fueraDeVista, guiaHasta } from '../../src/letreros_calc.js';
import { irPaso, estado, avanzar, total } from '../../src/reproductor_calc.js';
import { crearEfimeros } from '../../src/efimeros.js';
import { limitesTramo } from '../../src/momentos_calc.js';
let n = 0; const ok = (c, m) => { assert.ok(c, m); n++; };
// letreros
ok(factorAlto(8) > 1 && factorAlto(8) <= 1.9, 'agranda lo chico, con tope 1,9');
ok(factorAlto(30) === 1, 'tamaño legible no se toca');
ok(Math.abs(factorAlto(200) * 200 - 64) < 1e-9, 'lo gigante se achica a 64 px');
ok(factorAlto(0) === 1 && factorAlto(NaN) === 1, 'sin medida: factor 1');
const area = { x0: 0, x1: 800, y0: 60, y1: 500 };
ok(dentro({ x: 10, y: 70, w: 100, h: 20 }, area), 'dentro del área');
ok(!dentro({ x: 10, y: 490, w: 100, h: 30 }, area), 'bajo la barra queda fuera');
const a = { x: 100, y: 100, w: 120, h: 24 };
ok(pisa(a, { x: 110, y: 105, w: 120, h: 24 }) && !pisa(a, { x: 300, y: 100, w: 50, h: 24 }), 'pisa detecta choque real');
const h = elegirHueco(a, [{ x: 100, y: 100, w: 120, h: 24 }], area);
ok(h && !pisa(h, { x: 100, y: 100, w: 120, h: 24 }), 'encuentra hueco libre');
const abajo = elegirHueco({ x: 100, y: 480, w: 120, h: 24 }, [], area);
ok(abajo && abajo.y + abajo.h <= 504, 'un letrero bajo la barra sube al área libre');
const b = { x: 300, y: 200, w: 120, h: 24 };
const bloque = [{ ...b }, { x: 300, y: 200 - 1.08 * 24, w: 120, h: 24 }, { x: 300, y: 200 + 1.08 * 24, w: 120, h: 24 }, { x: 300, y: 200 - 2.16 * 24, w: 120, h: 24 }];
const lado = elegirHueco(b, bloque, area);
ok(lado && Math.abs(Math.abs(lado.dx) - 1.08 * 120) < 1e-9 && lado.dy === 0 && !bloque.some((o) => pisa(lado, o)), 'arriba y abajo ocupados: se separa en horizontal sin pisar');
ok(elegirHueco(b, bloque, area, [[0.6, 0], [-0.6, 0]]) === null, 'con solo ±0,6 dos letreros del mismo ancho se siguen pisando');
ok(elegirHueco({ x: 0, y: 60, w: 800, h: 440 }, [{ x: 0, y: 60, w: 800, h: 440 }], area) === null, 'sin hueco: null');
// letreros que vuelven a su lugar (1.3.0)
const NADA = { lugar: null, ocupadoDesde: null, casaDesde: null };
const vecino = { x: 300, y: 200, w: 120, h: 24 };
const enCasa = (d) => !!d.lugar && d.lugar.kx === 0 && d.lugar.ky === 0;
let d = decidirLugar(b, NADA, [], area, 0);
ok(enCasa(d), 'sin nadie cerca parte en su lugar');
d = decidirLugar(b, NADA, [vecino], area, 0);
ok(d.lugar && !enCasa(d), 'si choca al entrar, se corre');
const corrido = d.lugar;
d = decidirLugar(b, d, [vecino], area, 5);
ok(d.lugar === corrido && d.casaDesde === null, 'mientras su lugar siga ocupado se queda donde está');
d = decidirLugar(b, d, [], area, 6);
ok(d.lugar === corrido && d.casaDesde === 6, 'su lugar se desocupa: espera un momento');
ok(decidirLugar(b, d, [vecino], area, 6.1).casaDesde === null, 'si se vuelve a ocupar, la espera parte de cero');
d = decidirLugar(b, d, [], area, 6.1);
ok(d.lugar === corrido, 'todavía no pasa la espera');
d = decidirLugar(b, d, [], area, 6.3);
ok(enCasa(d), 'pasada la espera, vuelve a su lugar');
// en el límite no va y viene: un vecino que pisa un 10 % no lo saca de su lugar, pero tampoco lo deja volver
const roce = { x: 300, y: 200 + 24 * 0.9, w: 120, h: 24 };
let saltos = 0, x = decidirLugar(b, NADA, [vecino], area, 0);
for (let t = 0; t < 40; t++) { const y = decidirLugar(b, x, [t % 2 ? roce : { ...roce, y: roce.y - 2 }], area, t * 0.1); if (y.lugar !== x.lugar) saltos++; x = y; }
ok(saltos <= 1, `no parpadea en el límite (${saltos} cambios)`);
ok(enCasa(decidirLugar(b, { ...NADA, lugar: { kx: 0, ky: 0 } }, [roce], area, 1)), 'un roce chico no lo mueve de su lugar');
d = decidirLugar(b, { ...NADA, lugar: { kx: 0, ky: 0 } }, [vecino], area, 1);
ok(enCasa(d) && d.ocupadoDesde === 1, 'si le ocupan el lugar, primero espera');
ok(!enCasa(decidirLugar(b, d, [vecino], area, 1.3)), 'y después cede a quien tiene prioridad');
// el cartel de arriba es un recuadro fijo: ni un roce de 10 %
ok(!pisa(b, roce) && pisa(b, { ...roce, umbral: 0.02 }), 'a un recuadro de la interfaz no se lo pisa ni un poco');
ok(decidirLugar({ x: 0, y: 60, w: 800, h: 440 }, NADA, [{ x: 0, y: 60, w: 800, h: 440 }], area, 0).lugar === null, 'si no cabe en ninguna parte: null');
// cámara movida por la persona (1.4.1): el letrero sigue a su punto; no se sujeta a ningún borde ni se va lejos
const orilla = { x: 760, y: 200, w: 120, h: 24 }, bajo = { x: 300, y: 700, w: 120, h: 24 };
ok(!enCasa(decidirLugar(orilla, NADA, [], area, 0)) && enCasa(decidirLugar(orilla, NADA, [], null, 0, 0.25, 78)), 'al borde: en la vista de entrada busca lugar; con la cámara movida se queda en su punto');
ok(enCasa(decidirLugar(bajo, { ...NADA, lugar: { kx: 0, ky: 0 } }, [], null, 3, 0.25, 78)), 'fuera de la zona libre tampoco se lo lleva a ella');
const lejano = { lugar: { kx: 1.08, ky: 0 }, ocupadoDesde: null, casaDesde: null };
ok(enCasa(decidirLugar(b, lejano, [], null, 1, 0.25, 78)), 'el que estaba corrido lejos vuelve de inmediato a su punto');
const cedido = decidirLugar(b, lejano, [vecino], null, 1, 0.25, 78).lugar;
ok(cedido && Math.hypot(cedido.kx * b.w, cedido.ky * b.h) <= 78, 'si su punto está ocupado se corre muy poco');
const muro = [-2.16, -1.08, 0, 1.08].map((k) => ({ x: 200, y: 200 + k * 24, w: 320, h: 24 }));
ok(decidirLugar(b, NADA, muro, null, 0, 0.25, 78).lugar === null && decidirLugar({ ...b, w: 60 }, NADA, [{ ...b, w: 60 }], null, 0, 0.25, 78).lugar, 'y si ahí tampoco cabe, se apaga');
const ventana = { x0: 56, y0: 0, x1: 1366, y1: 718 };
ok(fueraDeVista(null, b, ventana), 'su punto quedó detrás de la cámara: se apaga');
ok(!fueraDeVista({ x: 300, y: 200 }, b, ventana) && fueraDeVista({ x: 20, y: 200 }, b, ventana) && fueraDeVista({ x: 300, y: 740 }, b, ventana), 'su punto salió de la vista (o quedó tras una franja): se apaga');
ok(fueraDeVista({ x: 60, y: 200 }, { x: 0, y: 190, w: 120, h: 24 }, ventana) && !fueraDeVista({ x: 90, y: 200 }, { x: 40, y: 190, w: 120, h: 24 }, ventana), 'un texto cortado por la mitad se apaga; uno apenas cortado, no');
ok(!fueraDeVista({ x: 60, y: 200 }, { x: 60, y: 200, w: 120, h: 24 }, ventana) && fueraDeVista({ x: 60, y: 200 }, { x: 60, y: 200, w: 120, h: 24 }, ventana, true), 'en el borde no parpadea: para volver tiene que entrar un poco más');
// tope en pantallas bajas
ok(topeAgranda(5.6, 260) > 1.9 && 5.6 * factorAlto(5.6, { agranda: topeAgranda(5.6, 260) }) >= 13, 'en pantalla baja un texto de 5,6 px llega a 13');
ok(topeAgranda(3, 260) === 2.8 && topeAgranda(9, 260) === 1.9, 'con tope 2,8 y sin bajar de lo normal');
ok(topeAgranda(5.6, 566) === 1.9 && topeAgranda(5.6, 800) === 1.9, 'en 1366×768 y 1920×1080 no cambia nada');
ok(topeAgranda(0, 260) === 1.9 && topeAgranda(5, 260, 2.6) >= 2.6, 'sin medida: lo normal; el Modo docente conserva su tope');
// textos sin caja: casi no pueden pisarse, y en el límite tampoco van y vienen
const texto = (dy, umbral = 0.03) => ({ x: 300, y: 200 + 24 * dy, w: 120, h: 24, umbral });
ok(pisa(b, texto(0.9)) && !pisa(b, texto(0.98)), 'dos textos sueltos no se aceptan con un 10 % encima');
const corridoT = decidirLugar(b, NADA, [texto(0)], area, 0);
ok(!enCasa(decidirLugar(b, { ...corridoT, casaDesde: 0 }, [texto(0.98)], area, 9)), 'para volver a su lugar pide más holgura que para quedarse');
ok(enCasa(decidirLugar(b, { ...corridoT, casaDesde: 0 }, [texto(1)], area, 9)), 'sin roce, vuelve');
// línea guía entre el objeto y su letrero
ok(guiaHasta(b, { x: 360, y: 190 }, 24) === null && guiaHasta(b, { x: 350, y: 210 }, 24) === null, 'pegado a su objeto: sin línea');
const gi = guiaHasta(b, { x: 500, y: 260 }, 24), gv = guiaHasta(b, { x: 350, y: 300 }, 24);
ok(gi && gi.x === 420 && gi.y === 212, 'objeto a un lado: sale del costado, a media altura');
ok(gv && gv.x === 350 && gv.y === 224, 'objeto debajo: sale recta hacia abajo');
// reproductor
const P = [{ dur: 2 }, { dur: 3 }, { dur: 1 }];
ok(total(P) === 6, 'duración total');
let r = irPaso(P, 1);
ok(r.andando === false, 'elegir paso pausa');
ok(estado(P, r.t, r.andando).paso === 1 && estado(P, r.t, r.andando).k < 0.01, 'queda al inicio del paso 2');
ok(irPaso(P, 1, { seguir: true }).andando === true, 'opción seguir conserva lo antiguo');
ok(irPaso(P, 99).t > 3 && irPaso(P, -4).t < 0.01, 'índice fuera de rango se acota');
ok(avanzar(P, r.t, false, 1).t === r.t, 'en pausa el tiempo no avanza');
let s = { t: 5.5, andando: true }; s = avanzar(P, s.t, s.andando, 1);
ok(s.t === 6 && s.andando === false, 'al final se detiene');
ok(estado(P, 6, false).fin === true, 'fin marcado');
// un tramo (Modo docente) usa las mismas reglas: parte donde deja «ir» y se detiene sin entrar al paso siguiente
const D = P.map((p) => p.dur || 3), tr = limitesTramo(D, 0);
ok(tr.desde === irPaso(P, 0).t && estado(P, tr.alto, false).paso === 0 && estado(P, tr.alto, false).k > 0.999, 'un tramo termina dentro de su paso');
ok(limitesTramo(D, 1, 'fin').alto === total(P), 'hasta el final: el tiempo completo');
// efímeros
const e = crearEfimeros(); let quitados = 0, cancel = 0;
const nodo = () => ({ remove() { quitados++; }, setAttribute() {} });
const n1 = e.poner(nodo(), () => cancel++); e.poner(nodo());
ok(e.cuantos() === 2, 'dos registrados');
e.soltar(n1);
ok(e.barrer('irModo') === 1 && quitados === 1 && cancel === 0, 'soltar evita doble quitada');
e.poner(nodo(), () => { throw new Error('x'); }); e.poner(nodo());
ok(e.barrer('blur') === 2 && e.cuantos() === 0, 'un error no corta el barrido');
ok(e.barrer() === 0, 'barrer vacío no falla');
// oclusión de letreros por átomos más cercanos
const esf = [{ x: 200, y: 200, r: 40, prof: 5 }];
ok(tapado({ x: 210, y: 195 }, 8, esf), 'átomo delante tapa el rótulo');
ok(!tapado({ x: 210, y: 195 }, 4, esf), 'átomo detrás no tapa');
ok(!tapado({ x: 300, y: 195 }, 8, esf), 'fuera del disco no tapa');
// lo macizo tapa los textos de atrás (E2.1): una barra de 1 × 3 × 1 parada en el origen y la cámara a 10 de distancia
const b0 = { x: -0.5, y: 0, z: -0.5 }, b1 = { x: 0.5, y: 3, z: 0.5 }, de = (x, y, z) => ({ x, y, z });
ok(tapaCaja(de(0, 1, 10), de(0, 1, -2), b0, b1), 'una cifra detrás de la barra queda tapada');
ok(!tapaCaja(de(0, 1, 10), de(0, 1, 0.55), b0, b1), 'la cifra pegada a su cara de adelante se lee');
ok(!tapaCaja(de(0, 1, 10), de(0, 3.4, 0), b0, b1), 'la cifra que va encima de la barra se lee');
ok(!tapaCaja(de(0, 1, 10), de(2, 1, -2), b0, b1), 'la que va al lado se lee');
ok(tapaCaja(de(10, 1, 0), de(-3, 1, 0), b0, b1) && !tapaCaja(de(10, 1, 0), de(3, 1, 0), b0, b1), 'mirando de lado: tapa a la de atrás y no a la de adelante');
ok(!tapaCaja(de(0, 9, 10), de(0, 0.2, 9), b0, b1), 'lo que está antes de la barra nunca queda tapado');
const pts = [{ id: 'O', x: 100, y: 100, r: 30, prof: 5 }, { id: 'H', x: 140, y: 100, r: 8, prof: 6 }];
ok(masCercano(pts, 150, 104) === 'H', 'un H chico se toca con tolerancia');
ok(masCercano(pts, 110, 100) === 'O', 'gana el más cercano a la cámara');
ok(masCercano(pts, 400, 400) === null, 'lejos de todo: nada');
console.log(`fase10a: ${n} comprobaciones OK`);
