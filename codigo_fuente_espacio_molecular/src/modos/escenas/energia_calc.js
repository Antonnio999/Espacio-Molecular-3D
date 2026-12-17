// Cálculos y datos de “Generar electricidad” (8.° básico, Física OA 9). No usa three.js ni el DOM:
// la prueba tools/pruebas/energia.mjs revisa voltajes, potencias y que la matriz sume 100 %.

/* ---------- pilas ---------- */
export const V_ZN_CU = 1.1;   // pila de Daniell en condiciones estándar: E°(Cu²⁺/Cu) 0,34 V − E°(Zn²⁺/Zn) −0,76 V
export const V_LIMON = 0.9;   // un limón con un clavo de zinc y una moneda o lámina de cobre (valor típico)
export const V_LED = 1.8;     // voltaje mínimo aproximado para que encienda un LED rojo
export const PILAS = [
  { id: 'daniell', n: 'Pila de zinc y cobre', corto: 'Zn y Cu', celdas: 1, voltaje: V_ZN_CU },
  { id: 'limon', n: 'Pila de 1 limón', corto: '1 limón', celdas: 1, voltaje: V_LIMON },
  { id: 'limones', n: '4 limones en serie', corto: '4 limones', celdas: 4, voltaje: 4 * V_LIMON },
];
export const enciende = (v) => v >= V_LED;

// cambio de masa de los electrodos cuando han reaccionado “mol” de zinc (Zn + Cu²⁺ → Zn²⁺ + Cu)
export const MOL_EJEMPLO = 0.01;
export const M_ZN = 65.38, M_CU = 63.55;
export const masas = (avance) => ({ zn: M_ZN * MOL_EJEMPLO * avance, cu: M_CU * MOL_EJEMPLO * avance });

/* ---------- panel fotovoltaico ----------
   Modelo simple y declarado en pantalla: día de 6:00 a 20:00, sol pleno al mediodía solar (13:00),
   nublado deja pasar la cuarta parte y panel de ejemplo de 400 W (unos 2 m²). */
export const SALE = 6, SE_PONE = 20, P_PANEL = 400, NUBE = 0.25;
export function irradiancia(hora, nublado = false) {
  if (hora <= SALE || hora >= SE_PONE) return 0;
  return 1000 * Math.sin(Math.PI * (hora - SALE) / (SE_PONE - SALE)) * (nublado ? NUBE : 1); // W/m²
}
export const potencia = (hora, nublado) => P_PANEL * irradiancia(hora, nublado) / 1000; // W
// kWh producidos desde que sale el sol hasta “hora” (área bajo la curva de potencia, resuelta a mano)
export function energiaHasta(hora, nublado) {
  const D = SE_PONE - SALE, t = Math.max(0, Math.min(D, hora - SALE));
  return potencia((SALE + SE_PONE) / 2, nublado) * (D / Math.PI) * (1 - Math.cos(Math.PI * t / D)) / 1000;
}
export const energiaDia = (nublado) => energiaHasta(SE_PONE, nublado);
export const txHora = (h) => { let m = Math.round(h * 60); const hh = Math.floor(m / 60) % 24; m %= 60; return `${hh}:${String(m).padStart(2, '0')}`; };

/* ---------- generador: un imán que gira frente a bobinas ----------
   El voltaje inducido es alterno y crece con la rapidez del giro (ley de Faraday). Valores relativos:
   100 = voltaje máximo con 3 vueltas por segundo. */
export const F_MAX = 3;
export const voltaje = (f, t) => (100 * f / F_MAX) * Math.sin(2 * Math.PI * f * t);
export const amplitud = (f) => 100 * f / F_MAX;

export const CENTRALES = [
  { id: 'hidro', n: 'Central hidroeléctrica', corto: 'Agua', mueve: 'El agua de un embalse o de un río cae y hace girar la turbina.', energia: 'movimiento del agua', co2: 'No quema combustible.', ojo: 'Inunda terreno y cambia el río; en años secos genera menos.' },
  { id: 'eolica', n: 'Parque eólico', corto: 'Viento', mueve: 'El viento hace girar las aspas.', energia: 'movimiento del aire', co2: 'No quema combustible.', ojo: 'Solo genera cuando hay viento; afecta el paisaje y puede dañar aves.' },
  { id: 'termica', n: 'Central térmica', corto: 'Combustible', mueve: 'Se quema carbón, gas o biomasa; el vapor de agua empuja la turbina.', energia: 'energía química del combustible', co2: 'Emite CO₂ y, según el combustible, gases y partículas.', ojo: 'Genera a cualquier hora, pero contamina el aire.' },
  { id: 'nuclear', n: 'Central nuclear', corto: 'Uranio', mueve: 'La fisión del uranio calienta agua; el vapor empuja la turbina.', energia: 'energía del núcleo del átomo', co2: 'No quema combustible.', ojo: 'Deja residuos radiactivos que hay que guardar por miles de años. En Chile no hay ninguna de potencia.' },
  { id: 'geotermica', n: 'Central geotérmica', corto: 'Calor de la Tierra', mueve: 'El vapor caliente del interior de la Tierra empuja la turbina.', energia: 'calor del interior de la Tierra', co2: 'Emite muy poco CO₂.', ojo: 'Solo sirve donde hay calor cerca de la superficie, como en zonas volcánicas.' },
];

/* ---------- la matriz de Chile ----------
   Generación del Sistema Eléctrico Nacional (de Arica a Chiloé) durante 2025, en % de la energía.
   Fuente: ACERA, “Estadísticas sector de generación”, diciembre 2025 (actualizado el 01-01-2026), con datos del
   Coordinador Eléctrico Nacional. Cotejada el 17-12-2026. Agrupación: hidro = embalse 13,4 + pasada 7,5 + mini
   hidro 3,0; biomasa = biomasa 1,8 + biogás 0,2; otros fósiles = cogeneración 0,9 + diésel 0,5 + petcoke 0,4. */
export const ANIO_MATRIZ = 2025;
export const MATRIZ = [
  { id: 'hidro', n: 'Hidráulica', corto: 'Hidro', pct: 23.9, color: '#2B7FD9', renovable: true, co2: 'No quema combustible', clima: 'Sí: de las lluvias y la nieve', impacto: 'Inunda valles y cambia ríos' },
  { id: 'solar', n: 'Solar', corto: 'Solar', pct: 23.4, color: '#F2A100', renovable: true, co2: 'No quema combustible', clima: 'Sí: solo de día', impacto: 'Ocupa mucho terreno' },
  { id: 'carbon', n: 'Carbón', corto: 'Carbón', pct: 17.3, color: '#4A4F5A', renovable: false, co2: 'Mucho CO₂ y además partículas y SO₂', clima: 'No', impacto: 'Contamina el aire de las comunas vecinas' },
  { id: 'gas', n: 'Gas natural', corto: 'Gas', pct: 15.3, color: '#8E6BB8', renovable: false, co2: 'CO₂, cerca de la mitad que el carbón', clima: 'No', impacto: 'Se importa gran parte' },
  { id: 'eolica', n: 'Eólica', corto: 'Eólica', pct: 14.0, color: '#2E9E7A', renovable: true, co2: 'No quema combustible', clima: 'Sí: del viento', impacto: 'Ruido, paisaje y aves' },
  { id: 'baterias', n: 'Baterías', corto: 'Baterías', pct: 2.3, color: '#C85C9E', renovable: null, co2: 'No queman combustible', clima: 'Entregan lo que guardaron antes', impacto: 'No crean energía; usan litio y otros metales' },
  { id: 'biomasa', n: 'Biomasa y biogás', corto: 'Biomasa', pct: 2.0, color: '#6E9E2E', renovable: true, co2: 'Devuelve CO₂ que las plantas habían tomado', clima: 'Poco', impacto: 'Humo y uso de suelo' },
  { id: 'otros', n: 'Diésel y otros fósiles', corto: 'Diésel y otros', pct: 1.8, color: '#9A6B4F', renovable: false, co2: 'CO₂ y partículas', clima: 'No', impacto: 'Caro y contaminante: se usa como apoyo' },
  { id: 'geotermica', n: 'Geotérmica', corto: 'Geotermia', pct: 0.1, color: '#C8323C', renovable: true, co2: 'Muy poco CO₂', clima: 'No', impacto: 'Solo en zonas volcánicas' },
];
export const sumaDe = (renovable) => MATRIZ.filter((m) => m.renovable === renovable).reduce((s, m) => s + m.pct, 0);
export const txPct = (v) => `${v.toFixed(1).replace('.', ',')} %`;
