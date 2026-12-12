#!/usr/bin/env python3
"""Reconstruit data/index.json et applique la durée de conservation (1 an).

Usage : python3 scripts/build_index.py [--keep-days 366]
- lit data/editions/AAAA-MM-JJ.json et data/recaps/AAAA-Www.json
- supprime les fichiers plus vieux que --keep-days (éditions) et 53 semaines (récaps)
- écrit data/index.json (le plus récent en premier)
"""
import json, sys, datetime, pathlib, re

ROOT = pathlib.Path(__file__).resolve().parent.parent
DATA = ROOT / 'data'
keep = 366
if '--keep-days' in sys.argv:
    keep = int(sys.argv[sys.argv.index('--keep-days') + 1])
today = datetime.date.today()
limit = today - datetime.timedelta(days=keep)

editions, recaps, removed = [], [], []
for f in sorted((DATA / 'editions').glob('*.json')):
    if not re.fullmatch(r'\d{4}-\d{2}-\d{2}', f.stem):
        continue
    if datetime.date.fromisoformat(f.stem) < limit:
        f.unlink(); removed.append(f.name); continue
    e = json.loads(f.read_text(encoding='utf-8'))
    rubs = {k: [{'id': it['id'], 'titre': it['titre']} for it in v] for k, v in (e.get('rubriques') or {}).items()}
    if e.get('outil'):
        rubs['outil'] = [{'id': 'r-outil', 'titre': e['outil'].get('nom', '')}]
    if e.get('chiffre'):
        rubs['chiffre'] = [{'id': 'r-chiffre', 'titre': f"{e['chiffre'].get('valeur', '')} — {e['chiffre'].get('legende', '')}"}]
    editions.append({'date': e['date'], 'numero': e.get('numero'), 'test': bool(e.get('test')),
                     'titre_une': (e.get('une') or {}).get('titre', ''), 'rubriques': rubs})

for f in sorted((DATA / 'recaps').glob('*.json')):
    r = json.loads(f.read_text(encoding='utf-8'))
    if datetime.date.fromisoformat(r['fin']) < today - datetime.timedelta(weeks=53):
        f.unlink(); removed.append(f.name); continue
    recaps.append({'semaine': r['semaine'], 'debut': r['debut'], 'fin': r['fin'], 'test': bool(r.get('test'))})

editions.sort(key=lambda x: x['date'], reverse=True)
recaps.sort(key=lambda x: x['semaine'], reverse=True)
(DATA / 'index.json').write_text(json.dumps({'mis_a_jour': datetime.datetime.now().isoformat(timespec='seconds'),
                                             'editions': editions, 'recaps': recaps}, ensure_ascii=False, indent=1), encoding='utf-8')
print(f"index : {len(editions)} éditions, {len(recaps)} récaps ; supprimés : {removed or 'aucun'}")
