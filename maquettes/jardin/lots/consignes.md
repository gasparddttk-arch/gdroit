# Atelier 3D du jardin

Le jeu est un jardin isométrique sur téléphone. Le joueur pose des cases une par une et compose ses biomes. Tes trois premiers modèles (moulin, phare, cabane) ont gagné la comparaison et sont dans le jeu : `apercu.jpg` les montre, `outils.py` contient leur code et tes fonctions d'aide. On te confie le reste. Chaque conversation traite un seul lot, celui que le message demande.

Le reproche à corriger : les cases ordinaires se ressemblent toutes, n'ont pas d'idée à elles et ne se relient pas. Elles doivent avoir autant de caractère que le moulin, en plus petit, et donner envie d'en poser une autre à côté.

## Règles pour tous les lots

- Une fonction par modèle, sans argument sauf indication contraire, au nom exact donné dans le lot. Ne les appelle pas toi-même.
- Commence par `from outils import _material, _Miniature, _grass, _pine` et ce qu'il te faut d'autre. N'y recopie rien. Tu peux écrire de nouvelles fonctions d'aide. Seuls modules permis : bpy, bmesh, math, random, mathutils, outils.
- Le modèle est centré sur l'origine, posé à z = 0. Ne dessine jamais le sol de la case, c'est moi qui le fais, d'une couleur continue d'une case à l'autre.
- Caméra orthographique à 45 degrés, placée du côté x positif et y négatif, à 30 degrés au-dessus de l'horizon. Les faces visibles sont celles tournées vers +x et vers -y : mets-y tout ce qui compte. Le haut de l'écran est du côté -x et +y, ce qui est grand va là, ce qui est bas va devant.
- Le soleil vient de la gauche. Ne crée ni caméra, ni lumière, ni réglage de rendu, et n'efface pas la scène.
- Style : dessin animé, formes rondes et pleines, couleurs franches et chaudes, aplats sans texture. Un contour brun fin est ajouté au rendu sur les silhouettes et les arêtes de plus de 52 degrés : lisse les surfaces courbes, évite les facettes inutiles et les tout petits objets serrés, qui deviennent une tache brune.
- Jamais deux faces superposées au même endroit, elles sortent en noir. Laisse au moins 0,004 entre deux surfaces parallèles.
- Une case fait environ 90 pixels de large à l'écran : la silhouette doit se reconnaître d'un coup d'œil. Peu de pièces, bien grosses, puis deux ou trois détails qui racontent quelque chose.
- Au plus 250 objets par modèle.
- Invente. Les descriptions sont des points de départ : si tu as une meilleure idée, prends-la et garde le nom de la fonction. Rien qui rappelle un personnage ou une marque existants.

## Livraison

N'écris pas le code dans la réponse. Écris-le dans un fichier Python, au nom donné par le lot, vérifie qu'il compile, puis donne seulement le lien pour le télécharger.

## Lots T : les cases du terrain

Chaque case tient dans un carré de 1 x 1, hauteur maximale 0,45 (0,6 pour les rares). Elles se touchent et doivent former un paysage : un motif principal décentré, jamais seul au milieu, puis trois à cinq petits éléments semés jusqu'au bord, certains débordant de 0,08 au plus. Pas de symétrie. Dans un même biome, garde une palette commune de quatre ou cinq couleurs, mais huit silhouettes franchement différentes.

### T1, fichier jardin_t1.py

Prairie, sol vert tendre #B4DD84 : prairie_1 massif de coquelicots et de marguerites ; prairie_2 botte de foin ronde et fourche ; prairie_3 carré potager, salades et citrouilles ; prairie_4 petite mare avec un canard ; prairie_5 deux ruches et des fleurs ; prairie_6 vieille brouette fleurie ; prairie_7, rare, un mouton qui broute ; prairie_8, rare, nappe de pique-nique, panier et livre ouvert.
Sous-bois, sol vert profond #7DB36F : sousbois_1 souche moussue et fougères ; sousbois_2 tronc couché couvert de champignons ; sousbois_3 rond de champignons rouges ; sousbois_4 rochers moussus et clochettes bleues ; sousbois_5 buisson de mûres et panier ; sousbois_6 jeune sapin et tas de feuilles ; sousbois_7, rare, renard endormi en boule ; sousbois_8, rare, petite tente et lanterne allumée.

### T2, fichier jardin_t2.py

Neige, sol #EDF2FC : neige_1 congères et traces de pas ; neige_2 houx enneigé à baies rouges ; neige_3 trou de pêche dans la glace, tabouret et canne ; neige_4 rochers coiffés de neige ; neige_5 luge et écharpe oubliée ; neige_6 petit fort et boules de neige ; neige_7, rare, un manchot ; neige_8, rare, lanterne de glace allumée et cristaux.
Garrigue, sol #F4D795 : garrigue_1 touffes de lavande et de thym ; garrigue_2 muret de pierres sèches écroulé et lézard ; garrigue_3 amphore cassée d'où sort une plante ; garrigue_4 deux pieds de vigne et leurs grappes ; garrigue_5 figuier de Barbarie en fleur ; garrigue_6 panier d'olives et pierre plate ; garrigue_7, rare, une chèvre perchée sur un rocher ; garrigue_8, rare, colonne antique couchée dans les herbes.

### T3, fichier jardin_t3.py

Rivage, sol #FCEBB6 : rivage_1 oyats et bois flotté ; rivage_2 gros coquillages et étoile de mer ; rivage_3 château de sable, seau et pelle ; rivage_4 rochers, flaque et crabe ; rivage_5 serviette, ballon et sandales ; rivage_6 casier de pêcheur, filet et flotteurs ; rivage_7, rare, une tortue ; rivage_8, rare, bouteille à la mer et son message.
Mer, surface de l'eau à z = 0, couleur #79CDEB (ce qui flotte coupe la surface, entoure-le d'un anneau d'écume plat à z = 0,006) : mer_1 deux vagues stylisées et leur écume ; mer_2 récif de corail qui affleure ; mer_3 trois poissons qui sautent ; mer_4 rocher et mouette ; mer_5 algues et nénuphars de mer ; mer_6 tonneau et caisse qui flottent ; mer_7, rare, queue de baleine et gerbe d'eau ; mer_8, rare, dauphin qui saute.

### T4, fichier jardin_t4.py : ce qui relie les cases

Cinq fonctions qui prennent un argument c, un ensemble de directions parmi 'x+', 'y+', 'x-', 'y-'. L'élément part du centre de la case et va jusqu'au milieu de chaque côté nommé. Il est coupé net exactement à x = 0,5, y = 0,5, x = -0,5 ou y = -0,5, toujours avec la même section au bord, pour que deux cases voisines se raccordent sans couture. Les virages sont arrondis, les croisements naturels. Avec un ensemble vide, dessine une petite pièce isolée. Les détails varient avec c (graine fixe).
haie(c) haie taillée, largeur 0,2, hauteur 0,26, quelques fleurs ; cloture(c) barrière de bois, un poteau au centre, deux lisses ; muret(c) muret de pierres sèches, hauteur 0,2, mousse et petites plantes ; ruisseau(c) cours d'eau de 0,32 de large, surface à z = 0,012, berges de galets arrondis, roseaux, une ou deux rides claires ; allee(c) chemin de dalles arrondies de 0,34 de large, herbe entre les dalles.
Et pont(sens), sens valant 'x' ou 'y' : un pont de bois bombé avec ses rambardes, le chemin suit l'axe nommé et le ruisseau passe dessous dans l'autre axe, aux mêmes dimensions que ci-dessus.

## Lot G, fichier jardin_g1.py : les grands objets de la boutique

Carré de 2 x 2, hauteur maximale 1,9, même richesse que la cabane.
igloo() igloo de blocs bombés, entrée, peaux, skis plantés, feu de camp ; chene() le chêne de Saint Louis, qui rendait la justice dessous à Vincennes : tronc énorme, racines, feuillage en gros volumes, banc ou siège royal à fleurs de lis au pied ; fontaine() fontaine du Palais à deux vasques, eau, feuilles, pièces au fond ; mare() mare aux nénuphars, grenouille, roseaux, ponton et barque minuscule ; ile() île au trésor posée sur la mer, palmier, coffre entrouvert, pelle, rochers et anneau d'écume.

## Lots M : les monuments

Chacun rappelle un arrêt ou un texte de droit. Un socle existe déjà, tu ne le dessines pas : reste dans un carré de 1,5 x 1,5, hauteur maximale 1,75, posé à z = 0. Même richesse que la cabane : un objet principal très reconnaissable, puis ce qui raconte l'affaire autour.

### M1, fichier jardin_m1.py
wagonnet() wagonnet de la manufacture des tabacs de Bordeaux, sur ses rails, chargé de ballots et de feuilles de tabac, devenu jardinière ; paravent() paravent de trois panneaux bleus à dorures devant un lutrin et sa Constitution, qu'il cache ; avion() avion de ligne taillé dans un buis, en topiaire, avec son jardinier absent (échelle, sécateur) ; kiosque() kiosque à café rond, toit à rayures bleues et blanches, percolateur, sacs de café, tasses.

### M2, fichier jardin_m2.py
voiture() torpédo de 1913 rouge et crème, capote repliée, phares en laiton, certificat de capacité posé sur le siège ; barbier() devanture de coiffeur, enseigne tournante, fauteuil, miroir ; bac() bac à fond plat à demi coulé près de son ponton, drapeau, caisses ; portail() grand portail de fer et piliers de pierre, scellés de cire rouge et ruban en travers ; canal() écluse de pierre, vannes, filet d'eau, vigne en terrasse.

### M3, fichier jardin_m3.py
pioche() pioche et pelle plantées dans un talus, gants, brouette de terre ; cheval() cheval de manège sur sa barre torsadée, estrade ronde, ticket de pari ; photo() chambre photographique à soufflet sur trépied, voile noir, tirages à une corde ; chevalet() chevalet et tableau de paysage antique dans un cadre doré, palette, chiffon ; pompe() pompe à essence des années 1930, globe lumineux, bidon, tuyau.

### M4, fichier jardin_m4.py
lettres() boîte aux lettres ancienne débordant de plis, horloge, colis ficelé ; code() Code civil géant debout, relié de rouge et d'or, signet, petite échelle contre la tranche ; liberte() arbre de la liberté entouré de rubans bleu, blanc, rouge, bonnet phrygien, grille ronde ; urne() urne de 1848 en bois et verre sur une table drapée, bulletins, isoloir ; justice() grande balance dorée sur colonne, plateaux, marches, couronne de laurier.

### M5, fichier jardin_m5.py
arche() arche de pierre couverte de rosiers grimpants, banc dessous ; colonne() colonne cannelée portant un globe terrestre doré, lierre, marches ; horloge() horloge de palais sur pied à deux cadrans, aiguilles dorées, bacs de buis ; stele() stèle de marbre gravée de traits dorés, couronne, fleurs, lampe allumée.

## Lots P : les petits objets de la boutique

Carré de 1 x 1, hauteur maximale 1,1. Plus nobles que les cases du terrain : on les achète.

### P1, fichier jardin_p1.py
tilleul() tilleul en boule, banquette circulaire, feuilles tombées ; rosiers() trois rosiers sur tige dans un bac de pierre ; buis() buis en spirale dans une caisse bleue de château ; banc() banc de jardin, codes oubliés, chapeau ; niche() niche en bois, gamelle, chien qui dort la tête dehors (arrêt Thérond, capture des chiens errants) ; reverbere() réverbère à gaz de Bordeaux, échelle d'allumeur, seau de charbon ; morris() colonne d'affichage parisienne, affiche de conférence à demi arrachée ; vipere() vipère lovée sur un rocher, pièces d'or d'une prime (arrêt Terrier).

### P2, fichier jardin_p2.py
pin() grand sapin, pommes de pin, mangeoire à oiseaux ; sapins() trois sapins serrés de tailles différentes ; sapinsneige() les mêmes sous la neige ; champignons() trois champignons géants dont un avec une porte et une fenêtre ; lavande() trois rangs de lavande bien droits qui vont d'un bord à l'autre de la case en suivant l'axe x ; cypres() deux cyprès et une jarre ; olivier() vieil olivier au tronc tordu, filet de récolte.

### P3, fichier jardin_p3.py
bonhomme() bonhomme de neige en robe d'avocat, rabat blanc, dossier sous le bras ; barque() barque échouée, rames, filet ; palmier() palmier penché, hamac ou noix de coco ; parasol() parasol rayé, transat, limonade ; dirigeable() petit ballon dirigeable rayé amarré au-dessus d'un enclos de piques de fer (arrêt Clément-Bayard) ; rocher() rochers dans la mer, moules, algues ; bouee() bouée de chenal rayée, cloche, lumière ; voilier() voilier à deux voiles, fanion. Les trois derniers flottent : surface de l'eau à z = 0, anneau d'écume à z = 0,006.
