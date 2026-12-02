"""Le gardien du phare (version 3D Blender) : 35 plans (mouvement de caméra, effets du montage, texte dit).

Utilisé par gen-prompts (génération des images clés) et par montage.py (animation + montage).
Chaque prompt d'image contient le STYLE mot pour mot (règle de l'utilisateur) et la fiche perso fixe.
"""

STYLE = (
    "Nostalgic hand-drawn 2D animation inspired by classic 1940s–1950s fairy-tale films and traditional Japanese "
    "animation. Delicate pencil outlines, hand-painted watercolor backgrounds, soft film grain, warm faded colors, "
    "expressive characters, poetic atmosphere, fluid animation, vertical 9:16."
)
NO_TEXT = "Wordless image without any lettering."

# Fiche perso fixe (étape 3) : réutilisée mot pour mot dans chaque prompt.
ELIAS = (
    "Elias, an old lighthouse keeper in his late seventies, small and slightly hunched, kind round face with deep "
    "wrinkles, short white beard, bushy white eyebrows, pale blue eyes, rosy cheeks, faded navy flat cap, navy blue "
    "cable-knit fisherman sweater, dark brown trousers, old brown leather boots"
)
JULES = (
    "Jules, his son, a slim young man around thirty, tousled dark brown hair, gentle brown eyes, light stubble, "
    "cream wool sweater, a long hand-knitted bright red scarf, dark blue work trousers, black boots"
)
JULES20 = (
    "Jules at twenty, a slim young man with tousled dark brown hair, gentle brown eyes, clean-shaven, cream wool "
    "sweater, a long hand-knitted bright red scarf"
)
ELIAS60 = (
    "Elias at sixty, sturdy, short grey beard, faded navy flat cap, navy blue cable-knit fisherman sweater"
)
PHARE = (
    "a tall white stone lighthouse with two faded red bands and a brass lantern room, on a rocky islet at the edge "
    "of a small fishing village"
)

SHEET_PROMPT = (
    "Character model sheet on plain warm cream paper: two characters standing side by side, full body, front view, "
    f"calm friendly poses, same scale, generous space around them. Left: {ELIAS}. Right: {JULES}. {STYLE} {NO_TEXT}"
)

# move : in / out (zoom), l / r (panoramique vers la gauche / droite), up / down (vertical), still
# fx   : flame, beam, rain, lightning, mist, waves, sepia, darken, steam, glow
# refs : 'sheet' = fiche perso branchée en référence, 'phare' = plan 2 (décor du phare)
SHOTS = [
    # Acte 1 — Le rituel
    dict(n=1, refs=['sheet'], move='in', fx=['flame'], vo="Chaque nuit, il allume ce phare…",
         p=f"Extreme close-up at night: the wrinkled hand of {ELIAS} strikes a match, the small flame lights up his tired pale blue eye and bushy white eyebrow, warm orange glow against deep blue darkness"),
    dict(n=2, refs=[], move='up', fx=['beam', 'waves'], vo="…pour un bateau | qui ne viendra jamais.",
         p=f"Wide shot at dusk: {PHARE}, its lantern lighting up with a warm golden glow against a violet and peach sky, calm sea, first stars"),
    dict(n=3, refs=['phare'], move='in', fx=['glow', 'mist'], vo="",
         p="Close-up inside the lantern room at night: a large brass Fresnel lens glowing gold, a soft beam of light streaming out through drifting mist"),
    dict(n=4, refs=['phare'], move='r', fx=['beam', 'waves', 'mist'], vo="",
         p="Wide shot at night: a dark misty sea under a deep blue sky, a single pale beam of light from a lighthouse sweeping across empty water, no boats anywhere"),
    # Acte 2 — Le vieil homme
    dict(n=5, refs=['sheet'], move='up', fx=['flame'], vo="Ça fait dix ans | que je le regarde monter | ces cent douze marches.",
         p=f"Low-angle shot inside the lighthouse: a narrow white spiral staircase seen from below, {ELIAS} slowly climbing while holding an oil lantern, warm light on the curved walls"),
    dict(n=6, refs=['sheet'], move='up', fx=['flame'], vo="",
         p=f"Close-up on the old brown leather boots and dark brown trousers of {ELIAS} climbing worn stone steps, warm lantern light"),
    dict(n=7, refs=[], move='in', fx=[], vo="Neuf heures pile. Jamais une minute de retard.",
         p="Close-up: an old round brass wall clock with a plain face and simple tick marks, its hands pointing to nine o'clock, on a whitewashed wall beside a ship's barometer, warm lamplight"),
    dict(n=8, refs=['sheet'], move='l', fx=[], vo="",
         p=f"Medium shot in the lantern room at night: {ELIAS} wipes the window glass with a cloth and gazes at the horizon, his face lit by the warm lamp, the night sea beyond the glass"),
    dict(n=9, refs=['sheet'], move='in', fx=[], vo="Il attend son fils, Jules.",
         p=f"Close-up of an old yellowed photograph pinned to a wooden wall: {JULES20} standing in a small blue rowboat, smiling, his red scarf blowing in the wind, the photograph is faded sepia except the red scarf"),
    dict(n=10, refs=['sheet'], move='r', fx=['sepia', 'waves'], vo="Jules est parti en mer un matin d'orage…",
         p=f"Memory scene in soft sepia tones: {JULES20} pushes a small wooden rowboat into the waves at dawn under a stormy sky, his long red scarf flying in the wind"),
    dict(n=11, refs=['sheet'], move='in', fx=['sepia'], vo="",
         p=f"Memory scene in soft sepia tones: {ELIAS60} stands on a stone quay waving goodbye, wind in his sweater, a worried smile"),
    dict(n=12, refs=[], move='out', fx=['sepia', 'mist', 'waves'], vo="…et pour lui, il n'est jamais revenu.",
         p="Memory scene in soft sepia tones: a tiny rowboat with one small red dot of a scarf disappearing into thick grey mist on a calm sea"),
    # Acte 3 — Le village
    dict(n=13, refs=['phare'], move='l', fx=['waves'], vo="Au village, on dit qu'il est fou.",
         p=f"Wide shot in the early morning: a small fishing village of white houses with blue shutters and red roofs at the foot of {PHARE}, boats in the harbor, soft pink sky"),
    dict(n=14, refs=[], move='in', fx=[], vo="",
         p="Medium shot: two elderly village women whispering behind a lace curtain at a window, glancing down toward the harbor, gossiping expressions"),
    dict(n=15, refs=['sheet'], move='down', fx=[], vo="Chaque matin, il descend au port…",
         p=f"Wide shot: {ELIAS} walking slowly down a cobbled path toward the harbor in the morning, seagulls overhead, fishing nets drying"),
    dict(n=16, refs=['sheet'], move='in', fx=[], vo="…et il demande | si quelqu'un a vu Jules.",
         p=f"Medium shot on the harbor: {ELIAS} shows an old photograph to a weathered fisherman mending nets"),
    dict(n=17, refs=[], move='in', fx=[], vo="Personne n'ose répondre.",
         p="Close-up: a weathered old fisherman with a grey beard lowers his eyes sadly and stays silent, holding a fishing net"),
    dict(n=18, refs=['sheet'], move='up', fx=['waves'], vo="",
         p=f"Wide shot: {ELIAS} walking back up the hill path alone toward the lighthouse, small hunched silhouette, seagulls in a pale sky"),
    # Acte 4 — La tempête
    dict(n=19, refs=['phare'], move='in', fx=['rain', 'lightning', 'waves'], vo="Une nuit, la tempête a tout éteint.",
         p=f"Wide shot at night during a violent storm: a huge wave crashes against {PHARE}, wind and rain, dark green-blue sea, lightning in the clouds"),
    dict(n=20, refs=['phare'], move='in', fx=['rain', 'darken'], vo="",
         p="Close-up: the lighthouse lamp going dark, the brass lens in shadow, rain streaming down the lantern room glass, deep blue darkness"),
    dict(n=21, refs=['sheet'], move='l', fx=['rain', 'lightning'], vo="Ses mains tremblaient.",
         p=f"Medium shot in the dark lantern room lit by a flash of lightning: {ELIAS} searches his pockets in panic, rain on the windows"),
    dict(n=22, refs=['sheet'], move='in', fx=[], vo="Il ne se souvenait plus | comment on fait.",
         p=f"Close-up: the trembling old hands of {ELIAS} failing to strike a match against a matchbox, broken matches on the wooden floor, dim blue light"),
    dict(n=23, refs=['sheet'], move='in', fx=[], vo="Alors j'ai pris sa main…",
         p="Close-up: a younger hand with a red knitted scarf wrapped around the wrist gently rests on an old trembling hand holding a match, dim blue light"),
    dict(n=24, refs=['sheet'], move='in', fx=['flame'], vo="…et on a rallumé la lumière.",
         p="Close-up: two hands, one old and one young with a red knitted scarf at the wrist, strike a match together, the flame bursting into warm golden light"),
    dict(n=25, refs=['phare'], move='out', fx=['beam', 'rain', 'waves'], vo="",
         p=f"Wide shot: the beam of {PHARE} shining powerfully again through the storm and rain, golden light cutting the darkness"),
    dict(n=26, refs=['phare'], move='r', fx=['beam', 'rain', 'waves'], vo="Cette nuit-là, une barque est rentrée au port.",
         p="Wide shot: far away on stormy waves, a small fishing boat with a glowing lantern turns toward a lighthouse beam"),
    # Acte 5 — Le twist
    dict(n=27, refs=['sheet'], move='in', fx=[], vo="Il m'a regardé…",
         p=f"Medium shot in the lantern room after the storm: {ELIAS} turns toward a young man seen from behind, the young man's long red scarf visible, warm lamplight"),
    dict(n=28, refs=['sheet'], move='in', fx=[], vo="…comme chaque soir. Comme un inconnu.",
         p=f"Close-up on the face of {ELIAS}: his pale blue eyes polite and lost, looking at a stranger without recognition, warm lamplight"),
    dict(n=29, refs=['sheet'], move='in', fx=[], vo="Le bateau qu'il attend…",
         p=f"Close-up reveal of the face of {JULES}, warm lamplight, a sad tender smile"),
    dict(n=30, refs=['sheet'], move='r', fx=[], vo="…est rentré il y a dix ans.",
         p=f"Close-up: an old yellowed photograph of {JULES20} held up beside the red knitted scarf of the grown-up Jules, warm lamplight"),
    dict(n=31, refs=['sheet'], move='in', fx=[], vo="Jules… c'est moi.",
         p=f"Close-up: {JULES} smiles with tears in his eyes, warm lamplight"),
    dict(n=32, refs=['sheet', 'phare'], move='out', fx=['beam', 'waves'], vo="Chaque soir, il m'oublie.",
         p=f"Wide shot at night: the small silhouettes of {ELIAS} and {JULES} standing side by side on the lighthouse balcony, the beam turning over a calm sea under the stars"),
    dict(n=33, refs=['sheet'], move='up', fx=['flame'], vo="Alors chaque soir, je monte avec lui…",
         p=f"Medium shot: the next evening, {ELIAS} and {JULES} climbing the spiral staircase arm in arm, Jules holding the oil lantern, warm light"),
    dict(n=34, refs=[], move='in', fx=['steam', 'flame'], vo="…et on allume la lumière ensemble.",
         p="Close-up: two steaming cups of tea on the windowsill of a lantern room next to a glowing oil lantern, the night sea beyond the glass"),
    dict(n=35, refs=['phare'], move='out', fx=['beam', 'waves'], vo="Pour tous ceux | qui ne sont pas encore rentrés.",
         p=f"Wide final shot: {PHARE} under a starry sky, its beam sweeping a calm sea, several small fishing boats with lanterns coming home to the harbor"),
]

assert len(SHOTS) == 35 and [s['n'] for s in SHOTS] == list(range(1, 36))


def prompt(shot: dict) -> str:
    """Prompt complet d'un plan : action + style mot pour mot + sans texte (+ consigne de référence)."""
    ref = ""
    if 'sheet' in shot['refs']:
        ref = " Keep the exact character designs, faces, clothes and colors of the reference model sheet."
    if 'phare' in shot['refs']:
        ref += " Keep the same lighthouse and village design as the reference image."
    return f"{shot['p']}.{ref} {STYLE} {NO_TEXT}"


VOICE_TEXT = " ".join(s['vo'].replace(" | ", " ") for s in SHOTS if s['vo']).replace("… …", "… ").replace("  ", " ")

if __name__ == "__main__":
    import json
    import sys
    if len(sys.argv) > 1 and sys.argv[1] == "voice":
        print(VOICE_TEXT)
    else:
        print(json.dumps([{"n": s["n"], "prompt": prompt(s)} for s in SHOTS], ensure_ascii=False, indent=1))
