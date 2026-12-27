"""python3 remplir.py   → écrit les pubs dans index.html (dates, légendes, commentaires). Les vidéos et couvertures sont dans v/ (jamais dans git)."""
import json, re
J = [
 dict(id='nom', d='2026-12-27', h='20 h', t='Tape le nom de ta boîte', p='Un marteau cloue la question sur le mur d’un atelier. La vieille planche tombe, le nouveau site apparaît sous le rabot.', l='Tape le nom de ta boîte. Tes clients, ils voient quoi ? Site complet à 1 000 € tout compris, écris-moi ton métier.', k='#artisan #commercant #siteinternet #artisanat #petiteentreprise', c='Alors, ça donne quoi quand tu tapes le nom de ta boîte ? Dis-moi ton métier, ici ou en message.'),
 dict(id='vitrine', d='2026-12-29', h='18 h 30', t='La seule vitrine éteinte de la rue', p='18 h, il pleut, toute la rue est allumée sauf une boutique. On remonte le disjoncteur, l’enseigne s’allume au nom du client.', l='18 h, toute la rue est allumée. Sauf toi, sur internet. Site à 1 000 € tout compris : écris-moi ton métier.', k='#artisan #commercant #siteinternet #petitcommerce #entrepreneur', c='C’est quoi ton métier ? Écris-le ici ou en message, je te dis ce que je mettrais dans ta vitrine.'),
]
R = [
 dict(t='Devine le prix de ce site', p='27 secondes, sans voix, bruitages seuls. Le chocolat devient le cadran d’une montre. À garder pour un jour sans idée.', l='Tu aurais dit combien ? #siteinternet #webdesign #luxe #entrepreneur #3d'),
 dict(t='Devine le métier', p='38 secondes, sans voix. Elle montre dix sites dans leur version d’avant : à refaire avec les quatorze avant de la poster.', l=''),
 dict(t='786, le restaurant d’Ormesson', p='Pub du client, à poster sur son compte à lui.', l='T’es dans le 94 ? Tu prends lequel ? Ton numéro en commentaire. #bonneadresse #94 #ormessonsurmarne #fastfood #valdemarne'),
 dict(t='Aplomb, « Le prix rayé »', p='Bloquée : les vrais devis ne partent pas tant que la carte bancaire n’est pas ajoutée chez Vercel.', l='T’as déjà baissé ton prix avant même que le client réponde ? Aplomb : 14 jours gratuits, sans carte bancaire. #artisan #carreleur #batiment #devis #autoentrepreneur'),
]
s = open('index.html').read()
for n, v in (('JOURS', J), ('RESERVE', R)): s = re.sub(r'/\*%s\*/.*?/\*FIN\*/' % n, lambda m: '/*%s*/%s/*FIN*/' % (n, json.dumps(v, ensure_ascii=False)), s, flags=re.S)
open('index.html', 'w').write(s); print(len(J), len(R))
