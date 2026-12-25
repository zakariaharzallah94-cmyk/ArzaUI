# Main droite qui tient un crayon : pose calculée (moindres carrés) sur la main « generic-hand » (WebXR Input Profiles, licence MIT) → <sortie>/main.npz
# blender -b --factory-startup -P main-crayon.py -- <right.glb> <dossier de sortie>
# Repère de sortie (mètres) : mine du crayon à l'origine, papier z = 0, le crayon part vers +x −y (en bas à droite pour celui qui écrit).
import bpy, sys, math, numpy as np
from mathutils import Matrix, Vector
GLB, OUT = sys.argv[sys.argv.index('--') + 1:][:2]
bpy.ops.wm.read_factory_settings(use_empty=True); bpy.ops.import_scene.gltf(filepath=GLB)
arm = next(o for o in bpy.data.objects if o.type == 'ARMATURE'); me = next(o for o in bpy.data.objects if o.type == 'MESH' and 'hand' in o.name)
R0 = {b.name: np.array(arm.matrix_world @ b.matrix_local) for b in arm.data.bones}
for n in R0: R0[n][:3, :3] /= np.linalg.norm(R0[n][:3, :3], axis=0)
P0 = {n: M[:3, 3].copy() for n, M in R0.items()}
DOIGTS = {f: [f'{f}-finger-metacarpal', *(f'{f}-finger-phalanx-{k}' for k in ('proximal', 'intermediate', 'distal')), f'{f}-finger-tip'] for f in ('index', 'middle', 'ring', 'pinky')}
POUCE = ['thumb-metacarpal', 'thumb-phalanx-proximal', 'thumb-phalanx-distal', 'thumb-tip']


def rot(axe, a, c):  # rotation 4×4 d'angle a autour de axe passant par c
    axe = axe / np.linalg.norm(axe); K = np.array([[0, -axe[2], axe[1]], [axe[2], 0, -axe[0]], [-axe[1], axe[0], 0]]); r = np.eye(3) + math.sin(a) * K + (1 - math.cos(a)) * K @ K; M = np.eye(4); M[:3, :3] = r; M[:3, 3] = c - r @ c; return M


def chaine(noms, plis, ecart, pre=None):  # plis = flexions des articulations successives (rad) ; ecart = abduction de la première
    T, G = {}, np.eye(4) if pre is None else pre
    for i, n in enumerate(noms):
        B = R0[n]
        if i < len(plis):
            if i == 0 and ecart: G = G @ rot(B[:3, 1], ecart, P0[n])
            G = G @ rot(B[:3, 0], -plis[i], P0[n])
        T[n] = G.copy()
    return T


def pose(x):  # x : index 4, majeur 4, pouce 5, crayon 5
    T = {'wrist': np.eye(4)}
    for f, (e, a, b, c) in {'index': x[0:4], 'middle': x[4:8], 'ring': (-.02, x[5] + .22, x[6] + .42, .75), 'pinky': (-.06, x[5] + .24, x[6] + .46, .75)}.items():
        T[DOIGTS[f][0]] = np.eye(4); T.update(chaine(DOIGTS[f][1:], (a, b, c), e))
    B = R0[POUCE[0]]; g = rot(B[:3, 1], x[8], P0[POUCE[0]]) @ rot(B[:3, 2], x[9], P0[POUCE[0]]) @ rot(B[:3, 0], -x[10], P0[POUCE[0]])
    T[POUCE[0]] = g; T.update(chaine(POUCE[1:], (x[11], x[12]), 0, g)); return T


ap = lambda M, p: M[:3, :3] @ p + M[:3, 3]
RC = .0037  # rayon du crayon


def contact(T, n, recul, palm, cote):  # point de peau : recul depuis le bout, côté paume, côté pouce ; et sa normale
    B = R0[n]; q = P0[n] + B[:3, 2] * recul - B[:3, 1] * palm + B[:3, 0] * cote; v = -B[:3, 1] * palm + B[:3, 0] * cote
    return ap(T[n], q), T[n][:3, :3] @ (v / np.linalg.norm(v))


X0 = np.array([.22, .75, .70, .18, .0, .85, .95, .35, .1, .2, .35, .25, .30, -.050, .035, -.075, 0, 0.])
naturel = X0.copy(); poids = np.array([.16, .02, .05, .16, .08, .015, .03, .06, .012, .012, .012, .03, .04, 0, 0, 0, 0, 0])


def crayon(x, T):
    return x[13:16], np.array([math.cos(x[17]) * math.cos(x[16]), math.cos(x[17]) * math.sin(x[16]), math.sin(x[17])])


def ecarts(x):
    T = pose(x); t, d = x[13:16], None; m = ap(T['index-finger-phalanx-proximal'], P0['index-finger-phalanx-proximal'])
    # direction : de la mine vers le bourrelet au-dessus de la base de l'index, côté pouce
    B = R0['index-finger-phalanx-proximal']; appui = m + np.array([.009, .013, .004]) + np.array([x[16], x[17], 0]) * .01; L = np.linalg.norm(appui - t); d = (appui - t) / L
    I, nI = contact(T, 'index-finger-tip', .008, .0072, 0); P, nP = contact(T, 'thumb-tip', .010, .0085, 0); M, nM = contact(T, 'middle-finger-tip', .010, .003, -.0068)
    r, u = [], []
    for q, n, s, w in ((I, nI, .041, .12), (P, nP, .047, .2), (M, nM, .034, .2)):
        a = (q - t) @ d; e = q - t - a * d; h = np.linalg.norm(e); e = e / h; u.append(e); r += [(a - s) * 60, (h - RC) * 400, *(w * (n + e))]
    r += [.5 * (u[0] @ u[1] + .42), .5 * (u[0] @ u[2] + .55), .5 * (u[1] @ u[2] + .5), (L - .109) * 20, .05 * x[16], .05 * x[17]]
    return np.concatenate([r, (x - naturel) * poids * 9])


x, lam = X0.copy(), 1e-2; e = ecarts(x); c = e @ e
for k in range(400):
    J = np.stack([(ecarts(x + h) - e) / 1e-5 for h in np.eye(len(x)) * 1e-5], 1); dx = np.linalg.solve(J.T @ J + lam * np.diag(np.diag(J.T @ J) + 1e-9), -J.T @ e); n = ecarts(x + dx)
    if n @ n < c: x, e, c, lam = x + dx, n, n @ n, max(lam * .4, 1e-9)
    else: lam = min(lam * 3, 1e6)
T = pose(x); t = x[13:16]; m = ap(T['index-finger-phalanx-proximal'], P0['index-finger-phalanx-proximal']); appui = m + np.array([.009, .013, .004]) + np.array([x[16], x[17], 0]) * .01; d = (appui - t) / np.linalg.norm(appui - t)
print('coût', round(c, 4), 'angles', [round(math.degrees(v)) for v in x[:13]], 'L', round(np.linalg.norm(appui - t), 4))
for nom, a in (('index', ('index-finger-tip', .008, .0072, 0)), ('pouce', ('thumb-tip', .010, .0085, 0)), ('majeur', ('middle-finger-tip', .010, .003, -.0068))): q, n = contact(T, *a); s = (q - t) @ d; print(nom, 's', round(s * 1e3, 1), 'mm, distance à la surface', round((np.linalg.norm(q - t - s * d) - RC) * 1e3, 2), 'mm')
# maillage : peau pondérée, puis mise à plat sur le papier
W = np.array(me.matrix_world); V = np.array([W @ np.array([*v.co, 1]) for v in me.data.vertices])[:, :3]; G = {g.index: g.name for g in me.vertex_groups}; Q = np.zeros_like(V)
for i, v in enumerate(me.data.vertices):
    s = sum(g.weight for g in v.groups) or 1
    for g in v.groups: Q[i] += g.weight / s * ap(T.get(G[g.group], np.eye(4)), V[i])
F = [list(p.vertices) for p in me.data.polygons]
poignet = P0['wrist']; pj = ap(T['pinky-finger-phalanx-intermediate'], P0['pinky-finger-phalanx-intermediate']); hy = P0['pinky-finger-metacarpal']
def monde(El, Az, roul):  # amène d sur la direction voulue, puis roule autour d'elle
    D = np.array([math.cos(El) * math.cos(Az), math.cos(El) * math.sin(Az), math.sin(El)]); v = np.cross(d, D); s = np.linalg.norm(v); return (rot(D, roul, np.zeros(3)) @ rot(v, math.atan2(s, d @ D), np.zeros(3)))[:3, :3], D
mieux = None
for el in range(40, 68, 2):
    for a in np.linspace(-math.pi, math.pi, 241):
        M, D = monde(math.radians(el), 0, a); z = np.sort(((Q - t) @ M.T)[:, 2])[:20].mean(); w, p, h = (M @ (q - t) for q in (poignet, pj, hy))
        note = (max(0, -z - .0012) * 400 + max(0, z) * 150) + abs(p[2] - .010) * 60 + abs(h[2] - .020) * 40 + abs(w[2] - .036) * 25 + abs(el - 54) * .012
        if mieux is None or note < mieux[0]: mieux = (note, a, z, w, p, h, el)
_, a, z, w, p, h, el = mieux; Az = math.radians(-52) - math.atan2(w[1], w[0])  # l'avant-bras arrive d'en bas à droite
print('inclinaison', el, 'roulis', round(math.degrees(a)), 'bas de main', round(z * 1e3, 1), 'mm, hauteurs poignet', round(w[2] * 1e3), 'auriculaire', round(p[2] * 1e3), 'tranche', round(h[2] * 1e3), 'azimut crayon', round(math.degrees(Az)), 'note', round(mieux[0], 2))
M, D = monde(math.radians(el), Az, a); reperes = {}
def repere(cle, n, recul, dos):  # centre (peau, côté ongle) et axes largeur / longueur / normale
    B = R0[n]; q = P0[n] + B[:3, 2] * recul + B[:3, 1] * dos; reperes[cle] = np.stack([M @ (ap(T[n], q) - t), *(M @ T[n][:3, :3] @ B[:3, k] for k in (0, 2, 1))])
repere('ongle_pouce', 'thumb-tip', .007, .0085); repere('ongle_index', 'index-finger-tip', .005, .0068); repere('ongle_majeur', 'middle-finger-tip', .005, .0068)
for c, n, r in (('pli_pouce', 'thumb-phalanx-distal', .010), ('pli_index1', 'index-finger-phalanx-intermediate', .0105), ('pli_index2', 'index-finger-phalanx-distal', .008), ('pli_majeur1', 'middle-finger-phalanx-intermediate', .0105), ('pli_annu', 'ring-finger-phalanx-intermediate', .010)): repere(c, n, 0, r)
np.savez(f'{OUT}/main.npz', v=(Q - t) @ M.T, f=np.array([f + [-1] * (4 - len(f)) for f in F]), d=D, w=M @ (poignet - t), bras=M @ np.array([0, 0, 1.]), **reperes)
