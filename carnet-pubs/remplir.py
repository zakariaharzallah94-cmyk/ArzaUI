"""python3 remplir.py   → écrit les pubs dans index.html (dates, légendes, commentaires). Les vidéos et couvertures sont dans v/ (jamais dans git)."""
import json, re
J = [
 dict(id='nom', d='2026-12-27', h='20 h', t='Tape le nom de ta boîte', p='Un marteau cloue la question sur le mur d’un atelier. La vieille planche tombe, le nouveau site apparaît sous le rabot.', l='Tape le nom de ta boîte. Tes clients, ils voient quoi ? Site complet à 1 000 € tout compris, écris-moi ton métier.', k='#artisan #commercant #siteinternet #artisanat #petiteentreprise', c='Alors, ça donne quoi quand tu tapes le nom de ta boîte ? Dis-moi ton métier, ici ou en message.'),
 dict(id='vitrine', d='2026-12-29', h='18 h 30', t='La seule vitrine éteinte de la rue', p='18 h, il pleut, toute la rue est allumée sauf une boutique. Un doigt remonte quatre interrupteurs : ton nom, tes photos, tes prix, ton numéro. Tout se rallume.', l='18 h, toute la rue est allumée. Sauf toi, sur internet. Site à 1 000 € tout compris : écris-moi ton métier.', k='#artisan #commercant #siteinternet #petitcommerce #entrepreneur', c='C’est quoi ton métier ? Écris-le ici ou en message, je te dis ce que je mettrais dans ta vitrine.'),
 dict(id='cogne', d='2027-01-02', h='18 h 30', t='C’est un site. Cogne.', p='Un gant de boxe tape dans un téléphone, et le sac sort de l’écran. Ensuite la fumée, le carrelage et la lumière débordent dans la pièce.', l='C’est un site. Vas-y, cogne. Le tien ? 1 000 € tout compris. C’est quoi ton métier ?', k='#siteinternet #artisan #commercant #motiondesign #entrepreneur', c='Écris ton métier ici, je te dis ce qui pourrait sortir de l’écran.'),
 dict(id='ardoise', d='2027-01-05', h='18 h 30', t='Et l’ardoise ?', p='Un vrai toit, sans ardoises. Elles claquent une par une : 5 pages, 10 fiches, les textes, les images, ton adresse, un an d’hébergement. Puis tout le toit se retourne et devient le site.', l='Voilà un site de couvreur à 1 000 €. T’as quoi pour ce prix ? Tout ce qui est écrit sur les ardoises. Et toi, c’est quoi ton métier ?', k='#couvreur #artisan #batiment #siteinternet #toiture', c='T’es pas couvreur ? Écris ton métier ici, je te dis ce que je mettrais sur ton site.'),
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
