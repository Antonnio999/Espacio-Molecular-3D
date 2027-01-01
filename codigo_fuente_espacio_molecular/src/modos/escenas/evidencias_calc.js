// Panel de evidencias (1.7.0): los números y las partículas de los 6 casos, sin gráficos. Los revisa tools/pruebas/espuma.mjs junto con A4.
// Las cantidades son un ejemplo de cada caso [diseño]; las masas y los litros salen de la ecuación. k va de 0 (antes) a 1 (resultado).
import { masaMolar } from './estequio_calc.js';
import { REACC } from './reac_datos.js';

const L20 = 24.055, L100 = 30.62; // litros que ocupa un mol de gas a 1 atm, a 20 °C y a 100 °C (gas ideal)
const tramo = (k, a, b) => { const x = Math.min(1, Math.max(0, (k - a) / (b - a))); return x * x * (3 - 2 * x); };
const M = (f) => masaMolar(f), por = (r, n) => ({ antes: r.r.map(([k, q]) => [k, q * n]), despues: r.p.map(([k, q]) => [k, q * n]) });
const molBic = 4 / M('NaHCO3'), molCal = 0.16 / M('CaO2H2'), molPapel = 4.7 / M('C6H10O5'), vapor = 50;

// masa: lo que marca la balanza (sin el vaso) · temp: °C · gas: litros de gas que aparecieron
export const DATOS = {
  bicarbonato: { masa: (k) => 64 - molBic * M('CO2') * tramo(k, 0.32, 0.75), temp: (k) => 21 - 4 * tramo(k, 0.35, 0.8), gas: (k) => molBic * L20 * tramo(k, 0.32, 0.75), particulas: por(REACC.bicarbonato, 3),
    favor: ['El gas es CO₂: antes no estaba.', 'Se enfría sin que nadie lo ponga al frío.'], contra: ['Burbujas solas no bastan: el agua que hierve también burbujea.'] },
  cobre: { masa: () => 120, temp: () => 20, gas: () => 0, particulas: por(REACC.sustitucion, 3),
    favor: ['Apareció un metal rojizo: cobre.', 'El azul se apaga: quedan menos iones de cobre.'], contra: ['La masa no cambia: no entró ni salió nada.'] },
  cal: { masa: (k) => 100 + molCal * M('CO2') * tramo(k, 0.3, 0.8), temp: () => 20, gas: () => 0, particulas: por(REACC.aguaCal, 4),
    favor: ['Aparece un sólido blanco que no estaba.', 'La masa sube un poco: entró CO₂ del aliento.'], contra: ['Las burbujas son aire soplado, no un gas nuevo.'] },
  papel: { masa: (k) => 5 - 4.7 * tramo(k, 0.25, 0.85), temp: (k) => 20 + 280 * tramo(k, 0.14, 0.4) * (1 - tramo(k, 0.82, 1)), gas: (k) => 6 * molPapel * L20 * tramo(k, 0.25, 0.85), particulas: { ...por(REACC.papel, 1), suelta: true },
    favor: ['Queda ceniza: ya no es papel.', 'Entrega calor y luz por su cuenta.'], contra: ['La balanza baja solo porque el gas se va.'] },
  hervir: { masa: (k) => 200 - vapor * tramo(k, 0.6, 1), temp: (k) => 20 + 80 * tramo(k, 0.05, 0.6), gas: (k) => (vapor / M('H2O')) * L100 * tramo(k, 0.6, 1), particulas: { antes: [['h2o', 9]], despues: [['h2o', 9]] },
    favor: ['Salen burbujas y vapor.'], contra: ['Son las mismas moléculas de H₂O, más separadas.', 'Si el vapor se enfría, vuelve a ser agua.'] },
  hielo: { masa: () => 100, temp: (k) => 2 * tramo(k, 0.92, 1), gas: () => 0, particulas: { antes: [['h2o', 9]], despues: [['h2o', 9]] },
    favor: ['Cambia de forma y de aspecto.'], contra: ['Son las mismas moléculas de H₂O, ahora desordenadas.', 'Al congelarla vuelve a ser hielo.'] },
};
export const estadoDe = (caso, k) => { const d = DATOS[caso]; return { caso, k, masa: d.masa(k), temp: d.temp(k), gas: d.gas(k), particulas: d.particulas }; };

/** Dónde va cada agua antes y después, en un círculo de radio 1. Hielo: ordenadas y fijas. Líquido: juntas y revueltas. Vapor: lejos unas de otras */
const red = Array.from({ length: 9 }, (_, i) => [((i % 3) - 1) * 0.42 + (Math.floor(i / 3) % 2 ? 0.1 : -0.1), (1 - Math.floor(i / 3)) * 0.4]);
const juntas = [[-0.56, -0.62], [-0.14, -0.72], [0.3, -0.64], [-0.7, -0.24], [-0.26, -0.3], [0.16, -0.24], [0.62, -0.34], [-0.44, 0.1], [0.02, 0.14]];
const lejos = [[-0.6, -0.56], [0.06, -0.8], [0.66, -0.5], [-0.8, 0.06], [-0.06, -0.2], [0.62, 0.1], [-0.42, 0.62], [0.06, 0.38], [0.5, 0.73]];
export const LUGARES_AGUA = { hervir: [juntas, lejos], hielo: [red, juntas] };
