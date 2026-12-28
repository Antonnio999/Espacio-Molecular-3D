// «Interrogar al curso» (1.5.0): las reglas, sin THREE ni página. Qué parte de un texto se tapa, qué número le toca a cada cosa, en qué orden se
// muestran y qué palabras de la explicación darían la respuesta. Se prueba en Node (tools/pruebas/interrogar.mjs).
import { ELEMENTOS } from './data/elementos.js';
import { hallarFormulas, SUPS } from './formulas_texto.js';

export const QUE = [['todo', 'Todo'], ['nombres', 'Nombres'], ['formulas', 'Fórmulas'], ['numeros', 'Números']];
export const BANDA = '\uE000'; // en los textos a medio tapar: aquí va la banda, siempre del mismo largo

const llano = (t) => String(t ?? '').normalize('NFC').replace(/[\s\u00A0]+/g, ' ').trim();
const menor = (t) => llano(t).toLowerCase();
const escapar = (t) => t.replace(/[.*+?^${}()|[\]\\/]/g, '\\$&');

/* ---------- lo que nunca se tapa: seguridad y límites del modelo ---------- */
const AVISO = /(^|[^\p{L}])(peligro|precauci[óo]n|advertencia|seguridad|nunca mezcle|no toque|alta tensi[óo]n|riesgo de|no est[áa]n? a escala|fuera de escala|modelo simplificado)(?!\p{L})/iu;
export const esAviso = (t) => AVISO.test(llano(t));

/* ---------- partir un texto: nombres, fórmulas, números y signos ---------- */
const SIMBOLO = new Map(ELEMENTOS.map((e) => [e.s, e]));
const UNIDAD = '%|‰|°C|°|g/cm³|g/mol|g/L|kg/m³|kJ/mol|mol/L|m/s²|m/s|km/h|kWh|kW|MW|GW|Wh|kV|mA|kΩ|Ω|µC|nC|kN|kJ|kPa|Pa|atm|ppm|pm|nm|µm|mm|cm³|cm²|cm|m³|m²|km|mL|kg|mg|mol|min|días?|años?|e⁻|millones|mil';
const SOLA = 'V|A|W|C|N|J|m|L|g|t|u|K|s|h'; // una letra sola es unidad si va separada: «1A» es un grupo de la tabla
const NUMERO = new RegExp(`(?<![\\p{L}\\d])[−–+-]?\\d+(?:[.,\\u00A0 ]\\d{3})*(?:[.,]\\d+)?(?:\\s?[×x·]\\s?10[${SUPS}⁻]+)?(?:(?:\\s?(?:${UNIDAD})|\\s(?:${SOLA}))(?![\\p{L}\\d]))?`, 'gu');
const CON_UNIDAD = new RegExp(`\\d(?:\\s?(?:${UNIDAD})|\\s(?:${SOLA}))$`, 'u');
const GRUPO = /(?<![\p{L}\d])\d{1,2}[AB](?![\p{L}\d])/gu; // el nombre de una columna de la tabla («1A») orienta: no es la respuesta
// símbolos sueltos que en una frase son palabras: solo cuentan si están solos
const PALABRA = new Set(['A', 'No', 'Si', 'Se', 'Es', 'La', 'Al', 'Te', 'He', 'Os', 'Y', 'O', 'I', 'U', 'As', 'In', 'Lo', 'Mo', 'Ha', 'Pa', 'Ca', 'Ta', 'Tu', 'Ni']);
// «Si se calienta…», «O bien», «La sal»: al empezar una frase y seguida de otra palabra. En «C, H, O y N» o en «O: 2» es el símbolo
const esPalabra = (s, antes, despues) => PALABRA.has(s) && !despues.trimStart().toLowerCase().startsWith(SIMBOLO.get(s) ? SIMBOLO.get(s).n.toLowerCase() : '\0') && /(?:^|[.:!?¿¡»«(—–]\s*|\n\s*)$/u.test(antes) && (s === 'No' || (/^[^\S\n]\p{L}/u.test(despues) && !/^\s[yeo]\s\p{Lu}/u.test(despues)));
const CONFIG = /^(?:\[\p{Lu}\p{Ll}?\]\s*)?(?:\d[spdf][⁰¹²³⁴-⁹]*\s*)+$/u;
const PARTICULA = /^(?:e⁻|p⁺|n⁰|e|p|n|[αβγδ][⁺⁻+−]?)$/u;

/** [{ i, fin, c }] con c = 'nombre' | 'formula' | 'numero' | 'signo', en el orden del texto y sin dejar huecos */
export function trozos(texto) {
  const t = String(texto), solo = llano(t), marcas = [];
  const libre = (i, fin) => !marcas.some((m) => i < m.fin && fin > m.i);
  if (SIMBOLO.has(solo) || CONFIG.test(solo) || PARTICULA.test(solo)) { const i = t.indexOf(solo[0]); marcas.push({ i, fin: t.trimEnd().length, c: 'formula' }); } else {
    for (const m of t.matchAll(GRUPO)) marcas.push({ i: m.index, fin: m.index + m[0].length, c: 'signo' });
    for (const f of hallarFormulas(t)) if (libre(f.i, f.fin)) marcas.push({ i: f.i, fin: f.fin, c: 'formula' });
    for (const m of t.matchAll(NUMERO)) if (libre(m.index, m.index + m[0].length)) marcas.push({ i: m.index, fin: m.index + m[0].length, c: 'numero' });
    for (const m of t.matchAll(/(?<![\p{L}\d°])\p{Lu}\p{Ll}?(?![\p{L}₀-₉⁰¹²³⁴-⁹⁺⁻])/gu)) if (SIMBOLO.has(m[0]) && !esPalabra(m[0], t.slice(0, m.index), t.slice(m.index + m[0].length)) && libre(m.index, m.index + m[0].length)) marcas.push({ i: m.index, fin: m.index + m[0].length, c: 'formula' });
  }
  marcas.sort((a, b) => a.i - b.i);
  const r = []; let k = 0;
  const resto_ = (i, fin) => { if (fin > i) r.push({ i, fin, c: /\p{L}/u.test(t.slice(i, fin)) ? 'nombre' : 'signo' }); };
  for (const m of marcas) { resto_(k, m.i); r.push(m); k = m.fin; }
  resto_(k, t.length);
  return r;
}
const TAPA = { nombres: 'nombre', formulas: 'formula', numeros: 'numero' };
// «de», «en 1 L»: una palabra corta de enlace no es un nombre
const VACIAS = new Set(['de', 'del', 'el', 'la', 'los', 'las', 'un', 'una', 'y', 'e', 'o', 'a', 'al', 'en', 'con', 'por', 'para', 'que', 'es', 'su', 'se', 'no', 'más', 'menos', 'cada', 'como', 'son', 'hay', 'x', 'vs']);
const conNombre = (t) => (t.match(/\p{L}+/gu) || []).some((p) => !VACIAS.has(p.toLowerCase()));
const seCubre = (t, z, que) => z.c !== 'signo' && (que === 'todo' || TAPA[que] === z.c) && (z.c !== 'nombre' || que === 'todo' || conNombre(t.slice(z.i, z.fin)));

/** ¿Ese texto de la escena se tapa? Los signos solos (+, →) y los avisos de seguridad o del modelo quedan siempre a la vista */
export const seTapa = (texto, que = 'todo') => !esAviso(texto) && trozos(texto).some((z) => seCubre(String(texto), z, que));

/** Lo que queda a la vista de un texto a medio tapar («Nitrógeno 78 %» → «Nitrógeno ▬»). Vacío si se tapa entero */
export function resto(texto, que = 'todo') {
  const t = String(texto), l = trozos(t);
  if (que === 'todo' || !l.some((z) => z.c !== 'signo' && !seCubre(t, z, que) && (z.c !== 'nombre' || conNombre(t.slice(z.i, z.fin))))) return '';
  return l.map((z) => { const p = t.slice(z.i, z.fin); return seCubre(t, z, que) ? (/^\s/.test(p) ? ' ' : '') + BANDA + (/\s$/.test(p) ? ' ' : '') : p; }).join('').replace(/[ \t]+/g, ' ').trim();
}
/** La pista: solo la primera letra (o cifra) */
export function pista(texto) {
  const t = llano(texto), m = t.match(/[\p{L}\d]/u);
  return m ? `${m[0].toUpperCase()}…` : '…';
}
/** Qué conviene tapar en esta sección mientras no se elija otra cosa: en la tabla, el símbolo; en Tierra y seres vivos, las cifras */
export function sugerido(modo, textos = []) {
  const alguno = (que) => textos.some((t) => seTapa(t, que));
  if (modo === 'tabla' && alguno('formulas')) return 'formulas';
  if (modo === 'vida' && textos.some((t) => /\d\s?%/.test(t))) return 'numeros';
  return 'todo';
}

/* ---------- las fichas: número, estado y orden ---------- */
// un contador que corre («45 %» → «46 %») es la misma ficha; «Sodio» → «Cloro», no
const molde = (t) => llano(t).replace(/\d+(?:[.,]\d+)*/g, '#');
export function crearFichas() {
  let lista = [], sig = 1;
  const porTexto = new Map(), porCosa = new Map(); // porCosa: identificador de la cosa → { ficha, molde }
  const en = (n) => lista.find((f) => f.n === n) || null;
  const nueva = (texto, prio, n) => { const f = { n: n ?? sig, texto: llano(texto), prio, estado: 'oculto', aqui: true }; sig = Math.max(sig, f.n) + 1; lista.push(f); porTexto.set(f.texto, f); return f; };
  const api = {
    /** cosas: [{ id, texto, prio, x, y, n }] → Map id → número. El mismo texto lleva el mismo número, y nadie cambia de número al girar */
    registrar(cosas) {
      const r = new Map(), nuevas = [];
      for (const f of lista) f.aqui = false;
      for (const c of cosas) {
        const t = llano(c.texto), antes = porCosa.get(c.id);
        let f = porTexto.get(t);
        if (!f && antes && antes.molde === molde(t)) { f = antes.ficha; porTexto.delete(f.texto); f.texto = t; porTexto.set(t, f); }
        if (!f) { nuevas.push(c); continue; }
        f.aqui = true; porCosa.set(c.id, { ficha: f, molde: molde(t) }); r.set(c.id, f.n);
      }
      // de lo general a lo particular y, entre iguales, como se lee: de arriba abajo y de izquierda a derecha
      const fila = (c) => Math.round((c.y || 0) / 40);
      nuevas.sort((a, b) => (a.n ?? 1e9) - (b.n ?? 1e9) || (b.prio || 0) - (a.prio || 0) || fila(a) - fila(b) || (a.x || 0) - (b.x || 0));
      for (const c of nuevas) {
        const t = llano(c.texto), f = porTexto.get(t) || nueva(t, c.prio || 0, c.n);
        f.aqui = true; porCosa.set(c.id, { ficha: f, molde: molde(t) }); r.set(c.id, f.n);
      }
      return r;
    },
    reiniciar() { lista = []; sig = 1; porTexto.clear(); porCosa.clear(); },
    ficha: en,
    todas: () => lista.filter((f) => f.aqui).sort((a, b) => a.n - b.n),
    cuenta: () => { const l = lista.filter((f) => f.aqui); return { de: l.length, van: l.filter((f) => f.estado === 'visible').length }; },
    poner(n, estado) { const f = en(n); if (!f || f.estado === estado) return null; f.estado = estado; return f; },
    /** toque: la da vuelta; otro toque la esconde de nuevo */
    alternar(n) { const f = en(n); return f && api.poner(n, f.estado === 'visible' ? 'oculto' : 'visible'); },
    pista(n) { const f = en(n); return f && f.estado === 'oculto' ? api.poner(n, 'pista') : null; },
    siguiente() { const f = api.todas().find((q) => q.estado !== 'visible'); return f ? api.poner(f.n, 'visible') : null; },
    /** deshacer: vuelve a tapar la última de la fila que se está viendo */
    anterior() { const f = api.todas().reverse().find((q) => q.estado === 'visible'); return f ? api.poner(f.n, 'oculto') : null; },
    todo(si) { for (const f of lista) f.estado = si ? 'visible' : 'oculto'; },
    /** cómo está cada una, para dejarlas después tal cual con reponer() */
    foto: () => lista.map((f) => [f, f.estado]),
    reponer(l) { for (const [f, e] of l) f.estado = e; },
  };
  return api;
}

/** ¿ya se mostró ese elemento, con su símbolo o con su nombre? */
export function conocidos(l) {
  const v = new Set(l.filter((f) => f.estado === 'visible').flatMap((f) => { const s = secretosDe(f.texto); return [...s.exactos, ...s.frases.map(menor)]; }));
  return (s) => v.has(s) || (SIMBOLO.has(s) && v.has(SIMBOLO.get(s).n.toLowerCase()));
}

/* ---------- las palabras de la explicación que darían la respuesta ---------- */
const CON_SIGNO = /^[+−–]\d$/;
const NO_ELEMENTO = new Set(['radio', 'indio']); // «radio atómico» no es el elemento
const NOMBRES = ELEMENTOS.filter((e) => !NO_ELEMENTO.has(e.n.toLowerCase()));
const pelar = (t) => { let p = llano(t).replace(/^[^\p{L}\d]+|[^\p{L}\d%°)]+$/gu, '').split(' '); while (p.length && VACIAS.has(p[0].toLowerCase())) p.shift(); while (p.length && VACIAS.has(p[p.length - 1].toLowerCase())) p.pop(); return p.join(' '); };

/** Los secretos que guarda un texto de la escena: { frases, exactos } (exactos: símbolos, fórmulas y cifras, tal cual se escriben) */
export function secretosDe(texto) {
  const frases = new Set(), exactos = new Set();
  if (CON_SIGNO.test(llano(texto)) || /^\p{Lu}$/u.test(llano(texto))) return { frases: [], exactos: [llano(texto)] }; // un número de oxidación («+3») o la letra de una pieza («A + B → AB»)
  for (const linea of String(texto).split(/[\n·:;()=→⇌/]+/)) {
    const entera = pelar(linea);
    if (/\p{L}{3}/u.test(entera) && trozos(linea).filter((z) => z.c !== 'signo').length > 1) frases.add(entera);
    for (const z of trozos(linea)) {
      const p = linea.slice(z.i, z.fin);
      if (z.c === 'nombre') { for (const q of p.split(',')) { const s = pelar(q); if (/\p{L}{3}/u.test(s)) frases.add(s); } } else if (z.c === 'formula' || (z.c === 'numero' && CON_UNIDAD.test(llano(p)))) exactos.add(llano(p));
    }
  }
  return { frases: [...frases], exactos: [...exactos] };
}
/**
 * Prepara la búsqueda. fichas: [{ n, texto, estado }]; otros: nombres que también delatan (los ejemplos de la lista de la sección).
 * Devuelve hallar(texto, { numeros }) → [{ i, fin, n }], sin encimarse. n: el número de su ficha, o null si no tiene
 */
export function prepararSecretos({ fichas = [], otros = [], que = 'todo' }) {
  const frases = new Map(), exactos = new Map(), vistas = new Set(), vistos = new Set();
  const pon = (mapa, k, n) => { if (k && !mapa.has(k) && !(mapa === frases && NO_ELEMENTO.has(k))) mapa.set(k, n); };
  const nombres = que === 'todo' || que === 'nombres', formulas = que === 'todo' || que === 'formulas', cifras = que === 'todo' || que === 'numeros';
  for (const f of fichas) {
    const s = secretosDe(f.texto), ve = f.estado === 'visible';
    for (const q of s.frases) if (ve) vistas.add(menor(q)); else pon(frases, menor(q), f.n);
    for (const q of s.exactos) if (ve) vistos.add(q); else pon(exactos, q, f.n);
    // «Na» y «sodio» son la misma respuesta
    for (const q of [...s.exactos, ...s.frases]) {
      const e = SIMBOLO.get(q.replace(/[⁰¹²³⁴-⁹⁺⁻]+$/u, '')) || NOMBRES.find((x) => menor(q).split(' ').includes(x.n.toLowerCase()));
      if (e) if (ve) { vistas.add(e.n.toLowerCase()); vistos.add(e.s); } else { pon(frases, e.n.toLowerCase(), f.n); pon(exactos, e.s, f.n); }
    }
  }
  if (nombres) {
    for (const t of otros) { const q = menor(pelar(t)); if (/\p{L}{3}/u.test(q)) pon(frases, q, null); }
    for (const e of NOMBRES) pon(frases, e.n.toLowerCase(), null);
  }
  const mios = nombres ? [...frases.keys()].filter((q) => !vistas.has(q)).sort((a, b) => b.length - a.length) : [];
  const reF = mios.length ? new RegExp(`(?<![\\p{L}\\d])(?:${mios.map((q) => escapar(q).replace(/ /g, '[\\s\\u00A0]+')).join('|')})(?:e?s)?(?![\\p{L}\\d₀-₉])`, 'giu') : null;
  const sueltos = [...exactos.keys()].filter((q) => !vistos.has(q) && (/\d/.test(q) && !hallarFormulas(q).length ? cifras : formulas)).sort((a, b) => b.length - a.length);
  const reE = sueltos.length ? new RegExp(`(?<![\\p{L}\\d₀-₉°])(?:${sueltos.map((q) => escapar(q).replace(/ /g, '[\\s\\u00A0]?')).join('|')})(?![\\p{L}\\d₀-₉⁰¹²³⁴-⁹⁺⁻])`, 'gu') : null;
  const deFrase = (t) => { const q = menor(t); for (const k of [q, q.replace(/s$/, ''), q.replace(/es$/, '')]) if (frases.has(k)) return frases.get(k); return null; };
  return function hallar(texto, { numeros = true } = {}) {
    const t = String(texto), r = [];
    if (!/[\p{L}\d]/u.test(t) || esAviso(t)) return r;
    const pon_ = (i, fin, n) => { if (!r.some((q) => i < q.fin && fin > q.i)) r.push({ i, fin, n }); };
    const solo = llano(t);
    if (formulas && SIMBOLO.has(solo) && solo !== 'No' && !vistos.has(solo)) return [{ i: t.indexOf(solo), fin: t.indexOf(solo) + solo.length, n: exactos.get(solo) ?? null }];
    if (reF) for (const m of t.matchAll(reF)) pon_(m.index, m.index + m[0].length, deFrase(m[0]));
    if (formulas) for (const f of hallarFormulas(t)) if (!vistos.has(f.texto) && !vistos.has(f.cuerpo + f.carga)) pon_(f.i, f.fin, exactos.get(f.texto) ?? exactos.get(f.cuerpo + f.carga) ?? null);
    if (reE) for (const m of t.matchAll(reE)) {
      const cifra = /^[−–+-]?\d/.test(m[0]);
      if (cifra && CON_SIGNO.test(m[0]) && /[\d)]\s?$/.test(t.slice(0, m.index))) continue; // «6 −1» es una resta
      if (cifra ? !numeros : esPalabra(m[0], t.slice(0, m.index), t.slice(m.index + m[0].length)) || /\d\s?$/.test(t.slice(0, m.index))) continue; // «25 K», «O bien»
      pon_(m.index, m.index + m[0].length, exactos.get(llano(m[0])) ?? null);
    }
    if (cifras && numeros) for (const m of t.matchAll(NUMERO)) if (CON_UNIDAD.test(llano(m[0])) && !vistos.has(llano(m[0]))) pon_(m.index, m.index + m[0].length, exactos.get(llano(m[0])) ?? null);
    return r.sort((a, b) => a.i - b.i);
  };
}
