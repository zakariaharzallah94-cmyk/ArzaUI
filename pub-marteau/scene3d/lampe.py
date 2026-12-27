"""Lumière de l'atelier (26/12, « c'est les ombres et lumière ») : une lampe rasante en haut à gauche qui projette de vraies ombres et se balance un peu, un remplissage bleu à droite, un mur assez clair pour que les ombres se voient.
Lu à la fin de scene.py avec --lampe ; réglages d'essai : --regl cle=3,mur=petrole…"""
OB = bpy.data.objects; REG = dict(q.split('=') for q in arg('--regl', 'x=0').split(',')); rg_ = lambda k, d: type(d)(REG.get(k, d))
# ---------- mur : bois peint, grain discret
TEINTES = dict(petrole=(.070, .185, .225), noyer=(.30, .165, .095), nuit=(.055, .075, .13)); nt = MUR.node_tree; bs = next(q for q in nt.nodes if q.type == 'BSDF_PRINCIPLED')
for q in nt.nodes:
    if q.type == 'HUE_SAT': q.inputs['Value'].default_value = rg_('val', 2.6); q.inputs['Saturation'].default_value = .25
    if q.type == 'NORMAL_MAP': q.inputs['Strength'].default_value = rg_('nor', .55)
    if q.type == 'MIX': q.inputs[7].default_value = (*TEINTES[rg_('mur', 'petrole')], 1)
bs.inputs['Specular IOR Level'].default_value = .30
# ---------- titre en vraies lettres épaisses à la place du pochoir
CREME = simple('creme', (.80, .70, .54), .42, 0, .15); [bpy.data.objects.remove(OB[q]) for q in ('pochoir1', 'pochoir2')]
def bloc(txt, larg, ep, z, inter=.80, bis=.0011, esp=1.03):
    o = texte(txt, .1, ep / 2, CREME, bis=bis, aligne='CENTER'); o.data.space_line = inter; o.data.space_character = esp; o.data.align_y = 'CENTER'; bpy.context.view_layer.update(); k = larg / o.dimensions.x; o.data.size *= k; o.rotation_euler = (rad(90), 0, 0); o.location = (0, -ep / 2 - .001, z); return o
bloc('TAPE LE NOM\nDE TA BOÎTE', .318, rg_('ep', .013), .116); bloc('CE QUE TES CLIENTS VOIENT', .312, .0016, -.0665, bis=.0002, esp=1.07)
# ---------- barre de recherche : cadre de laiton épais qui porte une vraie ombre sur l'émail, émail moins blanc et un peu ondulé
bpy.data.objects.remove(OB['jonc']); cadre('jonc', .352, .078, .039, .0046, LAITON, BARRE, -.0085)
fb.data.materials[0] = simple('email-barre', (.66, .61, .52), .20, 0, 1., bump=.12, ech=16)
# ---------- lampes
S.world.node_tree.nodes['Background'].inputs[1].default_value = rg_('monde', .07)
def regle(o, p, vers, e, c, w, h, ouv=180, diff=True, refl=True):
    o.location = p; o.rotation_euler = (Vector(vers) - Vector(p)).to_track_quat('-Z', 'Y').to_euler(); d = o.data; d.energy, d.color, d.size, d.size_y, d.spread = e, c, w, h, rad(ouv); o.visible_diffuse, o.visible_glossy = diff, refl
for q in ('bande', 'haut'): aire(q, (0, -1, 0), (0, 0, 0), 1, 1, 1, (1, 1, 1))
CLE = OB['fenetre']; PC = Vector((rg_('lx', -.80), rg_('ly', -.62), rg_('lz', .92))); VISE = Vector((.02, 0, -.02))
regle(CLE, PC, VISE, rg_('cle', 4.4), (1, .84, .64), rg_('taille', .15), rg_('taille', .15), rg_('ouv', 38.), refl=False)
regle(OB['froid'], (.85, -.75, -.15), (0, 0, -.05), rg_('bleu', 1.4), (.22, .42, 1), .5, .9); regle(OB['chaud'], (-.62, -.07, -.35), (0, .02, -.25), rg_('orange', 2.), (1, .38, .10), .05, .9)
regle(OB['bande'], (-.75, -.45, .25), (0, 0, -.05), 8, (1, .88, .74), .10, .9, diff=False); regle(OB['haut'], (-.35, -1.0, .95), (0, 0, -.05), 12, (1, .93, .84), .9, .45, diff=False)
for q in ORANGE.node_tree.nodes:
    if q.type == 'BSDF_PRINCIPLED' and not q.inputs['Base Color'].is_linked: q.inputs['Base Color'].default_value = (.74, .135, .014, 1)
# ---------- la lampe se balance : les ombres vivent, et chaque coup la secoue ; même position au début et à la fin
for F_ in range(0, N + 1):
    t = F_ / IPS; b = .045 * math.sin(2 * math.pi * 6 * t / T['fin']) + sum(.030 * q * amorti(t - c, 3.2, 6) for c, q in CHOCS if 0 < t - c < .8); p = PC + Vector((b, 0, -.35 * abs(b))); pose(CLE, p, (VISE - p).to_track_quat('-Z', 'Y').to_euler())
S.view_settings.view_transform = rg_('vue', 'Khronos PBR Neutral'); S.view_settings.exposure = rg_('expo', -.1); S.render.motion_blur_shutter = .8
if S.view_settings.view_transform == 'AgX': S.view_settings.look = 'AgX - Medium High Contrast'
