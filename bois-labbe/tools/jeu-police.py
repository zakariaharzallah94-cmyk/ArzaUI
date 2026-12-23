"""jeu-police.py : sous-ensemble latin de Zen Antique (OFL) en base64 dans public/index.html, entre /*police*/ et /*fin-police*/ (python avec fonttools + brotli)"""
import base64, re, subprocess, sys, tempfile, pathlib
R = pathlib.Path(__file__).resolve().parent; H = R.parent / 'public/index.html'; o = pathlib.Path(tempfile.mkdtemp()) / 'z.woff2'
subprocess.run([sys.executable, '-m', 'fontTools.subset', R / 'jeu-polices/ZenAntique-latin.ttf', '--unicodes=U+20-7E,U+A0-FF,U+152,U+153,U+178,U+2013,U+2014,U+2018,U+2019,U+201C,U+201D,U+2026,U+2022', '--flavor=woff2', f'--output-file={o}', '--layout-features=kern,liga', '--no-hinting', '--desubroutinize'], check=True)
b = base64.b64encode(o.read_bytes()).decode(); s = H.read_text()
s = re.sub(r'/\*police\*/.*?/\*fin-police\*/', lambda m: '/*police*/\n@font-face{font-family:"Zen Antique";src:url(data:font/woff2;base64,' + b + ') format("woff2");font-display:block}\n/*fin-police*/', s, flags=re.S); H.write_text(s); print(len(b), 'caractères')
