# mannequin d'atelier et cercle de tissu, partagés par la simulation et le film
ZN = 1.475  # hauteur du cou
def mannequin(m=None):
    z = np.array([.80, .86, .94, 1.02, 1.09, 1.17, 1.24, 1.30, 1.355, 1.395, 1.420, 1.438, 1.455, 1.48, 1.515, 1.53]); w = np.array([.150, .172, .176, .150, .126, .136, .156, .170, .182, .178, .150, .108, .070, .056, .055, .050]); d = np.array([.100, .118, .120, .102, .092, .108, .125, .122, .108, .096, .084, .072, .060, .054, .053, .048]); yo = np.array([.012, .012, .010, .004, .0, -.012, -.020, -.014, -.004, .004, .008, .010, .010, .008, .004, .002])
    from numpy import interp; Z = np.concatenate([np.linspace(.80, 1.53, 90)]); f = lambda q: np.convolve(np.pad(interp(Z, z, q), 3, 'edge'), np.ones(7) / 7, 'valid'); W_, D_, Y_ = f(w), f(d), f(yo); a = np.arange(96) / 96 * 2 * PI; e = .86; c, s = np.sign(np.cos(a)) * np.abs(np.cos(a)) ** e, np.sign(np.sin(a)) * np.abs(np.sin(a)) ** e
    V = np.stack([W_[:, None] * c, Y_[:, None] + D_[:, None] * s, np.repeat(Z[:, None], 96, 1)], -1).reshape(-1, 3); F = grille(90, 96); V = np.r_[V, [(0, Y_[0], .80), (0, Y_[-1], 1.53)]]; o = objet('mannequin', V, F, m); lisser(o, 80); return o, V, F
NR, NA, RC, RI = 38, 208, 1.02, .088  # anneaux, rayons, rayon du cercle, rayon de l'encolure
def cercle():  # disque fendu devant (vers -y), ouverture de 2 mm
    r_ = RI + (RC - RI) * np.linspace(0, 1, NR); a = -PI / 2 + np.linspace(.004, 2 * PI - .004, NA); V = np.stack([r_[:, None] * np.cos(a), r_[:, None] * np.sin(a), np.zeros((NR, NA))], -1); return V.reshape(-1, 3), grille(NR, NA, False), r_, a
