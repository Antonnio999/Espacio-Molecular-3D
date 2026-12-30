// Paletas de color de la aplicación. Cada una responde a una situación de la sala de clases.
export const TEMAS = [
  { id: 'claro', nombre: 'Laboratorio claro', uso: 'La paleta de siempre. Para salas con luz natural y pantallas brillantes.', muestra: ['#F3F6FA', '#FFFFFF', '#17202E', '#1E5FE0'] },
  { id: 'noche', nombre: 'Noche', uso: 'Fondo azul oscuro. Para salas oscuras o con cortinas cerradas: encandila menos al proyectar.', muestra: ['#0E1522', '#182235', '#E8EEF8', '#7FB0FF'] },
  { id: 'pizarra', nombre: 'Pizarra', uso: 'Verde de pizarrón con letras color tiza. Conocido por todos y descansado para la vista.', muestra: ['#1D3A2F', '#23463A', '#F4F1E6', '#F0C65C'] },
  { id: 'papel', nombre: 'Papel', uso: 'Tonos cálidos de cuaderno. Menos brillo para clases largas o lectura en pantalla.', muestra: ['#F3EADB', '#FFFBF3', '#3A2E22', '#9A4A16'] },
  { id: 'contraste', nombre: 'Alto contraste', uso: 'Negro, blanco y amarillo. Para estudiantes con baja visión o proyectores con poca luz.', muestra: ['#000000', '#1A1A1A', '#FFFFFF', '#FFD400'] },
  { id: 'daltonismo', nombre: 'Colores seguros', uso: 'Cambia verde y rojo por azul y naranjo, que se distinguen aunque se tenga daltonismo.', muestra: ['#F3F6FA', '#FFFFFF', '#0067A3', '#A84300'] },
];

// Letreros 3D (se dibujan en lienzos, no los alcanza el CSS): letra, halo que la separa de lo que hay detrás, línea guía
// (en las paletas oscuras, un tono medio: se ve sobre el fondo y sobre los objetos claros), el tono más difícil del fondo de la escena (--fondo-app en plantilla.html) y el contraste mínimo de la letra con los dos.
// luz: el ambiente que envuelve la escena (1 = entero) y las 4 luces, cada una con su fuerza y su tono (src/luz.js).
// orilla: el tono hacia el que se va el borde de los objetos y con cuánta fuerza, aparte para los átomos (src/arte3d.js). polvo: cuánto se ven
// las motas del fondo (en las paletas claras, menos: parecían manchas).
export const TEMA3D = {
  claro: { tinta: '#17202E', halo: '#FFFFFF', guia: '#17202E', campo: '#6D28B8', fondo: '#E8EDF4', minimo: 4.5,
    luz: { ambiente: 0.45, sol: [2.8, '#FFFFFF'], relleno: [1.1, '#DCE7FF'], frontal: [0.35, '#FFFFFF'], cielo: [0.5, '#FFFFFF'], suelo: '#B9C3D2' },
    orilla: { tono: '#33435E', objetos: 0.6, atomos: 0 }, polvo: 0.3 },
  noche: { tinta: '#E8EEF8', halo: '#0E1522', guia: '#8796B0', campo: '#E2C6FF', fondo: '#1E2A40', minimo: 6, oscuro: true,
    luz: { ambiente: 0.36, sol: [2.4, '#DCE8FF'], relleno: [1.15, '#8FAEEA'], frontal: [0.3, '#FFFFFF'], cielo: [0.5, '#B8CCF5'], suelo: '#2A3650' },
    orilla: { tono: '#A9C4FF', objetos: 0.5, atomos: 0.35 }, polvo: 0.5 },
  pizarra: { tinta: '#F4F1E6', halo: '#17302A', guia: '#9CAFA2', campo: '#FFE79A', fondo: '#2D5545', minimo: 6, oscuro: true,
    luz: { ambiente: 0.38, sol: [2.5, '#FFF8E4'], relleno: [1, '#B4D6C2'], frontal: [0.3, '#FFFFFF'], cielo: [0.5, '#DDEBDC'], suelo: '#2A4A3E' },
    orilla: { tono: '#E9F1DA', objetos: 0.5, atomos: 0.35 }, polvo: 0.45 },
  papel: { tinta: '#3A2E22', halo: '#FFFBF3', guia: '#3A2E22', campo: '#6B2A8F', fondo: '#E9DCC4', minimo: 4.5,
    luz: { ambiente: 0.43, sol: [2.7, '#FFF4DE'], relleno: [1.1, '#F0DDBE'], frontal: [0.35, '#FFFFFF'], cielo: [0.5, '#FFF9EE'], suelo: '#CDBB9A' },
    orilla: { tono: '#4A3826', objetos: 0.65, atomos: 0 }, polvo: 0.3 },
  contraste: { tinta: '#FFFFFF', halo: '#000000', guia: '#A0A0A0', campo: '#FFF04D', fondo: '#000000', minimo: 7, oscuro: true,
    luz: { ambiente: 0.43, sol: [2.8, '#FFFFFF'], relleno: [0.9, '#FFFFFF'], frontal: [0.35, '#FFFFFF'], cielo: [0.5, '#FFFFFF'], suelo: '#606060' },
    orilla: { tono: '#FFFFFF', objetos: 0.8, atomos: 0.6 }, polvo: 0.25 },
  daltonismo: { tinta: '#17202E', halo: '#FFFFFF', guia: '#17202E', campo: '#00543F', fondo: '#E8EDF4', minimo: 4.5, seguro: true,
    luz: { ambiente: 0.45, sol: [2.8, '#FFFFFF'], relleno: [1.1, '#DCE7FF'], frontal: [0.35, '#FFFFFF'], cielo: [0.5, '#FFFFFF'], suelo: '#B9C3D2' },
    orilla: { tono: '#33435E', objetos: 0.6, atomos: 0 }, polvo: 0.3 },
};

export function temaPorId(id) { return TEMAS.find(t => t.id === id) || TEMAS[0]; }
