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
KZ = [(0, -.118), (H[-1] + .06, -.122), (H[-1] + .48, -.196), (T['p1'] - .06, -.190), (T['p1'] + .12, -.166), (T['p2'], -.215), (T['p2'] + .30, -.240), (T['toi'] + .02, -.505), (T['aie'] + .02, -.540), (T['pose'] + .05, ZPL - .02), (T['r'][2], ZPL - .012), (T['neuf'] + .06, ZPL + .032), (T['dep'], ZPL + .036), (T['desc'], -2.372), (T['et'][1], -2.400), (T['et'][2], -2.440), (T['prix'], -2.520), (T['retour'], -2.530), (T['retour'] + .42, -.052), (T['boum'], -.056), (T['fin'], -.118)]
KW = [(0, .428), (.06, .425), (H[-1] + .06, .436), (H[-1] + .48, .362), (T['p1'] - .06, .368), (T['p1'] + .10, .458), (T['p2'], .462), (T['toi'] + .3, .455), (T['aie'], .435), (T['pose'], .43), (T['r'][0], .385), (T['r'][2], .368), (T['neuf'] + .1, .392), (T['dep'], .385), (T['desc'], .452), (T['et'][2], .445), (T['prix'], .442), (T['compris'], .436), (T['retour'], .428), (T['retour'] + .42, .44), (T['offre'], .437), (T['boum'], .420), (T['fin'], .428)]
KA = [(0, -9), (H[-1], -12), (T['p1'], 6), (T['p2'], 12), (T['toi'] + .2, 7), (T['pose'], -4), (T['r'][0], -17), (T['r'][2], -9), (T['neuf'] + .4, 0), (T['dep'], 1), (T['desc'], 10), (T['et'][1], 5), (T['et'][2], -3), (T['prix'], -6), (T['compris'], -2), (T['retour'], 3), (T['retour'] + .42, -12), (T['fin'], -9)]
KX = [(0, 0), (T['dep'], 0), (T['desc'], .013), (T['compris'], .013), (T['retour'], .010), (T['retour'] + .42, 0), (T['fin'], 0)]
KP = [(0, 7), (H[-1], 3), (T['p1'], 5), (T['toi'] + .3, -2), (T['pose'], 8), (T['neuf'], 3), (T['desc'], 4), (T['prix'], 4), (T['retour'], 3), (T['retour'] + .42, 4), (T['fin'], 7)]
AT_ = T['fin'] - .12
CHOCS = [(T['prix'] + .055 * i, .45) for i in range(1, 4)] + [(h, .55) for h in H[:-1]] + [(H[-1], 1.0), (T['p1'], .9), (T['p2'], .9), (T['pose'], 1.3), (T['prix'], 1.5), (T['compris'], .9), (T['f0'], .8)] + [(g, .5) for g in T['g']] + [(T['offre'], .7), (T['boum'], 1.5), (AT_, .8), (T['titre'], .7)]
def camera(t):
    z, w, a, p = ligne(t, KZ), ligne(t, KW), rad(ligne(t, KA)), rad(ligne(t, KP)); z += .0012 * math.sin(t * 1.7); a += .004 * math.sin(t * 2.3)
    for c, q in CHOCS:
        d = t - c
        if 0 < d < .4: z += .0042 * q * amorti(d, 11, 13); a += .008 * q * amorti(d, 9, 12)
    d = w / (20.25 / 45); v = Vector((math.sin(a) * math.cos(p), -math.cos(a) * math.cos(p), math.sin(p))) * d; c = Vector((ligne(t, KX), 0, z)); pos = c + v; r = (c - pos).to_track_quat('-Z', 'Y').to_euler(); roulis = .010 * math.sin(t * 1.1) + sum(.012 * q * amorti(t - c_, 8, 11) for c_, q in CHOCS if 0 < t - c_ < .4)
    m = r.to_matrix() @ Euler((0, 0, roulis)).to_matrix(); pose(CAM, pos, m.to_euler('XYZ')); pose(RIG, (0, 0, ligne(t, KZ)))
    cd.dof.focus_distance = d - .012; cd.dof.keyframe_insert('focus_distance', frame=F_)

# ---------- marteau : pivot au bout du manche, tête qui frappe vers le mur
ALPHA = rad(56); E1 = Vector((-math.cos(ALPHA), 0, math.sin(ALPHA))); LM = (.160 + .123) * EM; NUL = Vector((0, -1, 0))
def marteau(t, coups, entree=None, sortie=None):
    """coups : [(instant, x, z, amplitude°)] ; l'angle vaut 0 à l'impact."""
    k = next((i for i, c in enumerate(coups) if t < c[0]), len(coups)); x = z = None
    if k < len(coups):
        a = coups[k - 1] if k else (T['boum'] - T['fin'], .152, 0, 0); b = coups[k]; u = born((t - a[0]) / (b[0] - a[0])); x, z = lerp(a[1], b[1], dd(u / .75)), lerp(a[2], b[2], dd(u / .75)); amp = b[3]; long = b[0] - a[0]
        if long > .5: e = (.42 if long > .8 else .24) * math.sin(math.pi * born(u / .93)) ** .8; x += e; z -= .35 * e   # entre deux coups éloignés, il sort du champ au lieu de rester devant les mots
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
    x = K((0, LX), (.26, -.050), (.70, .086), (.88, .094), (w, .36)); z = K((0, LZ), (.26, -.205), (.70, -.250), (.88, -.253), (w, -.22)); y = K((0, -.012), (.24, -.125), (.60, -.120), (w, -.28)); e = K((0, .262), (.24, .92), (w, 1.0))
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
NX, NZ = -.062, .172; ACC = ACC_ = Vector((.012, Z0 - .010, -.402)); INC = math.atan2(-NX, NZ)
CR1, CR2, AT = T['p1'] - .075, T['p2'] - .075, T['fin'] - .12   # chaque concurrent pousse la planche d'un cran ; à la fin elle retombe à sa place
def crans(t): return [(1 if d > .075 else (max(0, d) / .075) ** 1.4) - (.07 * amorti(d - .075, 7, 9) if d > .075 else 0) for d in (t - CR1, t - CR2)]
def accroche(t): a, b = crans(t); s = a + b; return Vector((lerp(-.050, .012, s / 2), ACC_.y, ACC_.z + .285 - .1425 * s))
def pendue(t):
    d0 = t + .12 if t < AT else t - AT; th = rad(3) + rad(2.6) * math.exp(-3.2 * d0) * math.sin(13 * d0); a, b = t - CR1, t - CR2
    if t >= AT: return th
    if a > 0: th = INC * .5 + (th - INC * .5) * math.exp(-4 * a) * math.cos(9 * a)
    if b > 0: th = INC + (INC * .5 - INC) * math.exp(-1.5 * b) * math.cos(6.4 * b)
    if t > T['aie'] - .16: th += rad(5) * math.sin((t - T['aie'] + .16) * 40) * .5
    return th
def planche(t):
    if t > T['boum']:
        q = (t - AT) / .24; A = accroche(0); th = pendue(t) if q > 0 else rad(3 + 16 * min(1, -q)); pose(CLOU, (A.x, -.001, A.z) if t > T['boum'] + .06 else CACHE, (0, 0, 0))
        if q < -1.3: return pose(PL, CACHE)
        c = A - Vector((NX * math.cos(th) + NZ * math.sin(th), 0, -NX * math.sin(th) + NZ * math.cos(th))); q = min(0, q); c.z += .85 * (1 - (1 + q) ** 2) if q > -1 else .85 - 1.7 * (q + 1); c.y += .07 * q; return pose(PL, c, (0, th, 0))
    th = pendue(min(t, T['aie'])); ACC = accroche(min(t, T['aie'])); c = ACC - Vector((NX * math.cos(th) + NZ * math.sin(th), 0, -NX * math.sin(th) + NZ * math.cos(th))); gliss = born((t - T['aie'] + .14) / .14); c.z -= .010 * gliss ** 2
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
        cut = 0 if t < R0[k] or t > T['boum'] else 1 if t >= R0[k] + RP else None
        if cut is None: zl = lame[1] - ZPL; cut = born((HP / 2 - zl) / HP)
        h = max(.0001, 1 - cut); pose(BANDES[k], ((k - 1) * LB, -.0008 - EV / 2 if cut < .999 else .008, -HP / 2 * (1 - h)), None, (1, 1, h))
        for j in range(NC):
            o = COPEAUX[k][j]; a, b = R0[k] + RP * (.10 + j * .30), R0[k] + RP * (.40 + j * .30); d = t - a
            if d < 0 or d > 1.5: pose(o, CACHE); continue
            w = 14 * (1 if j % 2 else .8)
            if t < b and lame: g = born((t - a) / (b - a)); pose(o, (lame[1] * 0 + (k - 1) * LB, -.040 - .042 * g, lame[1] + .012), (w * min(d, b - a), .05, 0), .22 + .62 * g ** .6)
            else:
                zb = ZPL + HP / 2 - HP * born((b - R0[k]) / RP) - .02; q = t - b; vx = (.34, -.30, .22)[j] * (1 if k != 1 else -1); o_z = zb + .55 * q - .5 * 6.2 * q * q; pose(o, ((k - 1) * LB + vx * q, -.082 - .34 * q + .05 * q * q, o_z), (w * (b - a) + 7 * q, .05 + 2.2 * q * (1 if j % 2 else -1), 1.4 * q), .84)
    e = ligne(t, [(0, 0), (R0[0] - .02, 0), (R0[0] + .1, .85), (T['neuf'] - .05, .9), (T['neuf'] + .10, 1.9), (T['neuf'] + .45, 1.15), (T['boum'], 1.15), (T['boum'] + .03, 0), (T['fin'], 0)]); cle(LUEUR, e, 'lueur'); cle(DEFILE, ligne(t, [(0, .5), (T['neuf'] + .35, .5), (T['neuf'] + 1.35, .06), (T['fin'], .06)]), 'defile')

# ---------- le mètre file jusqu'au prix, puis tout remonte
ZB0, ZB1 = ZM - .055, ZP + .064
def metre(t):
    p = T['desc'] - .30; d = t - p
    if d < 0 or t > T['retour'] + .6: pose(METRE, CACHE); pose(BOUT, CACHE)
    else:
        u = born(d / .20); y = -.075 - .35 * (1 - u ** 1.6); pose(METRE, (XT + .012, y, ZM - .066 + .20 * (1 - u) ** 2 + .004 * amorti(d - .2, 9, 9)), (0, rad(90), rad(90)))
        zb = ligne(t, [(p + .24, ZB0), (T['et'][0] + .02, ETIQ[0][2] - .01), (T['et'][0] + .22, ETIQ[0][2] - .035), (T['et'][1] + .02, ETIQ[1][2] - .01), (T['et'][1] + .22, ETIQ[1][2] - .035), (T['et'][2] + .02, ETIQ[2][2] - .01), (T['et'][2] + .30, ETIQ[2][2] - .04), (T['prix'], ZB1)], lambda u: born(u) ** 1.5 if u < 1 else 1)
        if t > T['prix']: zb += .010 * abs(amorti(t - T['prix'], 9, 11))
        if t > T['retour']: zb = lerp(ZB1, ZB0, entre((t - T['retour']) / .24))
        pose(BOUT, (XT, -.012, zb), (0, rad(.7) * math.sin(t * 13) * (1 if t < T['prix'] else math.exp(-6 * (t - T['prix']))), 0))
    for (e, s, z), a in zip(ETIQ, T['et']):
        d = t - a; an = rad(94) if d < 0 else rad(94) * math.exp(-11 * d) * math.cos(24 * d); pose(e, (XT + .033 - .34 * born(-d / .10) ** 1.6, -.006, z) if d > -.10 else CACHE, (0, 0, -s * abs(an)))
    for i, (e, x) in enumerate(CH):
        claque(e, t, T['prix'] + .055 * i, (x, -.002, 0), i, None, .13, (.03 * (i - 2), -.50, .30)) if i < 4 else pose(e, (x, -.002, 0), (0, .10 * amorti(t - T['prix'] - .19, 5, 8), 0))
    for i, (e, x) in enumerate(QM):
        q = t - T['prix'] - .055 * i; s = (-1) ** i
        if q > .5: pose(e, CACHE)
        elif q > 0: pose(e, (x, -.004 - .34 * q, .12 * q - .5 * G9 * 1.7 * q * q), (2.4 * q, s * 3.2 * q, 0))
        else: pose(e, (x, -.004, 0), (0, s * (.05 + sum(.16 * amorti(t - a - .03 * i, 4.5, 7) for a in T['et'] if t > a + .03 * i)), 0))
    claque(TC, t, T['compris'], (0, Z0 + .008, ZT), 0)

def eclats(t):
    for o, t0, p, v, w in ECL:
        q = t - t0
        if q < 0 or q > .75: pose(o, CACHE); continue
        pose(o, p + v * q * (1 - .35 * q) + Vector((0, 0, -.5 * G9 * .75 * q * q)), w * q)
for (h, x, z, a), nb in zip(COUPS1, (12, 8, 8, 8, 14)): gerbe(h, (x, -.014, z - .01), nb, .75)
gerbe(T['p1'], (0, -.01, -.20), 8, .6, 1.4); gerbe(T['p2'], (0, -.01, -.33), 8, .6, 1.4); gerbe(T['aie'], (0, -.02, -.40), 6, .4); gerbe(T['pose'], (-.08, -.05, ETAG + .01), 14, .9, 1.2); gerbe(T['pose'], (.09, -.05, ETAG + .01), 10, .9, 1.2)
for k, r in enumerate(T['r']): [gerbe(r + RP * u, ((k - 1) * LB, -.05, ZPL + HP / 2 - HP * u), 5, .7) for u in (.25, .55, .85)]
for i, (_, x_) in enumerate(CH[:4]): gerbe(T['prix'] + .055 * i, (x_, -.02, ZP - .03), 5, .7, 1.2)

for F_ in range(0, N + 1):
    t = F_ / IPS; camera(t); boum = T['boum']
    marteau(t, COUPS1) if t < H[-1] + .5 else marteau(t, COUPS2, T['f0'] - .30)
    lettres(t, MOT1, GR1, H[:-1], None) if t < T['retour'] + .2 else [pose(e, CACHE) for e, *_ in MOT1]; lettres(t, MOT2, GR2, T['g'], boum)
    b = sum(q * amorti(t - c, 13, 12) for c, q in [(h, .5) for h in H] + [(g, .5) for g in T['g']] + [(boum, 1.2)] if 0 < t - c < .5); pose(BARRE, (0, .0015 * b - .002, -.0025 * b), (.010 * b, .010 * b, 0))
    if t < T['retour'] + .2: claque(P1, t, T['p1'], (0, Z0 - .002, -.146)); claque(P2, t, T['p2'], (0, Z0 - .002, -.266), 1); claque(PT, t, T['titre'], (0, Z0 - .002, ZPL + HP / 2 + .068), 1); pose(PF, CACHE); pose(PA, CACHE); pose(PO, CACHE)
    else: pose(P1, CACHE); pose(P2, CACHE); pose(PT, CACHE); claque(PF, t, T['f0'], (0, Z0 - .008, .120), 0, boum); claque(PA, t, T['offre'] - 9, (0, Z0 + .008, -.082), 1, boum); claque(PO, t, T['offre'], (0, Z0 - .002, -.176), 0, boum)
    loupe(t); planche(t); rabot(t); metre(t); eclats(t)
