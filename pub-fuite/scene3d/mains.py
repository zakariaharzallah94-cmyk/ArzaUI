# Les deux mains et le téléphone (mêmes que ../../pub-message/scene3d/mains.py), gestes de ../pouces.json, lumière du salon : lampe chaude à droite, fenêtre bleue à gauche
P_ = '/home/user/ArzaUI/pub-message/scene3d/mains.py'; __file__ = P_; s_ = open(P_).read().replace("f'{ICIM}/../src/pouces.json'", "'/home/user/ArzaUI/pub-fuite/pouces.json'")
a = s_.index("lampe('AREA', -.42"); b = s_.index('\n', a); assert s_.count("lampe('AREA', -.42") == 1
s_ = s_[:a] + "lampe('AREA', .42, .30, .34, 3.4, (1, .66, .36), (0, -.06, 0), .22); lampe('AREA', -.50, .22, .50, 2.2, (.50, .68, 1), (0, -.06, 0), .5); lampe('AREA', .05, .6, .25, 1.0, (1, .74, .48), (0, 0, 0), .4)" + s_[b:]; exec(s_)
