# Genera los datos de elementos y moléculas para Espacio Molecular 3D
import json, math
import numpy as np
from mendeleev import element
from rdkit import Chem
from rdkit.Chem import AllChem

NOMBRES = """Hidrógeno Helio Litio Berilio Boro Carbono Nitrógeno Oxígeno Flúor Neón Sodio Magnesio Aluminio Silicio Fósforo Azufre Cloro Argón Potasio Calcio Escandio Titanio Vanadio Cromo Manganeso Hierro Cobalto Níquel Cobre Zinc Galio Germanio Arsénico Selenio Bromo Kriptón Rubidio Estroncio Itrio Circonio Niobio Molibdeno Tecnecio Rutenio Rodio Paladio Plata Cadmio Indio Estaño Antimonio Telurio Yodo Xenón Cesio Bario Lantano Cerio Praseodimio Neodimio Prometio Samario Europio Gadolinio Terbio Disprosio Holmio Erbio Tulio Iterbio Lutecio Hafnio Tantalio Wolframio Renio Osmio Iridio Platino Oro Mercurio Talio Plomo Bismuto Polonio Astato Radón Francio Radio Actinio Torio Protactinio Uranio Neptunio Plutonio Americio Curio Berkelio Californio Einstenio Fermio Mendelevio Nobelio Laurencio Rutherfordio Dubnio Seaborgio Bohrio Hasio Meitnerio Darmstatio Roentgenio Copernicio Nihonio Flerovio Moscovio Livermorio Teneso Oganesón""".split()
assert len(NOMBRES) == 118

SERIE = {
    'Nonmetals': ('No metal', 'nometal'), 'Noble gases': ('Gas noble', 'noble'),
    'Alkali metals': ('Metal alcalino', 'metal'), 'Alkaline earth metals': ('Metal alcalinotérreo', 'metal'),
    'Metalloids': ('Metaloide', 'metaloide'), 'Halogens': ('Halógeno', 'nometal'),
    'Poor metals': ('Metal del bloque p', 'metal'), 'Transition metals': ('Metal de transición', 'metal'),
    'Lanthanides': ('Lantánido', 'metal'), 'Actinides': ('Actínido', 'metal'),
}
VALENCIA = dict(H=1, He=0, Li=1, Be=2, B=3, C=4, N=3, O=2, F=1, Ne=0, Na=1, Mg=2, Al=3, Si=4, P=3, S=2, Cl=1, Ar=0,
                K=1, Ca=2, Ga=3, Ge=4, As=3, Se=2, Br=1, Kr=0, Rb=1, Sr=2, In=3, Sn=4, Sb=3, Te=2, I=1, Xe=0, Cs=1, Ba=2,
                Fe=3, Cu=2, Zn=2, Ag=1, Au=3)  # metales de transición: carga de su ion más común
IONICO = dict(Li=(1, 76), Na=(1, 102), K=(1, 138), Rb=(1, 152), Cs=(1, 167), Be=(2, 45), Mg=(2, 72), Ca=(2, 100),
              Sr=(2, 118), Ba=(2, 135), Al=(3, 54), F=(-1, 133), Cl=(-1, 181), Br=(-1, 196), I=(-1, 220),
              O=(-2, 140), S=(-2, 184), Se=(-2, 198), N=(-3, 146), P=(-3, 212), H=(-1, 140),
              Ga=(3, 62), In=(3, 80), Sn=(4, 69), Te=(-2, 221), Fe=(3, 55), Cu=(2, 73), Zn=(2, 74), Ag=(1, 115), Au=(3, 85))
COLOR = dict(H='#F2F2F2', C='#3A3F4A', N='#3D6FE0', O='#E5392E', F='#8FD14F', Cl='#35B84A', Br='#A23B2C', I='#7B3294',
             S='#F2C12E', P='#F28C28', Na='#8D58E3', K='#7A45C9', Li='#B07CF0', Mg='#58B368', Ca='#4E9A5A',
             He='#62D6E8', Ne='#4FB8D9', Ar='#3E9CC4', Kr='#2F86AE', B='#F0A8A0', Si='#C9A27A', Al='#A9B2BE',
             Be='#B9E08A', Fe='#C0643A', Cu='#C8803C', Zn='#8C96B4', Ag='#C9CCD3', Au='#E0B23A', Hg='#B8BDCB',
             Ga='#C28F8F', Ge='#668F8F', As='#B07ED6', Se='#E8A030', Rb='#6A3DB8', Sr='#3E9E5A', In='#A67573', Sn='#6E8585',
             Sb='#9E63B5', Te='#C9782A', Xe='#2A6F94', Cs='#5A2F9E', Ba='#2F8A4A')

def estado(e):
    mp, bp = e.melting_point, e.boiling_point
    if e.atomic_number > 100: return 'desconocido'
    if bp is not None and bp < 298.15: return 'gas'
    if mp is not None and mp > 298.15: return 'sólido'
    if mp is None: return 'sólido' if (bp is None or bp > 298.15) else 'gas'
    return 'líquido'

def pos_tabla(z, g, p):
    if 57 <= z <= 71: return 3 + (z - 57), 9
    if 89 <= z <= 103: return 3 + (z - 89), 10
    return g, p

elementos = []
for z in range(1, 119):
    e = element(z)
    nombre_s, clase = SERIE.get(e.series, ('Elemento', 'metal'))
    g = e.group_id
    col, fila = pos_tabla(z, g, e.period)
    ie = e.ionenergies.get(1) if e.ionenergies else None
    # afinidad electrónica: energía liberada al ganar un electrón (kJ/mol); 0 si el anión no es estable
    ea = e.electron_affinity
    ae = round(max(0.0, ea) * 96.485) if ea is not None else (0 if e.series == 'Noble gases' else None)
    elementos.append(dict(
        z=z, s=e.symbol, n=NOMBRES[z - 1], m=round(e.atomic_weight, 3) if e.atomic_weight else None,
        g=g, p=e.period, b=e.block, serie=nombre_s, clase=clase, x=col, y=fila,
        ra=round(e.atomic_radius) if e.atomic_radius else None, rc=round(e.covalent_radius_pyykko) if e.covalent_radius_pyykko else None, rv=round(e.vdw_radius) if e.vdw_radius else None,
        en=e.en_pauling, ie=round(ie * 96.485) if ie else None, ae=ae,
        d=round(e.density, 3) if e.density else None, est=estado(e),
        col=COLOR.get(e.symbol, e.jmol_color or '#9AA3B2'), conf=e.econf,
        ve=e.nvalence() if (e.block in ('s', 'p')) else None,
        val=VALENCIA.get(e.symbol), ion=IONICO.get(e.symbol)))

# ---------------- moléculas ----------------
import sys, os
sys.path.insert(0, os.path.dirname(__file__))
from moleculas_def import MOL, CATEGORIAS
R_ION = {s: v[1] / 100 for s, v in IONICO.items()}

def alinear(pos):
    pos = pos - pos.mean(axis=0)
    if len(pos) > 2:   # ejes principales para una vista agradable
        u, s, vt = np.linalg.svd(pos, full_matrices=False)
        pos = pos @ vt.T
    elif len(pos) == 2:
        d = pos[1] - pos[0]; L = np.linalg.norm(d)
        pos = np.array([[-L / 2, 0, 0], [L / 2, 0, 0]])
    return pos

def embeber(smi, seed=7):
    m = Chem.MolFromSmiles(smi)
    m = Chem.AddHs(m)
    if m.GetNumAtoms() == 1:
        return m, np.zeros((1, 3))
    if AllChem.EmbedMolecule(m, randomSeed=seed) != 0:
        AllChem.EmbedMolecule(m, randomSeed=seed, useRandomCoords=True)
    try:
        if AllChem.MMFFHasAllMoleculeParams(m): AllChem.MMFFOptimizeMolecule(m, maxIters=2000)
        else: AllChem.UFFOptimizeMolecule(m, maxIters=2000)
    except Exception:
        pass
    Chem.Kekulize(m, clearAromaticFlags=True)
    return m, m.GetConformer().GetPositions()

def desde_rdkit(m, pos):
    at = [[a.GetSymbol(), *pos[i], a.GetFormalCharge()] for i, a in enumerate(m.GetAtoms())]
    bo = [[b.GetBeginAtomIdx(), b.GetEndAtomIdx(), int(round(b.GetBondTypeAsDouble())), 'cov', 0] for b in m.GetBonds()]
    return at, bo

DIRS = {
    'lin': [(1, 0, 0), (-1, 0, 0)],
    'tri': [(0, 1, 0), (-0.866, -0.5, 0), (0.866, -0.5, 0)],
    'tbp': [(0, 1, 0), (0, -1, 0), (1, 0, 0), (-0.5, 0, 0.866), (-0.5, 0, -0.866)],
    'oct': [(1, 0, 0), (-1, 0, 0), (0, 1, 0), (0, -1, 0), (0, 0, 1), (0, 0, -1)],
}
def vsepr(central, ligs, geom, quitar):
    dirs = [np.array(d, float) for i, d in enumerate(DIRS[geom]) if i not in quitar]
    if geom == 'tri' and quitar:   # un par libre cierra un poco el ángulo (119°)
        a = np.radians(119 / 2); dirs = [np.array([-np.sin(a), -np.cos(a), 0]), np.array([np.sin(a), -np.cos(a), 0])]
    at = [[central, 0.0, 0.0, 0.0, 0]]
    bo = []
    for k, (s, o, L) in enumerate(ligs):
        d = dirs[k] / np.linalg.norm(dirs[k])
        at.append([s, *(d * L), 0]); bo.append([0, k + 1, o, 'cov', 0])
    return at, bo

def rotacion(a, b):
    # matriz que lleva el vector unitario a hacia b
    a = a / np.linalg.norm(a); b = b / np.linalg.norm(b)
    v = np.cross(a, b); c = float(np.dot(a, b))
    if np.linalg.norm(v) < 1e-8:
        if c > 0: return np.eye(3)
        p = np.array([1, 0, 0]) if abs(a[0]) < 0.9 else np.array([0, 1, 0])
        v = np.cross(a, p); v /= np.linalg.norm(v)
        return 2 * np.outer(v, v) - np.eye(3)
    vx = np.array([[0, -v[2], v[1]], [v[2], 0, -v[0]], [-v[1], v[0], 0]])
    return np.eye(3) + vx + vx @ vx * (1 / (1 + c))

SEM = {1: [(1, 0, 0)], 2: [(1, 0, 0), (-1, 0, 0)], 3: [(1, 0, 0), (-0.5, 0.866, 0), (-0.5, -0.866, 0)], 4: [(1, 1, 1), (-1, -1, 1), (-1, 1, -1), (1, -1, -1)]}
def ionico(cats, anis):
    at, bo = [], []
    if len(anis) == 1:
        m, pos = embeber(anis[0])
        a0, b0 = desde_rdkit(m, pos)
        at += a0; bo += b0
        cen = pos.mean(axis=0)
        sitios = []
        for i, a in enumerate(a0):
            sitios += [i] * max(0, -a[4])
        usados = []
        uno = len(a0) == 1
        for ci, (s, q) in enumerate(cats):
            if uno:
                d = np.array(SEM[len(cats)][ci], float); d /= np.linalg.norm(d)
                L = R_ION[s] + R_ION.get(a0[0][0], 1.4)
                at.append([s, *(pos[0] + d * L), q]); bo.append([0, len(at) - 1, 1, 'ion', 1]); continue
            libres = [x for x in sitios if x not in usados] or sitios
            elegidos = []
            for x in libres:
                if x not in elegidos: elegidos.append(x)
                if len(elegidos) == q: break
            usados += elegidos
            P = np.array([pos[x] for x in elegidos])
            mid = P.mean(axis=0)
            d = mid - cen
            if np.linalg.norm(d) < 1e-3: d = np.array([0, 1, 0.0])
            d /= np.linalg.norm(d)
            L = R_ION[s] + 1.40 * 0.92
            half = np.linalg.norm(P[0] - mid) if len(P) > 1 else 0
            h = np.sqrt(max(L * L - half * half, 0.6))
            at.append([s, *(mid + d * h), q])
            for x in elegidos: bo.append([x, len(at) - 1, 1, 'ion', 1])
    else:
        s, q = cats[0]
        at.append([s, 0.0, 0.0, 0.0, q])
        for k, smi in enumerate(anis):
            m, pos = embeber(smi)
            a0, b0 = desde_rdkit(m, pos)
            neg = next(i for i, a in enumerate(a0) if a[4] < 0)
            d = np.array(SEM[len(anis)][k], float); d /= np.linalg.norm(d)
            L = R_ION[s] + R_ION.get(a0[neg][0], 1.4)
            rel = pos - pos[neg]
            cen = rel.mean(axis=0)
            if np.linalg.norm(cen) > 1e-6: rel = rel @ rotacion(cen, d).T
            base = len(at)
            for i, a in enumerate(a0):
                at.append([a[0], *(rel[i] + d * L), a[4]])
            for b in b0: bo.append([b[0] + base, b[1] + base, b[2], 'cov', 0])
            bo.append([0, base + neg, 1, 'ion', 1])
    return at, bo

moleculas = []
for clave, nombre, fvis, cat, spec, desc, vida in MOL:
    if spec[0] == 'smi':
        m, pos = embeber(spec[1])
        at, bo = desde_rdkit(m, pos)
    elif spec[0] == 'vsepr':
        at, bo = vsepr(*spec[1:])
    else:
        at, bo = ionico(*spec[1:])
    pos = alinear(np.array([a[1:4] for a in at], float))
    at = [[a[0], *[round(float(v), 3) for v in pos[i]]] + ([a[4]] if a[4] else []) for i, a in enumerate(at)]
    bo = [b[:3] + ([b[3], b[4]] if b[3] != 'cov' else []) for b in bo]
    moleculas.append(dict(k=clave, n=nombre, f=fvis, cat=cat, d=desc, v=vida, at=at, b=bo))
categorias = [dict(k=k, t=t, d=d) for k, t, d in CATEGORIAS]

with open('src/data/elementos.js', 'w', encoding='utf-8') as f:
    f.write('export const ELEMENTOS = ' + json.dumps(elementos, ensure_ascii=False, separators=(',', ':')) + ';\n')
with open('src/data/moleculas.js', 'w', encoding='utf-8') as f:
    f.write('export const MOLECULAS = ' + json.dumps(moleculas, ensure_ascii=False, separators=(',', ':')) + ';\n')
    f.write('export const CATEGORIAS_MOL = ' + json.dumps(categorias, ensure_ascii=False, separators=(',', ':')) + ';\n')

# agua y amoníaco con el ángulo medido que dice la sección Geometría (RDKit entrega 103,9° y 105,9°)
def fijar_angulo(m, grados):
    at = m['at']
    c = np.array(at[0][1:4], float)
    v = [np.array(a[1:4], float) - c for a in at[1:]]
    eje = sum(x / np.linalg.norm(x) for x in v); eje /= np.linalg.norm(eje)
    mitad = math.radians(grados / 2)
    beta = mitad if len(v) == 2 else math.asin(math.sin(mitad) / (math.sqrt(3) / 2))
    for i, x in enumerate(v):
        p = x - eje * np.dot(x, eje); p /= np.linalg.norm(p)
        q = c + np.linalg.norm(x) * (math.cos(beta) * eje + math.sin(beta) * p)
        at[i + 1][1:4] = [round(float(n), 4) for n in q]
for m in moleculas:
    if m['k'] in ('h2o', 'nh3'): fijar_angulo(m, 104.5 if m['k'] == 'h2o' else 107.0)

# control rápido: ángulos y conteo de electrones con las mismas reglas que usa el simulador (mundo.js)
def ang(at, i, j, k):
    a, b, c = (np.array(at[x][1:4]) for x in (i, j, k))
    v1, v2 = a - b, c - b
    return math.degrees(math.acos(np.dot(v1, v2) / np.linalg.norm(v1) / np.linalg.norm(v2)))
d = {m['k']: m for m in moleculas}
for k, (i, j, l) in dict(h2o=(1, 0, 2), nh3=(1, 0, 2), so2=(1, 0, 2), o3=(0, 1, 2), sf4=(1, 0, 2), xef4=(1, 0, 2)).items():
    print(k, round(ang(d[k]['at'], i, j, l), 1), end=' · ')
print()
EL = {e['s']: e for e in elementos}
EXPANDE = set('P S Cl As Se Br Sb Te I Xe Kr'.split())
def ve_de(s):
    if s == 'H': return 1
    if s == 'He': return 2
    return EL[s]['ve'] or 0
def electrones(s, enl, qx):
    ve, val = ve_de(s), EL[s]['val'] or 0
    cov = gana = pierde = 0
    for (o, t, r) in enl:
        if r and t == 'ion': continue
        if t == 'cov': cov += o
        elif EL[s]['clase'] == 'metal': pierde += o
        else: gana += o
    usados = cov + gana + pierde + abs(qx)
    vef = val
    if s in EXPANDE and usados > val: vef = min(ve, val + 2 * math.ceil((usados - val) / 2))
    libres = max(0, vef - usados)
    tot = ve + gana - pierde - qx
    lp = max(0, math.floor((tot - cov - libres) / 2 + 0.5))
    return libres, lp
raros = []
for m in moleculas:
    enl = {i: [] for i in range(len(m['at']))}
    for b in m['b']:
        t = b[3] if len(b) > 3 else 'cov'; r = b[4] if len(b) > 4 else 0
        enl[b[0]].append((b[2], t, r)); enl[b[1]].append((b[2], t, r))
    for i, a in enumerate(m['at']):
        libres, lp = electrones(a[0], enl[i], a[4] if len(a) > 4 else 0)
        if libres: raros.append(f"{m['k']}:{a[0]}{i} libres={libres}")
print('átomos con electrones sin pareja:', raros)
print(len(elementos), 'elementos;', len(moleculas), 'moléculas;', len(categorias), 'categorías')
