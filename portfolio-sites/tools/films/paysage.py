# Arbres à feuilles, haie, massifs et herbe en brins : maillages numpy, copiés par instances (chargé par lormeau.py après atelier.py)
gp = np.random.default_rng(11)
def brut(nom, V, F, m, C=None):
    me = bpy.data.meshes.new(nom); k = F.shape[1]; me.vertices.add(len(V)); me.vertices.foreach_set('co', V.astype('f').ravel()); me.loops.add(F.size); me.loops.foreach_set('vertex_index', F.astype('i').ravel()); me.polygons.add(len(F)); me.polygons.foreach_set('loop_start', np.arange(0, F.size, k, dtype='i')); me.polygons.foreach_set('loop_total', np.full(len(F), k, 'i')); me.update(calc_edges=True)
    if C is not None: a = me.color_attributes.new('teinte', 'FLOAT_COLOR', 'POINT'); a.data.foreach_set('color', np.c_[C, np.ones(len(C))].astype('f').ravel())
    me.materials.append(m); o = bpy.data.objects.new(nom, me); sc.collection.objects.link(o); return o
def vegetal(nom, ru=.55, tr=.35):
    m = bpy.data.materials.new(nom); m.use_nodes = True; N, Lk = m.node_tree.nodes, m.node_tree.links; N.clear(); o = N.new('ShaderNodeOutputMaterial'); a = N.new('ShaderNodeAttribute'); a.attribute_name = 'teinte'; h = N.new('ShaderNodeHueSaturation'); Lk.new(a.outputs['Color'], h.inputs['Color'])
    q = N.new('ShaderNodeMapRange'); Lk.new(N.new('ShaderNodeObjectInfo').outputs['Random'], q.inputs[0]); q.inputs[3].default_value = .72; q.inputs[4].default_value = 1.22; Lk.new(q.outputs[0], h.inputs['Value'])
    d = N.new('ShaderNodeBsdfDiffuse'); t = N.new('ShaderNodeBsdfTranslucent'); s = N.new('ShaderNodeBsdfGlossy'); s.inputs['Roughness'].default_value = ru; [Lk.new(h.outputs[0], x.inputs['Color']) for x in (d, t)]; x = N.new('ShaderNodeMixShader'); x.inputs[0].default_value = tr; Lk.new(d.outputs[0], x.inputs[1]); Lk.new(t.outputs[0], x.inputs[2]); y = N.new('ShaderNodeMixShader'); y.inputs[0].default_value = .05; Lk.new(x.outputs[0], y.inputs[1]); Lk.new(s.outputs[0], y.inputs[2]); Lk.new(y.outputs[0], o.inputs[0]); return m
FE_v = vegetal('feuilles'); BR_v = vegetal('brins', .4, .45); EC_v = mat('ecorce', (.055, .040, .028), .9)
def quads(P, D, t, C):  # une feuille = un losange posé en P, tourné vers D
    n = len(P); u = np.cross(D, gp.normal(size=(n, 3))); u /= np.linalg.norm(u, axis=1)[:, None] + 1e-9; v = np.cross(D, u); v /= np.linalg.norm(v, axis=1)[:, None] + 1e-9; t = t[:, None]
    return np.stack([P - u * t, P - v * t * .55, P + u * t, P + v * t * .55], 1).reshape(-1, 3), np.arange(4 * n).reshape(-1, 4), np.repeat(C, 4, 0)
def feuillage(nom, lobes, n, t, bas, haut):  # lobes : (centre, rayon) ; les feuilles tiennent dans l'écorce de chaque boule
    W = np.array([r ** 2 for _, r in lobes]); k = gp.choice(len(lobes), n, p=W / W.sum()); d = gp.normal(size=(n, 3)); d /= np.linalg.norm(d, axis=1)[:, None]; C_ = np.array([c for c, _ in lobes])[k]; r = np.array([q for _, q in lobes])[k]; e = 1 - .42 * gp.random(n) ** 1.7; b = 1 + .20 * np.sin(d[:, 0] * 7 + k) * np.sin(d[:, 1] * 6 + 2 * k) * np.sin(d[:, 2] * 8); P = C_ + d * (r * e * b)[:, None]
    z = P[:, 2]; j = np.clip(.62 * (z - z.min()) / np.ptp(z) + .38 * (e - .58) / .42 + gp.normal(0, .14, n), 0, 1)[:, None]; C = np.array(bas) * (1 - j) + np.array(haut) * j
    return brut(nom, *(lambda q: (q[0], q[1], FE_v, q[2]))(quads(P, d + gp.normal(0, .55, (n, 3)), t * gp.uniform(.6, 1.25, n), C)))
AR_v = []
for i in range(5):
    lo = [((0, 0, 1.05), .50)] + [((math.cos(a) * q, math.sin(a) * q, h), s) for a, q, h, s in [(gp.uniform(0, 6.3), gp.uniform(.28, .56), gp.uniform(.66, 1.42), gp.uniform(.24, .40)) for _ in range(15)]] + [((gp.normal(0, .10), gp.normal(0, .10), 1.36 + .04 * i), .36)]
    f = feuillage(f'arbre{i}', lo, 38000, .023, (.026, .052, .013), ((.170, .255, .050), (.125, .220, .055), (.215, .265, .048), (.145, .235, .042), (.110, .195, .060))[i]); tr = []
    for (c, s) in lo[1:9]: A = np.array((0, 0, .42)); B = np.array(c); L_ = np.linspace(0, 1, 5); tr.append(np.array([A + (B - A) * x + np.array((0, 0, -.10 * math.sin(math.pi * x))) for x in L_]))
    V, F = [], []
    for ch, r0, r1 in [(np.array([(0, 0, z) for z in (-.05, .15, .3, .45, .75, 1.1)]), .062, .030)] + [(c, .028, .008) for c in tr]:
        b0 = sum(map(len, V)); m_ = len(ch); an = np.linspace(0, 2 * math.pi, 8)[:-1]; V.append(np.concatenate([p + np.c_[np.cos(an), np.sin(an), 0 * an] * (r0 + (r1 - r0) * s / (m_ - 1)) for s, p in enumerate(ch)])); F += [[b0 + s * 7 + a, b0 + s * 7 + (a + 1) % 7, b0 + s * 7 + 7 + (a + 1) % 7, b0 + s * 7 + 7 + a] for s in range(m_ - 1) for a in range(7)]
    AR_v.append((f, brut(f'tronc{i}', np.concatenate(V), np.array(F), EC_v)))
for a, b in AR_v: a.location = b.location = (0, 0, -300)
def arbre(i, x, y, t, r):
    for o in AR_v[i]: pose(copie(o), (x, y, 0), (0, 0, r), (t, t, t * (.92 + .16 * (r % 1))))
for k in range(46): an_ = math.radians(28 + 3.0 * k + gp.normal(0, 1.2)); di = gp.uniform(44, 96); arbre(gp.integers(5), di * math.cos(an_), di * math.sin(an_), gp.uniform(3.6, 6.2), gp.uniform(0, 6.3))
arbre(0, -13.5, 17, 3.4, 1.1); arbre(2, 15.5, 13, 3.9, 4.2); arbre(3, -21, 22, 4.3, 2.6)
hx = np.linspace(-1, 1, 15); HI_v = feuillage('haie', [((x, gp.normal(0, .05), .34 + .03 * math.sin(5 * x)), .27) for x in hx] + [((x + .05, gp.normal(0, .05), .12), .24) for x in hx], 24000, .020, (.028, .054, .014), (.150, .240, .055)); HI_v.location = (0, 0, -300)
for k in range(22): x = -44 + 4 * k; pose(copie(HI_v), (x, 19.5 + .5 * math.sin(k), 0), (0, 0, math.pi * (k % 2) + gp.normal(0, .03)), (2.15, 2.2, 2.3 + .25 * math.sin(3 * k)))
MA_v = [feuillage(f'massif{i}', [((gp.normal(0, .42), gp.normal(0, .26), gp.uniform(.22, .48)), gp.uniform(.20, .32)) for _ in range(9)], 7000, .032, (.030, .062, .018), h) for i, h in enumerate(((.18, .28, .08), (.30, .20, .42), (.14, .25, .07)))]
for o in MA_v: o.location = (0, 0, -300)
for i, x, y, t in ((0, -LT / 2 - .55, -1.55, 1.0), (1, -LT / 2 - .50, -.45, .85), (2, -LT / 2 - .60, .70, 1.1), (1, -LT / 2 - .5, 1.7, .8), (0, LT / 2 + .55, -1.3, 1.0), (2, LT / 2 + .6, .2, .95), (1, -LT / 2 + .25, -2.75, .62), (1, LT / 2 - .35, -2.75, .66)): pose(copie(MA_v[i]), (x, y, 0), (0, 0, x * 9), t)
CO_v = []
for i in range(7):
    n = 3400; p = np.c_[gp.uniform(-.62, .62, (n, 2)), np.zeros(n)]; a = gp.uniform(0, 6.3, n); h = gp.uniform(.035, .085, n) * (1 + .5 * (np.sin(p[:, 0] * 5 + i) * np.sin(p[:, 1] * 5) > .5)); w = np.c_[-np.sin(a), np.cos(a), 0 * a] * gp.uniform(.0025, .0045, n)[:, None]; pe = np.c_[np.cos(a), np.sin(a), 0 * a] * (h * gp.uniform(.2, .9, n))[:, None]; hz = np.c_[0 * a, 0 * a, h]
    V = np.stack([p - w, p + w, p + w * .7 + pe * .35 + hz * .65, p - w * .7 + pe * .35 + hz * .65, p + pe + hz + w * .08, p + pe + hz - w * .08], 1).reshape(-1, 3); q = 6 * np.arange(n)[:, None]; F = np.concatenate([q + (0, 1, 2, 3), q + (3, 2, 4, 5)]); j = gp.random(n)[:, None]; c = np.array((.130, .235, .045)) * (1 - j) + np.array((.290, .360, .090)) * j; c[gp.random(n) < .06] = (.42, .36, .17); C = np.repeat(c, 6, 0).reshape(-1, 6, 3); C[:, :2] *= .42; C[:, 2:4] *= .85; CO_v.append(brut(f'herbe{i}', V, F, BR_v, C.reshape(-1, 3)))
for o in CO_v: o.location = (0, 0, -300)
for x in np.arange(-21, 21, 1.05):
    for y in np.arange(-6, 19, 1.05):
        if abs(x) < LT / 2 - .35 and abs(y) < 1.75: continue
        s = gp.uniform(.95, 1.25); pose(copie(CO_v[gp.integers(7)]), (x + gp.normal(0, .10), y + gp.normal(0, .10), 0), (0, 0, gp.uniform(0, 6.3)), (s, s, s * gp.uniform(.8, 1.35)))
