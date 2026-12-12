# La Veille

**Le journal tech du matin, en français.** Chaque jour, une tâche planifiée Claude lit l'actualité de la veille (00:00 → 08:30), rédige une édition et la pousse ici. Le NAS récupère le dépôt et sert le site avec nginx.

Rubriques : À la une · Cybersécurité · IA & découvertes · GitHub : ça monte · Jeux vidéo (portages & recomp) · Self-hosted & homelab · Tech & matériel · Réglementation & numérique · Jeux gratuits & bons plans · L'outil du jour · Le chiffre du jour.

---

## Sommaire
1. [Fonctionnalités](#fonctionnalités)
2. [Comment ça marche](#comment-ça-marche)
3. [Installation sur le NAS (Dockhand)](#installation-sur-le-nas-dockhand)
4. [Tester en local](#tester-en-local)
5. [Arborescence](#arborescence)
6. [Format des données](#format-des-données)
7. [Conservation](#conservation)
8. [Dépannage](#dépannage)

---

## Fonctionnalités

| | |
|---|---|
| **6 thèmes** | 01 Terminal · 02 Quotidien · 05 Console SOC · 08 Néon nuit · 12 Zine rétro · 15 Magazine tech |
| **Clair / sombre** | Pour chaque thème. Par défaut, suit le réglage de l'appareil. |
| **Mode lecture** | Une colonne, texte plus grand, images masquées. |
| **Taille du texte** | Boutons A− / A+. |
| **Choix des rubriques** | Chaque lecteur masque les rubriques qui ne l'intéressent pas (aussi dans le TL;DR, les archives et le récap). |
| **Réglages mémorisés** | Dans le navigateur (`localStorage`, clé `laveille.prefs.v1`, + cookie `laveille_theme`). |
| **TL;DR, sommaire, compteurs** | Gravité des sujets (critique / élevée / à surveiller), nombre de sujets, temps de lecture. |
| **Archives** | Toutes les éditions par mois, filtre par rubrique, recherche dans les titres. |
| **Récap de la semaine** | Publié le dimanche : top 5, rubriques, chiffres, « à suivre ». |
| **Responsive** | Lisible du téléphone à l'écran large ; impression propre. |

Le site est 100 % statique : HTML, CSS et JavaScript sans dépendance ni build. Seules les polices viennent de Google Fonts (chargées pour le thème actif uniquement).

## Comment ça marche

```
08:07  Tâche planifiée Claude
       ├─ recherche les infos de la veille 00:00 → aujourd'hui 08:30
       ├─ écrit data/editions/AAAA-MM-JJ.json   (+ data/recaps/AAAA-Www.json le dimanche)
       ├─ lance scripts/build_index.py           (index + suppression des données de plus d'un an)
       └─ commit + push sur main
09:00  Le NAS démarre → le conteneur « sync » récupère le dépôt (puis toutes les 15 min)
       └─ nginx sert le site
```

Les 6 thèmes affichent exactement les mêmes données : une édition = un fichier JSON, rendu par `assets/app.js`.

## Installation sur le NAS (Dockhand)

Dans Dockhand, crée une stack et colle ce Compose. Les deux images viennent de Docker Hub ; seul le **contenu** est récupéré depuis GitHub, en HTTPS, sans jeton (dépôt public).

```yaml
services:
  sync:
    image: alpine/git:latest
    container_name: la-veille-sync
    restart: unless-stopped
    entrypoint: /bin/sh
    command:
      - -c
      - |
        cd /repo
        [ -d .git ] || git clone --depth 1 https://github.com/xKayato/la-veille.git .
        while true; do
          git fetch --depth 1 origin main && git reset --hard origin/main \
            && cp -a /repo/. /site/ && rm -rf /site/.git
          sleep 900
        done
    volumes:
      - repo:/repo
      - site:/site

  web:
    image: nginx:alpine
    container_name: la-veille-web
    restart: unless-stopped
    ports:
      - "8088:80"
    volumes:
      - site:/usr/share/nginx/html:ro

volumes:
  repo:
  site:
```

Le site est alors sur `http://<ip-du-nas>:8088`. Pour passer par **Traefik**, remplace `ports` par tes labels habituels, par exemple :

```yaml
    labels:
      - traefik.enable=true
      - traefik.http.routers.veille.rule=Host(`veille.mondomaine.fr`)
      - traefik.http.services.veille.loadbalancer.server.port=80
```

> Les éditions supprimées du dépôt (plus d'un an) restent dans le volume `site` tant qu'il n'est pas recréé ; elles ne sont plus listées dans les archives.

## Tester en local

```bash
git clone https://github.com/xKayato/la-veille.git && cd la-veille
python3 -m http.server 8000
# puis http://localhost:8000
```
Ouvrir `index.html` directement depuis le disque ne marche pas : le navigateur bloque le chargement des fichiers JSON.

## Arborescence

```
index.html          édition du jour (?d=AAAA-MM-JJ pour une autre date)
archives.html       toutes les éditions (?r=cyber pour filtrer une rubrique)
semaine.html        récap hebdo (?s=AAAA-Www)
assets/app.js       rendu des pages, réglages du lecteur
assets/style.css    styles communs + les 6 thèmes
data/index.json     index généré (ne pas éditer à la main)
data/editions/      une édition par jour
data/recaps/        un récap par semaine
scripts/build_index.py  régénère l'index et applique la conservation
```

## Format des données

### Édition — `data/editions/AAAA-MM-JJ.json`

```json
{
  "date": "2026-12-13",
  "numero": 2,
  "periode": { "debut": "2026-12-12T00:00:00+01:00", "fin": "2026-12-13T08:30:00+01:00" },
  "genere_le": "2026-12-13T08:21:00+01:00",
  "tldr": [ { "texte": "…", "rubrique": "cyber" } ],
  "une": { "…ITEM…": "", "rubrique": "cyber", "action": "ce qu'il faut faire" },
  "rubriques": {
    "cyber": [], "ia": [], "github": [], "jeux": [],
    "selfhosted": [], "tech": [], "regle": [], "bonsplans": []
  },
  "vides": [ "ia" ],
  "outil":   { "nom": "", "description": "", "commande": "", "astuce": "", "lien": "", "github": { "repo": "", "etoiles": 0 } },
  "chiffre": { "valeur": "", "legende": "", "source": { "nom": "", "url": "" } }
}
```

**ITEM** (un sujet) :

| Champ | Obligatoire | Exemple |
|---|---|---|
| `id` | oui | `"cyber-fortinet-ems"` (unique dans l'édition) |
| `titre` | oui | |
| `chapo` | oui | une phrase |
| `texte` | oui | `["paragraphe 1", "paragraphe 2"]` |
| `source` | oui | `{ "nom": "BleepingComputer", "url": "https://…", "date": "11 déc. 2026" }` |
| `criticite` | non | `"critique"`, `"elevee"` ou `"surveiller"` |
| `pourquoi` | non | encadré « Pourquoi ça compte » |
| `tags` | non | `["CVE-2026-…", "CVSS 9.8"]` |
| `image` | non | `{ "url": "https://…", "credit": "Image : …", "alt": "…", "contain": false }` |
| `github` | non | `{ "repo": "owner/nom", "etoiles": 0, "gain": 0, "langage": "", "licence": "", "cree_le": "JJ/MM/AAAA" }` — l'aperçu GitHub sert d'image |
| `attention` | non | avertissement (dépôt très récent, etc.) |

Mise en forme autorisée dans les textes : `**gras**`, `*italique*`, `` `code` ``. Tout le reste est échappé.

### Récap — `data/recaps/AAAA-Www.json`

```json
{
  "semaine": "2026-W50", "debut": "2026-12-07", "fin": "2026-12-13",
  "intro": "…",
  "top": [ { "titre": "", "resume": "", "date": "2026-12-11", "rubrique": "cyber", "criticite": "critique", "ref": { "date": "2026-12-12", "id": "une-nemesiis" } } ],
  "rubriques": { "cyber": [ { "date": "", "titre": "", "resume": "", "ref": { "date": "", "id": "" } } ] },
  "chiffres": [ { "valeur": "", "legende": "" } ],
  "a_suivre": [ "…" ]
}
```

Un champ `"test": true` (avec `"note_test"`) affiche un bandeau « Édition de test ».

## Conservation

`python3 scripts/build_index.py` :
- régénère `data/index.json` (le plus récent en premier) ;
- supprime les éditions de plus de **366 jours** (`--keep-days N` pour changer) ;
- supprime les récaps de plus de **53 semaines**.

## Dépannage

| Problème | Piste |
|---|---|
| « Impossible de charger les données » | Le site est ouvert sans serveur web, ou `data/index.json` manque : lance `scripts/build_index.py`. |
| Pas de nouvelle édition | Regarde le dernier commit sur GitHub, puis les logs du conteneur `la-veille-sync` dans Dockhand. |
| Une image ne s'affiche pas | Le site d'origine bloque l'affichage depuis un autre site : l'image est masquée automatiquement. |
| Réglages perdus | Ils sont propres à chaque navigateur ; vider les données du site les efface. |

---

Contenu généré automatiquement par Claude à partir de sources publiques citées dans chaque article : vérifie les sources avant d'agir.
