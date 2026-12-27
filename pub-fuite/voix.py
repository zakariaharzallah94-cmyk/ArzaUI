"""Voix de la pub « Ta voisine a une fuite » (VoxCPM2 en local, gratuit) : narrateur (B), la voisine (C), le couvreur (A). Même méthode que pub-message/voix-suivant.py. Usage : voix.py [blocs…]"""
import re
S = open('/home/user/ArzaUI/pub-message/voix-suivant.py').read()
S = S.replace('arza-suivant/', 'arza-fuite/').replace("'C': FEMME}", "'C': FEMME, 'A': '/home/user/voix/ref2.wav'}")
S = re.sub(r"BLOCS = \[.*?\]\n", '''BLOCS = [
 ('F1', 'B', '(natural, direct, telling a secret to a friend, short pause between the two sentences)', "Ta voisine a une fuite. Elle t'appellera pas."),
 ('F1b', 'B', '(calm, direct, telling a secret to a friend, clear articulation)', "Ta voisine a une fuite."),
 ('F1c', 'B', '(flat, definitive, slow, stressing the last word)', "Elle t'appellera... pas !"),
 ('F1d', 'B', '(calm, direct, telling bad news to a friend, slow and clear)', "Ta voisine a une fuite. Et elle ne t'appellera pas, toi."),
 ('F2', 'B', '(natural storyteller, a bit ironic)', "Pourtant, ton camion, elle le voit tous les jours. Elle a même tapé ton nom."),
 ('C1', 'C', '(puzzled, disappointed, talking to herself, natural)', "Bah... y a rien !"),
 ('F3', 'B', '(dry, punchy, natural)', "Pas un site. Pas une photo. Alors elle cherche : couvreur."),
 ('F4', 'B', '(natural storyteller, flowing)', "Lui, elle voit ses toits. Elle lui envoie la fuite en photo."),
 ('F3b', 'B', '(dry, punchy, natural)', "Aucun site. Aucune photo. Alors elle cherche un couvreur."),
 ('F4b', 'B', '(natural storyteller, flowing)', "Celui-là, il montre ses chantiers. Elle lui envoie la fuite en photo."),
 ('F5', 'B', '(dramatic, amused, short pauses)', "Huit heures. Un camion se gare. Devant le tien."),
 ('F5b', 'B', '(dramatic, amused, short pauses)', "Huit heures. Un camion arrive. Devant le tien."),
 ('F6', 'B', '(amused, teasing a friend, natural)', "Et toi, tu le regardes monter. Avec ton café."),
 ('A1', 'A', '(annoyed, incredulous, natural)', "Nan mais sérieux ?"),
 ('F7', 'B', '(sincere, warm, direct)', "Il est pas meilleur que toi. Il a juste un site."),
 ('F8', 'B', '(direct, curious, real question)', "Et toi, si on tape ton nom, on trouve quoi ?"),
 ('F9', 'B', '(confident, warm)', "Un vrai site, c'est mille euros, tout compris."),
 ('F10', 'B', '(very energetic, smiling, rhythmic)', "Couvreur, plombier, menuisier : écris-moi ton métier !"),
 ('F10b', 'B', '(very energetic, smiling, rhythmic, clear articulation)', "Couvreur, plombier, menuisier : écris ton métier en commentaire !"),
 ('F10c', 'B', '(friendly, direct, smiling, slow and clear)', "Couvreur ? Plombier ? Menuisier ? Écris ton métier en commentaire.")]
''', S, flags=re.S)
exec(S)
