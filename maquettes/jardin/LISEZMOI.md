# Les objets du jardin

- `atelier.py` : les objets, modélisés et rendus avec Blender (`pip install bpy`, Python 3.13). `python3 atelier.py m_wagonnet` rend un objet, `-vite` en brouillon. Les PNG vont dans `rendus/`, avec `reperes.json` (taille et point posé au sol).
- `livrer.py <dossier de l'appli>` : convertit les PNG en webp dans `app/img/jardin/` et écrit `app/js/jardin-reperes.js`.
- `m_` : monument de quatre cases (version normale, `-or` sans perdre une vie, `-plan` bleu tant qu'il n'est pas gagné). `s_<biome><0-3>` : le dessus d'une case (0 sans décor, sous un objet ; les côtés sont tracés par l'appli). `r_` et `a_` : ruisseau et allée, numérotés selon les voisins (1 vers x+, 2 vers y+, 4 vers x-, 8 vers y-). Le reste : objets de la boutique.
- `chatgpt.py` : le moulin, le phare et la cabane, écrits par ChatGPT sur la même consigne (`consigne.txt`) et rendus par `atelier.rendre` ; `livrer.py` les prend dans `rendus/gpt_*.png`.

Ajouter un objet : une fonction dans `atelier.py`, une ligne dans `OBJETS` ou `MON4`, puis sa fiche dans `app/js/jardin.js` et son code à la fin de `CODES` (jamais au milieu : les jardins des amis sont lus avec cet ordre).
