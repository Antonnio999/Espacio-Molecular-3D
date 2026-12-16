// Cálculos de circuitos (sin nada de pantalla, para probarlos con node: tools/pruebas/circuitos.mjs)

export const R_AMPOLLETA = 12; // ohm
export const VOLTAJE_CASA = 220; // volt (Chile)

/* ---------- la casa: un automático por circuito, uno general y el diferencial (tablero según RIC N.° 10, SEC) ---------- */
export const CIRCUITOS_CASA = {
  luz: { n: 'Alumbrado', I: 10 }, enchufes: { n: 'Enchufes', I: 16 }, cocina: { n: 'Cocina y lavado', I: 16 },
};
export const GENERAL = 40, FUGA_MAX = 0.03; // ampere: automático general y corriente con que corta el diferencial
export const R_PERSONA = 2000; // ohm: resistencia del cuerpo de referencia, con la piel seca (IEC 60479-1)
export const R_CORTO = 0.5;    // ohm: lo poco que queda cuando los dos cables se tocan (valor de ejemplo)

// potencias típicas para un esquema escolar; “el” es el nombre con su artículo
export const APARATOS = [
  { id: 'led', n: 'Ampolleta LED', c: 'LED', el: 'la ampolleta LED', w: 9, horas: 5, circ: 'luz' },
  { id: 'inc', n: 'Incandescente', el: 'la ampolleta incandescente', w: 60, horas: 5, circ: 'luz' },
  { id: 'tv', n: 'Televisor', el: 'el televisor', w: 100, horas: 4, circ: 'enchufes' },
  { id: 'estufa', n: 'Estufa eléctrica', c: 'Estufa', el: 'la estufa', w: 1500, horas: 3, circ: 'enchufes' },
  { id: 'refri', n: 'Refrigerador', el: 'el refrigerador', w: 150, horas: 10, circ: 'cocina' },
  { id: 'hervidor', n: 'Hervidor', el: 'el hervidor', w: 2000, horas: 0.5, circ: 'cocina' },
  { id: 'micro', n: 'Microondas', el: 'el microondas', w: 1200, horas: 0.5, circ: 'cocina' },
  { id: 'lavadora', n: 'Lavadora', el: 'la lavadora', w: 500, horas: 1, circ: 'cocina' },
];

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

// ampere que pide cada circuito con los aparatos encendidos (en paralelo: las corrientes se suman)
export function porCircuito(aparatos) {
  const w = { luz: 0, enchufes: 0, cocina: 0 };
  aparatos.forEach((a) => { if (a.on) w[a.circ] += a.w; });
  return { luz: corriente(w.luz), enchufes: corriente(w.enchufes), cocina: corriente(w.cocina) };
}
export const fuga = (R = R_PERSONA) => VOLTAJE_CASA / R;              // lo que pasa por una persona: 0,11 A
export const cortocircuito = (R = R_CORTO) => VOLTAJE_CASA / R;       // cientos de ampere

// qué protecciones cortan: 'dif' si se escapa corriente, y el circuito que pasa su límite. El general solo actúa
// si ningún circuito está pasado (el de cada circuito corta antes)
export function saltan({ amp, fuga: f = 0, diferencial = true }) {
  const lista = [];
  if (diferencial && f > FUGA_MAX) lista.push('dif');
  const pasados = Object.keys(CIRCUITOS_CASA).filter((k) => amp[k] > CIRCUITOS_CASA[k].I);
  lista.push(...pasados);
  if (!pasados.length && amp.luz + amp.enchufes + amp.cocina > GENERAL) lista.push('general');
  return lista;
}

/* ---------- la boleta ---------- */
// cada aparato con su energía del mes, de mayor a menor
export const gastoDelMes = (aparatos) => aparatos.map((a) => ({ ...a, kwh: kwhMes(a.w, a.horas) })).sort((a, b) => b.kwh - a.kwh);
const numero = (x) => String(Math.round(x * 10) / 10).replace('.', ',');
const mayuscula = (t) => t.charAt(0).toUpperCase() + t.slice(1);
// la frase que muestra que la potencia sola no decide la boleta: también cuentan las horas
export function fraseBoleta(aparatos) {
  const g = gastoDelMes(aparatos);
  if (!g[0] || !g[0].kwh) return 'Con cero horas de uso no se gasta energía.';
  const fuerte = [...g].sort((a, b) => b.w - a.w)[0]; // el de más potencia
  // entre los que gastan más que él, el de menor potencia (el contraste más claro)
  const otro = g.filter((a) => a.kwh > fuerte.kwh && a.w < fuerte.w).sort((a, b) => a.w - b.w)[0];
  if (otro) return `${mayuscula(fuerte.el)} tiene más potencia, pero ${otro.el} gasta más: ${numero(otro.kwh)} kWh contra ${numero(fuerte.kwh)}, porque pasa más horas ${otro.el.startsWith('la ') ? 'encendida' : 'encendido'}.`;
  return `${mayuscula(g[0].el)} es lo que más gasta: ${numero(g[0].kwh)} kWh al mes (${g[0].w} W durante ${numero(g[0].horas)} h al día).`;
}
