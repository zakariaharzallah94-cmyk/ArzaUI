import OpenEXR, numpy as np
def lire(f):
    """EXR -> tableau h×l(×canaux), ordre RVB(A) ou XYZ"""
    c=OpenEXR.File(f,separate_channels=True).channels(); n={k.split('.')[-1]:v.pixels for k,v in c.items()}
    for o in('RGBA','RGB','XYZ'):
        if all(q in n for q in o): return np.stack([n[q] for q in o],-1).astype(np.float32)
    return next(iter(n.values())).astype(np.float32)
