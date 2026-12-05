// Paletas de color de la aplicación. Cada una responde a una situación de la sala de clases.
export const TEMAS = [
  { id: 'claro', nombre: 'Laboratorio claro', uso: 'La paleta de siempre. Para salas con luz natural y pantallas brillantes.', muestra: ['#F3F6FA', '#FFFFFF', '#17202E', '#1E6BFF'] },
  { id: 'noche', nombre: 'Noche', uso: 'Fondo azul oscuro. Para salas oscuras o con cortinas cerradas: encandila menos al proyectar.', muestra: ['#0E1522', '#182235', '#E8EEF8', '#4C8DFF'] },
  { id: 'pizarra', nombre: 'Pizarra', uso: 'Verde de pizarrón con letras color tiza. Conocido por todos y descansado para la vista.', muestra: ['#1D3A2F', '#23463A', '#F4F1E6', '#E9B949'] },
  { id: 'papel', nombre: 'Papel', uso: 'Tonos cálidos de cuaderno. Menos brillo para clases largas o lectura en pantalla.', muestra: ['#F3EADB', '#FFFBF3', '#3A2E22', '#B0581F'] },
  { id: 'contraste', nombre: 'Alto contraste', uso: 'Negro, blanco y amarillo. Para estudiantes con baja visión o proyectores con poca luz.', muestra: ['#000000', '#1A1A1A', '#FFFFFF', '#FFD400'] },
  { id: 'daltonismo', nombre: 'Colores seguros', uso: 'Cambia verde y rojo por azul y naranjo, que se distinguen aunque se tenga daltonismo.', muestra: ['#F3F6FA', '#FFFFFF', '#0072B2', '#D55E00'] },
];

// Cómo se adaptan las etiquetas 3D (que se dibujan en lienzos) a cada paleta
export const TEMA3D = {
  claro: null,
  noche: { tarjeta: 'rgba(24, 34, 53, 0.95)', tinta: '#E8EEF8', borde: '#3A4A66', oscuro: true },
  pizarra: { tarjeta: 'rgba(35, 70, 58, 0.95)', tinta: '#F4F1E6', borde: '#4E7466', oscuro: true },
  papel: { tarjeta: 'rgba(255, 251, 243, 0.97)', tinta: '#3A2E22', borde: '#E2D3B8' },
  contraste: { tarjeta: 'rgba(0, 0, 0, 0.97)', tinta: '#FFFFFF', borde: '#FFD400', oscuro: true },
  daltonismo: { seguro: true },
};

export function temaPorId(id) { return TEMAS.find(t => t.id === id) || TEMAS[0]; }
