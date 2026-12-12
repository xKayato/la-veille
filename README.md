# La Veille

Journal tech quotidien (cyber, IA, GitHub, self-hosted, tech, réglementation, jeux vidéo, bons plans), généré chaque matin par une tâche planifiée Claude et servi en statique par le NAS.

## Pages
- `index.html` : l'édition du jour (`?d=AAAA-MM-JJ` pour une autre date)
- `archives.html` : toutes les éditions, filtre par rubrique et recherche
- `semaine.html` : récap hebdomadaire, publié le dimanche (`?s=AAAA-Www`)

6 thèmes (01 Charte Thomas, 02 Quotidien, 05 Console SOC, 08 Néon nuit, 12 Zine rétro, 15 Magazine tech), chacun en clair/sombre. Thème, mode, mode lecture, taille du texte et rubriques masquées sont enregistrés dans le navigateur (localStorage + cookie `laveille_theme`).

## Données
- `data/editions/AAAA-MM-JJ.json` : une édition (schéma ci-dessous)
- `data/recaps/AAAA-Www.json` : un récap hebdo
- `data/index.json` : généré par `python3 scripts/build_index.py` (ne pas éditer à la main). Le script supprime aussi les éditions de plus d'un an et les récaps de plus de 53 semaines.

### Édition
```json
{
  "date": "2026-12-13", "numero": 2,
  "periode": {"debut": "2026-12-12T00:00:00+01:00", "fin": "2026-12-13T08:30:00+01:00"},
  "genere_le": "2026-12-13T08:21:00+01:00",
  "tldr": [{"texte": "…", "rubrique": "cyber"}],
  "une": { ITEM, "rubrique": "cyber", "action": "…" },
  "rubriques": {"cyber": [ITEM], "ia": [], "github": [], "jeux": [], "selfhosted": [], "tech": [], "regle": [], "bonsplans": []},
  "vides": ["ia"],
  "outil": {"nom": "", "description": "", "commande": "", "astuce": "", "lien": "", "github": {"repo": "", "etoiles": 0}},
  "chiffre": {"valeur": "", "legende": "", "source": {"nom": "", "url": ""}}
}
```
ITEM = `{"id": "unique-dans-l-edition", "titre": "", "chapo": "", "texte": ["paragraphe"], "pourquoi": "", "criticite": "critique|elevee|surveiller", "tags": [], "source": {"nom": "", "url": "", "date": "11 déc. 2026"}, "image": {"url": "", "credit": "", "alt": "", "contain": false}, "github": {"repo": "owner/nom", "etoiles": 0, "gain": 0, "langage": "", "licence": "", "cree_le": "JJ/MM/AAAA"}, "attention": ""}`
Champs facultatifs : `pourquoi`, `criticite`, `tags`, `image`, `github`, `attention`. Mise en forme autorisée dans les textes : `**gras**`, `*italique*`, `` `code` ``.

### Récap
`{"semaine": "2026-W50", "debut": "2026-12-07", "fin": "2026-12-13", "intro": "", "top": [{"titre", "resume", "date", "rubrique", "criticite", "ref": {"date", "id"}}], "rubriques": {"cyber": [{"date", "titre", "resume", "ref"}]}, "chiffres": [{"valeur", "legende"}], "a_suivre": [""]}`

## NAS (Dockhand)
Stack `nginx:alpine` + `alpine/git` (images Docker Hub) : le conteneur `sync` récupère ce dépôt au démarrage puis toutes les 15 minutes et copie les fichiers dans le volume servi par nginx.
