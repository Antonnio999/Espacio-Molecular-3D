// Con cuántos píxeles y con qué suavizado se dibuja la escena (1.7.0). Puro: se prueba en Node.
//
// Un teléfono tiene 2,5 a 3 píxeles reales por punto de pantalla. Hasta la 1.6.0 la app dibujaba con 1,5, sin suavizar los bordes, y la calidad
// automática podía bajar a 0,65: las esferas y los anillos se veían con dientes de sierra. Ahora:
//   · teléfono capaz: hasta 2,5 («Alta»: hasta 3) · iPhone y iPad: nunca más de 2, porque Safari cierra la página si la memoria de video no
//     alcanza · teléfono de poca memoria: hasta 2
//   · la calidad automática no baja de 1,5 (1,25 en los de poca memoria). Para gastar menos está «Ahorro»
//   · en computador, todo igual que antes
export const TOPES = { movil: 2.5, alta: 3, ios: 2, modesto: 2, media: 1.75, ahorro: 1.25 };
export const PISOS = { movil: 1.5, modesto: 1.25 };
export const PIXELES = { escritorio: 6.5e6, tactil: 4e6 }; // píxeles por cuadro: una tableta grande no pasa de ahí
const ESCRITORIO = 2;

/** iPhone, iPod y iPad. Un iPad se presenta como un Mac, pero ningún Mac tiene pantalla táctil */
export const esIOS = ({ ua = '', plataforma = '', toques = 0 } = {}) => /iPhone|iPad|iPod/.test(ua) || /iPhone|iPad|iPod/.test(plataforma) || (/^Mac/.test(plataforma) && toques > 1);
/** Teléfono de poca memoria. Safari y Firefox no dicen cuánta tienen: ahí deciden los núcleos */
export const esModesto = ({ memoria, nucleos } = {}) => (memoria > 0 && memoria <= 3) || (nucleos > 0 && nucleos <= 4);

/**
 * Entre cuánto y cuánto puede moverse la nitidez. eq: { dpr, movil, ios, modesto, software, mac } · w y h: la ventana, en puntos ·
 * recorte: tope de la sesión después de que el sistema le quitó la tarjeta de video a la página (0: sin recorte)
 */
export function nitidezPara(modo, eq, w, h, recorte = 0) {
  const { dpr, software = false } = eq, area = Math.max(1, w * h), cabe = (px) => Math.max(1, Math.sqrt(px / area));
  if (software) { const max = modo === 'baja' ? Math.min(dpr, 1) * 0.75 : modo === 'media' ? Math.min(dpr, 1.25) : modo === 'alta' ? Math.min(dpr, ESCRITORIO) : Math.min(dpr, 1) * 0.85; return { max, min: modo === 'auto' ? Math.min(max, 0.5) : max }; }
  if (!eq.movil) {
    const max = modo === 'alta' ? Math.min(dpr, ESCRITORIO) : modo === 'media' ? Math.min(dpr, 1.25) : modo === 'baja' ? Math.min(dpr, 1) * 0.75 : Math.min(dpr, ESCRITORIO, eq.mac ? 2 : cabe(PIXELES.escritorio));
    return { max, min: modo === 'auto' ? Math.min(max, 0.8) : max };
  }
  const propio = eq.ios ? TOPES.ios : eq.modesto ? TOPES.modesto : modo === 'alta' ? TOPES.alta : TOPES.movil;
  const max = Math.min(dpr, propio, modo === 'media' ? TOPES.media : modo === 'baja' ? TOPES.ahorro : propio, cabe(PIXELES.tactil), recorte || Infinity);
  return { max, min: modo === 'auto' ? Math.min(max, eq.modesto ? PISOS.modesto : PISOS.movil) : max };
}
/** ¿Se suavizan los bordes? Se decide al abrir la app: el navegador no deja cambiarlo después */
export const conSuavizado = (modo, eq) => !eq.software && (eq.movil ? modo !== 'baja' : eq.dpr < 2);

/**
 * ¿Se salta este cuadro? En pantallas de 120 o 144 Hz se dibuja uno de cada dos o más. Muchos teléfonos bajan a 60 Hz al soltar el dedo: ahí
 * saltarse cuadros dejaba la escena a 30 por segundo, la calidad automática creía que el equipo era lento y le quitaba nitidez en cada toque.
 * Por eso, si desde el último dibujo ya pasó casi un sesentavo de segundo, se dibuja igual. turno: va contando · desde: milisegundos
 */
export const saltaCuadro = (cada, turno, desde) => cada > 1 && turno % cada !== 0 && desde < 1000 / 60 - 3;
