# Les deux mains et le téléphone (mêmes que ../../pub-message/scene3d/mains.py), gestes de ../pouces.json, lumière de la salle : l'aura rouge derrière et sur les côtés, l'écran du téléphone devant
P_ = '/home/user/ArzaUI/pub-message/scene3d/mains.py'; __file__ = P_; s_ = open(P_).read().replace("f'{ICIM}/../src/pouces.json'", "'/home/user/ArzaUI/pub-397/pouces.json'")
a = s_.index("fondm.inputs[0]"); b = s_.index('\n', a); K = '.72'
s_ = s_[:a] + "fondm.inputs[0].default_value = (.20, .012, .014, 1); fondm.inputs[1].default_value = .22; lampe('AREA', -.42, .16, -.10, 6, (1, .045, .035), (0, -.05, 0), .25); lampe('AREA', .42, .16, -.10, 6, (1, .045, .035), (0, -.05, 0), .25); lampe('AREA', -.10, .50, .40, 2.6, (1, .74, .64), (0, -.03, 0), .3); lampe('AREA', .5, .1, .4, .8, (1, .50, .42), (0, -.05, 0), .4)" + s_[b:]
s_ = s_.replace("cam.location = (0, (CY - 960) / PPM * mm, di)", f"PPM *= {K}; cam.location = (0, (CY - 960) / PPM * mm, di)"); exec(s_)
