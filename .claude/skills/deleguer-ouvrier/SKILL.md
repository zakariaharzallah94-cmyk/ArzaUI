---
name: deleguer-ouvrier
description: Faire faire une tâche simple et bien définie par l'agent gratuit Hermes (modèles gratuits via FreeLLMAPI, sans clé) pour économiser les tokens de Claude — fichiers à créer, code répétitif, brouillons, traductions, résumés. Claude écrit la consigne, l'ouvrier exécute, Claude vérifie le résultat au moindre coût.
---

# Déléguer à l'ouvrier gratuit

Commande : `tools/ouvrier.sh -C <dossier> [-t secondes] "consigne précise"` — démarre FreeLLMAPI si besoin, essaie
`nemotron-3.5-lightning` puis `nemotron-3-ultra` puis `openrouter/free`, garde le journal complet dans `~/.hermes/ouvrier-logs/`
et n'affiche que la fin de la réponse + les fichiers modifiés (ne jamais recopier le journal entier : ça coûterait des tokens).

## À déléguer
- Créer ou modifier des fichiers selon un plan exact (page HTML, composant, script, données, renommages en série).
- Brouillons : textes de site, descriptions produit, scripts de vidéo, traductions, résumés d'un fichier.

## À garder pour Claude
- Décisions de design, code délicat (paiement, sécurité, données clients), tout ce qui part dehors (push, publication,
  e-mails, génération payante), tout ce qui touche à des secrets. Ne jamais donner de clé à l'ouvrier.

## Méthode
1. Consigne autonome : dossier, fichiers à toucher, résultat attendu, critère de fin (« puis vérifie que… »). Une tâche par appel.
2. Travailler dans un dossier à part (scratchpad ou `git worktree`) : l'ouvrier exécute des commandes sans demander.
3. Vérifier une fois, au moins cher : `git diff --stat`, compilation (`npx tsc --noEmit`), test ciblé ou capture Playwright.
4. Si c'est faux deux fois de suite, le faire soi-même.

Limites : modèles gratuits plus lents et moins fiables que Claude, environ 200 requêtes par heure sans clé (passerelle Kilo),
le gros modèle peut être en panne (HTTP 400) : le script passe alors au suivant.

Comparatif du 19/12 (même tâche vérifiée, Hermes) : Nemotron 3.5 Lightning juste en 25 s ; Nemotron 3 Ultra en panne (HTTP 400 chez Kilo) ;
Qwen 3.8 27B, Qwen 3.5 397B et gpt-oss-120b (OVH) bloqués par leur limite gratuite. Hermes reste l'agent libre le plus suivi
(274 k étoiles, devant OpenCode 234 k et Codex 139 k) : changer d'agent ne donnerait pas un meilleur modèle gratuit.
