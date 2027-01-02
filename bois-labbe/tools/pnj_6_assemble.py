# Étape 6 : assemblage (pose de repos = pose de liaison), corde, liserés, attributs du tissu, animation, export GLB
import sys; sys.path.insert(0, '/home/user/ArzaUI/bois-labbe/tools')
from pnj_commun import *
import numpy as np, bmesh
from mathutils.bvhtree import BVHTree
from scipy.spatial import cKDTree
ouvrir('5_cape'); arm, corps, mt, cp = (bpy.data.objects[n] for n in ('os', 'corps', 'manteau_pose', 'cape_pose')); S = bpy.context.scene; S.frame_set(1); rng = np.random.default_rng(5)
A = np.load(ET + '/anim.npz', allow_pickle=True); D, noms = A['D'], [str(n) for n in A['noms']]; D0 = D[0]; ix = {n: i for i, n in enumerate(noms)}
def xyz(me, src=None): a = np.empty(len(me.vertices) * 3); me.vertices.foreach_get('co', a); return a.reshape(-1, 3)
def attr(me, n): a = me.attributes[n]; k = 'vector' if a.data_type == 'FLOAT_VECTOR' else 'value'; o = np.empty(len(a.data) * (3 if k == 'vector' else 1)); a.data.foreach_get(k, o); return o.reshape(-1, 3) if k == 'vector' else o
# --- os : repos = image 0 de l'animation ---
R = {b.name: np.array(b.matrix_local) for b in arm.data.bones}; par = {b.name: b.parent.name if b.parent else None for b in arm.data.bones}
FACE = [b.name for b in arm.data.bones if par[b.name] == 'Bip01 Head' or (par[b.name] and par[par[b.name]] == 'Bip01 Head')]; FACE = [n for n in FACE if n not in ('Bip01 LEye', 'Bip01 REye')]; print('os du visage fondus', len(FACE))
n = len(corps.data.vertices); G = [g.name for g in corps.vertex_groups]; W = np.zeros((n, len(noms)))
for v in corps.data.vertices:
    for g in v.groups: W[v.index, ix[G[g.group]]] = g.weight
W /= W.sum(1, keepdims=True); M = np.einsum('vb,bij->vij', W, D0)
for kb in corps.data.shape_keys.key_blocks:
    c = np.empty(n * 3); kb.data.foreach_get('co', c); c = np.c_[c.reshape(-1, 3), np.ones(n)]; kb.data.foreach_set('co', np.einsum('vij,vj->vi', M, c)[:, :3].ravel())
corps.data.vertices.foreach_set('co', np.einsum('vij,vj->vi', M, np.c_[xyz(corps.data), np.ones(n)])[:, :3].ravel()); corps.data.update()
for f in FACE: W[:, ix['Bip01 Head']] += W[:, ix[f]]; W[:, ix[f]] = 0
arm.animation_data_clear()
for b in arm.pose.bones: b.matrix_basis = Matrix()
bpy.context.view_layer.objects.active = arm; bpy.ops.object.mode_set(mode='EDIT'); N0 = {}
for m in noms:
    e = arm.data.edit_bones[m]; P = D0[ix[m]] @ R[m]; N0[m] = P
for m in noms:
    e = arm.data.edit_bones[m]; e.use_connect = False
for m in noms:
    e = arm.data.edit_bones[m]; l = e.length; e.matrix = Matrix(N0[m].tolist()); e.length = l
for m in FACE: arm.data.edit_bones.remove(arm.data.edit_bones[m])
bpy.ops.object.mode_set(mode='OBJECT'); garde = [m for m in noms if m not in FACE]; N0 = {b.name: np.array(b.matrix_local) for b in arm.data.bones}
def lier(ob, W):
    ob.vertex_groups.clear(); W = W.copy(); o = np.argsort(-W, 1)[:, 4:]; np.put_along_axis(W, o, 0, 1); W /= W.sum(1, keepdims=True)
    for m in garde:
        q = np.where(W[:, ix[m]] > .004)[0]
        if len(q):
            g = ob.vertex_groups.new(name=m)
            for i in q: g.add([int(i)], float(W[i, ix[m]]), 'REPLACE')
    ob.modifiers.clear(); ob.modifiers.new('os', 'ARMATURE').object = arm; ob.parent = arm; ob.matrix_parent_inverse = Matrix()
lier(corps, W)
# --- tissu : poids, uv, attributs ---
TAILLE, BAS, TU = 1.045, .235, .40
def poids_objet(ob):
    w = np.zeros((len(ob.data.vertices), len(noms))); g = [x.name for x in ob.vertex_groups]
    for v in ob.data.vertices:
        for q in v.groups:
            if g[q.group] in ix: w[v.index, ix[g[q.group]]] = q.weight
    return w
def lisser(w, me, k):
    e = np.array([q.vertices[:] for q in me.edges]); d = np.maximum(np.bincount(e.ravel(), minlength=len(w)), 1)[:, None]
    for _ in range(k): s = np.zeros_like(w); np.add.at(s, e[:, 0], w[e[:, 1]]); np.add.at(s, e[:, 1], w[e[:, 0]]); w = .5 * w + .5 * s / d
    return w
Cm, Rm = xyz(mt.data), attr(mt.data, 'repos'); col = attr(mt.data, 'col')
if not len(mt.vertex_groups):  # les groupes suivent l'objet, pas la maille : on les reprend du patron
    with bpy.data.libraries.load(ET + '/3_patron.blend') as (a, b): b.objects = ['manteau']
    s_ = b.objects[0]; w = poids_objet(s_); assert len(w) == len(Cm)
else: w = poids_objet(mt)
for f in FACE: w[:, ix['Bip01 Head']] += w[:, ix[f]]; w[:, ix[f]] = 0
manche = np.abs(Rm[:, 0]) > .30 + .0 * Rm[:, 2]; manche &= Rm[:, 2] > .84
h = np.clip((TAILLE - .02 - Rm[:, 2]) / .12, 0, 1)[:, None]; h[manche] = 0
j = np.zeros_like(w); k = np.clip((.95 - Rm[:, 2]) / .5, 0, 1); k = k * k * (3 - 2 * k) * .75; g = np.clip(.5 + Cm[:, 0] / .24, 0, 1); g = g * g * (3 - 2 * g)
j[:, ix['Bip01 Pelvis']] = 1 - k; j[:, ix['Bip01 L Calf']] = k * g; j[:, ix['Bip01 R Calf']] = k * (1 - g); w = w * (1 - h) + j * h
tc = col > .5; w[tc] = 0; w[tc, ix['Bip01 Spine2']] = .72; w[tc, ix['Bip01 Neck']] = .28
w = lisser(w / w.sum(1, keepdims=True), mt.data, 3); Wm = w; lier(mt, w)
Cc = xyz(cp.data); _, ii = cKDTree(Cm).query(Cc, k=6); wc = Wm[ii].mean(1); wc[:, ix['Bip01 L Forearm']] *= .3; wc[:, ix['Bip01 R Forearm']] *= .3; wc /= wc.sum(1, keepdims=True); wc = lisser(wc, cp.data, 25); lier(cp, wc)
def uv_boucles(me, f):  # f(indices, face) -> uv par coin
    u = me.uv_layers.new(name='uv'); a = np.empty(len(me.loops) * 2); li = np.empty(len(me.loops), int); me.loops.foreach_get('vertex_index', li)
    a = f(li); u.data.foreach_set('uv', a.astype(np.float32).ravel())
lp = np.empty(len(mt.data.loops), int)
for p in mt.data.polygons: lp[list(p.loop_indices)] = p.index
fm = np.array([manche[list(p.vertices)].mean() > .5 for p in mt.data.polygons]); fg = np.array([Rm[list(p.vertices), 0].mean() > 0 for p in mt.data.polygons])
cb = {c: (R[f'Bip01 {c} UpperArm'][:3, 3], R[f'Bip01 {c} Hand'][:3, 3]) for c in 'LR'}
def uvm(li):
    p = Rm[li]; th = np.arctan2(p[:, 0], p[:, 1]); a = np.c_[th * .235, p[:, 2]]  # coupure devant, là où le manteau est ouvert
    for c, s in (('L', True), ('R', False)):
        o, q = cb[c]; e = (q - o) / np.linalg.norm(q - o); y = np.array([0, 1., 0]); y = y - e * (y @ e); y /= np.linalg.norm(y); z = np.cross(e, y); d = p - o; t = d @ e; an = np.arctan2(d @ y, d @ z)
        m = fm[lp] & (fg[lp] == s); f0 = {}
        for i in np.where(m)[0]: f0.setdefault(lp[i], []).append(i)
        for L in f0.values():
            if an[L].max() - an[L].min() > np.pi: an[L] = np.where(an[L] < 0, an[L] + 2 * np.pi, an[L])
        a[m] = np.c_[an * .10, t][m]
    return a / TU
uv_boucles(mt.data, uvm)
dn, an, dbas = attr(cp.data, 'bord'), attr(cp.data, 'ang'), attr(cp.data, 'dbas'); uv_boucles(cp.data, lambda li: np.c_[(an * .30)[li], (dn * .0165)[li]] / TU)
# occultation : dehors et dedans
def triangles(me): me.calc_loop_triangles(); return [t.vertices[:] for t in me.loop_triangles]
def bvh(objs):
    V, F = [], []
    for o in objs: k = len(V); V += [tuple(x) for x in xyz(o.data)]; F += [tuple(i + k for i in t) for t in triangles(o.data)]
    return BVHTree.FromPolygons(V, F)
tout = bvh([corps, mt, cp]); dirs = rng.normal(size=(40, 3)); dirs /= np.linalg.norm(dirs, axis=1, keepdims=True)
def occ(P, Nn, loin=.45):
    o = np.empty(len(P))
    for i, (p, q) in enumerate(zip(P, Nn)):
        d = dirs + q * 1.02; d /= np.linalg.norm(d, axis=1, keepdims=True); s = 0.; p0 = Vector(p + q * .004)
        for x in d: h_ = tout.ray_cast(p0, Vector(x), loin); s += 1 if h_[0] is None else (h_[3] / loin) ** 1.0 * .8
        o[i] = s / len(d)
    return o
def nor(me): a = np.empty(len(me.vertices) * 3); me.vertices.foreach_get('normal', a); return a.reshape(-1, 3)
def poser_attr(me, dh, vent, ao, ai, typ):
    c = me.color_attributes.new('infos', 'FLOAT_COLOR', 'POINT'); c.data.foreach_set('color', np.stack([np.clip(dh / .30, 0, 1), np.clip(vent, 0, 1), ao, ai], 1).astype(np.float32).ravel()); me.color_attributes.active_color = c
    u = me.uv_layers.new(name='type'); u.data.foreach_set('uv', np.tile([typ, 0], len(me.loops)).astype(np.float32))
Nm = nor(mt.data); s = np.sign((Nm[~manche & ~tc][:, :2] * Cm[~manche & ~tc][:, :2]).sum()); print('sens des normales', s)
if s < 0: mt.data.flip_normals(); mt.data.update(); Nm = nor(mt.data)
Nc = nor(cp.data)
if (Nc[:, :2] * Cc[:, :2]).sum() < 0: cp.data.flip_normals(); cp.data.update(); Nc = nor(cp.data)
dh = np.where(manche, .3, Rm[:, 2] - BAS); vm = np.clip((.98 - Rm[:, 2]) / .75, 0, 1) ** 1.4; vm[manche] = np.clip((1.12 - Cm[manche][:, 2]) / .3, 0, 1) * .22; vm[tc] = 0
print('occultation…', flush=True); poser_attr(mt.data, dh, vm, occ(Cm, Nm), occ(Cm, -Nm), 0); poser_attr(cp.data, dbas, np.clip(1 - dbas / .42, 0, 1) ** 1.3 * .6, occ(Cc, Nc), occ(Cc, -Nc), .2)
# --- liserés (tubes le long des bords, sauf le bas déchiré), corde ---
TV, TF, TW, TC, TU_, TT = [], [], [], [], [], []
def tube(P, r, wv, coul, typ, cotes=4, forme=None, tors=0., ferme=False):
    P = np.asarray(P, float); T = np.gradient(P, axis=0); T /= np.linalg.norm(T, axis=1, keepdims=True); u = np.cross(T[0], [0, 0, 1.] if abs(T[0][2]) < .9 else [1., 0, 0]); u /= np.linalg.norm(u); b0 = sum(len(x) for x in TV); L = 0; n = len(P)
    r = np.broadcast_to(r, (n,))
    for i in range(n):
        u = u - T[i] * (u @ T[i]); u /= np.linalg.norm(u); v = np.cross(T[i], u); L += np.linalg.norm(P[i] - P[i - 1]) if i else 0; f = np.arange(cotes) / cotes * 2 * np.pi
        q = r[i] * (forme(f) if forme is not None else 1); f2 = f + tors * L; TV.append(P[i] + (np.cos(f2) * q)[:, None] * u + (np.sin(f2) * q)[:, None] * v); TW.append(np.repeat(wv[i][None], cotes, 0)); TC.append(np.repeat(np.asarray(coul[i])[None], cotes, 0)); TU_.append(np.c_[f / (2 * np.pi) * .1, np.full(cotes, L)] / TU); TT.append(np.full(cotes, typ))
    for i in range(n - 1):
        for k in range(cotes): a, b = b0 + i * cotes + k, b0 + i * cotes + (k + 1) % cotes; TF.append((a, b, b + cotes, a + cotes))
    TF.append(tuple(b0 + k for k in range(cotes))[::-1]); TF.append(tuple(b0 + (n - 1) * cotes + k for k in range(cotes)))
def boucles(me, ok):
    bm = bmesh.new(); bm.from_mesh(me); vois = {}
    for e in bm.edges:
        if e.is_boundary and ok(e.verts[0].index) and ok(e.verts[1].index):
            a, b = e.verts[0].index, e.verts[1].index; vois.setdefault(a, []).append(b); vois.setdefault(b, []).append(a)
    bm.free(); ch, vu = [], set()
    for d in sorted(vois, key=lambda q: len(vois[q])):
        if d in vu: continue
        c = [d]; vu.add(d)
        while True:
            s = [x for x in vois[c[-1]] if x not in vu]
            if not s: break
            c.append(s[0]); vu.add(s[0])
        if len(c) > 8: ch.append(c + ([c[0]] if c[0] in vois[c[-1]] else []))
    return ch
Im = np.empty(len(Cm) * 4); mt.data.color_attributes['infos'].data.foreach_get('color', Im); Im = Im.reshape(-1, 4); Ic = np.empty(len(Cc) * 4); cp.data.color_attributes['infos'].data.foreach_get('color', Ic); Ic = Ic.reshape(-1, 4)
def lis(P, k=2):
    P = P.copy()
    for _ in range(k): P[1:-1] = .5 * P[1:-1] + .25 * (P[:-2] + P[2:])
    return P
for c in boucles(mt.data, lambda i: Rm[i, 2] > BAS + .02 or manche[i]): print('liseré manteau', len(c)); tube(lis(Cm[c]), .0036, Wm[c], Im[c], .4)
for c in boucles(cp.data, lambda i: dbas[i] > .03 and dn[i] > 0): print('liseré cape', len(c)); tube(lis(Cc[c]), .0036, wc[c], Ic[c], .4)
arbre_m = bvh([mt]); tm = cKDTree(Cm)
def surf(th, z, e):  # surface du manteau, du dedans vers le dehors
    d = Vector((math.sin(th), -math.cos(th), 0)); q = arbre_m.ray_cast(Vector((0, -.01, z)), d, .45); return np.array(q[0] + d * e) if q[0] else None
rc = .0105; forme = lambda f: 1 + .20 * np.cos(3 * f); TORS = 2 * np.pi / .062 
def corde(P, pr, vent):
    P = np.asarray(P); s = np.r_[0, np.cumsum(np.linalg.norm(np.diff(P, axis=0), axis=1))]; k = max(8, int(s[-1] / .0095)); t = np.linspace(0, s[-1], k); P = np.stack([np.interp(t, s, P[:, a]) for a in range(3)], 1); v = np.interp(t, s, vent)
    wv = np.zeros((k, len(noms))); q = tm.query(P, k=4)[1]; wv = Wm[q].mean(1); c = np.c_[np.ones(k), v, np.full(k, .85), np.full(k, .85)]; tube(P, pr, wv, c, .6, 8, forme, TORS)
NOEUD = .34  # angle du nœud, côté gauche du personnage
for tour, dz in ((0, .0125), (1, -.0125)):
    P = [surf(NOEUD + t, TAILLE + dz + .004 * math.sin(3 * t + tour), rc + .002) for t in np.linspace(.0, 2 * np.pi, 90)]; f0 = [i for i, p in enumerate(P) if p is None]; print('corde trous', len(f0)); P = [p for p in P if p is not None]; P = lis(np.array(P), 3); corde(P, rc, np.zeros(len(P)))
c0 = surf(NOEUD, TAILLE, .020); tg = np.array([math.cos(NOEUD), math.sin(NOEUD), 0]); no = np.array([math.sin(NOEUD), -math.cos(NOEUD), 0]); hz = np.array([0, 0, 1.])
t = np.linspace(0, 2 * np.pi, 40)  # nœud : trèfle serré
corde(c0 + (np.sin(t) + 2 * np.sin(2 * t))[:, None] * .0088 * tg + (np.cos(t) - 2 * np.cos(2 * t))[:, None] * .0088 * hz + (-np.sin(3 * t))[:, None] * .008 * no, rc * .95, np.zeros(40))
for dx, lg, ph in ((-.018, .40, .3), (.024, .31, 1.7)):
    P = [c0 + tg * dx * .3]
    for s in np.linspace(.03, lg, 16):
        th = NOEUD + dx / .16 * min(1, s / .1) + .035 * math.sin(s * 9 + ph); q = surf(th, TAILLE - s, .017 + .006 * math.sin(s * 14 + ph)); P.append(q if q is not None else P[-1] - hz * .025)
    P = lis(np.array(P), 2); corde(P, rc * .92, np.linspace(0, .35, len(P)))
    b = P[-1]; k = 7; Z = np.linspace(0, 1, k); PG = b + np.c_[.004 * np.sin(4 * Z), 0 * Z, -Z * .085]; r = np.interp(Z, [0, .12, .2, .3, 1], [.012, .017, .012, .017, .022]); q = tm.query(PG, k=4)[1]
    tube(PG, r, Wm[q].mean(1), np.c_[np.interp(Z, [0, .3, 1], [1, 1, 0.02]), .35 + .1 * Z, np.full(k, .8), np.full(k, .8)], .6, 9, lambda f: 1 + .16 * np.cos(9 * f / 1 * 1) + .10 * np.cos(4 * f), 0)
# attache de la cape : cordon rouge entre deux boutons de fer
g_, d_ = [Cc[(an > 2.2 * s) if False else np.where(dn == 1)[0]][k] for s, k in ((1, 2), (-1, -3))]; m_ = (g_ + d_) / 2
for e, dz, av in ((0, .0, .012), (1, -.018, .010)):
    s = np.linspace(-1, 1, 18); P = m_ + (d_ - g_)[None] * s[:, None] / 2 + np.c_[0 * s, -(av + .020 * (1 - s ** 2)), dz - .028 * (1 - s ** 2) * (1 + .5 * e)]; q = cKDTree(Cc).query(P, k=4)[1]; tube(P, .0042, wc[q].mean(1), np.c_[np.ones(18), np.zeros(18), np.full(18, .9), np.full(18, .9)], .4, 6, lambda f: 1 + .2 * np.cos(3 * f), 2 * np.pi / .02)
for p in (g_, d_):
    k = 6; Z = np.linspace(0, 1, k); PG = p + np.c_[0 * Z, -.004 - .014 * Z, -.006 + 0 * Z]; q = cKDTree(Cc).query(PG, k=4)[1]; tube(PG, [.006, .015, .017, .016, .011, .003], wc[q].mean(1), np.tile([1, 0, .9, .9], (k, 1)), .8, 10)
m = bpy.data.meshes.new('garniture'); m.from_pydata(np.concatenate(TV).tolist(), [], TF); m.update(); gt = bpy.data.objects.new('garniture', m); S.collection.objects.link(gt); TT = np.concatenate(TT); TU_ = np.concatenate(TU_); TC = np.concatenate(TC)
li = np.empty(len(m.loops), int); m.loops.foreach_get('vertex_index', li); u = m.uv_layers.new(name='uv'); u.data.foreach_set('uv', TU_[li].astype(np.float32).ravel()); c = m.color_attributes.new('infos', 'FLOAT_COLOR', 'POINT'); c.data.foreach_set('color', np.clip(TC, 0, 1).astype(np.float32).ravel()); u = m.uv_layers.new(name='type'); u.data.foreach_set('uv', np.c_[TT[li], 0 * TT[li]].astype(np.float32).ravel()); m.color_attributes.active_color = c
for p in m.polygons: p.use_smooth = True
lier(gt, np.concatenate(TW)); bm = bmesh.new(); bm.from_mesh(m); bmesh.ops.recalc_face_normals(bm, faces=bm.faces); bm.to_mesh(m); bm.free()
bpy.data.objects.remove(bpy.data.objects['corps_col'], do_unlink=True); corps.hide_render = False
garder('6_pieces')
matiere('liseré', coul=(.35, .01, .015)); m.materials.append(bpy.data.materials['liseré']); print('garniture', len(m.vertices), 'triangles', sum(len(p.vertices) - 2 for p in m.polygons), 'manteau', sum(len(p.vertices) - 2 for p in mt.data.polygons), 'cape', sum(len(p.vertices) - 2 for p in cp.data.polygons))
rendre(VUES + [('g', (.35, -1.15, 1.5), (.02, 0, 1.42), 50)], TMP + '/pieces.png', 330, 594, 10)
