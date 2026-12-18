"""Génère les images de la pub via l'API Kie.ai (clé ajoutée par le proxy) : python3 gen.py shots.json [ids…]"""
import json, subprocess, sys, time, os

API = "https://api.kie.ai/api/v1"
H = ["-H", "Authorization: Bearer proxy-injected", "-H", "Content-Type: application/json"]

def curl(args):
    out = subprocess.run(["curl", "-s", "--max-time", "60", *H, *args], capture_output=True, text=True).stdout
    return json.loads(out)

def credits():
    return curl([f"{API}/chat/credit"]).get("data")

def create(shot, refs):
    if shot.get("model") == "google/nano-banana":
        inp = {"prompt": shot["prompt"], "image_size": "9:16", "output_format": "jpeg"}
    else:
        inp = {"prompt": shot["prompt"], "aspect_ratio": "9:16", "quality": "basic", "output_format": "jpg"}
    if refs:
        inp["image_input"] = refs
    d = curl(["-X", "POST", f"{API}/jobs/createTask", "-d", json.dumps({"model": shot.get("model", "nano-banana-2"), "input": inp})])
    if d.get("code") != 200:
        raise SystemExit(f"{shot['id']}: {d}")
    return d["data"]["taskId"]

def wait(task):
    for _ in range(90):
        time.sleep(5)
        d = curl([f"{API}/jobs/recordInfo?taskId={task}"]).get("data") or {}
        if d.get("state") == "success":
            return json.loads(d["resultJson"])["resultUrls"][0]
        if d.get("state") == "fail":
            raise SystemExit(f"{task}: {d.get('failMsg')}")
    raise SystemExit(f"{task}: trop long")

shots = json.load(open(sys.argv[1]))
want = sys.argv[2:]
urls = json.load(open("urls.json")) if os.path.exists("urls.json") else {}
before = credits()
for s in shots:
    if want and s["id"] not in want:
        continue
    refs = [urls[r] for r in s.get("refs", [])]
    url = wait(create(s, refs))
    urls[s["id"]] = url
    json.dump(urls, open("urls.json", "w"), indent=1)
    subprocess.run(["curl", "-s", "-o", f"public/img/{s['id']}.jpg", url], check=True)
    print(s["id"], "ok", flush=True)
print("crédits :", before, "→", credits())
