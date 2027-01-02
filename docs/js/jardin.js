// Le jardin : ce qu'on y gagne, ce qu'on y achète, où tout se pose. Aucun dessin ici.
// Un monument (quatre cases) par chambre dont l'audience est gagnée ; le reste vient de la boutique du jour.
import { etat, M, jour } from './state.js';

// ce que raconte chaque monument. La solution vient de la fiche quand elle est ouverte à l'étudiant.
export const MONUMENTS = {
  wagonnet: { nom: 'Le wagonnet de Blanco', arret: 'blanco', ref: 'TC, 8 févr. 1873, Blanco', txt: 'Une enfant est blessée à Bordeaux par un wagon de la manufacture des tabacs. La responsabilité de l’État a ses règles spéciales.' },
  paravent: { nom: 'Le paravent de la loi-écran', arret: 'arrighi', ref: 'CE, Sect., 6 nov. 1936, Arrighi', txt: 'La loi fait écran : le juge administratif ne contrôle pas l’acte qui l’applique au regard de la Constitution.' },
  avion: { nom: 'L’avion taillé dans le buis', arret: 'alitalia', ref: 'CE, Ass., 3 févr. 1989, Compagnie Alitalia', txt: 'Saisie d’une demande, l’administration doit abroger un règlement illégal.' },
  kiosque: { nom: 'Le kiosque à café', arret: 'jacques-vabre', ref: 'Cass., ch. mixte, 24 mai 1975, Jacques Vabre', txt: 'Une taxe sur le café soluble importé des Pays-Bas. Le traité l’emporte sur la loi, même postérieure.' },
  voiture: { nom: 'La voiture de Labonne', arret: 'labonne', ref: 'CE, 8 août 1919, Labonne', txt: 'Un conducteur perd son certificat de capacité. Le chef de l’État peut prendre des mesures de police pour tout le territoire.' },
  barbier: { nom: 'L’enseigne du coiffeur', arret: 'coiffeurs', ref: 'CE, 28 déc. 1906, Syndicat des patrons coiffeurs de Limoges', txt: 'Un syndicat peut agir pour défendre l’intérêt collectif de la profession.' },
  bac: { nom: 'Le bac d’Eloka', arret: 'bac-eloka', ref: 'TC, 22 janv. 1921, Bac d’Eloka', txt: 'Un bac payant fait naufrage en Côte d’Ivoire. Exploité comme une entreprise ordinaire, il relève du juge judiciaire.' },
  portail: { nom: 'Le portail sous scellés', arret: 'saint-just', ref: 'TC, 2 déc. 1902, Société immobilière de Saint-Just', txt: 'Le préfet ferme un établissement et pose les scellés. Le juge judiciaire ne peut pas les faire lever.' },
  canal: { nom: 'Le canal de Craponne', arret: 'craponne', ref: 'Cass. civ., 6 mars 1876, Canal de Craponne', txt: 'Une redevance d’arrosage fixée au XVIe siècle est devenue dérisoire. Le juge ne peut pas modifier le contrat.' },
  pioche: { nom: 'La pioche', arret: 'pioche', ref: 'Cass. 1re civ., 17 déc. 1996', txt: 'Des amis nivellent un terrain, et l’un d’eux est blessé. L’entraide était une convention d’assistance.' },
  cheval: { nom: 'Le cheval de bois', arret: 'naturelle', ref: 'Cass. 1re civ., 10 oct. 1995', txt: 'Un parieur promet une part de ses gains. L’obligation naturelle devient civile.' },
  photo: { nom: 'La chambre photographique', arret: 'baldus', ref: 'Cass. 1re civ., 3 mai 2000, Baldus', txt: 'Des photographies de Baldus sont vendues à bas prix. L’acheteur n’avait pas à révéler leur valeur.' },
  chevalet: { nom: 'Le chevalet de Poussin', arret: 'poussin', ref: 'Cass. 1re civ., 22 févr. 1978, Poussin', txt: 'Des époux vendent un tableau qui sera attribué à Poussin. L’erreur peut porter sur sa propre prestation.' },
  pompe: { nom: 'La pompe à essence', arret: 'esso1971', ref: 'Cass. com., 27 avr. 1971', txt: 'Un pompiste s’engage à se fournir chez une seule compagnie, au prix que celle-ci fixera.' },
  lettres: { nom: 'La boîte de Chronopost', arret: 'chronopost', ref: 'Cass. com., 22 oct. 1996, Chronopost', txt: 'Un pli rapide arrive en retard. La clause qui contredit l’obligation essentielle est réputée non écrite.' },
  code: { nom: 'Le Code civil', ref: 'Loi du 21 mars 1804', txt: 'Le Code civil réunit en un seul corps les lois civiles françaises.' },
  liberte: { nom: 'L’arbre de la liberté', ref: 'Constitution du 3 sept. 1791', txt: 'Sous la Révolution, les communes plantaient un arbre de la liberté.' },
  urne: { nom: 'L’urne de 1848', ref: 'Constitution du 4 nov. 1848', txt: 'La IIe République établit le suffrage universel masculin.' },
  justice: { nom: 'La grande balance', txt: 'Elle se dresse quand toutes les audiences d’une matière sont gagnées.' },
  arche: { nom: 'L’arche aux roses', txt: '' },
  colonne: { nom: 'La colonne au globe', txt: '' },
  horloge: { nom: 'L’horloge du Palais', txt: '' },
  stele: { nom: 'La stèle dorée', txt: '' },
};
// Les chambres dont aucun arrêt ne se prête à un objet reçoivent l'un de ces quatre-là, à tour de rôle.
const COMMUNS = ['arche', 'horloge', 'colonne', 'stele'];
const CARTE = {
  'admin.1': { 1: 'wagonnet', 2: 'paravent', 4: 'avion', 5: 'kiosque', 7: 'voiture', 11: 'barbier', 14: 'bac', 15: 'portail' },
  'admin.2': { 1: 'wagonnet', 2: 'portail', 5: 'kiosque', 7: 'canal', 9: 'bac' },
  'oblig.1': { 4: 'pioche', 5: 'cheval', 10: 'photo', 11: 'chevalet', 15: 'pompe', 16: 'lettres', 19: 'canal' },
  'oblig.2': { 1: 'cheval', 2: 'photo', 5: 'chevalet', 12: 'canal' },
  'intro.2': { 6: 'code' }, 'intro.3': { 6: 'code' },
  'constit.0': { 4: 'liberte', 7: 'urne' },
};
const PARTICULIERS = {
  'admin.2.7': { nom: 'Le canal de Gignac', arret: 'gignac', ref: 'TC, 9 déc. 1899, Association syndicale du canal de Gignac', txt: 'Un créancier veut saisir les biens de l’association. C’est un établissement public : ils sont insaisissables.' },
};

// Les biomes : le sol de chaque case, au choix de l'étudiant.
// L'ordre des biomes sert au codage des jardins pour les amis : il ne change pas.
export const BIOMES = { prairie: 'Prairie', sousbois: 'Sous-bois', neige: 'Neige', garrigue: 'Garrigue', rivage: 'Rivage', mer: 'Mer' };
const SOLS = Object.keys(BIOMES);
// Les objets de la boutique. n : côté en cases ; biome : le sol qu'ils apportent si on les pose dans le vide.
// Les prix sont en jetons, une journée en rapporte trente au plus par matière.
export const OBJETS = {
  // Toujours en vente, et posés à la suite : on touche les cases l'une après l'autre.
  terrain: { nom: 'Case de terrain', prix: 3, n: 1, biome: 'prairie', suite: true, txt: 'Tu choisis son biome en la posant, et tu peux en changer.' },
  ruisseau: { nom: 'Ruisseau', prix: 5, n: 1, biome: 'prairie', suite: true, raccord: true, plat: true, txt: 'Il tourne, se divise et se jette dans la mer tout seul.' },
  allee: { nom: 'Allée', prix: 4, n: 1, biome: 'prairie', suite: true, raccord: true, plat: true, txt: 'Des dalles qui se suivent, dans tous les biomes.' },
  pont: { nom: 'Pont', prix: 12, n: 1, biome: 'prairie', suite: true, raccord: true, txt: 'À poser là où l’allée croise le ruisseau.' },
  cloture: { nom: 'Clôture', prix: 4, n: 1, biome: 'prairie', suite: true, raccord: true, txt: 'Deux lisses de bois et un poteau par case.' },
  haie: { nom: 'Haie', prix: 5, n: 1, biome: 'prairie', suite: true, raccord: true, txt: 'Taillée au cordeau, avec quelques fleurs.' },
  muret: { nom: 'Muret', prix: 5, n: 1, biome: 'garrigue', suite: true, raccord: true, txt: 'En pierres sèches, comme dans le Midi.' },
  rosiers: { nom: 'Les rosiers', prix: 12, n: 1, biome: 'prairie', txt: 'Trois rosiers sur tige dans un bac de pierre.' },
  buis: { nom: 'Le buis taillé', prix: 15, n: 1, biome: 'prairie', txt: 'En spirale, dans sa caisse bleue de château.' },
  banc: { nom: 'Le banc du lecteur', prix: 18, n: 1, biome: 'prairie', txt: 'Quelqu’un y a oublié ses codes et son chapeau.' },
  tilleul: { nom: 'Le tilleul', prix: 22, n: 1, biome: 'prairie', txt: 'Une banquette fait le tour du tronc, à l’ombre.' },
  niche: { nom: 'La niche de Thérond', prix: 40, n: 1, biome: 'prairie', ref: 'CE, 4 mars 1910, Thérond', txt: 'Montpellier confie à M. Thérond la capture des chiens errants. C’est un service public.' },
  mare: { nom: 'La mare aux nénuphars', prix: 90, n: 2, biome: 'prairie', txt: 'Un ponton, une barque et une grenouille.' },
  chene: { nom: 'Le chêne de Saint Louis', prix: 100, n: 2, biome: 'prairie', txt: 'Joinville raconte que le roi rendait la justice sous un chêne, à Vincennes. Son siège est resté au pied.' },
  fontaine: { nom: 'La fontaine du Palais', prix: 120, n: 2, biome: 'prairie', txt: 'Deux vasques, et des pièces au fond.' },
  pin: { nom: 'Le grand sapin', prix: 16, n: 1, biome: 'sousbois', txt: 'Avec une mangeoire pour les mésanges.' },
  champignons: { nom: 'Les champignons', prix: 18, n: 1, biome: 'sousbois', txt: 'Le plus grand a une porte et une fenêtre.' },
  sapins: { nom: 'Les trois sapins', prix: 24, n: 1, biome: 'sousbois', txt: 'De quoi faire une vraie forêt en quelques cases.' },
  vipere: { nom: 'La vipère de Terrier', prix: 45, n: 1, biome: 'sousbois', ref: 'CE, 6 févr. 1903, Terrier', txt: 'Le département promet une prime par vipère tuée, puis refuse de payer.' },
  cabane: { nom: 'La cabane en rondins', prix: 110, n: 2, biome: 'sousbois', txt: 'Le poêle est allumé.' },
  sapinsneige: { nom: 'Les sapins enneigés', prix: 24, n: 1, biome: 'neige', txt: 'Trois sapins sous la neige.' },
  reverbere: { nom: 'Le réverbère de Bordeaux', prix: 30, n: 1, biome: 'neige', ref: 'CE, 30 mars 1916, Compagnie générale d’éclairage de Bordeaux', txt: 'Le prix du charbon s’envole pendant la guerre. La compagnie doit continuer, et la ville l’indemnise : c’est l’imprévision.' },
  bonhomme: { nom: 'Le bonhomme en robe', prix: 35, n: 1, biome: 'neige', txt: 'Avocat au barreau des neiges, dossier sous le bras.' },
  igloo: { nom: 'L’igloo', prix: 110, n: 2, biome: 'neige', txt: 'Le feu est allumé, les skis sont plantés devant.' },
  lavande: { nom: 'La lavande', prix: 14, n: 1, biome: 'garrigue', txt: 'Trois rangs bien droits.' },
  cypres: { nom: 'Les cyprès', prix: 20, n: 1, biome: 'garrigue', txt: 'Deux cyprès et une jarre.' },
  olivier: { nom: 'L’olivier', prix: 24, n: 1, biome: 'garrigue', txt: 'Le filet est déjà tendu pour la récolte.' },
  morris: { nom: 'La colonne de Benjamin', prix: 38, n: 1, biome: 'garrigue', ref: 'CE, 19 mai 1933, Benjamin', txt: 'Le maire de Nevers interdit une conférence littéraire. L’interdiction allait trop loin : elle est annulée.' },
  moulin: { nom: 'Le moulin de Sans-Souci', prix: 120, n: 2, biome: 'garrigue', txt: 'Selon la légende, un meunier tient tête au roi de Prusse, qui veut son moulin : « Il y a des juges à Berlin. »' },
  barque: { nom: 'La barque', prix: 20, n: 1, biome: 'rivage', txt: 'Échouée là depuis l’été, rames comprises.' },
  palmier: { nom: 'Le palmier', prix: 24, n: 1, biome: 'rivage', txt: 'Il penche du côté du soleil.' },
  parasol: { nom: 'Le parasol', prix: 26, n: 1, biome: 'rivage', txt: 'Un transat, une limonade, et le code dans le sac.' },
  dirigeable: { nom: 'Le ballon de Clément-Bayard', prix: 60, n: 1, biome: 'rivage', ref: 'Cass. req., 3 août 1915, Clément-Bayard', txt: 'Un voisin dresse des piques pour crever les dirigeables. C’est un abus de droit.' },
  phare: { nom: 'Le phare', prix: 120, n: 2, biome: 'rivage', txt: 'L’ordonnance de la Marine de 1681 disait déjà où finit le rivage de la mer.' },
  rocher: { nom: 'Les rochers', prix: 14, n: 1, biome: 'mer', marin: true, txt: 'Couverts de moules.' },
  bouee: { nom: 'La bouée', prix: 22, n: 1, biome: 'mer', marin: true, txt: 'Elle éclaire l’entrée du port.' },
  voilier: { nom: 'Le voilier', prix: 45, n: 1, biome: 'mer', marin: true, txt: 'Vent dans les voiles.' },
  ile: { nom: 'L’île au coffre', prix: 110, n: 2, biome: 'mer', marin: true, txt: 'Celui qui découvre par hasard un trésor chez autrui en garde la moitié (Code civil, art. 716).' },
};
export const estMonument = (type) => type in MONUMENTS;
export const cotes = (type) => (estMonument(type) ? 2 : OBJETS[type]?.n || 1);
export const biomeNatif = (type) => OBJETS[type]?.biome || 'prairie';
export const estSol = (type) => type === 'terrain';

// --- Monuments : une clé par chambre, matière.équipe.chambre --------------------------------------------------
const equipeDe = (m) => (m === 'admin' ? etat.adminEquipe || etat.equipe : m === 'oblig' ? etat.equipe : m === 'intro' ? etat.equipeL1 : 0);
export const cleChambre = (m, z, equipe = equipeDe(m)) => `${m}.${equipe}.${z}`;
export function typeDe(cle) {
  const [m, e, z] = cle.split('.');
  if (z === 'fin') return 'justice';
  const propre = CARTE[`${m}.${e}`] || {};
  if (propre[z]) return propre[z];
  // Le rang parmi les chambres sans objet à elles, pour que deux voisines n'aient pas le même.
  let rang = ['admin', 'oblig', 'intro', 'constit'].indexOf(m);
  for (let k = 1; k < Number(z); k++) if (!propre[k]) rang++;
  return COMMUNS[rang % COMMUNS.length];
}
export const ficheMonument = (cle) => ({ ...MONUMENTS[typeDe(cle)], ...(PARTICULIERS[cle] || {}) });

const J = () => {
  const j = (etat.jardin ||= {});
  j.inv ||= {}; j.pose ||= {}; j.gagnes ||= {}; j.achats ||= { jour: 0, types: [] };
  return j;
};
export const jardin = J;

// Recopie dans le jardin les audiences gagnées (2 : sans perdre une vie). Rend les clés nouvelles.
// completes(m) dit si toutes les chambres de la matière sont gagnées.
export function recolter(completes = () => false) {
  const j = J(); const neuves = [];
  const noter = (cle, v) => { if (!(j.gagnes[cle] >= v)) { if (!j.gagnes[cle]) neuves.push(cle); j.gagnes[cle] = v; } };
  for (const m of ['admin', 'oblig', 'intro', 'constit']) {
    const zones = M(m)?.zones; if (!zones) continue;
    for (const z of zones.gagnees || []) noter(cleChambre(m, z), (zones.parfaites || []).includes(z) ? 2 : 1);
    if ((zones.gagnees || []).length && completes(m)) noter(cleChambre(m, 'fin'), 1);
  }
  return neuves;
}
export const aPlacer = () => {
  const j = J();
  const monuments = Object.keys(j.gagnes).filter((cle) => !j.pose[cle]).map((cle) => ({ cle, type: typeDe(cle), n: 1, or: j.gagnes[cle] === 2 }));
  const objets = Object.entries(j.inv).filter(([t, n]) => n > 0 && OBJETS[t]).map(([type, n]) => ({ cle: null, type, n }));
  return [...monuments, ...objets];
};

// --- Le terrain : un quadrillage vide de 64 cases de côté, l'origine au milieu --------------------------------
// Deux couches : le sol (les cases de terrain) et ce qui est posé dessus. Un objet posé dans le vide apporte son sol.
export const BORD = 32;
const hasard = (a, b, c = 0) => { let h = (a * 374761393 + b * 668265263 + c * 2147483647) | 0; h = Math.imul(h ^ (h >>> 13), 1274126177); return ((h ^ (h >>> 16)) >>> 0) / 4294967296; };
export { hasard };
const recouvre = (a, b) => a.x < b.x + b.n && a.x + a.n > b.x && a.y < b.y + b.n && a.y + a.n > b.y;
export const poses = (j = J()) => Object.entries(j.pose).map(([id, [type, x, y, biome]]) => ({ id, type, x, y, n: cotes(type), biome: biome in BIOMES ? biome : biomeNatif(type), or: j.gagnes[id] === 2, sol: estSol(type) }));
// Le biome visible de chaque case : celui du terrain, sinon celui qu'apporte l'objet.
export function carteDuSol(liste = poses()) {
  const c = new Map();
  for (const o of liste) if (!o.sol && !o.plan) for (let i = 0; i < o.n; i++) for (let k = 0; k < o.n; k++) c.set(`${o.x + i},${o.y + k}`, { biome: o.biome, dessus: true });
  for (const o of liste) if (o.sol) { const k = `${o.x},${o.y}`; c.set(k, { biome: o.biome, dessus: c.has(k), id: o.id }); }
  return c;
}
// --- Le motif de chaque case de terrain ---------------------------------------------------------------------------------
// Une case sur deux porte un motif, l'autre respire (herbes, galets, rides). Le motif dépend de la place : deux voisines
// ne se ressemblent jamais, et une case entourée de son propre biome peut cacher une surprise (7 et 8).
const COTES4 = [[1, 0], [0, 1], [-1, 0], [0, -1]];
const mod = (a, n) => ((a % n) + n) % n;
export function motif(x, y, biome, sol) {
  const g = SOLS.indexOf(biome) + 1; const rang = (a, b) => Math.floor((a + b) / 2) + 2 * Math.floor((a - b) / 2) + g;
  const impaire = mod(x + y, 2) === 1;
  // Une case calme sur huit reçoit quand même un motif, différent de ses quatre voisins.
  if (impaire && hasard(x, y, 20 + g) > .12) return 'abc'[mod(rang(x, y), 3)];
  const pris = impaire ? COTES4.map(([a, b]) => 1 + mod(rang(x + a, y + b), 6)) : [];
  if (!impaire && COTES4.every(([a, b]) => sol.get(`${x + a},${y + b}`)?.biome === biome) && hasard(x, y, 40 + g) < .22) return hasard(x, y, 60 + g) < .5 ? 7 : 8;
  let m = 1 + mod(rang(x, y), 6); while (pris.includes(m)) m = 1 + (m % 6);
  return m;
}
// --- Ce qui se raccorde ----------------------------------------------------------------------------------------------------
const typeEn = (liste, x, y) => liste.find((q) => !q.sol && !q.plan && x >= q.x && x < q.x + q.n && y >= q.y && y < q.y + q.n);
// Le pont enjambe le ruisseau : il suit l'autre axe.
export function sensDuPont(o, liste) {
  const a = (i) => typeEn(liste, o.x + COTES4[i][0], o.y + COTES4[i][1])?.type;
  if (a(1) === 'ruisseau' || a(3) === 'ruisseau') return 'x';
  if (a(0) === 'ruisseau' || a(2) === 'ruisseau') return 'y';
  return a(1) === 'allee' || a(3) === 'allee' ? 'y' : 'x';
}
// Le numéro du raccord : 1 vers x+, 2 vers y+, 4 vers x-, 8 vers y-.
export function raccord(o, liste, sol = null) {
  if (o.type === 'pont') return `pont-${sensDuPont(o, liste)}`;
  let m = 0;
  COTES4.forEach(([dx, dy], i) => {
    const q = typeEn(liste, o.x + dx, o.y + dy); const axe = i % 2 ? 'y' : 'x';
    const relie = q?.type === o.type || (q?.type === 'pont' && (o.type === 'allee' ? sensDuPont(q, liste) === axe : o.type === 'ruisseau' && sensDuPont(q, liste) !== axe)) || (o.type === 'ruisseau' && !q && sol?.get(`${o.x + dx},${o.y + dy}`)?.biome === 'mer') || (o.type === 'ruisseau' && q?.type === 'mare');
    if (relie) m |= 1 << i;
  });
  return `${o.type}-${m}`;
}
export const surTerrain = (type, x, y, liste = poses()) => { const n = cotes(type); const sols = liste.filter((o) => o.sol); for (let i = 0; i < n; i++) for (let k = 0; k < n; k++) if (!sols.some((o) => o.x === x + i && o.y === y + k)) return false; return true; };
export function peutPoser(type, x, y, sauf = null, liste = poses()) {
  const n = cotes(type); const sol = estSol(type);
  if (x < -BORD || y < -BORD || x + n > BORD || y + n > BORD) return false;
  // Un bateau ou un rocher ne se pose que sur l'eau, ou dans le vide.
  if (OBJETS[type]?.marin && liste.some((o) => o.sol && o.biome !== 'mer' && recouvre({ x, y, n }, o))) return false;
  // Ni ruisseau, ni allée, ni clôture au milieu de la mer.
  if (OBJETS[type]?.raccord && liste.some((o) => o.sol && o.biome === 'mer' && recouvre({ x, y, n }, o))) return false;
  return !liste.some((o) => o.id !== sauf && !o.plan && o.sol === sol && recouvre({ x, y, n }, o));
}
// Le biome proposé quand on tient un objet : celui des cases voisines s'il y en a, sinon le sien.
export function biomeConseille(type, x, y, liste = poses()) {
  if (OBJETS[type]?.marin) return 'mer';
  const c = carteDuSol(liste); const n = cotes(type); const voix = {};
  for (let i = -1; i <= n; i++) for (let k = -1; k <= n; k++) { const v = c.get(`${x + i},${y + k}`); if (v) voix[v.biome] = (voix[v.biome] || 0) + 1; }
  return Object.entries(voix).sort((a, b) => b[1] - a[1])[0]?.[0] || biomeNatif(type);
}
// La place libre la plus proche du point donné, avec une case de marge autour des monuments.
// Un téléphone est étroit : on s'éloigne vers le haut et le bas de l'écran avant les côtés.
export function placeLibre(type, cx = 0, cy = 0, sauf = null) {
  const n = cotes(type); const liste = poses(); const marge = n > 1 ? 1 : 0;
  const essais = [];
  for (let dx = -14; dx <= 14; dx++) for (let dy = -14; dy <= 14; dy++) essais.push([dx, dy, Math.hypot((dx + dy) * 1.25, (dx - dy) * .8)]);
  essais.sort((a, b) => a[2] - b[2]);
  for (const [dx, dy] of essais) {
    const x = cx + dx; const y = cy + dy;
    if (marge && liste.some((o) => o.id !== sauf && !o.sol && recouvre({ x: x - marge, y: y - marge, n: n + 2 * marge }, o))) continue;
    if (peutPoser(type, x, y, sauf, liste)) return { x, y };
  }
  return null;
}
const nouvelId = () => `o${Date.now().toString(36)}${Math.floor(Math.random() * 1296).toString(36)}`;
// Pose un monument (par sa clé), un objet de l'inventaire, ou déplace ce qui est déjà là (id).
export function poser({ id = null, cle = null, type, x, y, biome = null }) {
  const j = J();
  if (!peutPoser(type, x, y, id)) return null;
  const qui = id || cle || (estSol(type) ? `t${x}_${y}` : nouvelId());
  if (!id && !cle) { if (!(j.inv[type] > 0)) return null; j.inv[type]--; }
  j.pose[qui] = [type, x, y, OBJETS[type]?.marin ? 'mer' : biome in BIOMES ? biome : biomeNatif(type)];
  return qui;
}
export function peindre(id, biome) { const p = J().pose[id]; if (p && biome in BIOMES && !OBJETS[p[0]]?.marin) p[3] = biome; }
export function ranger(id) {
  const j = J(); const p = j.pose[id]; if (!p) return;
  delete j.pose[id];
  if (!j.gagnes[id]) j.inv[p[0]] = (j.inv[p[0]] || 0) + 1;
}
// Le jardin de départ : les monuments déjà gagnés, reliés par de la prairie, ou un petit carré d'herbe.
export function planter(cles) {
  const j = J();
  for (const cle of cles) { const type = typeDe(cle); const l = placeLibre(type); if (l) poser({ cle, type, ...l, biome: 'prairie' }); }
  const c = carteDuSol(); const cases = new Set();
  if (c.size) { for (const o of poses()) for (let i = -1; i <= o.n; i++) for (let k = -1; k <= o.n; k++) cases.add(`${o.x + i},${o.y + k}`); } else for (let x = -1; x <= 1; x++) for (let y = -1; y <= 1; y++) cases.add(`${x},${y}`);
  for (const k of cases) { if (c.has(k)) continue; const [x, y] = k.split(',').map(Number); j.pose[`t${x}_${y}`] = ['terrain', x, y, 'prairie']; }
}
// Une séance finie rapporte une case de terrain, trois par jour au plus.
export const CASES_PAR_JOUR = 3;
export function gagnerCase() {
  const j = J(); const r = j.recus?.jour === jour() ? j.recus : { jour: jour(), n: 0 };
  if (r.n >= CASES_PAR_JOUR) return false;
  j.recus = { jour: r.jour, n: r.n + 1 }; j.inv.terrain = (j.inv.terrain || 0) + 1;
  return true;
}

// --- La boutique du jour -------------------------------------------------------------------------------------------
// Toujours en vente : le terrain, le ruisseau et l'allée. En plus, un objet par biome et par jour.
export const LOT = { n: 5, prix: 12 };
const PERMANENTS = Object.keys(OBJETS).filter((k) => OBJETS[k].suite);
const FAMILLES = Object.keys(BIOMES).map((b) => Object.keys(OBJETS).filter((k) => OBJETS[k].biome === b && !OBJETS[k].suite));
function paquet(liste, n, graine) {
  const l = [...liste];
  for (let i = l.length - 1; i > 0; i--) { const k = Math.floor(hasard(n, i, graine) * (i + 1)); [l[i], l[k]] = [l[k], l[i]]; }
  return l;
}
export function rayonDuJour(j = jour()) {
  const liste = FAMILLES.map((f, g) => paquet(f, Math.floor(j / f.length), g + 7)[j % f.length]);
  // Le dimanche, l'objet du jour est à moitié prix ; les autres jours, trente pour cent de moins.
  const dimanche = new Date(j * 864e5).getUTCDay() === 0;
  const vedette = liste[Math.floor(hasard(j, 3, 11) * liste.length)];
  const deja = J().achats.jour === j ? J().achats.types : [];
  const article = (type) => {
    const o = OBJETS[type]; const promo = type === vedette && !deja.includes(type); const remise = promo ? (dimanche ? 50 : 30) : 0;
    return { type, ...o, remise, plein: o.prix, prix: remise ? Math.max(1, Math.round(o.prix * (1 - remise / 100))) : o.prix, vedette: type === vedette };
  };
  return { vedette: article(vedette), autres: liste.filter((t) => t !== vedette).map(article), permanents: PERMANENTS.map(article) };
}
export function acheterObjet(type, lot = 1) {
  const r = rayonDuJour(); const a = [r.vedette, ...r.autres, ...r.permanents].find((x) => x.type === type);
  const prix = lot > 1 && type === 'terrain' ? LOT.prix : a?.prix; const n = lot > 1 && type === 'terrain' ? LOT.n : 1;
  if (!a || etat.jetons < prix) return false;
  const j = J();
  etat.jetons -= prix; j.inv[type] = (j.inv[type] || 0) + n;
  if (j.achats.jour !== jour()) j.achats = { jour: jour(), types: [] };
  if (!j.achats.types.includes(type)) j.achats.types.push(type);
  return true;
}
// Ce qui reste avant minuit, heure de Paris.
export function avantMinuit(d = new Date()) {
  const [hh, mm] = new Intl.DateTimeFormat('fr-FR', { timeZone: 'Europe/Paris', hour: '2-digit', minute: '2-digit', hourCycle: 'h23' }).format(d).split(':').map(Number);
  const reste = 1440 - hh * 60 - mm;
  return reste >= 60 ? `${Math.floor(reste / 60)} h` : `${reste} min`;
}

// --- Ce que voient les amis -------------------------------------------------------------------------------------------
// Le résumé envoyé aux amis n'accepte que de courtes chaînes (60 caractères) : quatre caractères par objet,
// et quatre par suite de cases de terrain du même biome.
const A64 = 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789-_';
// L'ordre ne doit jamais changer : on ajoute seulement à la fin.
const CODES = ['ruisseau', 'allee', 'rosiers', 'lavande', 'buis', 'banc', 'pin', 'tilleul', 'parasol', 'reverbere', 'bonhomme', 'morris', 'niche', 'vipere', 'dirigeable', 'mare', 'chene', 'fontaine',
  'wagonnet', 'paravent', 'avion', 'kiosque', 'voiture', 'barbier', 'bac', 'portail', 'canal', 'pioche', 'cheval', 'photo', 'chevalet', 'pompe', 'lettres', 'code', 'liberte', 'urne', 'justice', 'arche', 'colonne', 'horloge', 'stele',
  'champignons', 'sapins', 'cabane', 'sapinsneige', 'igloo', 'cypres', 'olivier', 'moulin', 'barque', 'palmier', 'phare', 'rocher', 'bouee', 'voilier', 'ile', 'pont', 'cloture', 'haie', 'muret'];
const PAR_CHAINE = 15; const CHAINES = 9;
const enChaines = (l, lettre) => { const o = {}; for (let k = 0; k * PAR_CHAINE < l.length && k < CHAINES; k++) o[`${lettre}${k + 1}`] = l.slice(k * PAR_CHAINE, (k + 1) * PAR_CHAINE).join(''); return o; };
export function coderJardin() {
  const l = poses(); const sols = l.filter((o) => o.sol).sort((a, b) => a.y - b.y || a.x - b.x); const suites = [];
  for (const o of sols) { const d = suites[suites.length - 1]; if (d && d.y === o.y && d.biome === o.biome && d.x + d.long === o.x && d.long < 63) d.long++; else suites.push({ x: o.x, y: o.y, biome: o.biome, long: 1 }); }
  suites.sort((a, b) => b.long - a.long);
  const objets = l.filter((o) => !o.sol).sort((a, b) => b.n - a.n);
  return { ...enChaines(objets.map((p) => A64[SOLS.indexOf(p.biome) * 2 + (p.or ? 1 : 0)] + A64[CODES.indexOf(p.type)] + A64[p.x + BORD] + A64[p.y + BORD]), 'j'),
    ...enChaines(suites.map((s) => A64[SOLS.indexOf(s.biome)] + A64[s.x + BORD] + A64[s.y + BORD] + A64[s.long]), 't') };
}
export function lireJardin(resume) {
  const l = []; const quatre = (lettre, f) => { for (let k = 1; k <= CHAINES; k++) { const s = resume?.[`${lettre}${k}`]; if (typeof s === 'string') for (const [q] of s.matchAll(/[\w-]{4}/g)) f([...q].map((c) => A64.indexOf(c))); } };
  quatre('t', ([b, x, y, long]) => { if (SOLS[b]) for (let i = 0; i < long; i++) l.push({ id: `v${l.length}`, type: 'terrain', x: x - BORD + i, y: y - BORD, n: 1, biome: SOLS[b], or: false, sol: true }); });
  quatre('j', ([b, t, x, y]) => { const type = CODES[t]; if (type && SOLS[b >> 1]) l.push({ id: `v${l.length}`, type, x: x - BORD, y: y - BORD, n: cotes(type), biome: SOLS[b >> 1], or: b % 2 === 1, sol: false }); });
  return l;
}
