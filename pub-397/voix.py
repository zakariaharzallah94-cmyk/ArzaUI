"""Voix de la pub « Ton site, il s'ouvre encore ? » (VoxCPM2 en local, gratuit) : lui (B) raconte, une cliente (C) passe au suivant. Prises dans /home/user/voix/cache/arza-397/. Usage : voix.py [blocs…]
Retouches des prises retenues : H-1 = H2-7 sans le « Et » (ffmpeg -ss 0.195), C-1 = C-21 coupée à 2,35 s."""
import re
S = open('/home/user/ArzaUI/pub-message/voix-suivant.py').read().replace('arza-suivant/', 'arza-397/')
S = re.sub(r"BLOCS = \[.*?\]\n", '''BLOCS = [
 ('H2', 'B', '(direct, intrigued, natural)', "Et ton site ? Il s'ouvre encore ?"),
 ('N', 'B', '(quick, natural, storytelling, serious)', "On a ouvert trois cent quatre-vingt-dix-sept sites d'artisans. Vingt-huit n'existent plus."),
 ('C', 'C', '(slightly annoyed, talking to herself, natural)', "Ah, ça marche pas. Bon, j'en prends un autre."),
 ('T', 'B', '(teasing, natural, clear pauses)', "Et toi ? T'es même pas au courant. Allez, on le rallume."),
 ('S3', 'B', '(energetic, proud, punchy, clear pauses)', "Avec ton nom, tes chantiers, et ton numéro en gros."),
 ('P', 'B', '(warm, direct, confident)', "Mille euros, tout compris."),
 ('M', 'B', '(friendly, quick, smiling, clear pauses)', "Couvreur ? Maçon ? Menuisier ? Écris-moi ton métier.")]
''', S, flags=re.S)
S = S.replace(".replace('3 s', 'trois s')", ".replace('3 s', 'trois s').replace('397', 'trois cent quatre vingt dix sept').replace('28', 'vingt huit')")
exec(S)
