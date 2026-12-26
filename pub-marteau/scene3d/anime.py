"""Mouvements : chaque objet reçoit une clé par image (seulement quand il bouge). Tout est écrit en secondes, calé sur temps.json."""
H, G9 = T['h'], 9.8; V_ = json.load(open(ICI + '/../src/voix.json')); CACHE = (0, 9, 0); Z0 = -.012
ETAT = {}
def pose(o, loc=None, rot=None, ech=None):
    for ch, v in (('location', loc), ('rotation_euler', rot), ('scale', ech)):
        if v is None: continue
        v = tuple(round(float(x), 6) for x in ((v,) * 3 if isinstance(v, (int, float)) else v)); k = (o.name, ch); av = ETAT.get(k)
        if av and av[0] == v: continue
        if av and av[1] < F_ - 1: o.keyframe_insert(ch, frame=F_ - 1)
        setattr(o, ch, v); o.keyframe_insert(ch, frame=F_); ETAT[k] = (v, F_)
def cle(sock, v, k):
    v = round(v, 5); av = ETAT.get(k)
    if av and av[0] == v: return
    if av and av[1] < F_ - 1: sock.keyframe_insert('default_value', frame=F_ - 1)
    sock.default_value = v if not hasattr(sock.default_value, '__len__') else (0, v, 0); sock.keyframe_insert('default_value', frame=F_); ETAT[k] = (v, F_)

# ---------- caméra : hauteur visée, largeur du cadre, azimut (deg), plongée (deg)
ZPL = ETAG + HP / 2; NEUFZ = ZPL
KZ = [(0, -.040), (H[-1], -.036), (T['p1'] - .1, -.135), (T['p2'], -.205), (T['p2'] + .30, -.235), (T['toi'] + .02, -.505), (T['aie'] + .02, -.540), (T['pose'] + .05, ZPL - .02), (T['neuf'], ZPL - .012), (T['et'][0] - .45, ZPL + .01), (T['et'][0], -2.235), (T['et'][1], -2.365), (T['et'][2], -2.52), (T['prix'], ZP - .045), (T['retour'], ZP - .055), (T['retour'] + .42, -.040), (T['fin'], -.040)]
KW = [(0, .400), (.10, .398), (H[-1], .425), (T['p1'], .455), (T['p2'], .462), (T['toi'] + .3, .455), (T['aie'], .435), (T['pose'], .43), (T['r'][0], .385), (T['r'][2], .368), (T['neuf'] + .3, .355), (T['et'][0] - .5, .375), (T['et'][0], .482), (T['et'][2], .482), (T['prix'], .47), (T['compris'], .455), (T['retour'], .445), (T['retour'] + .42, .44), (T['offre'], .435), (T['fin'], .400)]
KA = [(0, -9), (H[-1], -12), (T['p1'], 6), (T['p2'], 12), (T['toi'] + .2, 7), (T['pose'], -4), (T['r'][0], -17), (T['r'][2], -9), (T['neuf'] + .4, 0), (T['et'][0], 11), (T['et'][1], -9), (T['et'][2], 9), (T['prix'], 0), (T['compris'], -7), (T['retour'], -9), (T['retour'] + .42, -12), (T['fin'], -9)]
KP = [(0, 7), (H[-1], 3), (T['p1'], 5), (T['toi'] + .3, -2), (T['pose'], 8), (T['neuf'], 3), (T['et'][0], 5), (T['prix'], 9), (T['retour'], 7), (T['retour'] + .42, 4), (T['fin'], 7)]
CHOCS = [(T['prix'] + .055 * i, .45) for i in range(1, 5)] + [(h, .55) for h in H[:-1]] + [(H[-1], 1.0), (T['p1'], .9), (T['p2'], .9), (T['pose'], 1.3), (T['prix'], 1.5), (T['compris'], .9), (T['f0'], .8)] + [(g, .5) for g in T['g']] + [(T['offre'], .7), (T['boum'], 1.5)]
def camera(t):
    z, w, a, p = ligne(t, KZ), ligne(t, KW), rad(ligne(t, KA)), rad(ligne(t, KP)); z += .0012 * math.sin(t * 1.7); a += .004 * math.sin(t * 2.3)
    for c, q in CHOCS:
        d = t - c
        if 0 < d < .4: z += .0042 * q * amorti(d, 11, 13); a += .008 * q * amorti(d, 9, 12)
    d = w / (20.25 / 45); v = Vector((math.sin(a) * math.cos(p), -math.cos(a) * math.cos(p), math.sin(p))) * d; c = Vector((0, 0, z)); pos = c + v; r = (c - pos).to_track_quat('-Z', 'Y').to_euler(); roulis = .010 * math.sin(t * 1.1) + sum(.012 * q * amorti(t - c_, 8, 11) for c_, q in CHOCS if 0 < t - c_ < .4)
    m = r.to_matrix() @ Euler((0, 0, roulis)).to_matrix(); pose(CAM, pos, m.to_euler('XYZ')); pose(RIG, (0, 0, ligne(t, KZ)))
    cd.dof.focus_distance = d - .012; cd.dof.keyframe_insert('focus_distance', frame=F_)

# ---------- marteau : pivot au bout du manche, tête qui frappe vers le mur
ALPHA = rad(56); E1 = Vector((-math.cos(ALPHA), 0, math.sin(ALPHA))); LM = (.160 + .123) * EM; NUL = Vector((0, -1, 0))
def marteau(t, coups, entree=None, sortie=None):
    """coups : [(instant, x, z, amplitude°)] ; l'angle vaut 0 à l'impact."""
    k = next((i for i, c in enumerate(coups) if t < c[0]), len(coups)); x = z = None
    if k < len(coups):
        a = coups[k - 1] if k else (coups[0][0] - .42, .152, 0, 0); b = coups[k]; u = born((t - a[0]) / (b[0] - a[0])); x, z = lerp(a[1], b[1], dd(u / .75)), lerp(a[2], b[2], dd(u / .75)); amp = b[3]
        th = amp * (sort(u / .52) if u < .52 else 1 - born((u - .52) / .48) ** 2.4)
    else:
        a = coups[-1]; u = born((t - a[0]) / .42); x, z = a[1] + .42 * u ** 2.2, a[2] - .30 * u ** 2.2; th = 62 * sort(u)
        if u >= 1: return pose(MART, CACHE)
    if entree and t < entree: return pose(MART, CACHE)
    th = rad(th) - rad(1.2) * amorti(t - (coups[k - 1][0] if k else -9), 16, 20); P = Vector((x, -.0125, z)) - E1 * LM + NUL * .044 * EM; d = math.cos(th) * E1 + math.sin(th) * NUL; s = math.sin(th) * E1 - math.cos(th) * NUL
    M = Matrix((-s, d.cross(-s), d)).transposed(); pose(MART, P + d * .123 * EM, M.to_euler('XYZ'))  # à th = 0, la face plate (x = -4,4 cm) touche la cible
GR1 = [0, 1, 2, 2, 3, 3, 3]; GR2 = [0, 0, 0, 1, 1, 1, 2, 2, 2]; xg = lambda M, G, k: sum(x for (_, x, _), g in zip(M, G) if g == k) / G.count(k)
COUPS1 = [(h, xg(MOT1, GR1, k), (-1) ** k * .003, a) for k, (h, a) in enumerate(zip(H[:-1], (50, 46, 40, 40)))] + [(H[-1], .152, 0, 62)]
COUPS2 = [(T['f0'], .0, .118, 58)] + [(g, xg(MOT2, GR2, k), .002, 38) for k, g in enumerate(T['g'])] + [(T['boum'], .152, 0, 80), (T['fin'] + H[0], xg(MOT1, GR1, 0), .003, 50)]
def lettres(t, M, GR, C, chute):
    for i, (e, x, c) in enumerate(M):
        d = t - C[GR[i]] - .012 * (i % 3)
        if d < 0 or (chute and t > chute + .5): pose(e, CACHE); continue
        y = -.0075 - .050 * max(0, math.sin(min(math.pi, d / .15 * math.pi))) * (1 if d < .15 else 0); ec = min(1, .25 + d / .05); rz = .5 * math.exp(-9 * d) * math.sin(26 * d + i) if d < .7 else 0; ry = .10 * math.exp(-5 * d) * math.sin(30 * d + i * 2) if d < 1 else 0; z = 0; xx = x
        for h in C + ([H[-1]] if M is MOT1 else []):
            if h > C[GR[i]] and 0 < t - h < .3: y -= .010 * max(0, amorti(t - h, 5, 9)); ry += .05 * amorti(t - h, 12, 10) * (-1) ** i
        if chute and t > chute + .004 * i: q = t - chute - .004 * i; z = .25 * q - .5 * G9 * 1.7 * q * q; y -= .45 * q; ry += (-1) ** i * 5 * q; rz += 3 * q * (1 if i % 2 else -1); xx += .15 * q * math.sin(i * 2.1)
        pose(e, (xx, y, z), (rz * .4, ry, rz), ec)

# ---------- la loupe décolle de la barre, grossit le nom, balaie vers les résultats
LX, LZ = -.1015, .0055
def loupe(t):
    a, b = V_['B61'][0] - .02, T['p1'] + .16; hors = a < t < T['retour'] + .2; pose(LOUPE, CACHE if hors else (-.122, -.0125, -.026))
    if not a < t < b: return pose(LOUPE2, CACHE)
    K = lambda *v: ligne(t, [(a + d, x) for d, x in v]); w = b - a
    x = K((0, LX), (.24, -.040), (.62, .062), (.78, .066), (w, .32)); z = K((0, LZ), (.26, .012), (.58, .004), (w - .16, -.13), (w, -.24)); y = K((0, -.012), (.24, -.085), (.60, -.080), (w, -.26)); e = K((0, .262), (.24, .92), (w, 1.0))
    pose(LOUPE2, (x, y, z), (K((0, 0), (.24, .22), (.6, .08), (w, .5)), rad(K((0, -42), (.26, -30), (.58, -50), (w, -86))), K((0, 0), (.24, -.25), (.58, .12), (w, .3))), e)

# ---------- plaques qui claquent sur le mur
def claque(o, t, t0, p, i=0, chute=None, d_=.17, dep=(.10, -.55, .20)):
    d = t - t0
    if d < -d_ or (chute and t > chute + .5): return pose(o, CACHE)
    if d < 0: u = 1 + d / d_; q = u ** 1.6; return pose(o, (p[0] + dep[0] * (1 - q), p[1] + dep[1] * (1 - q), p[2] + dep[2] * (1 - q)), (-.9 * (1 - q), .5 * (1 - q) * (-1) ** i, .7 * (1 - q)))
    x, y, z, rx, ry, rz = *p, 0, .022 * amorti(d, 9, 9) * (-1) ** i, .05 * abs(amorti(d, 7, 11)); y -= .010 * abs(amorti(d, 7, 10))
    if chute and t > chute + .02 * i: q = t - chute - .02 * i; z += .1 * q - .5 * G9 * 1.7 * q * q; y -= .30 * q; rx += 2.2 * q; ry += (-1) ** i * 1.1 * q
    pose(o, (x, y, z), (rx, ry, rz))

# ---------- la planche : pendue à un clou, elle lâche, tombe sur l'étagère
NX, NZ = -.062, .172; ACC = Vector((.012, Z0 - .010, -.402)); INC = math.atan2(-NX, NZ)
def pendue(t):
    d = t - (T['p2'] + .02); th = INC + rad(9) * math.exp(-1.0 * max(0, d)) * (math.sin(6.2 * d) if d > 0 else 0)
    if t > T['aie'] - .16: th += rad(5) * math.sin((t - T['aie'] + .16) * 40) * .5
    return th
def planche(t):
    th = pendue(min(t, T['aie'])); c = ACC - Vector((NX * math.cos(th) + NZ * math.sin(th), 0, -NX * math.sin(th) + NZ * math.cos(th))); gliss = born((t - T['aie'] + .14) / .14); c.z -= .010 * gliss ** 2
    pose(CLOU, (ACC.x, -.001 - .045 * gliss * 0, ACC.z - .004 * gliss) if t < T['aie'] else (ACC.x + .1 * (t - T['aie']), -.03 - .35 * (t - T['aie']), ACC.z + .35 * (t - T['aie']) - 5 * (t - T['aie']) ** 2) if t < T['aie'] + .8 else CACHE, (rad(20) * gliss + (9 * (t - T['aie']) if t > T['aie'] else 0), 0, 0))
    if t < T['aie']: return pose(PL, c, (0, th, 0))
    D, u = T['pose'] - T['aie'], (t - T['aie']) / (T['pose'] - T['aie']); zf = ZPL; h0 = c.z - zf
    if u < 1: v0 = .10; z = c.z - h0 * (v0 * u + (1 - v0) * u * u); s = dd(u / .95); return pose(PL, (lerp(c.x, 0, s), lerp(c.y, -.022, s) - .10 * math.sin(math.pi * u), z), (-.55 * math.sin(math.pi * u), lerp(th, 0, s) + .25 * math.sin(math.pi * u), .30 * math.sin(math.pi * u)))
    d = t - T['pose']; r = .026 * abs(math.sin(d * 15)) * math.exp(-9 * d); sec = sum(.0016 * amorti(t - x, 14, 12) for x in T['r'] if 0 < t - x < .4)
    pose(PL, (0, -.022, zf + r), (.05 * amorti(d, 5, 9), .045 * amorti(d, 6.5, 8) + sec, 0))

# ---------- le rabot : trois passes, une bande par passe
BL = .036; RP = T['rd']  # distance de la lame au centre du rabot, vers l'avant
def rabot(t):
    R0 = T['r']; cib = [((k - 1) * LB, ZPL) for k in range(3)]; haut, bas = HP / 2 + .10, -HP / 2 - .05
    if t < R0[0] - .32 or t > R0[2] + RP + .30: pose(RABOT, CACHE); lame = None
    else:
        k = next((i for i in range(3) if t < R0[i] + RP), 3)
        if k == 3: u = (t - R0[2] - RP) / .30; x, y, z, rx = cib[2][0] + .42 * u ** 1.5, -.035 - .30 * u, ZPL + bas + .05 * u, .8 * u
        elif t >= R0[k]: u = (t - R0[k]) / RP; q = u + .10 * math.sin(2 * math.pi * u) * -.6; x, y, z, rx = cib[k][0], -.0265 - EV, ZPL + lerp(haut, bas, q), 0
        else:
            t1 = R0[k - 1] + RP if k else R0[0] - .32; u = born((t - t1) / (R0[k] - t1)); x0, z0 = (cib[k - 1][0], ZPL + bas) if k else (.40, ZPL + haut + .16); s = dd(u); x, z, y, rx = lerp(x0, cib[k][0], s), lerp(z0, ZPL + haut, s), -.030 - EV - (.13 if k else .22) * math.sin(math.pi * (u if k else .5 + .5 * u)), -.35 * math.sin(math.pi * u)
        X, Y, Z = Vector((0, 0, 1)), Vector((-1, 0, 0)), Vector((0, -1, 0)); M = Matrix((X, Y, Z)).transposed(); tr = .0015 * math.sin(t * 190) if k < 3 and t >= R0[k] else 0
        pose(RABOT, (x, y + tr * .4, z), (Euler((rx, 0, 0)).to_matrix() @ M).to_euler('XYZ')); lame = (k, z - BL)
    for k in range(3):
        cut = 0 if t < R0[k] else 1 if t >= R0[k] + RP else None
        if cut is None: zl = lame[1] - ZPL; cut = born((HP / 2 - zl) / HP)
        h = max(.0001, 1 - cut); pose(BANDES[k], ((k - 1) * LB, -.0008 - EV / 2 if cut < .999 else .008, -HP / 2 * (1 - h)), None, (1, 1, h))
        for j in range(NC):
            o = COPEAUX[k][j]; a, b = R0[k] + RP * (.10 + j * .30), R0[k] + RP * (.40 + j * .30); d = t - a
            if d < 0 or d > 1.5: pose(o, CACHE); continue
            w = 14 * (1 if j % 2 else .8)
            if t < b and lame: g = born((t - a) / (b - a)); pose(o, (lame[1] * 0 + (k - 1) * LB, -.040 - .042 * g, lame[1] + .012), (w * min(d, b - a), .05, 0), .22 + .62 * g ** .6)
            else:
                zb = ZPL + HP / 2 - HP * born((b - R0[k]) / RP) - .02; q = t - b; vx = (.34, -.30, .22)[j] * (1 if k != 1 else -1); o_z = zb + .55 * q - .5 * 6.2 * q * q; pose(o, ((k - 1) * LB + vx * q, -.082 - .34 * q + .05 * q * q, o_z), (w * (b - a) + 7 * q, .05 + 2.2 * q * (1 if j % 2 else -1), 1.4 * q), .84)
    e = ligne(t, [(0, 0), (R0[0] - .02, 0), (R0[0] + .1, .85), (T['neuf'] - .05, .9), (T['neuf'] + .10, 1.9), (T['neuf'] + .45, 1.15), (T['fin'], 1.15)]); cle(LUEUR, e, 'lueur'); cle(DEFILE, ligne(t, [(0, .5), (T['neuf'] + .35, .5), (T['neuf'] + 1.35, .06), (T['fin'], .06)]), 'defile')

# ---------- le mètre file jusqu'au prix, puis tout remonte
ZB0, ZB1 = ZM - .055, ZP + .070
def metre(t):
    p = T['et'][0] - .62; d = t - p
    if d < 0 or t > T['retour'] + .6: pose(METRE, CACHE); pose(BOUT, CACHE)
    else:
        u = born(d / .20); y = -.075 - .35 * (1 - u ** 1.6); pose(METRE, (.012, y, ZM - .066 + .20 * (1 - u) ** 2 + .004 * amorti(d - .2, 9, 9)), (0, rad(90), rad(90)))
        zb = ligne(t, [(p + .24, ZB0), (T['et'][0] + .02, ETIQ[0][2] - .01), (T['et'][0] + .22, ETIQ[0][2] - .035), (T['et'][1] + .02, ETIQ[1][2] - .01), (T['et'][1] + .22, ETIQ[1][2] - .035), (T['et'][2] + .02, ETIQ[2][2] - .01), (T['et'][2] + .30, ETIQ[2][2] - .04), (T['prix'], ZB1)], lambda u: born(u) ** 1.5 if u < 1 else 1)
        if t > T['prix']: zb += .010 * abs(amorti(t - T['prix'], 9, 11))
        if t > T['retour']: zb = lerp(ZB1, ZB0, entre((t - T['retour']) / .24))
        pose(BOUT, (.0, -.012, zb), (0, rad(.7) * math.sin(t * 13) * (1 if t < T['prix'] else math.exp(-6 * (t - T['prix']))), 0))
    for (e, s, z), a in zip(ETIQ, T['et']):
        d = t - a; an = rad(94) if d < 0 else rad(94) * math.exp(-11 * d) * math.cos(24 * d); pose(e, (s * .033, -.006, z), (0, 0, -s * abs(an)))
    for i, (e, x) in enumerate(CH):
        claque(e, t, T['prix'] + .055 * i, (x, -.002, 0), i, None, .13, (.03 * (i - 2), -.50, .30))
    claque(TC, t, T['compris'], (0, Z0 + .008, ZT), 0)

def eclats(t):
    for o, t0, p, v, w in ECL:
        q = t - t0
        if q < 0 or q > .75: pose(o, CACHE); continue
        pose(o, p + v * q * (1 - .35 * q) + Vector((0, 0, -.5 * G9 * .75 * q * q)), w * q)
for (h, x, z, a), nb in zip(COUPS1, (12, 8, 8, 8, 14)): gerbe(h, (x, -.014, z - .01), nb, .75)
gerbe(T['p1'], (0, -.01, -.20), 8, .6, 1.4); gerbe(T['p2'], (0, -.01, -.33), 8, .6, 1.4); gerbe(T['aie'], (0, -.02, -.40), 6, .4); gerbe(T['pose'], (-.08, -.05, ETAG + .01), 14, .9, 1.2); gerbe(T['pose'], (.09, -.05, ETAG + .01), 10, .9, 1.2)
for k, r in enumerate(T['r']): [gerbe(r + RP * u, ((k - 1) * LB, -.05, ZPL + HP / 2 - HP * u), 5, .7) for u in (.25, .55, .85)]
for i, (_, x_) in enumerate(CH): gerbe(T['prix'] + .055 * i, (x_, -.02, ZP - .03), 5, .7, 1.2)

for F_ in range(0, N + 1):
    t = F_ / IPS; camera(t); boum = T['boum']
    marteau(t, COUPS1) if t < H[-1] + .5 else marteau(t, COUPS2, T['f0'] - .30)
    lettres(t, MOT1, GR1, H[:-1], None) if t < T['retour'] + .2 else [pose(e, CACHE) for e, *_ in MOT1]; lettres(t, MOT2, GR2, T['g'], boum)
    b = sum(q * amorti(t - c, 13, 12) for c, q in [(h, .5) for h in H] + [(g, .5) for g in T['g']] + [(boum, 1.2)] if 0 < t - c < .5); pose(BARRE, (0, .0015 * b - .002, -.0025 * b), (.010 * b, .010 * b, 0))
    if t < T['retour'] + .2: claque(P1, t, T['p1'], (0, Z0 + .008, -.146)); claque(P2, t, T['p2'], (0, Z0 + .008, -.266), 1); pose(PF, CACHE); pose(PA, CACHE); pose(PO, CACHE)
    else: pose(P1, CACHE); pose(P2, CACHE); claque(PF, t, T['f0'], (0, Z0 + .006, .120), 0, boum); claque(PA, t, T['offre'] - 9, (0, Z0 + .008, -.082), 1, boum); claque(PO, t, T['offre'], (0, Z0 + .008, -.176), 0, boum)
    loupe(t); planche(t); rabot(t); metre(t); eclats(t)
