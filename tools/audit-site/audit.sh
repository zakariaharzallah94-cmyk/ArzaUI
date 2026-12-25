#!/bin/bash
# Note d'un site comme PageSpeed (référencement, accessibilité, bonnes pratiques), sans clé : bash tools/audit-site/audit.sh <adresse> [perf]
# « perf » ajoute la vitesse : seulement quand rien d'autre ne calcule sur la machine.
set -e; J=$(mktemp --suffix=.json); C=seo,accessibility,best-practices${2:+,performance}; P=; [[ $1 == https* && $HTTPS_PROXY ]] && P=" --proxy-server=$HTTPS_PROXY"
CHROME_PATH=/opt/pw-browsers/chromium npx -y lighthouse "$1" --only-categories=$C --chrome-flags="--headless --no-sandbox$P" --output=json --output-path=$J --quiet >/dev/null 2>&1
python3 - "$J" <<'P'
import json, re, sys
d = json.load(open(sys.argv[1])); print({k: round((v['score'] or 0) * 100) for k, v in d['categories'].items()})
for c in d['categories'].values():
    for r in c['auditRefs']:
        a = d['audits'][r['id']]
        if a['score'] is not None and a['score'] < 1 and r['weight']:
            print('-', a['title'], '|', a.get('displayValue', '')); [print('   ', re.sub(r'\s+', ' ', i.get('node', {}).get('explanation') or i.get('description') or str(i.get('url', '')))[:200], '→', i.get('node', {}).get('selector', '')) for i in a.get('details', {}).get('items', [])[:4]]
P
