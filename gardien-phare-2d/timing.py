#!/usr/bin/env python3
"""Calage sur la voix : voix.wav -> timing.json (début/fin de chaque plan, groupes de sous-titres).

La voix est transcrite mot à mot (faster-whisper), puis recalée sur le texte du script (shots.py) : chaque plan
qui porte une phrase commence sur son premier mot ; les plans muets (inserts) se partagent le temps de la phrase
précédente. Les sous-titres vont par 2 à 4 mots et coupent sur la ponctuation.

Usage : python3 timing.py voix.wav [--offset 0.08]
  --offset : la voix démarre à cet instant dans la vidéo (le son est décalé d'autant par son.py).
"""
import argparse
import difflib
import json
import os
import re
import unicodedata

import shots as S

ROOT = os.path.dirname(os.path.abspath(__file__))
TAIL = 1.3  # le dernier plan reste à l'écran après le dernier mot (fondu au noir compris)


def norm(w):
    w = unicodedata.normalize('NFD', w.lower())
    w = ''.join(c for c in w if unicodedata.category(c) != 'Mn')
    return re.sub(r"[^a-z0-9']", '', w)


def script_words():
    """Mots du script, avec le plan auquel appartient chaque mot."""
    out = []
    for s in S.SHOTS:
        for w in s['vo'].split():
            if w == '|':  # coupure de sous-titre imposée après le mot précédent
                out[-1]['cut'] = True
                continue
            out.append({'w': w, 'shot': s['n']})
    return out


def transcribe(path):
    from faster_whisper import WhisperModel
    import soundfile as sf
    from scipy import signal
    y, sr = sf.read(path, always_2d=True)
    audio = signal.resample_poly(y.mean(axis=1), 16000, sr).astype('float32')  # tableau : pas de décodage PyAV
    model = WhisperModel('small', device='cpu', compute_type='int8', cpu_threads=4)
    segs, _ = model.transcribe(audio, language='fr', word_timestamps=True, vad_filter=False,
                               initial_prompt="Le gardien du phare. Jules. Cent douze marches.")
    words = []
    for seg in segs:
        for w in seg.words or []:
            words.append({'w': w.word.strip(), 's': w.start, 'e': w.end})
    return words


def align(script, heard):
    a = [norm(x['w']) for x in script]
    b = [norm(x['w']) for x in heard]
    sm = difflib.SequenceMatcher(a=a, b=b, autojunk=False)
    times = [None] * len(script)
    for blk in sm.get_matching_blocks():
        for k in range(blk.size):
            times[blk.a + k] = (heard[blk.b + k]['s'], heard[blk.b + k]['e'])
    # mots non reconnus : interpolés entre leurs voisins
    known = [i for i, t in enumerate(times) if t]
    for i in range(len(times)):
        if times[i] is None:
            prev = max([k for k in known if k < i], default=None)
            nxt = min([k for k in known if k > i], default=None)
            if prev is None:
                times[i] = (max(times[nxt][0] - 0.3, 0), times[nxt][0])
            elif nxt is None:
                times[i] = (times[prev][1], times[prev][1] + 0.3)
            else:
                span = (times[nxt][0] - times[prev][1]) / (nxt - prev)
                s0 = times[prev][1] + span * (i - prev - 1)
                times[i] = (s0, s0 + span)
    matched = sum(1 for t in known)
    return times, matched / max(len(script), 1)


def build(voice_path, offset):
    script = script_words()
    heard = transcribe(voice_path)
    times, ratio = align(script, heard)
    times = [(s + offset, e + offset) for s, e in times]
    end_voice = times[-1][1]
    duration = round(end_voice + TAIL, 3)
    # ---- plans : chaque plan parlé commence sur son 1er mot ; les plans muets se partagent le temps
    first_word = {}
    for i, w in enumerate(script):
        first_word.setdefault(w['shot'], i)
    starts = {}
    for s in S.SHOTS:
        if s['n'] in first_word:
            starts[s['n']] = max(times[first_word[s['n']]][0] - 0.10, 0.0)
    starts[1] = 0.0
    groups, cur = [], []
    for s in S.SHOTS:
        if s['n'] in starts and cur:
            groups.append(cur)
            cur = []
        cur.append(s['n'])
    groups.append(cur)
    spans = {}
    for gi, g in enumerate(groups):
        g0 = starts[g[0]]
        g1 = starts[groups[gi + 1][0]] if gi + 1 < len(groups) else duration
        weights = [1.25] + [1.0] * (len(g) - 1)
        tot = sum(weights)
        t = g0
        for n, wgt in zip(g, weights):
            d = (g1 - g0) * wgt / tot
            spans[n] = [round(t, 3), round(t + d, 3)]
            t += d
    shot_spans = [spans[s['n']] for s in S.SHOTS]
    # aucun plan < 1,0 s : on pousse les coupes (passe avant) puis on les ramène avant la fin (passe arrière)
    MIN = 1.0
    st = [a for a, _ in shot_spans] + [duration]
    for _ in range(3):
        for i in range(1, len(st) - 1):
            st[i] = max(st[i], st[i - 1] + MIN)
        for i in range(len(st) - 2, 0, -1):
            st[i] = min(st[i], st[i + 1] - MIN)
    shot_spans = [[st[i], st[i + 1]] for i in range(len(st) - 1)]
    shot_spans = [[round(a, 3), round(b, 3)] for a, b in shot_spans]
    # ---- sous-titres : phrase par phrase (coupe sur la ponctuation), morceaux équilibrés de ~22 caractères,
    # jamais un mot seul en fin de phrase, jamais un petit mot (le, de, qui…) en fin de morceau
    WEAK = {'le', 'la', 'les', 'un', 'une', 'de', 'du', 'des', 'ce', 'ces', 'qui', 'que', 'en', 'à', 'au', 'et',
            'son', 'sa', 'ses', 'il', 'je', 'on', 'pour', 'si', 'comme', 'ne', "n'", 'a', 'est', 'cent', "qu'il", 'y',
            "j'ai", 'tous'}
    subs = []
    phrases, cur = [], []
    for i, w in enumerate(script):
        cur.append(i)
        if w['w'][-1] in ',.…?!' or w.get('cut') or i + 1 == len(script):
            phrases.append(cur)
            cur = []
    for ph in phrases:
        words = [script[i]['w'] for i in ph]
        total = len(' '.join(words))
        k = max(1, -(-(total - 4) // 22))
        target = total / k
        chunk, length = [], 0
        for j, i in enumerate(ph):
            chunk.append(i)
            length += len(script[i]['w']) + 1
            rest = len(' '.join(words[j + 1:]))
            weak = norm(script[i]['w']) in WEAK
            if j + 1 < len(ph) and length >= target * 0.75 and not weak and rest >= 9:
                subs.append(chunk)
                chunk, length = [], 0
        if chunk:
            subs.append(chunk)
    groups_out = []
    for chunk in subs:
        text = ' '.join(script[i]['w'] for i in chunk)
        text = re.sub(r'[,.]+$', '', text).lstrip('…')
        groups_out.append({'t': text, 's': round(times[chunk[0]][0], 3), 'i': chunk})
    subs = groups_out
    for k, g in enumerate(subs):
        last = times[g['i'][-1]][1]
        nxt = subs[k + 1]['s'] if k + 1 < len(subs) else duration - 0.9
        g['e'] = round(min(nxt, last + 0.45) if nxt - last > 0.7 else nxt, 3)
        del g['i']
    out = {'duration': duration, 'offset': offset, 'match': round(ratio, 3), 'shots': shot_spans, 'groups': subs}
    lens = [round(b - a, 2) for a, b in shot_spans]
    print(f'durée {duration:.2f} s ; mots reconnus {ratio:.0%} ; plans de {min(lens)} à {max(lens)} s ;'
          f' {len(subs)} sous-titres')
    for s, (a, b) in zip(S.SHOTS, shot_spans):
        if b - a < 1.0 or b - a > 3.3:
            print(f'  ! plan {s["n"]} : {b - a:.2f} s')
    return out


if __name__ == '__main__':
    ap = argparse.ArgumentParser()
    ap.add_argument('voice')
    ap.add_argument('--offset', type=float, default=0.08)
    args = ap.parse_args()
    res = build(args.voice, args.offset)
    json.dump(res, open(os.path.join(ROOT, 'timing.json'), 'w', encoding='utf-8'), ensure_ascii=False, indent=1)
    print('timing.json écrit')
