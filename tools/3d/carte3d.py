"""Photos d'un lieu -> nuage de points 3D (GLB + PLY). Usage : carte3d.py <sortie_sans_extension> <photo1> [photo2 …]"""
import os, sys, time
os.environ.setdefault('HF_HOME', '/home/user/outils3d/hf')
import numpy as np, torch, trimesh
from mapanything.models import MapAnything
from mapanything.utils.image import load_images
_charge = torch.hub.load
def _local(depot, *a, **k):
    if depot == 'facebookresearch/dinov2':
        k.pop('force_reload', None)
        return _charge('/home/user/facebookresearch/dinov2', *a, source='local', **k)
    return _charge(depot, *a, **k)
torch.hub.load = _local
sortie, photos = sys.argv[1], sys.argv[2:]
t = time.time()
modele = MapAnything.from_pretrained('facebook/map-anything-apache').eval()
print('modèle chargé', round(time.time() - t), 's', flush=True)
vues = load_images(photos)
with torch.no_grad():
    P = modele.infer(vues, memory_efficient_inference=True, minibatch_size=1, use_amp=True, amp_dtype='bf16', apply_mask=True, mask_edges=True)
pts, col = [], []
for i, p in enumerate(P):
    m = p['mask'][0, ..., 0].bool().numpy()
    pts.append(p['pts3d'][0].float().numpy()[m]); col.append((p['img_no_norm'][0].float().numpy()[m] * 255).astype(np.uint8))
    print('vue', i, 'position caméra (m)', p['camera_poses'][0, :3, 3].float().numpy().round(3), 'points', int(m.sum()), flush=True)
pts, col = np.concatenate(pts), np.concatenate(col)
pts = pts * [1, -1, -1]
nuage = trimesh.PointCloud(pts, colors=col)
nuage.export(sortie + '.ply'); trimesh.Scene(nuage).export(sortie + '.glb')
print('étendue (m)', np.ptp(pts, 0).round(2), len(pts), 'points', round(time.time() - t), 's')
