import sys, OpenEXR, numpy as np, cv2, glob
D = sys.argv[1]; S = 0; Z = []
def f(x): x = np.maximum(x, 0); x = x * (2.51 * x + .03) / (x * (2.43 * x + .59) + .14); return (np.clip(x, 0, 1) ** (1 / 2.2) * 255).astype(np.uint8)[..., ::-1]
for c in ('fond', 'milieu', 'avant', 'mot', 'face'):
    try: a = list(OpenEXR.File(f'{D}/{c}.exr').channels().values())[0].pixels[..., :3].astype(np.float32)
    except Exception as e: print(c, e); continue
    S = S + a; Z.append(f(a))
cv2.imwrite(sys.argv[2], np.hstack(Z + [f(S)]))
