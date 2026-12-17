// Cálculos y textos de “Electrizar y riesgos” (8.° básico, Física OA 8). No usa three.js ni el DOM:
// la prueba tools/pruebas/cargas.mjs revisa que la carga se conserve y que los signos queden bien.
// Los números de electrones son un modelo: en un objeto real se mueven miles de millones.

export const BASE = 8;       // protones (y electrones) que se dibujan en la esfera y en las hojas cuando están neutras
export const CORRE = 4;      // electrones que la varilla cercana desplaza entre la esfera y las hojas
export const EN_VARILLA = 16; // electrones de más (plástico) o de menos (vidrio) que trae la varilla recién frotada

// signo de la carga de la varilla: el plástico frotado con lana gana electrones (−); el vidrio con seda los pierde (+)
export const VARILLAS = {
  plastico: { signo: -1, n: 'Plástico frotado con lana', carga: '−' },
  vidrio: { signo: 1, n: 'Vidrio frotado con seda', carga: '+' },
};

export const METODOS = {
  acercar: {
    n: 'Solo acercar',
    pasos: [{ t: 'Neutro', dur: 2 }, { t: 'Acercar sin tocar', dur: 3 }, { t: 'Alejar', dur: 3 }],
  },
  contacto: {
    n: 'Por contacto',
    pasos: [{ t: 'Neutro', dur: 2 }, { t: 'Acercar', dur: 2.5 }, { t: 'Tocar', dur: 3 }, { t: 'Retirar la varilla', dur: 3 }],
  },
  induccion: {
    n: 'Por inducción',
    pasos: [{ t: 'Neutro', dur: 2 }, { t: 'Acercar sin tocar', dur: 2.5 }, { t: 'Tocar con el dedo', dur: 3 }, { t: 'Quitar el dedo', dur: 2 }, { t: 'Retirar la varilla', dur: 3 }],
  },
};

const suave = (k) => { const x = Math.max(0, Math.min(1, k)); return x * x * (3 - 2 * x); };
const tramo = (k, a, b) => suave((k - a) / (b - a));

/* Estado del experimento en el paso “paso” (desde 0) con avance k (0 a 1).
   cerca: 0 (lejos) a 1 (junto a la esfera) · toca: la varilla toca la esfera · dedo: hay contacto a tierra
   n: electrones de más del electroscopio (negativo = le faltan) · varilla: electrones de más de la varilla */
export function estado(metodo, material, paso, k) {
  const signo = VARILLAS[material].signo;
  const inicial = -signo * EN_VARILLA; // la varilla (−) trae electrones de más: número positivo
  let cerca = 0, toca = false, dedo = false, n = 0, varilla = inicial;
  if (metodo === 'acercar') {
    cerca = paso === 1 ? tramo(k, 0, 0.8) : paso === 2 ? 1 - tramo(k, 0, 0.8) : 0;
  } else if (metodo === 'contacto') {
    if (paso === 1) cerca = tramo(k, 0, 0.9);
    else if (paso === 2) {
      cerca = 1; toca = true;
      n = (inicial / 2) * tramo(k, 0.25, 0.85); // se reparten la carga entre la varilla y el electroscopio
      varilla = inicial - n;
    } else if (paso === 3) { cerca = 1 - tramo(k, 0, 0.8); n = inicial / 2; varilla = inicial - n; }
  } else {
    const aTierra = 2 * CORRE * signo; // lo que entra (vidrio) o sale (plástico) por el dedo
    if (paso === 1) cerca = tramo(k, 0, 0.9);
    else if (paso === 2) { cerca = 1; dedo = k > 0.12; n = aTierra * tramo(k, 0.25, 0.85); }
    else if (paso === 3) { cerca = 1; dedo = k < 0.45; n = aTierra; }
    else if (paso === 4) { cerca = 1 - tramo(k, 0, 0.8); n = aTierra; }
  }
  const corre = -signo * CORRE * cerca; // hacia las hojas si la varilla es (−)
  const total = Math.round(n);
  const extraHojas = Math.round(n / 2 + corre);
  const extraEsfera = total - extraHojas;
  return {
    cerca, toca, dedo, n: total, varilla: Math.round(varilla),
    hojas: extraHojas, esfera: extraEsfera,
    angulo: Math.min(8, Math.abs(n / 2 + corre)) * 6.5, // grados que se abre cada hoja
  };
}

export const carga = (electronesDeMas) => -electronesDeMas; // en “unidades de carga” del modelo
export const txCarga = (electronesDeMas) => (electronesDeMas === 0 ? '0 (neutra)' : electronesDeMas > 0 ? `−${electronesDeMas}` : `+${-electronesDeMas}`);
export const signoDe = (electronesDeMas) => (electronesDeMas > 0 ? '−' : electronesDeMas < 0 ? '+' : '0');

// lo que se explica en cada paso
export function frase(metodo, material, paso) {
  const neg = VARILLAS[material].signo < 0;
  const van = neg ? 'bajan a las hojas' : 'suben a la esfera';
  const hojas = neg ? 'Las hojas quedan con electrones de más (−)' : 'Las hojas quedan con electrones de menos (+)';
  if (paso === 0) return 'El electroscopio está neutro: igual cantidad de protones (+) y electrones (−). Las hojas cuelgan juntas.';
  if (paso === 1) return `Los electrones del metal ${van}, ${neg ? 'alejándose de la varilla' : 'atraídos por la varilla'}. ${hojas} y se separan.`;
  if (metodo === 'acercar') return 'Sin la varilla, los electrones vuelven a su lugar: las hojas se juntan. La carga total nunca cambió.';
  if (metodo === 'contacto') {
    if (paso === 2) return neg ? 'Al tocar, pasan electrones de la varilla al electroscopio.' : 'Al tocar, pasan electrones del electroscopio a la varilla.';
    return `Al retirar la varilla, el electroscopio queda cargado ${neg ? '(−)' : '(+)'}: el mismo signo que la varilla. Las hojas siguen abiertas.`;
  }
  if (paso === 2) return neg ? 'El dedo conecta con la tierra: los electrones empujados por la varilla se van por él. Las hojas se cierran.' : 'El dedo conecta con la tierra: la varilla atrae electrones que entran por él. Las hojas se cierran.';
  if (paso === 3) return 'Se quita primero el dedo, con la varilla todavía cerca: el electroscopio ya no puede recuperar ni perder electrones.';
  return `Al retirar la varilla, la carga se reparte: queda (${neg ? '+' : '−'}), de signo contrario a la varilla, sin haberla tocado.`;
}

/* ---------- riesgos de la vida diaria ---------- */
export const RIESGOS = [
  {
    id: 'rayo', n: 'Tormenta eléctrica', corto: 'Rayo',
    opciones: [['sin', 'Sin pararrayos'], ['con', 'Con pararrayos']],
    pasos: [{ t: 'La nube se carga', dur: 3 }, { t: 'El suelo se carga', dur: 3 }, { t: 'Rayo', dur: 2 }, { t: 'Después', dur: 3 }],
    frases: {
      sin: ['Dentro de la nube, el hielo y el agua chocan: abajo queda carga (−) y arriba (+).', 'La nube empuja los electrones del suelo: el techo queda con carga (+). Es inducción.', 'El aire deja de aislar y la carga salta de golpe: es el rayo.', 'Sin un camino a tierra, la corriente pasa por el techo: puede quemar y romper.'],
      con: ['Dentro de la nube, el hielo y el agua chocan: abajo queda carga (−) y arriba (+).', 'La nube empuja los electrones del suelo: la punta metálica queda con carga (+). Es inducción.', 'El rayo cae en la punta metálica, que es el camino más fácil.', 'El cable grueso lleva la corriente hasta la tierra: la casa queda a salvo.'],
    },
    consejos: ['Entre a una casa o a un auto cerrado.', 'No se refugie bajo un árbol ni se quede en un cerro o en la playa.', 'Salga del agua y aléjese de rejas y postes.'],
  },
  {
    id: 'auto', n: 'Un rayo cae sobre un auto', corto: 'Auto',
    opciones: null,
    pasos: [{ t: 'Cae el rayo', dur: 2.5 }, { t: 'Por dónde pasa', dur: 4 }, { t: 'A la tierra', dur: 3 }],
    frases: {
      unica: ['El rayo llega al techo metálico del auto.', 'La corriente viaja por fuera, por la carrocería de metal. Adentro casi no llega: es una jaula de Faraday.', 'Desde abajo salta al suelo. Las ruedas de goma no son las que protegen.'],
    },
    consejos: ['Quédese dentro, con las puertas y ventanas cerradas.', 'No toque partes metálicas del auto mientras dura la tormenta.', 'Un auto descapotable o de fibra no protege.'],
  },
  {
    id: 'bencina', n: 'Chispa en la bencinera', corto: 'Bencinera',
    opciones: [['sin', 'Sin descargarse'], ['con', 'Toca el metal primero']],
    pasos: [{ t: 'Bajar del auto', dur: 3 }, { t: 'Antes de la manguera', dur: 3 }, { t: 'Tomar la manguera', dur: 3 }],
    frases: {
      sin: ['Al deslizarse por el asiento, la ropa se frota y la persona queda cargada (fricción).', 'Va hacia la manguera con esa carga encima. Junto a la boca del estanque hay vapores de bencina.', 'La carga salta a la pistola de la manguera en forma de chispa. Con esos vapores, puede provocar un incendio.'],
      con: ['Al deslizarse por el asiento, la ropa se frota y la persona queda cargada (fricción).', 'Toca una parte metálica del auto, lejos del estanque: la carga se va a la tierra sin peligro.', 'Ya está descargada: toma la manguera y no salta ninguna chispa.'],
    },
    consejos: ['Apague el motor y no fume.', 'Toque metal lejos de la boca del estanque antes de tomar la manguera.', 'No vuelva a subirse mientras carga; los bidones se llenan en el suelo, no en el maletero.'],
  },
];
export const frasesDe = (r, opcion) => r.frases[r.opciones ? opcion : 'unica'];
