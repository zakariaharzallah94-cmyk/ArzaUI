# Le tableau du premier plan : quatre gros disjoncteurs à étiquettes manuscrites, fond transparent. Images 0 (éteint) à 6 (enclenché), tous ensemble : le montage découpe chaque colonne
# blender -b --factory-startup -P tableau.py -- --l 1080 --ech 40 --sortie <dossier> [--images 0,6]
exec(open('/home/user/ArzaUI/portfolio-sites/tools/atelier.py').read())
ICI = os.path.dirname(os.path.abspath(sys.argv[sys.argv.index('-P') + 1]))
os.system(f'python3 {ICI}/etiquettes.py {OUT}')
r.resolution_x = L; r.resolution_y = int(L * .6); r.film_transparent = True; CA.sensor_fit = 'HORIZONTAL'
blanc = mat('blanc', (.80, .79, .74), .30, Coat_Weight=.25, Coat_Roughness=.15); blancM = mat('blancM', (.70, .69, .65), .45); noirP = mat('noirP', (.012, .012, .014), .32); orange = mat('orange', (.80, .17, .015), .30, Coat_Weight=.4); acier = mat('acier', (.55, .56, .58), .32, Metallic=1.); pap = mat('pap', (.86, .82, .70), .8)
for a in ((0, .0905, .325, .049), (0, -.083, .325, .034)): boite('cad', (a[2], .06, a[3]), blanc, .009, 5, (a[0], -.03, a[1]))
for s_ in (-1, 1): boite('cad', (.030, .0598, .20), blanc, .009, 5, (s_ * .1475, -.03, 0))
boite('fond', (.29, .01, .15), noirP, 0, pos=(0, .0, 0)); LE = []; LD = []
for i, t in enumerate(('nom', 'photos', 'prix', 'numéro')):
    x = -.0990 + i * .066; boite('corps', (.0648, .046, .132), blancM, .003, 3, (x, -.018, 0)); boite('nez', (.0644, .024, .078), blancM, .003, 3, (x, -.050, .004)); boite('puits', (.036, .002, .052), noirP, .001, 2, (x, -.0625, .004))
    o = boite('lev', (.032, .030, .025), orange, .004, 4, (0, 0, 0)); LE.append((o, x)); [boite('strie', (.024, .0012, .0016), mat('s', (.55, .10, .01), .4), 0, pos=(0, -.0155, -.006 + .004 * k)).__setattr__('parent', o) for k in range(4)]
    for s_ in (-1, 1): q = cyl('bv', .0042, .004, acier, 28, .0006, (x, -.0412, s_ * .054)); q.rotation_euler = (PI / 2, 0, 0)
    m = bpy.data.materials.new('led' + str(i)); m.use_nodes = True; b = m.node_tree.nodes['Principled BSDF']; b.inputs['Base Color'].default_value = (.04, .10, .05, 1); b.inputs['Roughness'].default_value = .2; b.inputs['Emission Color'].default_value = (.12, 1, .22, 1); LD.append(b); q = cyl('led', .0032, .004, m, 28, .001, (x + .023, -.0415, .0535)); q.rotation_euler = (PI / 2, 0, 0)
    p = f'{OUT}/eti{i}.png'
    mp = bpy.data.materials.new('eti' + str(i)); mp.use_nodes = True; N = mp.node_tree.nodes; T = N.new('ShaderNodeTexImage'); T.image = bpy.data.images.load(p); mp.node_tree.links.new(T.outputs[0], N['Principled BSDF'].inputs['Base Color']); N['Principled BSDF'].inputs['Roughness'].default_value = .8
    e = objet('eti', [(-.0315, 0, -.0155), (.0315, 0, -.0155), (.0315, 0, .0155), (-.0315, 0, .0155)], [[0, 1, 2, 3]], mp, lisse=False, uv=[(0, 0), (1, 0), (1, 1), (0, 1)]); e.location = (x, -.0606, .0915); e.rotation_euler = (0, (.03, -.02, .025, -.03)[i], 0)
aire((-.35, -.55, .60), (0, 0, 0), .28, .28, 6.5, (1, .80, .56)); aire((.7, -.9, .05), (0, 0, 0), .7, .7, 3.2, (.55, .70, 1)); aire((0, -.5, -.6), (0, 0, 0), .6, .2, 1.1, (1, .7, .45)); monde((.05, .06, .09), .6)
CO.location = (0, -1.25, .078); CO.rotation_quaternion = visee(CO.location, (0, -.03, .016)); CA.lens = 36 / .36 * 1.25; CA.dof.use_dof = False; r.image_settings.file_format = 'PNG'; r.image_settings.color_mode = 'RGBA'; cy.max_bounces = 6
for k in [int(x) for x in str(K.get('images', '0,1,2,3,4,5,6')).split(',')]:
    a = [0, .10, .38, .74, .95, 1.04, 1.0][k]
    for o, x in LE: o.location = (x, -.0665, .004 + .0125 * (2 * a - 1)); o.rotation_euler = (.42 - .84 * a, 0, 0)
    for b in LD: b.inputs['Emission Strength'].default_value = 9. if k >= 4 else 0
    r.filepath = f'{OUT}/tab-{k}.png'; bpy.ops.render.render(write_still=True); print('TAB', k, flush=True)
