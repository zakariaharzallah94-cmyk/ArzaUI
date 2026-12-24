"""Niveau moyen de chaque scène dans public/son.wav (dB) : aucune ne doit écraser les autres."""
import soundfile as sf, numpy as np
x, sr = sf.read('public/son.wav'); x = x.mean(1)
for a, b, n in [(0, 2.5, 'terre'), (4, 6.3, 'plongée'), (7.2, 10, 'resto'), (10.1, 12.4, 'visite resto'), (13.5, 18, 'hôtel'), (18.9, 21.4, 'visite hôtel'), (21.9, 23.1, 'pluie'), (23.3, 24.6, 'orage'), (25.3, 26.2, 'neige'), (26.6, 27.7, 'soleil'), (27.9, 29.7, 'coupe'), (29.9, 32.3, 'visite toit'), (33.9, 37.9, 'néons'), (38.9, 40.5, 'peinture'), (41.3, 43.4, 'bois'), (44.8, 45.9, 'étagères'), (47.9, 50.1, 'prix'), (50.9, 52.4, 'marque')]:
    s = x[int(a * sr):int(b * sr)]; print(n, round(20 * np.log10(np.sqrt((s ** 2).mean()) + 1e-9), 1), end=' | ')
print()
