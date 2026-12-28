"""Minutage commun à film.py et son.py → temps.json"""
import json, os
S = -.80; d = lambda *x: [round(q + S, 3) for q in x]
T = dict(slam=.84, T=[d(2.20, 2.78), d(4.05, 4.60), d(6.05, 6.60), d(8.30, 8.85), d(10.45, 11.0), d(11.98, 12.52), [13.75, 14.27], [17.95, 18.57]], carreaux=d(3.0, 3.467), disj=d(*[4.05 + f / 60 for f in (44, 54, 62, 69, 75, 80)]), plonge=d(6.72)[0], coups=d(11.15, 11.65, 11.98), allume=11.88, brille=13.08,
         barre=14.23, milieu=14.45, prix=14.93, mot=15.50, tape=16.2, fin=18.6, s=S)
T['voix'] = dict(H1=.07, H2=.90, M0=1.90, R0=2.34, M1=3.72, R1=4.34, M2=5.72, R2=6.44, M3=7.98, R3=8.86, M4=10.12, R4=10.44, M5=11.56, R5=13.0, F0=14.17, F1=14.91, E=16.15)
json.dump(T, open(os.path.dirname(os.path.abspath(__file__)) + '/temps.json', 'w'), indent=0); print(T['fin'])
