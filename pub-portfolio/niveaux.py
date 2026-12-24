"""Niveau moyen de chaque scène dans public/son.wav (dB) : aucune ne doit écraser les autres."""
import soundfile as sf, numpy as np
x, sr = sf.read('public/son.wav'); x = x.mean(1)
for a, b, n in [(0, 2.5, 'terre'), (4, 6.3, 'plongée'), (7.2, 10, 'resto'), (11, 15.5, 'hôtel'), (16.6, 17.8, 'pluie'), (18, 19.3, 'orage'), (20, 20.9, 'neige'), (21.3, 22.4, 'soleil'), (22.6, 24.4, 'coupe'), (26, 30, 'néons'), (31, 32.6, 'peinture'), (33.4, 35.5, 'bois'), (36.9, 38, 'étagères'), (40, 42.2, 'prix'), (43, 44.5, 'marque')]:
    s = x[int(a * sr):int(b * sr)]; print(n, round(20 * np.log10(np.sqrt((s ** 2).mean()) + 1e-9), 1), end=' | ')
print()
