"""Une photo d'objet -> modèle 3D coloré. Usage : photo3d.py <photo> <sortie.glb> [finesse 256] [--fond-deja-retire]"""
import os, sys, types, time
os.environ.setdefault('HF_HOME', '/home/user/outils3d/hf')
import numpy as np, torch, mcubes
from PIL import Image
def mc(vol, iso):
    v, f = mcubes.marching_cubes(vol.cpu().numpy(), iso)
    return torch.from_numpy(v[:, ::-1].copy()).float(), torch.from_numpy(f.astype(np.int64))
m = types.ModuleType('torchmcubes'); m.marching_cubes = mc; sys.modules['torchmcubes'] = m
sys.modules['rembg'] = types.ModuleType('rembg')
sys.path.insert(0, '/home/user/vast-ai-research/triposr')
from tsr.system import TSR
from tsr.utils import resize_foreground
arg = [a for a in sys.argv[1:] if not a.startswith('--')]
photo, sortie, finesse = arg[0], arg[1], int(arg[2]) if len(arg) > 2 else 256
t = time.time()
im = Image.open(photo)
if im.mode != 'RGBA' or np.asarray(im)[..., 3].min() == 255:
    import onnxruntime as ort
    from huggingface_hub import hf_hub_download
    s = ort.InferenceSession(hf_hub_download('onnx-community/BiRefNet_lite-ONNX', 'onnx/model.onnx'), providers=['CPUExecutionProvider'])
    rgb = im.convert('RGB'); x = np.asarray(rgb.resize((1024, 1024), Image.LANCZOS), np.float32) / 255; x = (x - np.float32([.485, .456, .406])) / np.float32([.229, .224, .225])
    a = s.run(None, {s.get_inputs()[0].name: x.transpose(2, 0, 1)[None]})[0][0, 0]
    a = 1 / (1 + np.exp(-a))
    im = rgb.convert('RGBA'); im.putalpha(Image.fromarray((a * 255).astype(np.uint8)).resize(im.size, Image.LANCZOS))
    print('fond retiré', round(time.time() - t), 's', flush=True)
im = np.asarray(resize_foreground(im, .85), np.float32) / 255
im = Image.fromarray(((im[..., :3] * im[..., 3:] + (1 - im[..., 3:]) * .5) * 255).astype(np.uint8))
im.save(os.path.splitext(sortie)[0] + '-entree.png')
M = TSR.from_pretrained('stabilityai/TripoSR', config_name='config.yaml', weight_name='model.ckpt').eval(); M.renderer.set_chunk_size(8192)
with torch.no_grad():
    maille = M.extract_mesh(M([im], device='cpu'), True, resolution=finesse)[0]
maille.apply_transform(np.array([[0, 1, 0, 0], [0, 0, 1, 0], [1, 0, 0, 0], [0, 0, 0, 1.]]))
if maille.volume < 0: maille.invert()
c = np.asarray(maille.visual.vertex_colors).astype(np.float32) / 255
c[:, :3] = np.where(c[:, :3] <= .04045, c[:, :3] / 12.92, ((c[:, :3] + .055) / 1.055) ** 2.4)
maille.visual.vertex_colors = (c * 255).round().astype(np.uint8)
maille.export(sortie)
print(len(maille.vertices), 'points', len(maille.faces), 'faces', maille.extents.round(2), 'volume', round(float(maille.volume), 3), round(time.time() - t), 's')
