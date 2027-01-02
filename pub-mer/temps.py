"""Minutage commun à film.py et son.py → temps.json"""
import json, os
E0 = .65   # temps pour dire « Devine le prix » pendant la plongée
S = -.80 + E0; d = lambda *x: [round(q + S, 3) for q in x]
C = -1.10 + E0; c = lambda *x: [round(q + C, 3) for q in x]   # après la montre, raccourcie de 0,3 s
z = lambda x: round(x + E0, 3)
T = dict(slam=.84, devine=1.50, T=[d(2.20, 2.78), d(4.05, 4.60), d(6.05, 6.60), d(8.30, 8.85), c(10.45, 11.0), c(11.98, 12.52), [z(13.42), z(13.94)], [z(16.95), z(17.57)]], carreaux=d(3.0, 3.467), disj=d(*[4.05 + f / 60 for f in (44, 54, 62, 69, 75, 80)]), plonge=d(6.72)[0], coups=c(11.15, 11.65, 11.98), allume=z(11.58), brille=z(12.74),
         barre=z(13.86), milieu=z(13.72), prix=z(14.22), mot=z(14.25), tape=z(15.0), fin=z(17.6), s=S, c=C, vite=1.163)
T['voix'] = dict(H1=.07, H2=.90, P0=1.50, M0=1.90, R0=2.34, M1=3.72, R1=4.34, M2=5.72, R2=6.44, M3=7.95, R3=8.60, M4=9.82, R4=10.14, M5=11.26, R5=12.66, F0=13.44, F1=14.20, E=15.36)
T['voix'] = {k: v if k in 'H1 H2 P0' else z(v) for k, v in T['voix'].items()}
json.dump(T, open(os.path.dirname(os.path.abspath(__file__)) + '/temps.json', 'w'), indent=0); print(T['fin'])
