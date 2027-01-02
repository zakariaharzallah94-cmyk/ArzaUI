"""Voix de la pub « Ça, c'est pas la mer » (VoxCPM2 en local, gratuit) : lui (B) nomme le métier, elle (C) répond. Prises dans /home/user/voix/cache/arza-mer/. Usage : voix.py [blocs…]"""
import re
S = open('/home/user/ArzaUI/pub-message/voix-suivant.py').read().replace('arza-suivant/', 'arza-mer/').replace("'C': FEMME}", "'C': FEMME, 'A': '/home/user/voix/ref2.wav'}")
S = re.sub(r"BLOCS = \[.*?\]\n", '''BLOCS = [
 ('H', 'B', '(amazed, warm, confident, natural)', "Ça, c'est pas la mer. C'est un site."),
 ('M', 'B', '(quick, curious, natural, clear pauses)', "Salle de bains ? Électricien ? Chocolatier ? Horloger ? Boxe ? Carrossier ?"),
 ('N', 'B', '(quick, curious, natural, clear pauses)', "Une salle de bains ? Un électricien ? Un chocolatier ? Un horloger ? Une salle de boxe ? Un carrossier ?"),
 ('R', 'C', '(playful, confident, natural, clear pauses)', "Ça se pose. Ça s'allume. Ça fond. Ça tourne. Ça cogne. Et ça brille."),
 ('F', 'B', '(warm, direct, confident)', "Et le tien ? Mille euros, tout compris."),
 ('E', 'C', '(friendly, curious, smiling)', "C'est quoi, ton métier ?"),
 ('P', 'C', '(playful, teasing, smiling, clear pauses)', "Devine le prix. Allez, devine combien ça coûte.")]
''', S, flags=re.S)
exec(S)
