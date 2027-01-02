"""Six silhouettes debout (Microsoft Rocketbox, MIT) pour les places vides. blender -b --factory-startup -P debout.py -- <sortie.npz>, puis python3 debout.py <sortie.npz> <formes.json>"""
import sys, json, numpy as np
Q = [('Business_Male_03', 'm_idle_neutral_01', 30, -24), ('Business_Female_01', 'f_idle_neutral_01', 60, 20), ('Business_Male_05', 'm_idle_neutral_01', 110, 28), ('Business_Female_02', 'f_idle_neutral_01', 20, -26), ('Business_Male_01', 'm_idle_neutral_01', 70, 8), ('Business_Female_04', 'f_idle_neutral_01', 100, 30)]
if '--' in sys.argv:
    import bpy, math, re, os
    src = open(os.path.join(os.path.dirname(os.path.abspath(__file__)), 'silhouettes.py')).read(); sortie = sys.argv[-1]; sys.argv = ['x', '--', 'rien', sortie]; exec(src[:src.index("if mode == 'repos'")]); out = {}
    for k, (nom, anim, fr, an) in enumerate(Q):
        vide(); arm, ms, s, r = perso(nom, anim); bpy.context.scene.frame_set(int(r[0] + fr % max(1, r[1] - r[0]))); bpy.context.view_layer.update(); v, f = geo(ms); a = math.radians(an); v[:, :2] -= (v[:, :2].min(0) + v[:, :2].max(0)) / 2
        x = v[:, 0] * math.cos(a) - v[:, 1] * math.sin(a); z = v[:, 2] - v[:, 2].min(); out[f'x{k}'] = x / z.max(); out[f'z{k}'] = z / z.max(); out[f'f{k}'] = f
    np.savez(sortie, **out)
else:
    import cv2; d = np.load(sys.argv[1]); res = []
    for k in range(6):
        P = np.column_stack([d[f'x{k}'] * 2000 + 700, 2050 - d[f'z{k}'] * 2000]); m = np.zeros((2100, 1400), np.uint8); cv2.fillPoly(m, list((P[d[f'f{k}']] * 16).round().astype(np.int32)), 255, shift=4) if False else [cv2.fillConvexPoly(m, t, 255) for t in P[d[f'f{k}']].round().astype(np.int32)]
        m = cv2.morphologyEx(m, cv2.MORPH_CLOSE, np.ones((9, 9), np.uint8)); m = (cv2.GaussianBlur(m, (0, 0), 7) > 127).astype(np.uint8); c = [q for q in cv2.findContours(m, cv2.RETR_CCOMP, cv2.CHAIN_APPROX_NONE)[0] if cv2.contourArea(q) > 1500]; c.sort(key=cv2.contourArea, reverse=True)
        s = ''.join('M' + 'L'.join(f'{(x - 700) / 20 + 24:.1f} {(y - 50) / 20 + 2:.1f}' for x, y in cv2.approxPolyDP(q, 2.2, True)[:, 0]) + 'Z' for q in c); res.append(s); print(k, len(s), len(c))
    json.dump(res, open(sys.argv[2], 'w'))
