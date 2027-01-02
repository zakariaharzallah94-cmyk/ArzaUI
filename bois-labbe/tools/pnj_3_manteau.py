# Étape 3 : patron du manteau (champ de distance autour du corps → maille), puis simulation de tissu de la pose A vers la pose de repos
import sys; sys.path.insert(0, '/home/user/ArzaUI/bois-labbe/tools'); sys.path.append('/home/user/pub3d/boislabbe/pnj/pylib')
from pnj_commun import *
import numpy as np, bmesh, time
from scipy.spatial import cKDTree
ouvrir('2_pose'); arm, corps = bpy.data.objects['os'], bpy.data.objects['corps']; S = bpy.context.scene; S.frame_set(1)
me = corps.data; n = len(me.vertices); V = np.empty(n * 3); me.shape_keys.key_blocks['Basis'].data.foreach_get('co', V); V = V.reshape(-1, 3)
G = [g.name for g in corps.vertex_groups]; W = np.zeros((n, len(G)))
for v in me.vertices:
    for g in v.groups: W[v.index, g.group] = g.weight
W /= W.sum(1, keepdims=True); dom = np.array(G, dtype=object)[W.argmax(1)]
mats = np.zeros(n, int)
for p in me.polygons: mats[list(p.vertices)] = p.material_index
est = lambda *c: np.array([any(k in d for k in c) for d in dom])
habit = mats == 1; mains = est('Hand', 'Finger'); torse = habit & est('Spine', 'Pelvis', 'Clavicle', 'Neck'); bras = habit & est('UpperArm', 'Forearm') ; jambes = habit & est('Thigh', 'Calf')
os_ = {b.name: np.array(b.head_local) for b in arm.data.bones}; bt = {b.name: np.array(b.tail_local) for b in arm.data.bones}
print('cou', os_['Bip01 Neck'], 'tête', os_['Bip01 Head'], 'épaule', os_['Bip01 L UpperArm'], 'coude', os_['Bip01 L Forearm'], 'poignet', os_['Bip01 L Hand'], 'torse z', V[torse][:, 2].min(), V[torse][:, 2].max())
# maille du corps peu dense : on la suréchantillonne
rng = np.random.default_rng(3); tri = np.array([t.vertices[:] for t in (me.calc_loop_triangles() or me.loop_triangles)]); tri = tri[habit[tri].all(1)]
aire = np.linalg.norm(np.cross(V[tri[:, 1]] - V[tri[:, 0]], V[tri[:, 2]] - V[tri[:, 0]]), axis=1); ti = rng.choice(len(tri), 90000, p=aire / aire.sum()); b = rng.random((90000, 2)); b = np.where(b.sum(1, keepdims=True) > 1, 1 - b, b); b = np.c_[b, 1 - b.sum(1)]
V = (V[tri[ti]] * b[..., None]).sum(1); W = (W[tri[ti]] * b[..., None]).sum(1); dom = np.array(G, dtype=object)[W.argmax(1)]; habit = np.ones(len(V), bool)
mains = est('Hand', 'Finger'); torse = est('Spine', 'Pelvis', 'Clavicle', 'Neck'); bras = est('UpperArm', 'Forearm'); jambes = est('Thigh', 'Calf')
TAILLE, BAS, CY = 1.045, .235, .0
# coupe du corps : fonction d'appui (enveloppe convexe) par hauteur et angle ; angle 0 = +x, -90° = devant
phi = np.linspace(-np.pi, np.pi, 73)[:-1]; dirs = np.stack([np.cos(phi), np.sin(phi)], 1); zs = np.arange(.80, 1.54, .02); Hz = []
Q = V[torse | (jambes & (V[:, 2] > .78))]
for z in zs:
    q = Q[np.abs(Q[:, 2] - z) < .03][:, :2]; q = q - [0, CY]; Hz.append((q @ dirs.T).max(0))
Hz = np.array(Hz); d = phi[None] - phi[:, None]; c = np.cos(d)
def rayon(h): r = np.where(c > .15, h[:, None] / np.maximum(c, .15), 9); return r.min(0)
Rz = np.array([rayon(h) for h in Hz])
from scipy.ndimage import gaussian_filter
Rz = gaussian_filter(Rz, (1.2, 1.5), mode=('nearest', 'wrap'))
hanche = Rz[(zs > .84) & (zs < .98)].max(0)
res = float(sys.argv[1]) if len(sys.argv) > 1 else .0175; gx, gy, gz = np.arange(-.80, .80, res), np.arange(-.52, .52, res), np.arange(BAS - .06, 1.60, res)
X, Y, Z = np.meshgrid(gx, gy, gz, indexing='ij'); rho = np.hypot(X, Y - CY); th = np.arctan2(Y - CY, X)
from scipy.interpolate import RegularGridInterpolator as RGI
f = RGI((zs, np.append(phi, np.pi)), np.concatenate([Rz, Rz[:, :1]], 1), bounds_error=False, fill_value=None); fh = RGI((np.append(phi, np.pi),), np.append(hanche, hanche[0]), bounds_error=False, fill_value=None)
corpsR = f(np.stack([np.clip(Z, zs[0], zs[-1]), th], -1)); hR = fh(th[..., None])
des = np.clip(TAILLE - Z, 0, None); av = np.clip(-np.sin(th), 0, 1); ar = np.clip(np.sin(th), 0, 1)
marge = .012 + .018 * np.clip((Z - TAILLE) / .12, 0, 1)
buste = corpsR + marge
plis = 1 + .055 * np.clip(des / .5, 0, 1) * np.sin(11 * th + 1.3 * np.sin(2 * th)) 
k = np.clip(des / .16, 0, 1); k = k * k * (3 - 2 * k)
jupe = ((corpsR + .014) * (1 - k) + (np.maximum(hR, .165) + .022) * k + des * (.20 + .06 * ar + .02 * av)) * plis
sd = (rho - np.where(Z > TAILLE, buste, jupe)) * .85
sd = np.maximum(sd, Z - 1.47)
# épaules et haut : corps gonflé
t0 = cKDTree(V[torse | bras]); P = np.stack([X, Y, Z], -1).reshape(-1, 3)
dj = t0.query(P, distance_upper_bound=.09)[0].reshape(X.shape); dj = np.minimum(dj, .09) - .030
dj = np.where(Z > 1.30, dj, .05)
cou = np.maximum(np.hypot(X, Y - .012 - .25 * (1.52 - Z)) - .085, np.maximum(1.38 - Z, Z - 1.60)); dj = np.minimum(dj, cou)
def lisse(a, b, k): h = np.clip(.5 + .5 * (b - a) / k, 0, 1); return b * (1 - h) + a * h - k * h * (1 - h)
sd = lisse(sd, dj, .02)
manches = []
for c_ in 'LR':
    a, b, w = os_[f'Bip01 {c_} UpperArm'], os_[f'Bip01 {c_} Forearm'], os_[f'Bip01 {c_} Hand']; u = (w - b) / np.linalg.norm(w - b); bout = w + u * .035; fin = bout + u * .06
    a = a + (a - b) * .12
    def seg(p, q, r0, r1):
        e = q - p; L = e @ e; s = np.clip(((P - p) @ e) / L, 0, 1); return (np.linalg.norm(P - p - s[:, None] * e, axis=1) - (r0 + (r1 - r0) * s)).reshape(X.shape)
    m = lisse(seg(a, b, .092, .084), seg(b, fin, .084, .128), .03); sd = lisse(sd, m, .035); manches.append((bout, u))
sd = np.maximum(sd, BAS - .03 - Z)
def filet(s, o, h):  # « surface nets » : quadrilatères réguliers sur la surface s = 0
    s = s + 3.1e-5; n = np.array(s.shape) - 1; P = np.zeros((*n, 3)); K = np.zeros(n)
    for ax in range(3):
        a = np.moveaxis(s, ax, 0); c = (a[:-1] > 0) != (a[1:] > 0); t = np.where(c, a[:-1] / np.where(c, a[:-1] - a[1:], 1), 0)
        c, t = np.moveaxis(c, 0, ax), np.moveaxis(t, 0, ax); g = np.stack(np.meshgrid(*[np.arange(q, dtype=float) for q in c.shape], indexing='ij'), -1); g[..., ax] += t; g *= c[..., None]
        o1, o2 = [q for q in range(3) if q != ax]
        for i in (0, 1):
            for j in (0, 1):
                sl = [slice(None)] * 3; sl[o1] = slice(i, i + n[o1]); sl[o2] = slice(j, j + n[o2]); P += g[tuple(sl)]; K += c[tuple(sl)]
    ok = K > 0; num = -np.ones(n, int); num[ok] = np.arange(ok.sum()); v = P[ok] / K[ok][:, None] * h + o; F = []
    for ax in range(3):
        a = np.moveaxis(s, ax, 0); c = np.moveaxis((a[:-1] > 0) != (a[1:] > 0), 0, ax); o1, o2 = (ax + 1) % 3, (ax + 2) % 3; I = np.argwhere(c); I = I[(I[:, o1] > 0) & (I[:, o2] > 0) & (I[:, o1] < n[o1]) & (I[:, o2] < n[o2])]
        e1, e2 = np.eye(3, dtype=int)[o1], np.eye(3, dtype=int)[o2]; q = np.stack([num[tuple((I - d).T)] for d in (0 * e1, e1, e1 + e2, e2)], 1); dedans = s[tuple(I.T)] < 0; q[~dedans] = q[~dedans][:, ::-1]; F.append(q)
    return v, np.concatenate(F)
v, fa = filet(sd, [gx[0], gy[0], gz[0]], res); print('filet', v.shape, fa.shape, v.min(0), v.max(0), 'manquants', (fa < 0).sum())
m = bpy.data.meshes.new('manteau'); m.from_pydata(v.tolist(), [], fa.tolist()); m.update(); ob = bpy.data.objects.new('manteau', m); S.collection.objects.link(ob)
bpy.ops.object.select_all(action='DESELECT'); ob.select_set(True); bpy.context.view_layer.objects.active = ob
r = ob.modifiers.new('l', 'SMOOTH'); r.factor = .5; r.iterations = 5; bpy.ops.object.modifier_apply(modifier='l')
bm = bmesh.new(); bm.from_mesh(ob.data)
def couper(co, no, garde=lambda f: True, jeter=True):
    fs = [f for f in bm.faces if garde(f.calc_center_median())]; g = fs + list({e for f in fs for e in f.edges}) + list({v for f in fs for v in f.verts})
    bmesh.ops.bisect_plane(bm, geom=g, plane_co=co, plane_no=no, dist=1e-4)
    print('coupe', co, len(bm.verts), len(g))
    if jeter:
        no = Vector(no); co = Vector(co); d = [f for f in bm.faces if garde(f.calc_center_median()) and (f.calc_center_median() - co).dot(no) > 0]; bmesh.ops.delete(bm, geom=d, context='FACES')
couper((0, 0, BAS), (0, 0, -1)); 
for (bout, u), s in zip(manches, (1, -1)): couper(bout, u, lambda c, s=s: c.x * s > .33 and c.z > .82)
nc = os_['Bip01 Neck']; COU = Vector((0, float(nc[1]), float(nc[2]) + .012)); couper(COU, (0, -.30, 1), lambda c: abs(c.x) < .16 and c.z > 1.3)
# col : prolonge la boucle du cou
print('haut', max(v.co.z for v in bm.verts), len(bm.verts))
bord = [e for e in bm.edges if len(e.link_faces) == 1 and max(v.co.z for v in e.verts) > 1.42 and max(abs(v.co.x) for v in e.verts) < .16]; print('boucle du cou', len(bord))
vs = {v for e in bord for v in e.verts}; cc = sum((v.co for v in vs), Vector()) / len(vs); print('centre', cc, 'rayon', np.mean([(v.co - cc).length for v in vs]))
base = {}; HC = .155; NR = 9
for v in vs: base[v] = (v.co.copy(), v.co.copy())
eds = bord
for i in range(1, NR + 1):
    r = bmesh.ops.extrude_edge_only(bm, edges=eds); nv = [e for e in r['geom'] if isinstance(e, bmesh.types.BMVert)]; ne = [e for e in r['geom'] if isinstance(e, bmesh.types.BMEdge) and all(v in set(nv) for v in e.verts)]
    t = i / NR; nb = {}
    kd = [(b[1], b[0]) for b in base.values()]
    for v in nv:
        o = min(kd, key=lambda q: (q[0] - v.co).length_squared)[1]; dr = Vector((o.x - cc.x, o.y - cc.y, 0)); L = dr.length; dr.normalize(); dos = .5 + .5 * dr.y  # 1 = nuque, 0 = devant
        h = HC * (.62 + .38 * dos); e = -.004 + .012 * t + .050 * t ** 2.2 + (1 - dos) * .022 * t
        v.co = o + Vector((0, .10 * t * h, h * t)) + dr * e; nb[v] = (o, v.co.copy())
    base = nb; eds = ne
bm.normal_update()
# ouverture de devant : V du ceinturon au col, et fente jusqu'au bas
zt = TAILLE; HAUT = 1.66; w0, wh, wb = .010, .105, .085
dev = lambda c: c.y < -.02 and abs(c.x) < .2
for s in (1, -1):
    nh = Vector((s * (HAUT - zt), 0, -(wh - w0))).normalized(); nb_ = Vector((s * (zt - BAS), 0, (wb - w0))).normalized()
    couper((s * w0, 0, zt), nh, lambda c: dev(c) and c.z > zt - .02, False); couper((s * w0, 0, zt), nb_, lambda c: dev(c) and c.z < zt + .02, False)
def demi(z): return w0 + (wh - w0) * (z - zt) / (HAUT - zt) if z > zt else w0 + (wb - w0) * (zt - z) / (zt - BAS)
bmesh.ops.delete(bm, geom=[f for f in bm.faces if dev(f.calc_center_median()) and abs(f.calc_center_median().x) < demi(f.calc_center_median().z)], context='FACES')
bmesh.ops.remove_doubles(bm, verts=bm.verts, dist=.0035)
bmesh.ops.recalc_face_normals(bm, faces=bm.faces)
# garde le plus gros morceau
vu, best = set(), []
for f in bm.faces:
    if f in vu: continue
    q, comp = [f], []; vu.add(f)
    while q:
        g = q.pop(); comp.append(g)
        for e in g.edges:
            for h in e.link_faces:
                if h not in vu: vu.add(h); q.append(h)
    if len(comp) > len(best): best = comp
b_ = set(best); bmesh.ops.delete(bm, geom=[f for f in bm.faces if f not in b_], context='FACES')
bm.to_mesh(ob.data); bm.free(); ob.data.update(); m = ob.data; N = len(m.vertices); C = np.empty(N * 3); m.vertices.foreach_get('co', C); C = C.reshape(-1, 3); print('manteau', N, 'sommets', len(m.polygons), 'faces')
nrm = np.empty(N * 3); m.vertices.foreach_get('normal', nrm); nrm = nrm.reshape(-1, 3); print('normales vers dehors', (nrm[:, :2] * C[:, :2]).sum(1).mean())
if (nrm[:, :2] * C[:, :2]).sum(1).mean() < 0: m.flip_normals()
# poids : os du corps le plus proche, lissés
idx = np.where((torse | bras | jambes) & ~mains)[0]; dd, ii = cKDTree(V[idx]).query(C, k=12); w = 1 / (dd + .01) ** 2; w /= w.sum(1, keepdims=True); WM = (W[idx][ii] * w[..., None]).sum(1)
ar_ = np.array([e.vertices[:] for e in m.edges]); deg = np.bincount(ar_.ravel(), minlength=N)[:, None]
for _ in range(6):
    s = np.zeros_like(WM); np.add.at(s, ar_[:, 0], WM[ar_[:, 1]]); np.add.at(s, ar_[:, 1], WM[ar_[:, 0]]); WM = .5 * WM + .5 * s / deg
WM /= WM.sum(1, keepdims=True)
for j, g in enumerate(G):
    q = np.where(WM[:, j] > .01)[0]
    if len(q):
        vg = ob.vertex_groups.new(name=g)
        for i in q: vg.add([int(i)], float(WM[i, j]), 'REPLACE')
pin = np.clip(1 - np.abs(C[:, 2] - TAILLE) / .03, 0, 1) * 1.0; pin = np.where(np.abs(C[:, 0]) > .27, 0, pin)
colz = COU.z + .30 * (C[:, 1] - COU.y); col = (np.abs(C[:, 0]) < .2) & (C[:, 2] > colz - .02) & (C[:, 2] > 1.42); pin = np.where(col, 1, pin)
vg = ob.vertex_groups.new(name='epingle')
for i in np.where(pin > .001)[0]: vg.add([int(i)], float(pin[i]), 'REPLACE')
m.attributes.new('repos', 'FLOAT_VECTOR', 'POINT').data.foreach_set('vector', C.ravel()); m.attributes.new('col', 'FLOAT', 'POINT').data.foreach_set('value', col.astype(np.float32))
ob.modifiers.new('os', 'ARMATURE').object = arm
matiere('tissu', coul=(.045, .05, .10), rug=.85); m.materials.append(bpy.data.materials['tissu'])
for p in m.polygons: p.use_smooth = True
garder('3_patron')
rendre(VUES, TMP + '/patron.png', 300, 540, 8)
