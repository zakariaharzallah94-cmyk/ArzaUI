"""Voix de la pub « L'ardoise » (VoxCPM2 en local, gratuit). Même méthode que pub-message/voix-suivant.py. Usage : voix.py [blocs…]"""
import re
S = open('/home/user/ArzaUI/pub-message/voix-suivant.py').read()
S = S.replace('arza-suivant/', 'arza-ardoise/')
S = re.sub(r"BLOCS = \[.*?\]\n", '''BLOCS = [
 ('W1', 'B', '(energetic, direct, talking to a craftsman, natural)', "Couvreur ? Voilà ton site, à mille euros."),
 ('W2', 'B', '(playful, curious, natural)', "T'as quoi, pour ce prix ?"),
 ('W3', 'B', '(counting on fingers, rhythmic, energetic, a short pause between each item)', "Cinq pages. Dix fiches. Les textes. Les images."),
 ('W4', 'B', '(rhythmic, energetic, a short pause between each item)', "Ton adresse en point fr. Un an d'hébergement."),
 ('W4b', 'B', '(rhythmic, energetic, a short pause between each item)', "Ton adresse en point èf, ère. Un an d'hébergement."),
 ('W3b', 'B', '(counting on fingers, rhythmic, energetic, a short pause between each item)', "Cinq pages. Dix fiches produits. Les textes. Les images."),
 ('W5', 'B', '(amused, complicit, natural)', "Et l'ardoise ? Mille euros, tout compris."),
 ('W6', 'B', '(friendly, curious, smiling, natural question)', "T'es pas couvreur ? Dis-moi ton métier."),
 ('W6b', 'B', '(friendly, curious, smiling, natural)', "Couvreur ou pas, dis-moi ton métier."),
 ('W6c', 'B', '(friendly, curious, smiling, rhythmic, natural)', "Couvreur ? Maçon ? Peintre ? Dis-moi ton métier !")]
''', S, flags=re.S)
exec(S)
