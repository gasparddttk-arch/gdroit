# Maquette du jardin

Rien ici n'est publié : le build ne lit que `app/` et `content/`.

- `index.html` : la maquette jouable (jardin, boutique du jour, visites, chambre gagnée). Le solde, les amis et la progression sont des exemples.
- `img/` : les objets, en WebP transparent, tous à la même échelle (160 px par case) et sous le même angle (isométrique 2:1). Les versions `-plan` servent aux chambres pas encore gagnées, comme dans la tour du Palais. Le point d'ancrage de chaque image est dans la table `R` de `index.html`.
- `atelier.py` : l'atelier 3D qui fabrique ces images, gratuit. `pip install bpy` (Python 3.13), puis `python3 atelier.py vipere niche`, ou sans nom pour tout refaire (environ 6 minutes). Ajouter un objet : une fonction, puis une ligne dans `OBJETS`. Les PNG et `reperes.json` sortent dans `rendus/`.
- `voir.cjs` : ouvre la maquette avec Playwright et joue les parcours principaux.

Lexou vient toujours des images de l'appli, jamais redessiné.
Les colonnes rayées de la cour du Palais-Royal sont une œuvre protégée : ne pas en faire un objet du jardin.
