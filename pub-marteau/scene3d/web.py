"""blender -b --factory-startup atelier60.blend -P web.py -- <dossier> <échantillons> [noms…]   : l'atelier de la pub en morceaux détourés, avec leurs ombres, pour la page « L'essayage »"""
import bpy, os, sys, json, math, time
from mathutils import Vector, Matrix
A = sys.argv[sys.argv.index('--') + 1:]; D, ECH, QUI = A[0], int(A[1]), A[2:]; os.makedirs(D, exist_ok=True); S = bpy.context.scene; O = bpy.data.objects; rad = math.radians
S.frame_set(5); S.render.resolution_percentage = 100; S.cycles.samples = ECH; S.render.use_motion_blur = False; S.cycles.use_denoising = True
def fige(o): m = o.matrix_world.copy(); o.animation_data_clear(); [o.constraints.remove(c) for c in list(o.constraints)]; o.parent = None; o.matrix_world = m
LAMPES = [o for o in O if o.type == 'LIGHT']; [fige(o) for o in LAMPES]; MUR = [o for o in O if o.name[:2] == 'pl' and o.name[2:].lstrip('-').isdigit()]
print('LAMPES', [(o.name, tuple(round(v, 2) for v in o.location), round(o.data.energy, 2)) for o in LAMPES], len(MUR))
cd = bpy.data.cameras.new('web'); cd.type = 'ORTHO'; cd.clip_start = .01; cam = O.new('web', cd); S.collection.objects.link(cam); cam.rotation_euler = (rad(90), 0, 0); S.camera = cam
enfants = lambda n: [O[n], *O[n].children_recursive]
def neutre(n, p=(0, 0, 0)): o = O[n]; o.animation_data_clear(); o.parent = None; o.matrix_world = Matrix.Translation(p); return enfants(n)
def rendre(nom, quoi, w, h, ppm, c=(0, 0), attrape=(), opaque=False):
    if QUI and nom not in QUI: return
    t = time.time(); quoi = set(quoi) | set(attrape)
    for o in O:
        if o.type not in ('LIGHT', 'CAMERA'): o.hide_render = o not in quoi; o.is_shadow_catcher = o in attrape
        if o in quoi and o.animation_data and o.animation_data.action:
            for k in ('hide_render',):
                try: o.driver_remove(k); o.keyframe_delete(k)
                except Exception: pass
            o.hide_render = False
    cam.location = (c[0], -2, c[1]); cd.ortho_scale = max(w, h); S.render.resolution_x, S.render.resolution_y = round(w * ppm), round(h * ppm); S.render.film_transparent = not opaque
    S.render.image_settings.file_format = 'PNG'; S.render.image_settings.color_mode = 'RGB' if opaque else 'RGBA'; S.render.filepath = f'{D}/{nom}.png'; bpy.ops.render.render(write_still=True); print(f'FAIT {nom} {time.time() - t:.0f}s', flush=True)
fige_lum = lambda k: [(setattr(o, 'location', o.location * k), setattr(o.data, 'energy', o.data.energy * k * k), setattr(o.data, 'size', o.data.size * k), setattr(o.data, 'size_y', o.data.size_y * k)) for o in LAMPES]
# ---------- morceaux
rendre('mur', MUR, .46, 1.0, 2500, (0, -.12), opaque=True)
TX = [o for o in O if o.type == 'FONT' and o.data.body.startswith(('TAPE', 'CE QUE'))] or [o for o in O if o.name.startswith('texte')]
TX.sort(key=lambda o: -o.location.z)
print('TEXTES', [(o.name, tuple(round(v, 3) for v in o.location)) for o in TX])
for o in TX: o.animation_data_clear()
rendre('titre', TX[:1], .36, .165, 3300, (.008, TX[0].location.z - .006), MUR); rendre('voient', TX[1:2], .36, .05, 3000, (.004, TX[1].location.z - .002) if len(TX) > 1 else (0, 0), MUR)
neutre('barre'); rendre('barre', [O['barre-f'], O['jonc']], .40, .13, 3000, (.008, -.006), MUR)
neutre('planche'); pl = [o for o in enfants('planche') if o.name != 'site']
for o in pl[1:]: o.animation_data_clear()
rendre('planche', pl, .35, .45, 2400, (.012, -.012), MUR)
def email(nom, c, r=.16): m = bpy.data.materials.new(nom); m.use_nodes = True; b = m.node_tree.nodes['Principled BSDF']; b.inputs['Base Color'].default_value = (*c, 1); b.inputs['Roughness'].default_value = r; b.inputs['Coat Weight'].default_value = 1; b.inputs['Coat Roughness'].default_value = .06; return m
pa = neutre('arza')
for nom, c in (('bleue', (.012, .055, .30)), ('creme', (.70, .64, .53)), ('jaune', (.86, .50, .012))):
    O['arza-f'].data.materials[0] = email(nom, c); rendre('plaque-' + nom, pa, .345, .105, 2600, (.008, -.007), MUR)
ra = O['rail']; ra.animation_data_clear(); ra.parent = None; ra.location = (ra.location.x, ra.location.y, 0)
rendre('rail', [ra], .46, .13, 2500, (0, -.035), MUR)
rb = neutre('rabot'); rendre('rabot', rb, .46, .30, 1900, (.03, .12))
S.frame_set(5); ma = enfants('mart'); bb = [o.matrix_world @ Vector(v) for o in ma if o.type == 'MESH' for v in o.bound_box]; x0, x1, z0, z1 = min(v.x for v in bb), max(v.x for v in bb), min(v.z for v in bb), max(v.z for v in bb)
print('MART', [round(v, 3) for v in (x0, x1, z0, z1)], [tuple(round(q, 2) for q in r) for r in O['mart'].matrix_world]); rendre('marteau', ma, x1 - x0 + .02, z1 - z0 + .02, 1900, ((x0 + x1) / 2, (z0 + z1) / 2))
if 'mur-large' in QUI: fige_lum(2.3); rendre('rail-large', [ra], 1.75, .13, 1300, (0, -.035), MUR); rendre('mur-large', MUR, 1.75, 1.02, 1200, (0, 0), opaque=True)
# ---------- les lettres : une seule planche, éclairée par un soleil de même direction
if not QUI or 'lettres' in QUI:
    CAR = "ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789ÀÂÇÈÉÊËÎÏÔÙÛÜŒàâçèéêëîïôöùûüœ&'’-.,+/!?@()°*:"; F = next(f for f in bpy.data.fonts if '800' in f.filepath or '800' in f.name); LM = bpy.data.materials['lettre']; L = []; CW, CH, NC = .112, .118, 12; NL = math.ceil(len(CAR) / NC)
    for i, c in enumerate(CAR):
        q = bpy.data.curves.new('web-l', 'FONT'); q.body = c; q.font = F; q.size = .086; q.extrude = .0024; q.bevel_depth = .0007; q.bevel_resolution = 2; q.align_x = 'CENTER'; q.materials.append(LM); o = O.new('web-l', q); S.collection.objects.link(o)
        o.rotation_euler = (rad(90), 0, 0); o.location = ((i % NC + .5) * CW - NC * CW / 2, -.0030, NL * CH / 2 - (i // NC + .5) * CH - .026); L.append(o)
    bpy.ops.mesh.primitive_plane_add(size=4, location=(0, 0, 0), rotation=(rad(90), 0, 0)); F0 = bpy.context.object
    for o in LAMPES: o.hide_render = True
    s = bpy.data.lights.new('soleil', 'SUN'); s.energy = 3.4; s.color = (1, .84, .64); s.angle = rad(6); so = O.new('soleil', s); S.collection.objects.link(so); so.rotation_euler = (Vector((.02, 0, -.02)) - Vector((-.80, -.62, .92))).to_track_quat('-Z', 'Y').to_euler()
    s2 = bpy.data.lights.new('soleil2', 'SUN'); s2.energy = .5; s2.color = (.45, .6, 1); s2.angle = rad(40); s3 = O.new('soleil2', s2); S.collection.objects.link(s3); s3.rotation_euler = Vector((-.6, .75, .1)).to_track_quat('-Z', 'Y').to_euler()
    json.dump(dict(car=CAR, nc=NC, nl=NL), open(D + '/lettres.json', 'w'), ensure_ascii=False); rendre('lettres', L, NC * CW, NL * CH, 2100, (0, 0), [F0])
