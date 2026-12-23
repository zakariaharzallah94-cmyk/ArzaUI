#!/bin/bash
# Réinstalle les outils 3D gratuits dans /home/user/outils3d (~18 Go libres nécessaires, modèles compris). Relançable.
set -e
D=/home/user/outils3d; G=/home/user; ICI=$(cd "$(dirname "$0")" && pwd)
clone() { [ -d "$G/$2/.git" ] || GIT_LFS_SKIP_SMUDGE=1 git clone -q --depth 1 "https://github.com/$1" "$G/$2"; }
clone facebookresearch/map-anything facebookresearch/map-anything
clone facebookresearch/dinov2 facebookresearch/dinov2
clone VAST-AI-Research/UniRig vast-ai-research/unirig
clone VAST-AI-Research/TripoSR vast-ai-research/triposr
mkdir -p $D && cd $D && cp "$ICI"/*.py "$ICI"/squelette.sh $D/
CPU=https://download.pytorch.org/whl/cpu; PYG=https://data.pyg.org/whl/torch-2.7.0%2Bcpu
[ -d map-venv ] || uv venv -q --python 3.12 map-venv
uv pip install -q --python map-venv/bin/python torch torchvision --index-url $CPU
uv pip install -q --python map-venv/bin/python -e $G/facebookresearch/map-anything
[ -d rig-venv ] || uv venv -q --python 3.11 rig-venv
uv pip install -q --python rig-venv/bin/python torch==2.7.0 torchvision==0.22.0 --index-url $CPU
uv pip install -q --python rig-venv/bin/python "$PYG/torch_scatter-2.1.2%2Bpt27cpu-cp311-cp311-linux_x86_64.whl" "$PYG/torch_cluster-1.6.3%2Bpt27cpu-cp311-cp311-linux_x86_64.whl"
uv pip install -q --python rig-venv/bin/python bpy==4.2.0 "numpy<2" spconv transformers==4.51.3 python-box einops omegaconf pytorch_lightning lightning addict timm \
  fast-simplification trimesh open3d pyrender huggingface_hub wandb PyMCubes onnxruntime xatlas moderngl "imageio[ffmpeg]" \
  --extra-index-url https://download.blender.org/pypi/ --index-strategy unsafe-best-match
HF_HOME=$D/hf map-venv/bin/python - <<'P'
from huggingface_hub import snapshot_download, hf_hub_download as f
snapshot_download('facebook/map-anything-apache', allow_patterns=['*.json', '*.safetensors'])
for d, n in (('VAST-AI/UniRig', 'skeleton/articulation-xl_quantization_256/model.ckpt'), ('VAST-AI/UniRig', 'skin/articulation-xl/model.ckpt'),
             ('stabilityai/TripoSR', 'config.yaml'), ('stabilityai/TripoSR', 'model.ckpt'), ('onnx-community/BiRefNet_lite-ONNX', 'onnx/model.onnx')): f(d, n)
P
echo "Outils 3D prêts dans $D"
