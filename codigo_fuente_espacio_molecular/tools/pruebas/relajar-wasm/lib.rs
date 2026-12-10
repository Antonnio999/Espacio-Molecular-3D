//! Prototipo de la Fase 3: el cálculo de `Mundo._relajar` (src/mundo.js) en WebAssembly, para medir si conviene.
//! Hace exactamente las mismas operaciones, en el mismo orden, que la versión optimizada en JS (que usa three.js).
//! Las moléculas con 5 o 6 pares alrededor de un átomo (PCl₅, SF₆…) no se calculan acá: el lado JS las deja en JS.
//!
//! Uso desde JS (ver tools/pruebas/relajar-wasm.mjs):
//!   id = nueva(atomos, enlaces, grupos, vecinos, pares)  → reserva una molécula
//!   ptr_*(id)                                             → dónde escribir posiciones, enlaces, ángulos y pares
//!   relajar(id, pasos, k)                                 → relaja `pasos` veces; devuelve la fuerza máxima
//!
//! Solo para pruebas: no se compila con la app.

use std::cell::RefCell;

const KB: f64 = 0.55;
const KA: f64 = 0.22;
const KR: f64 = 0.12;

#[link(wasm_import_module = "env")]
extern "C" {
    /// Math.random de JS (solo en un caso raro: dos enlaces justo en línea).
    fn azar() -> f64;
}

#[derive(Default)]
struct Molecula {
    pos: Vec<f64>,     // x, y, z de cada átomo
    f: Vec<f64>,       // fuerza de cada átomo
    enlaces: Vec<u32>, // pares (a, b)
    largos: Vec<f64>,  // largo ideal de cada enlace
    centro: Vec<u32>,  // átomo central de cada grupo de ángulos
    inicio: Vec<u32>,  // dónde empiezan sus vecinos en `vecinos` (uno más que grupos)
    vecinos: Vec<u32>, // vecinos covalentes de cada grupo
    th0: Vec<f64>,     // ángulo ideal (radianes) de cada grupo
    pares: Vec<u32>,   // pares (x, y) que se repelen si se acercan
    radios: Vec<f64>,  // distancia mínima de cada par
}

thread_local! {
    static MOLECULAS: RefCell<Vec<Molecula>> = const { RefCell::new(Vec::new()) };
}

#[no_mangle]
pub extern "C" fn nueva(atomos: u32, enlaces: u32, grupos: u32, vecinos: u32, pares: u32) -> u32 {
    let (na, ne, ng, nv, np) = (
        atomos as usize,
        enlaces as usize,
        grupos as usize,
        vecinos as usize,
        pares as usize,
    );
    MOLECULAS.with(|m| {
        let mut m = m.borrow_mut();
        m.push(Molecula {
            pos: vec![0.0; 3 * na],
            f: vec![0.0; 3 * na],
            enlaces: vec![0; 2 * ne],
            largos: vec![0.0; ne],
            centro: vec![0; ng],
            inicio: vec![0; ng + 1],
            vecinos: vec![0; nv],
            th0: vec![0.0; ng],
            pares: vec![0; 2 * np],
            radios: vec![0.0; np],
        });
        (m.len() - 1) as u32
    })
}

macro_rules! puntero {
    ($nombre:ident, $campo:ident, $t:ty) => {
        #[no_mangle]
        pub extern "C" fn $nombre(id: u32) -> *mut $t {
            MOLECULAS.with(|m| {
                m.borrow_mut()
                    .get_mut(id as usize)
                    .map_or(std::ptr::null_mut(), |x| x.$campo.as_mut_ptr())
            })
        }
    };
}
puntero!(ptr_pos, pos, f64);
puntero!(ptr_enlaces, enlaces, u32);
puntero!(ptr_largos, largos, f64);
puntero!(ptr_centro, centro, u32);
puntero!(ptr_inicio, inicio, u32);
puntero!(ptr_vecinos, vecinos, u32);
puntero!(ptr_th0, th0, f64);
puntero!(ptr_pares, pares, u32);
puntero!(ptr_radios, radios, f64);

#[no_mangle]
pub extern "C" fn relajar(id: u32, pasos: u32, k: f64) -> f64 {
    MOLECULAS.with(|m| {
        m.borrow_mut()
            .get_mut(id as usize)
            .map_or(-1.0, |x| x.relajar(pasos, k))
    })
}

#[inline(always)]
fn largo(x: f64, y: f64, z: f64) -> f64 {
    (x * x + y * y + z * z).sqrt()
}
/// `x || 1e-6` de JS (0 y NaN pasan a 1e-6).
#[inline(always)]
fn o_minimo(l: f64) -> f64 {
    if l == 0.0 || l.is_nan() {
        1e-6
    } else {
        l
    }
}

impl Molecula {
    fn relajar(&mut self, pasos: u32, k: f64) -> f64 {
        let Molecula {
            pos: p,
            f,
            enlaces,
            largos,
            centro,
            inicio,
            vecinos,
            th0,
            pares,
            radios,
        } = self;
        let n = p.len() / 3;
        let mut max_f = 0.0;
        for _ in 0..pasos {
            f.fill(0.0);
            // enlaces: resortes hacia el largo ideal
            for (&[ea, eb], &l0) in enlaces.as_chunks::<2>().0.iter().zip(largos.iter()) {
                let (a, b) = (3 * ea as usize, 3 * eb as usize);
                let (mut dx, mut dy, mut dz) =
                    (p[b] - p[a], p[b + 1] - p[a + 1], p[b + 2] - p[a + 2]);
                let l = o_minimo(largo(dx, dy, dz));
                let s = (l - l0) * KB / l;
                dx *= s;
                dy *= s;
                dz *= s;
                f[a] += dx;
                f[a + 1] += dy;
                f[a + 2] += dz;
                f[b] -= dx;
                f[b + 1] -= dy;
                f[b + 2] -= dz;
            }
            // ángulos entre cada par de vecinos de un átomo central
            for g in 0..centro.len() {
                let a = 3 * centro[g] as usize;
                let (i0, i1) = (inicio[g] as usize, inicio[g + 1] as usize);
                let t0 = th0[g];
                for i in i0..i1 {
                    for j in (i + 1)..i1 {
                        let (x, y) = (3 * vecinos[i] as usize, 3 * vecinos[j] as usize);
                        let (mut ux, mut uy, mut uz) =
                            (p[x] - p[a], p[x + 1] - p[a + 1], p[x + 2] - p[a + 2]);
                        let lu = o_minimo(largo(ux, uy, uz));
                        let s = 1.0 / lu;
                        ux *= s;
                        uy *= s;
                        uz *= s;
                        let (mut vx, mut vy, mut vz) =
                            (p[y] - p[a], p[y + 1] - p[a + 1], p[y + 2] - p[a + 2]);
                        let lv = o_minimo(largo(vx, vy, vz));
                        let s = 1.0 / lv;
                        vx *= s;
                        vy *= s;
                        vz *= s;
                        let cs = (ux * vx + uy * vy + uz * vz).clamp(-1.0, 1.0);
                        let th = cs.acos();
                        let fz = KA * 1.6 * (t0 - th);
                        if fz.abs() < 1e-6 {
                            continue;
                        }
                        let (mut px, mut py, mut pz) = (ux * cs - vx, uy * cs - vy, uz * cs - vz);
                        if px * px + py * py + pz * pz < 1e-10 {
                            // SAFETY: función importada de JS sin argumentos (Math.random).
                            let (rx, ry, rz) =
                                unsafe { (azar() - 0.5, azar() - 0.5, azar() - 0.5) };
                            let d = -(rx * ux + ry * uy + rz * uz);
                            px = rx + ux * d;
                            py = ry + uy * d;
                            pz = rz + uz * d;
                        }
                        let lp = largo(px, py, pz);
                        let s = 1.0 / if lp == 0.0 || lp.is_nan() { 1.0 } else { lp };
                        px *= s;
                        py *= s;
                        pz *= s;
                        let (mut qx, mut qy, mut qz) = (vx * cs - ux, vy * cs - uy, vz * cs - uz);
                        if qx * qx + qy * qy + qz * qz < 1e-10 {
                            qx = px;
                            qy = py;
                            qz = pz;
                        } else {
                            let lq = largo(qx, qy, qz);
                            let s = 1.0 / if lq == 0.0 || lq.is_nan() { 1.0 } else { lq };
                            qx *= s;
                            qy *= s;
                            qz *= s;
                        }
                        f[x] += px * fz;
                        f[x + 1] += py * fz;
                        f[x + 2] += pz * fz;
                        f[y] += qx * fz;
                        f[y + 1] += qy * fz;
                        f[y + 2] += qz * fz;
                        let m = -fz;
                        f[a] += px * m;
                        f[a + 1] += py * m;
                        f[a + 2] += pz * m;
                        f[a] += qx * m;
                        f[a + 1] += qy * m;
                        f[a + 2] += qz * m;
                    }
                }
            }
            // choques: pares que se acercan más que su distancia mínima se empujan
            for (&[qx0, qy0], &r) in pares.as_chunks::<2>().0.iter().zip(radios.iter()) {
                let (x, y) = (3 * qx0 as usize, 3 * qy0 as usize);
                let (mut dx, mut dy, mut dz) =
                    (p[y] - p[x], p[y + 1] - p[x + 1], p[y + 2] - p[x + 2]);
                let l = o_minimo(largo(dx, dy, dz));
                if l >= r {
                    continue;
                }
                let s = -(r - l) * KR / l;
                dx *= s;
                dy *= s;
                dz *= s;
                f[x] += dx;
                f[x + 1] += dy;
                f[x + 2] += dz;
                f[y] -= dx;
                f[y + 1] -= dy;
                f[y + 2] -= dz;
            }
            // mover cada átomo según su fuerza (paso limitado)
            max_f = 0.0;
            for i in 0..n {
                let a = 3 * i;
                let m = largo(f[a], f[a + 1], f[a + 2]);
                if m > max_f {
                    max_f = m;
                }
                let paso = (m * k).min(0.12);
                if m > 1e-9 {
                    let s = paso / m;
                    p[a] += f[a] * s;
                    p[a + 1] += f[a + 1] * s;
                    p[a + 2] += f[a + 2] * s;
                }
            }
        }
        max_f
    }
}
