"""Voix de la pub « 4 tests » (VoxCPM2 en local, gratuit) : celui qui teste (B), l'artisan qui répond (A). Prises dans /home/user/voix/cache/arza-quatre/. Usage : voix.py [blocs…]"""
import re
S = open('/home/user/ArzaUI/pub-message/voix-suivant.py').read()
S = S.replace('arza-suivant/', 'arza-quatre/').replace("'C': FEMME}", "'C': FEMME, 'A': '/home/user/voix/ref2.wav'}")
S = re.sub(r"BLOCS = \[.*?\]\n", '''BLOCS = [
 ('H', 'B', '(energetic, direct, challenging a friend, natural)', "Prends ton téléphone. On teste ton site."),
 ('T1', 'B', '(quick, lively, natural, like a coach)', "Test numéro un. Tape le nom de ta boîte. Tu sors ?"),
 ('R1', 'A', '(embarrassed, natural, short)', "Euh... nan."),
 ('T2', 'B', '(quick, lively, natural, like a coach)', "Deux. Ouvre-le. Tu dois zoomer ?"),
 ('R2', 'A', '(admitting it, embarrassed, natural)', "Ah ouais, un peu."),
 ('T3', 'B', '(quick, lively, natural, like a coach)', "Trois. Regarde l'adresse. Y a écrit : non sécurisé ?"),
 ('R3', 'A', '(worried, surprised, natural)', "Ah... c'est grave ?"),
 ('T4', 'B', '(quick, lively, natural, like a coach)', "Quatre. Appuie sur ton numéro. Ça sonne ?"),
 ('R4', 'A', '(disappointed, flat, natural)', "Rien du tout."),
 ('S1', 'B', '(warm, amused, natural)', "Quatre sur quatre ? Touche à rien."),
 ('S2', 'B', '(confident, warm, direct)', "Sinon, un site neuf, c'est mille euros, tout compris."),
 ('E', 'B', '(friendly, energetic, smiling, clear)', "Ton métier, et ton score sur quatre, en commentaire.")]
''', S, flags=re.S)
exec(S)
