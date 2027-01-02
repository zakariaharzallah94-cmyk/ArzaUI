# modèles Poly Haven (CC0) déjà sur le disque : charge('sofa_03') -> vide parent, boîte affichée
MODELES = '/home/user/pub3d/nuit/ph'
def charge(n, p=(0, 0, 0), rz=0., s=1., rx=0., ry=0.):
    e = charge.c.get(n)
    if e is None:
        a = set(bpy.data.objects); bpy.ops.import_scene.gltf(filepath=f'{MODELES}/{n}/m.gltf'); N = [o for o in bpy.data.objects if o not in a]; e = charge.c[n] = N
        for o in N: o.hide_render = o.hide_viewport = False
        P = [o.matrix_world @ Vector(c) for o in N if o.type == 'MESH' for c in o.bound_box]; print('MODELE', n, [round(min(q[i] for q in P), 3) for i in range(3)], [round(max(q[i] for q in P), 3) for i in range(3)], flush=True); neufs = N
    else:
        m = {}
        for o in e: q = o.copy(); sc.collection.objects.link(q); m[o] = q
        for o, q in m.items():
            if o.parent in m: q.parent = m[o.parent]
            elif o.parent: q.parent = None
        neufs = list(m.values())
    v = vide(n)
    for o in neufs:
        if o.parent not in neufs: o.parent = v; o.matrix_parent_inverse = Matrix()
    return pose(v, p, (rx, ry, rz), s)
charge.c = {}
