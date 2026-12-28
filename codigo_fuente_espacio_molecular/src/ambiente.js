// Reloj del ambiente (1.4.1): lo que se mueve solo por estar vivo (vapor, corrientes, polvo del aire, autos al fondo) va aparte de lo
// que enseña (el mes, la carga, el reproductor), que sigue en el reloj de cada escena.
//   - Las escenas leen app.ambiente.t y calculan con él dónde va cada cosa. Nunca mueve letreros, cajas, cámara ni lo que se toca.
//   - Descansa: si nadie toca nada por un rato, se frena de a poco y la app vuelve a reposo (src/reposo.js), sin gastar batería.
//     Con un gesto sigue desde donde quedó.
//   - Con la app quieta (Ajustes, «Necesito calma» o «reducir movimiento» del sistema), o sin tarjeta de video, se queda en 0: esa pose
//     también tiene que verse bien. Con «movimiento suave» va a la mitad.
import { LIVIANO, SOFTWARE } from './dispositivo.js';
import { nivelMovimiento } from './accesibilidad.js';
import { sonido } from './sonido.js';

const ESPERA = LIVIANO ? 15 : 30, ESPERA_CLASE = 180; // segundos sin tocar nada; en el Modo docente se proyecta y se habla encima
const FRENAR = 1.5, PARTIR = 0.4;                     // segundos que toma detenerse y volver a andar

export function crearAmbiente(app) {
  let usos = 0, marcha = 1, fijo = false, toque = performance.now();
  return {
    t: 0, dt: 0, // segundos de ambiente, y los que pasaron desde el cuadro anterior
    usar() { usos++; toque = performance.now(); marcha = 1; },
    soltar() { usos = Math.max(0, usos - 1); },
    get enUso() { return usos > 0; },
    tocar() { toque = performance.now(); },
    // para las pruebas: detenido donde está, o en una pose exacta y repetible
    congelar() { fijo = true; },
    seguir() { fijo = false; toque = performance.now(); },
    fijar(t) { fijo = true; this.t = t; app.despertar(); },
    // en cada cuadro, antes que la sección
    actualizar(dt) {
      this.dt = 0;
      if (!usos || fijo || SOFTWARE) return;
      const nivel = nivelMovimiento();
      if (!nivel) { this.t = 0; return; }
      const quieto = (performance.now() - toque) / 1000 > (app.ajustes.docente ? ESPERA_CLASE : ESPERA);
      const antes = marcha;
      marcha = quieto ? Math.max(0, marcha - dt / FRENAR) : Math.min(1, marcha + dt / PARTIR);
      if (antes > 0 && marcha === 0) sonido.callar(); // al descansar, también en silencio
      this.dt = dt * marcha * marcha * (3 - 2 * marcha) * (nivel === 1 ? 0.5 : 1);
      this.t += this.dt;
    },
  };
}
