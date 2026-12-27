"""Plan du toit en pixels (1080 × 1920), partagé par la scène 3D et le montage → plan.json. Une rangée = haut et bas de la partie visible, une ardoise = gauche et droite."""
import json, os
R = [dict(y=(300, 500), x=(-60, 210, 520, 800, 1140)), dict(y=(500, 705), x=(-90, 160, 430, 760, 1020, 1200)), dict(y=(705, 970), x=(-40, 488, 936, 1150)), dict(y=(970, 1235), x=(-70, 452, 948, 1160)), dict(y=(1235, 1500), x=(-30, 500, 930, 1170)), dict(y=(1500, 1735), x=(-80, 260, 610, 880, 1170)), dict(y=(1735, 1980), x=(-50, 330, 700, 990, 1200))]
A = [dict(r=r, y0=q['y'][0], y1=q['y'][1], x0=a, x1=b, n=f'{r}{i}') for r, q in enumerate(R) for i, (a, b) in enumerate(zip(q['x'], q['x'][1:]))]
json.dump(dict(rangees=R, ardoises=A, cadre=[92, 262, 920, 668]), open(os.path.dirname(os.path.abspath(__file__)) + '/plan.json', 'w')); print(len(A))
