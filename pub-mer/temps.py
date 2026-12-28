"""Minutage commun à film.py et son.py → temps.json"""
import json, os
T = dict(slam=1.18, T=[[2.20, 2.78], [4.05, 4.60], [6.05, 6.60], [8.30, 8.85], [10.45, 11.0], [11.98, 12.52], [15.55, 16.10], [20.36, 20.98]], carreaux=[3.0, 3.467], disj=[4.05 + f / 60 for f in (44, 54, 62, 69, 75, 80)], plonge=6.72, coups=[11.15, 11.65, 11.98], allume=12.75, brille=14.62,
         barre=16.06, milieu=16.42, prix=17.02, mot=17.62, tape=18.42, fin=21.0)
T['voix'] = dict(H=.08, M0=2.70, R0=3.14, M1=4.52, R1=5.14, M2=6.52, R2=7.24, M3=8.78, R3=9.66, M4=10.92, R4=11.24, M5=12.38, R5=14.50, F0=16.02, F1=17.0, E=18.42)
json.dump(T, open(os.path.dirname(os.path.abspath(__file__)) + '/temps.json', 'w'), indent=0); print(T['fin'])
