// Colores de los átomos (1.5.0). «De siempre» son los tradicionales, los de los libros y los kits (data/elementos.js). «Distinguibles» separa
// los que se confunden con daltonismo sin dejar de parecerse a ellos: el oxígeno sigue rojo, el nitrógeno azul y el azufre amarillo.
// Los 21 de APROBADOS son los elegidos a la vista; los de CALCULADOS se corrieron lo justo para no confundirse con H, C, N, O, F, S y Cl, que los
// acompañan en los compuestos. Los que no están aquí ya se distinguían y quedan igual. Lo comprueba tools/pruebas/paleta_atomos.mjs.
export const APROBADOS = {
  H: '#F2F2F2', C: '#3A3F4A', N: '#587CF7', O: '#B10A0A', F: '#A3D46A', Na: '#6F4BB4', Mg: '#66B393', Al: '#A0B1C6', Si: '#C79C6C', P: '#EF8C27', S: '#F7DC22',
  Cl: '#4FEA9F', K: '#6E29F7', Ca: '#3C8071', Fe: '#CC580A', Cu: '#A8825B', Zn: '#8992B1', Br: '#98443C', I: '#752D7E', Li: '#BC93F7', Ag: '#C6C6CB',
};
const CALCULADOS = {
  He: '#86BED0', Be: '#71B072', B: '#CC9CA0', Ne: '#4FACCD', Ar: '#32A8D0', Sc: '#C2C2C2', Cr: '#8A99BB', Mn: '#907AAF', Co: '#F090AC', Ni: '#50AC38', Ge: '#728F8F',
  As: '#B096D6', Se: '#D09400', Kr: '#3B7A96', Y: '#B8E7FF', Zr: '#7CBCBC', Nb: '#67B6BD', Tc: '#3BAAAA', Ru: '#248383', Cd: '#AB9D6B', Sb: '#9E63A9', La: '#88BCDB',
  Ce: '#B7B7AF', Pr: '#91AB73', Nd: '#73B797', Pm: '#67B78B', Sm: '#6BB78B', Eu: '#55B78B', Gd: '#45B78B', Tb: '#3CB78B', Dy: '#37B78B', Ho: '#3CB778', Er: '#48B675',
  Tm: '#24B03A', Yb: '#0CB32C', Hf: '#41B6F3', Ta: '#65B2FF', W: '#39ACEE', Re: '#1A719F', Pt: '#B8B8C8', Au: '#BC9A16', Pb: '#63656D', Bi: '#9E4FA9', Po: '#B76818',
  Rn: '#36768A', Ra: '#249530', Th: '#24AEF3', Pa: '#3CADFF', U: '#60B3FF', Np: '#3C749F', Pu: '#3C5FCF', Am: '#4850E6', Cm: '#5450E3', Bk: '#7243D7', Cf: '#8936C8',
  Es: '#9B13C8', Fm: '#A72BAE', Lr: '#BB0C72', Rf: '#CC3059', Db: '#D1305B', Sg: '#D92451', Bh: '#E02444', Hs: '#E6243A', Mt: '#EB3032',
};
export const DISTINGUIBLES = { ...APROBADOS, ...CALCULADOS };

const lin = (v) => (v <= 0.04045 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4);
const luz = (hex) => { const n = parseInt(hex.slice(1), 16); return 0.2126 * lin((n >> 16) / 255) + 0.7152 * lin(((n >> 8) & 255) / 255) + 0.0722 * lin((n & 255) / 255); };
/** Color de la letra sobre un átomo: el que más contrasta. Entre blanco y negro, uno de los dos siempre llega a 4,5 a 1; si alcanza, en vez
    de negro va la tinta oscura de la app */
const TINTA = '#17202E';
export function tintaAtomo(hex) {
  const L = luz(hex);
  if (1.05 / (L + 0.05) >= (L + 0.05) / 0.05) return '#FFFFFF';
  return (L + 0.05) / (luz(TINTA) + 0.05) >= 4.5 ? TINTA : '#000000';
}

/** Cómo se ve con cada daltonismo, en su forma más marcada (Machado, Oliveira y Fernandes, 2009), en RGB lineal */
export const DALTONISMO = {
  deuteranopia: { n: 'Deuteranopía', d: 'La más común: el verde y el rojo se parecen.', m: [0.367322, 0.860646, -0.227968, 0.280085, 0.672501, 0.047413, -0.01182, 0.04294, 0.968881] },
  protanopia: { n: 'Protanopía', d: 'El rojo se ve muy oscuro y se parece al verde.', m: [0.152286, 1.052583, -0.204868, 0.114503, 0.786281, 0.099216, -0.003882, -0.048116, 1.051998] },
  tritanopia: { n: 'Tritanopía', d: 'Poco frecuente: el azul se parece al verde, y el amarillo al rosado.', m: [1.255528, -0.076749, -0.178779, -0.078411, 0.930809, 0.147602, 0.004733, 0.691367, 0.3039] },
};
