"""Télécharge les modèles et textures CC0 de Poly Haven (résolution 1k) dans raw/.
Usage : python3 tools/fetch-assets.py   (relançable : ce qui est déjà là est sauté)"""
import json, os, urllib.request

UA = {"User-Agent": "curl/8.5.0"}
MODELS = ["metal_jerrycan", "portable_generator", "lightbulb_01", "vintage_flashlight", "lifebuoy", "ocean_buoy",
          "wooden_crate_01", "vintage_oil_lamp", "power_box_01", "rock_moss_set_01", "coastal_cliff_01",
          "coast_rocks_01", "coast_rocks_03", "vintage_radio_transceiver"]
TEXTURES = ["aerial_grass_rock", "cliff_side", "coast_sand_rocks_02", "gravel_ground_01", "castle_brick_02_white",
            "castle_wall_slates", "roof_slates_02", "weathered_brown_planks", "rusty_corrugated_iron"]
MAPS = {"Diffuse": "diff", "nor_gl": "nor", "Rough": "rough"}


def get_json(u):
    return json.load(urllib.request.urlopen(urllib.request.Request(u, headers=UA), timeout=60))


def dl(url, path):
    if os.path.exists(path) and os.path.getsize(path) > 0:
        return
    os.makedirs(os.path.dirname(path), exist_ok=True)
    data = urllib.request.urlopen(urllib.request.Request(url, headers=UA), timeout=300).read()
    open(path, "wb").write(data)


for m in MODELS:
    g = get_json(f"https://api.polyhaven.com/files/{m}")["gltf"]["1k"]["gltf"]
    base = f"raw/models/{m}"
    dl(g["url"], f"{base}/{m}.gltf")
    for rel, info in g.get("include", {}).items():
        dl(info["url"], f"{base}/{rel}")
    print("modèle", m)

for t in TEXTURES:
    f = get_json(f"https://api.polyhaven.com/files/{t}")
    for key, short in MAPS.items():
        if key not in f:
            print("  manque", t, key)
            continue
        dl(f[key]["1k"]["jpg"]["url"], f"raw/tex/{t}_{short}.jpg")
    print("texture", t)

dl("https://raw.githubusercontent.com/mrdoob/three.js/r170/examples/textures/waternormals.jpg", "raw/tex/waternormals.jpg")
print("fini")
