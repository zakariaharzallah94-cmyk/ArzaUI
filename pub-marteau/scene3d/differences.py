"""blender -b --factory-startup <fichier.blend> -P differences.py -- <sortie.json>   : état de chaque objet image par image, pour ne recalculer que ce qui a bougé"""
import bpy, sys, json, hashlib
S = bpy.context.scene; R = {}
for f in range(S.frame_start, S.frame_end + 1):
    S.frame_set(f); R[f] = {o.name: hashlib.md5(repr([round(v, 4) for l in o.matrix_world for v in l]).encode()).hexdigest()[:8] for o in sorted(S.objects, key=lambda o: o.name) if o.type in ('MESH', 'FONT', 'CAMERA', 'LIGHT', 'CURVE') and abs(o.matrix_world.translation.y) < 5}
json.dump(R, open(sys.argv[sys.argv.index('--') + 1], 'w'))
