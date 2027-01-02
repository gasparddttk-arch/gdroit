# Les objets du jardin

- `atelier.py` : les objets, modélisés et rendus avec Blender (`pip install bpy`, Python 3.13). `python3 atelier.py m_wagonnet` rend un objet, `-vite` en brouillon. Les PNG vont dans `rendus/`, avec `reperes.json` (taille et point posé au sol).
- `livrer.py <dossier de l'appli>` : convertit les PNG en webp dans `app/img/jardin/` et écrit `app/js/jardin-reperes.js`.
- `m_` : monument de quatre cases (version normale, `-or` sans perdre une vie, `-plan` bleu tant qu'il n'est pas gagné). `d_` : ce qui pousse tout seul dans chaque biome. Le reste : objets de la boutique.

Ajouter un objet : une fonction dans `atelier.py`, une ligne dans `OBJETS` ou `MON4`, puis sa fiche dans `app/js/jardin.js` et son code à la fin de `CODES` (jamais au milieu : les jardins des amis sont lus avec cet ordre).
