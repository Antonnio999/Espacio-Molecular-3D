// Equilibrio térmico entre dos vasos de agua: solución exacta, sin ir sumando pasos (no usa la pantalla;
// la prueba tools/pruebas/calor.mjs lo comprueba con números conocidos).
// La diferencia de temperatura cae como e^(−t/τ). El tiempo está en “minutos del esquema” (va acelerado).
export const C_AGUA = 4.18; // J/(g·°C)

export const equilibrio = (mA, TA, mB, TB) => (mA * TA + mB * TB) / (mA + mB);

export const tau = (mA, mB) => 4 / (100 / mA + 100 / mB); // 2 con 100 g + 100 g; con más agua tarda más

// cuánto dura la animación: 5τ, cuando queda menos del 1 % de la diferencia inicial
export const duracion = (mA, mB) => 5 * tau(mA, mB);

// temperaturas en el instante t y calor que ya pasó de A a B (en kJ)
export function estado(t, mA, TA, mB, TB) {
  const Tf = equilibrio(mA, TA, mB, TB), f = Math.exp(-t / tau(mA, mB));
  return { A: Tf + (TA - Tf) * f, B: Tf + (TB - Tf) * f, Tf, Q: mA * C_AGUA * (TA - Tf) * (1 - f) / 1000 };
}

// calor total que pasa de A a B hasta el equilibrio (en kJ)
export const calorTotal = (mA, TA, mB, TB) => mA * C_AGUA * (TA - equilibrio(mA, TA, mB, TB)) / 1000;
