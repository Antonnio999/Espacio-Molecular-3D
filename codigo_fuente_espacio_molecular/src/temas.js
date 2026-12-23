// Paletas de color de la aplicación. Cada una responde a una situación de la sala de clases.
export const TEMAS = [
  { id: 'claro', nombre: 'Laboratorio claro', uso: 'La paleta de siempre. Para salas con luz natural y pantallas brillantes.', muestra: ['#F3F6FA', '#FFFFFF', '#17202E', '#1E6BFF'] },
  { id: 'noche', nombre: 'Noche', uso: 'Fondo azul oscuro. Para salas oscuras o con cortinas cerradas: encandila menos al proyectar.', muestra: ['#0E1522', '#182235', '#E8EEF8', '#4C8DFF'] },
  { id: 'pizarra', nombre: 'Pizarra', uso: 'Verde de pizarrón con letras color tiza. Conocido por todos y descansado para la vista.', muestra: ['#1D3A2F', '#23463A', '#F4F1E6', '#E9B949'] },
  { id: 'papel', nombre: 'Papel', uso: 'Tonos cálidos de cuaderno. Menos brillo para clases largas o lectura en pantalla.', muestra: ['#F3EADB', '#FFFBF3', '#3A2E22', '#B0581F'] },
  { id: 'contraste', nombre: 'Alto contraste', uso: 'Negro, blanco y amarillo. Para estudiantes con baja visión o proyectores con poca luz.', muestra: ['#000000', '#1A1A1A', '#FFFFFF', '#FFD400'] },
  { id: 'daltonismo', nombre: 'Colores seguros', uso: 'Cambia verde y rojo por azul y naranjo, que se distinguen aunque se tenga daltonismo.', muestra: ['#F3F6FA', '#FFFFFF', '#0072B2', '#D55E00'] },
];

// Letreros 3D (se dibujan en lienzos, no los alcanza el CSS): letra, halo que la separa de lo que hay detrás, línea guía
// (en las paletas oscuras, un tono medio: se ve sobre el fondo y sobre los objetos claros), el tono más difícil del fondo de la escena (--fondo-app en plantilla.html) y el contraste mínimo de la letra con los dos.
export const TEMA3D = {
  claro: { tinta: '#17202E', halo: '#FFFFFF', guia: '#17202E', fondo: '#E8EDF4', minimo: 4.5 },
  noche: { tinta: '#E8EEF8', halo: '#0E1522', guia: '#8796B0', fondo: '#1E2A40', minimo: 6, oscuro: true },
  pizarra: { tinta: '#F4F1E6', halo: '#17302A', guia: '#9CAFA2', fondo: '#2D5545', minimo: 6, oscuro: true },
  papel: { tinta: '#3A2E22', halo: '#FFFBF3', guia: '#3A2E22', fondo: '#E9DCC4', minimo: 4.5 },
  contraste: { tinta: '#FFFFFF', halo: '#000000', guia: '#A0A0A0', fondo: '#000000', minimo: 7, oscuro: true },
  daltonismo: { tinta: '#17202E', halo: '#FFFFFF', guia: '#17202E', fondo: '#E8EDF4', minimo: 4.5, seguro: true },
};

export function temaPorId(id) { return TEMAS.find(t => t.id === id) || TEMAS[0]; }
