// Progression : enregistrée sur le téléphone, avec une copie de secours et un export.
const CLE = 'arrets-admin.v1';

export const RANGS = [
  { xp: 0, nom: 'Auditeur de 2e classe' },
  { xp: 300, nom: 'Auditeur de 1re classe' },
  { xp: 900, nom: 'Maître des requêtes' },
  { xp: 2000, nom: 'Conseiller d’État' },
  { xp: 4000, nom: 'Président de chambre' },
  { xp: 7000, nom: 'Président de section' },
  { xp: 11000, nom: 'Président adjoint du contentieux' },
  { xp: 16000, nom: 'Vice-président du Conseil d’État' },
];

// Chaque matière a sa carrière. La carrière générale additionne les deux.
export const RANGS_OBLIG = [
  { xp: 0, nom: 'Auditeur à la Cour de cassation' },
  { xp: 300, nom: 'Conseiller référendaire' },
  { xp: 900, nom: 'Avocat général référendaire' },
  { xp: 2000, nom: 'Conseiller à la Cour de cassation' },
  { xp: 4000, nom: 'Doyen de chambre' },
  { xp: 7000, nom: 'Président de chambre' },
  { xp: 11000, nom: 'Procureur général' },
  { xp: 16000, nom: 'Premier président' },
];
export const RANGS_GENERAL = [
  { xp: 0, nom: 'Étudiant' },
  { xp: 600, nom: 'Licencié en droit' },
  { xp: 1800, nom: 'Diplômé de master' },
  { xp: 4000, nom: 'Docteur en droit' },
  { xp: 8000, nom: 'Maître de conférences' },
  { xp: 14000, nom: 'Professeur agrégé' },
  { xp: 22000, nom: 'Doyen de la faculté' },
];
export const MATIERES = [
  { id: 'admin', nom: 'Droit administratif', institution: 'Conseil d’État', rangs: RANGS },
  { id: 'oblig', nom: 'Droit des obligations', institution: 'Cour de cassation', rangs: RANGS_OBLIG },
  { id: 'intro', nom: 'Introduction au droit', institution: 'Cour de cassation', rangs: RANGS_OBLIG, annee: 'L1' },
  { id: 'constit', nom: 'Droit constitutionnel', institution: 'Conseil constitutionnel', rangs: RANGS_OBLIG, annee: 'L1' },
];
export const matiereDe = (id) => MATIERES.find((m) => m.id === id);

// Pièces : au plus 2 par épreuve, soit 10 pour une séance de cinq minutes, et 30 par jour et par matière.
export const PLAFOND_JOUR = 30;
export const PIECES_EPREUVE = 2;
export const PRIX_DUNK = { infini: 300 };
// Le sceau du jour : assez de réussite, ou assez de fiches reprises.
export const SCEAU_REUSSITE = 0.6;
export const SCEAU_FICHES = 5;
// La prime de maîtrise : une fois par fiche, hors plafond, après quatre montées sur quatre jours.
export const PRIME_MAITRISE = 10;

export const ETAPES_SERIE = [7, 30, 100];
export const INTERVALLES = [0, 1, 2, 4, 9, 21, 45];
export const TITRES_CARTE = ['Inconnu', 'Brouillon', 'Note', 'Conclusions', 'Délibéré', 'Grand arrêt'];

export const TROPHEES = [
  { id: 'premier', nom: 'Première audience', txt: 'Terminer une séance' },
  { id: 'sansfaute', nom: 'Sans faute', txt: 'Finir une séance à 100 %' },
  { id: 'combo10', nom: 'Dix de suite', txt: 'Enchaîner dix bonnes réponses' },
  { id: 'serie7', nom: 'Une semaine de séances', txt: 'Tenir une série de 7 jours' },
  { id: 'serie30', nom: 'Un mois de séances', txt: 'Tenir une série de 30 jours' },
  { id: 'serie100', nom: 'Cent jours au Palais', txt: 'Tenir une série de 100 jours' },
  { id: 'carte10', nom: 'Dix conclusions', txt: 'Monter 10 arrêts au niveau Conclusions' },
  { id: 'grand10', nom: 'Dix grands arrêts', txt: 'Monter 10 arrêts au niveau Grand arrêt' },
  { id: 'grand50', nom: 'Le recueil', txt: 'Monter 50 arrêts au niveau Grand arrêt' },
  { id: 'jumeaux', nom: 'Faux jumeaux démasqués', txt: 'Maîtriser toute une famille de faux jumeaux' },
  { id: 'boss1', nom: 'Audience solennelle', txt: 'Gagner une audience solennelle' },
  { id: 'bossParfait', nom: 'Chambre sans faute', txt: 'Gagner une audience sans perdre une vie' },
  { id: 'bossTous', nom: 'Toutes les chambres', txt: 'Gagner les neuf audiences du cours' },
  { id: 'juge10', nom: 'Dix décisions', txt: 'Juger dix affaires sans erreur' },
  { id: 'plan5', nom: 'Le bon œil', txt: 'Réussir cinq fois Le bon plan' },
  { id: 'archi5', nom: 'Maître d’œuvre', txt: 'Réussir cinq fois Architecte' },
  { id: 'vp', nom: 'Vice-président', txt: 'Atteindre le dernier grade du Conseil d’État' },
  { id: 'cas10', nom: 'Dix jugements', txt: 'Résoudre dix cas pratiques sans erreur' },
  { id: 'frise5', nom: 'Le sens de l’histoire', txt: 'Réussir cinq frises sans erreur' },
  { id: 'art30', nom: 'Code en poche', txt: 'Monter 30 articles au niveau Conclusions' },
  { id: 'pp', nom: 'Premier président', txt: 'Atteindre le dernier grade de la Cour de cassation' },
  { id: 'deux', nom: 'Deux matières', txt: 'Gagner des pièces dans les deux matières le même jour' },
  { id: 'dunk5', nom: 'Premier dunk', txt: 'Réussir 5 paniers de suite' },
  { id: 'dunk25', nom: 'Dans la raquette', txt: 'Réussir 25 paniers de suite' },
  { id: 'doyen', nom: 'Doyen', txt: 'Atteindre le dernier grade de la carrière générale' },
];

export const BOUTIQUE = [
  { id: 'sursis', nom: 'Sursis', prix: 60, txt: 'Protège ta série un jour sans jouer. Cinq au maximum.', max: 5 },
  { id: 'recusation', nom: 'Récusation', prix: 15, txt: 'Retire une mauvaise réponse d’une question.' },
  { id: 'indice', nom: 'Note du rapporteur', prix: 10, txt: 'Affiche un indice sur la question, en droit administratif.', admin: true },
  { id: 'prorogation', nom: 'Prorogation', prix: 10, txt: 'Ajoute 15 secondes quand il faut relier.' },
  { id: 'passe', nom: 'Passe-droit', prix: 120, txt: 'Ouvre la prochaine chambre sans gagner l’audience.' },
];

// Chaque tenue change l'habillage de toute l'appli. Une nouvelle tenue s'ajoute ici et dans le CSS.
export const THEMES = [
  { id: 'palais', nom: 'Bento Palais', prix: 0, txt: 'L’encre du Palais, des tuiles franches, l’or et la cire' },
  { id: 'verre', nom: 'Verre lumineux', prix: 300, txt: 'Des tuiles de verre, des halos qui dérivent, l’or qui brille' },
  { id: 'pastel', nom: 'Pastel jour', prix: 200, txt: 'Le Palais en plein jour, des cartes douces' },
  { id: 'rose', nom: 'Rose', prix: 200, txt: 'Le livre rose de Lexou, les canettes de Ratio, et Slay Diva' },
];
const ANCIENNES_TENUES = { tapis: 150, robe: 150, pourpre: 300 };

export const INSIGNES = [
  { id: 'aucun', nom: 'Sans insigne', prix: 0, txt: 'La sobriété de l’auditeur' },
  { id: 'plume', nom: 'La plume', prix: 80, txt: 'Pour les rapporteurs' },
  { id: 'balance', nom: 'La balance', prix: 80, txt: 'Pour ceux qui pèsent leurs moyens' },
  { id: 'colonne', nom: 'La colonne', prix: 120, txt: 'Pour les bâtisseurs de plans' },
  { id: 'laurier', nom: 'Le laurier', prix: 250, txt: 'Pour les grands arrêts' },
];

export const DECORS = [
  { id: 'aucun', nom: 'Bureau nu', prix: 0, txt: 'Le fronton en filigrane, la sobriété' },
  { id: 'arcades', nom: 'Les galeries', prix: 100, txt: 'Les arcades du Palais-Royal. Ta série prend la forme d’une arche' },
  { id: 'jardin', nom: 'Le jardin', prix: 100, txt: 'Les tilleuls taillés. Des feuilles tombent, ta barre de grade pousse une feuille' },
  { id: 'buren', nom: 'Les colonnes', prix: 180, txt: 'La cour d’honneur. Des colonnes rayées montent, ta série prend des rayures' },
];

let decalage = 0;
export const fixerDecalage = (n) => { decalage = n; };

// Le jour change à minuit, heure de Paris, où que soit le téléphone.
export function jour(d = new Date()) {
  const s = new Intl.DateTimeFormat('en-CA', { timeZone: 'Europe/Paris', year: 'numeric', month: '2-digit', day: '2-digit' }).format(d);
  const [a, m, j] = s.split('-').map(Number);
  return Math.floor(Date.UTC(a, m - 1, j) / 864e5) + decalage;
}

// Les obligations ont leur propre progression ; l'administratif garde la sienne à la racine de l'état,
// ce qui laisse intactes les progressions et les sauvegardes déjà faites.
const zonesVierges = () => ({ ouvertes: [1, 2], gagnees: [], parfaites: [] });
const matiereVierge = () => ({
  xp: 0, arrets: {}, erreurs: {}, enCours: null, gains: { jour: null, n: 0 },
  zones: zonesVierges(), parEquipe: {},
});

function etatInitial() {
  return {
    v: 1, cree: jour(), xp: 0, jetons: 30,
    annee: null, equipeL1: 3,
    matiere: 'admin', equipe: 2, equipeChoisie: false, adminEquipe: 2, adminParEquipe: {}, gains: { jour: null, n: 0 },
    oblig: matiereVierge(),
    intro: matiereVierge(),
    constit: matiereVierge(),
    signalements: [],
    dunk: { infini: false, record: 0, parties: 0, paniers: 0 },
    serie: { n: 0, dernier: null, record: 0 },
    jours: {}, rompue: null, coffres: {},
    arrets: {},
    zones: { ouvertes: [1, 2], gagnees: [], parfaites: [] },
    inv: { sursis: 1, recusation: 2, indice: 2, prorogation: 2, passe: 0 },
    themes: ['palais'], theme: 'palais',
    insignes: ['aucun'], insigne: 'aucun',
    decors: ['aucun'], decor: 'aucun',
    enCours: null,
    trophees: {},
    stats: { seances: 0, parfaites: 0, comboMax: 0, juge: 0, plan: 0, archi: 0, cas: 0, frise: 0 },
    reglages: { son: true, toutOuvert: false, effets: true, vibration: true, sonSilencieux: false, install: null, installeCompte: false, podiumVu: null },
    defi: { jour: null, fini: false },
    compte: { id: null, email: null, pseudo: null, acces: null, sync: 0 },
    modifie: 0,
    semaine: { debut: 0, xp: 0 },
    cadeaux: [],
    partiels: { dates: {}, sans: {} },
    jardin: { inv: {}, pose: {}, gagnes: {}, achats: { jour: 0, types: [] }, recus: { jour: 0, n: 0 } },
    chouette: { tenues: [], skins: [], skin: null, porte: { tete: null, visage: null, buste: null, robe: null }, reveil: null, retour: null, seance: null, tapes: 0 },
  };
}

function fusion(base, x) {
  const o = { ...base, ...x };
  // Les sauvegardes d'avant l'équipe 2 d'administratif ont progressé sur le cours de l'équipe 1.
  if (x.adminEquipe === undefined) o.adminEquipe = 1;
  for (const k of ['serie', 'zones', 'inv', 'stats', 'reglages', 'defi', 'compte', 'semaine', 'gains', 'dunk', 'chouette', 'partiels', 'jardin']) o[k] = { ...base[k], ...(x[k] || {}) };
  const ob = x.oblig || {};
  o.oblig = { ...base.oblig, ...ob, gains: { ...base.oblig.gains, ...(ob.gains || {}) }, zones: { ...base.oblig.zones, ...(ob.zones || {}) } };
  const il = x.intro || {};
  o.intro = { ...base.intro, ...il, gains: { ...base.intro.gains, ...(il.gains || {}) }, zones: { ...base.intro.zones, ...(il.zones || {}) } };
  const ct = x.constit || {};
  o.constit = { ...base.constit, ...ct, gains: { ...base.constit.gains, ...(ct.gains || {}) }, zones: { ...base.constit.zones, ...(ct.zones || {}) } };
  if (!['admin', 'oblig', 'intro', 'constit'].includes(o.matiere)) o.matiere = 'admin';
  return o;
}

// Chaque équipe a ses chambres : on range celles qu'on quitte et on retrouve celles qu'on rejoint.
// Les fiches, les pièces, la série et les tenues restent communes.
export function choisirAnnee(a, equipe) {
  etat.annee = a;
  if (a === 'L1' && equipe) changerEquipeL1(equipe);
  sauver();
}

// En L1 aussi, chaque équipe a ses chambres ; les notions communes restent acquises.
export function changerEquipeL1(n) {
  const o = etat.intro;
  if (n === etat.equipeL1) return;
  o.parEquipe = { ...o.parEquipe, [etat.equipeL1]: { zones: o.zones, enCours: o.enCours } };
  const suite = o.parEquipe[n];
  o.zones = suite?.zones || zonesVierges();
  o.enCours = suite?.enCours || null;
  etat.equipeL1 = n;
}

export function changerEquipe(n) {
  const o = etat.oblig;
  if (n !== etat.equipe) {
    o.parEquipe = { ...o.parEquipe, [etat.equipe]: { zones: o.zones, enCours: o.enCours } };
    const suite = o.parEquipe[n];
    o.zones = suite?.zones || zonesVierges();
    o.enCours = suite?.enCours || null;
    etat.equipe = n;
  }
  etat.equipeChoisie = true;
  alignerAdmin();
  sauver();
}

// L'administratif garde ses chambres à la racine de l'état : celles de l'autre équipe attendent à part.
export function alignerAdmin() {
  if (etat.adminEquipe === etat.equipe) return;
  etat.adminParEquipe = { ...etat.adminParEquipe, [etat.adminEquipe]: { zones: etat.zones, enCours: etat.enCours } };
  const suite = etat.adminParEquipe[etat.equipe];
  etat.zones = suite?.zones || zonesVierges();
  etat.enCours = suite?.enCours || null;
  etat.adminEquipe = etat.equipe;
}

export let etat = etatInitial();
export let rembourse = 0;
// La progression de la matière ouverte, ou de celle demandée.
export const M = (m = etat.matiere) => (m === 'oblig' ? etat.oblig : m === 'intro' ? etat.intro : m === 'constit' ? etat.constit : etat);
export const remplacerEtat = (e) => { etat = fusion(etatInitial(), e); migrer(); alignerAdmin(); sauver(); };

// Les anciennes tenues disparaissent : ce qu'elles ont coûté revient en jetons.
export function migrer() {
  // Les comptes d'avant le choix de l'année étaient tous en L2.
  if (!etat.annee && (etat.equipeChoisie || etat.stats?.seances > 0)) etat.annee = 'L2';
  if ((etat.m || 0) >= 2) return 0;
  let rendu = 0;
  for (const t of etat.themes) rendu += ANCIENNES_TENUES[t] || 0;
  etat.themes = etat.themes.filter((t) => !ANCIENNES_TENUES[t]);
  if (!etat.themes.includes(etat.theme)) etat.theme = 'palais';
  etat.jetons += rendu;
  etat.m = 2;
  return rendu;
}

// Copie de secours dans IndexedDB, utilisée si localStorage revient vide.
function idb() {
  return new Promise((ok, ko) => {
    const r = indexedDB.open('arrets-admin', 1);
    r.onupgradeneeded = () => r.result.createObjectStore('kv');
    r.onsuccess = () => ok(r.result); r.onerror = () => ko(r.error);
  });
}
async function ecrireSecours(val) {
  try { const db = await idb(); const t = db.transaction('kv', 'readwrite'); t.objectStore('kv').put(val, CLE); db.close(); } catch { /* copie facultative */ }
}
async function lireSecours() {
  try {
    const db = await idb();
    return await new Promise((ok) => { const r = db.transaction('kv').objectStore('kv').get(CLE); r.onsuccess = () => { db.close(); ok(r.result); }; r.onerror = () => { db.close(); ok(null); }; });
  } catch { return null; }
}

export async function charger() {
  let brut = null;
  try { brut = localStorage.getItem(CLE); } catch { /* stockage indisponible */ }
  if (!brut) brut = await lireSecours();
  if (brut) { try { etat = fusion(etatInitial(), JSON.parse(brut)); } catch { etat = etatInitial(); } }
  if ((etat.m || 0) < 2) { rembourse = migrer(); if (brut) sauver(); }
  if (etat.adminEquipe !== etat.equipe) { alignerAdmin(); if (brut) sauver(); }
  if (!etat.annee && (etat.equipeChoisie || etat.stats.seances > 0)) { etat.annee = 'L2'; if (brut) sauver(); }
  try { await navigator.storage?.persist?.(); } catch { /* facultatif */ }
  return etat;
}

// La sauvegarde est regroupée : plusieurs changements rapprochés (une épreuve, ses points, ses jetons)
// font une seule écriture 300 ms plus tard. Elle part tout de suite si la page est cachée ou quittée.
let enAttente = null;
function ecrire() {
  enAttente = null;
  const brut = JSON.stringify(etat);
  try { localStorage.setItem(CLE, brut); } catch { /* stockage plein ou bloqué */ }
  ecrireSecours(brut);
}
export function sauver() {
  etat.modifie = Date.now();
  clearTimeout(enAttente);
  enAttente = setTimeout(ecrire, 300);
}
export function sauverMaintenant() {
  if (enAttente === null) return;
  clearTimeout(enAttente);
  ecrire();
}
if (typeof document !== 'undefined') {
  document.addEventListener('visibilitychange', () => { if (document.hidden) sauverMaintenant(); });
  addEventListener('pagehide', sauverMaintenant);
  addEventListener('beforeunload', sauverMaintenant);
}

// Les images personnelles restent sur le téléphone : elles n'entrent ni dans l'état ni dans les sauvegardes.
export async function lireImage(cle) {
  try {
    const db = await idb();
    return await new Promise((ok) => { const r = db.transaction('kv').objectStore('kv').get(cle); r.onsuccess = () => { db.close(); ok(r.result || null); }; r.onerror = () => { db.close(); ok(null); }; });
  } catch { return null; }
}
export async function ecrireImage(cle, val) {
  const db = await idb();
  await new Promise((ok, ko) => {
    const t = db.transaction('kv', 'readwrite');
    if (val === null) t.objectStore('kv').delete(cle); else t.objectStore('kv').put(val, cle);
    t.oncomplete = ok; t.onerror = () => ko(t.error);
  });
  db.close();
}

// Série.
export function verifierSerie() {
  const j = jour(); const s = etat.serie;
  if (etat.rompue && j - etat.rompue.jour > 1) { etat.rompue = null; sauver(); }
  if (!s.n || s.dernier === null) return null;
  const ecart = j - s.dernier;
  if (ecart <= 1) return null;
  const manques = ecart - 1;
  if (etat.inv.sursis >= manques) {
    etat.inv.sursis -= manques;
    for (let d = s.dernier + 1; d < j; d++) etat.jours[d] = 's';
    s.dernier = j - 1; sauver();
    return { type: 'sursis', n: manques };
  }
  etat.rompue = { n: s.n, jour: j };
  s.n = 0; s.dernier = null; sauver();
  return { type: 'rompue', n: etat.rompue.n };
}

export const prixForclusion = () => 80 + 4 * (etat.rompue?.n || 0);
export function relever() {
  const r = etat.rompue; const prix = prixForclusion();
  if (!r || etat.jetons < prix) return false;
  etat.jetons -= prix;
  etat.serie.n = r.n; etat.serie.dernier = jour() - 1; etat.jours[jour() - 1] = 'f';
  etat.rompue = null; sauver();
  return true;
}

export function validerJour() {
  const j = jour(); const s = etat.serie;
  if (s.dernier === j) return { nouveau: false, n: s.n };
  s.n = s.dernier === j - 1 ? s.n + 1 : 1;
  s.dernier = j; s.record = Math.max(s.record, s.n);
  etat.jours[j] = 1;
  let coffre = null;
  for (const e of ETAPES_SERIE) if (s.n === e && !etat.coffres[e]) { etat.coffres[e] = true; coffre = { etape: e, jetons: e * 5, sursis: e >= 30 ? 2 : 1 }; }
  if (coffre) { etat.jetons += coffre.jetons; etat.inv.sursis = Math.min(5, etat.inv.sursis + coffre.sursis); }
  sauver();
  return { nouveau: true, n: s.n, coffre };
}

// Grades.
function palier(liste, xp) {
  let i = 0;
  liste.forEach((r, k) => { if (xp >= r.xp) i = k; });
  const suivant = liste[i + 1];
  return { i, nom: liste[i].nom, suivant, xp, part: suivant ? (xp - liste[i].xp) / (suivant.xp - liste[i].xp) : 1 };
}
// Le lundi de la semaine en cours, et les points gagnés depuis : c'est ce que compare le classement entre amis.
export function lundi(j = jour()) { return j - ((new Date(j * 864e5).getUTCDay() + 6) % 7); }
export function ajouterSemaine(n) {
  const l = lundi();
  if (etat.semaine.debut !== l) etat.semaine = { debut: l, xp: 0 };
  etat.semaine.xp += n;
}
export const rang = (m = etat.matiere) => palier(matiereDe(m).rangs, M(m).xp);
export const rangGeneral = () => palier(RANGS_GENERAL, etat.xp + etat.oblig.xp + (etat.intro?.xp || 0) + (etat.constit?.xp || 0));

// Pièces gagnées aujourd'hui dans une matière, et ce qu'il reste à gagner avant le plafond.
export function gainsDuJour(m = etat.matiere) {
  const g = M(m).gains;
  return g.jour === jour() ? g.n : 0;
}
export function crediter(n, m = etat.matiere) {
  const deja = gainsDuJour(m);
  const accorde = Math.max(0, Math.min(n, PLAFOND_JOUR - deja));
  M(m).gains = { jour: jour(), n: deja + accorde };
  etat.jetons += accorde;
  return accorde;
}

// Répétition espacée : chaque arrêt monte d'une boîte quand il est réussi, et redescend quand il est raté.
// Une fiche ne progresse qu'une fois par jour, quand elle est due et sans aide. Une erreur ne compte
// qu'une fois par jour et ferme la progression jusqu'au lendemain. Renvoie vrai si la fiche a progressé,
// et 'prime' si elle décroche la prime de maîtrise.
export function noter(id, ok, confonduAvec = null, aide = false) {
  const fiches = M().arrets; const j = jour();
  const a = fiches[id] || (fiches[id] = { b: 0, d: j, ok: 0, ko: 0, c: {} });
  noterErreur(id, ok, aide);
  if (!ok) {
    a.ko++;
    if (a.rate !== j) { a.b = Math.max(a.b === 0 ? 0 : 1, a.b - 2); a.rate = j; }
    a.d = j;
    if (confonduAvec && confonduAvec !== id) a.c[confonduAvec] = (a.c[confonduAvec] || 0) + 1;
    return false;
  }
  a.ok++;
  if (aide || a.d > j || a.monte === j || a.rate === j) return false;
  const palier = a.b === 5 ? 6 : a.b + 1;
  a.b = Math.min(5, a.b + 1); a.d = j + INTERVALLES[palier]; a.monte = j;
  a.m = (a.m || 0) + 1;
  if (a.b >= 4 && a.m >= 4 && !a.prime) { a.prime = true; etat.jetons += PRIME_MAITRISE; return 'prime'; }
  return true;
}
export const niveau = (id) => M().arrets[id]?.b || 0;

// LE CARNET D'ERREURS : une erreur reste ouverte jusqu'à deux réussites sur deux jours, ou un appel gagné.
// Une erreur corrigée reste visible, barrée, sept jours.
function carnet() { const m = M(); if (!m.erreurs) m.erreurs = {}; return m.erreurs; }
function noterErreur(id, ok, aide) {
  const c = carnet(); const j = jour();
  if (!ok) { const e = c[id] || (c[id] = { n: 0, premier: j }); e.n++; e.dernier = j; e.corrige = null; e.oks = []; return; }
  const e = c[id];
  if (!e || e.corrige || aide) return;
  if (!e.oks.includes(j) && j !== e.dernier) e.oks.push(j);
  if (e.oks.length >= 2) e.corrige = j;
}
export function gagnerAppel(id) { const e = carnet()[id]; if (e && !e.corrige) e.corrige = jour(); }
export function erreursOuvertes(m = etat.matiere) { return Object.entries(M(m).erreurs || {}).filter(([, e]) => !e.corrige).map(([id, e]) => ({ id, ...e })); }
export function carnetVisible(m = etat.matiere) {
  const j = jour();
  return Object.entries(M(m).erreurs || {}).filter(([, e]) => !e.corrige || j - e.corrige < 7).map(([id, e]) => ({ id, ...e }));
}

// Chambres fragiles : parmi les chambres données, celles où l'étudiant réussit le moins.
// Une fiche compte dans la première chambre de son arrêt. Il faut au moins 4 réponses dans la chambre,
// et moins de 70 % de bonnes réponses. Les plus basses d'abord, à égalité celle qui a le plus d'erreurs
// ouvertes dans le carnet ; 3 au plus. Chaque chambre donne ses fiches ratées, les plus fragiles d'abord.
export function chambresFragiles(ix, zones, { min = 4, seuil = 0.7, max = 3 } = {}) {
  const fiches = M().arrets || {}; const carnet = M().erreurs || {};
  const par = new Map();
  for (const [id, f] of Object.entries(fiches)) {
    const z = ix.parId?.get(id)?.zones?.[0];
    if (z === undefined || !zones.includes(z)) continue;
    const c = par.get(z) || { zone: z, ok: 0, ko: 0, erreurs: 0, ids: [] };
    c.ok += f.ok || 0; c.ko += f.ko || 0;
    if (f.ko) c.ids.push(id);
    if (carnet[id] && !carnet[id].corrige) c.erreurs++;
    par.set(z, c);
  }
  return [...par.values()].filter((c) => c.ok + c.ko >= min)
    .map((c) => ({ ...c, taux: c.ok / (c.ok + c.ko),
      ids: c.ids.sort((a, b) => fiches[a].b - fiches[b].b || fiches[b].ko - fiches[a].ko) }))
    .filter((c) => c.taux < seuil)
    .sort((a, b) => a.taux - b.taux || b.erreurs - a.erreurs)
    .slice(0, max);
}

// Arrêts à revoir aujourd'hui, les plus fragiles d'abord, puis les arrêts jamais vus.
export function aRevoir(ix, zones) {
  const j = jour(); const fiches = M().arrets;
  const dansZones = (a) => a.zones.some((z) => zones.includes(z));
  const dus = ix.cartes.filter((a) => dansZones(a) && fiches[a.id] && fiches[a.id].d <= j)
    .sort((a, b) => fiches[a.id].b - fiches[b.id].b || (fiches[b.id].ko - fiches[a.id].ko));
  const neufs = ix.cartes.filter((a) => dansZones(a) && !fiches[a.id]).sort((a, b) => b.imp - a.imp);
  return [...dus, ...neufs].map((a) => a.id);
}

// Fiches dues aujourd'hui et déjà ratées au moins une fois, les plus anciennes d'abord, au plus 8.
export function aRattraper(ix, zones) {
  const j = jour(); const fiches = M().arrets;
  const dansZones = (a) => a.zones.some((z) => zones.includes(z));
  const cibles = ix.cartes.filter((a) => dansZones(a) && fiches[a.id] && fiches[a.id].d <= j && fiches[a.id].ko > 0)
    .sort((a, b) => (fiches[a.id].d - fiches[b.id].d) || (fiches[b.id].ko - fiches[a.id].ko))
    .slice(0, 8);
  return cibles.map((a) => a.id);
}

// Chapitres en travaux : ouverts dès le début, hors du défi du jour, le temps que le cours y arrive.
// En administratif (équipe 1), le bonus TD rejoint le parcours dès que la troisième chambre est ouverte.
export const zonesOuvertes = (ix) => {
  if (etat.reglages.toutOuvert) return ix.zones.map((z) => z.id);
  const o = M().zones.ouvertes;
  const libres = ix.zones.filter((z) => z.travaux).map((z) => z.id);
  const bonus = ix.zones.find((z) => z.bonus);
  if (bonus && o.length >= 3) libres.push(bonus.id);
  // Chambre ajoutée après coup (nouveau chapitre du cours) : ouverte si la précédente est déjà gagnée.
  for (const z of M().zones.gagnees) { const n = suivanteDe(ix, z); if (n && !o.includes(n)) o.push(n); }
  return [...new Set([...o, ...libres])];
};
export const zonesDuJour = (ix) => {
  const liste = zonesOuvertes(ix).filter((id) => !ix.zones.find((z) => z.id === id).travaux);
  return liste.length ? liste : [ix.zones[0].id];
};

// Dernière chambre du parcours, sans les chapitres en travaux ni le bonus.
const derniereChambre = (ix) => Math.max(...ix.zones.filter((z) => !z.travaux && !z.bonus).map((z) => z.id));
// Les chambres se suivent par numéro, en sautant le bonus (la 10 en administratif, équipe 1).
const parcoursIds = (ix) => ix.zones.filter((z) => !z.travaux && !z.bonus).map((z) => z.id).sort((a, b) => a - b);
const suivanteDe = (ix, z) => parcoursIds(ix).find((id) => id > z);
export function ouvrirSuivante(ix) {
  const o = M().zones.ouvertes; const n = suivanteDe(ix, Math.max(...o));
  if (n) o.push(n);
  sauver(); return n;
}
export const ouvrirApres = (ix, z) => { const o = M().zones.ouvertes; const n = suivanteDe(ix, z); if (n && !o.includes(n)) o.push(n); };

export function evaluerTrophees(ix) {
  const t = etat.trophees; const nouveaux = [];
  const gagne = (id) => { if (!t[id]) { t[id] = jour(); nouveaux.push(TROPHEES.find((x) => x.id === id)); } };
  const s = etat.stats;
  if (s.seances >= 1) gagne('premier');
  if (s.parfaites >= 1) gagne('sansfaute');
  if (s.comboMax >= 10) gagne('combo10');
  for (const e of ETAPES_SERIE) if (etat.serie.record >= e) gagne('serie' + e);
  if (ix.matiere === 'admin') {
    const vals = Object.values(etat.arrets);
    if (vals.filter((a) => a.b >= 3).length >= 10) gagne('carte10');
    const grands = vals.filter((a) => a.b >= 5).length;
    if (grands >= 10) gagne('grand10');
    if (grands >= 50) gagne('grand50');
    if (ix.familles.some((f) => f.m.every((m) => niveau(m.id) >= 4))) gagne('jumeaux');
    if (etat.zones.gagnees.length >= 1) gagne('boss1');
    if ((etat.zones.parfaites || []).length >= 1) gagne('bossParfait');
    if (ix.zones.filter((z) => !z.bonus && !z.travaux).every((z) => etat.zones.gagnees.includes(z.id))) gagne('bossTous');
  } else {
    const articles = Object.entries(etat.oblig.arrets).filter(([id, a]) => id.startsWith('a') && /^a\d/.test(id) && a.b >= 3);
    if (articles.length >= 30) gagne('art30');
    if (etat.oblig.zones.gagnees.length >= 1) gagne('boss1');
    if (etat.oblig.zones.parfaites.length >= 1) gagne('bossParfait');
  }
  if (s.juge >= 10) gagne('juge10');
  if (s.plan >= 5) gagne('plan5');
  if (s.archi >= 5) gagne('archi5');
  if (s.cas >= 10) gagne('cas10');
  if (s.frise >= 5) gagne('frise5');
  if (rang('admin').i === RANGS.length - 1) gagne('vp');
  if (rang('oblig').i === RANGS_OBLIG.length - 1) gagne('pp');
  if (rangGeneral().i === RANGS_GENERAL.length - 1) gagne('doyen');
  if (etat.gains.jour === jour() && etat.gains.n > 0 && etat.oblig.gains.jour === jour() && etat.oblig.gains.n > 0) gagne('deux');
  if (etat.dunk.record >= 5) gagne('dunk5');
  if (etat.dunk.record >= 25) gagne('dunk25');
  return nouveaux;
}
