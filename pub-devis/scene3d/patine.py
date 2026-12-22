# Patine réaliste : poussière sur les faces tournées vers le haut, brillance irrégulière. exec(open('patine.py').read()) puis patine(...)
import bpy


def patine(sauf=(), poussiere=.24, brillance=.22, couleur=(.42, .37, .30), taille=9):
    faits = []
    for m in bpy.data.materials:
        b = m.node_tree and m.node_tree.nodes.get('Principled BSDF')
        if not b or m.name.lower().startswith(tuple(sauf)) or b.inputs['Emission Strength'].default_value > 0 or b.inputs['Transmission Weight'].default_value > .1: continue
        N, L = m.node_tree.nodes, m.node_tree.links
        def n(t, **k):
            x = N.new('ShaderNode' + t); [setattr(x, a, v) for a, v in k.items()]; return x
        def calc(op, *v):
            x = n('Math', operation=op, use_clamp=op == 'MULTIPLY')
            for i, y in enumerate(v): L.new(y, x.inputs[i]) if hasattr(y, 'links') else setattr(x.inputs[i], 'default_value', y)
            return x.outputs[0]
        g = n('NewGeometry'); s = n('SeparateXYZ'); L.new(g.outputs['Normal'], s.inputs[0])
        def bruit(e, d):
            x = n('TexNoise'); x.inputs['Scale'].default_value = e; x.inputs['Detail'].default_value = d; x.inputs['Roughness'].default_value = .62; L.new(g.outputs['Position'], x.inputs['Vector']); return x.outputs[0]
        large, fin = bruit(taille, 5), bruit(taille * 60, 3)
        haut = n('MapRange', interpolation_type='SMOOTHSTEP'); L.new(s.outputs['Z'], haut.inputs[0]); haut.inputs[1].default_value = .45; haut.inputs[2].default_value = .98
        zone = n('MapRange', interpolation_type='SMOOTHSTEP'); L.new(large, zone.inputs[0]); zone.inputs[1].default_value = .38; zone.inputs[2].default_value = .68
        grains = n('MapRange'); L.new(fin, grains.inputs[0]); grains.inputs[1].default_value = .35; grains.inputs[2].default_value = .7; grains.inputs[3].default_value = .35
        masque = calc('MULTIPLY', calc('MULTIPLY', haut.outputs[0], calc('MULTIPLY', zone.outputs[0], grains.outputs[0])), poussiere)
        def source(nom):
            i = b.inputs[nom]
            if i.is_linked: return i.links[0].from_socket
            v = n('RGB' if nom == 'Base Color' else 'Value'); v.outputs[0].default_value = i.default_value; return v.outputs[0]
        c = n('Mix', data_type='RGBA'); L.new(masque, c.inputs[0]); L.new(source('Base Color'), c.inputs[6]); c.inputs[7].default_value = (*couleur, 1); L.new(c.outputs[2], b.inputs['Base Color'])
        r = calc('ADD', source('Roughness'), calc('MULTIPLY_ADD', large, brillance * 2, -brillance)); r = calc('MULTIPLY', calc('MAXIMUM', r, .06), 1.0)
        q = n('Mix'); L.new(masque, q.inputs[0]); L.new(r, q.inputs[2]); q.inputs[3].default_value = .95; L.new(q.outputs[0], b.inputs['Roughness']); faits.append(m.name)
    return faits
