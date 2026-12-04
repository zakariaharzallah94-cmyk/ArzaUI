#!/usr/bin/env python3
"""Repère les images noires (ou presque) d'une vidéo : un pixel NaN dans la 3D est étalé par le bloom
sur toute l'image (04/12 : socle vernis sous la lumière de la boule de cristal).

Usage : python3 tools/check-black.py out/part1.mp4 [out/part2.mp4 …] [--seuil 12] [--debut 0]
Affiche, pour chaque fichier, les numéros d'image (globaux si --debut est donné pour le 1er fichier et
que les fichiers se suivent) dont la luminance moyenne est sous le seuil (0–255).
"""
import argparse
import sys

import cv2

ap = argparse.ArgumentParser()
ap.add_argument('videos', nargs='+')
ap.add_argument('--seuil', type=float, default=12.0)
ap.add_argument('--debut', type=int, default=0, help='numéro global de la 1re image du 1er fichier')
a = ap.parse_args()

n0 = a.debut
total = 0
for path in a.videos:
    cap = cv2.VideoCapture(path)
    i = 0
    noires = []
    while True:
        ok, im = cap.read()
        if not ok:
            break
        small = cv2.resize(im, (54, 96), interpolation=cv2.INTER_AREA)
        m = float(cv2.cvtColor(small, cv2.COLOR_BGR2GRAY).mean())
        if m < a.seuil:
            noires.append((n0 + i, round(m, 1)))
        i += 1
    cap.release()
    print(f'{path} : {i} images, {len(noires)} noires' + (f' -> {noires}' if noires else ''))
    total += len(noires)
    n0 += i
sys.exit(1 if total else 0)
