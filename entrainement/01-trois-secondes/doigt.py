# L'index qui fait défiler, vu du dessus, dans la lumière de scene.py : trois images à fond transparent (lampe, rouge, écran). blender -b --factory-startup -P doigt.py -- --pose index --glb <right.glb> --l 1400 --ech 40 --sortie <dossier>
import re
S_ = open('/home/user/ArzaUI/pub-toucher/scene3d/main.py').read(); S_ = S_[:S_.index("aire((-.35, -.55, .60)")]
S_ = S_.replace("ICI = os.path.dirname(os.path.abspath(sys.argv[sys.argv.index('-P') + 1]))", "ICI = '/home/user/ArzaUI/pub-toucher/scene3d'").replace("teinte=(.20, .27, .36), val=.8", "teinte=(.06, .06, .07), val=.5"); exec(S_)
C_ = {'lampe': [aire((-.42, -.27, .30), (.03, 0, -.05), .12, .26, 3.6, (1, .93, .84))], 'rouge': [aire((.46, -.085, .02), (.02, 0, -.05), .045, .62, 7.5, (1, .012, .010)), aire((.10, -.16, .66), (.01, 0, 0), .50, .05, 2.6, (1, .02, .012))], 'ecran': [aire((-.02, .035, -.07), (-.02, -1, -.07), .07, .14, .16, (.92, .95, 1))]}
monde((0, 0, 0), 0); sc.view_settings.view_transform = 'Standard'; sc.view_settings.look = 'None'; LG = .16; c = (.050, 0, -.094); CO.location = (c[0], -1.35, c[2]); CO.rotation_quaternion = visee(CO.location, c); CA.lens = 36 / LG * 1.35; CA.dof.use_dof = False; r.image_settings.file_format = 'PNG'; r.image_settings.color_mode = 'RGBA'; r.image_settings.color_depth = '16'; cy.max_bounces = 6
for n, l in C_.items():
    for m, q in C_.items():
        for o in q: o.hide_render = m != n
    r.filepath = f'{OUT}/doigt-{n}.png'; bpy.ops.render.render(write_still=True); print('DOIGT', n, flush=True)
json.dump(dict(x=L * (.5 - c[0] / LG), y=L * 1.35 / 2 + c[2] / LG * L, ppm=L / LG), open(f'{OUT}/doigt.json', 'w'))
