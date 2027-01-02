"""ordre des plans, durées et raccords : partagé par comp.py (image) et son.py (son)"""
FPS = 24
PLANS = [('ouverture', 62), ('capot', 26), ('roue', 22), ('flanc', 26), ('tunnel', 72), ('cote', 90), ('desert', 82), ('neige', 78), ('nuit', 84), ('final', 108)]
TENUE, NT = 97, 52  # l'image 97 du final (feux seuls) est tenue 52 images pour le nom
SEQ = []
for n, k in PLANS:
    for f in range(k):
        SEQ += [(n, f)] * (NT + 1 if (n, f) == ('final', TENUE) else 1)
DEB = {n: SEQ.index((n, 0)) for n, _ in PLANS}
N = len(SEQ)
TITRE, SLOGAN, NOIR = DEB['final'] + 80, DEB['final'] + 104, SEQ.index(('final', 98))
