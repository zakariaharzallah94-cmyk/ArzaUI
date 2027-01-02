"""Voix de la pub « C'est un site. Cogne. » (VoxCPM2 en local, gratuit). Même méthode que voix-suivant.py. Usage : voix.py [blocs…]"""
import re
S = open('/home/user/ArzaUI/pub-message/voix-suivant.py').read()
S = S.replace('arza-suivant/', 'arza-toucher/')
S = re.sub(r"BLOCS = \[.*?\]\n", '''BLOCS = [
 ('W1', 'B', '(very energetic, playful, coaching a boxer, natural)', "Vas-y, cogne ! C'est un site."),
 ('W2', 'B', '(amused, natural, quick)', "Des salles de bains ? Change le mur."),
 ('W3', 'B', '(soft, curious, natural)', "Un parfumeur ? Touche la fumée."),
 ('W4', 'B', '(natural, complicit, slightly lower voice)', "Un électricien ? Allume."),
 ('W5', 'B', '(proud, energetic, natural)', "Mille euros, tout compris."),
 ('W6', 'B', '(friendly, curious, smiling, natural question)', "Et toi, c'est quoi ton métier ?"),
 ('W5b', 'B', '(proud, energetic, natural)', "Ton site ? Mille euros, tout compris.")]
''', S, flags=re.S)
exec(S)
