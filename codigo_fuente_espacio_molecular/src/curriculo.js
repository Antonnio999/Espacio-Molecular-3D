// Objetivos de aprendizaje (OA) del currículum chileno y las secciones que trabajan cada uno.
// Lo usan la pantalla de inicio (filtro por curso, buscador por OA y mapa) y el menú.
// Los textos son un resumen del objetivo, no la cita literal, salvo el OA 18 de 1.° medio (texto oficial de Currículum Nacional).
export const CURSOS = [
  { id: '8', nombre: '8.° básico' },
  { id: '1m', nombre: '1.° medio' },
];

// secciones: [modo, sub]. Un modo sin partes lleva sub = null.
export const OAS = [
  { id: '7r', curso: '8', num: null, eje: 'Repaso', corto: 'Repaso de 7.° básico: la materia',
    texto: 'Modelo de partículas, estados de la materia, sustancias puras y mezclas.',
    claves: 'materia particulas estados solido liquido gas mezclas sustancia pura calentamiento',
    secciones: [['materia', 'estados'], ['materia', 'mezclas']] },

  { id: '8-8', curso: '8', num: 8, eje: 'Física', corto: 'Fuerzas eléctricas',
    texto: 'Tipos de electricidad, formas de electrizar (fricción, contacto e inducción) y experimentos.',
    claves: 'electricidad estatica cargas friccion contacto induccion globo electrica fisica',
    secciones: [['experimentos', 'electrica'], ['experimentos', 'globo']] },
  { id: '8-10', curso: '8', num: 10, eje: 'Física', corto: 'Circuitos eléctricos',
    texto: 'Circuitos en serie y en paralelo y el circuito de la casa: energía, voltaje, corriente, potencia, resistencia y eficiencia energética.',
    claves: 'circuito serie paralelo voltaje corriente resistencia potencia energia kwh boleta automatico diferencial eficiencia fisica',
    secciones: [['circuitos', 'circuito'], ['circuitos', 'casa']] },
  { id: '8-11', curso: '8', num: 11, eje: 'Física', corto: 'Calor y temperatura',
    texto: 'El calor como transferencia de energía térmica entre cuerpos.',
    claves: 'calor temperatura conduccion energia termica fisica',
    secciones: [['experimentos', 'calor'], ['experimentos', 'conveccion'], ['experimentos', 'temperatura'], ['materia', 'estados']] },

  { id: '8-12', curso: '8', num: 12, eje: 'Química', corto: 'Historia de los modelos atómicos',
    texto: 'Cómo cambió el conocimiento de la materia: Dalton, Thomson, Rutherford, Bohr y otros aportes.',
    claves: 'modelos atomicos democrito dalton thomson rutherford bohr cuantico historia atomo',
    secciones: [['modelos', 'cuatro'], ['modelos', 'democrito'], ['modelos', 'leyes'], ['modelos', 'dalton'], ['modelos', 'thomson'], ['modelos', 'millikan'], ['modelos', 'rutherford'], ['modelos', 'bohr'], ['modelos', 'cuantico'], ['modelos', 'chadwick'], ['modelos', 'comparar'], ['atomo', 'armar'], ['atomo', 'particulas'], ['experimentos', 'llama']] },
  { id: '8-13', curso: '8', num: 13, eje: 'Química', corto: 'Átomos que forman sustancias',
    texto: 'Los átomos interactúan y forman moléculas, redes e iones.',
    claves: 'enlace molecula covalente ionico metalico octeto lewis geometria polaridad puentes hidrogeno',
    secciones: [['enlace', 'formacion'], ['enlace', 'octeto'], ['enlace', 'prediccion'], ['enlace', 'covalente'], ['enlace', 'ionico'], ['enlace', 'metalico'], ['enlace', 'redes'], ['enlace', 'propiedades'], ['fuerzas', 'geometria'], ['fuerzas', 'polaridad'], ['fuerzas', 'puentes'], ['fuerzas', 'dipolo'], ['libre', null]] },
  { id: '8-14', curso: '8', num: 14, eje: 'Química', corto: 'Tabla periódica',
    texto: 'La tabla como modelo para predecir propiedades y enlaces de los elementos.',
    claves: 'tabla periodica metales no metales metaloides numero atomico masa conductividad isotopos configuracion',
    secciones: [['tabla', 'tabla3d'], ['tabla', 'historia'], ['tabla', 'propiedades'], ['tabla', 'alcalinos'], ['tabla', 'armar'], ['atomo', 'isotopos'], ['atomo', 'armar'], ['libre', null]] },
  { id: '8-15', curso: '8', num: 15, eje: 'Química', corto: 'Elementos en el entorno y seres vivos',
    texto: 'Elementos más frecuentes en la Tierra y en los seres vivos: C, H, O, N y las biomoléculas.',
    claves: 'elementos entorno universo cuerpo aire corteza carbono hidrogeno oxigeno nitrogeno biomoleculas litio chile',
    secciones: [['entorno', 'universo'], ['entorno', 'cuerpo'], ['entorno', 'aire'], ['entorno', 'corteza'], ['entorno', 'chon'], ['entorno', 'bio'], ['entorno', 'litio']] },

  { id: '1m-17', curso: '1m', num: 17, eje: 'Química', corto: 'Reacciones en la vida diaria',
    texto: 'Reconocer reacciones químicas cotidianas: combustión, oxidación, fermentación.',
    claves: 'reaccion combustion oxidacion fermentacion evidencias llama',
    secciones: [['reacciones', null]] },
  { id: '1m-18', curso: '1m', num: 18, eje: 'Química', corto: 'Conservación de la materia',
    texto: 'Desarrollar un modelo que describa cómo el número total de átomos no varía en una reacción química y cómo la masa se conserva aplicando la ley de la conservación de la materia.',
    claves: 'conservacion masa lavoisier balance ecuacion atomos reaccion',
    secciones: [['reacciones', null]] },
  { id: '1m-19', curso: '1m', num: 19, eje: 'Química', corto: 'Formación de compuestos',
    texto: 'Compuestos binarios y ternarios, fuerzas eléctricas entre partículas y nomenclatura.',
    claves: 'compuestos binarios ternarios ionico oxidos sales hidroxidos nomenclatura red',
    secciones: [['enlace', 'ionico'], ['enlace', 'redes'], ['libre', null]] },
  { id: '1m-20', curso: '1m', num: 20, eje: 'Química', corto: 'Relaciones cuantitativas (estequiometría)',
    texto: 'Proporciones entre reactantes y productos, como en la formación de glucosa en la fotosíntesis.',
    claves: 'estequiometria mol masa molar coeficientes fotosintesis glucosa balance',
    secciones: [['reacciones', null]] },
];

export const rotuloOA = (o) => (o.num == null ? 'Repaso 7.°' : `OA ${o.num}`);

const sin = (t) => t.normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase();

// OA que trabaja un modo (según las secciones declaradas arriba)
export const oasDeModo = (id) => OAS.filter(o => o.secciones.some(s => s[0] === id));
export const cursosDeModo = (id) => [...new Set(oasDeModo(id).map(o => o.curso))];

// Busca por número ("OA 12", "oa12", "12") o por palabras ("tabla", "electricidad")
export function buscarOA(consulta, curso = 'todos') {
  const base = OAS.filter(o => curso === 'todos' || o.curso === curso);
  const q = sin((consulta || '').trim());
  if (!q) return base;
  const m = q.match(/^(?:oa)?\s*0*(\d{1,2})$/);
  if (m) return base.filter(o => o.num === +m[1]);
  if (q === 'oa') return base;
  const palabras = q.replace(/\boa\s*(\d+)/g, 'oa$1').split(/\s+/).filter(Boolean);
  return base.filter((o) => {
    const t = ' ' + sin(`oa${o.num ?? ''} ${o.eje} ${o.corto} ${o.texto} ${o.claves}`).replace(/[^a-z0-9ñ]+/g, ' ') + ' ';
    return palabras.every(p => t.includes(' ' + p));
  });
}
