# Lagrive, carrosserie : une bosse déforme le reflet des néons (0-24) -> elle disparaît (24-50) -> apprêt gris (56-84) -> peinture jaune (86-124) -> la voiture entière (160). Un seul plan.
# Voiture : maquette CarConcept (Khronos, CC-BY 4.0), chargée par pub-voiture/scene3d/auto.py. Longueur sur y, avant vers -y.
exec(open('/home/user/ArzaUI/portfolio-sites/tools/atelier.py').read())
A_ = dict(__name__='auto'); exec(open('/home/user/ArzaUI/pub-voiture/scene3d/auto.py').read(), A_); a, roues, f_ = A_['charge'](marque=False); A_['caisse'](a); f_['phares'].inputs[1].default_value = 0; f_['feux'].inputs[1].default_value = 1.5
JAUNE = tuple(float(x) for x in K.get('teinte', '.92,.47,.0').split(','))
m = bpy.data.materials['NMat']; N, Lk, b = nl(m); g = N.new('ShaderNodeNewGeometry'); po = g.outputs['Position']; se = N.new('ShaderNodeSeparateXYZ'); Lk.new(po, se.inputs[0]); fl = bruit(N, Lk, po, 2.2, 4, .5); fg = bruit(N, Lk, po, 60, 3, .6)
def front(v, bord, amp):  # 1 derrière le front, 0 devant ; le front avance de l'avant vers l'arrière
    c = ma(N, Lk, 'ADD', se.outputs[1], ma(N, Lk, 'MULTIPLY', ma(N, Lk, 'SUBTRACT', fl, .5), amp)); c = ma(N, Lk, 'ADD', c, ma(N, Lk, 'MULTIPLY', ma(N, Lk, 'SUBTRACT', fg, .5), bord * 1.4)); c = ma(N, Lk, 'ADD', c, ma(N, Lk, 'MULTIPLY', se.outputs[2], .55)); return plage(N, Lk, ma(N, Lk, 'SUBTRACT', v.outputs[0], c), 0, bord, 0, 1)
FA, FP = valeur(N, -9.), valeur(N, -9.); ap, pe = front(FA, .10, .5), front(FP, .16, .7)
bc = melange(N, Lk, pe, melange(N, Lk, ap, (.0045, .0047, .0055), (.27, .275, .28)), JAUNE); Lk.new(bc, b.inputs['Base Color'])
bri = ma(N, Lk, 'SUBTRACT', 1., ma(N, Lk, 'MULTIPLY', ap, ma(N, Lk, 'SUBTRACT', 1., pe))); Lk.new(bri, b.inputs['Coat Weight']); b.inputs['Coat Roughness'].default_value = .012; b.inputs['Coat IOR'].default_value = 1.62; Lk.new(plage(N, Lk, bri, 0, 1, .74, .42), b.inputs['Roughness'])
BO = [(-1.10, -.32, .62, .19, .017), (-1.075, .16, .50, .10, .008), (-1.06, 1.10, .80, .15, .012)]; HB_ = valeur(N, 1.); s = None
for x, y, z, ry_, h in BO:
    d = N.new('ShaderNodeVectorMath'); d.operation = 'DISTANCE'; Lk.new(po, d.inputs[0]); d.inputs[1].default_value = (x, y, z); q = N.new('ShaderNodeMapRange'); q.interpolation_type = 'SMOOTHERSTEP'; Lk.new(d.outputs['Value'], q.inputs[0]); q.inputs[2].default_value = ry_; q.inputs[3].default_value = -h; q.inputs[4].default_value = 0; q = ma(N, Lk, 'MULTIPLY', q.outputs[0], HB_.outputs[0]); s = q if s is None else ma(N, Lk, 'ADD', s, q)
bp = N.new('ShaderNodeBump'); bp.inputs['Strength'].default_value = 1; bp.inputs['Distance'].default_value = 1; Lk.new(s, bp.inputs['Height']); Lk.new(bp.outputs[0], b.inputs['Normal']); Lk.new(bp.outputs[0], b.inputs['Coat Normal'])
# néons en nid d'abeille, au plafond et sur le mur latéral (le mur n'est vu que dans les reflets)
NEO = lueur('neon', (1, .985, .955), 1.) if 'lueur' in globals() else None; EM = next(n for n in NEO.node_tree.nodes if n.type == 'EMISSION'); GA = mat('gaine', (.02, .02, .02), .5)
def tube(p0, p1, ep, cam=True):
    d = Vector(p1) - Vector(p0); o = cyl('tube', ep, d.length, NEO, 10); o.location = (Vector(p0) + Vector(p1)) / 2; o.rotation_mode = 'QUATERNION'; o.rotation_quaternion = d.to_track_quat('Z', 'Y'); o.visible_camera = cam; return o
R_ = .93; ZP = 2.75
for j in range(-1, 8):
    for i in range(5):
        cx = (i - 2) * math.sqrt(3) * R_ + (math.sqrt(3) * R_ / 2 if j % 2 else 0); cy_ = -5.2 + j * 1.5 * R_; q = [(cx + (R_ - .05) * math.sin(k * PI / 3), cy_ + (R_ - .05) * math.cos(k * PI / 3), ZP) for k in range(7)]; [tube(q[k], q[k + 1], .017) for k in range(6)]
RM, XM = .80, -3.9
for j in range(-3, 7):
    cy_ = -.9 + j * math.sqrt(3) * RM / 1.0; cz = 1.55 + (RM * .75 if j % 2 else -RM * .10); q = [(XM, cy_ + (RM - .05) * math.cos(k * PI / 3), cz + (RM - .05) * math.sin(k * PI / 3)) for k in range(7)]; [tube(q[k], q[k + 1], .017, False) for k in range(6)]
for o in [aire((3.4, 3.6, 1.6), (0, 0, .5), .25, 5.5, 160, (.80, .90, 1)), aire((-6.5, -1.5, 2.6), (0, 0, .5), 5, 7, 45, (1, .97, .92), brille=False), aire((0, -7, 2.4), (0, 0, .5), 5, 2.5, 34, (1, .97, .92), brille=False)]: pass
SO = matiere('beton', 'concrete_floor_02', .35, .25, val=.36, sat=.3); bpy.ops.mesh.primitive_plane_add(size=60); bpy.context.object.data.materials.append(SO)
for loc, rot in (((0, 8, 0), (PI / 2, 0, 0)), ((5.2, 0, 0), (0, PI / 2, 0))): bpy.ops.mesh.primitive_plane_add(size=60, location=loc, rotation=rot); bpy.context.object.data.materials.append(mat('mur', (.075, .078, .083), .7))
monde((.5, .52, .55), .05)
if HAUT: CAM = camera([(0, (-2.25, -1.55, .92), (-1.0, -.30, .66), 50, 0, 9), (24, (-2.15, -1.05, .86), (-1.0, -.24, .64), 50, 0, 9), (50, (-2.6, -1.1, .90), (-1.0, -.15, .68), 46, 0, 9), (86, (-4.3, -2.7, 1.15), (-.6, -.15, .72), 42, 0, 11), (124, (-5.0, -5.9, 1.25), (-.05, -.50, 1.0), 34, 0, 12), (160, (-3.7, -7.9, 1.0), (.05, -.45, 1.16), 34, 0, 12)])
else: CAM = camera([(0, (-2.20, -1.45, .86), (-1.0, -.62, .64), 34, 0, 9), (24, (-2.10, -.95, .82), (-1.0, -.52, .62), 34, 0, 9), (50, (-2.6, -1.1, .88), (-1.0, -.45, .66), 32, 0, 9), (86, (-4.0, -2.9, 1.05), (-.5, -.85, .70), 32, 0, 11), (124, (-4.6, -4.9, 1.10), (.05, -1.0, .78), 38, 0, 12), (160, (-4.5, -5.9, 1.0), (-.45, -.62, .84), 47, 0, 12)])
REP = [('bosse', 0), ('fini', 0)]
def image(n):
    HB_.outputs[0].default_value = 1 - ss(24, 50, n) - .06 * math.sin(PI * lin(44, 56, n)); FA.outputs[0].default_value = mel(-3.6, 4.2, lin(54, 88, n)); FP.outputs[0].default_value = mel(-3.6, 4.4, lin(84, 128, n)); EM.inputs[1].default_value = 26; CAM(n)
    if n % 3 == 0: projette('bosse', n, (-1.10, -.32, .62))
rendu(image)
