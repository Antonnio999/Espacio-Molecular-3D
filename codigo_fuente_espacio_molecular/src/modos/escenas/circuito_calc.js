// Cálculos de circuitos (sin nada de pantalla, para probarlos con node: tools/pruebas/circuitos.mjs)

export const R_AMPOLLETA = 12; // ohm
export const VOLTAJE_CASA = 220; // volt (Chile)
export const LIMITE_AUTOMATICO = 16; // ampere

// puestas: un valor verdadero o falso por ampolleta (falso = desatornillada)
export function resolver({ V, tipo, cerrado, puestas, R = R_AMPOLLETA }) {
  const n = puestas.length;
  if (tipo === 'serie') {
    const sueltas = puestas.filter(p => !p).length;
    const Req = n && !sueltas ? n * R : Infinity;
    const I = cerrado && Number.isFinite(Req) ? V / Req : 0;
    const amp = puestas.map(p => {
      // con el circuito cerrado y una ampolleta suelta, todo el voltaje queda en el portalámparas vacío
      const v = !cerrado ? 0 : p ? I * R : V / sueltas;
      return { V: v, I: p ? I : 0, P: p ? I * I * R : 0 };
    });
    return { Req, I, P: I * I * (Number.isFinite(Req) ? Req : 0), amp };
  }
  const amp = puestas.map(p => {
    const v = cerrado ? V : 0;
    const I = p ? v / R : 0;
    return { V: v, I, P: v * I };
  });
  const k = puestas.filter(Boolean).length;
  const I = amp.reduce((a, x) => a + x.I, 0);
  return { Req: k ? R / k : Infinity, I, P: amp.reduce((a, x) => a + x.P, 0), amp };
}

export const corriente = (watts, V = VOLTAJE_CASA) => watts / V;
export const kwhMes = (watts, horasDia, dias = 30) => watts * horasDia * dias / 1000;
export const costo = (kwh, precio) => Math.round(kwh * precio);
