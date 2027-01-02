#!/usr/bin/env python3
"""« Crash test » de rétention d'une vidéo ARZA : mesure ce qui fait décrocher sur TikTok et sort un rapport + un graphique.

Usage : python3 tools/audit-retention.py <video.mp4> [dossier-projet]
  (le dossier projet, s'il est donné, fournit src/voice.json et public/voice.wav : sous-titres, voix, phrase CTA)

Mesures (règles de CLAUDE.md + bonnes pratiques TikTok 2026) :
- accroche : 1re image non vide, 1er texte, 1re syllabe (cible : texte ≤ 3 frames, voix ≤ 5 frames) ;
- rythme : coupes détectées à l'image, plan le plus long, part des plans > 2 s ;
- « zones mortes » : ≥ 1,2 s sans coupe, sans changement de sous-titre et avec très peu de mouvement ;
- voix : plus long blanc pendant le récit (cible < 0,35 s) ; sous-titres : couverture, groupes trop brefs (< 10 frames) ;
- densité d'accroche : événements (coupes + sous-titres) dans les 3 premières secondes ;
- lumière : plan le plus sombre (sur téléphone en plein jour, < 60/255 = illisible) ;
- fin : durée de l'appel à l'action (cible ≤ 18 % de la vidéo) ; son : LUFS intégré (−14) et vrai pic.
Sortie : texte (note /100 + défauts) et PNG <video>-audit.png (mouvement, coupes, sous-titres, voix).
"""
import json
import os
import re
import subprocess
import sys

import numpy as np

FPS = 30
W, H = 72, 128


def run(cmd):
    return subprocess.run(cmd, capture_output=True, text=True)


def frames_gray(path):
    raw = subprocess.run(["ffmpeg", "-v", "error", "-i", path, "-vf", f"fps={FPS},scale={W}:{H},format=gray", "-f", "rawvideo", "-"], capture_output=True, check=True).stdout
    n = len(raw) // (W * H)
    return np.frombuffer(raw[: n * W * H], dtype=np.uint8).reshape(n, H, W).astype(np.float32)


def scene_cuts(path, thr=0.22):
    out = run(["ffmpeg", "-v", "info", "-i", path, "-vf", f"scale=320:568,select='gt(scene,{thr})',showinfo", "-an", "-f", "null", "-"]).stderr
    return [float(t) for t in re.findall(r"pts_time:([0-9.]+)", out)]


def loudness(path):
    out = run(["ffmpeg", "-i", path, "-af", "ebur128=peak=true", "-f", "null", "-"]).stderr
    i = re.findall(r"I:\s+(-?[0-9.]+) LUFS", out)
    tp = re.findall(r"Peak:\s+(-?[0-9.]+) dBFS", out)
    return (float(i[-1]) if i else None), (float(tp[-1]) if tp else None)


def voice_activity(wav):
    raw = subprocess.run(["ffmpeg", "-v", "error", "-i", wav, "-f", "f32le", "-ac", "1", "-ar", "16000", "-"], capture_output=True, check=True).stdout
    a = np.frombuffer(raw, dtype=np.float32)
    hop = 16000 // FPS
    n = len(a) // hop
    rms = np.sqrt(np.mean(a[: n * hop].reshape(n, hop) ** 2, axis=1) + 1e-12)
    db = 20 * np.log10(rms + 1e-9)
    return db > (np.max(db) - 38)


def main():
    video = sys.argv[1]
    proj = sys.argv[2] if len(sys.argv) > 2 else None
    issues, notes = [], []
    score = 100.0

    g = frames_gray(video)
    n = len(g)
    dur = n / FPS
    motion = np.concatenate([[0.0], np.mean(np.abs(np.diff(g, axis=0)), axis=(1, 2))])
    first_img = int(np.argmax(np.mean(g, axis=(1, 2)) > 12))
    cuts = scene_cuts(video)
    cut_f = sorted(set([0] + [round(t * FPS) for t in cuts]))
    shots = np.diff(cut_f + [n]) / FPS
    lufs, peak = loudness(video)

    chunks, voice, sentences, cta_from = [], None, {}, None
    if proj and os.path.exists(os.path.join(proj, "src/voice.json")):
        v = json.load(open(os.path.join(proj, "src/voice.json")))
        chunks = v.get("chunks", [])
        sentences = v.get("sentences", {})
        cta = [c for c in chunks if c.get("kind") == "cta"]
        cta_from = cta[0]["from"] if cta else None
        if os.path.exists(os.path.join(proj, "public/voice.wav")):
            voice = voice_activity(os.path.join(proj, "public/voice.wav"))

    # --- Accroche -------------------------------------------------------------------------------------------
    first_txt = chunks[0]["from"] if chunks else None
    first_voice = int(np.argmax(voice)) if voice is not None and voice.any() else None
    notes.append(f"1re image visible : frame {first_img} ; 1er sous-titre : frame {first_txt} ; 1re syllabe : frame {first_voice}")
    if first_img > 2:
        issues.append(f"écran noir/vide au début ({first_img} frames)")
        score -= 8
    if first_txt is not None and first_txt > 3:
        issues.append(f"texte trop tard (frame {first_txt}, cible ≤ 3)")
        score -= 5
    if first_voice is not None and first_voice > 6:
        issues.append(f"voix trop tardive (frame {first_voice}, cible ≤ 5)")
        score -= 5
    hook_events = len([c for c in cut_f if 0 < c < 90]) + len([c for c in chunks if 0 < c["from"] < 90])
    notes.append(f"événements dans les 3 premières secondes (coupes + sous-titres) : {hook_events}")
    if hook_events < 4:
        issues.append(f"accroche peu dense : {hook_events} événements dans les 3 premières secondes (cible ≥ 4)")
        score -= 6

    # --- Rythme ---------------------------------------------------------------------------------------------
    long_shots = [(cut_f[i] / FPS, s) for i, s in enumerate(shots) if s > 2.0]
    notes.append(f"{len(cut_f)} plans détectés, durée moyenne {np.mean(shots):.2f} s, le plus long {np.max(shots):.2f} s")
    story_end = cta_from if cta_from is not None else n
    long_story = [(t, s) for t, s in long_shots if t * FPS < story_end - 10]
    if long_story:
        issues.append("plans > 2 s pendant le récit : " + ", ".join(f"{t:.1f} s ({s:.1f} s)" for t, s in long_story))
        score -= min(12, 4 * len(long_story))

    # --- Lumière : sur un téléphone en plein jour, un plan sombre se lit mal (jour ≈ 100–120/255) ----------------
    lum = np.mean(g, axis=(1, 2))
    bounds = cut_f + [n]
    shot_lum = [(bounds[i] / FPS, float(np.mean(lum[bounds[i]: max(bounds[i + 1], bounds[i] + 1)]))) for i in range(len(cut_f))]
    darkest = min(shot_lum, key=lambda x: x[1])
    notes.append(f"luminosité : plan le plus sombre à {darkest[0]:.1f} s ({darkest[1]:.0f}/255 ; un plan de jour ≈ 100–120)")
    too_dark = [(t, l) for t, l in shot_lum if l < 60 and t * FPS < story_end]
    if too_dark:
        issues.append("plans trop sombres pour un téléphone en plein jour (< 60/255) : " + ", ".join(f"{t:.1f} s ({l:.0f})" for t, l in too_dark))
        score -= min(6, 3 * len(too_dark))

    # --- Zones mortes (pas de coupe, pas de nouveau sous-titre, peu de mouvement) -------------------------------
    events = np.zeros(n, bool)
    for c in cut_f:
        events[min(c, n - 1)] = True
    for c in chunks:
        if c["from"] < n:
            events[c["from"]] = True
    calm = motion < max(0.6, np.percentile(motion, 30))
    dead, start = [], None
    for f in range(n):
        quiet = calm[f] and not events[f]
        if quiet and start is None:
            start = f
        if (not quiet or f == n - 1) and start is not None:
            if f - start >= 36 and start < story_end:
                dead.append((start / FPS, (f - start) / FPS))
            start = None
    if dead:
        issues.append("zones mortes (≥ 1,2 s quasi immobiles, sans coupe ni texte) : " + ", ".join(f"{t:.1f} s ({d:.1f} s)" for t, d in dead))
        score -= min(15, 5 * len(dead))

    # --- Voix et sous-titres ----------------------------------------------------------------------------------
    if voice is not None:
        speak = voice[: story_end] if story_end else voice
        gaps, run_len = [], 0
        on = np.argmax(speak) if speak.any() else 0
        for f in range(on, len(speak)):
            if not speak[f]:
                run_len += 1
            else:
                if run_len:
                    gaps.append((f - run_len, run_len))
                run_len = 0
        big = [(a / FPS, l / FPS) for a, l in gaps if l > 10]
        notes.append(f"plus long blanc de voix pendant le récit : {max([l for _, l in gaps], default=0) / FPS:.2f} s")
        if big:
            issues.append("blancs de voix > 0,33 s : " + ", ".join(f"{t:.1f} s ({l:.2f} s)" for t, l in big))
            score -= min(10, 3 * len(big))
    if chunks:
        cov = np.zeros(n, bool)
        for c in chunks:
            cov[c["from"]: min(c["to"], n)] = True
        notes.append(f"sous-titres à l'écran : {100 * cov.mean():.0f} % du temps ; {len(chunks)} groupes")
        brief = [c for c in chunks if c.get("kind") == "word" and c["to"] - c["from"] < 10]
        if brief:
            issues.append("sous-titres trop brefs (< 10 frames) : " + ", ".join(f"« {c['text']} »" for c in brief))
            score -= min(6, 2 * len(brief))
        words = sum(len(c["text"].split()) for c in chunks if c.get("kind") == "word")
        notes.append(f"débit : {words / max(story_end / FPS, 1):.1f} mots/s pendant le récit")

    # --- Fin ----------------------------------------------------------------------------------------------------
    if cta_from is not None:
        share = (n - cta_from) / n
        notes.append(f"appel à l'action : {(n - cta_from) / FPS:.1f} s ({100 * share:.0f} % de la vidéo)")
        if share > 0.18:
            issues.append(f"fin longue : l'appel à l'action dure {(n - cta_from) / FPS:.1f} s ({100 * share:.0f} %) — les gens partent quand l'histoire est finie")
            score -= 5
    if lufs is not None:
        notes.append(f"son : {lufs:.1f} LUFS intégré, vrai pic {peak} dBFS")
        if abs(lufs + 14) > 1.0:
            issues.append(f"volume {lufs:.1f} LUFS (cible −14)")
            score -= 4

    # --- Graphique --------------------------------------------------------------------------------------------
    try:
        import matplotlib

        matplotlib.use("Agg")
        import matplotlib.pyplot as plt

        t = np.arange(n) / FPS
        fig, ax = plt.subplots(figsize=(14, 3.6), dpi=110)
        ax.plot(t, motion, color="#4b37d6", lw=1.2, label="mouvement à l'image")
        for c in cut_f[1:]:
            ax.axvline(c / FPS, color="#999999", lw=0.6, alpha=0.6)
        if voice is not None:
            vt = np.arange(len(voice)) / FPS
            ax.fill_between(vt, 0, np.where(voice, motion.max() * 0.08, 0), color="#5ff2c8", alpha=0.6, step="mid", label="voix")
        for c in chunks:
            ax.plot([c["from"] / FPS], [motion.max() * 0.95], marker="v", color="#ffb000", ms=4)
        for t0, d in dead:
            ax.axvspan(t0, t0 + d, color="#ff4d6d", alpha=0.18)
        if cta_from is not None:
            ax.axvspan(cta_from / FPS, n / FPS, color="#ffd84d", alpha=0.15, label="appel à l'action")
        ax.set_xlim(0, dur)
        ax.set_xlabel("secondes")
        ax.set_title(f"Crash test rétention — {os.path.basename(video)} — note {max(score, 0):.0f}/100 (gris : coupes, ▼ : sous-titres, rouge : zones mortes)")
        ax.legend(loc="upper right", fontsize=8)
        fig.tight_layout()
        out_png = os.path.splitext(video)[0] + "-audit.png"
        fig.savefig(out_png)
        notes.append(f"graphique : {out_png}")
    except Exception as e:  # matplotlib absent : le rapport texte suffit
        notes.append(f"(pas de graphique : {e})")

    print(f"=== Crash test rétention : {os.path.basename(video)} ({dur:.1f} s) — note {max(score, 0):.0f}/100")
    for x in notes:
        print("  ·", x)
    print("  Défauts :" if issues else "  Aucun défaut détecté.")
    for x in issues:
        print("   -", x)


if __name__ == "__main__":
    main()
