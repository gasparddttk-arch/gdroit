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

// Les objets de la boutique. n : côté en cases. Les prix sont en jetons, une journée en rapporte trente au plus par matière.
export const OBJETS = {
  allee: { nom: 'Une dalle', prix: 4, n: 1, plat: true, txt: 'Pour tracer des allées. Toujours en vente.' },
  rosiers: { nom: 'Les rosiers', prix: 12, n: 1, txt: 'Trois rosiers dans un bac de pierre.' },
  lavande: { nom: 'La lavande', prix: 14, n: 1, txt: 'Trois rangs, du côté de la garrigue ou ailleurs.' },
  buis: { nom: 'Le buis taillé', prix: 15, n: 1, txt: 'Dans sa caisse bleue.' },
  banc: { nom: 'Le banc du lecteur', prix: 18, n: 1, txt: 'Quelqu’un y a oublié ses codes.' },
  pin: { nom: 'Le sapin', prix: 20, n: 1, txt: 'Il tient toute l’année.' },
  tilleul: { nom: 'Le tilleul', prix: 22, n: 1, txt: 'Un peu d’ombre pour réviser.' },
  parasol: { nom: 'Le parasol', prix: 26, n: 1, txt: 'Un drap, un livre, et le code dans le sac.' },
  reverbere: { nom: 'Le réverbère de Bordeaux', prix: 30, n: 1, ref: 'CE, 30 mars 1916, Compagnie générale d’éclairage de Bordeaux', txt: 'Le prix du charbon s’envole pendant la guerre. La compagnie doit continuer, et la ville l’indemnise : c’est l’imprévision.' },
  bonhomme: { nom: 'Le bonhomme en robe', prix: 35, n: 1, txt: 'Avocat au barreau des neiges.' },
  morris: { nom: 'La colonne de Benjamin', prix: 38, n: 1, ref: 'CE, 19 mai 1933, Benjamin', txt: 'Le maire de Nevers interdit une conférence littéraire. L’interdiction allait trop loin : elle est annulée.' },
  niche: { nom: 'La niche de Thérond', prix: 40, n: 1, ref: 'CE, 4 mars 1910, Thérond', txt: 'Montpellier confie à M. Thérond la capture des chiens errants. C’est un service public.' },
  vipere: { nom: 'La vipère de Terrier', prix: 45, n: 1, ref: 'CE, 6 févr. 1903, Terrier', txt: 'Le département promet une prime par vipère tuée, puis refuse de payer.' },
  dirigeable: { nom: 'Le ballon de Clément-Bayard', prix: 60, n: 1, ref: 'Cass. req., 3 août 1915, Clément-Bayard', txt: 'Un voisin dresse des piques pour crever les dirigeables. C’est un abus de droit.' },
  mare: { nom: 'La mare aux nénuphars', prix: 90, n: 2, txt: 'Quatre cases d’eau, et une grenouille.' },
  chene: { nom: 'Le chêne de Saint Louis', prix: 100, n: 2, txt: 'Joinville raconte que le roi rendait la justice sous un chêne, à Vincennes.' },
  fontaine: { nom: 'La fontaine du Palais', prix: 120, n: 2, txt: 'La pièce maîtresse. Il faut économiser.' },
};
export const estMonument = (type) => type in MONUMENTS;
export const cotes = (type) => (estMonument(type) ? 2 : OBJETS[type]?.n || 1);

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

// --- Le terrain : 64 cases de côté, l'origine au milieu ---------------------------------------------------------
export const BORD = 32;
const hasard = (a, b, c = 0) => { let h = (a * 374761393 + b * 668265263 + c * 2147483647) | 0; h = Math.imul(h ^ (h >>> 13), 1274126177); return ((h ^ (h >>> 16)) >>> 0) / 4294967296; };
export { hasard };
function bruit(x, y, g = 0) {
  const i = Math.floor(x); const j = Math.floor(y); const u = x - i; const v = y - j;
  const a = u * u * (3 - 2 * u); const b = v * v * (3 - 2 * v);
  const p = (q, r) => hasard(q, r, g) * 2 - 1;
  return (p(i, j) * (1 - a) + p(i + 1, j) * a) * (1 - b) + (p(i, j + 1) * (1 - a) + p(i + 1, j + 1) * a) * b;
}
export { bruit };
const R2 = Math.SQRT2;
// À l'écran : la neige en haut, la garrigue en bas, le sous-bois à gauche, le rivage puis la mer à droite.
export function biomes(x, y) {
  const droite = (x + y) / R2; const bas = (x - y) / R2;
  const n1 = bruit(x / 5, y / 5, 1) * 2.6; const n2 = bruit(x / 5, y / 5, 2) * 2.6;
  const e = (d) => Math.exp(Math.min(20, d));
  const w = { prairie: 1, neige: e((-bas - 10.5 + n1) * 1.15), garrigue: e((bas - 10.5 + n2) * 1.15), sousbois: e((-droite - 6.5 + n2) * 1.3), rivage: e((droite - 6.5 + n1) * 1.3) };
  let t = 0; for (const k in w) t += w[k];
  for (const k in w) w[k] /= t;
  // La mer commence après la plage.
  w.mer = w.rivage * Math.min(1, Math.max(0, (droite - 13.5 + n2 * .8) / .7));
  return w;
}
export const biomeDe = (x, y) => { const w = biomes(x, y); if (w.mer > .45) return 'mer'; let q = 'prairie'; for (const k of ['neige', 'garrigue', 'sousbois', 'rivage']) if (w[k] > w[q]) q = k; return q; };

const recouvre = (a, b) => a.x < b.x + b.n && a.x + a.n > b.x && a.y < b.y + b.n && a.y + a.n > b.y;
export const poses = (j = J()) => Object.entries(j.pose).map(([id, [type, x, y]]) => ({ id, type, x, y, n: cotes(type), or: j.gagnes[id] === 2, plat: Boolean(OBJETS[type]?.plat) }));
export function peutPoser(type, x, y, sauf = null, liste = poses()) {
  const n = cotes(type);
  if (x < -BORD || y < -BORD || x + n > BORD || y + n > BORD) return false;
  for (let i = 0; i < n; i++) for (let k = 0; k < n; k++) if (biomeDe(x + i + .5, y + k + .5) === 'mer') return false;
  return !liste.some((o) => o.id !== sauf && recouvre({ x, y, n }, o));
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
    if (marge && liste.some((o) => o.id !== sauf && recouvre({ x: x - marge, y: y - marge, n: n + 2 * marge }, o))) continue;
    if (peutPoser(type, x, y, sauf, liste)) return { x, y };
  }
  return null;
}
const nouvelId = () => `o${Date.now().toString(36)}${Math.floor(Math.random() * 1296).toString(36)}`;
// Pose un monument (par sa clé), un objet de l'inventaire, ou déplace ce qui est déjà là (id).
export function poser({ id = null, cle = null, type, x, y }) {
  const j = J();
  if (!peutPoser(type, x, y, id)) return null;
  const qui = id || cle || nouvelId();
  if (!id && !cle) { if (!(j.inv[type] > 0)) return null; j.inv[type]--; }
  j.pose[qui] = [type, x, y];
  return qui;
}
export function ranger(id) {
  const j = J(); const p = j.pose[id]; if (!p) return;
  delete j.pose[id];
  if (!j.gagnes[id]) j.inv[p[0]] = (j.inv[p[0]] || 0) + 1;
}

// --- La boutique du jour -------------------------------------------------------------------------------------------
// Seize objets tournent : quatre par jour, tous passés en quatre jours, puis un nouvel ordre.
const TOURNANTS = Object.keys(OBJETS).filter((k) => k !== 'allee');
function paquet(n) {
  const l = [...TOURNANTS];
  for (let i = l.length - 1; i > 0; i--) { const k = Math.floor(hasard(n, i, 7) * (i + 1)); [l[i], l[k]] = [l[k], l[i]]; }
  return l;
}
export function rayonDuJour(j = jour()) {
  const parJour = 4; const jours = Math.ceil(TOURNANTS.length / parJour);
  const n = Math.floor(j / jours);
  const liste = paquet(n).slice((j - n * jours) * parJour, (j - n * jours + 1) * parJour);
  // Le dimanche, l'objet du jour est à moitié prix ; les autres jours, trente pour cent de moins.
  const dimanche = new Date(j * 864e5).getUTCDay() === 0;
  const vedette = liste[Math.floor(hasard(j, 3, 11) * liste.length)];
  const deja = J().achats.jour === j ? J().achats.types : [];
  return [vedette, ...liste.filter((t) => t !== vedette), 'allee'].map((type) => {
    const o = OBJETS[type]; const remise = type === vedette ? (dimanche ? 50 : 30) : 0;
    const promo = remise > 0 && !deja.includes(type);
    return { type, ...o, remise: promo ? remise : 0, plein: o.prix, prix: promo ? Math.max(1, Math.round(o.prix * (1 - remise / 100))) : o.prix, vedette: type === vedette, acheteAujourdhui: deja.includes(type) };
  });
}
export function acheterObjet(type) {
  const a = rayonDuJour().find((x) => x.type === type);
  if (!a || etat.jetons < a.prix) return false;
  const j = J();
  etat.jetons -= a.prix; j.inv[type] = (j.inv[type] || 0) + 1;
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
// Le résumé envoyé aux amis n'accepte que de courtes chaînes (60 caractères) : quatre caractères par objet.
const A64 = 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789-_';
// L'ordre ne doit jamais changer : on ajoute seulement à la fin.
const CODES = ['allee', 'rosiers', 'lavande', 'buis', 'banc', 'pin', 'tilleul', 'parasol', 'reverbere', 'bonhomme', 'morris', 'niche', 'vipere', 'dirigeable', 'mare', 'chene', 'fontaine',
  'wagonnet', 'paravent', 'avion', 'kiosque', 'voiture', 'barbier', 'bac', 'portail', 'canal', 'pioche', 'cheval', 'photo', 'chevalet', 'pompe', 'lettres', 'code', 'liberte', 'urne', 'justice', 'arche', 'colonne', 'horloge', 'stele'];
const PAR_CHAINE = 15; const CHAINES = 8;
export function coderJardin() {
  const l = poses().sort((a, b) => cotes(b.type) - cotes(a.type)).slice(0, PAR_CHAINE * CHAINES);
  const o = {};
  for (let k = 0; k * PAR_CHAINE < l.length; k++) o[`j${k + 1}`] = l.slice(k * PAR_CHAINE, (k + 1) * PAR_CHAINE).map((p) => `${p.or ? 'o' : 'n'}${A64[CODES.indexOf(p.type)]}${A64[p.x + BORD]}${A64[p.y + BORD]}`).join('');
  return o;
}
export function lireJardin(resume) {
  const l = [];
  for (let k = 1; k <= CHAINES; k++) {
    const s = resume?.[`j${k}`]; if (typeof s !== 'string') continue;
    for (const [, or, t, x, y] of s.matchAll(/([no])([\w-])([\w-])([\w-])/g)) {
      const type = CODES[A64.indexOf(t)]; if (!type) continue;
      l.push({ id: `v${l.length}`, type, x: A64.indexOf(x) - BORD, y: A64.indexOf(y) - BORD, n: cotes(type), or: or === 'o', plat: Boolean(OBJETS[type]?.plat) });
    }
  }
  return l;
}
