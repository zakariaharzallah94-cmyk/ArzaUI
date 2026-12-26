"""Voix de la pub « Tape le nom de ta boîte » (VoxCPM2 en local, gratuit). Même méthode que voix-suivant.py. Usage : voix.py [blocs…]"""
import re
S = open('/home/user/ArzaUI/pub-message/voix-suivant.py').read()
S = S.replace('arza-suivant/', 'arza-marteau/')
S = re.sub(r"BLOCS = \[.*?\]\n", '''BLOCS = [
 ('B0', 'B', '(calm, intriguing, natural, close to the mic)', "Rien n'est filmé, ici."),
 ('B1', 'B', '(punchy, natural, energetic, talking to a friend)', "Tape le nom de ta boîte. Tes clients, ils voient quoi ?"),
 ('B2', 'B', '(amused, dry, natural)', "Un concurrent. Deux concurrents. Et toi… Aïe !"),
 ('B3', 'B', '(confident, warm, natural)', "Bouge pas, on te refait ton site. Et voilà. Là, on t'appelle."),
 ('B6', 'B', '(punchy, natural, energetic, talking to a friend)', "Vas-y, tape le nom de ta boîte ! Tes clients, ils voient quoi ?"),
 ('B7', 'B', '(confident, playful, natural, fast)', "Bouge pas, on te refait ton site. Et voilà ! Là, ça donne envie."),
 ('B9', 'B', '(confident, playful, natural, fast)', "Bouge pas, on te fait un vrai site. Et voilà ! Devine combien ça coûte."),
 ('B8', 'B', '(amused, dry, fast)', "Un concurrent, un autre concurrent, et toi… Aïe !"),
 ('B4', 'B', '(energetic, fast, proud)', "Cinq pages, dix fiches produits, ton nom de domaine : mille euros, tout compris."),
 ('B5', 'B', '(very energetic, smiling)', "Allez, écris-moi ton métier !")]
''', S, flags=re.S)
exec(S)
