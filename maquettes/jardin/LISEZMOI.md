# Les objets du jardin

Tout est modélisé par script et rendu avec Blender (`pip install bpy`, Python 3.13), avec la même caméra et la même lumière.

- `lots/jardin_*.py` : les modèles, écrits par ChatGPT d'après `lots/consignes.md` (t1 à t3 motifs du terrain, t4 raccords, t5 cases calmes, g1 grands objets, m1 à m5 monuments, p1 à p3 petits objets). `outils.py` : ses fonctions d'aide, avec le moulin, le phare et la cabane.
- `lots/rendre_lot.py jardin_t1 [noms] [-vite]` : vérifie le script puis rend chaque fonction. Les monuments sortent en trois versions (normale, `-or`, `-plan`). Les raccords sont numérotés selon leurs voisins (1 vers x+, 2 vers y+, 4 vers x-, 8 vers y-) et découpés au bord exact de la case.
- `lots/livrer.py <dossier de l'appli>` : convertit en webp dans `app/img/jardin/` et écrit `app/js/jardin-reperes.js`.
- `atelier.py` : caméra, lumière, socle des monuments, et les premiers modèles.

Le sol lui-même (couleurs, lisières, écume) est tracé par `app/js/jardin-scene.js`.

Ajouter un objet : une fonction dans un lot, sa fiche dans `app/js/jardin.js`, son nom dans `livrer.py`, et son code à la fin de `CODES` (jamais au milieu : les jardins des amis sont lus avec cet ordre).
