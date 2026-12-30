# Muscu

Carnet de musculation personnel : une page web installable sur iPhone, utilisable hors ligne, sans compte ni serveur.

- Les données restent sur l'appareil (`localStorage`, clé `muscu`). Aucune donnée personnelle ne doit être ajoutée à ce dépôt, qui est public.
- Site statique, sans étape de build, servi par GitHub Pages depuis la branche `main`, dossier racine.

| Fichier | Rôle |
|---|---|
| `app.js` | toute l'app : données, écrans, gestes |
| `exos.js` | catalogue d'exercices (ne jamais changer un identifiant) |
| `style.css` | apparence |
| `sw.js` | fonctionnement hors ligne |
| `tests/app.test.js` | parcours complet dans un navigateur : `node tests/app.test.js` (demande Playwright) |

**À chaque mise en ligne**, augmenter le numéro de `CACHE` dans `sw.js` et `VERSION` dans `app.js` : c'est ce qui déclenche la mise à jour sur le téléphone. Si le format des données change, le faire accepter par `clean()` dans `app.js` pour garder l'historique existant.

Catalogue établi à partir de [free-exercise-db](https://github.com/yuhonas/free-exercise-db) (domaine public, Unlicense), traduit, trié et complété. Police [Figtree](https://github.com/erikdkennedy/figtree) sous licence OFL (`fonts/LICENSE-figtree.txt`).
