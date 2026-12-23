#!/bin/bash
# Modèle 3D sans squelette -> modèle animable (os + poids). Usage : squelette.sh <modele.glb|fbx|obj> <sortie.fbx|glb>
# RIG_FAISCEAUX (4 par défaut, 15 = réglage d'origine) : plus = squelette plus soigné mais plus lent.
set -e
E=$(realpath "$1"); S=$(realpath -m "$2"); D=$(mktemp -d); G=${GRAINE:-12345}
export RIG_FAISCEAUX=${RIG_FAISCEAUX:-4}
cp "$E" "$D/m.${E##*.}"
cd /home/user/vast-ai-research/unirig
P="/home/user/outils3d/rig-venv/bin/python /home/user/outils3d/rig_cpu.py"
X="--config=configs/data/quick_inference.yaml --require_suffix=obj,fbx,FBX,dae,glb,gltf,vrm --force_override=true --num_runs=1 --id=0 --time=0 --faces_target_count=50000 --output_dir=$D"
$P src.data.extract $X --input="$D/m.${E##*.}"
$P run.py --task=configs/task/quick_inference_skeleton_articulationxl_ar_256.yaml --seed=$G --input="$D/m.${E##*.}" --output="$D/os.fbx" --npz_dir="$D"
$P src.data.extract $X --input="$D/os.fbx"
$P run.py --task=configs/task/quick_inference_unirig_skin.yaml --seed=$G --input="$D/os.fbx" --output="$D/poids.fbx" --npz_dir="$D" --data_name=raw_data.npz
$P src.inference.merge --require_suffix=obj,fbx,FBX,dae,glb,gltf,vrm --num_runs=1 --id=0 --source="$D/poids.fbx" --target="$E" --output="$S"
ls -la "$S"; rm -r "$D"
