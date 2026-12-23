"""Télécharge les ressources CC0 de Poly Haven (1k) utilisées par le décor, dans raw/decor/.  python3 tools/decor-fetch.py"""
import json, os, urllib.request
from concurrent.futures import ThreadPoolExecutor
os.chdir(os.path.join(os.path.dirname(os.path.abspath(__file__)), "..")); UA = {"User-Agent": "carte-3d/1.0"}
MODELES = ["antique_katana_01", "antique_estoc", "rock_moss_set_01"]
TEXTURES = ["wood_peeling_paint_weathered", "black_painted_planks", "distressed_painted_planks", "japanese_cedar_planks", "fine_grained_wood", "rock_pitted_mossy", "concrete_moss", "rusty_metal_05", "rusty_metal_02",
            "rough_linen", "worn_mossy_plasterwall", "japanese_stone_wall", "rock_boulder_cracked", "hessian_380", "mossy_rock", "granular_concrete", "thatch_roof_angled", "weathered_planks", "castle_wall_slates"]
def lire(u): return urllib.request.urlopen(urllib.request.Request(u, headers=UA), timeout=120).read()
def dl(u, p):
    if os.path.exists(p) and os.path.getsize(p): return
    os.makedirs(os.path.dirname(p), exist_ok=True); open(p, "wb").write(lire(u))
def modele(m):
    g = json.loads(lire(f"https://api.polyhaven.com/files/{m}"))["gltf"]["1k"]["gltf"]; b = f"raw/decor/{m}"; dl(g["url"], f"{b}/{m}.gltf")
    for r, i in g.get("include", {}).items(): dl(i["url"], f"{b}/{r}")
    print("modèle", m)
def texture(t):
    f = json.loads(lire(f"https://api.polyhaven.com/files/{t}"))
    for k, c in {"Diffuse": "diff", "nor_gl": "nor", "Rough": "rough", "AO": "ao"}.items():
        if k in f: dl(f[k]["1k"]["jpg"]["url"], f"raw/decor/tex/{t}_{c}.jpg")
    print("texture", t)
with ThreadPoolExecutor(4) as e: list(e.map(modele, MODELES)); list(e.map(texture, TEXTURES))
