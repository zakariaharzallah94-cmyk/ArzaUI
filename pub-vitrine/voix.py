"""Voix de la pub « La vitrine éteinte » (VoxCPM2 en local, gratuit). Même méthode que voix-suivant.py. Usage : voix.py [blocs…]"""
import re
S = open('/home/user/ArzaUI/pub-message/voix-suivant.py').read()
S = S.replace('arza-suivant/', 'arza-vitrine/')
S = re.sub(r"BLOCS = \[.*?\]\n", '''BLOCS = [
 ('V1', 'B', '(natural, direct, a little provocative, talking to a friend)', "T'es la seule vitrine éteinte de la rue."),
 ('V2', 'B', '(energetic, playful, natural)', "Allez, on rallume !"),
 ('V3', 'B', '(punchy, confident, short sentences with pauses)', "Ton nom. Tes photos. Tes prix. Ton numéro."),
 ('V4', 'B', '(satisfied, smiling, natural)', "Là, on te voit."),
 ('V45', 'B', '(satisfied, smiling, warm, natural)', "Là, on te voit. Ton site, c'est ta vitrine allumée !"),
 ('V3b', 'B', '(punchy, confident, counting on fingers, short pause after each)', "Ton nom ! Tes photos ! Tes prix ! Ton numéro !"),
 ('V1b', 'B', '(natural, direct, a little provocative, talking to a friend)', "Sur internet, t'es la seule vitrine éteinte de la rue."),
 ('V1c', 'B', '(natural, direct, provocative, talking to a friend, short pause after internet)', "Sur internet... t'es la vitrine éteinte."),
 ('V7b', 'B', '(very energetic, smiling, clear articulation)', "Allez ! Écris-moi ton métier !"),
 ('V5', 'B', '(warm, confident, natural)', "Ton site, c'est ta vitrine allumée."),
 ('V6', 'B', '(proud, energetic, fast)', "Mille euros, tout compris."),
 ('V7', 'B', '(very energetic, smiling)', "Allez, écris-moi ton métier !")]
''', S, flags=re.S)
exec(S)
