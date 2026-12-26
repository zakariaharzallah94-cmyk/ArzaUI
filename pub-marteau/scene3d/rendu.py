"""blender -b --factory-startup <atelier.blend> -P rendu.py -- <dossier> <pct> <échantillons> <images : 0,12,30 | 0-441 | 0-441:2>   (reprend : les images déjà là sont sautées)"""
import bpy, os, sys, time
D, pct, ech, L = sys.argv[sys.argv.index('--') + 1:][:4]; os.makedirs(D, exist_ok=True); S = bpy.context.scene; I = []
for q in L.split(','):
    a, _, pas = q.partition(':'); a, _, b = a.partition('-'); I += range(int(a), int(b or a) + 1, int(pas or 1))
S.render.resolution_percentage = int(pct); S.cycles.samples = int(ech); S.render.image_settings.quality = 91
for f in I:
    p = f'{D}/{f:04d}.webp'
    if os.path.exists(p): continue
    open(p, 'w').close(); t = time.time(); S.frame_set(f); S.render.filepath = p; bpy.ops.render.render(write_still=True); print(f'IMG {f} {time.time() - t:.1f}s', flush=True)
