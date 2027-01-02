# Deux mains tiennent un téléphone et écrivent avec les pouces : pose de repos puis une pose par touche (moindres carrés), sur « generic-hand » (WebXR Input Profiles, MIT) → <sortie>/pouces.npz
# blender -b --factory-startup -P pouces.py -- <right.glb> <dossier>. Repère (mètres) : centre de l'écran à l'origine, écran z = 0 face à +z, y vers le haut. Main gauche = miroir.
import bpy, sys, math, os, numpy as np
GLB, OUT = sys.argv[sys.argv.index('--') + 1:][:2]
src = open(os.path.dirname(os.path.abspath(__file__)) + '/../../pub-devis/scene3d/main-crayon.py').read(); exec(src[src.index('bpy.ops.wm.read'):src.index('def pose(x)')])
mm = .001; LX, LY, EP = 36 * mm, 78 * mm, 8.2 * mm  # demi-largeur, demi-hauteur, épaisseur du téléphone
ap = lambda M, p: M[:3, :3] @ p + M[:3, 3]
W = np.array(me.matrix_world); V = np.array([W @ np.array([*v.co, 1]) for v in me.data.vertices])[:, :3]; G = {g.index: g.name for g in me.vertex_groups}; OS = sorted(R0); w = np.zeros((len(V), len(OS)))
for i, v in enumerate(me.data.vertices):
    for g in v.groups:
        if G[g.group] in OS: w[i, OS.index(G[g.group])] += g.weight
w[w.sum(1) == 0, OS.index('wrist')] = 1; w /= w.sum(1, keepdims=True); VH = np.concatenate([V, np.ones((len(V), 1))], 1)
def pose(x):  # x : rotation 3, position 3 (cm), pouce 5, doigts 4×(écart, a, b, c)
    a = np.linalg.norm(x[:3]) + 1e-12; g = rot(x[:3] / a, a, P0['wrist']); g[:3, 3] += x[3:6] * .01 - P0['wrist']; T = {'wrist': g}
    for i, f in enumerate(DOIGTS): e, p, q, r = x[11 + 4 * i:15 + 4 * i]; T[DOIGTS[f][0]] = g; T.update(chaine(DOIGTS[f][1:], (p, q, r), e, g))
    B = R0[POUCE[0]]; h = g @ rot(B[:3, 1], x[6], P0[POUCE[0]]) @ rot(B[:3, 2], x[7], P0[POUCE[0]]) @ rot(B[:3, 0], -x[8], P0[POUCE[0]]); T[POUCE[0]] = h; T.update(chaine(POUCE[1:], (x[9], x[10]), 0, h)); return T
peau = lambda T: np.einsum('vb,bij,vj->vi', w, np.stack([T.get(n, T['wrist']) for n in OS]), VH)[:, :3]
def point(T, n, recul, palm, cote=0): B = R0[n]; return ap(T[n], P0[n] + B[:3, 2] * recul - B[:3, 1] * palm + B[:3, 0] * cote), T[n][:3, :3] @ -B[:3, 1], T[n][:3, :3] @ -B[:3, 2]
X0 = np.concatenate([[0, 0, 0, 7, -14, -4], [.15, .1, .1, .15, .25], *[(e, .5, .75, .4) for e in (.05, 0, -.03, -.06)]])
# départ : paume vers la gauche et le haut, doigts sous le téléphone
def depart():
    d = np.stack([ap(np.eye(4), P0['middle-finger-phalanx-proximal']) - P0['wrist'], R0['wrist'][:3, 1]], 1); d[:, 0] /= np.linalg.norm(d[:, 0]); d[:, 1] -= d[:, 0] * (d[:, 0] @ d[:, 1]); d[:, 1] /= np.linalg.norm(d[:, 1]); A = np.column_stack([d, np.cross(d[:, 0], d[:, 1])])
    u = np.array([-.35, .93, -.05]); u /= np.linalg.norm(u); n = np.array([.55, .15, -.82]); n -= u * (u @ n); n /= np.linalg.norm(n); B = np.column_stack([u, n, np.cross(u, n)]); R = B @ A.T; a = math.acos(np.clip((np.trace(R) - 1) / 2, -1, 1)); v = np.array([R[2, 1] - R[1, 2], R[0, 2] - R[2, 0], R[1, 0] - R[0, 1]]) / (2 * math.sin(a)); return v * a
X0[:3] = depart(); PAD = ('thumb-tip', .009, .0085)
def ecarts(x, cible, libre, base, boite=True):
    T = pose(x); q, n, d = point(T, *PAD); r = [*((q - cible) * 900), *((n - np.array([0, .15, -.99])) * 1.2)]
    if boite:
        u = np.array([-.55, .80, -.12]); r += list((d - u / np.linalg.norm(u)) * .9)
        for f, y in (('index', 22), ('middle', 0), ('ring', -22), ('pinky', -42)):
            p, m, _ = point(T, f'{f}-finger-phalanx-distal', .004, .0075); r += [(p[2] + EP) * 350, (p[1] - y * mm) * 40, (p[0] - 12 * mm) * 30, *((m - np.array([0, 0, 1])) * .25)]
        m = ap(T['thumb-phalanx-proximal'], P0['thumb-phalanx-proximal']); r += [min(0, m[0] - LX - 10 * mm) * 200, (m[2] + 6 * mm) * 60]
        Q = peau(T); dx, dy, dz = LX - np.abs(Q[:, 0]), LY - np.abs(Q[:, 1]), np.minimum(-Q[:, 2], Q[:, 2] + EP); dans = np.maximum(0, np.minimum(np.minimum(dx, dy), dz)); r.append(np.sqrt((dans ** 2).sum()) * 500)
    return np.concatenate([r, (x - base) * libre])
def resout(x, cible, libre, base, boite=True, n=120):
    f = lambda x: ecarts(x, cible, libre, base, boite); lam = 1e-2; e = f(x); c = e @ e; act = np.flatnonzero(libre < 50)
    for _ in range(n):
        J = np.zeros((len(e), len(x))); J[:, act] = np.stack([(f(x + h) - e) / 1e-5 for h in np.eye(len(x))[act] * 1e-5], 1); A = J.T @ J; dx = np.linalg.solve(A + lam * np.diag(np.diag(A) + 1e-6), -J.T @ e); k = f(x + dx)
        if k @ k < c: av = c; x, e, c, lam = x + dx, k, k @ k, max(lam * .4, 1e-9)
        else: lam *= 3; av = c * 2
        if lam > 1e6 or av - c < 1e-7 * c: break
    return x, c
lib = np.concatenate([[.10] * 3, [.08] * 3, [.5, .5, .5, .35, .35], *[(1.2, .35, .35, .5)] * 4])
R_, c = resout(X0.copy(), np.array([15, -42, 0.]) * mm, lib, X0); T = pose(R_); Q = peau(T)
print('repos coût', round(c, 3), 'pouce', [round(math.degrees(v)) for v in R_[6:11]], 'doigts', [round(math.degrees(v)) for v in R_[11:]], 'poignet', (T['wrist'] @ np.array([*P0['wrist'], 1]))[:3].round(3), 'dans la boîte', int(((np.abs(Q[:, 0]) < LX - .001) & (np.abs(Q[:, 1]) < LY - .001) & (Q[:, 2] < -.001) & (Q[:, 2] > -EP + .001)).sum()))
XS, YS = np.arange(-2, 35, 6.), np.arange(-64, 13, 7.); lt = np.concatenate([[14] * 3, [3.] * 3, [.10, .10, .10, .08, .08], [99.] * 16]); GR = np.zeros((2, len(YS), len(XS), len(R_)))
pire = 0
for k, z in enumerate((-.6, 8)):
    for j, y in enumerate(YS):
        for i, x in enumerate(XS):
            dep = R_ if (i, j, k) == (0, 0, 0) else GR[k - 1, j, i] if k else GR[k, j, i - 1] if i else GR[k, j - 1, i]; GR[k, j, i], c = resout(dep.copy(), np.array([x, y, z]) * mm, lt, R_ + np.eye(len(R_))[4] * (.085 * max(0, y + 34) - .05 * max(0, -50 - y)), False, 40); q = point(pose(GR[k, j, i]), *PAD)[0]; pire = max(pire, np.abs(q - np.array([x, y, z]) * mm).max() if y < -20 else 0)
print('écart le plus grand sur le clavier', round(pire * 1e3, 2), 'mm')
# maillage fin au repos (main ouverte), poids, repères des ongles et des plis
m0 = me.copy(); m0.data = me.data.copy(); bpy.context.scene.collection.objects.link(m0); m0.modifiers.clear(); a = m0.modifiers.new('w', 'WELD'); a.merge_threshold = 1e-5; a = m0.modifiers.new('s', 'SUBSURF'); a.levels = a.render_levels = 3; m0.parent = None
fin = bpy.data.meshes.new_from_object(m0.evaluated_get(bpy.context.evaluated_depsgraph_get()), preserve_all_data_layers=True, depsgraph=bpy.context.evaluated_depsgraph_get()); vf = np.array([W @ np.array([*v.co, 1]) for v in fin.vertices])[:, :3]; wf = np.zeros((len(vf), len(OS)), np.float32)
for i, v in enumerate(fin.vertices):
    for g in v.groups:
        if G[g.group] in OS: wf[i, OS.index(G[g.group])] += g.weight
wf[wf.sum(1) == 0, OS.index('wrist')] = 1; wf /= wf.sum(1, keepdims=True); reperes = {}
def repere(cle, n, recul, dos): B = R0[n]; reperes[cle] = np.stack([P0[n] + B[:3, 2] * recul + B[:3, 1] * dos, B[:3, 0], B[:3, 2], B[:3, 1]])
repere('ongle_pouce', 'thumb-tip', .007, .0085); repere('ongle_index', 'index-finger-tip', .005, .0068)
for c, n, r in (('pli_pouce', 'thumb-phalanx-distal', .010), ('pli_index1', 'index-finger-phalanx-intermediate', .0105), ('pli_index2', 'index-finger-phalanx-distal', .008)): repere(c, n, 0, r)
np.savez(f'{OUT}/os.npz', **R0); np.savez(f'{OUT}/pouces.npz', v=vf, w=wf, f=np.array([list(p.vertices) + [-1] * (4 - len(p.vertices)) for p in fin.polygons]), os=OS, repos=R_, grille=GR, xs=XS, ys=YS, bas=peau(pose(GR[0, 3, 3])), **reperes); print('sommets', len(vf))
