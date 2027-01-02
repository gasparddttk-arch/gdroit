// Point d'entrée : écrans, séances, récompenses.
import { h, svg, toast, confettis, estRose, bebew, slayDiva, effets, modeTest } from './ui.js';
import { icone, sceau, petitSceau, laurier, medaille, illustrationInstall } from './visuels.js';
import { chouette, portes, reagir, plumes, codeEnvole, adjuge, precharger, POSE_MODE, TENUES, SKINS, hibouSkin, skinPorte, danser, DUREE_DANSE, coucou } from './chouette.js';
import { lexouAnime, prechargerLexou } from './lexou.js';
import { LAMPES, EFFETS, pieceDe } from './tour.js';
import { jouerCommentaire, roundsCommentaire, arretPrioritaire, suiviCommentaire, COMMENTAIRES } from './commentaire.js';
import { jouerHebdo, roundsHebdo, articleCourant, suiviHebdo, presentation as presentationHebdo, MEDIA } from './hebdo.js';
import { jouerEval, roundsEval, suiviEval, progressionEval, evalOuverte, QUESTIONS, THEMES as THEMES_EVAL, NIVEAUX_EVAL, GALOP_ADMIN, GALOP_DEBUT, GALOP_FIN } from './eval-oblig.js';
import { son, reveillerAudio, surveillerAudio, appliquerSession, vibrer, rendreSon, NOMS_SONS } from './sons.js';
import { remplacerEtat, choisirAnnee, ajouterSemaine, gagnerAppel, erreursOuvertes, carnetVisible, changerEquipe,
  SCEAU_REUSSITE, SCEAU_FICHES, PRIME_MAITRISE, etat, M, charger, sauver, jour, lundi, rang, rangGeneral, verifierSerie, validerJour, relever, prixForclusion, noter, niveau, aRevoir, aRattraper, chambresFragiles,
  zonesOuvertes, zonesDuJour, ouvrirSuivante, ouvrirApres, evaluerTrophees, BOUTIQUE, THEMES, INSIGNES, DECORS, TROPHEES, TITRES_CARTE, fixerDecalage, rembourse,
  MATIERES, matiereDe, RANGS_GENERAL, PLAFOND_JOUR, PIECES_EPREUVE, PRIX_DUNK, gainsDuJour, crediter, sauverMaintenant
} from './state.js';
import { indexer, questionsDunk, composerDefi, composerBoss, composerRevision, tirerRound, jumeaux, melange, typesIntro, roundPlan, tirerAtelier, roundsArrets, vraiFauxOuverture, composerFragile, typesFragile } from './engine.js';
import { JEUX, NOMS_MODES, NOMS_MODES_OBLIG, NOMS_MODES_INTRO, NOMS_MODES_CONSTIT, continuer, qcm } from './games.js';
import { jouerPouvoirs, jouerNuancier, jouerPlume } from './jeux-constit.js';
import { jouerAtelier } from './atelier.js';
import { periodeOuverte, datePartiel, joursAvant, fixerDate, sansPartiel, suiviPartiels, noterRevue, programme, faiteAujourdhui, suivanteDuProgramme, enIso, PERIODE } from './partiels.js';
import { jouerTri, jouerMot, jouerRangement, jouerQuiADit, jouerScanner, jouerMemory } from './jeux-l1.js';
import { preparerLexique, souligner } from './lexique.js';
import { roundExamen, jouerFlash, jouerPlaide, jouerTrous, jouerExpress, jouerSyllogisme, jouerCasNu } from './examen.js';
import { jouerCas, jouerRemede, jouerFrise } from './jeux-oblig.js';
import { lancerDunk } from './dunk.js';
import { activerRappel, etatRappel, estInstallee, abonnementActuel } from './notif.js';
import { SUPABASE_URL } from './config.js';
import { connecte, retourConnexion, completerUtilisateur, synchroniser, envoyerProgression, envoyerSignalements, recevoirCadeauxCompte, connexionGoogle, envoyerCode, verifierCode, deconnexion, lireProfil, changerPseudo, estAdmin, adminComptes, adminJetons, adminStatut, adminSignalements, adminTraiter, adminReglage, adminChangerReglage, adminNotifier, monProfil, reglerProfil, mesAmis, monClassement, mesBloques, demanderAmi, repondreAmi, retirerAmi, bloquer, mesDefis, creerDefi, lireDefi, repondreDefi, refuserDefi, mesNotifications, toutLu, annoncerDefiJour, inscrireAppareil, resume as monResume, envoyerRetour, definirNommeur, adminQuota, adminChangerQuota, adminRetours, adminTraiterRetour, adminEntonnoir, adminParcours, adminFicheParcours } from './compte.js';
import { images, chargerImages, preparerImage, enregistrerImage, retirerImage } from './images.js';
import { noter as suivre, contexte } from './suivi.js';
import { jouerFormule } from './formule.js';
import { creerEcranJardin } from './ecran-jardin.js';
import { recolter, cleChambre, jardin as etatJardin } from './jardin.js';

const TOUS_JEUX = { ...JEUX, commentaire: jouerCommentaire, evaltd: jouerEval, galop: GALOP_ADMIN.jouer, hebdo: jouerHebdo, formule: jouerFormule, atelier: jouerAtelier, pouvoirs: jouerPouvoirs, nuancier: jouerNuancier, plume: jouerPlume, cas: jouerCas, remede: jouerRemede, frise: jouerFrise, appel: jouerAppel, flash: jouerFlash, plaide: jouerPlaide, trous: jouerTrous, express: jouerExpress, syllogisme: jouerSyllogisme, casnu: jouerCasNu,
  tri: jouerTri, mot: jouerMot, rangement: jouerRangement, quiadit: jouerQuiADit, scanner: jouerScanner, memory: jouerMemory };

// FAIRE APPEL : chaque fiche ratée revient sous une autre forme, une question rapide.
async function jouerAppel(zone, ctx, r) {
  const res = await qcm(zone, ctx, { surtitre: `En appel : ${r.nom}`, question: r.q, options: r.options.map((o) => ({ ...o })), pourquoiBon: r.pourquoi, classe: 'appel' });
  ctx.noter(r.carte, res.ok);
  if (res.ok) gagnerAppel(r.carte);
  ctx.gain(res.ok ? 6 : 0);
  ctx.fin({ score: res.ok ? 1 : 0, parfait: res.ok });
}
function roundsAppel(ids) {
  const toutes = questionsDunk(ix, ix.zones.map((z) => z.id));
  const out = [];
  for (const id of ids) {
    const qs = toutes.filter((q) => q.carte === id).sort((a, b) => a.n - b.n);
    const q = qs[Math.floor(Math.random() * Math.min(qs.length, 2))];
    if (!q) continue;
    const a = ix.parId.get(id);
    out.push({ type: 'appel', carte: id, nom: a.article ? a.nom : a.court, q: q.q, pourquoi: a.article ? a.titre : `${a.court}, ${a.an}`,
      options: [{ t: q.bonne, ok: true }, ...q.faux.map((t) => ({ t, ok: false }))].sort(() => Math.random() - 0.5) });
    if (out.length >= 5) break;
  }
  return out;
}
function faireAppel(ids) {
  const rounds = roundsAppel(ids);
  if (!rounds.length) return toast('Rien à rejouer en appel pour l’instant.');
  lancer({ type: 'appel', titre: 'Faire appel', rounds });
}
let ix = null; // Le contenu de la matière ouverte.
let FORMULES = null;
const CONTENUS = {};
const PAR_EQUIPE = {};
const ADMIN_PAR_EQUIPE = {};
const INTRO_PAR_EQUIPE = {};
const indexerIntro = () => { CONTENUS.intro = INTRO_PAR_EQUIPE[etat.equipeL1] ||= indexer(INTRO_PAR_EQUIPE.brut[etat.equipeL1] || INTRO_PAR_EQUIPE.brut[3], etat.equipeL1, FORMULES); };
const racine = document.getElementById('app');
// Les termes juridiques soulignés : chaque nouvel écran est relu, avec le lexique de la matière ouverte.
let lexiquePret = null; let relecture = 0;
new MutationObserver(() => {
  if (relecture) return;
  relecture = requestAnimationFrame(() => {
    relecture = 0;
    if (!ix) return;
    if (lexiquePret !== ix.lexique) { preparerLexique(ix.lexique); lexiquePret = ix.lexique; }
    souligner(racine);
  });
}).observe(racine, { childList: true, subtree: true });
const onglets = document.getElementById('onglets');
let ongletCourant = 'palais';

const fmt = (n) => n.toLocaleString('fr-FR');
const pluriel = (n, s, p = s + 's') => `${fmt(n)} ${n > 1 ? p : s}`;
const monnaie = (n) => pluriel(n, estRose() ? 'canette' : 'jeton');
const estOblig = () => etat.matiere === 'oblig';
const estIntro = () => etat.matiere === 'intro';
const estConstit = () => etat.matiere === 'constit';
// La L1 : introduction au droit et droit constitutionnel partagent leurs écrans (notions, jeux, chambres).
const estL1 = () => estIntro() || estConstit();
const ETIQUETTE_CONSTIT = 'cours de l’équipe 2';
const nomsModes = () => (estConstit() ? NOMS_MODES_CONSTIT : estIntro() ? NOMS_MODES_INTRO : estOblig() ? NOMS_MODES_OBLIG : NOMS_MODES);
// Le nom des fiches selon la matière : arrêts en administratif, fiches en obligations, notions en L1.
const motFiche = () => (estL1() ? 'notion' : estOblig() ? 'fiche' : 'arrêt');
// Les chambres d'un exercice choisi : tout le cours ouvert en obligations et en L1, le parcours du jour en administratif.
const zonesCours = () => (estOblig() || estL1() ? ix.zones.filter((z) => !z.travaux).map((z) => z.id) : zonesDuJour(ix));
const matieresAnnee = () => MATIERES.filter((m) => (m.annee || 'L2') === (etat.annee === 'L1' ? 'L1' : 'L2') && (m.id !== 'intro' || introOuverte()));

let sens = 'neutre';
let sensOngletDirection = 1;
let animerPalais = true;
let derniersJetonsVus = null;

function modeAnimation() {
  const p = new URLSearchParams(location.search);
  if (modeTest() && !p.has('anim')) return 'non';
  if (document.documentElement.dataset.effets === 'non' || !effets()) return 'non';
  if (document.documentElement.dataset.effets === 'leger') return 'leger';
  return 'complet';
}

// Lexou en vidéo : seulement la chouette d'origine, sans tenue, skin, mascotte ni thème rose, et avec les effets complets.
// Un skin qui a son film (vidéo découpée en planches) le joue en boucle quand les animations sont complètes ;
// sinon, l'image fixe (ou la petite danse de 6-7).
function skinVivant(id, { taille = 236, classe = '', danse = false } = {}) {
  const film = SKINS.find((x) => x.id === id)?.film;
  if (film && modeAnimation() === 'complet') return lexouAnime(film, { taille, classe, repli: hibouSkin(id, { taille }) });
  return hibouSkin(id, { taille, classe, danse });
}
// Les décors de saison : la guirlande en décembre, la neige et l'écharpe de décembre à janvier, le bureau le soir.
function maintenantAccueil() {
  const q = new URLSearchParams(location.search);
  return q.has('test') && q.get('jour') ? new Date(`${q.get('jour')}T${q.get('heure') || '12'}:00:00+01:00`) : new Date();
}
const enDecembre = (d) => d.getMonth() === 11;
const enHiver = (d) => d.getMonth() === 11 || d.getMonth() === 0;
const leSoir = (d) => d.getHours() >= 20 || d.getHours() < 6;
function lexouAccueil() {
  const d = maintenantAccueil();
  if (leSoir(d)) return 'bureau';
  if (enHiver(d)) return Math.random() < 0.5 ? 'echarpe' : Math.random() < 0.5 ? 'lecture' : 'plume';
  return Math.random() < 0.5 ? 'lecture' : 'plume';
}
function decorSaison() {
  const d = maintenantAccueil();
  const flocons = enHiver(d) && modeAnimation() !== 'non'
    ? h('span', { class: 'neige', 'aria-hidden': 'true' }, Array.from({ length: 16 }, (_, i) => h('i', { style: `--x:${(i * 37) % 100}%;--d:${7 + (i * 5) % 6}s;--r:${-(i * 1.3) % 9}s;--t:${3 + (i % 3) * 2}px` })))
    : null;
  const guirlande = enDecembre(d) ? h('img', { class: 'guirlande', src: 'img/guirlande.webp', alt: '', 'aria-hidden': 'true', draggable: 'false' }) : null;
  return [flocons, guirlande];
}

function lexouVideoPossible() {
  return modeAnimation() === 'complet' && !images.mascotte && !skinPorte() && !estRose()
    && !Object.values(etat.chouette.porte || {}).some(Boolean);
}

function fixerSens(s, dir = 1) {
  sens = s;
  if (dir) sensOngletDirection = dir;
}

function montrer(...enfants) {
  const sensCourant = sens;
  sens = 'neutre';
  ecransJardin.partir();
  const mode = modeAnimation();

  if (mode === 'non' || !racine.hasChildNodes()) {
    racine.replaceChildren(...enfants.filter(Boolean));
    window.scrollTo(0, 0);
    return;
  }

  document.querySelectorAll('.clone-sortant').forEach((el) => el.remove());

  const rect = racine.getBoundingClientRect();
  const clone = document.createElement('div');
  clone.className = 'clone-sortant';
  for (const c of racine.children) {
    clone.appendChild(c.cloneNode(true));
  }
  // Un canvas copié est vide : on y recopie le dessin, sinon l'écran qui part clignote.
  const dessins = racine.querySelectorAll('canvas');
  clone.querySelectorAll('canvas').forEach((c, i) => { try { c.getContext('2d').drawImage(dessins[i], 0, 0); } catch { /* canvas vide */ } });
  clone.style.position = 'fixed';
  clone.style.left = `${rect.left}px`;
  clone.style.top = `${rect.top}px`;
  clone.style.width = `${rect.width}px`;
  clone.style.height = `${rect.height}px`;
  clone.style.pointerEvents = 'none';
  clone.style.zIndex = '15';
  clone.style.overflow = 'hidden';
  clone.setAttribute('aria-hidden', 'true');
  clone.setAttribute('inert', '');
  document.body.appendChild(clone);

  racine.replaceChildren(...enfants.filter(Boolean));
  window.scrollTo(0, 0);

  const ressort = 'cubic-bezier(.34, 1.56, .64, 1)';
  const sortie = 'cubic-bezier(.4, 0, 1, 1)';

  let kfEntrant, optEntrant, kfSortant, optSortant;

  if (mode === 'leger') {
    kfEntrant = [{ opacity: 0 }, { opacity: 1 }];
    optEntrant = { duration: 180, easing: 'ease-out' };
    kfSortant = [{ opacity: 1 }, { opacity: 0 }];
    optSortant = { duration: 180, easing: 'ease-out' };
  } else if (sensCourant === 'avant') {
    kfEntrant = [{ transform: 'translateX(48px) scale(.96)', opacity: 0 }, { transform: 'none', opacity: 1 }];
    optEntrant = { duration: 340, easing: ressort };
    kfSortant = [{ transform: 'none', opacity: 1 }, { transform: 'translateX(-24px) scale(.98)', opacity: 0 }];
    optSortant = { duration: 180, easing: sortie };
  } else if (sensCourant === 'arriere') {
    kfEntrant = [{ transform: 'translateX(-48px) scale(.96)', opacity: 0 }, { transform: 'none', opacity: 1 }];
    optEntrant = { duration: 340, easing: ressort };
    kfSortant = [{ transform: 'none', opacity: 1 }, { transform: 'translateX(24px) scale(.98)', opacity: 0 }];
    optSortant = { duration: 180, easing: sortie };
  } else if (sensCourant === 'onglet') {
    const dx = sensOngletDirection * 32;
    kfEntrant = [{ transform: `translateX(${dx}px)`, opacity: 0 }, { transform: 'none', opacity: 1 }];
    optEntrant = { duration: 340, easing: ressort };
    kfSortant = [{ opacity: 1 }, { opacity: 0 }];
    optSortant = { duration: 180, easing: sortie };
  } else {
    kfEntrant = [{ transform: 'translateY(8px)', opacity: 0 }, { transform: 'none', opacity: 1 }];
    optEntrant = { duration: 180, easing: 'ease-out' };
    kfSortant = [{ opacity: 1 }, { opacity: 0 }];
    optSortant = { duration: 180, easing: 'ease-out' };
  }

  let fini = false;
  const retirer = () => {
    if (!fini) {
      fini = true;
      clone.remove();
    }
  };
  const anim = clone.animate(kfSortant, optSortant);
  anim.onfinish = retirer;
  setTimeout(retirer, 600);

  if (racine.animate) {
    racine.animate(kfEntrant, optEntrant);
  }
}

function appliquerTheme() {
  const r = document.documentElement;
  r.dataset.theme = etat.theme;
  r.dataset.decor = etat.decor || 'aucun';
  r.dataset.effets = effets() ? 'oui' : 'non';
  if (modeTest()) r.dataset.test = 'oui';
  if (images.jeton) r.style.setProperty('--jeton-image', `url("${images.jeton}")`);
  else r.style.removeProperty('--jeton-image');
  document.querySelector('meta[name="theme-color"]').setAttribute('content', { rose: '#FFE3EA', pastel: '#F4F1FA', verre: '#060A1C' }[etat.theme] || '#0A0E22');
  // Sur Android, le mode sombre automatique de Chrome ou de Samsung Internet assombrissait les thèmes clairs
  // (pastel : fond noir, texte orangé). « only light » le lui interdit ; les thèmes sombres n'en ont pas besoin.
  document.querySelector('meta[name="color-scheme"]')?.setAttribute('content', ['rose', 'pastel'].includes(etat.theme) ? 'only light' : 'normal');
}

export function raccourcirGrade(nom) {
  if (!nom) return '';
  return nom
    .replace('Auditeur de 2e classe', 'Auditeur 2e cl.')
    .replace('Auditeur de 1re classe', 'Auditeur 1re cl.')
    .replace('Président adjoint du contentieux', 'Pdt adj. contentieux')
    .replace('Vice-président du Conseil d’État', 'Vice-pdt Conseil d’État')
    .replace('Auditeur à la Cour de cassation', 'Auditeur Cour de cass.')
    .replace('Conseiller à la Cour de cassation', 'Conseiller Cour de cass.')
    .replace('Premier président de la Cour de cassation', 'Premier pdt Cour de cass.');
}

function barreHaut() {
  const r = rang();
  const nomCourt = r.nomCourt || raccourcirGrade(r.nom);
  return h('header', { class: 'haut' },
    h('button', { class: 'haut-rang', onClick: () => aller('progression'), 'aria-label': `${r.nom}${r.suivant ? `, encore ${fmt(r.suivant.xp - r.xp)} points avant ${r.suivant.nom}` : ''}. Voir ta progression` },
      h('span', { class: 'haut-ligne' },
        h('span', { class: 'haut-nom' },
          etat.insigne !== 'aucun' ? icone(etat.insigne, 16) : null,
          h('span', { class: 'nom-long' }, r.nom),
          h('span', { class: 'nom-court' }, nomCourt)),
        laurier(36)),
      h('span', { class: 'jauge', 'aria-hidden': 'true' }, h('i', { style: `transform:scaleX(${r.part.toFixed(3)})` }))),
    connecte() ? h('button', { class: 'haut-amis', onClick: () => aller('amis'), 'aria-label': nonLus ? `Amis, ${pluriel(nonLus, 'nouvelle')}` : 'Amis' }, icone('equipe', 26), nonLus ? h('span', { class: 'pastille' }, nonLus > 9 ? '9+' : String(nonLus)) : null) : null,
    h('button', { class: 'haut-jetons', onClick: () => aller('boutique'), 'aria-label': monnaie(etat.jetons) }, h('i', { class: 'jeton' }), fmt(etat.jetons)));
}
let nonLus = 0; let defisEnAttente = [];
async function compterNouvelles() {
  try {
    const [n, d] = await Promise.all([mesNotifications(), mesDefis()]);
    nonLus = n.filter((x) => !x.lu).length;
    const avant = defisEnAttente.length;
    defisEnAttente = d.filter((x) => x.recu && x.statut === 'ouvert');
    if (defisEnAttente.length !== avant && document.querySelector('.tribune')) accueil();
  } catch { return; }
  const b = document.querySelector('.haut-amis');
  if (b) b.replaceWith(barreHaut().querySelector('.haut-amis') || '');
}

// ÉCRAN DE CHOIX -----------------------------------------------------------------
function ouvrirMatiere(id) {
  etat.matiere = id; ix = CONTENUS[id]; filtre = { texte: '', zone: 0, type: 'arrets' };
  sauver(); son('carte'); vibrer(8); suivre('matiere', { m: id });
  if (estVisiteur()) {
    afficherOnglets(false);
    lancerDecouverte(0);
    return;
  }
  aller('palais');
}

// Le groupe se choisit une fois. Il décide du cours et des exercices de droit des obligations.
// Le choix vaut pour toute la L2 : droit des obligations et droit administratif.
const indexerObligations = () => { CONTENUS.oblig = indexer(PAR_EQUIPE[etat.equipe], etat.equipe, FORMULES); CONTENUS.oblig.vus = () => (etat.oblig.exos ||= {}); };
const indexerAdmin = () => { CONTENUS.admin = ADMIN_PAR_EQUIPE[etat.equipe] ||= indexer(ADMIN_PAR_EQUIPE.brut[etat.equipe], etat.equipe, FORMULES); };
function rejoindreEquipe(n) {
  changerEquipe(n); indexerObligations(); indexerAdmin(); filtre = { texte: '', zone: 0, type: 'arrets' };
  if (etat.matiere === 'oblig' || etat.matiere === 'admin') ix = CONTENUS[etat.matiere];
}
const PROFS = { 1: 'Obligations : Pr Molfessis', 2: 'Administratif : Pr Plessix' };

// L'année se choisit une fois, à l'arrivée. La L3 n'a pas encore de cours.
// Le droit constitutionnel (cours de l'équipe 2) est ouvert à toute la L1 ; l'introduction suit les équipes 2 et 3.
const EQUIPES_L1 = [{ n: 1, pret: true, intro: false, detail: 'Droit constitutionnel' }, { n: 2, pret: true, intro: true, detail: 'Introduction au droit et droit constitutionnel' }, { n: 3, pret: true, intro: true, detail: 'Introduction au droit et droit constitutionnel' }];
const equipeL1Prete = (n) => EQUIPES_L1.some((e) => e.n === n && e.pret);
const introOuverte = () => EQUIPES_L1.some((e) => e.n === etat.equipeL1 && e.intro);

const decouverteFaite = () => Boolean(etat.decouverteFaite || etat.stats?.seances > 0);
const estVisiteur = () => {
  if (connecte() || estInstallee()) return false;
  const p = new URLSearchParams(location.search);
  if (p.has('compte')) return false;
  if (modeTest() && !p.has('visiteur')) return false;
  return p.has('visiteur') || !decouverteFaite();
};

// Les écrans de l'arrivée (année, équipe, matières) : on note leur affichage, une fois par ouverture,
// pour savoir auquel partent ceux qui ne commencent aucun exercice.
const ecransNotes = new Set();
function noterEcran(e) {
  if (ecransNotes.has(e)) return;
  ecransNotes.add(e);
  suivre('ecran', { e, ...(estVisiteur() ? { visiteur: true } : {}) });
}

function ecranAnnee() {
  afficherOnglets(false);
  noterEcran('annee');
  const carte = (a, txt, pret, action) => h('button', { class: `porte porte-annee${pret ? '' : ' en-travaux'}`, 'data-annee': a, disabled: !pret, 'aria-disabled': pret ? null : 'true', onClick: () => { if (!pret) return; son('carte'); vibrer(8); action(); } },
    h('span', { class: 'porte-icone porte-annee-n' }, a),
    h('span', { class: 'porte-txt' }, h('b', {}, a === 'L1' ? 'Première année' : a === 'L2' ? 'Deuxième année' : 'Troisième année'), h('small', {}, txt)));
  montrer(h('section', { class: 'choix' },
    estVisiteur() ? h('p', { class: 'choix-amorce' }, 'Essaie une minute, sans compte.') : null,
    h('div', { class: 'choix-tete' }, h('h1', {}, 'Tu es en…'), chouette('debout', { taille: 128, vivante: true, classe: 'chouette-guide' })),
    h('p', { class: 'page-sous' }, 'Gdroit te montre les cours et les exercices de ton année. Tu pourras changer dans Profil.'),
    h('div', { class: 'portes' },
      carte('L1', 'Introduction au droit', true, ecranEquipeL1),
      carte('L2', 'Droit administratif et droit des obligations', true, () => { choisirAnnee('L2'); if (etat.equipeChoisie) matieres(); else choisirEquipe(); }),
      carte('L3', 'Bientôt', false, null))));
}

function ecranEquipeL1() {
  afficherOnglets(false);
  noterEcran('equipe_l1');
  const choix = (e) => h('button', { class: `porte porte-equipe${e.pret ? '' : ' en-travaux'}`, 'data-equipe-l1': e.n, disabled: !e.pret, onClick: () => { if (!e.pret) return; son('carte'); vibrer(8); choisirAnnee('L1', e.n); accueilL1(); } },
    h('span', { class: 'porte-icone' }, icone('balance', 34)),
    h('span', { class: 'porte-txt' }, h('b', {}, `Équipe ${e.n}`), h('small', {}, e.pret ? e.detail : 'En travaux')));
  montrer(h('section', { class: 'choix' },
    h('div', { class: 'choix-tete' }, h('h1', {}, 'Quelle est ton équipe ?'), chouette('debout', { taille: 128, vivante: true, classe: 'chouette-guide' })),
    h('p', { class: 'page-sous' }, 'Le droit constitutionnel est ouvert à toute la L1. L’introduction au droit suit les cours des équipes 2 et 3.'),
    h('div', { class: 'portes' }, EQUIPES_L1.map(choix)),
    h('button', { class: 'bouton-lien', onClick: ecranAnnee }, 'Changer d’année')));
}

// La L1 a deux matières : l'introduction au droit (selon l'équipe) et le droit constitutionnel.
function accueilL1() {
  if (!equipeL1Prete(etat.equipeL1)) { ecranEquipeL1(); return; }
  indexerIntro();
  if (!matieresAnnee().some((m) => m.id === etat.matiere)) { etat.matiere = matieresAnnee()[0].id; sauver(); }
  filtre = { texte: '', zone: 0, type: 'arrets' };
  ix = CONTENUS[etat.matiere];
  matieres();
}

function choisirEquipe() {
  afficherOnglets(false);
  noterEcran('equipe');
  const choix = (n, detail) => h('button', { class: 'porte porte-equipe', 'data-equipe': n, onClick: () => { son('carte'); vibrer(8); rejoindreEquipe(n); matieres(); } },
    h('span', { class: 'porte-icone' }, icone('balance', 34)),
    h('span', { class: 'porte-txt' }, h('b', {}, `Équipe ${n}`), detail ? h('small', {}, detail) : null));
  montrer(h('section', { class: 'choix' },
    h('div', { class: 'choix-tete' }, h('h1', {}, 'Quelle est ton équipe ?'), chouette('debout', { taille: 128, vivante: true, classe: 'chouette-guide' })),
    h('p', { class: 'page-sous' }, 'Tu ne verras que le cours et les exercices de ton équipe, en droit administratif comme en droit des obligations. Tu pourras changer dans Profil.'),
    h('div', { class: 'portes' }, choix(1, PROFS[1]), choix(2, PROFS[2]))));
}

function matieres() {
  afficherOnglets(false);
  noterEcran('matieres');
  const g = rangGeneral(); const s = etat.serie;
  const guide = chouette('debout', { taille: 128, vivante: true, classe: 'chouette-guide' });
  const porte = (m) => {
    const r = rang(m.id); const gagnes = gainsDuJour(m.id);
    return h('button', { class: `porte porte-${m.id}`, 'data-matiere': m.id, onPointerdown: () => { guide.dataset.vers = m.id; }, onClick: () => ouvrirMatiere(m.id) },
      h('span', { class: 'porte-icone' }, icone(m.id === 'admin' ? 'palais' : m.id === 'constit' ? 'colonne' : 'balance', 34)),
      h('span', { class: 'porte-txt' },
        h('b', {}, m.nom),
        h('small', {}, m.id === 'oblig' || m.id === 'admin' ? `${m.institution}, équipe ${etat.equipe}` : m.id === 'intro' ? `${m.institution}, équipe ${etat.equipeL1}` : m.id === 'constit' ? `${m.institution}, ${ETIQUETTE_CONSTIT}` : m.institution),
        h('span', { class: 'porte-rang' }, r.nom),
        h('span', { class: 'jauge', 'aria-hidden': 'true' }, h('i', { style: `transform:scaleX(${r.part.toFixed(3)})` })),
        h('small', { class: 'porte-gain' }, gagnes >= PLAFOND_JOUR ? `Plafond atteint : ${monnaie(PLAFOND_JOUR)} aujourd’hui` : `${fmt(gagnes)} sur ${monnaie(PLAFOND_JOUR)} aujourd’hui`)));
  };
  montrer(
    h('header', { class: 'haut haut-general' },
      h('span', { class: 'haut-rang' }, h('span', { class: 'haut-ligne' }, h('span', { class: 'haut-nom' }, 'Gdroit'))),
      h('span', { class: 'haut-jetons' }, h('i', { class: 'jeton' }), fmt(etat.jetons))),
    h('section', { class: 'choix' },
      h('div', { class: 'choix-tete' }, h('h1', {}, 'Que révises-tu aujourd’hui ?'), guide),
      h('p', { class: 'page-sous' }, s.n ? `${pluriel(s.n, 'jour')} de série. Une séance dans l’une ou l’autre matière la garde.` : 'Termine une séance pour poser ton premier sceau.'),
      h('div', { class: 'portes' }, matieresAnnee().map(porte))));
}

let pastilleOnglet = null;
let dernierPastilleX = null;
let dernierPastilleW = null;

function afficherOnglets(vis) {
  onglets.hidden = !vis;
  if (!vis) return;
  const defs = [['palais', 'Palais'], ['carte', 'Chambres'], ['arrets', estL1() ? 'Notions' : 'Arrêts'], ['jardin', 'Jardin'], ['profil', 'Profil']];

  if (!pastilleOnglet || !onglets.contains(pastilleOnglet)) {
    pastilleOnglet = h('span', { class: 'onglet-pastille', 'aria-hidden': 'true' });
  }

  let boutons = [...onglets.querySelectorAll('.onglet')];
  if (boutons.length !== defs.length) {
    onglets.replaceChildren(pastilleOnglet);
    boutons = defs.map(([id, l]) => {
      const btn = h('button', {
        class: `onglet ${ongletCourant === id ? 'actif' : ''}`,
        'data-onglet': id,
        'aria-current': ongletCourant === id ? 'page' : null,
        onClick: () => {
          son('tap');
          if (modeAnimation() === 'complet') {
            const ic = btn.querySelector('svg');
            ic?.animate([{ transform: 'scale(.85)' }, { transform: 'scale(1)' }], { duration: 260, easing: 'cubic-bezier(.34, 1.56, .64, 1)' });
          }
          aller(id);
        },
      }, icone(id, 23), h('span', {}, l));
      onglets.appendChild(btn);
      return btn;
    });
  } else {
    defs.forEach(([id, l], i) => {
      const btn = boutons[i];
      const actif = ongletCourant === id;
      btn.className = `onglet ${actif ? 'actif' : ''}`;
      if (actif) btn.setAttribute('aria-current', 'page');
      else btn.removeAttribute('aria-current');
      const span = btn.querySelector('span');
      if (span && span.textContent !== l) span.textContent = l;
    });
  }

  // Un point sur l'onglet quand la boutique du jardin a changé depuis la dernière visite.
  onglets.querySelector('[data-onglet="jardin"]')?.classList.toggle('neuf', etatJardin().vu !== jour());

  const btnActif = onglets.querySelector('.onglet.actif');
  if (btnActif) {
    const majPastille = () => {
      const x = btnActif.offsetLeft;
      const w = btnActif.offsetWidth;
      if (w === 0) return;
      const mode = modeAnimation();
      if (mode === 'complet' && dernierPastilleX !== null && dernierPastilleW !== null && (dernierPastilleX !== x || dernierPastilleW !== w)) {
        pastilleOnglet.animate(
          [
            { transform: `translateX(${dernierPastilleX}px)`, width: `${dernierPastilleW}px` },
            { transform: `translateX(${x}px)`, width: `${w}px` },
          ],
          { duration: 340, easing: 'cubic-bezier(.34, 1.56, .64, 1)' }
        );
      }
      pastilleOnglet.style.transform = `translateX(${x}px)`;
      pastilleOnglet.style.width = `${w}px`;
      dernierPastilleX = x;
      dernierPastilleW = w;
    };
    if (btnActif.offsetWidth > 0) majPastille();
    else requestAnimationFrame(majPastille);
  }
}

const ONGLETS_ORDRE = ['palais', 'carte', 'arrets', 'jardin', 'profil'];

function aller(id, p) {
  const nouvelOnglet = id === 'role' || id === 'examen' || id === 'amis' || id === 'partiels' ? 'palais'
    : id === 'admin' || id === 'progression' ? 'profil'
    : id === 'carnet' || id === 'lexique' ? 'arrets'
    : id === 'boutique' ? 'jardin'
    : id;
  const idxAncien = ONGLETS_ORDRE.indexOf(ongletCourant);
  const idxNouveau = ONGLETS_ORDRE.indexOf(nouvelOnglet);
  if (sens === 'neutre') {
    if (idxAncien !== -1 && idxNouveau !== -1 && idxAncien !== idxNouveau) {
      sens = 'onglet';
      sensOngletDirection = idxNouveau > idxAncien ? 1 : -1;
    } else {
      sens = 'avant';
    }
  }
  ongletCourant = nouvelOnglet;
  afficherOnglets(true);
  ({ palais: accueil, carte, arrets: collection, boutique, jardin: ecransJardin.ouvrir, profil, role: ecranRole, examen: ecranExamen, partiels: ecranPartiels, admin: ecranAdmin, amis: ecranAmis, progression: ecranProgression, carnet: ecranCarnet, lexique: ecranLexique }[id])(p);
}

// JARDIN -----------------------------------------------------------------------
// Le jardin vit dans ecran-jardin.js ; voici ce qu'il demande à l'appli.
const matiereComplete = (m) => { const c = CONTENUS[m]; const l = c?.zones?.filter((z) => !z.travaux && !z.bonus && c.cartes.some((a) => a.zones.includes(z.id))) || []; return l.length > 0 && l.every((z) => M(m).zones.gagnees.includes(z.id)); };
let depuisJardin = 'jardin';
const ecransJardin = creerEcranJardin({
  montrer, barreHaut, monnaie, adjuge, connecte, mesAmis, fixerSens,
  aller: (id, p) => { if (p?.ami) depuisJardin = p.depuis || 'jardin'; aller(id, p); },
  retourAmi: () => { fixerSens('arriere'); aller(depuisJardin); },
  envoyer: () => { if (connecte()) setTimeout(envoyerProgression, 1000); },
  completes: matiereComplete,
  chambreEnCours: () => { const z = chambreEnCours(); return z ? { cle: cleChambre(etat.matiere, z.id), zone: z.id, titre: z.titre, part: progressionZone(z.id).part } : null; },
  // La chambre ou l'arrêt d'un monument, s'il appartient au cours que l'étudiant suit en ce moment.
  chambre: (cle) => { const [m, , z] = cle.split('.'); return cleChambre(m, z) === cle ? CONTENUS[m]?.zones?.find((x) => String(x.id) === z) || null : null; },
  fiche: (cle, id) => { const [m, , z] = cle.split('.'); return cleChambre(m, z) === cle && matieresAnnee().some((x) => x.id === m) && CONTENUS[m]?.parId?.get(id) ? () => { changerMatiereSilencieux(m); fiche(id); } : null; },
  ouvrirChambre: (z) => { ongletCourant = 'carte'; afficherOnglets(true); chambre(z); },
});

// PALAIS -----------------------------------------------------------------------
function semaine() {
  const j = jour(); const lettres = ['D', 'L', 'M', 'M', 'J', 'V', 'S'];
  const cases = [];
  for (let d = j - 6; d <= j; d++) {
    const dow = new Date(d * 864e5).getUTCDay();
    const v = etat.jours[d];
    const classe = v === 1 ? 'tamponne' : v === 's' || v === 'f' ? 'sursis' : '';
    cases.push(petitSceau(`${classe} ${d === j ? 'aujourdhui' : ''}`, lettres[dow]));
  }
  return h('div', { class: 'semaine', 'aria-label': 'Sept derniers jours' }, cases);
}

// Le centre de l'accueil : la chouette, ou ton image si tu en as choisi une, et le sceau de la série.
function figureSerie(s, fait) {
  const etincelles = [1, 2, 3].map((i) => h('i', { class: `etincelle e${i}`, 'aria-hidden': 'true' }));
  const j = jour(); const c = etat.chouette;
  const reveil = c.reveil !== j && new Date().getHours() < 12;
  const retour = !reveil && c.seance !== null && j - c.seance >= 3 && c.retour !== j;
  if (reveil) c.reveil = j;
  if (retour) c.retour = j;
  if (reveil || retour) sauver();
  const skin = skinPorte();
  const anime = SKINS.find((x) => x.id === skin)?.anime;
  const filme = skin && SKINS.find((x) => x.id === skin)?.film && modeAnimation() === 'complet';
  const bete = skin ? skinVivant(skin, { classe: 'sur-accueil', danse: true })
    : lexouVideoPossible() ? lexouAnime(lexouAccueil(), { taille: 210, classe: 'sur-accueil', repli: chouette('debout', { taille: 210 }) })
    : chouette(retour ? 'serment' : 'debout', { taille: 236, vivante: true, classe: `sur-accueil ${reveil ? 'reveil' : ''}` });
  let enScene = bete;
  const reagirTape = () => {
    if (!effets()) return;
    c.tapes++;
    son('tap');
    const dixieme = c.tapes % 10 === 0;
    // Un skin filmé continue sa boucle : on ne le remplace pas par une copie qui saute.
    if (filme) { if (dixieme) { plumes(24); son('deblocage'); } return; }
    const pose = dixieme ? 'tribune' : 'clin';
    const geste = dixieme ? 'pirouette' : anime ? '' : 'saute';
    const copie = skin ? hibouSkin(skin, { classe: `sur-accueil ${geste}`, danse: true })
      : chouette(pose, { taille: 236, classe: `sur-accueil ${geste}` });
    enScene.replaceWith(copie); enScene = copie;
    if (dixieme) { plumes(24); son('deblocage'); }
    setTimeout(() => { if (enScene === copie) { copie.replaceWith(bete); enScene = bete; } }, anime ? DUREE_DANSE : dixieme ? 1500 : 800);
  };
  return h('div', { class: 'figure-chouette', onClick: reagirTape },
    h('span', { class: 'aura', 'aria-hidden': 'true' }), bete,
    retour ? h('p', { class: 'bulle bulle-accueil' }, 'Content de te revoir') : null,
    h('span', { class: 'mini-sceau' }, sceau(s.n, { taille: 62, lauriers: false, eteint: !fait && s.n === 0 })), etincelles);
}

// Série perdue : une fois par rupture, Lexou vient taper à la vitre. Un toucher ou Échap l'interrompt.
// Rien sans les effets complets, ni en test (sauf ?colere), ni si les planches ne sont pas là en 3 secondes.
function colereLexou(rompue) {
  rompue.vu = true; sauver();
  const p = new URLSearchParams(location.search);
  if (!lexouVideoPossible() || (modeTest() && !p.has('colere'))) return;
  const delai = new Promise((ok, ko) => { setTimeout(ko, 3000); });
  Promise.race([prechargerLexou('colere'), delai]).then(() => {
    if (!document.querySelector('.tribune') || document.querySelector('.voile, .colere-voile')) return;
    const taille = Math.min(innerWidth, 520);
    let fini = false;
    const fermer = () => {
      if (fini) return; fini = true;
      document.removeEventListener('keydown', touche);
      voile.classList.add('sort');
      setTimeout(() => voile.remove(), 260);
    };
    const touche = (e) => { if (e.key === 'Escape') fermer(); };
    const voile = h('div', { class: 'colere-voile', role: 'dialog', 'aria-modal': 'true', 'aria-label': `Ta série de ${pluriel(rompue.n, 'jour')} est tombée`, tabindex: '-1', onClick: fermer },
      h('p', { class: 'colere-txt' }, h('b', {}, 'Lexou t’attendait hier.'), h('span', {}, `Ta série de ${pluriel(rompue.n, 'jour')} est tombée.`)),
      lexouAnime('colere', { taille, classe: 'colere-film', fin: () => setTimeout(fermer, 700) }));
    document.addEventListener('keydown', touche);
    document.body.append(voile);
    voile.focus();
    setTimeout(() => vibrer([30, 60, 30]), 5300);
  }).catch(() => {});
}

function cartePodium(r) {
  const metaux = ['or', 'argent', 'bronze'];
  const carte = h('section', { class: 'carte-podium' },
    h('h2', {}, 'La semaine dernière'),
    h('p', {}, r.rang === 1 ? `Tu finis en tête, avec ${fmt(r.xp)} points.` : `Tu finis ${r.rang}e sur ${fmt(r.sur)}, avec ${fmt(r.xp)} points.`),
    h('ol', {}, (r.podium || []).slice(0, 3).map((p, i) =>
      h('li', { class: p.moi ? 'moi' : '' },
        medaille(metaux[i] || 'bronze', true),
        p.moi ? h('b', { class: 'pseudo' }, p.pseudo) : h('span', { class: 'pseudo' }, p.pseudo),
        p.moi ? h('b', { class: 'points' }, `${fmt(p.xp)} points`) : h('span', { class: 'points' }, `${fmt(p.xp)} points`)))),
    h('div', { class: 'podium-actions' },
      h('button', { class: 'bouton-fantome', onClick: () => { aller('amis'); } }, 'Voir mes amis'),
      h('button', { class: 'bouton-lien', onClick: () => {
        etat.reglages = etat.reglages || {};
        etat.reglages.podiumVu = r.semaine;
        sauver();
        carte.remove();
      } }, 'Fermer')));
  return carte;
}

// L'article de la semaine (Droit au but) : une carte sur l'accueil, et une fenêtre la première fois qu'un article arrive.
const lancerHebdo = () => { const a = articleCourant(); lancer({ type: 'mode', mode: 'hebdo', titre: `L’article de la semaine : ${a.titre}`, rounds: roundsHebdo(a) }); };
function carteHebdo() {
  const a = articleCourant(); const sv = suiviHebdo(a.id); const n = a.questions.length;
  // Ouverte par défaut ; repliée une fois l'exercice fait, ou quand l'étudiant l'a enroulée.
  const repliee = sv.repliee ?? sv.fait;
  const carte = h('section', { class: `hebdo${repliee ? ' repliee' : ''}`, 'data-hebdo': a.id });
  const corps = h('div', { class: 'hebdo-corps', id: `hebdo-${a.id}` }, h('div', {},
    ...presentationHebdo(),
    h('button', { class: sv.fait ? 'bouton-fantome' : 'bouton-or', 'data-hebdo-jouer': '', onClick: lancerHebdo },
      sv.fait ? `Refaire l’exercice (meilleur score : ${sv.meilleur} sur ${n})` : `Faire l’exercice (${n} questions)`)));
  const tete = h('button', { class: 'hebdo-tete', 'data-hebdo-plier': '', 'aria-expanded': String(!repliee), 'aria-controls': `hebdo-${a.id}`, onClick: () => {
    const plie = !carte.classList.toggle('repliee');
    sv.repliee = !plie; sauver(); son('tap');
    tete.setAttribute('aria-expanded', String(plie));
  } },
    h('span', { class: 'hebdo-tete-txt' }, h('span', { class: 'hebdo-media' }, `L’article de la semaine · ${MEDIA.nom}`), h('b', {}, a.titre),
      sv.fait ? h('small', { class: 'hebdo-fait' }, `Fait : ${sv.meilleur} sur ${n}`) : null),
    h('span', { class: 'hebdo-chevron', 'aria-hidden': 'true' }, svg('<svg viewBox="0 0 24 24" width="20" height="20"><path d="M6 9l6 6 6-6" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"/></svg>')));
  carte.append(tete, corps);
  return carte;
}
function fenetreHebdo() {
  const a = articleCourant(); const sv = suiviHebdo(a.id);
  // En test, la fenêtre ne s'ouvre que si on la demande (?hebdo), pour ne pas gêner les autres parcours.
  const q = new URLSearchParams(location.search); if (q.has('test') && !q.has('hebdo')) return;
  if (sv.vu || sv.fait || decouverteDue() || racine.querySelector('.voile')) return;
  sv.vu = true; sauver();
  const voile = h('div', { class: 'voile', onClick: (e) => { if (e.target === voile) voile.remove(); } },
    h('div', { class: 'boite boite-hebdo', role: 'dialog', 'aria-label': 'L’article de la semaine' },
      h('p', { class: 'hebdo-media' }, `Nouveau · ${MEDIA.nom}`),
      h('h2', {}, a.titre),
      ...presentationHebdo(),
      h('button', { class: 'bouton-or', 'data-hebdo-fenetre': '', onClick: () => { voile.remove(); lancerHebdo(); } }, 'J’ai lu l’article, je commence'),
      h('button', { class: 'bouton-lien', onClick: () => voile.remove() }, 'Plus tard : il reste sur l’accueil')));
  document.body.append(voile);
}
// La chambre à finir : la première ouverte dont l'audience n'est pas encore gagnée. Éclairer les chambres
// est le vrai objectif du jeu ; l'accueil le rappelle sous le Défi du jour.
function chambreEnCours() {
  const gagnees = M().zones.gagnees;
  const ouvertes = zonesOuvertes(ix);
  return ix.zones.find((z) => !z.travaux && !z.bonus && ouvertes.includes(z.id) && !gagnees.includes(z.id)
    && ix.cartes.some((a) => a.zones.includes(z.id))) || null;
}
function carteChambre() {
  const z = chambreEnCours();
  if (!z) return null;
  const p = progressionZone(z.id);
  const pct = Math.round(p.part * 100);
  const sous = p.acquis >= p.total ? 'Tout est acquis : l’audience t’attend' : pct ? `${p.acquis} ${motFiche()}${p.acquis > 1 ? 's' : ''} ${motFiche() === 'arrêt' ? 'acquis' : p.acquis > 1 ? 'acquises' : 'acquise'} sur ${p.total}` : 'Pas encore commencée';
  const action = p.acquis >= p.total ? () => lancerBoss(z.id) : () => reviserZone(z.id);
  return h('button', { class: 'carte-chambre', 'data-continuer-chambre': String(z.id), style: `--part:${p.part}`, onClick: action },
    h('span', { class: 'carte-chambre-txt' },
      h('small', {}, p.acquis >= p.total ? `Chambre ${z.id} · audience` : `Continuer la chambre ${z.id}`),
      h('b', {}, z.titre),
      h('span', { class: 'carte-chambre-barre', 'aria-hidden': 'true' }, h('i')),
      h('small', { class: 'carte-chambre-sous' }, sous)),
    h('span', { class: 'carte-chambre-pct', 'aria-hidden': 'true' }, `${pct} %`));
}

function accueil() {
  const s = etat.serie; const j = jour();
  const fait = s.dernier === j;
  const zones = zonesOuvertes(ix);
  const dus = aRevoir(ix, zones).filter((id) => M().arrets[id]).length;
  const zonesJour = zonesDuJour(ix);
  const rattraper = aRattraper(ix, zonesJour);
  const revisionFaite = M().revision === j;
  const montrerRevision = rattraper.length > 0 && !revisionFaite;
  const nRattraper = rattraper.length;
  const sousRevision = `${nRattraper} ${nRattraper > 1 ? 'fiches que tu as ratées reviennent' : 'fiche que tu as ratée revient'}. Environ 3 minutes.`;
  const blocRevision = montrerRevision ? h('button', { class: 'cta cta-revision', 'data-revision': '', onClick: lancerRevisionJour },
    h('span', { class: 'cta-txt' }, h('b', {}, 'À revoir aujourd’hui'), h('small', { class: 'cta-sous' }, sousRevision)),
    h('span', { class: 'cta-jouer', 'aria-hidden': 'true' }, svg('<svg viewBox="0 0 24 24" width="24" height="24"><path d="M8 5v14l11-7z" fill="currentColor"/></svg>'))) : null;
  const rompue = etat.rompue;
  const blocRupture = rompue ? h('div', { class: 'rupture' },
    h('p', {}, `Ta série de ${pluriel(rompue.n, 'jour')} est tombée. Un relevé de forclusion peut la rétablir jusqu’à demain soir.`),
    h('button', { class: 'bouton-or', disabled: etat.jetons < prixForclusion(), onClick: () => { if (relever()) { son('sceau'); vibrer(20); toast('Série rétablie.'); accueil(); } } },
      `Rétablir pour ${monnaie(prixForclusion())}`)) : null;

  if (rompue && !rompue.vu) colereLexou(rompue);

  const encours = M().enCours;
  montrer(
    barreHaut(),
    h('button', { class: 'bouton-matiere', onClick: () => { son('retour'); fixerSens('arriere'); matieres(); } }, icone('matieres', 18), matiereDe(etat.matiere).nom, estConstit() ? '' : estIntro() ? `, équipe ${etat.equipeL1}` : `, équipe ${etat.equipe}`),
    h('section', { class: 'tribune', 'data-decor': etat.decor },
      ...decorSaison(),
      h('div', { class: 'serie-bloc' },
        h('span', { class: 'serie-etiquette' }, 'Ta série'),
        h('p', { class: 'serie-txt' }, h('b', { class: 'serie-nombre' }, String(s.n)), s.n === 1 ? ' jour' : ' jours'),
        h('p', { class: 'serie-sous' }, fait ? 'Sceau posé. Reviens demain.' : s.n ? 'Une séance aujourd’hui la garde.' : 'Une séance pose ton premier sceau.'),
        semaine()),
      figureSerie(s, fait),
      etat.decor === 'jardin' ? [1, 2, 3].map((i) => h('i', { class: `feuille f${i}`, 'aria-hidden': 'true' })) : null,
      etat.decor === 'buren' ? h('span', { class: 'colonnes-buren', 'aria-hidden': 'true' }, [70, 40, 100, 55, 85].map((v, i) => h('i', { style: `height:${v}%;--i:${i}` }))) : null),
    blocRupture,
    h('div', { class: 'actions' },
      encours ? h('div', { class: 'reprise' },
        h('button', { class: 'bouton-or', onClick: () => lancer({ reprise: encours }) }, `Reprendre : ${encours.titre}, épreuve ${encours.i + 1} sur ${encours.rounds.length}`),
        h('button', { class: 'bouton-lien', onClick: () => { M().enCours = null; sauver(); accueil(); } }, 'Abandonner cette séance')) : null,
      defisEnAttente.length ? h('div', { class: 'defis-attente' }, defisEnAttente.slice(0, 2).map((d) => h('button', { class: 'bouton-or defi-attente', onClick: () => releverDefi(d.id) },
        `${d.pseudo || 'Un ami'} te défie : bats ses ${pct(d.score_auteur)}`))) : null,
      cartePartiel(),
      blocRevision,
      decouverteDue() ? h('button', { class: 'cta brille', 'data-decouverte': '', onClick: () => lancerDecouverte(0) },
        h('span', { class: 'cta-txt' }, h('b', {}, 'Ta première séance'), h('small', { class: 'cta-sous' }, 'Un seul exercice, une minute')),
        h('span', { class: 'cta-jouer', 'aria-hidden': 'true' }, svg('<svg viewBox="0 0 24 24" width="24" height="24"><path d="M8 5v14l11-7z" fill="currentColor"/></svg>'))) :
      h('button', { class: 'cta brille', onClick: lancerDefi },
        h('span', { class: 'cta-txt' }, h('b', {}, 'Défi du jour'), h('small', { class: 'cta-sous' }, dus ? `5 épreuves, ${pluriel(dus, motFiche())} à revoir` : '5 épreuves, environ 5 minutes')),
        h('span', { class: 'cta-jouer', 'aria-hidden': 'true' }, svg('<svg viewBox="0 0 24 24" width="24" height="24"><path d="M8 5v14l11-7z" fill="currentColor"/></svg>'))),
      ),
    carteChambre(),
    carteHebdo(),
    h('section', { class: 'role role-duo' },
      ligneEntree('vers-examen', 'balance', 'Vers l’examen', 'Trois degrés et un partiel blanc', () => aller('examen'), 0),
      ligneEntree('vers-role', 'plan', 'Le rôle', 'Choisis ton exercice', () => aller('role'), 2.2)),
  );

  if (connecte()) {
    monClassement().then((r) => {
      if (!r || r.semaine !== lundi() - 7 || etat.reglages?.podiumVu === r.semaine) return;
      const tribune = racine.querySelector('.tribune');
      if (!tribune || tribune.querySelector('.carte-podium')) return;
      tribune.prepend(cartePodium(r));
    }).catch(() => {});
  }

  setTimeout(() => { if (racine.querySelector('.tribune')) fenetreHebdo(); }, 600);
  const doitAnimerPalais = animerPalais;
  animerPalais = false;
  const mode = modeAnimation();

  if (doitAnimerPalais && mode === 'complet') {
    const ressort = 'cubic-bezier(.34, 1.56, .64, 1)';
    const bandeau = racine.querySelector('.haut');
    bandeau?.animate(
      [{ transform: 'translateY(-12px)', opacity: 0 }, { transform: 'none', opacity: 1 }],
      { duration: 180, easing: 'ease-out' }
    );

    const carteSerie = racine.querySelector('.serie-bloc');
    carteSerie?.animate(
      [{ transform: 'translateY(30px) scale(.94)', opacity: 0 }, { transform: 'none', opacity: 1 }],
      { duration: 520, easing: ressort }
    );

    const elNombre = racine.querySelector('.serie-nombre');
    if (elNombre && s.n > 0) {
      const nFinal = s.n;
      const t0 = performance.now();
      requestAnimationFrame(function compterSerie(t) {
        const p = Math.min(1, (t - t0) / 520);
        elNombre.textContent = String(Math.round(nFinal * p));
        if (p < 1) requestAnimationFrame(compterSerie);
        else elNombre.textContent = String(nFinal);
      });
    }

    const petitsSceaux = racine.querySelectorAll('.semaine .petit-sceau');
    petitsSceaux.forEach((sc, i) => {
      if (sc.classList.contains('aujourdhui') && sc.classList.contains('tamponne')) {
        sc.animate(
          [{ opacity: 0, transform: 'rotate(-12deg) scale(2.6)' }, { opacity: 1, transform: 'none' }],
          { duration: 340, delay: i * 50, easing: 'cubic-bezier(.3, 0, .2, 1)', fill: 'backwards' }
        );
      } else {
        sc.animate(
          [{ transform: 'scale(0)', opacity: 0 }, { transform: 'scale(1)', opacity: 1 }],
          { duration: 340, delay: i * 50, easing: ressort, fill: 'backwards' }
        );
      }
    });

    setTimeout(() => {
      const bete = racine.querySelector('.figure-chouette .sur-accueil');
      if (bete) {
        bete.classList.add('saute');
        setTimeout(() => bete.classList.remove('saute'), 800);
      }
    }, 150);

    const entrees = [...racine.querySelectorAll('.actions > *, .role-duo > .role-ligne')];
    entrees.forEach((el, i) => {
      el.animate(
        [{ transform: 'translateY(24px) scale(.97)', opacity: 0 }, { transform: 'none', opacity: 1 }],
        { duration: 340, delay: i * 70, easing: ressort, fill: 'backwards' }
      );
    });

    if (derniersJetonsVus !== null && etat.jetons > derniersJetonsVus) {
      const cj = racine.querySelector('.haut-jetons');
      cj?.animate(
        [{ transform: 'scale(1.25)' }, { transform: 'scale(1)' }],
        { duration: 260, easing: ressort }
      );
    }
  } else if (doitAnimerPalais && mode === 'leger') {
    const bandeau = racine.querySelector('.haut');
    bandeau?.animate([{ opacity: 0 }, { opacity: 1 }], { duration: 180, easing: 'ease-out' });
    const carteSerie = racine.querySelector('.serie-bloc');
    carteSerie?.animate([{ opacity: 0 }, { opacity: 1 }], { duration: 180, easing: 'ease-out' });
  }
  derniersJetonsVus = etat.jetons;
}

const ICONE_MODE = { formule: 'plume', atelier: 'note', pouvoirs: 'reseau', nuancier: 'nuancier', plume: 'sceau', tri: 'ecarter', mot: 'crayon', rangement: 'colonne', quiadit: 'plume', scanner: 'loupe', memory: 'paires' };
const ligneEntree = (mode, ic, nom, txt, action, d) => h('button', { class: 'role-ligne', 'data-mode': mode, style: `--d:${d}s`, onClick: action },
  h('span', { class: 'role-icone' }, icone(ic, 28)), h('span', { class: 'role-txt' }, h('b', {}, nom), h('small', {}, txt)));
const retourPalais = () => h('button', { class: 'bouton-matiere', onClick: () => { son('retour'); fixerSens('arriere'); aller('palais'); } }, icone('retour', 18), 'Retour au Palais');

// Le rôle : la liste des exercices, à part du Palais.
function ecranRole() {
  const formuleDispo = (ix.formules || []).some((f) => f.zones.some((z) => (estOblig() ? zonesCours() : zonesOuvertes(ix)).includes(z)));
  const lignes = Object.entries(nomsModes()).filter(([m]) => m !== 'formule' || formuleDispo).map(([m, [nom, txt]], i) => ligneEntree(m, ICONE_MODE[m] || m, nom, txt, () => (m === 'plan' || m === 'architecte' ? choixGenre(m) : m === 'atelier' ? choixNiveauAtelier() : lancerMode(m)), i * 2.2));
  // En L1, le cas pratique attend la suite du cours (sources du droit, jurisprudence).
  const casL1 = estIntro() ? h('div', { class: 'role-ligne en-travaux', 'data-mode': 'cas-l1', 'aria-disabled': 'true' }, h('span', { class: 'role-icone' }, icone('cas', 28)),
    h('span', { class: 'role-txt' }, h('b', {}, 'Cas pratique'), h('small', {}, 'Bientôt, avec la suite du cours'))) : null;
  montrer(barreHaut(), retourPalais(), h('section', { class: 'role' }, h('h1', {}, 'Le rôle'),
    h('p', { class: 'page-sous' }, 'Choisis ton exercice.'),
    ligneEntree('express', 'prorogation', 'Trois minutes', 'Trois épreuves rapides', lancerExpress, 0),
    lignes, casL1, blocDunk()));
}

// LES CHAMBRES TEMPORAIRES « ÉVALUATION TD » : une seule à la fois, décrite par salleTD().
// Droit administratif (équipe 1) : les commentaires d'arrêt, évaluation passée le 19 novembre 2026.
// Droit des obligations (équipe 1) : les 59 questions de cours, jusqu'au 29 novembre 2026.
// Droit administratif (équipe 2) : le galop, cours et arrêts des fiches 1 à 6, jusqu'au 7 décembre 2026.
const CMT_FIN = '2026-11-19';
function lancerCommentaire(c) {
  lancer({ type: 'mode', mode: 'commentaire', titre: `Commentaire : ${c.nom}`, rounds: roundsCommentaire(c.id) });
}
const NIVEAUX_CMT = ['À découvrir', 'Reconnu', 'Maîtrisé', 'Restitué'];
const ZONE_TD = { id: 'td', titre: 'Évaluation TD', bonus: true, td: true };
const lancerEval = (n = null) => lancer({ type: 'mode', mode: 'evaltd', titre: n ? `Question ${n}` : 'Évaluation TD', rounds: roundsEval(n) });
const SALLE_CMT = {
  titre: 'Évaluation TD : commentaires d’arrêt', unite: 'arrêt', maitrise: 'maîtrisé', niveaux: NIVEAUX_CMT,
  prog: () => { const nv = COMMENTAIRES.map((c) => suiviCommentaire(c.id).niveau); return { acquis: nv.filter((n) => n >= 2).length, total: nv.length, parfaite: nv.every((n) => n >= 3) }; },
  elements: () => COMMENTAIRES.map((c) => ({ cle: c.id, nom: c.nom, ref: c.ref, detail: `${c.ref}. ${c.td}.`, niveau: suiviCommentaire(c.id).niveau, lancer: () => lancerCommentaire(c) })),
  reviser: () => lancerCommentaire(arretPrioritaire()),
  premier: () => `Commencer par ${arretPrioritaire().nom}`,
  texte: () => `${COMMENTAIRES.length} commentaires d’arrêt. Pour chacun : l’affaire, le problème de droit, la solution, la problématique, le plan, puis tout réécrire de mémoire. Une séance réussie fait monter l’arrêt d’un niveau. La salle est validée quand tous sont au moins « Maîtrisé ».`,
  pret: 'Tout restitué de mémoire. Prêt pour le TD.',
};
const SALLE_EVAL = {
  titre: 'Évaluation TD : les 59 questions', unite: 'question', maitrise: 'maîtrisée', niveaux: NIVEAUX_EVAL,
  prog: progressionEval,
  elements: () => QUESTIONS.map((x) => ({ cle: String(x.n), nom: `${x.n}. ${x.q}`, ref: THEMES_EVAL[x.th], detail: THEMES_EVAL[x.th], niveau: suiviEval(x.n).niveau, lancer: () => lancerEval(x.n) })),
  reviser: () => lancerEval(),
  premier: () => 'Lancer une séance',
  texte: () => `${QUESTIONS.length} questions de cours, jusqu’au 29 novembre. Chaque séance en reprend quatre, les moins sûres d’abord : reconnaître ce qu’il faut citer, compléter la phrase clé, puis restituer la réponse de mémoire, avec une épreuve de pièges au milieu. La salle est validée quand toutes sont au moins « Maîtrisée ».`,
  pret: 'Les 59 questions restituées. Prêt pour l’évaluation.',
};
const lancerGalop = (n = null) => lancer({ type: 'mode', mode: 'galop', titre: n ? `Question ${n}` : 'Galop', rounds: GALOP_ADMIN.rounds(n) });
const SALLE_GALOP = {
  titre: 'Galop : cours et arrêts', court: 'galop', unite: 'question', maitrise: 'maîtrisée', niveaux: NIVEAUX_EVAL,
  prog: GALOP_ADMIN.progression,
  elements: () => GALOP_ADMIN.QUESTIONS.map((x) => ({ cle: String(x.n), nom: `${x.n}. ${x.q}`, ref: GALOP_ADMIN.THEMES[x.th], detail: `Séance ${x.th} · ${GALOP_ADMIN.THEMES[x.th]}`, niveau: GALOP_ADMIN.suivi(x.n).niveau, lancer: () => lancerGalop(x.n) })),
  reviser: () => lancerGalop(),
  premier: () => 'Lancer une séance',
  texte: () => `${GALOP_ADMIN.QUESTIONS.length} questions sur le cours et les arrêts des fiches 1 à 6, jusqu’au 7 décembre. Chaque séance en reprend quatre, les moins sûres d’abord : reconnaître l’arrêt ou le texte à citer, compléter la phrase clé, puis restituer la réponse de mémoire, avec une épreuve de pièges au milieu. La salle est validée quand toutes sont au moins « Maîtrisée ».`,
  pret: 'Tout restitué de mémoire. Prêt pour le galop.',
};
function salleTD() {
  if (etat.matiere === 'admin' && etat.equipe === 2 && evalOuverte(undefined, GALOP_FIN, GALOP_DEBUT)) return SALLE_GALOP;
  if (etat.equipe !== 1) return null;
  if (etat.matiere === 'admin' && evalOuverte(undefined, CMT_FIN)) return SALLE_CMT;
  if (etat.matiere === 'oblig' && evalOuverte()) return SALLE_EVAL;
  return null;
}
const commentairesDispo = () => !!salleTD();
const progressionTD = () => salleTD().prog();
const etatTD = () => { const p = progressionTD(); return p.parfaite ? 'parfaite' : p.acquis === p.total ? 'gagnee' : 'cours'; };
const pointsNiveau = (niveau, noms) => h('span', { class: 'cmt-niveau', 'aria-label': `Niveau : ${noms[niveau]}` }, h('span', { class: 'cmt-points' }, [0, 1, 2].map((k) => h('i', { class: k < niveau ? 'plein' : '' }))), h('small', {}, noms[niveau]));
function ecranCommentaires() {
  const S = salleTD(); if (!S) { aller('carte'); return; }
  montrer(barreHaut(), h('button', { class: 'bouton-matiere', onClick: () => { son('retour'); fixerSens('arriere'); aller('carte'); } }, icone('retour', 18), 'Les chambres'),
    h('section', { class: 'role cmt-liste' }, h('p', { class: 'surtitre' }, 'Chambre bonus'), h('h1', {}, S.court === 'galop' ? 'Galop' : 'Évaluation TD'),
      h('p', { class: 'page-sous' }, S.texte()),
      h('button', { class: 'bouton-or', 'data-cmt-prio': '', onClick: () => S.reviser() }, S.premier()),
      h('ul', { class: 'cmt-arrets' }, S.elements().map((e) => h('li', {}, h('button', { class: 'cmt-arret', 'data-cmt': e.cle, onClick: () => e.lancer() },
        h('span', { class: 'cmt-arret-txt' }, h('b', {}, e.nom), h('small', {}, e.detail)), pointsNiveau(e.niveau, S.niveaux)))))));
}

// Vers l'examen : un enchaînement facultatif, sans rappel ni compte à rebours.
const NIVEAUX_EXAMEN = [
  { nom: 'Première instance', txt: 'Trois épreuves pour se mettre en route', oblig: ['qualif', 'remede', 'frise'], admin: ['paires', 'puzzle', 'frise'], intro: ['tri', 'memory', 'frise'], constit: ['nuancier', 'memory', 'frise'] },
  { nom: 'Appel', txt: 'Cinq épreuves : cas, plans, et des réponses à écrire soi-même', oblig: ['cas', 'flash', 'formule', 'atelier', 'plaide'], admin: ['puzzle', 'juge', 'formule', 'atelier', 'plaide'], intro: ['mot', 'flash', 'quiadit', 'plan', 'scanner'], constit: ['pouvoirs', 'flash', 'quiadit', 'plan', 'plume'], txtIntro: 'Cinq épreuves : une définition à écrire, un plan à choisir' },
  { nom: 'Cassation', txt: 'Six épreuves pour te la mettre vraiment', oblig: ['atelier', 'express', 'cas', 'formule', 'plaide', 'plan'], admin: ['atelier', 'juge', 'formule', 'express', 'frise', 'plaide'], intro: ['rangement', 'flash', 'plan', 'quiadit', 'mot', 'flash'], constit: ['pouvoirs', 'flash', 'plan', 'plume', 'nuancier', 'flash'], txtIntro: 'Six épreuves, dont deux définitions à écrire' },
  { nom: 'Partiel blanc', txt: '20 minutes, une dizaine d’épreuves, puis ton bilan par chambre. Un repère, pas une note', partiel: true,
    oblig: ['qualif', 'cas', 'flash', 'atelier', 'formule', 'remede', 'express', 'plaide', 'frise'], admin: ['paires', 'juge', 'flash', 'atelier', 'formule', 'express', 'plan', 'plaide', 'frise', 'architecte'],
    intro: ['tri', 'mot', 'flash', 'quiadit', 'memory', 'scanner', 'plan', 'rangement', 'flash', 'frise'],
    constit: ['pouvoirs', 'mot', 'flash', 'quiadit', 'memory', 'plume', 'plan', 'nuancier', 'flash', 'frise'] },
];
function lancerExamen(i) {
  const n = NIVEAUX_EXAMEN[i];
  const zones = zonesCours();
  const dus = aRevoir(ix, zones); const deja = new Set();
  const types = estConstit() ? n.constit : estIntro() ? n.intro : estOblig() ? n.oblig : n.admin;
  // Les épreuves à réponse libre viennent du module d'examen ; à défaut de contenu, une épreuve classique les remplace.
  const tirerBase = (t) => (estL1() && t === 'plan' ? { type: 'plan', ...roundPlan(ix, melange(ix.sujets, Math.random)[0]) } : tirerRound(ix, t, zones, dus, Math.random, deja, true));
  const tirer = (t) => (['flash', 'plaide', 'trous', 'express', 'syllogisme', 'casnu'].includes(t) ? roundExamen(ix, t, zones, dus, deja) || tirerRound(ix, estL1() ? 'memory' : estOblig() ? 'cas' : 'puzzle', zones, dus, Math.random, deja) : tirerBase(t));
  lancer({ type: n.partiel ? 'partiel' : 'examen', long: i >= 2, titre: `Vers l’examen : ${n.nom.toLowerCase()}`, rounds: types.map(tirer) });
}
// Chambres fragiles : les chambres où l'étudiant se trompe le plus, d'après ses fiches (L2 seulement).
const nomChambre = (z) => ix.zones.find((x) => x.id === z)?.titre || `Chambre ${z}`;
const mesFragiles = () => (estL1() ? [] : chambresFragiles(ix, zonesCours()).filter((c) => typesFragile(ix, c.zone).length));
function lancerFragile(z, duProgramme = false) {
  const ratees = chambresFragiles(ix, [z], { min: 0, seuil: 2 })[0]?.ids || [];
  const dus = [...ratees, ...aRevoir(ix, [z]).filter((id) => !ratees.includes(id))];
  const rounds = composerFragile(ix, z, dus);
  if (!rounds) { toast('Rien à revoir dans cette chambre pour l’instant.'); return; }
  lancer({ type: 'examen', fragile: true, revue: z, duProgramme, titre: `Chambre fragile : ${nomChambre(z)}`, rounds });
}
function blocFragiles() {
  const liste = mesFragiles();
  if (!liste.length) return null;
  return h('section', { class: 'fragiles' }, h('h2', {}, 'Mes chambres fragiles'),
    h('p', { class: 'page-sous' }, 'Là où tu te trompes le plus. Quatre épreuves dans la chambre, tes fiches ratées d’abord.'),
    h('ul', { class: 'cmt-arrets' }, liste.map((c) => h('li', {}, h('button', { class: 'cmt-arret', 'data-fragile': c.zone, onClick: () => lancerFragile(c.zone) },
      h('span', { class: 'cmt-arret-txt' }, h('b', {}, nomChambre(c.zone)), h('small', {}, `${c.ok} sur ${c.ok + c.ko} réussies`)),
      h('span', { class: 'fragile-taux' }, `${Math.round(c.taux * 100)} %`))))));
}
// LES PARTIELS ---------------------------------------------------------------------
// Une convocation de papier sur l'accueil : la date, et ce qu'il y a à revoir aujourd'hui.
const dateLongue = (iso) => new Date(`${iso}T12:00:00Z`).toLocaleDateString('fr-FR', { weekday: 'long', day: 'numeric', month: 'long', timeZone: 'UTC' });
const delaiPartiel = (n) => (n === 0 ? 'C’est aujourd’hui' : n === 1 ? 'C’est demain' : `Dans ${n} jours`);
// Un partiel porte sur tout le cours : le programme prend aussi les chambres pas encore ouvertes.
const zonesPartiel = () => ix.zones.filter((z) => !z.travaux && !z.bonus && ix.cartes.some((a) => a.zones.includes(z.id))).map((z) => z.id);
const fragilesPartiel = () => (estL1() ? [] : chambresFragiles(ix, zonesPartiel(), { max: 99 }).filter((c) => typesFragile(ix, c.zone).length));
const programmeDuJour = () => programme({ zones: zonesPartiel(), part: (z) => progressionZone(z).part, fragiles: fragilesPartiel().map((c) => c.zone) });
function lancerDuProgramme(z) {
  if (fragilesPartiel().some((c) => c.zone === z)) lancerFragile(z, true); else reviserZone(z, true);
}
const feuilletDate = (iso) => h('span', { class: 'feuillet', 'aria-hidden': 'true' },
  h('small', {}, new Date(`${iso}T12:00:00Z`).toLocaleDateString('fr-FR', { weekday: 'short', timeZone: 'UTC' })),
  h('b', {}, String(+iso.slice(8))),
  h('small', {}, new Date(`${iso}T12:00:00Z`).toLocaleDateString('fr-FR', { month: 'short', timeZone: 'UTC' })));
function cartePartiel() {
  const m = etat.matiere; const s = suiviPartiels(); const iso = datePartiel(m); const n = joursAvant(m);
  if (iso && n >= 0) {
    const zones = programmeDuJour(); const faites = zones.filter(faiteAujourdhui).length;
    const sous = n === 0 ? 'Trois minutes pour te mettre en route, puis bon courage.'
      : faites === zones.length ? 'Programme du jour terminé. Repose-toi.'
        : `${pluriel(zones.length, 'chambre')} à revoir aujourd’hui${faites ? `, ${faites} déjà ${faites > 1 ? 'faites' : 'faite'}` : ''}`;
    return h('button', { class: 'convocation', 'data-partiel': '', onClick: () => aller('partiels') },
      feuilletDate(iso), h('span', { class: 'convocation-txt' }, h('small', {}, `Partiel de ${matiereDe(m).nom.replace(/^D/, 'd').replace(/^I/, 'i')}`), h('b', {}, delaiPartiel(n)), h('span', {}, sous)),
      h('span', { class: 'convocation-va', 'aria-hidden': 'true' }, icone('chevron', 22)));
  }
  if (!periodeOuverte() || s.sans[m] || (iso && n < 0)) return null;
  return h('div', { class: 'convocation convocation-vide', 'data-partiel-date': '' },
    h('span', { class: 'convocation-txt' }, h('b', {}, `Ton partiel de ${matiereDe(m).nom.replace(/^D/, 'd').replace(/^I/, 'i')}, c’est quand ?`), h('span', {}, 'Donne la date : Gdroit répartit les chambres sur les jours qui restent.')),
    h('div', { class: 'convocation-actions' },
      h('button', { class: 'bouton-or', onClick: () => choisirDates() }, 'Donner ma date'),
      h('button', { class: 'bouton-lien', onClick: () => { sansPartiel(m); accueil(); } }, 'Je n’en ai pas')));
}
function choisirDates() {
  const champs = matieresAnnee().map((m) => {
    const champ = h('input', { type: 'date', class: 'code', id: `partiel-${m.id}`, min: enIso(jour()), max: enIso(jour() + 180), value: datePartiel(m.id) || '' });
    return { m, champ, ligne: h('div', { class: 'date-partiel' }, h('label', { for: `partiel-${m.id}` }, m.nom), champ) };
  });
  const voile = h('div', { class: 'voile', onClick: (e) => { if (e.target === voile) voile.remove(); } }, h('div', { class: 'boite', role: 'dialog', 'aria-label': 'Dates des partiels' },
    h('h2', {}, 'Tes partiels'), h('p', { class: 'aide-claire' }, 'Laisse vide une matière sans partiel. Tu peux changer quand tu veux.'),
    champs.map((c) => c.ligne),
    h('div', { class: 'boite-actions' },
      h('button', { class: 'bouton-or', onClick: () => {
        const passe = champs.find((c) => c.champ.value && c.champ.value < enIso(jour()));
        if (passe) return toast(`${passe.m.nom} : cette date est déjà passée.`);
        for (const c of champs) if ((c.champ.value || null) !== datePartiel(c.m.id)) fixerDate(c.m.id, c.champ.value || null);
        voile.remove(); son('valide'); suivre('partiels_date', { n: champs.filter((c) => c.champ.value).length });
        if (datePartiel()) aller('partiels'); else aller('palais');
      } }, 'Enregistrer'),
      h('button', { class: 'bouton-lien', onClick: () => voile.remove() }, 'Annuler'))));
  document.body.append(voile);
}
function ecranPartiels() {
  const iso = datePartiel(); const n = joursAvant();
  if (!iso || n < 0) { aller('palais'); return; }
  const zones = programmeDuJour(); const prochaine = zones.find((z) => !faiteAujourdhui(z));
  const autres = matieresAnnee().filter((m) => m.id !== etat.matiere && datePartiel(m.id) && joursAvant(m.id) >= 0);
  const ligne = (z) => {
    const faite = faiteAujourdhui(z); const c = fragilesPartiel().find((x) => x.zone === z);
    return h('li', {}, h('button', { class: `cmt-arret chambre-jour${faite ? ' faite' : ''}`, 'data-programme': z, onClick: () => lancerDuProgramme(z) },
      h('span', { class: 'cmt-arret-txt' }, h('b', {}, nomChambre(z)), h('small', {}, faite ? 'Revue aujourd’hui' : c ? `Chambre fragile, ${Math.round(c.taux * 100)} % de réussite` : `${Math.round(progressionZone(z).part * 100)} % acquis`)),
      h('span', { class: 'chambre-jour-etat' }, faite ? icone('juste', 20) : icone('reprendre', 18))));
  };
  montrer(barreHaut(), retourPalais(), h('section', { class: 'role page-partiels' },
    h('div', { class: 'convocation convocation-tete' }, feuilletDate(iso), h('span', { class: 'convocation-txt' }, h('small', {}, matiereDe(etat.matiere).nom), h('b', {}, delaiPartiel(n)), h('span', {}, `Le ${dateLongue(iso)}`))),
    n === 0 ? [h('h1', {}, 'Le jour J'), h('p', { class: 'page-sous' }, 'Rien de neuf à apprendre aujourd’hui. Trois épreuves courtes, pour arriver en ayant déjà répondu à quelque chose.'),
      h('button', { class: 'bouton-or', onClick: lancerExpress }, 'Trois minutes')]
      : [h('h1', {}, 'Aujourd’hui'),
        h('p', { class: 'page-sous' }, prochaine === undefined ? 'C’est fait pour aujourd’hui. La suite demain.' : zones.length > 1 ? `${zones.length} chambres, quelques minutes chacune. Les plus fragiles d’abord.` : 'Une chambre, quelques minutes.'),
        prochaine === undefined ? null : h('button', { class: 'bouton-or', 'data-programme-suite': '', onClick: () => lancerDuProgramme(prochaine) }, zones.some(faiteAujourdhui) ? 'Continuer' : 'Commencer'),
        h('ul', { class: 'cmt-arrets' }, zones.map(ligne))],
    n > 1 ? ligneEntree('partiel-blanc', 'balance', 'Partiel blanc', '20 minutes, puis un bilan par chambre', () => lancerExamen(3), 0) : null,
    autres.length ? h('p', { class: 'page-sous autres-partiels' }, autres.map((m) => `${m.nom} : ${delaiPartiel(joursAvant(m.id)).replace(/^D/, 'd').replace(/^C/, 'c')}.`).join(' ')) : null,
    h('button', { class: 'bouton-lien', onClick: choisirDates }, 'Changer mes dates')));
}

function ecranExamen() {
  montrer(barreHaut(), retourPalais(), h('section', { class: 'role' }, h('h1', {}, 'Vers l’examen'),
    h('p', { class: 'page-sous' }, 'Quand tu as envie de te tester. Plus le niveau monte, plus ça se corse.'),
    blocFragiles(),
    NIVEAUX_EXAMEN.map((n, i) => ligneEntree(`niveau-${i + 1}`, 'balance', n.nom, (estL1() && n.txtIntro) || n.txt, () => lancerExamen(i), i * 2.2))));
}

// Le mini-jeu, à part des épreuves : il se débloque en boutique.
function blocDunk() {
  const d = etat.dunk;
  // Les obligations puisent dans tout le cours, chapitres en travaux compris.
  const jouer = (mode) => {
    const zones = estOblig() || estL1() ? ix.zones.filter((z) => !z.travaux).map((z) => z.id) : zonesOuvertes(ix);
    if (document.querySelector('.palais-portes')) return;
    const p = portes({ pose: POSE_MODE.dunk, titre: 'Dunk shot', sonFerme: () => son('porte') });
    p.pret.then(() => {
      afficherOnglets(false);
      lancerDunk({ ix, zones, dus: aRevoir(ix, zones).filter((id) => M().arrets[id]), mode, montrer, nom: estRose() ? 'Canettes' : 'Jetons', sortir: () => aller('palais') });
      p.ouvrir();
    });
  };
  const entete = h('span', { class: 'role-icone' }, icone('dunk', 28));
  return h('div', { class: 'role-ligne dunk-bloc', 'data-mode': 'dunk' },
    entete, h('span', { class: 'role-txt' }, h('b', {}, 'Dunk shot'), h('small', {}, d.record ? `Record : ${pluriel(d.record, 'panier')}` : estL1() ? 'Notions, définitions, citations : un panier par bonne réponse' : 'Articles, arrêts, cours : un panier par bonne réponse'),
      h('span', { class: 'dunk-choix' },
        h('button', { class: 'bouton-fantome', onClick: () => jouer('cinq') }, '5 paniers'),
        d.infini ? h('button', { class: 'bouton-fantome', onClick: () => jouer('infini') }, 'Infini') : h('button', { class: 'bouton-fantome', onClick: () => aller('boutique') }, icone('cadenas', 16), 'Infini'))));
}

// La première séance d'une matière : un seul exercice, le plus parlant, une minute.
// Le but : comprendre en jouant ce que fait Gdroit, puis avoir envie de relancer.
const DECOUVERTE = { admin: ['paires', 'juge'], oblig: ['qualif', 'remede'], constit: ['nuancier', 'pouvoirs'], intro: ['tri', 'mot'] };
const decouverteDue = () => {
  const p = new URLSearchParams(location.search);
  if (modeTest() && !p.has('decouverte')) return false;
  return !M().decouverte && !M().xp && !M().enCours;
};
function lancerDecouverte(rang = 0) {
  const modes = DECOUVERTE[etat.matiere] || DECOUVERTE.admin;
  const mode = modes[rang % modes.length];
  const zones = etat.matiere === 'constit' && mode === 'nuancier' ? [...new Set([...zonesDuJour(ix), 2])] : zonesDuJour(ix);
  lancer({ type: 'decouverte', mode, titre: rang ? 'Encore une minute' : 'Ta première séance', rounds: [tirerRound(ix, mode, zones, [], Math.random, new Set())] });
}
// Maquette : la séance s'ouvre sur un « Vrai ou faux ? » d'un seul geste, puis continue comme avant.
// Sans arrêt utilisable (L1), rien ne change. En mode test, seulement avec ?vraifaux, pour ne pas déranger les autres tests.
function avecOuverture(rounds, zones) {
  if (modeTest() && !new URLSearchParams(location.search).has('vraifaux')) return rounds;
  const vf = vraiFauxOuverture(ix, zones);
  return vf ? [vf, ...rounds] : rounds;
}
function lancerRevisionJour() {
  const zones = zonesDuJour(ix);
  const dus = aRattraper(ix, zones);
  const rounds = composerRevision(ix, zones, dus);
  lancer({ type: 'revision', titre: 'À revoir aujourd’hui', rounds: avecOuverture(rounds, zones) });
}
function lancerDefi() {
  const zones = zonesDuJour(ix);
  lancer({ type: 'defi', titre: 'Défi du jour', rounds: avecOuverture(composerDefi(ix, zones, aRevoir(ix, zones), Math.random, { debutant: (etat.stats?.seances || 0) < 3 }), zones) });
}
function lancerExpress() {
  const zones = zonesDuJour(ix); const dus = aRevoir(ix, zones);
  const deja = new Set();
  const types = estConstit() ? ['pouvoirs', 'mot', 'nuancier'] : estIntro() ? ['tri', 'mot', 'memory'] : estOblig() ? ['qualif', 'remede', 'qualif'] : ['paires', 'puzzle', 'paires'];
  lancer({ type: 'express', titre: 'Trois minutes', rounds: avecOuverture(types.map((t) => tirerRound(ix, t, zones, dus, Math.random, deja)), zones) });
}
// L'atelier : trois niveaux, comme les juridictions.
const NIVEAUX_ATELIER = [[1, 'Première instance', 'Un problème, des faits complets'], [2, 'Appel', 'Deux problèmes enchaînés'], [3, 'Cassation', 'Plusieurs problèmes, des faits lacunaires'], [null, 'Au hasard', 'Un cas des chambres ouvertes']];
function choixNiveauAtelier() {
  const voile = h('div', { class: 'voile', onClick: (e) => { if (e.target === voile) voile.remove(); } }, h('div', { class: 'boite boite-genre', role: 'dialog', 'aria-label': 'Niveau du cas' },
    h('h2', {}, 'L’atelier du cas pratique'), h('p', {}, 'Quel niveau ?'),
    h('div', { class: 'boite-actions' },
      NIVEAUX_ATELIER.map(([n, nom, txt]) => h('button', { class: n ? 'bouton-or at-niveau' : 'bouton-fantome', 'data-niveau': n || 'hasard', onClick: () => { voile.remove(); lancer({ type: 'mode', mode: 'atelier', titre: `L’atelier du cas pratique${n ? `, ${nom.toLowerCase()}` : ''}`, rounds: [tirerAtelier(ix, zonesCours(), n)] }); } }, h('b', {}, nom), h('small', {}, txt))),
      h('button', { class: 'bouton-lien', onClick: () => voile.remove() }, 'Fermer'))));
  document.body.append(voile);
}
// Le bon plan et l'architecte : commentaire d'arrêt, dissertation ou au hasard.
const GENRES = [['C', 'Commentaire d’arrêt'], ['D', 'Dissertation'], [null, 'Au hasard']];
function choixGenre(m) {
  const voile = h('div', { class: 'voile', onClick: (e) => { if (e.target === voile) voile.remove(); } }, h('div', { class: 'boite boite-genre', role: 'dialog', 'aria-label': 'Type de sujet' },
    h('h2', {}, nomsModes()[m][0]), h('p', {}, 'Sur quel type de sujet ?'),
    h('div', { class: 'boite-actions' },
      GENRES.map(([g, nom]) => h('button', { class: g ? 'bouton-or' : 'bouton-fantome', 'data-genre': g || 'hasard', onClick: () => { voile.remove(); lancerMode(m, g); } }, nom)),
      h('button', { class: 'bouton-lien', onClick: () => voile.remove() }, 'Fermer'))));
  document.body.append(voile);
}
function lancerMode(m, genre = null) {
  if (m === 'commentaire') { lancerCommentaire(arretPrioritaire()); return; }
  if (m === 'evaltd') { lancerEval(); return; }
  if (m === 'galop') { lancerGalop(); return; }
  if (m === 'hebdo') { lancerHebdo(); return; }
  // En obligations, un exercice choisi puise dans tout le cours : les chambres rythment le défi et les audiences.
  // La formule puise dans toutes les chambres ouvertes : peu d'arrêts s'y prêtent.
  let zones = m === 'formule' && !estOblig() ? zonesOuvertes(ix) : zonesCours();
  let source = ix;
  if (genre) {
    // Un type choisi puise dans toutes les chambres ouvertes, pour toujours trouver un sujet.
    const ouvertes = estOblig() ? zones : zonesOuvertes(ix);
    const sujets = ix.sujets.filter((s) => s.type === genre && s.zones.some((z) => ouvertes.includes(z)));
    if (sujets.length) { source = { ...ix, sujets }; zones = ouvertes; }
  }
  const dus = aRevoir(ix, zones);
  const n = m === 'paires' || m === 'qualif' ? 3 : estL1() ? (['quiadit', 'scanner', 'pouvoirs', 'nuancier'].includes(m) ? 1 : 2) : m === 'memory' || m === 'rangement' || m === 'formule' ? 1 : 2;
  const deja = new Set();
  const titre = nomsModes()[m][0] + (genre && source !== ix ? (genre === 'C' ? ', commentaire' : ', dissertation') : '');
  const entiere = m === 'formule';
  lancer({ type: 'mode', mode: m, genre, titre, rounds: Array.from({ length: n }, () => tirerRound(source, m, zones, dus, Math.random, deja, entiere)) });
}

// SÉANCE ------------------------------------------------------------------------
const DUREE_PARTIEL = 20 * 60000;
function lancer({ rounds, titre, type, zone, reprise, mode, genre = null, long = false, defiAmi = null, fragile = false, revue = null, duProgramme = false }) {
  if (document.querySelector('.palais-portes')) return;
  rappelMasque = false;
  const vis = estVisiteur();
  const S = reprise
    ? { ...reprise, rounds: JSON.parse(JSON.stringify(reprise.rounds)), touches: new Map(reprise.touches), nettoyer: [], visiteur: reprise.visiteur ?? vis }
    : { rounds, titre, type, zone, mode, genre, long, defiAmi, ...(fragile ? { fragile: true } : {}), ...(revue ? { revue } : {}), ...(duProgramme ? { duProgramme: true } : {}), i: 0, xp: 0, jetons: 0, combo: 0, comboMax: 0, vies: type === 'boss' ? 3 : null, scores: [], touches: new Map(), nettoyer: [], parfaites: 0, visiteur: vis };
  ({ type, titre, zone } = S);
  if (!reprise) S.partsAvant = partsZones();
  if (!reprise) { S.debut = Date.now(); suivre('seance_debut', { seance: type, mode: mode || null, n: S.rounds.length, matiere: etat.matiere, premiere: !etat.stats.seances, ...(S.fragile ? { fragile: true } : {}), ...(S.duProgramme ? { programme: true } : {}), ...(vis ? { visiteur: true } : {}) }); }
  // Copie intacte des épreuves : c'est elle qui sert à reprendre après une coupure.
  const copie = JSON.stringify(S.rounds);
  function memoriser() {
    const { nettoyer, ...reste } = S; void nettoyer;
    M().enCours = { ...reste, rounds: JSON.parse(copie), touches: [...S.touches] };
    sauver();
  }
  const pips = h('div', { class: 'pips', role: 'img' });
  const compteur = h('div', { class: 'combo', 'aria-live': 'polite' });
  const vies = h('div', { class: 'vies' });
  const scene = h('main', { class: 'scene' });
  const decor = h('div', { class: 'decor-seance', 'aria-hidden': 'true' });
  const quitter = h('button', { class: 'quitter', 'aria-label': 'Quitter la séance', onClick: () => demanderQuitter() }, icone('fermer', 22));
  const chrono = h('div', { class: 'chrono-partiel', 'aria-live': 'off' });
  const entete = h('header', { class: 'entete-seance' }, quitter, pips, S.vies !== null ? vies : type === 'partiel' ? chrono : compteur);
  // Partiel blanc : 20 minutes au total, la séance s'arrête net à la fin du temps.
  let arreterTic;
  if (type === 'partiel') {
    S.debut ||= Date.now();
    const tic = setInterval(() => {
      if (!chrono.isConnected && document.querySelector('.resultats, .palais')) { clearInterval(tic); return; }
      const reste = Math.max(0, DUREE_PARTIEL - (Date.now() - S.debut));
      const mn = Math.floor(reste / 60000); const sec = Math.floor((reste % 60000) / 1000);
      chrono.textContent = `${mn}:${String(sec).padStart(2, '0')}`;
      chrono.classList.toggle('presse', reste < 120000);
      if (reste === 0) { clearInterval(tic); S.nettoyer.forEach((f) => f()); S.nettoyer = []; S.tempsEcoule = true; finir(true); }
    }, 1000);
    arreterTic = () => clearInterval(tic);
    S.nettoyer.push(arreterTic);
  }

  function demanderQuitter() {
    const voile = h('div', { class: 'voile' }, h('div', { class: 'boite', role: 'dialog', 'aria-label': 'Quitter la séance' },
      h('p', {}, 'Quitter maintenant ? Cette séance ne comptera pas pour ta série.'),
      h('div', { class: 'boite-actions' },
        h('button', { class: 'bouton-lien sombre', onClick: () => voile.remove() }, 'Continuer la séance'),
        h('button', { class: 'bouton-or', onClick: () => { voile.remove(); suivre('seance_quitte', { seance: S.type, ...(S.fragile ? { fragile: true } : {}), ...(S.duProgramme ? { programme: true } : {}), i: S.i + 1, epreuve: S.rounds[S.i]?.type, matiere: etat.matiere, duree: S.debut ? Math.round((Date.now() - S.debut) / 1000) : null }); S.nettoyer.forEach((f) => f()); M().enCours = null; sauver(); animerPalais = true; fixerSens('arriere'); if (estVisiteur()) matieres(); else aller('palais'); } }, 'Quitter'))));
    document.body.append(voile);
  }

  function majEntete() {
    pips.setAttribute('aria-label', `Épreuve ${S.i + 1} sur ${S.rounds.length}`);
    pips.replaceChildren(...S.rounds.map((_, k) => h('i', { class: k < S.i ? 'fait' : k === S.i ? 'en-cours' : '' })));
    compteur.textContent = S.combo >= 2 ? `${S.combo} de suite` : '';
    compteur.classList.toggle('chaud', S.combo >= 5);
    if (S.vies !== null) vies.replaceChildren(...[0, 1, 2].map((k) => h('span', { class: k < S.vies ? 'vie' : 'vie perdue' }, icone('coeur', 16))));
  }

  // Lexou réagit pendant l'épreuve : trois, six et dix de suite, ou une erreur rattrapée. Jamais plus d'une fois
  // toutes les huit secondes, quatre fois par séance au plus, et pas pendant un partiel blanc.
  function lexouPendantLeJeu(rattrape) {
    if (type === 'partiel' || (S.coucous || 0) >= 4 || Date.now() - (S.dernierCoucou || 0) < 8000) return;
    const quoi = S.combo === 3 ? ['clin', 'Trois de suite.'] : S.combo === 6 ? ['marteau', 'Six d’affilée. Le jury note.'] : S.combo === 10 ? ['tribune', 'Dix. Rien à redire.'] : rattrape && S.combo === 1 && Math.random() < 0.5 ? ['lunettes', 'Bien rattrapé.'] : null;
    if (!quoi) return;
    S.coucous = (S.coucous || 0) + 1; S.dernierCoucou = Date.now();
    coucou(...quoi);
  }

  const ctx = {
    boss: type === 'boss',
    combo(ok, muet = false) {
      const rattrape = ok && S.dernierFaux;
      S.dernierFaux = !ok;
      S.combo = ok ? S.combo + 1 : 0;
      lexouPendantLeJeu(rattrape);
      S.comboMax = Math.max(S.comboMax, S.combo);
      if (!muet) ctx.sonner(ok);
      majEntete();
    },
    // Le son suit la série : chaque bonne réponse de suite monte d'une note.
    sonner(ok) {
      if (S.combo === 5 || S.combo === 10) son('combo', { niveau: S.combo });
      else son(ok ? 'ok' : 'ko', { niveau: S.combo });
      vibrer(ok ? 10 : [14, 50, 14]);
      if (!ok && estRose()) bebew();
    },
    decor: (el) => decor.replaceChildren(el),
    aide() { S.aide = true; },
    get long() { return S.long; },
    noter(id, ok, conf) {
      if (!ix.parId.has(id)) return; // seules les fiches du cours sont suivies
      const monte = noter(id, ok, conf, S.aide);
      if (monte) S.montees = (S.montees || 0) + 1;
      if (monte === 'prime') (S.primes ||= []).push(id);
      const t = S.touches.get(id) || { ok: 0, ko: 0 };
      t[ok ? 'ok' : 'ko']++; S.touches.set(id, t);
    },
    gain(xp) {
      const m = S.combo >= 10 ? 3 : S.combo >= 5 ? 2 : 1;
      S.xp += xp * m;
    },
    touche: () => false,
    nettoyage: (f) => S.nettoyer.push(f),
    async fin(res) {
      // Un double appui sur Continuer ne doit pas sauter une épreuve.
      if (finEnCours) return;
      finEnCours = true;
      S.nettoyer.filter((f) => f !== arreterTic).forEach((f) => f());
      S.nettoyer = arreterTic ? [arreterTic] : [];
      S.scores.push(res.score); if (res.parfait) S.parfaites++;
      suivre('epreuve', { seance: S.type, i: S.i + 1, epreuve: S.rounds[S.i]?.type, score: Math.round(res.score * 100) / 100 });
      // Deux pièces pour une épreuve réussie, une pour une épreuve à moitié réussie.
      // En appel, des points seulement : rater exprès ne doit rien rapporter.
      if (S.type !== 'appel') S.jetons += res.score >= 0.8 ? PIECES_EPREUVE : res.score >= 0.4 ? 1 : 0;
      if (S.vies !== null && res.score < 0.6) S.vies--;
      S.i++;
      const derniere = S.i >= S.rounds.length || S.vies === 0;
      // Mémorisé avant l'animation : une coupure pendant la réaction ne fait rien perdre.
      if (!derniere) memoriser();
      if (res.parfait) {
        majEntete();
        if (estRose()) { son('slay'); vibrer([20, 60, 20]); await slayDiva(effets() ? chouette('clin', { taille: 210 }) : null); } else { son('parfait'); retardEpreuve = 0.7; if (!derniere) await reagir(res.score); }
      } else if (!derniere) { son('valide'); retardEpreuve = 0.55; await reagir(res.score); }
      if (S.vies === 0) return finir(false);
      if (S.i >= S.rounds.length) return finir(true);
      suivant();
    },
  };

  function suivant() {
    majEntete();
    const r = S.rounds[S.i];
    setTimeout(() => bulleExercice(r.type), 900);
    // Le Juge a son propre lever de rideau : l'audience s'ouvre avec ses trois coups.
    if (r.type !== 'juge' && r.type !== 'cas') son(S.i === 0 ? 'lancement' : 'epreuve', { retard: retardEpreuve });
    retardEpreuve = 0; finEnCours = false; S.aide = false;
    scene.className = 'scene'; scene.replaceChildren(); decor.replaceChildren();
    window.scrollTo(0, 0);
    // Entre deux épreuves d'une séance : l'épreuve suivante entre comme une carte posée sur la table
    if (S.i > 0) {
      const mode = modeAnimation();
      if (mode === 'complet' && scene.animate) {
        scene.animate(
          [{ transform: 'translateY(28px) rotate(-1.5deg) scale(.95)', opacity: 0.8 }, { transform: 'none', opacity: 1 }],
          { duration: 340, easing: 'cubic-bezier(.34, 1.56, .64, 1)' }
        );
        const pip = pips.children[S.i];
        if (pip?.animate) {
          pip.animate(
            [{ transform: 'scale(1.35)' }, { transform: 'scale(1)' }],
            { duration: 260, easing: 'cubic-bezier(.34, 1.56, .64, 1)' }
          );
        }
      } else if (mode === 'leger' && scene.animate) {
        scene.animate([{ opacity: 0 }, { opacity: 1 }], { duration: 180, easing: 'ease-out' });
      }
    }
    Promise.resolve().then(() => TOUS_JEUX[r.type](scene, ctx, r, ix)).catch((e) => {
      suivre('erreur', { type: String(r.type).slice(0, 30), m: String(e?.message || e).slice(0, 120) });
      console.error(e);
      scene.replaceChildren(h('div', { class: 'erreur' }, h('p', {}, 'Cette épreuve n’a pas pu s’afficher. Passe à la suivante.'), continuer('Continuer', () => ctx.fin({ score: 0, parfait: false }))));
    });
  }

  let retardEpreuve = 0; let finEnCours = false;
  function finir(reussi) { if (arreterTic) arreterTic(); M().enCours = null; resultats(S, reussi); }
  // Les portes ne jouent qu'en début de séance. Le chrono de la première épreuve part à leur ouverture.
  const juridiction = S.rounds[S.i].type === 'juge' || S.rounds[S.i].type === 'cas';
  const p = portes({ pose: POSE_MODE[reprise ? 'reprise' : mode || type] || 'debout', titre: juridiction ? 'L’audience est ouverte' : titre, sonFerme: () => son('porte') });
  p.pret.then(() => {
    afficherOnglets(false);
    montrer(decor, entete, scene);
    memoriser();
    suivant();
    p.ouvrir();
  });
}

// Bilan du partiel blanc : ce qui a été réussi, chambre par chambre, d'après les fiches touchées.
function bilanPartiel(S) {
  const parZone = new Map();
  for (const [id, t] of S.touches) {
    const a = ix.parId.get(id); if (!a) continue;
    const z = a.zones?.[0]; if (z === undefined) continue;
    const c = parZone.get(z) || { ok: 0, ko: 0 }; c.ok += t.ok; c.ko += t.ko; parZone.set(z, c);
  }
  const lignes = [...parZone.entries()].sort((x, y) => x[0] - y[0]);
  const joue = S.scores.length; const total = S.rounds.length;
  return h('section', { class: 'res-bilan' }, h('h2', {}, 'Bilan par chambre'),
    S.tempsEcoule ? h('p', { class: 'res-texte' }, `Temps écoulé : ${joue} épreuve${joue > 1 ? 's' : ''} sur ${total}.`) : null,
    lignes.length ? h('ul', {}, lignes.map(([z, c]) => {
      const p = Math.round((c.ok / (c.ok + c.ko || 1)) * 100);
      const nom = ix.zones.find((x) => x.id === z)?.titre || `Chambre ${z}`;
      const revoir = p < 70 && !estL1() && typesFragile(ix, z).length
        ? h('button', { class: 'bouton-lien', 'data-revoir-chambre': z, onClick: () => lancerFragile(z) }, 'Revoir cette chambre') : null;
      return h('li', { class: p >= 70 ? 'solide' : p >= 40 ? 'moyen' : 'fragile' }, h('span', {}, nom), h('b', {}, `${p} %`), h('i', { style: `--p:${p}%` }), revoir);
    })) : h('p', { class: 'res-texte' }, 'Pas assez de réponses pour un bilan.'),
    h('p', { class: 'res-texte discret' }, 'Un repère pour savoir où travailler, pas une note.'));
}

let rappelMasque = false;
function ouvrirGuideInstallModal() {
  const voile = h('div', { class: 'voile', onClick: (e) => { if (e.target === voile) voile.remove(); } },
    h('div', { class: 'boite', role: 'dialog', 'aria-label': 'Installer Gdroit' },
      h('h2', {}, 'Installer Gdroit'),
      h('section', { class: 'installer' }, guideInstallation()),
      h('div', { class: 'boite-actions' },
        h('button', { class: 'bouton-or', onClick: () => voile.remove() }, 'Compris'))));
  document.body.append(voile);
}

function rappelInstallationResultats(moyenne) {
  if (typeof moyenne === 'number' && moyenne < 0.7) return null;
  if (!connecte() || !telephone() || estInstallee() || rappelMasque) return null;
  const inst = etat.reglages?.install;
  if (inst?.jamais) return null;
  if ((inst?.vues || 0) >= 3) return null;
  if (inst?.derniere != null && (jour() - inst.derniere) < 2) return null;
  const bloc = h('div', { class: 'res-rappel-install' },
    h('p', {}, 'Installe Gdroit : une icône, et tu n’as plus à repasser par le navigateur.'),
    h('div', { class: 'res-rappel-actions' },
      h('button', { class: 'bouton-fantome', onClick: () => ouvrirGuideInstallModal() }, 'Comment faire'),
      h('button', { class: 'bouton-lien', onClick: () => {
        rappelMasque = true;
        const ins = (etat.reglages.install = etat.reglages.install || { vues: 0, derniere: null, jamais: false });
        ins.vues = (ins.vues || 0) + 1;
        ins.derniere = jour();
        sauver();
        bloc.remove();
      } }, 'Plus tard'),
      h('button', { class: 'bouton-lien', onClick: () => {
        rappelMasque = true;
        const ins = (etat.reglages.install = etat.reglages.install || { vues: 0, derniere: null, jamais: false });
        ins.jamais = true;
        sauver();
        bloc.remove();
      } }, 'Ne plus proposer')));
  return bloc;
}

function resultats(S, reussi) {
  setTimeout(envoyerProgression, 1500);
  const avant = rang(); const avantGeneral = rangGeneral();
  const moyenne = S.scores.reduce((a, b) => a + b, 0) / (S.scores.length || 1);
  if (S.type === 'decouverte') M().decouverte = (M().decouverte || 0) + 1;
  const vis = Boolean(S.visiteur);
  if (vis) { etat.decouverteFaite = true; }
  suivre('seance_fin', { seance: S.type, ...(S.fragile ? { fragile: true } : {}), ...(S.duProgramme ? { programme: true } : {}), matiere: etat.matiere, score: Math.round(moyenne * 100) / 100, n: S.rounds.length, duree: S.debut ? Math.round((Date.now() - S.debut) / 1000) : null, premiere: !etat.stats.seances });
  noterRevue(S.revue || (S.type === 'zone' ? S.zone : null));
  etat.stats.seances++;
  etat.chouette.seance = jour();
  etat.stats.comboMax = Math.max(etat.stats.comboMax, S.comboMax);
  const parfaite = S.parfaites === S.rounds.length && reussi;
  if (parfaite) etat.stats.parfaites++;
  M().xp += S.xp; ajouterSemaine(S.xp);
  const pieces = crediter(S.jetons);
  const ligneAmi = suiteDefiAmi(S, moyenne);
  if (S.type === 'revision') M().revision = jour();
  if (S.type === 'defi') { M().defiLe = jour(); annoncerDefiJour(); }

  let textBoss = null;
  if (S.type === 'boss') {
    if (reussi) {
      const zm = M().zones;
      const premier = !zm.gagnees.includes(S.zone);
      if (premier) {
        zm.gagnees.push(S.zone);
        ouvrirApres(ix, S.zone);
        etat.jetons += BONUS_AUDIENCE;
      }
      if (S.vies === 3 && !zm.parfaites.includes(S.zone)) zm.parfaites.push(S.zone);
      textBoss = premier ? `Audience gagnée. La chambre suivante s’ouvre, et ${monnaie(BONUS_AUDIENCE)} te reviennent.` : 'Audience gagnée une nouvelle fois.';
    } else textBoss = 'Audience perdue. Révise cette chambre, puis réessaie.';
  }
  // L'audience gagnée dresse un monument ; la dernière de la matière en donne un second.
  const monuments = S.type === 'boss' && reussi ? recolter(matiereComplete).filter((cle) => [cleChambre(etat.matiere, S.zone), cleChambre(etat.matiere, 'fin')].includes(cle)) : [];
  const merite = S.type === 'boss' ? reussi : (S.type === 'revision' || moyenne >= SCEAU_REUSSITE || (S.montees || 0) >= SCEAU_FICHES);
  const sceauManque = !merite && S.type !== 'boss' && etat.serie.dernier !== jour();
  const v = merite ? validerJour() : { nouveau: false, n: etat.serie.n };
  sauver();
  const apres = rang(); const apresGeneral = rangGeneral();
  const nouveaux = evaluerTrophees(ix);
  sauver();

  // Les chambres qui ont avancé pendant la séance, avec une prime à mi-chemin et une autre quand tout est acquis.
  const partsApres = partsZones();
  const paliers = (M().paliersChambres ||= {});
  let primeChambres = 0;
  const avancees = Object.entries(partsApres)
    .map(([id, apres]) => ({ z: ix.zones.find((x) => x.id === Number(id)), avant: S.partsAvant?.[id] ?? apres, apres }))
    .filter((c) => c.z && c.apres > c.avant + 0.004)
    .sort((x, y) => (y.apres - y.avant) - (x.apres - x.avant)).slice(0, 2);
  for (const c of avancees) {
    const deja = paliers[c.z.id] || 0;
    if (c.apres >= 0.5 && deja < 1) { primeChambres += PRIME_MI_CHAMBRE; paliers[c.z.id] = 1; }
    if (c.apres >= 0.999 && deja < 2) { primeChambres += PRIME_CHAMBRE_ACQUISE; paliers[c.z.id] = 2; }
  }
  if (primeChambres) { etat.jetons += primeChambres; sauver(); }
  const ligneChambres = avancees.length ? h('div', { class: 'res-chambres' },
    avancees.map((c) => h('div', { class: 'res-chambre' },
      h('p', {}, h('b', {}, c.z.bonus ? 'Chambre bonus' : `Chambre ${c.z.id}`), ` · ${c.z.titre}`, h('span', { class: 'res-chambre-pct' }, `${Math.round(c.avant * 100)} % → ${Math.round(c.apres * 100)} %`)),
      h('span', { class: 'res-chambre-barre', style: `--avant:${c.avant};--apres:${c.apres}` }, h('i')))),
    primeChambres ? h('p', { class: 'res-chambre-prime' }, `Palier franchi : ${monnaie(primeChambres)}.`) : null) : null;
  const aRevoirListe = [...S.touches.entries()].filter(([, t]) => t.ko > 0).map(([id]) => ix.parId.get(id));
  const fichesRevues = S.type === 'revision' ? [...S.touches.entries()].map(([id, t]) => {
    const a = ix.parId.get(id);
    if (!a) return null;
    const rate = t.ko > 0;
    const nom = a.article ? a.nom : a.court || a.nom;
    const anneeOuRef = a.an ? ` (${a.an})` : a.titre ? ` — ${a.titre}` : '';
    const txtStatut = rate ? 'Encore ratée, elle revient demain' : 'Revue, elle reviendra plus tard';
    return h('li', { class: `fiche-revue ${rate ? 'ko' : 'ok'}` },
      h('button', { onClick: () => { afficherOnglets(true); ongletCourant = 'arrets'; fiche(a.id); } },
        h('b', {}, nom), anneeOuRef ? h('span', { class: 'annee' }, anneeOuRef) : null),
      h('span', { class: `statut-bulle ${rate ? 'statut-ko' : 'statut-ok'}` }, txtStatut));
  }).filter(Boolean) : null;
  const zoneSceau = h('div', { class: 'tampon' });
  const pourcent = Math.round(moyenne * 100);
  const nouveauGrade = apres.i > avant.i || apresGeneral.i > avantGeneral.i;
  const audienceGagnee = S.type === 'boss' && reussi;
  const grandeVictoire = parfaite || audienceGagnee;
  const palier = v.nouveau && v.n > 0 && v.n % 7 === 0;
  // Une seule chouette, celle du moment le plus fort de la séance.
  const poseFin = nouveauGrade ? 'serment' : grandeVictoire ? 'tribune' : palier ? 'debout' : S.type === 'defi' && reussi ? 'tribune'
    : !reussi || moyenne < 0.4 ? 'pause' : moyenne < 0.8 ? 'piles' : 'clin';
  const figureStatique = chouette(poseFin, { taille: 188, classe: `res-chouette ${nouveauGrade || grandeVictoire ? 'grande' : ''}`, vivante: true });
  // Une séance réussie : Lexou fête ça en vidéo, quand c'est possible.
  // Lexou réagit en vidéo, quand c'est possible : feu d'artifice pour un sans-faute ou une audience gagnée,
  // joie pour une séance réussie, perplexité pour une séance à revoir.
  const reaction = grandeVictoire ? 'robe-feu' : reussi && pourcent >= 70 ? ['victoire', 'robe-applaudit', 'robe-danse'][Math.floor(Math.random() * 3)] : 'robe-gratte';
  const figureFin = lexouVideoPossible()
    ? lexouAnime(reaction, { taille: 188, classe: `res-chouette ${nouveauGrade || grandeVictoire ? 'grande' : ''}`, repli: chouette(poseFin, { taille: 188 }) })
    : figureStatique;

  const titreTxt = S.type === 'boss' ? (reussi ? 'Audience gagnée' : 'Audience perdue') : pourcent === 100 ? 'Sans faute' : pourcent >= 70 ? 'Bien jugé' : 'À réviser';
  const titreEl = h('h1', {}, titreTxt);
  const ddReussite = h('dd', { 'aria-label': `${pourcent} %` }, `${pourcent} %`);
  const ddXp = h('dd', { 'aria-label': `+${fmt(S.xp)}` }, `+${fmt(S.xp)}`);
  const nombrePieces = h('dd', { 'aria-label': `+${fmt(pieces)}` }, `+${fmt(pieces)}`);
  const caseReussite = h('div', { class: 'res-case' }, h('dt', {}, 'Réussite'), ddReussite);
  const caseXp = h('div', { class: 'res-case' }, h('dt', {}, 'Expérience'), ddXp);
  const caseJetons = h('div', { class: 'res-case' }, h('dt', {}, estRose() ? 'Canettes' : 'Jetons'), nombrePieces);

  const contenu = h('main', { class: 'resultats' },
    h('div', { class: 'res-scene' },
      figureFin,
      zoneSceau,
      etat.decor === 'jardin' ? [1, 2, 3].map((i) => h('i', { class: `feuille f${i}`, 'aria-hidden': 'true' })) : null,
      etat.decor === 'buren' ? h('span', { class: 'colonnes-buren', 'aria-hidden': 'true' }, [70, 40, 100, 55, 85].map((v, i) => h('i', { style: `height:${v}%;--i:${i}` }))) : null),
    titreEl,
    textBoss ? h('p', { class: 'res-texte' }, textBoss) : null,
    monuments.length ? ecransJardin.gagne(monuments) : null,
    ligneChambres,
    ligneAmi,
    h('dl', { class: 'res-chiffres' }, caseReussite, caseXp, caseJetons),
    S.primes?.length ? h('p', { class: 'res-coffre' }, `Dossier clos : ${S.primes.map((id) => { const a = ix.parId.get(id); return a.article ? a.nom : a.court; }).join(', ')}. Prime de maîtrise : ${monnaie(S.primes.length * PRIME_MAITRISE)}.`) : null,
    sceauManque ? h('p', { class: 'res-texte' }, `Sceau du jour non obtenu : il faut ${Math.round(SCEAU_REUSSITE * 100)} % de réussite ou ${SCEAU_FICHES} fiches reprises.`) : null,
    pieces < S.jetons ? h('p', { class: 'res-texte' }, `Plafond du jour atteint dans cette matière : ${monnaie(PLAFOND_JOUR)}.`) : null,
    v.coffre ? h('p', { class: 'res-coffre' }, `Coffre de série : ${v.etape ?? v.coffre.etape} jours tenus, ${monnaie(v.coffre.jetons)} et ${pluriel(v.coffre.sursis, 'sursis', 'sursis')}.`) : null,
    apres.i > avant.i ? h('div', { class: 'decret' }, h('p', {}, 'Par décret, tu es nommé'), h('strong', {}, apres.nom)) : null,
    apresGeneral.i > avantGeneral.i ? h('div', { class: 'decret' }, h('p', {}, 'Carrière générale, tu deviens'), h('strong', {}, apresGeneral.nom)) : null,
    nouveaux.length ? h('ul', { class: 'res-trophees' }, nouveaux.map((t) => h('li', {}, medaille(metalDe(t.id), true), h('span', {}, h('b', {}, t.nom), h('small', {}, t.txt))))) : null,
    S.type === 'partiel' ? bilanPartiel(S) : null,
    vis ? h('section', { class: 'installer installer-visiteur' },
      h('h2', {}, 'Maintenant, installe Gdroit'),
      h('p', {}, 'Une icône sur ton écran d’accueil, ta série chaque jour, tes chambres qui s’ouvrent au fil du cours.'),
      guideInstallation(),
      contexte().ios ? h('p', { class: 'aide-claire installer-note-ios' }, 'Puis connecte-toi depuis l’icône : une connexion faite dans le navigateur ne la suit pas.') : null,
      h('div', { class: 'visiteur-actions' },
        h('button', { class: 'bouton-fantome', 'data-encore': '', onClick: () => { suivre('decouverte_suite', { choix: 'encore', rang: M().decouverte }); lancerDecouverte(M().decouverte); } }, 'Encore une minute'),
        h('button', { class: 'bouton-fantome', onClick: () => { suivre('decouverte_suite', { choix: 'site' }); ecranConnexion(); } }, 'Continuer sur le site')))
      : S.type === 'decouverte' ? h('section', { class: 'decouverte-suite' },
        h('p', {}, M().decouverte > 1 ? 'Le Défi du jour enchaîne cinq exercices comme ceux-là, choisis selon ce que tu dois revoir : environ cinq minutes par jour.'
          : 'C’est tout pour ta première séance. Chaque jour, le Défi du jour en enchaîne cinq comme celle-ci, choisis selon ce que tu dois revoir.')) : null,
    S.type === 'revision' && fichesRevues?.length ? h('section', { class: 'res-revision' },
      h('h2', {}, 'Fiches revues'),
      h('ul', { class: 'fiches-revues-liste' }, fichesRevues)) :
    aRevoirListe.length && !vis ? h('section', { class: 'res-revoir' }, h('h2', {}, 'À revoir'),
      h('ul', {}, aRevoirListe.slice(0, 6).map((a) => h('li', {}, h('button', { onClick: () => { afficherOnglets(true); ongletCourant = 'arrets'; fiche(a.id); } }, h('b', {}, a.court), a.an ? ` ${a.an}` : ` ${a.titre}`))))) : null,
    vis ? null : S.type === 'decouverte' ? h('div', { class: 'pied' },
      continuer('Encore une minute', () => { suivre('decouverte_suite', { choix: 'encore', rang: M().decouverte }); lancerDecouverte(M().decouverte); }, { 'data-encore': '' }),
      h('button', { class: 'bouton-fantome', onClick: () => { suivre('decouverte_suite', { choix: 'defi', rang: M().decouverte }); lancerDefi(); } }, 'Faire le Défi du jour'),
      h('button', { class: 'bouton-lien', onClick: () => { suivre('decouverte_suite', { choix: 'palais', rang: M().decouverte }); animerPalais = true; fixerSens('arriere'); aller('palais'); } }, 'Retour au Palais')) :
    h('div', { class: 'pied' },
      S.duProgramme && suivanteDuProgramme() !== null ? h('button', { class: 'bouton-or', 'data-programme-suite': '', onClick: () => lancerDuProgramme(suivanteDuProgramme()) }, `Chambre suivante : ${nomChambre(suivanteDuProgramme())}`) : null,
      // Après un jeu lancé seul : le rejouer, ou passer au Défi du jour s'il n'est pas fait.
      S.type === 'mode' && S.mode && S.mode !== 'atelier' ? h('button', { class: 'bouton-or', 'data-encore-mode': '', onClick: () => { lancerMode(S.mode, S.genre || null); } }, 'Encore une') : null,
      S.type === 'mode' && S.mode && S.mode !== 'atelier' && M().defiLe !== jour() ? h('button', { class: 'bouton-fantome', 'data-vers-defi': '', onClick: () => { lancerDefi(); } }, 'Passer au Défi du jour') : null,
      S.type !== 'appel' && S.type !== 'revision' && aRevoirListe.length ? h('button', { class: S.duProgramme && suivanteDuProgramme() !== null ? 'bouton-fantome' : 'bouton-or', 'data-appel': '', onClick: () => faireAppel(aRevoirListe.map((a) => a.id)) }, 'Faire appel') : null,
      (S.type === 'mode' && S.mode && S.mode !== 'atelier') || (S.duProgramme && suivanteDuProgramme() !== null)
        ? h('button', { class: 'bouton-lien', onClick: () => { animerPalais = true; fixerSens('arriere'); aller('palais'); } }, 'Retour au Palais')
        : continuer('Retour au Palais', () => { animerPalais = true; fixerSens('arriere'); aller('palais'); }),
      S.type === 'boss' && !reussi ? h('button', { class: 'bouton-lien', onClick: () => lancerBoss(S.zone) }, 'Retenter l’audience') : null,
      connecte() ? h('button', { class: 'bouton-lien', onClick: () => faireRetour(`Résultats : ${S.titre}`) }, 'Faire un retour') : null),
    rappelInstallationResultats(moyenne),
  );
  montrer(contenu);
  if (S.type === 'decouverte' && !vis) setTimeout(() => { if (document.querySelector('.resultats')) accueilTesteur(); }, 2600);
  if (effets()) {
    if (palier && !nouveauGrade && !grandeVictoire) figureFin.append(h('span', { class: 'chiffre-livre' }, String(v.n)));
    if (poseFin === 'tribune' && !images.mascotte) figureFin.append(codeEnvole());
    const mode = modeAnimation();
    if (mode === 'complet') {
      const ressort = 'cubic-bezier(.34, 1.56, .64, 1)';
      titreEl.animate(
        [{ transform: 'translateY(-24px) scale(1.2)', opacity: 0 }, { transform: 'none', opacity: 1 }],
        { duration: 420, easing: ressort }
      );
      [caseReussite, caseXp, caseJetons].forEach((el, i) => {
        el.animate(
          [{ transform: 'scale(.8)', opacity: 0 }, { transform: 'none', opacity: 1 }],
          { duration: 340, delay: i * 80, easing: ressort, fill: 'backwards' }
        );
      });
      const t0 = performance.now();
      requestAnimationFrame(function compterChiffres(t) {
        const p = Math.min(1, (t - t0) / 600);
        ddReussite.textContent = `${Math.round(pourcent * p)} %`;
        ddXp.textContent = `+${fmt(Math.round(S.xp * p))}`;
        nombrePieces.textContent = `+${fmt(Math.round(pieces * p))}`;
        if (p < 1) requestAnimationFrame(compterChiffres);
        else {
          ddReussite.textContent = `${pourcent} %`;
          ddXp.textContent = `+${fmt(S.xp)}`;
          nombrePieces.textContent = `+${fmt(pieces)}`;
        }
      });
    }
  }
  if (grandeVictoire) plumes();

  // Le moment fort : le sceau du jour s'abat sur le registre.
  if (v.nouveau) {
    const s = sceau(v.n, { taille: 132 });
    zoneSceau.append(s);
    s.classList.add('frappe');
    setTimeout(() => son('sceau'), 330);
    if (apres.i > avant.i || parfaite || v.coffre) setTimeout(() => { if (apres.i > avant.i || v.coffre) confettis(); son(v.coffre ? 'coffre' : 'grade'); }, 900);
  } else {
    zoneSceau.append(sceau(etat.serie.n, { taille: 96, lauriers: false, eteint: etat.serie.n === 0 }));
    if (apres.i > avant.i || parfaite) { if (apres.i > avant.i) confettis(); son('grade'); } else son(reussi ? 'valide' : 'ko');
  }
  if (S.type === 'boss' && reussi) setTimeout(() => son('deblocage'), 1300);
}

// CHAMBRES ------------------------------------------------------------------------
// Une fiche est acquise au niveau 3 sur 5. La barre de la chambre compte chaque niveau gagné jusque-là,
// pour avancer dès la première bonne réponse plutôt qu'au bout de quatre jours.
function progressionZone(z) {
  const liste = ix.cartes.filter((a) => a.zones.includes(z));
  const acquis = liste.filter((a) => niveau(a.id) >= 3).length;
  const points = liste.reduce((t, a) => t + Math.min(3, niveau(a.id)), 0);
  return { total: liste.length, acquis, part: liste.length ? points / (3 * liste.length) : 0 };
}
const partsZones = () => Object.fromEntries((ix?.zones || []).filter((z) => !z.travaux).map((z) => [z.id, progressionZone(z.id).part]));

// Le chemin du cours : les chambres alternent de part et d'autre d'un fil de lumière.
// Les chambres : un chemin épuré. Les sceaux sur le chemin, les noms alignés à droite, la chambre en cours mise en avant.
const XS = [70, 110]; const H_SALLE = 104; const H_COURANTE = 176;
// Les chambres s'ouvrent sur la tour ; l'ancienne liste reste à un geste (réglage mémorisé).
function carte() { if (etat.reglages.vueChambres === 'liste') carteListe(); else tourPalais(); }
function changerVueChambres(vue) { etat.reglages.vueChambres = vue; sauver(); son('tap'); carte(); }
function carteListe() {
  const ouvertes = zonesOuvertes(ix);
  const gagnees = M().zones.gagnees;
  const parcours = ix.zones.filter((z) => !z.bonus && !z.travaux);
  const enCours = (etat.reglages.toutOuvert ? parcours.find((z) => !gagnees.includes(z.id)) : [...parcours].reverse().find((z) => ouvertes.includes(z.id) && !gagnees.includes(z.id)))?.id;
  let y = 0;
  const pts = ix.zones.map((z, i) => { const hh = z.id === enCours ? H_COURANTE : H_SALLE; const pt = { x: z.id === enCours ? 128 : XS[i % 2], y: y + hh / 2, top: y, hh }; y += hh; return pt; });
  const hauteur = y + 10;
  const chemin = (jusque) => pts.slice(0, jusque + 1).map((pt, i) => (i === 0 ? `M${pt.x} ${pt.y}` : `C${pts[i - 1].x} ${pts[i - 1].y + (pt.y - pts[i - 1].y) / 2},${pt.x} ${pts[i - 1].y + (pt.y - pts[i - 1].y) / 2},${pt.x} ${pt.y}`)).join('');
  const iCourant = ix.zones.findIndex((z) => z.id === enCours);
  const iDernierOuvert = ix.zones.reduce((m, z, i) => (ouvertes.includes(z.id) ? i : m), 0);
  const voies = `<svg class="voies" width="100%" height="${hauteur}" aria-hidden="true"><path class="voie loin" d="${chemin(pts.length - 1)}"/><path class="voie faite" pathLength="1" d="${chemin(iCourant >= 0 ? iCourant : iDernierOuvert)}"/></svg>`;
  const salles = ix.zones.map((z, i) => {
    const p = progressionZone(z.id); const pt = pts[i];
    const ouvert = ouvertes.includes(z.id); const gagne = gagnees.includes(z.id); const courante = z.id === enCours;
    const etatTxt = z.travaux ? 'En travaux' : !ouvert ? 'Fermée' : gagne ? 'Audience gagnée' : `${p.acquis} ${motFiche()}s sur ${p.total}`;
    const marque = courante
      ? h('span', { class: 'salle-marque', style: `--part:${p.part}` }, h('span', {}, String(z.id)))
      : h('span', { class: 'salle-marque' }, !ouvert ? icone('cadenas', 22) : z.travaux ? icone('travaux', 22) : h('span', {}, z.bonus ? '+' : String(z.id)));
    return h('li', { class: `salle ${ouvert ? 'ouverte' : 'fermee'} ${gagne ? 'gagnee' : ''} ${courante ? 'courante' : ''}`, style: `top:${pt.top}px;height:${pt.hh}px;--x:${pt.x}px;--d:${i * 0.06}s` },
      h('button', { onClick: () => { son('tap'); if (ouvert) chambre(z.id); else chambreFermee(z); }, 'aria-label': `${z.titre}, ${etatTxt}` },
        marque,
        h('span', { class: 'salle-txt' }, h('b', {}, z.titre), h('small', { class: 'salle-compte' }, etatTxt),
          courante ? h('span', { class: 'salle-entrer' }, 'Ouvrir la chambre') : null)),
      courante ? chouette('assise', { taille: 80, vivante: true, classe: 'salle-lexou' }) : null);
  });
  const plan = h('div', { class: 'parcours', style: `height:${hauteur}px` }, h('div', { html: voies }), h('ol', {}, salles));
  const audiences = gagnees.filter((id) => parcours.some((z) => z.id === id)).length;
  montrer(barreHaut(), h('section', { class: 'page page-chambres' },
    h('div', { class: 'chambres-tete' }, h('h1', {}, 'Chambres'), h('span', {}, `${audiences} audience${audiences > 1 ? 's' : ''} sur ${parcours.length}`)),
    h('button', { class: 'bouton-lien vers-tour', 'data-vers-tour': '', onClick: () => changerVueChambres('tour') }, 'Voir la tour'),
    commentairesDispo() ? h('button', { class: 'bouton-fantome vers-td', 'data-vers-td': '', onClick: () => ecranCommentaires() }, `Chambre bonus : ${salleTD().court || 'évaluation TD'} (${progressionTD().acquis} sur ${progressionTD().total})`) : null,
    h('p', { class: 'page-sous' }, estConstit() ? `${matiereDe(etat.matiere).nom}, ${ETIQUETTE_CONSTIT}` : estIntro() ? matiereDe(etat.matiere).nom : `${matiereDe(etat.matiere).nom}, équipe ${etat.equipe}`), plan));
}

// LA TOUR : une pièce par chambre, empilées du hall à la Cour de cassation.
// Fermée : la pièce vide dans la pénombre. En cours : le plan d'architecte, qui prend ses couleurs fiche après fiche.
// Gagnée : la pièce allumée, lampe par lampe. Parfaite : des poussières dorées en plus.
const IMG_TOUR = 'img/tour/';
function etatEtage(z, ouvertes, gagnees, parfaites) {
  if (z.travaux) return 'travaux';
  if (!ouvertes.includes(z.id)) return 'fermee';
  if (parfaites.includes(z.id)) return 'parfaite';
  if (gagnees.includes(z.id)) return 'gagnee';
  return 'cours';
}
function phraseTour(etatE, z, p) {
  const reste = p.total - p.acquis;
  if (etatE === 'travaux') return 'Cette salle attend la suite du cours.';
  if (etatE === 'fermee') return 'Gagne l’audience de l’étage du dessous pour ouvrir celle-ci.';
  if (etatE === 'parfaite') return 'Salle parfaite. Rien à redire.';
  if (etatE === 'gagnee') return 'Salle gagnée. Un sans-faute à l’audience la fait briller.';
  if (!p.total) return 'Passe l’audience pour gagner cette salle.';
  if (reste > 0) return `Encore ${pluriel(reste, motFiche())} à acquérir, puis l’audience.`;
  return 'Tout est acquis. L’audience t’attend.';
}
function tourPalais() {
  const ouvertes = zonesOuvertes(ix);
  const gagnees = M().zones.gagnees; const parfaites = M().zones.parfaites || [];
  const n = ix.zones.length;
  const td = commentairesDispo();
  const zones = td ? [ZONE_TD, ...ix.zones] : ix.zones;
  const parcours = ix.zones.filter((z) => !z.bonus && !z.travaux);
  const enCours = (etat.reglages.toutOuvert ? parcours.find((z) => !gagnees.includes(z.id)) : [...parcours].reverse().find((z) => ouvertes.includes(z.id) && !gagnees.includes(z.id)))?.id;
  // Les salles gagnées depuis la dernière visite s'allument sous les yeux.
  const vues = (etat.reglages.tourVue ||= {})[etat.matiere] || null;
  const gagneesVues = td && etatTD() !== 'cours' ? [...gagnees, 'td'] : gagnees;
  const nouvelles = vues ? gagneesVues.filter((id) => !vues.includes(id)) : [];
  etat.reglages.tourVue[etat.matiere] = [...gagneesVues];
  if (!vues || nouvelles.length) sauver();
  let courant = Math.max(0, zones.findIndex((z) => z.id === (nouvelles[nouvelles.length - 1] ?? enCours)));
  if (courant < 0) courant = 0;

  const etages = zones.map((z, i) => {
    const piece = z.td ? 'delibere' : pieceDe(i - (td ? 1 : 0), n);
    const p = z.td ? progressionTD() : progressionZone(z.id);
    const e = z.td ? etatTD() : etatEtage(z, ouvertes, gagnees, parfaites);
    const part = p.part ?? (p.total ? p.acquis / p.total : 0);
    const lampes = (LAMPES[piece] || []).map(([x, y], k) => h('span', { class: 'tour-lampe', style: `left:${x * 100}%;top:${y * 100}%;--d:${(0.15 + k * 0.35).toFixed(2)}s` }, h('i')));
    const effets = (EFFETS[piece] || []).map(([type, x, y]) => h('span', { class: `tour-${type}`, style: `left:${x}%;top:${y}%` }, type === 'vapeur' ? [h('i'), h('i'), h('i')] : null));
    const poussieres = e === 'parfaite' ? h('span', { class: 'tour-poussieres' }, Array.from({ length: 8 }, (_, k) => h('i', { style: `left:${10 + k * 11}%;top:${30 + (k * 37) % 45}%;animation-delay:${(k * 0.7).toFixed(1)}s` }))) : null;
    const img = (cls, src) => h('img', { class: cls, src, alt: '', draggable: 'false', loading: Math.abs(i - courant) <= 1 ? 'eager' : 'lazy', decoding: 'async', onError: (ev) => { ev.target.hidden = true; } });
    return h('div', { class: `tour-etage${nouvelles.includes(z.id) ? ' allumage' : ''}`, 'data-etat': e, 'data-zone': z.id, style: `z-index:${10 + i};--p:${part.toFixed(3)}` },
      h('button', { class: 'tour-boite', 'aria-label': z.td ? `Chambre bonus, ${salleTD().titre}` : `Chambre ${z.id}, ${z.titre}`, onClick: () => { son('tap'); if (z.td) ecranCommentaires(); else if (e === 'fermee') chambreFermee(z); else if (e !== 'travaux') chambre(z.id); } },
        img('tour-vide', `${IMG_TOUR}vide.webp`), img('tour-plan', `${IMG_TOUR}${piece}-plan.webp`), img('tour-pleine', `${IMG_TOUR}${piece}.webp`),
        h('span', { class: 'tour-halo' }), lampes, effets, poussieres, h('span', { class: 'tour-eclat' }),
        e === 'fermee' || e === 'travaux' ? h('span', { class: 'tour-cadenas' }, icone(e === 'travaux' ? 'travaux' : 'cadenas', 40)) : null));
  });
  const pile = h('div', { class: 'tour-pile' }, h('div', { class: 'tour-fut', 'aria-hidden': 'true' }), [...etages].reverse());
  const defile = h('div', { class: 'tour-defile' }, pile);

  // Le tiroir : la chambre de l'étage regardé.
  const bulle = h('p', { class: 'tour-bulle', 'aria-live': 'polite' });
  const lexou = h('div', { class: 'tour-lexou' });
  const etiquette = h('span', { class: 'tour-etiquette' });
  const titre = h('h2', {});
  const barre = h('i');
  const compte = h('span'); const pct = h('span');
  const actions = h('div', { class: 'tour-actions' });
  const liste = h('ul', { class: 'grille-cartes tour-liste' });
  const tiroir = h('section', { class: 'tour-tiroir', 'aria-label': 'Chambre affichée' },
    lexou, bulle,
    h('button', { class: 'tour-poignee', 'aria-label': 'Afficher les fiches de la chambre', onClick: () => basculer() }),
    h('button', { class: 'tour-entete', onClick: () => basculer() }, etiquette, titre),
    h('div', { class: 'tour-barre' }, barre), h('div', { class: 'tour-compte' }, compte, pct),
    actions, liste);
  const basculer = (ouvrir = !tiroir.classList.contains('ouvert')) => { tiroir.classList.toggle('ouvert', ouvrir); tiroir.querySelector('.tour-poignee').setAttribute('aria-expanded', String(ouvrir)); };
  let poseLexou = '';
  function remplir() {
    const z = zones[courant];
    if (z.td) return remplirTD();
    liste.classList.remove('une-colonne');
    const e = etatEtage(z, ouvertes, gagnees, parfaites); const p = progressionZone(z.id);
    etiquette.textContent = z.bonus ? 'Chambre bonus' : `Chambre ${z.id}`;
    titre.textContent = z.titre;
    barre.style.width = `${e === 'gagnee' || e === 'parfaite' ? 100 : p.part * 100}%`;
    const finie = e === 'gagnee' || e === 'parfaite';
    compte.textContent = finie ? (e === 'parfaite' ? 'Audience gagnée sans faute' : 'Audience gagnée') : p.total ? `${p.acquis} acquis sur ${p.total}` : '';
    pct.textContent = !finie && p.total ? `${Math.round(p.part * 100)} %` : '';
    const ouvert = e !== 'fermee' && e !== 'travaux';
    const fiches = ix.cartes.filter((a) => a.zones.includes(z.id)).sort(ordreFiches);
    const deux = ouvert && fiches.length && arretsRevisables(z.id);
    actions.classList.toggle('deux', !!deux);
    actions.replaceChildren(
      e === 'fermee' ? h('button', { class: 'bouton-or', onClick: () => chambreFermee(z) }, 'Ouvrir cette chambre')
        : e === 'travaux' ? h('button', { class: 'bouton-or', disabled: true }, 'En travaux')
          : deux ? h('button', { class: 'bouton-or', 'data-reviser-arrets': '', onClick: () => reviserArrets(z.id) }, 'Arrêts')
            : fiches.length ? h('button', { class: 'bouton-or', 'data-reviser': '', onClick: () => reviserZone(z.id) }, 'Réviser cette chambre') : null,
      deux ? h('button', { class: 'bouton-or', 'data-reviser': '', onClick: () => reviserZone(z.id) }, 'Cas pratiques') : null,
      ouvert && !z.bonus ? h('button', { class: 'bouton-fantome', 'data-audience': '', onClick: () => lancerBoss(z.id) }, 'Audience') : null);
    liste.replaceChildren(...fiches.map(carteArret));
    const nouvellePose = e === 'gagnee' || e === 'parfaite' ? 'clin' : e === 'cours' ? 'debout' : 'reflexion';
    if (nouvellePose !== poseLexou) { poseLexou = nouvellePose; lexou.replaceChildren(chouette(nouvellePose, { taille: 84 })); }
    bulle.classList.add('change');
    setTimeout(() => { bulle.textContent = phraseTour(e, z, p); bulle.classList.remove('change'); }, 150);
    etages.forEach((el, i) => el.classList.toggle('courant', i === courant));
  }
  // La chambre bonus : les commentaires d'arrêt du TD, validée quand tous sont au moins « Maîtrisé ».
  function remplirTD() {
    const S = salleTD();
    const p = progressionTD(); const e = etatTD();
    etiquette.textContent = 'Chambre bonus';
    titre.textContent = S.titre;
    barre.style.width = `${(p.acquis / p.total) * 100}%`;
    compte.textContent = e === 'parfaite' ? 'Tout restitué de mémoire' : e === 'gagnee' ? 'Salle validée' : `${p.acquis} ${S.unite}${p.acquis > 1 ? 's' : ''} ${S.maitrise}${p.acquis > 1 ? 's' : ''} sur ${p.total}`;
    pct.textContent = e === 'cours' ? `${Math.round((p.acquis / p.total) * 100)} %` : '';
    actions.classList.remove('deux');
    actions.replaceChildren(h('button', { class: 'bouton-or', 'data-reviser-td': '', onClick: () => S.reviser() }, 'Réviser cette chambre'),
      h('button', { class: 'bouton-fantome', onClick: () => ecranCommentaires() }, 'La liste'));
    liste.classList.add('une-colonne');
    liste.replaceChildren(...S.elements().map((x) => h('li', {}, h('button', { class: 'cmt-arret', onClick: () => x.lancer() },
      h('span', { class: 'cmt-arret-txt' }, h('b', {}, x.nom), h('small', {}, x.ref)), pointsNiveau(x.niveau, S.niveaux)))));
    const pose = e === 'cours' ? 'lunettes' : 'clin';
    if (pose !== poseLexou) { poseLexou = pose; lexou.replaceChildren(chouette(pose, { taille: 84 })); }
    bulle.classList.add('change');
    const reste = p.total - p.acquis;
    setTimeout(() => { bulle.textContent = e === 'parfaite' ? S.pret : e === 'gagnee' ? 'Salle validée. Reste à tout restituer de mémoire.' : `Encore ${pluriel(reste, S.unite)} à maîtriser pour valider la salle.`; bulle.classList.remove('change'); }, 150);
    etages.forEach((el, i) => el.classList.toggle('courant', i === courant));
  }
  let attente;
  defile.addEventListener('scroll', () => {
    clearTimeout(attente);
    attente = setTimeout(() => {
      const milieu = defile.scrollTop + defile.clientHeight / 2;
      let meilleur = courant; let d = Infinity;
      etages.forEach((el, i) => { const m = el.offsetTop + el.offsetHeight / 2; if (Math.abs(m - milieu) < d) { d = Math.abs(m - milieu); meilleur = i; } });
      if (meilleur !== courant) { courant = meilleur; remplir(); }
    }, 80);
  }, { passive: true });

  const sous = estConstit() ? `${matiereDe(etat.matiere).nom}, ${ETIQUETTE_CONSTIT}` : estIntro() ? matiereDe(etat.matiere).nom : `${matiereDe(etat.matiere).nom}, équipe ${etat.equipe}`;
  const audiences = gagnees.filter((id) => parcours.some((z) => z.id === id)).length;
  const ecran = h('section', { class: 'tour-ecran' },
    h('header', { class: 'tour-tete' },
      h('div', {}, h('h1', {}, 'Chambres'), h('small', {}, sous), h('small', {}, `${audiences} audience${audiences > 1 ? 's' : ''} sur ${parcours.length}`)),
      h('button', { class: 'tour-vers-liste', 'data-vers-liste': '', onClick: () => changerVueChambres('liste') }, 'Liste')),
    defile, tiroir);
  montrer(ecran);
  remplir();
  requestAnimationFrame(() => {
    const el = etages[courant];
    defile.scrollTop = el.offsetTop + el.offsetHeight / 2 - defile.clientHeight / 2;
    if (nouvelles.length) { son('deblocage'); setTimeout(() => etages.forEach((x) => x.classList.remove('allumage')), 2600); }
  });
}

function chambreFermee(z) {
  const voile = h('div', { class: 'voile', onClick: (e) => { if (e.target === voile) voile.remove(); } }, h('div', { class: 'boite' },
    h('p', {}, `« ${z.titre} » s’ouvre quand tu gagnes l’audience précédente.`),
    h('div', { class: 'boite-actions' },
      etat.inv.passe > 0 ? h('button', { class: 'bouton-or', onClick: () => { etat.inv.passe--; const n = ouvrirSuivante(ix); voile.remove(); son('deblocage'); plumes(12); toast(`Chambre ${n} ouverte.`); carte(); } }, `Utiliser un passe-droit (${etat.inv.passe})`)
        : h('button', { class: 'bouton-or', onClick: () => { voile.remove(); aller('boutique'); } }, 'Voir la boutique'),
      h('button', { class: 'bouton-lien', onClick: () => voile.remove() }, 'Fermer'))));
  document.body.append(voile);
}

// Obligations : la chambre se révise en deux parties, ses arrêts d'un côté, les cas pratiques et exercices de l'autre.
const arretsRevisables = (z) => estOblig() && !!roundsArrets(ix, z, [], [], () => 0.5);
function reviserArrets(z) {
  const ouvertes = zonesOuvertes(ix).filter((x) => x !== z);
  const rounds = roundsArrets(ix, z, aRevoir(ix, [z]), ouvertes, Math.random);
  if (!rounds) return reviserZone(z);
  lancer({ type: 'zone', titre: 'Les arrêts de la chambre', zone: z, rounds });
}
function lancerBoss(z) { lancer({ type: 'boss', titre: 'Audience solennelle', zone: z, rounds: composerBoss(ix, z) }); }
function roundsChambre(z) {
  const dus = aRevoir(ix, [z]);
  const deja = new Set();
  if (estL1()) {
    const dispo = melange(typesIntro(ix, [z]).filter((t) => t !== 'memory' && t !== 'plume'), Math.random);
    return ['memory', dispo[0], dispo[1] || 'mot'].map((t) => tirerRound(ix, t, [z], dus, Math.random, deja));
  }
  const base = estOblig() ? 'qualif' : 'paires';
  const pool = estOblig() ? ['cas', 'remede', 'frise'] : ['puzzle', 'juge', 'plan'];
  if ((ix.formules || []).some((f) => f.zones.includes(z))) pool.push('formule');
  const types = melange(pool, Math.random);
  return [base, types[0], base].map((t) => tirerRound(ix, t, [z], dus, Math.random, deja));
}
function reviserZone(z, duProgramme = false) {
  lancer({ type: 'zone', titre: estOblig() ? 'Cas pratiques et exercices' : 'Révision', zone: z, duProgramme, rounds: roundsChambre(z) });
}

// Arrêts par date, articles par numéro.
const ordreFiches = (a, b) => (a.article && b.article ? parseFloat(a.num.replace('-', '.')) - parseFloat(b.num.replace('-', '.')) : a.article ? 1 : b.article ? -1 : a.an - b.an);
const ICONES_NIVEAU = [null, 'note', 'crayon', 'plume', 'balance', 'laurier'];
// La maîtrise d'une fiche : cinq points et le nom du palier.
const niveauTag = (b) => h('span', { class: 'niveau', 'aria-label': `Maîtrise : ${TITRES_CARTE[b]}, ${b} sur 5` }, h('span', { class: 'pips-maitrise', 'aria-hidden': 'true' }, [1, 2, 3, 4, 5].map((k) => h('i', { class: k <= b ? 'p' : '' }))), TITRES_CARTE[b]);
const carteArret = (a) => {
  const b = niveau(a.id);
  return h('li', {}, h('button', { class: `carte-arret n${b}`, onClick: () => fiche(a.id) },
    h('span', { class: `carte-an${a.notion ? ' carte-etiquette' : ''}` }, a.article ? (a.etiquette || a.num.replace(/^1242-/, '1242 al. ')) : a.an), h('i', { class: 'losange', 'aria-hidden': 'true' }), h('b', {}, a.article ? a.titre : a.court),
    h('span', { class: 'carte-bas' }, niveauTag(b), ICONES_NIVEAU[b] ? icone(ICONES_NIVEAU[b], 20) : null)));
};

function chambre(zid) {
  const z = ix.zones.find((x) => x.id === zid);
  const p = progressionZone(zid);
  const liste = ix.cartes.filter((a) => a.zones.includes(zid)).sort(ordreFiches);
  montrer(
    h('header', { class: 'haut-simple' }, h('button', { class: 'quitter', 'aria-label': 'Retour', onClick: () => { fixerSens('arriere'); aller('carte'); } }, icone('retour', 22)), h('span', {}, `${p.acquis} acquis sur ${p.total}`)),
    h('section', { class: 'page' }, h('h1', {}, z.titre), h('p', { class: 'page-sous' }, z.lieu),
      z.travaux ? h('p', { class: 'avis-travaux' }, icone('travaux', 20), liste.length ? 'En travaux : ce chapitre n’est pas encore arrivé au cours. Les exercices restent généraux, tirés du Code civil et des grands arrêts.' : 'En travaux : ce chapitre n’est pas encore arrivé au cours. Ses fiches et ses exercices arriveront avec lui.') : null,
      h('div', { class: 'actions gauche' },
        liste.length && arretsRevisables(zid) ? h('button', { class: 'cta', 'data-reviser-arrets': '', onClick: () => reviserArrets(zid) }, 'Réviser les arrêts') : null,
        liste.length ? h('button', { class: arretsRevisables(zid) ? 'bouton-or' : 'cta', onClick: () => reviserZone(zid) }, arretsRevisables(zid) ? 'Cas pratiques et exercices' : 'Réviser cette chambre') : null,
        !z.bonus && !z.travaux ? h('button', { class: 'bouton-lien', onClick: () => lancerBoss(zid) }, M().zones.gagnees.includes(zid) ? 'Rejouer l’audience solennelle' : 'Audience solennelle : 6 épreuves, 3 vies, sans joker') : null),
      h('ul', { class: 'grille-cartes' }, liste.map(carteArret))));
}

// ARRÊTS ----------------------------------------------------------------------------
let filtre = { texte: '', zone: 0, type: 'arrets' };
function collection() {
  const articles = (estOblig() && filtre.type === 'articles') || estL1();
  const champ = h('input', { type: 'search', class: 'recherche', placeholder: estL1() ? 'Chercher une notion ou un auteur' : articles ? 'Chercher un article ou un mot' : 'Chercher un arrêt ou une année', value: filtre.texte, 'aria-label': 'Chercher', onInput: (e) => { filtre.texte = e.target.value; rendre(); } });
  const zonesBtns = [{ id: 0, titre: 'Tous' }, ...ix.zones].map((z) => h('button', { class: `filtre ${filtre.zone === z.id ? 'actif' : ''}`, onClick: () => { son('tap'); filtre.zone = z.id; collection(); } }, z.id ? `${z.bonus ? 'Bonus' : z.id}` : 'Tous'));
  const grille = h('ul', { class: 'grille-cartes' });
  const norm = (s) => s.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase();
  function rendre() {
    const q = norm(filtre.texte);
    const source = articles ? ix.articles : ix.arrets;
    const res = source.filter((a) => (!filtre.zone || a.zones.includes(filtre.zone)) && (!q || norm(`${a.nom} ${a.an ?? ''} ${a.titre ?? ''} ${Object.values(a.ap).join(' ')}`).includes(q))).sort(ordreFiches);
    grille.replaceChildren(...(res.length ? res.map(carteArret) : [h('li', { class: 'vide' }, chouette('echelle', { taille: 150 }), h('p', {}, 'Rien ne correspond à cette recherche.'))]));
  }
  const fiches = M().arrets;
  const acquis = ix.arrets.filter((a) => fiches[a.id]?.b >= 5).length;
  const acquisArticles = ix.articles.filter((a) => fiches[a.id]?.b >= 3).length;
  const bascule = estOblig() ? h('div', { class: 'bascule', role: 'tablist' }, [['arrets', 'Arrêts'], ['articles', 'Articles']].map(([id, l]) => h('button', {
    class: filtre.type === id ? 'actif' : '', role: 'tab', 'aria-selected': filtre.type === id ? 'true' : 'false', onClick: () => { son('tap'); filtre.type = id; collection(); },
  }, l))) : null;
  montrer(barreHaut(), h('section', { class: 'page' }, h('h1', {}, estL1() ? 'Les notions' : articles ? 'Les articles' : 'Les arrêts'),
    h('p', { class: 'page-sous' }, estL1() ? `${fmt(acquisArticles)} sur ${ix.articles.length} au niveau Conclusions. Chaque notion monte quand tu la réussis.` : articles ? `${fmt(acquisArticles)} sur ${ix.articles.length} au niveau Conclusions. Chaque carte monte quand tu réussis.` : `${pluriel(acquis, 'grand arrêt')} sur ${ix.arrets.length}. Chaque carte monte de niveau quand tu réussis.`),
    lienCarnet(),
    bascule, h('label', { class: 'cherche' }, icone('loupe', 22), champ), h('div', { class: 'filtres' }, zonesBtns), grille));
  rendre();
}

function lienCarnet() {
  const n = erreursOuvertes().length;
  return h('div', { class: 'entrees-arrets' },
    h('button', { class: 'entree-carnet', 'data-carnet': '', onClick: () => aller('carnet') },
      h('b', {}, 'Carnet d’erreurs'), h('span', {}, n ? pluriel(n, 'erreur ouverte', 'erreurs ouvertes') : 'Aucune erreur ouverte')),
    h('button', { class: 'entree-carnet', 'data-lexique': '', onClick: () => aller('lexique') },
      h('b', {}, 'Lexique'), h('span', {}, `${pluriel((ix.lexique || []).length, 'terme')} expliqués`)));
}

// LE LEXIQUE : les termes juridiques de la matière, et les mots du jeu avec leur effet.
const motsDuJeu = () => [
  ['Défi du jour', 'Une séance courte choisie pour toi. Réussie, elle pose ton sceau et fait grandir ta série.'],
  ['Sceau', `Posé quand le Défi du jour est réussi à ${Math.round(SCEAU_REUSSITE * 100)} %, ou quand ${SCEAU_FICHES} fiches sont reprises.`],
  ['Série', 'Le nombre de jours d’affilée avec au moins une séance, dans l’une ou l’autre matière.'],
  ['Audience', 'Une épreuve qui ouvre la chambre suivante.'],
  ['Le rôle', 'La liste des exercices, à choisir toi-même.'],
  ['Vers l’examen', 'Des séances plus longues, en trois degrés : Première instance, Appel, Cassation. Et un partiel blanc de 20 minutes.'],
  ['Dossier clos', `Une fiche maîtrisée : ${monnaie(PRIME_MAITRISE)} offerts, une seule fois par fiche.`],
  ['Faire appel', 'Rejouer tes erreurs sous une autre forme. Des points, pas de jetons.'],
  ...BOUTIQUE.filter((b) => !b.admin || !estOblig()).map((b) => [b.nom, b.txt]),
];
function ecranLexique() {
  const termes = [...(ix.lexique || [])].sort((a, b) => a.t.localeCompare(b.t, 'fr'));
  const champ = h('input', { type: 'search', class: 'recherche', placeholder: 'Chercher un terme', 'aria-label': 'Chercher un terme' });
  const liste = h('dl', { class: 'lexique' });
  const norm = (x) => x.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase();
  const rendre = () => { const q = norm(champ.value); liste.replaceChildren(...termes.filter((t) => !q || norm(`${t.t} ${t.d}`).includes(q)).map((t) => h('div', {}, h('dt', {}, t.t), h('dd', {}, t.d)))); };
  champ.addEventListener('input', rendre);
  montrer(barreHaut(), h('button', { class: 'bouton-matiere', onClick: () => { fixerSens('arriere'); aller('arrets'); } }, icone('retour', 18), 'Les arrêts'), h('section', { class: 'page' },
    h('h1', {}, 'Lexique'),
    h('p', { class: 'page-sous' }, 'Dans les exercices, ces termes sont soulignés en pointillé : touche-les pour leur définition.'),
    h('label', { class: 'cherche' }, icone('loupe', 22), champ), liste,
    h('h2', {}, 'Les mots du jeu'),
    h('dl', { class: 'lexique' }, motsDuJeu().map(([t, d]) => h('div', {}, h('dt', {}, t), h('dd', {}, d))))));
  rendre();
}

// LE CARNET D'ERREURS : par chambre, les plus fréquentes en haut, jusqu'à leur correction.
function ecranCarnet() {
  const j = jour();
  const liste = carnetVisible().filter((e) => ix.parId.get(e.id)).sort((a, b) => (a.corrige ? 1 : 0) - (b.corrige ? 1 : 0) || b.n - a.n || b.dernier - a.dernier);
  const ouvertes = liste.filter((e) => !e.corrige);
  const parZone = new Map();
  for (const e of ouvertes) { const z = ix.parId.get(e.id).zones[0]; parZone.set(z, (parZone.get(z) || 0) + 1); }
  const zonesTxt = [...parZone.entries()].sort((a, b) => b[1] - a[1]).slice(0, 3).map(([z, n]) => `${pluriel(n, 'erreur')} en ${ix.zones.find((x) => x.id === z)?.titre || `chambre ${z}`}`);
  const fiches = M().arrets;
  const ligne = (e) => {
    const a = ix.parId.get(e.id);
    const conf = Object.entries(fiches[e.id]?.c || {}).sort((x, y) => y[1] - x[1])[0];
    const avec = conf && ix.parId.get(conf[0]);
    const quandTxt = j - e.dernier === 0 ? 'aujourd’hui' : j - e.dernier === 1 ? 'hier' : `il y a ${j - e.dernier} jours`;
    const apport = a.article ? a.titre : (a.ap[a.zones[0]] || Object.values(a.ap)[0]);
    return h('li', {}, h('button', { class: `article carnet-ligne${e.corrige ? ' corrige' : ''}`, onClick: () => { ongletCourant = 'arrets'; fiche(e.id); } }, h('div', {},
      h('b', {}, a.article ? a.nom : `${a.court}, ${a.an}`),
      h('p', {}, apport),
      h('small', {}, e.corrige ? 'Corrigée' : `${e.n > 1 ? `Ratée ${e.n} fois` : 'Ratée une fois'}, la dernière ${quandTxt}${avec ? `. Confondue avec ${avec.article ? avec.nom : avec.court}` : ''}.`))));
  };
  montrer(barreHaut(), h('button', { class: 'bouton-matiere', onClick: () => { fixerSens('arriere'); aller('arrets'); } }, icone('retour', 18), 'Les arrêts'), h('section', { class: 'page carnet' },
    h('h1', {}, 'Carnet d’erreurs'),
    h('p', { class: 'page-sous' }, ouvertes.length ? `${pluriel(ouvertes.length, 'erreur ouverte', 'erreurs ouvertes')}. Une erreur sort du carnet après deux réussites sur deux jours différents, ou un appel gagné.` : 'Aucune erreur ouverte. Celles que tu commettras s’afficheront ici jusqu’à leur correction.'),
    zonesTxt.length ? h('p', { class: 'aide-claire' }, `${zonesTxt.join(', ')}.`) : null,
    ouvertes.length ? h('button', { class: 'cta', 'data-appel-carnet': '', onClick: () => faireAppel(ouvertes.map((e) => e.id)) }, 'Faire appel sur mes erreurs') : null,
    liste.length ? h('ul', { class: 'articles' }, liste.map(ligne)) : chouette('echelle', { taille: 150 })));
}

function fiche(id) {
  const a = ix.parId.get(id); const st = M().arrets[id];
  if (a.article) { ficheArticle(a); return; }
  const conf = st ? Object.entries(st.c).sort((x, y) => y[1] - x[1]).slice(0, 3) : [];
  const champs = (a.nf ? [['Ce qu’il faut retenir', a.s], ['Portée', a.po]] : [['Faits', a.f], ['Procédure', a.pr], ['Problème de droit', a.q], ['Solution', a.s], ['Portée', a.po]]).filter(([, t]) => t);
  const jum = jumeaux(ix, id);
  montrer(
    h('header', { class: 'haut-simple' }, h('button', { class: 'quitter', 'aria-label': 'Retour', onClick: () => { fixerSens('arriere'); aller(ongletCourant); } }, icone('retour', 22)), niveauTag(niveau(id))),
    h('article', { class: 'fiche' },
      h('div', { class: 'revelation-tete' }, h('span', { class: 'annee' }, a.an), h('div', {}, h('h1', {}, a.court), h('p', { class: 'ref' }, a.ref))),
      Object.entries(a.ap).map(([, t]) => h('p', { class: 'apport' }, t)).filter((_, i, l) => l.findIndex((x) => x.textContent === _.textContent) === i),
      a.h ? [h('h2', {}, 'Son histoire'), h('p', { class: 'histoire' }, a.h)] : null,
      a.nf ? h('p', { class: 'note-nf' }, 'Faits de l’espèce non vérifiés : cette fiche s’en tient à la règle du cours.') : null,
      h('h2', {}, 'La fiche'),
      champs.map(([l, t]) => h('div', { class: 'rubrique' }, h('h3', {}, l), h('p', {}, t))),
      conf.length ? h('div', { class: 'confusions' }, h('h2', {}, 'Tu le confonds avec'), h('ul', {}, conf.map(([c, n]) => h('li', {}, h('button', { onClick: () => fiche(c) }, ix.parId.get(c).court), ` ${n} fois`)))) : null,
      boutonSignaler(id, `${a.court}, ${a.an}`),
      jum.length ? h('div', { class: 'jumeaux' }, h('h2', {}, 'Ses faux jumeaux'), h('ul', {}, jum.map((j) => h('li', {}, h('button', { onClick: () => fiche(j.id) }, `${ix.parId.get(j.id).court}, ${ix.parId.get(j.id).an}`), ' ', j.k)))) : null,
    ));
}

function ficheArticle(a) {
  const z = ix.zones.find((x) => x.id === a.zones[0]);
  if (a.notion) {
    montrer(
      h('header', { class: 'haut-simple' }, h('button', { class: 'quitter', 'aria-label': 'Retour', onClick: () => { fixerSens('arriere'); aller(ongletCourant); } }, icone('retour', 22)), niveauTag(niveau(a.id))),
      h('article', { class: 'fiche fiche-notion' },
        h('div', { class: 'revelation-tete' }, h('div', {}, h('h1', {}, a.nom), h('p', { class: 'ref' }, `${a.etiquette}, ${z.titre}`))),
        h('p', { class: 'apport' }, a.regle),
        a.ex ? h('p', { class: 'notion-ex' }, h('b', {}, 'Exemple du cours. '), a.ex) : null,
        a.pg ? h('p', { class: 'notion-piege' }, h('b', {}, 'Le piège. '), a.pg) : null,
        h('p', { class: 'aide-claire' }, 'Tiré de ton cours d’introduction au droit. Une erreur ? Signale-la.'),
        boutonSignaler(a.id, a.nom)));
    return;
  }
  montrer(
    h('header', { class: 'haut-simple' }, h('button', { class: 'quitter', 'aria-label': 'Retour', onClick: () => { fixerSens('arriere'); aller(ongletCourant); } }, icone('retour', 22)), niveauTag(niveau(a.id))),
    h('article', { class: 'fiche' },
      h('div', { class: 'revelation-tete' }, h('div', {}, h('h1', {}, a.nom), h('p', { class: 'ref' }, a.titre))),
      h('p', { class: 'apport' }, a.regle),
      h('p', { class: 'aide-claire' }, `Chambre : ${z.titre}. Texte reformulé pour réviser : pour la lettre exacte, reporte-toi au Code civil.`),
      boutonSignaler(a.id, a.nom)));
}

// Signaler une erreur : la remarque reste sur le téléphone, avec la référence de la fiche.
const boutonSignaler = (id, nom) => h('button', { class: 'bouton-lien signaler', onClick: () => signaler(id, nom) }, 'Signaler une erreur');
function signaler(id, nom) {
  const champ = h('textarea', { class: 'code', rows: 4, placeholder: 'Qu’est-ce qui ne va pas ?', 'aria-label': 'Ta remarque' });
  const voile = h('div', { class: 'voile', onClick: (e) => { if (e.target === voile) voile.remove(); } },
    h('div', { class: 'boite', role: 'dialog', 'aria-label': `Signaler une erreur sur ${nom}` },
      h('h2', {}, 'Signaler une erreur'), h('p', {}, nom), champ,
      h('div', { class: 'boite-actions' },
        h('button', { class: 'bouton-or', onClick: () => {
          const txt = champ.value.trim();
          if (!txt) return toast('Écris ta remarque.');
          etat.signalements.push({ id, nom, txt, le: new Date().toISOString().slice(0, 10), equipe: etat.equipe, matiere: etat.matiere });
          sauver(); voile.remove();
          envoyerSignalements().then((n) => toast(n ? 'Signalement envoyé. Merci.' : 'Signalement gardé : il partira à la prochaine connexion.'));
        } }, 'Envoyer'),
        h('button', { class: 'bouton-lien', onClick: () => voile.remove() }, 'Annuler'))));
  document.body.append(voile);
  champ.focus();
}
const texteSignalements = () => etat.signalements.map((s) => `${s.le} | ${s.nom} (${s.id}) | équipe ${s.equipe} : ${s.txt}`).join('\n');
function blocSignalements() {
  if (!etat.signalements.length) return null;
  return [h('h2', {}, 'Mes signalements'),
    h('ul', { class: 'articles' }, etat.signalements.map((s) => h('li', { class: 'article' }, h('div', {}, h('b', {}, s.nom), h('p', {}, s.txt), h('small', {}, s.le))))),
    h('button', { class: 'bouton-or', onClick: async () => { try { await navigator.clipboard.writeText(texteSignalements()); toast('Liste copiée.'); } catch { toast('Copie impossible.'); } } }, 'Copier la liste'),
    h('button', { class: 'bouton-lien', onClick: () => { etat.signalements = []; sauver(); aller('profil'); } }, 'Vider la liste')];
}

// BOUTIQUE ---------------------------------------------------------------------------
function acheter(item) {
  if (etat.jetons < item.prix) return toast(`Pas assez de ${estRose() ? 'canettes' : 'jetons'}.`);
  if (item.max && etat.inv[item.id] >= item.max) return toast(`${item.max} au maximum.`);
  etat.jetons -= item.prix; etat.inv[item.id] = (etat.inv[item.id] || 0) + 1;
  sauver(); son('jeton'); vibrer(10); adjuge(); boutique();
  if (connecte()) setTimeout(envoyerProgression, 1000);
}
const boutonPrix = (prix, action, label) => h('button', { class: 'prix', disabled: etat.jetons < prix, onClick: action, 'aria-label': label }, h('i', { class: 'jeton' }), prix);

function miniJeux() {
  const d = etat.dunk;
  const achat = (cle) => () => { etat.jetons -= PRIX_DUNK[cle]; d[cle] = true; sauver(); son('deblocage'); vibrer(12); adjuge(); boutique(); };
  const ligne = (cle, nom, txt, bloque) => h('li', { class: 'article' },
    h('div', {}, h('b', {}, nom), h('p', {}, txt)),
    d[cle] ? h('button', { class: 'prix actif', disabled: true }, 'Débloqué')
      : bloque ? h('button', { class: 'prix', disabled: true }, icone('cadenas', 16))
        : boutonPrix(PRIX_DUNK[cle], achat(cle), `Débloquer ${nom} pour ${monnaie(PRIX_DUNK[cle])}`));
  return [ligne('infini', 'Dunk shot infini', 'La partie continue jusqu’à ta première erreur, de plus en plus vite.', false)];
}

// La garde-robe : un seul accessoire par place, et l'aperçu montre la chouette telle qu'elle sera.
function gardeRobe() {
  const c = etat.chouette;
  const ligne = (t) => {
    const a = c.tenues.includes(t.id); const portee = c.porte[t.place] === t.id;
    const reafficher = () => { const y = window.scrollY; boutique(); window.scrollTo(0, y); };
    const changer = () => { c.porte[t.place] = portee ? null : t.id; sauver(); son('tap'); vibrer(8); reafficher(); };
    return h('li', { class: 'article', 'data-tenue': t.id },
      h('div', {}, h('b', {}, t.nom), h('p', {}, t.txt)),
      a ? h('button', { class: `prix ${portee ? 'actif' : ''}`, onClick: changer }, portee ? 'Retirer' : 'Porter')
        : boutonPrix(t.prix, () => { etat.jetons -= t.prix; c.tenues.push(t.id); c.porte[t.place] = t.id; sauver(); son('jeton'); vibrer(10); adjuge(); reafficher(); }, `Acheter ${t.nom} pour ${monnaie(t.prix)}`));
  };
  return [
    h('div', { class: 'essayage' }, h('span', { class: 'aura', 'aria-hidden': 'true' }), chouette('debout', { taille: 230, vivante: true })),
    images.mascotte ? h('p', { class: 'aide-claire' }, 'Ton image personnelle remplace Lexou : retire-la dans Profil pour voir ses tenues.') : null,
    skinPorte() ? h('p', { class: 'aide-claire' }, 'Tu portes un skin : retire-le pour retrouver ces tenues au Palais.') : null,
    h('ul', { class: 'articles' }, TENUES.map(ligne)),
  ];
}

// L'aperçu d'un skin : on le voit en grand avant de l'acheter.
function apercuSkin(s, reafficher) {
  const c = etat.chouette;
  const boite = h('div', { class: 'boite boite-skin', role: 'dialog', 'aria-label': `Aperçu : ${s.nom}` });
  const voile = h('div', { class: 'voile', onClick: (e) => { if (e.target === voile) fermer(); } }, boite);
  const fermer = () => { voile.remove(); reafficher(); };
  const acheter = () => { etat.jetons -= s.prix; c.skins.push(s.id); c.skin = s.id; sauver(); son('jeton'); vibrer(10); adjuge(); dessiner(true); };
  const porter = (id) => () => { c.skin = id; sauver(); son('tap'); vibrer(8); dessiner(true); };
  function action() {
    if (c.skin === s.id) return h('button', { class: 'bouton-or', onClick: porter(null) }, 'Retirer');
    if (c.skins.includes(s.id)) return h('button', { class: 'bouton-or', onClick: porter(s.id) }, 'Équiper');
    const manque = s.prix - etat.jetons;
    if (manque > 0) return h('button', { class: 'bouton-or', disabled: true }, `Il te manque ${monnaie(manque)}`);
    return h('button', { class: 'bouton-or', onClick: acheter }, `Acheter pour ${monnaie(s.prix)}`);
  }
  function dessiner(danse) {
    boite.replaceChildren(...[
      h('div', { class: `skin-scene ${s.legendaire ? 'legendaire' : ''}` }, h('span', { class: 'aura', 'aria-hidden': 'true' }), skinVivant(s.id, { taille: 250, danse })),
      h('h2', {}, s.nom),
      h('small', { class: 'skin-rarete' }, s.legendaire ? 'Légendaire, animé' : s.film ? 'Classique, animé' : 'Classique'),
      h('p', {}, s.txt),
      images.mascotte ? h('p', { class: 'aide-claire' }, 'Ton image personnelle passe avant : retire-la dans Profil pour voir ce skin au Palais.') : null,
      h('div', { class: 'boite-actions' }, action(), h('button', { class: 'bouton-lien', onClick: fermer }, 'Fermer')),
    ].filter(Boolean));
  }
  dessiner(true);
  document.body.append(voile);
}

function skinsDuHibou() {
  const c = etat.chouette;
  const reafficher = () => { const y = window.scrollY; boutique(); window.scrollTo(0, y); };
  const carte = (s) => {
    const achete = c.skins.includes(s.id);
    return h('li', { class: s.legendaire ? 'legendaire' : '' },
      h('button', { class: 'skin-carte', 'data-skin-carte': s.id, 'aria-label': `Voir ${s.nom}`, onClick: () => { son('tap'); apercuSkin(s, reafficher); } },
        hibouSkin(s.id, { taille: s.legendaire ? 148 : 132 }),
        h('span', { class: 'skin-texte' },
          s.legendaire ? h('small', { class: 'skin-rarete' }, 'Légendaire') : null,
          h('b', {}, s.nom),
          c.skin === s.id ? h('small', { class: 'skin-etat' }, 'Porté')
            : achete ? h('small', { class: 'skin-etat' }, 'Acheté')
              : h('span', { class: 'skin-prix' }, h('i', { class: 'jeton' }), s.prix))));
  };
  return [
    h('p', { class: 'aide-claire' }, 'Un skin remplace Lexou au Palais. Appuie pour le voir en grand.'),
    h('ul', { class: 'skins' }, SKINS.map(carte)),
  ];
}

function boutique() {
  etatJardin().vu = jour();
  const objets = BOUTIQUE.filter((b) => !b.admin || !estOblig()).map((b) => h('li', { class: 'article' },
    h('div', {}, h('b', {}, b.nom), h('p', {}, b.txt), h('small', {}, `En stock : ${etat.inv[b.id] || 0}`)),
    boutonPrix(b.prix, () => acheter(b), `Acheter ${b.nom} pour ${monnaie(b.prix)}`)));
  const themes = THEMES.map((t) => {
    const a = etat.themes.includes(t.id); const actif = etat.theme === t.id;
    const porter = () => { etat.theme = t.id; appliquerTheme(); sauver(); son('deblocage'); vibrer(12); aller('boutique'); };
    return h('li', { class: `article tenue theme-${t.id}` },
      h('span', { class: `apercu apercu-${t.id}`, 'aria-hidden': 'true' }),
      h('div', {}, h('b', {}, t.nom), h('p', {}, t.txt)),
      a ? h('button', { class: `prix ${actif ? 'actif' : ''}`, disabled: actif, onClick: porter }, actif ? 'Portée' : 'Porter')
        : boutonPrix(t.prix, () => { etat.jetons -= t.prix; etat.themes.push(t.id); porter(); }, `Acheter la tenue ${t.nom} pour ${monnaie(t.prix)}`));
  });
  const collectionObjets = (liste, cle, cleListe, visuel) => liste.map((t) => {
    const a = etat[cleListe].includes(t.id); const actif = etat[cle] === t.id;
    return h('li', { class: 'article' }, visuel(t), h('div', {}, h('b', {}, t.nom), h('p', {}, t.txt)),
      a ? h('button', { class: `prix ${actif ? 'actif' : ''}`, disabled: actif, onClick: () => { etat[cle] = t.id; sauver(); son('tap'); boutique(); } }, actif ? 'Choisi' : 'Choisir')
        : boutonPrix(t.prix, () => { etat.jetons -= t.prix; etat[cleListe].push(t.id); etat[cle] = t.id; sauver(); son('jeton'); adjuge(); boutique(); }, `Acheter ${t.nom} pour ${monnaie(t.prix)}`));
  });
  const insignes = collectionObjets(INSIGNES, 'insigne', 'insignes', (t) => (t.id === 'aucun' ? h('span', { class: 'pastille vide-p' }) : icone(t.id, 26)));
  const decors = collectionObjets(DECORS, 'decor', 'decors', (t) => h('span', { class: `pastille decor-${t.id}` }));
  // Un sélecteur qui reste en haut : chaque bouton amène à sa section, le rayon visible s'allume.
  const RAYONS = [['jardin', 'Jardin'], ['skins', 'Skins'], ['garde-robe', 'Garde-robe'], ['tenues', 'Tenues'], ['decors', 'Décors'], ['insignes', 'Insignes'], ['aides', 'Aides']];
  const segments = h('nav', { class: 'segments', 'aria-label': 'Rayons de la boutique' }, RAYONS.map(([id, nom], i) => h('button', { class: i === 0 ? 'actif' : '', 'data-rayon': id, onClick: () => { son('tap'); document.getElementById(`rayon-${id}`)?.scrollIntoView({ behavior: effets() ? 'smooth' : 'auto', block: 'start' }); } }, nom)));
  const rayon = (id, titre, ...contenu) => h('section', { class: 'rayon', id: `rayon-${id}` }, h('h2', {}, titre), contenu);
  const reafficher = () => { const y = window.scrollY; boutique(); window.scrollTo(0, y); };
  montrer(barreHaut(), h('button', { class: 'bouton-matiere', 'data-vers-jardin': '', onClick: () => { son('retour'); fixerSens('arriere'); aller('jardin'); } }, icone('retour', 18), 'Mon jardin'), h('section', { class: 'page page-boutique' }, h('h1', {}, 'La boutique'),
    h('p', { class: 'page-sous' }, estRose() ? 'Tes canettes de Ratio se gagnent en finissant des épreuves.' : 'Tes jetons de présence se gagnent en finissant des épreuves.'),
    segments,
    rayon('jardin', 'Pour ton jardin', ecransJardin.rayon(reafficher)),
    rayon('skins', 'Skins de Lexou', skinsDuHibou()),
    rayon('garde-robe', 'Garde-robe de Lexou', gardeRobe()),
    rayon('tenues', 'Tenues de l’appli', h('p', { class: 'aide-claire' }, 'Une tenue change les couleurs de toute l’appli, jamais la place des choses.'), h('ul', { class: 'articles' }, themes)),
    rayon('decors', 'Décors du Palais', h('p', { class: 'aide-claire' }, 'Chaque décor change le fond du Palais et un détail de l’interface.'), h('ul', { class: 'articles' }, decors)),
    rayon('insignes', 'Insignes', h('p', { class: 'aide-claire' }, 'À côté de ton grade et au classement de tes amis.'), h('ul', { class: 'articles' }, insignes)),
    rayon('aides', 'Aides', h('ul', { class: 'articles' }, miniJeux()), h('ul', { class: 'articles' }, objets))));
  if ('IntersectionObserver' in window) {
    const obs = new IntersectionObserver((entrees) => { for (const e of entrees) if (e.isIntersecting) { const id = e.target.id.replace('rayon-', ''); segments.querySelectorAll('button').forEach((b) => b.classList.toggle('actif', b.dataset.rayon === id)); } }, { rootMargin: '-30% 0px -60% 0px' });
    document.querySelectorAll('.rayon').forEach((r) => obs.observe(r));
  }
}

// PROFIL -----------------------------------------------------------------------------
const metalDe = (id) => {
  if (['bossTous', 'vp', 'pp', 'doyen', 'grand50', 'serie100'].includes(id)) return 'or';
  if (['bossParfait', 'jumeaux', 'grand10', 'serie30', 'boss1', 'cas10', 'dunk25'].includes(id)) return 'cire';
  if (['sansfaute', 'combo10', 'serie7', 'carte10', 'frise5', 'art30', 'dunk5'].includes(id)) return 'cuivre';
  return 'argent';
};

function montrerTrophee(t, gagne) {
  son('tap');
  const voile = h('div', { class: 'voile', onClick: (e) => { if (e.target === voile) voile.remove(); } }, h('div', { class: 'boite boite-trophee' },
    medaille(metalDe(t.id), gagne), h('h3', {}, t.nom), h('p', {}, gagne ? `Gagné : ${t.txt.toLowerCase()}.` : `À gagner : ${t.txt.toLowerCase()}.`),
    h('div', { class: 'boite-actions' }, h('button', { class: 'bouton-lien', onClick: () => voile.remove() }, 'Fermer'))));
  document.body.append(voile);
}

const BONUS_AUDIENCE = 15;
const PRIME_MI_CHAMBRE = 5; // la moitié d'une chambre acquise
const PRIME_CHAMBRE_ACQUISE = 10; // toute la chambre acquise, avant l'audience
const interrupteur = (label, cle, apres) => h('label', { class: 'reglage' }, h('span', {}, label),
  h('input', { type: 'checkbox', role: 'switch', checked: etat.reglages[cle], onChange: (e) => { etat.reglages[cle] = e.target.checked; sauver(); son('tap'); apres?.(); } }));

// Images personnelles : elles remplacent la chouette et la canette, sur ce téléphone seulement.
function blocImages() {
  const ligne = (type, nom, aide, visuel) => {
    const entree = h('input', { type: 'file', accept: 'image/*', class: 'cache-fichier', 'aria-label': `Choisir ${nom}`, onChange: async (e) => {
      const f = e.target.files?.[0]; if (!f) return;
      try { await enregistrerImage(type, await preparerImage(f, type)); appliquerTheme(); son('deblocage'); toast('Image enregistrée sur ce téléphone.'); profil(); } catch (err) { toast(err.message); }
    } });
    return h('div', { class: 'ligne-image', 'data-type': type },
      h('span', { class: 'image-apercu' }, images[type] ? h('img', { src: images[type], alt: '' }) : visuel()),
      h('div', {}, h('b', {}, nom), h('small', {}, aide)),
      h('div', { class: 'image-actions' },
        h('button', { class: 'bouton-fantome', onClick: () => entree.click() }, icone('image', 18), 'Choisir'),
        images[type] ? h('button', { class: 'bouton-lien', onClick: async () => { await retirerImage(type); appliquerTheme(); profil(); } }, 'Retirer') : null),
      entree);
  };
  return h('div', { class: 'images-perso' },
    h('p', { class: 'aide-claire' }, 'Ces images restent sur ce téléphone. Elles ne sont ni publiées ni copiées en ligne.'),
    ligne('mascotte', 'Mascotte', 'Remplace Lexou dans toute l’appli', () => chouette('debout', { taille: 56, tenue: false })),
    etat.themes.includes('rose') ? ligne('jeton', 'Jetons', 'Remplace la canette partout', () => h('img', { src: 'img/canette.svg', alt: '' })) : null);
}

// TA PROGRESSION : les trois échelles, et ce qui fait monter chacune.
function ecranProgression() {
  const r = rang(); const g = rangGeneral(); const m = matiereDe(etat.matiere);
  const vals = Object.values(M().arrets);
  const parPalier = [0, 1, 2, 3, 4, 5].map((b) => vals.filter((a) => (a.b || 0) === b).length);
  const echelle = (rangs, actuel) => h('ol', { class: 'carriere' }, rangs.map((x, i) => h('li', { class: `${i <= actuel.i ? 'atteint' : ''} ${i === actuel.i ? 'actuel' : ''}`, style: `--i:${i}` }, x.nom, h('small', {}, `${fmt(x.xp)} points`))));
  montrer(barreHaut(), h('button', { class: 'bouton-matiere', onClick: () => { fixerSens('arriere'); aller('profil'); } }, icone('retour', 18), 'Profil'), h('section', { class: 'page progression' },
    h('h1', {}, 'Ta progression'),
    h('p', { class: 'page-sous' }, 'Trois mesures, chacune avec son rôle.'),
    h('h2', {}, `Ta carrière : ${m.institution}`),
    h('p', {}, r.suivant ? `${r.nom}, ${fmt(r.xp)} points. Encore ${fmt(r.suivant.xp - r.xp)} avant ${r.suivant.nom}.` : `${r.nom} : sommet atteint.`),
    h('p', { class: 'aide-claire' }, 'Chaque matière a sa carrière. Tu gagnes des points à chaque séance, plus avec une bonne réussite. C’est le grade affiché en haut de l’écran.'),
    echelle(m.rangs, r),
    h('h2', {}, 'La maîtrise de chaque fiche'),
    h('p', { class: 'aide-claire' }, 'Chaque arrêt ou article monte d’un palier quand tu le réussis sans aide un jour où il est à revoir : au plus une fois par jour, et de plus en plus espacé. Une erreur le bloque jusqu’au lendemain.'),
    h('ul', { class: 'paliers' }, TITRES_CARTE.map((t, b) => b === 0 ? null : h('li', {}, niveauTag(b), h('span', {}, pluriel(parPalier[b], 'fiche'))))),
    h('p', { class: 'aide-claire' }, `Au palier Délibéré, après quatre montées sur quatre jours, la fiche est close : ${monnaie(PRIME_MAITRISE)} offerts.`),
    h('h2', {}, 'Ton parcours universitaire'),
    h('p', {}, g.suivant ? `${g.nom}, ${fmt(g.xp)} points dans les deux matières. Encore ${fmt(g.suivant.xp - g.xp)} avant ${g.suivant.nom}.` : `${g.nom} : dernier titre atteint.`),
    echelle(RANGS_GENERAL, g),
    h('h2', {}, 'Vers l’examen'),
    h('p', { class: 'aide-claire' }, 'Trois degrés de difficulté, au choix, sans rien à débloquer : Première instance pour se mettre en route, Appel pour les cas et les plans, Cassation pour les épreuves les plus longues. Le partiel blanc dure 20 minutes et finit par un bilan chambre par chambre.')));
}

let carriereVue = null;
function profil() {
  const vue = carriereVue && matieresAnnee().some((m) => m.id === carriereVue) ? carriereVue : etat.matiere;
  const r = rang(vue); const g = rangGeneral(); const vals = Object.values(M(vue).arrets);
  const stats = [['Séances', etat.stats.seances], ['Record de série', etat.serie.record], ['Sans faute', etat.stats.parfaites], ['Grands arrêts', vals.filter((a) => a.b >= 5).length], ['Meilleur enchaînement', etat.stats.comboMax], [vue === 'oblig' ? 'Fiches vues' : 'Arrêts vus', vals.length], ...(etat.dunk.cinq ? [['Record Dunk shot', etat.dunk.record]] : [])];
  const liste = (vue === 'intro' || vue === 'constit' ? CONTENUS[vue]?.articles : CONTENUS[vue]?.arrets) || []; const fichesVue = M(vue).arrets || {};
  const grands = liste.length ? liste.filter((a) => fichesVue[a.id]?.b >= 5).length : vals.filter((a) => a.b >= 5).length;
  const vus = liste.length ? liste.filter((a) => fichesVue[a.id]).length : vals.length; const totalArrets = liste.length || vals.length;
  const serieDuJour = etat.serie.dernier >= jour() - 1 ? etat.serie.n : 0;
  const blocRappel = h('div', { class: 'rappel' });
  // Le rappel de Lexou : activé ici, à l'heure choisie, envoyé par le serveur.
  async function rendreRappel() {
    if (!connecte()) { blocRappel.replaceChildren(h('p', {}, 'Connecte-toi pour recevoir le rappel de Lexou.')); return; }
    if (!estInstallee()) { blocRappel.replaceChildren(h('p', {}, 'Le rappel fonctionne une fois l’appli ajoutée à l’écran d’accueil.'), guideInstallation()); return; }
    if (await etatRappel() === 'refuse') { blocRappel.replaceChildren(h('p', {}, 'Les notifications sont bloquées. Autorise-les dans Réglages, Notifications, Gdroit.')); return; }
    let prof; try { prof = await monProfil(); } catch { blocRappel.replaceChildren(h('p', {}, 'Il faut du réseau pour régler le rappel.')); return; }
    const r = { actif: false, heure: 9, ...(prof?.rappel || {}) };
    const heure = h('select', { class: 'code', 'aria-label': 'Heure du rappel', onChange: async (e) => { r.heure = +e.target.value; try { await reglerProfil({ rappel: r }); toast(`Rappel à ${r.heure} h.`); } catch { toast('Pas de connexion.'); } } },
      Array.from({ length: 16 }, (_, k) => k + 7).map((hh) => h('option', { value: hh, selected: hh === r.heure }, `${hh} h`)));
    const inter = h('label', { class: 'reglage' }, h('span', {}, 'Rappel de Lexou'), h('input', { type: 'checkbox', role: 'switch', checked: r.actif, onChange: async (e) => {
      const c = e.target;
      try {
        if (c.checked) { await activerRappel(); const ab = await abonnementActuel(); if (!ab) throw new Error('Notifications refusées.'); await inscrireAppareil(ab); }
        r.actif = c.checked; await reglerProfil({ rappel: r }); toast(c.checked ? `Lexou t’écrira vers ${r.heure} h.` : 'Rappel coupé.');
      } catch (err) { c.checked = !c.checked; toast(err.message || 'Pas de connexion.'); }
    } }));
    blocRappel.replaceChildren(inter, h('div', { class: 'rappel-heure' }, h('span', {}, 'Vers'), heure),
      h('p', { class: 'aide-claire' }, 'Un message par jour, jamais quand ton sceau est déjà posé. Après dix jours d’absence, Lexou se calme : une fois par semaine, puis plus rien.'));
  }
  const pct = Math.round(r.part * 100);
  montrer(barreHaut(), h('section', { class: 'page page-profil' },
    h('div', { class: 'profil-tete' }, chouette('assise', { taille: 150, vivante: true })),
    h('h1', {}, r.nom),
    h('div', { class: 'xp', role: 'img', 'aria-label': `${pct} % du grade suivant` }, h('span', {}, 'XP'), h('span', { class: 'xp-rail' }, h('i', { style: `width:${Math.max(pct, 3)}%` }))),
    h('p', { class: 'page-sous xp-txt' }, r.suivant ? `${fmt(r.xp)} points. Encore ${fmt(r.suivant.xp - r.xp)} pour devenir ${r.suivant.nom}.` : 'Dernier grade atteint.'),
    matieresAnnee().length > 1 ? h('div', { class: 'bascule' }, matieresAnnee().map((m) => h('button', { class: vue === m.id ? 'actif' : '', onClick: () => { son('tap'); carriereVue = m.id; profil(); } }, m.institution))) : null,
    h('ol', { class: 'carriere' }, matiereDe(vue).rangs.map((x, i) => h('li', { class: `${i <= r.i ? 'atteint' : ''} ${i === r.i ? 'actuel' : ''}`, style: `--i:${i}` }, x.nom))),
    h('button', { class: 'bouton-fantome', onClick: () => aller('progression') }, 'Comprendre ma progression'),
    h('button', { class: 'bouton-lien', onClick: () => priseEnMain(true) }, 'Revoir la prise en main'),
    h('div', { class: 'general' },
      h('p', {}, 'Carrière générale'), h('strong', {}, g.nom),
      h('span', { class: 'jauge', 'aria-hidden': 'true' }, h('i', { style: `transform:scaleX(${g.part.toFixed(3)})` })),
      h('small', {}, g.suivant ? `${fmt(g.xp)} points cumulés. Encore ${fmt(g.suivant.xp - g.xp)} pour devenir ${g.suivant.nom}.` : `${RANGS_GENERAL.at(-1).nom} : dernier titre atteint.`)),
    h('h2', {}, 'Tes chiffres'),
    h('dl', { class: 'stats-cle' },
      h('div', { class: 'cle-serie' }, h('dd', {}, fmt(serieDuJour)), h('dt', {}, serieDuJour > 1 ? 'jours de série' : 'jour de série')),
      h('div', {}, h('dd', {}, fmt(etat.stats.seances)), h('dt', {}, etat.stats.seances > 1 ? 'séances' : 'séance')),
      h('div', {}, h('dd', {}, fmt(grands)), h('dt', {}, vue === 'intro' || vue === 'constit' ? 'notions sues' : 'grands arrêts'))),
    h('div', { class: 'maitrise', role: 'img', 'aria-label': `${grands} arrêts maîtrisés sur ${totalArrets}` },
      h('span', { class: 'maitrise-ligne' }, h('span', {}, vue === 'intro' || vue === 'constit' ? 'Notions maîtrisées' : 'Arrêts maîtrisés'), h('b', {}, `${grands} sur ${totalArrets}`)),
      h('span', { class: 'maitrise-rail' }, h('i', { class: 'vu', style: `width:${totalArrets ? (vus / totalArrets) * 100 : 0}%` }), h('i', { style: `width:${totalArrets ? (grands / totalArrets) * 100 : 0}%` })),
      h('small', {}, `${fmt(vus)} déjà vus, ${fmt(grands)} sus par cœur.`)),
    h('dl', { class: 'stats' }, stats.filter(([l]) => !['Séances', 'Grands arrêts', 'Arrêts vus', 'Fiches vues'].includes(l)).map(([l, v]) => h('div', {}, h('dt', {}, l), h('dd', {}, fmt(v))))),
    h('details', { class: 'tiroir-trophees' },
      h('summary', {}, h('span', {}, 'Trophées'), h('small', {}, `${TROPHEES.filter((t) => etat.trophees[t.id]).length} sur ${TROPHEES.length}`)),
      h('ul', { class: 'trophees' }, TROPHEES.map((t) => { const g = !!etat.trophees[t.id]; return h('li', {}, h('button', { 'aria-label': `${t.nom}, ${g ? 'gagné' : 'à gagner'}`, onClick: () => montrerTrophee(t, g) }, medaille(metalDe(t.id), g))); }))),
    h('h2', {}, 'Rappel quotidien'), blocRappel,
    h('h2', {}, 'Images personnelles'), blocImages(),
    h('h2', {}, 'Ton année'),
    h('div', { class: 'bascule', 'data-annees': '' }, ['L1', 'L2', 'L3'].map((a) => h('button', { class: etat.annee === a ? 'actif' : '', disabled: a === 'L3', 'aria-pressed': etat.annee === a ? 'true' : 'false', onClick: () => { if (etat.annee === a) return; son('tap'); if (a === 'L1') ecranEquipeL1(); else { choisirAnnee('L2'); if (estL1()) { etat.matiere = 'admin'; ix = CONTENUS.admin; filtre = { texte: '', zone: 0, type: 'arrets' }; sauver(); } carriereVue = null; profil(); } } }, a === 'L3' ? 'L3 bientôt' : a))),
    etat.annee === 'L1' ? [h('h2', {}, 'Ton équipe de L1'),
      h('div', { class: 'bascule', 'data-equipes-l1': '' }, EQUIPES_L1.filter((e) => e.pret).map((e) => h('button', { class: etat.equipeL1 === e.n ? 'actif' : '', 'aria-pressed': etat.equipeL1 === e.n ? 'true' : 'false', onClick: () => { if (etat.equipeL1 === e.n) return; son('tap'); choisirAnnee('L1', e.n); filtre = { texte: '', zone: 0, type: 'arrets' }; indexerIntro(); if (estIntro() && !introOuverte()) { etat.matiere = 'constit'; sauver(); } if (estL1()) ix = CONTENUS[etat.matiere]; toast(`Équipe ${e.n} : tes chambres et tes exercices sont prêts.`); profil(); } }, `Équipe ${e.n}`))),
      h('p', { class: 'aide-claire' }, 'L’introduction au droit suit le cours de ton équipe (2 ou 3). Le droit constitutionnel est le même pour tous. Tes notions communes, tes pièces et ta série te suivent.')] : null,
    etat.annee === 'L1' ? null : h('h2', {}, 'Ton équipe de L2'),
    etat.annee === 'L1' ? null : h('div', { class: 'bascule' }, [1, 2].map((n) => h('button', { class: etat.equipe === n ? 'actif' : '', 'aria-pressed': etat.equipe === n ? 'true' : 'false', onClick: () => { if (etat.equipe === n) return; son('tap'); rejoindreEquipe(n); toast(`Équipe ${n} : tes chambres et tes exercices sont prêts.`); profil(); } }, `Équipe ${n}`))),
    etat.annee === 'L1' ? null : h('p', { class: 'aide-claire' }, 'Le droit administratif et le droit des obligations suivent le cours de ton équipe. Tes pièces, ta série, tes tenues et les fiches communes te suivent.'),
    h('h2', {}, 'Réglages'),
    h('div', { class: 'reglages' },
      interrupteur('Sons', 'son'),
      interrupteur('Sons même en mode silencieux', 'sonSilencieux', appliquerSession),
      interrupteur('Effets visuels', 'effets', appliquerTheme),
      interrupteur('Retour tactile', 'vibration', () => vibrer(16)),
      interrupteur('Ouvrir toutes les chambres', 'toutOuvert')),
    h('button', { class: 'bouton-fantome ecouter', onClick: () => son('grade') }, icone('son', 18), 'Écouter la signature sonore'),
    blocSignalements(),
    h('h2', {}, 'Compte'),
    connecte() ? blocCompte() : h('p', { class: 'aide-claire' }, 'Connecte-toi pour retrouver ta progression sur un autre téléphone.'),
    h('p', { class: 'version' }, `Contenu du ${ix.version}`)));
  rendreRappel();
}

// Le compte : qui est connecté, le pseudo, la déconnexion.
function blocCompte() {
  const c = etat.compte;
  const champ = h('input', { class: 'code', value: c.pseudo || '', maxlength: 40, 'aria-label': 'Pseudo', autocomplete: 'nickname' });
  const dateSync = c.sync ? new Date(c.sync).toLocaleString('fr-FR', { day: 'numeric', month: 'long', hour: '2-digit', minute: '2-digit' }) : null;
  return h('div', { class: 'cloud compte' },
    h('p', { class: 'aide-claire' }, `Connecté : ${c.email || 'compte Gdroit'}.`),
    estAdmin() ? h('button', { class: 'bouton-or', 'data-admin': '', onClick: () => aller('admin') }, 'Administration') : null,
    h('button', { class: 'bouton-fantome', 'data-retour': '', onClick: () => faireRetour('Profil') }, 'Faire un retour'),
    h('a', { class: 'bouton-fantome partager-lien', href: 'partager.html' }, 'Partager mes cours'),
    h('p', { class: 'aide-claire' }, dateSync ? `Progression copiée sur ton compte le ${dateSync}.` : 'Ta progression se copie sur ton compte après chaque séance.'),
    champ,
    h('button', { class: 'bouton-fantome', onClick: async () => { const v = champ.value.trim(); if (!v) return toast('Choisis un pseudo.'); try { await changerPseudo(v); etat.compte.pseudo = v; sauver(); toast('Pseudo enregistré.'); } catch { toast('Pas de connexion. Réessaie plus tard.'); } } }, 'Changer de pseudo'),
    h('button', { class: 'bouton-lien', onClick: () => confirmerDeconnexion() }, 'Se déconnecter'),
    liensLegaux());
}
// Mentions légales et confidentialité : deux pages fixes, hors de l'appli.
const liensLegaux = () => h('p', { class: 'liens-legaux' }, h('a', { href: 'mentions.html' }, 'Mentions légales'), h('a', { href: 'confidentialite.html' }, 'Confidentialité'));
// AMIS --------------------------------------------------------------------------------
const pct = (x) => `${Math.round((x || 0) * 100)} %`;
const semaineDe = (r) => (r && r.semaine === lundi() ? r.xpSemaine || 0 : 0);
const TEXTE_NOTIF = {
  demande: (n) => `${n.pseudo} veut t’ajouter.`,
  acceptee: (n) => `${n.pseudo} a accepté ta demande.`,
  defi_recu: (n) => `${n.pseudo} te lance un défi.`,
  defi_resultat: (n) => { const a = n.donnees.moi; const b = n.donnees.lui; return b > a ? `${n.pseudo} a battu ton score : ${pct(b)} contre ${pct(a)}.` : b === a ? `Égalité avec ${n.pseudo} : ${pct(b)}.` : `${n.pseudo} n’a pas battu ton score : ${pct(b)} contre ${pct(a)}.`; },
  ami_defi: (n) => `${n.pseudo} a fini son défi du jour.`,
  place_testeur: () => 'Une place s’est libérée : tu as maintenant accès à Gdroit.',
  maj_appli: (n) => n.donnees?.titre || 'Une nouvelle version de Gdroit est disponible.',
};

async function ecranAmis() {
  const corps = h('div', {}, h('p', { class: 'aide-claire' }, 'Chargement…'));
  montrer(barreHaut(), retourPalais(), h('section', { class: 'page amis' }, h('h1', {}, 'Amis'), h('p', { class: 'page-sous' }, 'Compare ta semaine, lance des défis.'), corps));
  let moi; let liste; let defis; let notifs; let bloques;
  try { [moi, liste, defis, notifs, bloques] = await Promise.all([monProfil(), mesAmis(), mesDefis(), mesNotifications(), mesBloques()]); } catch {
    corps.replaceChildren(h('p', { class: 'aide-claire' }, 'Il faut du réseau pour voir tes amis.')); return;
  }
  if (notifs.some((n) => !n.lu)) { toutLu().catch(() => {}); nonLus = 0; }
  const amis = liste.filter((a) => a.lien === 'ami');
  const recues = liste.filter((a) => a.lien === 'recue');
  const envoyees = liste.filter((a) => a.lien === 'envoyee');
  const recharger = () => ecranAmis();

  const insigneDe = (r) => (r?.insigne && r.insigne !== 'aucun' && INSIGNES.some((t) => t.id === r.insigne) ? h('span', { class: 'insigne-ami' }, icone(r.insigne, 15)) : null);
  // Le classement de la semaine : toi et tes amis, remis à zéro chaque lundi.
  const moiR = monResume();
  const lignes = [{ id: 'moi', pseudo: `${moi.pseudo || 'Toi'} (toi)`, r: moiR }, ...amis.filter((a) => a.resume).map((a) => ({ id: a.id, pseudo: a.pseudo, r: a.resume, ami: a }))]
    .sort((a, b) => semaineDe(b.r) - semaineDe(a.r));
  const classement = h('ol', { class: 'classement' }, lignes.map((l, i) => h('li', { class: l.id === 'moi' ? 'moi' : '' },
    h('button', { disabled: l.id === 'moi', onClick: () => ficheAmi(l.ami) },
      h('span', { class: 'place' }, String(i + 1)),
      h('span', { class: 'qui' }, h('b', {}, insigneDe(l.r), l.pseudo), h('small', {}, `Série de ${pluriel(l.r?.serie || 0, 'jour')}${l.r?.sceau && l.r.jour === jour() ? ', sceau posé aujourd’hui' : ''}`)),
      h('span', { class: 'points' }, fmt(semaineDe(l.r)))))));

  const champ = h('input', { class: 'code', placeholder: 'Code ami, par exemple ABCD-EFGH', 'aria-label': 'Code ami', autocapitalize: 'characters', autocomplete: 'off', maxlength: 12 });
  const envoyer = async (code) => {
    const c = (code || champ.value).trim().toUpperCase();
    if (!/^[A-Z2-9]{4}-?[A-Z2-9]{4}$/.test(c)) return toast('Ce code ne ressemble pas à un code ami.');
    const norme = c.includes('-') ? c : `${c.slice(0, 4)}-${c.slice(4)}`;
    try {
      const r = await demanderAmi(norme);
      toast({ envoyee: 'Demande envoyée.', acceptee: 'Vous êtes amis.', deja: 'Vous êtes déjà amis.', soi: 'C’est ton propre code.', inconnu: 'Aucun compte avec ce code.' }[r] || 'Demande envoyée.');
      recharger();
    } catch { toast('Pas de connexion. Réessaie.'); }
  };
  const lien = `${location.origin}${location.pathname}?ami=${moi.code_ami}`;
  const partager = async () => {
    const texte = `Ajoute-moi sur Gdroit pour réviser ensemble : ${lien}`;
    try { if (navigator.share) await navigator.share({ title: 'Gdroit', text: texte }); else { await navigator.clipboard.writeText(texte); toast('Lien copié.'); } } catch { /* partage annulé */ }
  };

  const boiteNotifs = notifs.length ? [h('h2', {}, 'Nouvelles'), h('ul', { class: 'articles notifs' }, notifs.slice(0, 8).map((n) => h('li', { class: `article${n.lu ? '' : ' neuf'}` }, h('div', {},
    h('p', {}, (TEXTE_NOTIF[n.type] || (() => ''))({ ...n, pseudo: n.pseudo || 'Un ami' })),
    h('small', {}, quandCourt(n.cree_le)),
    n.type === 'defi_recu' && defis.some((d) => d.id === n.donnees.defi && d.statut === 'ouvert') ? h('button', { class: 'bouton-lien', onClick: () => releverDefi(n.donnees.defi) }, 'Relever le défi') : null))))] : [];

  const defisRecus = defis.filter((d) => d.recu && d.statut === 'ouvert');
  const autresDefis = defis.filter((d) => !(d.recu && d.statut === 'ouvert')).slice(0, 10);
  const ligneDefi = (d) => {
    const moiS = d.recu ? d.score_invite : d.score_auteur; const luiS = d.recu ? d.score_auteur : d.score_invite;
    const etatTxt = d.statut === 'joue' ? (moiS > luiS ? `Gagné, ${pct(moiS)} contre ${pct(luiS)}` : moiS === luiS ? `Égalité, ${pct(moiS)}` : `Perdu, ${pct(moiS)} contre ${pct(luiS)}`)
      : d.statut === 'refuse' ? 'Refusé' : d.statut === 'expire' ? 'Expiré' : d.recu ? `À toi de battre ${pct(d.score_auteur)}` : `En attente, tu as fait ${pct(d.score_auteur)}`;
    return h('li', { class: 'article' }, h('div', {},
      h('b', {}, `${d.recu ? 'De' : 'Pour'} ${d.pseudo || 'un ami'}`), h('p', {}, etatTxt),
      h('small', {}, `${matiereDe(d.matiere)?.nom || 'Droit administratif'}, ${quandCourt(d.cree_le)}`),
      d.recu && d.statut === 'ouvert' ? h('div', { class: 'admin-duo' },
        h('button', { class: 'bouton-or', onClick: () => releverDefi(d.id) }, 'Relever'),
        h('button', { class: 'bouton-fantome', onClick: async () => { await refuserDefi(d.id).catch(() => {}); recharger(); } }, 'Refuser')) : null));
  };

  const demande = (a, recue) => h('li', { class: 'article' }, h('div', {}, h('b', {}, a.pseudo || 'Sans pseudo'), h('p', {}, recue ? 'Veut t’ajouter' : 'Demande envoyée'),
    recue ? h('div', { class: 'admin-duo' },
      h('button', { class: 'bouton-or', onClick: async () => { try { await repondreAmi(a.id, true); toast(`${a.pseudo} est ton ami.`); recharger(); } catch { toast('Pas de connexion.'); } } }, 'Accepter'),
      h('button', { class: 'bouton-fantome', onClick: async () => { await repondreAmi(a.id, false).catch(() => {}); recharger(); } }, 'Refuser'))
      : h('button', { class: 'bouton-lien', onClick: async () => { await retirerAmi(a.id).catch(() => {}); recharger(); } }, 'Annuler la demande')));

  corps.replaceChildren(h('div', {},
    ...boiteNotifs,
    recues.length ? h('h2', {}, 'Demandes reçues') : null, recues.length ? h('ul', { class: 'articles' }, recues.map((a) => demande(a, true))) : null,
    defisRecus.length ? h('h2', {}, 'Défis à relever') : null, defisRecus.length ? h('ul', { class: 'articles' }, defisRecus.map(ligneDefi)) : null,
    h('h2', {}, 'Classement de la semaine'),
    h('p', { class: 'aide-claire' }, 'Les points gagnés depuis lundi. Tout le monde repart de zéro chaque semaine.'),
    classement,
    amis.some((a) => a.masque) ? h('p', { class: 'aide-claire' }, `${amis.filter((a) => a.masque).map((a) => a.pseudo).join(', ')} préfère${amis.filter((a) => a.masque).length > 1 ? 'nt' : ''} garder sa progression pour soi.`) : null,
    h('h2', {}, 'Ajouter un ami'),
    h('p', { class: 'aide-claire' }, 'Ton code ami :'), h('p', { class: 'code-recup code-ami' }, moi.code_ami),
    h('button', { class: 'bouton-or', onClick: partager }, 'Envoyer mon lien d’invitation'),
    champ, h('button', { class: 'bouton-fantome', onClick: () => envoyer() }, 'Envoyer la demande'),
    envoyees.length ? h('ul', { class: 'articles' }, envoyees.map((a) => demande(a, false))) : null,
    amis.length ? h('h2', {}, `Mes amis (${amis.length})`) : null,
    amis.length ? h('ul', { class: 'articles' }, amis.map((a) => h('li', {}, h('button', { class: 'article ami-ligne', onClick: () => ficheAmi(a) }, h('div', {},
      h('b', {}, a.pseudo || 'Sans pseudo'), h('small', {}, a.masque ? 'Progression masquée' : a.resume ? `${a.resume.grade || 'Étudiant'}, ${fmt(a.resume.xp)} points` : 'Pas encore de séance')))))) : null,
    autresDefis.length ? h('h2', {}, 'Derniers défis') : null, autresDefis.length ? h('ul', { class: 'articles' }, autresDefis.map(ligneDefi)) : null,
    h('h2', {}, 'Réglages'), reglagesAmis(moi),
    bloques.length ? h('h2', {}, 'Comptes bloqués') : null,
    bloques.length ? h('ul', { class: 'articles' }, bloques.map((b) => h('li', { class: 'article' }, h('div', {}, h('b', {}, b.pseudo || 'Sans pseudo'),
      h('button', { class: 'bouton-lien', onClick: async () => { await bloquer(b.id, false).catch(() => {}); recharger(); } }, 'Débloquer'))))) : null));
}
function proposerAmi(code) {
  const voile = h('div', { class: 'voile', onClick: (e) => { if (e.target === voile) voile.remove(); } }, h('div', { class: 'boite', role: 'dialog', 'aria-label': 'Invitation' },
    h('p', {}, `Tu as ouvert une invitation (code ${code}). Envoyer une demande d’ami ?`),
    h('div', { class: 'boite-actions' },
      h('button', { class: 'bouton-or', onClick: async () => {
        voile.remove();
        try { const r = await demanderAmi(code); toast({ envoyee: 'Demande envoyée.', acceptee: 'Vous êtes amis.', deja: 'Vous êtes déjà amis.', soi: 'C’est ton propre lien.', inconnu: 'Ce lien ne correspond à aucun compte.' }[r] || 'Demande envoyée.'); } catch { toast('Pas de connexion. Réessaie depuis la page Amis.'); }
        aller('amis');
      } }, 'Envoyer la demande'),
      h('button', { class: 'bouton-lien', onClick: () => voile.remove() }, 'Plus tard'))));
  document.body.append(voile);
}
const quandCourt = (d) => new Date(d).toLocaleString('fr-FR', { weekday: 'long', hour: '2-digit', minute: '2-digit' });

function reglagesAmis(moi) {
  const n = { demandes: true, defis: true, revisions: false, ...(moi.notifs || {}) };
  const bouton = (nom, actif, changer) => h('label', { class: 'reglage' }, h('span', {}, nom),
    h('input', { type: 'checkbox', role: 'switch', checked: actif, onChange: async (e) => {
      const c = e.target; try { await changer(c.checked); son('tap'); } catch { c.checked = !c.checked; toast('Pas de connexion.'); }
    } }));
  const prefs = (cle) => (v) => { n[cle] = v; return reglerProfil({ notifs: n }); };
  return h('div', { class: 'reglages' },
    bouton('Montrer ma progression et mon jardin à mes amis', !moi.masquer, (v) => reglerProfil({ masquer: !v })),
    bouton('Notifier les demandes d’ami', n.demandes, prefs('demandes')),
    bouton('Notifier les défis reçus et leurs résultats', n.defis, prefs('defis')),
    bouton('Notifier quand un ami finit son défi du jour', n.revisions, prefs('revisions')),
    h('p', { class: 'aide-claire' }, 'Au plus une nouvelle par ami et par jour pour les révisions, et rien sur le téléphone entre 22 h et 8 h : tout reste ici.'),
    h('button', { class: 'bouton-fantome', onClick: activerNotifsTelephone }, 'Recevoir ces notifications sur ce téléphone'));
}
async function activerNotifsTelephone() {
  if (!('Notification' in window) || !('PushManager' in window)) return toast(estInstallee() ? 'Ce téléphone ne permet pas les notifications.' : 'Installe d’abord l’appli sur l’écran d’accueil.');
  try { await activerRappel(); const s = await abonnementActuel(); if (!s) throw new Error(); await inscrireAppareil(s); toast('Notifications activées sur ce téléphone.'); } catch (e) { toast(e.message || 'Notifications refusées.'); }
}

function ficheAmi(a) {
  if (!a) return;
  const r = a.resume; const moi = monResume();
  const ligne = (nom, x, y) => h('tr', {}, h('th', {}, nom), h('td', {}, x), h('td', {}, y));
  const anneeMoi = etat.annee || 'L2';
  const anneeAmi = r?.annee || (r?.xpConstit || r?.xpIntro ? 'L1' : 'L2');
  const memeAnnee = Boolean(r && anneeMoi === anneeAmi);
  const memeEquipeL2 = Boolean(r?.equipe && r.equipe === etat.equipe);
  const memeEquipeL1 = Boolean(r?.equipe && r.equipe === etat.equipeL1);

  let blocDefis = null;
  if (memeAnnee && anneeMoi === 'L1') {
    blocDefis = [
      h('div', { class: 'admin-duo' },
        h('button', { class: 'bouton-or', onClick: () => { voile.remove(); lancerDefiAmi(a, 'constit'); } }, 'Droit constitutionnel'),
        h('button', { class: 'bouton-or', disabled: !memeEquipeL1, onClick: () => { voile.remove(); lancerDefiAmi(a, 'intro'); } }, 'Introduction au droit')),
      memeEquipeL1 ? null : h('p', { class: 'aide-claire' }, 'L’introduction au droit se défie entre membres de la même équipe.'),
    ];
  } else if (memeAnnee && anneeMoi === 'L2') {
    blocDefis = [
      h('div', { class: 'admin-duo' },
        h('button', { class: 'bouton-or', onClick: () => { voile.remove(); lancerDefiAmi(a, 'admin'); } }, 'Administratif'),
        h('button', { class: 'bouton-or', disabled: !memeEquipeL2, onClick: () => { voile.remove(); lancerDefiAmi(a, 'oblig'); } }, 'Obligations')),
      memeEquipeL2 ? null : h('p', { class: 'aide-claire' }, 'Les obligations se défient entre membres de la même équipe.'),
    ];
  } else {
    blocDefis = h('p', { class: 'aide-claire' }, 'Vous n’avez pas de matière en commun pour l’instant.');
  }

  const voile = h('div', { class: 'voile', onClick: (e) => { if (e.target === voile) voile.remove(); } }, h('div', { class: 'boite admin-fiche', role: 'dialog', 'aria-label': `Fiche de ${a.pseudo}` },
    h('h2', {}, a.pseudo || 'Sans pseudo'),
    r ? h('table', { class: 'comparer' }, h('thead', {}, h('tr', {}, h('th', {}), h('th', {}, 'Toi'), h('th', {}, a.pseudo || 'Ami'))), h('tbody', {},
      ligne('Grade', moi.grade, r.grade),
      ligne('Cette semaine', fmt(semaineDe(moi)), fmt(semaineDe(r))),
      ligne('Série', pluriel(moi.serie, 'jour'), pluriel(r.serie, 'jour')),
      ligne('Points', fmt(moi.xp), fmt(r.xp)),
      anneeMoi === 'L1' ? [
        ligne('Introduction', fmt(moi.xpIntro || 0), fmt(r.xpIntro || 0)),
        ligne('Constitutionnel', fmt(moi.xpConstit || 0), fmt(r.xpConstit || 0)),
      ] : [
        ligne('Administratif', fmt(moi.xpAdmin || 0), fmt(r.xpAdmin || 0)),
        ligne('Obligations', fmt(moi.xpOblig || 0), fmt(r.xpOblig || 0)),
      ],
      ligne('Fiches maîtrisées', fmt(moi.maitrises), fmt(r.maitrises)),
      ligne('Séances', fmt(moi.seances), fmt(r.seances))))
      : h('p', { class: 'aide-claire' }, a.masque ? 'Cet ami garde sa progression pour lui.' : 'Pas encore de progression à comparer.'),
    r?.j1 ? h('button', { class: 'bouton-fantome', 'data-visiter-jardin': '', onClick: () => { voile.remove(); son('carte'); aller('jardin', { ami: a, depuis: 'amis' }); } }, icone('jardin', 20), 'Visiter son jardin') : null,
    h('h3', {}, 'Lancer un défi'),
    h('p', { class: 'aide-claire' }, `Tu joues d’abord cinq épreuves. À la fin, ${a.pseudo || 'ton ami'} reçoit les mêmes questions et doit battre ton score. Si tu quittes avant la fin, rien n’est envoyé.`),
    blocDefis,
    h('div', { class: 'boite-actions' },
      h('button', { class: 'bouton-lien', onClick: async () => { voile.remove(); await retirerAmi(a.id).catch(() => {}); toast(`${a.pseudo} n’est plus dans tes amis.`); ecranAmis(); } }, 'Retirer de mes amis'),
      h('button', { class: 'bouton-lien', onClick: async () => { voile.remove(); await bloquer(a.id).catch(() => {}); toast(`${a.pseudo} est bloqué.`); ecranAmis(); } }, 'Bloquer'),
      h('button', { class: 'bouton-lien', onClick: () => voile.remove() }, 'Fermer'))));
  document.body.append(voile);
}

function changerMatiereSilencieux(m) { if (etat.matiere !== m) { etat.matiere = m; ix = CONTENUS[m]; sauver(); } }
function lancerDefiAmi(a, matiere) {
  changerMatiereSilencieux(matiere);
  const zones = zonesDuJour(ix);
  const rounds = composerDefi(ix, zones, aRevoir(ix, zones));
  lancer({ type: 'defi-ami', titre: `Défi pour ${a.pseudo}`, rounds, defiAmi: { cible: a.id, pseudo: a.pseudo, matiere, rounds: JSON.parse(JSON.stringify(rounds)) } });
  setTimeout(() => toast(`Va jusqu’au bout : ${a.pseudo} reçoit le défi à la fin, avec ton score à battre.`), 1200);
}
async function releverDefi(id) {
  let d;
  try { d = await lireDefi(id); } catch { return toast('Pas de connexion.'); }
  if (!d || d.statut !== 'ouvert') return toast('Ce défi n’est plus ouvert.');
  if (d.matiere === 'intro' && d.equipe && d.equipe !== etat.equipeL1) return toast('Ce défi porte sur le cours de l’autre équipe.');
  if (d.matiere === 'oblig' && d.equipe && d.equipe !== etat.equipe) return toast('Ce défi porte sur le cours de l’autre équipe.');
  if (!Array.isArray(d.rounds) || !d.rounds.length || d.rounds.length > 8 || d.rounds.some((r) => !r || !TOUS_JEUX[r.type])) return toast('Ce défi est illisible.');
  changerMatiereSilencieux(d.matiere);
  lancer({ type: 'defi-ami', titre: `Défi de ${d.pseudo_auteur || 'ton ami'}`, rounds: d.rounds, defiAmi: { id: d.id, pseudo: d.pseudo_auteur, score: d.score_auteur } });
}
// En fin de défi : on l'envoie à l'ami, ou on lui renvoie le score.
function suiteDefiAmi(S, moyenne) {
  const d = S.defiAmi; if (!d) return null;
  if (d.cible) {
    const eq = d.matiere === 'intro' ? etat.equipeL1 : d.matiere === 'oblig' ? etat.equipe : null;
    creerDefi(d.cible, d.matiere, eq, d.rounds, Math.round(moyenne * 1000) / 1000)
      .then(() => toast(`Défi envoyé à ${d.pseudo}.`)).catch(() => toast('Le défi n’a pas pu partir. Vérifie ta connexion.'));
    return h('p', { class: 'res-texte' }, `${d.pseudo} va recevoir les mêmes questions. À lui de battre tes ${pct(moyenne)}.`);
  }
  defisEnAttente = defisEnAttente.filter((x) => x.id !== d.id);
  repondreDefi(d.id, Math.round(moyenne * 1000) / 1000).catch(() => toast('Ton score n’a pas pu partir. Vérifie ta connexion.'));
  const gagne = moyenne > d.score; const egal = Math.round(moyenne * 100) === Math.round(d.score * 100);
  return h('p', { class: 'res-coffre' }, egal ? `Égalité avec ${d.pseudo} : ${pct(moyenne)}.` : gagne ? `Tu bats ${d.pseudo} : ${pct(moyenne)} contre ${pct(d.score)}.` : `${d.pseudo} garde l’avantage : ${pct(d.score)} contre ${pct(moyenne)}.`);
}

// ADMINISTRATION ----------------------------------------------------------------------
// Réservé au compte administrateur : le serveur refuse toute autre personne.
const NOMS_STATUT = { admin: 'Admin', testeur: 'Testeur', paye: 'Payé', aucun: 'Sans accès' };
const quand = (d) => (d ? 'le ' + new Date(d).toLocaleString('fr-FR', { day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit' }) : 'jamais');
async function ecranAdmin() {
  const corps = h('div', { class: 'admin-corps' }, h('p', { class: 'aide-claire' }, 'Chargement…'));
  montrer(barreHaut(), h('button', { class: 'bouton-matiere', onClick: () => { fixerSens('arriere'); aller('profil'); } }, icone('retour', 18), 'Retour au profil'),
    h('section', { class: 'page admin' }, h('h1', {}, 'Administration'), h('p', { class: 'page-sous' }, 'Visible par toi seul.'), corps));
  let comptes; let signalements; let reglage; let quota; let retours;
  try { [comptes, signalements, reglage, quota, retours] = await Promise.all([adminComptes(), adminSignalements(), adminReglage(), adminQuota(), adminRetours()]); } catch {
    corps.replaceChildren(h('p', { class: 'aide-claire' }, 'Impossible de charger les comptes. Vérifie ta connexion.')); return;
  }
  const filtre = h('input', { class: 'code', type: 'search', placeholder: 'Chercher un pseudo ou un email', 'aria-label': 'Chercher un compte' });
  const liste = h('ul', { class: 'articles admin-comptes' });
  const rendreListe = () => {
    const q = filtre.value.trim().toLowerCase();
    liste.replaceChildren(...comptes.filter((c) => !q || `${c.pseudo} ${c.email}`.toLowerCase().includes(q)).map((c) => h('li', {},
      h('button', { class: 'article admin-compte', 'data-compte': c.id, onClick: () => ficheCompte(c) },
        h('div', {},
          h('b', {}, c.pseudo || c.email),
          h('p', {}, `${c.email}`),
          h('small', {}, `${c.annee ? `${c.annee}${c.annee === 'L1' && c.equipe_l1 ? `, équipe ${c.equipe_l1}` : ''}. ` : ''}${fmt(c.jetons ?? 0)} jetons, ${fmt((c.xp ?? 0) + (c.xp_oblig ?? 0))} points, ${pluriel(c.seances ?? 0, 'séance')}. Vu ${quand(c.vu_le)}.`),
          c.en_attente ? h('small', {}, `En attente : ${c.en_attente > 0 ? '+' : ''}${fmt(c.en_attente)} jetons à la prochaine ouverture.`) : null),
        h('span', { class: `statut statut-${c.acces}` }, NOMS_STATUT[c.acces])))));
  };
  filtre.addEventListener('input', rendreListe); rendreListe();
  const bascule = h('div', { class: 'bascule' }, [['testeur', 'Testeur'], ['aucun', 'Sans accès']].map(([v, nom]) => h('button', { class: reglage === v ? 'actif' : '', 'aria-pressed': String(reglage === v), onClick: async () => {
    if (reglage === v) return;
    try { await adminChangerReglage(v); toast(v === 'aucun' ? 'Les nouveaux comptes arrivent sans accès.' : 'Les nouveaux comptes arrivent en testeurs.'); ecranAdmin(); } catch { toast('Changement refusé.'); }
  } }, nom)));
  const ouverts = signalements.filter((x) => !x.traite);
  const lignesSignal = signalements.map((x) => h('li', { class: `article admin-signal${x.traite ? ' traite' : ''}` }, h('div', {},
    h('b', {}, x.nom || x.carte), h('p', {}, x.texte),
    h('small', {}, `${x.pseudo || x.email || 'compte supprimé'}, ${quand(x.cree_le)}${x.equipe ? `, équipe ${x.equipe}` : ''}`),
    h('button', { class: 'bouton-lien', onClick: async () => { try { await adminTraiter(x.id, !x.traite); ecranAdmin(); } catch { toast('Pas de connexion.'); } } }, x.traite ? 'Rouvrir' : 'Marquer comme traité'))));
  const champQuota = h('input', { class: 'code', type: 'number', inputmode: 'numeric', min: 0, max: 10000, value: quota.quota ?? 28, 'aria-label': 'Nombre de places de test' });
  const NOMS_RETOUR = Object.fromEntries(GENRES_RETOUR);
  const ouvertsR = retours.filter((x) => !x.traite);
  corps.replaceChildren(
    blocEntonnoir(comptes),
    h('h2', {}, 'Places de test'),
    h('p', { class: 'aide-claire' }, `${quota.testeurs} testeurs sur ${quota.quota} places, ${Math.max(0, quota.quota - quota.testeurs)} restantes. ${quota.sans_acces ? `${pluriel(quota.sans_acces, 'compte')} sans accès.` : ''} Au-delà du quota, un nouveau compte arrive sans accès ; tu peux l’ouvrir depuis sa fiche.`),
    champQuota,
    h('button', { class: 'bouton-fantome', onClick: async () => { const n = Math.round(+champQuota.value); if (!(n >= 0)) return toast('Nombre invalide.'); try { await adminChangerQuota(n); toast(`Quota : ${n} testeurs.`); ecranAdmin(); } catch { toast('Changement refusé.'); } } }, 'Changer le quota'),
    quota.sans_acces > 0 && Math.max(0, (quota.quota ?? 0) - (quota.testeurs ?? 0)) > 0 ? h('button', { class: 'bouton-or', onClick: async () => {
      const placesDispos = Math.max(0, (quota.quota ?? 0) - (quota.testeurs ?? 0));
      const enAttente = comptes.filter((c) => c.acces === 'aucun');
      const aOuvrir = enAttente.slice(0, placesDispos);
      if (!aOuvrir.length) return toast('Aucun compte en attente trouvé.');
      const ouverts = [];
      for (const c of aOuvrir) {
        try { await adminStatut(c.id, 'testeur'); ouverts.push(c.id); } catch { /* suivant */ }
      }
      if (ouverts.length) await adminNotifier(ouverts, 'place_testeur').catch(() => toast('Places ouvertes, notification non envoyée.'));
      toast(`${pluriel(ouverts.length, 'place ouverte')} et notifiée${ouverts.length > 1 ? 's' : ''}.`);
      ecranAdmin();
    } }, `Ouvrir ${Math.min(quota.sans_acces, Math.max(0, (quota.quota ?? 0) - (quota.testeurs ?? 0)))} place${Math.min(quota.sans_acces, Math.max(0, (quota.quota ?? 0) - (quota.testeurs ?? 0))) > 1 ? 's' : ''} en attente`) : null,
    h('h2', {}, `Retours des testeurs (${ouvertsR.length})`),
    retours.length ? h('ul', { class: 'articles' }, retours.map((x) => h('li', { class: `article admin-signal${x.traite ? ' traite' : ''}` }, h('div', {},
      h('b', {}, NOMS_RETOUR[x.genre] || x.genre), h('p', {}, x.texte),
      h('small', {}, `${x.pseudo || x.email || 'compte supprimé'}, ${quand(x.cree_le)}${x.ecran ? `, depuis ${x.ecran}` : ''}`),
      h('button', { class: 'bouton-lien', onClick: async () => { try { await adminTraiterRetour(x.id, !x.traite); ecranAdmin(); } catch { toast('Pas de connexion.'); } } }, x.traite ? 'Rouvrir' : 'Marquer comme traité'))))) : h('p', { class: 'aide-claire' }, 'Aucun retour pour l’instant.'),
    h('h2', {}, 'Mise à jour de l’application'),
    h('p', { class: 'aide-claire' }, 'Prévenir tous les testeurs, avec le message de ton choix. Il s’affiche dans les notifications de l’appli, même dans une ancienne version, et sur le téléphone de ceux qui les ont activées. En le touchant, on ouvre gdroit.eu.'),
    (() => { const champ = h('textarea', { class: 'champ', rows: 3, maxlength: 160, 'aria-label': 'Message aux testeurs' }); champ.value = 'Gdroit déménage sur gdroit.eu : ouvre gdroit.eu et réinstalle l’appli depuis là. Ta progression est conservée.'; return champ; })(),
    h('button', { class: 'bouton-fantome', onClick: async (e) => {
      const b = e.currentTarget; const titre = b.previousElementSibling.value.trim() || 'Une nouvelle version est en ligne. Viens voir les nouveautés.';
      b.disabled = true;
      try { const n = await adminNotifier(null, 'maj_appli', { titre, url: 'https://gdroit.eu/' }); toast(n ? `${pluriel(n, 'compte notifié')}.` : 'Tout le monde a déjà été prévenu il y a moins de 10 minutes.'); } catch { toast('Envoi refusé.'); b.disabled = false; }
    } }, 'Notifier les testeurs'),
    h('h2', {}, 'Nouveaux comptes'),
    h('p', { class: 'aide-claire' }, 'Le statut donné à chaque nouvelle inscription. Passe à « Sans accès » le jour où l’appli devient payante : les comptes existants gardent leur statut.'),
    bascule,
    h('h2', {}, `Comptes (${comptes.length})`), filtre, liste,
    h('h2', {}, `Signalements à traiter (${ouverts.length})`),
    signalements.length ? h('ul', { class: 'articles' }, lignesSignal) : h('p', { class: 'aide-claire' }, 'Aucun signalement pour l’instant.'));
}

// Où l'on décroche : le parcours depuis l'ouverture du lien jusqu'aux séances régulières.
function blocEntonnoir(comptes) {
  const n = comptes.filter((c) => c.acces !== 'admin');
  const depuis = [['Comptes créés', n.length], ['Au moins une séance', n.filter((c) => (c.seances ?? 0) >= 1).length], ['Trois séances ou plus', n.filter((c) => (c.seances ?? 0) >= 3).length], ['Vus ces 7 derniers jours', n.filter((c) => c.vu_le && Date.now() - new Date(c.vu_le) < 7 * 864e5).length]];
  const barres = (lignes) => { const max = Math.max(1, ...lignes.map(([, v]) => v)); return h('ul', { class: 'entonnoir' }, lignes.map(([nom, v], i) => h('li', {},
    h('span', {}, nom), h('b', {}, String(v), i && lignes[0][1] ? h('small', {}, ` ${Math.round((v / lignes[0][1]) * 100)} %`) : null), h('i', { style: `--p:${Math.round((v / max) * 100)}%` })))); };
  const periode = h('div', { class: 'bascule' });
  const detail = h('div', { class: 'entonnoir-detail' }, h('p', { class: 'aide-claire' }, 'Chargement du suivi…'));
  const charger = async (jours) => {
    periode.replaceChildren(...[[7, '7 jours'], [30, '30 jours'], [365, 'Tout']].map(([j, nom]) => h('button', { class: j === jours ? 'actif' : '', 'aria-pressed': String(j === jours), onClick: () => charger(j) }, nom)));
    try {
      const e = await adminEntonnoir(jours);
      const med = e.durees?.mediane_s;
      detail.replaceChildren(
        barres(e.etapes.map((x) => [x.nom, x.n])),
        med ? h('p', { class: 'aide-claire' }, `Durée médiane d’une séance finie : ${Math.round(med / 60 * 10) / 10} min, sur ${pluriel(e.durees.n, 'séance')}.`) : null,
        e.decouverte?.finies ? h('p', { class: 'aide-claire' }, `Première séance d’une minute : ${pluriel(e.decouverte.finies, 'personne')} l’ont finie, ${e.decouverte.relancent} ont relancé.`) : null,
        e.navigateurs?.length ? [h('h3', {}, 'Téléphones et navigateurs'), barres(e.navigateurs.map((x) => [x.nom || 'inconnu', x.n]))] : null,
        e.abandons?.length ? [h('h3', {}, 'Où l’on quitte une séance'), barres(e.abandons.map((x) => [x.nom, x.n]))] : null);
    } catch { detail.replaceChildren(h('p', { class: 'aide-claire' }, 'Suivi indisponible pour le moment.')); }
  };
  charger(30);
  return h('section', { class: 'admin-suivi' }, h('h2', {}, 'Le parcours des testeurs'),
    h('p', { class: 'aide-claire' }, 'Depuis le début, d’après les comptes :'), barres(depuis),
    h('h3', {}, 'Étape par étape'), h('p', { class: 'aide-claire' }, 'Depuis la mise en place du suivi, personnes ou téléphones distincts, toi exclu.'), periode, detail);
}
const NOMS_EVENEMENT = { ouverture: 'Ouvre Gdroit', installer_vu: 'Voit le guide d’installation', installer_clic: 'Installe', connexion_vue: 'Écran de connexion', connexion: 'Se connecte', matiere: 'Choisit une matière', seance_debut: 'Commence une séance', epreuve: 'Finit une épreuve', seance_fin: 'Finit la séance', seance_quitte: 'Quitte la séance', decouverte_suite: 'Après la première séance', ecran: 'Voit un écran d’arrivée' };
function ligneParcours(e) {
  const d = e.d || {};
  const precis = e.t === 'ouverture' ? [d.os, d.nav, d.installee ? 'appli installée' : 'navigateur'].filter(Boolean).join(', ')
    : e.t === 'matiere' ? d.m : e.t === 'epreuve' ? `${d.epreuve}, ${Math.round((d.score ?? 0) * 100)} %`
      : e.t === 'seance_debut' ? `${d.seance}${d.mode ? `, ${d.mode}` : ''}, ${d.n} épreuve${d.n > 1 ? 's' : ''}`
        : e.t === 'seance_fin' ? `${d.seance}, ${Math.round((d.score ?? 0) * 100)} %${d.duree ? `, ${Math.round(d.duree / 6) / 10} min` : ''}`
          : e.t === 'seance_quitte' ? `${d.seance}, à l’épreuve ${d.i} (${d.epreuve})` : e.t === 'decouverte_suite' ? d.choix : e.t === 'ecran' ? d.e : '';
  return h('li', {}, h('b', {}, NOMS_EVENEMENT[e.t] || e.t), precis ? ` : ${precis}` : '', h('small', {}, ` ${quand(e.q)}`));
}

// FICHE PARCOURS (admin) : ce que l'appli sait déjà d'un compte, mis en images.
const NOMS_JEUX_HORS = { appel: 'L’appel', tri: 'Le tri', decouverte: 'Découverte', paires: 'Paires', defi: 'Défi' };
const nomJeu = (k) => (NOMS_MODES[k] || NOMS_MODES_OBLIG[k] || NOMS_MODES_CONSTIT[k] || NOMS_MODES_INTRO[k])?.[0] || NOMS_JEUX_HORS[k] || k || '?';
const JOUR_MS = 864e5;
const dateCourte = (d) => (d ? new Date(d).toLocaleDateString('fr-FR', { day: 'numeric', month: 'short' }) : null);
function diagnostic(f, c) {
  const depuis = (d) => (d ? (Date.now() - Date.parse(d)) / JOUR_MS : Infinity);
  const actifs14 = f.jours.filter((x) => depuis(x.j) <= 14).length;
  const abandons = f.abandons.reduce((s, x) => s + x.n, 0);
  if (depuis(c.cree_le) < 3) return ['nouveau', 'Nouveau', 'Inscrit il y a moins de trois jours.'];
  if ((f.serie?.record || 0) >= 2 && depuis(c.vu_le) >= 4) return ['decroche', 'Décroche', `Avait une série de ${f.serie.record} jours, pas revu depuis ${Math.floor(depuis(c.vu_le))} jours.`];
  if (abandons >= 3 && f.seances.fin < f.seances.debut / 2) return ['bloque', 'Bloque', `${abandons} séances abandonnées pour ${f.seances.fin} finies.`];
  if (actifs14 >= 5) return ['regulier', 'Régulier', `${actifs14} jours de révision sur les deux dernières semaines.`];
  return ['occasionnel', 'Occasionnel', `${actifs14} jour${actifs14 > 1 ? 's' : ''} de révision sur les deux dernières semaines.`];
}
function blocParcours(f, c) {
  const [cle, mot, raison] = diagnostic(f, c);
  // Le calendrier : huit semaines, lundi en haut, une case par jour.
  const parJour = Object.fromEntries(f.jours.map((x) => [x.j, x.n]));
  const auj = new Date(); auj.setHours(12, 0, 0, 0);
  const lundiCourant = new Date(auj - ((auj.getDay() + 6) % 7) * JOUR_MS);
  const cases = [];
  for (let k = 0; k < 56; k++) {
    const d = new Date(lundiCourant.getTime() - 49 * JOUR_MS + Math.floor(k / 7) * 7 * JOUR_MS + (k % 7) * JOUR_MS);
    const cleJ = d.toLocaleDateString('sv-SE');
    const n = parJour[cleJ] || 0;
    cases.push(h('i', { class: `cal-case n${Math.min(n, 3)}${d > auj ? ' futur' : ''}${cleJ === auj.toLocaleDateString('sv-SE') ? ' auj' : ''}`, title: `${d.toLocaleDateString('fr-FR', { weekday: 'long', day: 'numeric', month: 'long' })} : ${pluriel(n, 'séance')}` }));
  }
  const etapes = [
    ['Inscription', c.cree_le], ['Connexion', f.etapes.connexion], ['1re séance', f.etapes.premiere], ['5e séance', f.etapes.cinquieme], ['Série de 3 jours', f.etapes.serie3],
  ];
  const maxH = Math.max(1, ...f.heures);
  const tuile = (val, leg) => h('div', { class: 'pf-tuile' }, h('b', {}, val), h('small', {}, leg));
  const app = f.appareil || {};
  const s = f.social || {};
  return h('div', { class: 'pf' },
    h('div', { class: `pf-tete pf-${cle}` },
      h('div', { class: 'pf-lexou' }, chouette(cle === 'decroche' ? 'reflexion' : cle === 'regulier' ? 'clin' : 'debout', { taille: 64, porte: f.porte || {} })),
      h('div', {}, h('span', { class: 'pf-pastille' }, mot), h('p', {}, raison),
        h('small', {}, f.serie?.n ? `Série en cours : ${pluriel(f.serie.n, 'jour')} (record ${f.serie.record}).` : `Pas de série en cours${f.serie?.record ? ` (record ${pluriel(f.serie.record, 'jour')})` : ''}.`))),
    h('h3', {}, 'Ses huit dernières semaines'),
    h('div', { class: 'pf-cal', role: 'img', 'aria-label': `${f.jours.length} jours de révision` }, cases),
    h('div', { class: 'pf-cal-legende' }, h('span', {}, 'Moins'), [0, 1, 2, 3].map((n) => h('i', { class: `cal-case n${n}` })), h('span', {}, 'Plus')),
    h('h3', {}, 'Son entrée dans l’appli'),
    h('ol', { class: 'pf-etapes' }, etapes.map(([nom, d]) => h('li', { class: d ? 'fait' : '' }, h('i'), h('b', {}, nom), h('small', {}, d ? dateCourte(d) : 'pas encore')))),
    h('h3', {}, 'Ses séances'),
    h('div', { class: 'pf-tuiles' },
      tuile(fmt(f.seances.debut), 'commencées'), tuile(fmt(f.seances.fin), 'finies'),
      tuile(f.seances.duree ? `${Math.round(f.seances.duree / 60)} min` : '–', 'en moyenne'), tuile(f.seances.score != null ? `${f.seances.score} %` : '–', 'de réussite')),
    f.abandons.length ? h('ul', { class: 'pf-abandons' }, f.abandons.slice(0, 4).map((x) => h('li', {}, h('b', {}, nomJeu(x.epreuve)), ` : abandon à l’épreuve ${x.i}, ${pluriel(x.n, 'fois', 'fois')}, après ${x.duree ?? '?'} s`))) : h('p', { class: 'aide-claire' }, 'Aucun abandon.'),
    f.jeux.length ? h('h3', {}, 'Ses jeux') : null,
    h('ul', { class: 'pf-jeux' }, f.jeux.slice(0, 8).map((x) => h('li', {}, h('span', {}, nomJeu(x.jeu)), h('span', { class: 'pf-barre' }, h('i', { class: x.score >= 75 ? 'bon' : x.score < 50 ? 'faible' : '', style: `width:${x.score}%` })), h('small', {}, `${x.score} %`)))),
    h('h3', {}, 'Ses heures de révision'),
    h('div', { class: 'pf-heures', role: 'img', 'aria-label': 'Séances par heure' }, f.heures.map((n, k) => h('i', { style: `height:${Math.max(4, (n / maxH) * 100)}%`, class: n ? 'plein' : '', title: `${k} h : ${n}` }))),
    h('div', { class: 'pf-heures-axe' }, ['0 h', '6 h', '12 h', '18 h', '23 h'].map((x) => h('span', {}, x))),
    f.matieres.length ? h('h3', {}, 'Ses matières') : null,
    h('ul', { class: 'pf-matieres' }, f.matieres.map((m) => h('li', {},
      h('div', {}, h('b', {}, m.nom), h('small', {}, `${fmt(m.xp)} points, ${m.acquis} acquis sur ${m.vues} fiches vues`)),
      h('span', { class: 'pf-mini-tour', 'aria-label': `${m.gagnees} chambres gagnées sur ${m.ouvertes} ouvertes` },
        Array.from({ length: Math.max(m.ouvertes, m.gagnees) }, (_, k) => h('i', { class: k < m.parfaites ? 'parfaite' : k < m.gagnees ? 'gagnee' : 'ouverte' })))))),
    h('h3', {}, 'Son appareil'),
    h('p', { class: 'pf-puces' }, [app.os === 'iOS' ? 'iPhone' : app.os || 'Appareil inconnu', app.installee ? 'appli installée' : 'dans le navigateur', f.notifications ? 'notifications activées' : 'sans notifications'].map((x) => h('span', {}, x))),
    h('h3', {}, 'Avec les autres'),
    h('p', { class: 'pf-puces' }, [pluriel(s.amis || 0, 'ami'), `${pluriel(s.defis_envoyes || 0, 'défi')} envoyé${(s.defis_envoyes || 0) > 1 ? 's' : ''}`, `${pluriel(s.defis_recus || 0, 'défi')} reçu${(s.defis_recus || 0) > 1 ? 's' : ''}`, `${s.defis_gagnes || 0} gagné${(s.defis_gagnes || 0) > 1 ? 's' : ''}`, pluriel(s.cadeaux_recus || 0, 'cadeau', 'cadeaux')].map((x) => h('span', {}, x))),
    f.suivi_depuis ? h('p', { class: 'aide-claire pf-note' }, `Le détail des séances est suivi depuis le ${new Date(f.suivi_depuis).toLocaleDateString('fr-FR', { day: 'numeric', month: 'long' })} ; le total de séances du compte peut être plus élevé.`) : null);
}

function ficheCompte(c) {
  const moi = c.id === etat.compte?.id;
  const montant = h('input', { class: 'code', type: 'number', inputmode: 'numeric', min: 1, max: 100000, placeholder: 'Nombre de jetons', 'aria-label': 'Nombre de jetons' });
  const motif = h('input', { class: 'code', maxlength: 200, placeholder: 'Motif (facultatif)', 'aria-label': 'Motif' });
  const jetons = (signe) => async () => {
    const n = Math.round(+montant.value);
    if (!(n > 0)) return toast('Indique un nombre de jetons.');
    try { await adminJetons(c.id, signe * n, motif.value.trim()); voile.remove(); toast(signe > 0 ? `${monnaie(n)} envoyés à ${c.pseudo || c.email}.` : `${monnaie(n)} retirés à ${c.pseudo || c.email}.`); ecranAdmin(); } catch { toast('Opération refusée.'); }
  };
  const statut = moi ? null : h('div', { class: 'bascule' }, ['testeur', 'paye', 'aucun'].map((v) => h('button', { class: c.acces === v ? 'actif' : '', 'aria-pressed': String(c.acces === v), onClick: async () => {
    if (c.acces === v) return;
    try {
      await adminStatut(c.id, v);
      if (v === 'testeur' && c.acces === 'aucun') adminNotifier([c.id], 'place_testeur').catch(() => {});
      voile.remove();
      toast(`${c.pseudo || c.email} : ${NOMS_STATUT[v].toLowerCase()}${v === 'testeur' && c.acces === 'aucun' ? ' (prévenu)' : ''}.`);
      ecranAdmin();
    } catch { toast('Changement refusé.'); }
  } }, NOMS_STATUT[v])));
  const zoneFiche = h('div', { class: 'pf-zone' }, h('p', { class: 'aide-claire' }, 'Chargement du parcours…'));
  adminFicheParcours(c.id).then((f) => zoneFiche.replaceChildren(blocParcours(f, c))).catch(() => zoneFiche.replaceChildren(h('p', { class: 'aide-claire' }, 'Parcours indisponible.')));
  const voile = h('div', { class: 'voile', onClick: (e) => { if (e.target === voile) voile.remove(); } }, h('div', { class: 'boite admin-fiche', role: 'dialog', 'aria-label': `Compte de ${c.pseudo || c.email}` },
    h('h2', {}, c.pseudo || c.email), h('p', { class: 'aide-claire' }, c.email),
    h('p', { class: 'aide-claire' }, `Inscrit ${quand(c.cree_le)}. Dernière copie de progression : ${quand(c.maj)}.${c.equipe ? ` Équipe ${c.equipe}.` : ''}`),
    zoneFiche,
    h('h3', {}, 'Jetons'),
    h('p', { class: 'aide-claire' }, `${fmt(c.jetons ?? 0)} à la dernière copie. Le changement s’applique à sa prochaine ouverture de l’appli, sans descendre sous zéro.`),
    montant, motif,
    h('div', { class: 'admin-duo' }, h('button', { class: 'bouton-or', onClick: jetons(1) }, 'Ajouter'), h('button', { class: 'bouton-fantome', onClick: jetons(-1) }, 'Retirer')),
    h('h3', {}, 'Statut'),
    moi ? h('p', { class: 'aide-claire' }, 'Ton compte reste administrateur.') : statut,
    h('h3', {}, 'Ses derniers gestes'),
    (() => { const zoneP = h('div', { class: 'parcours' }, h('button', { class: 'bouton-fantome', onClick: async () => {
      zoneP.replaceChildren(h('p', { class: 'aide-claire' }, 'Chargement…'));
      try { const ev = await adminParcours(c.id); zoneP.replaceChildren(ev.length ? h('ol', { class: 'parcours-liste' }, ev.slice(0, 60).map(ligneParcours)) : h('p', { class: 'aide-claire' }, 'Rien depuis la mise en place du suivi.')); } catch { zoneP.replaceChildren(h('p', { class: 'aide-claire' }, 'Parcours indisponible.')); }
    } }, 'Voir le fil')); return zoneP; })(),
    h('div', { class: 'boite-actions' }, h('button', { class: 'bouton-lien', onClick: () => voile.remove() }, 'Fermer'))));
  document.body.append(voile);
}

function confirmerDeconnexion() {
  const voile = h('div', { class: 'voile', onClick: (e) => { if (e.target === voile) voile.remove(); } }, h('div', { class: 'boite', role: 'dialog', 'aria-label': 'Se déconnecter' },
    h('p', {}, 'Ta progression est copiée sur ton compte puis effacée de ce téléphone. Tu la retrouves en te reconnectant.'),
    h('div', { class: 'boite-actions' },
      h('button', { class: 'bouton-or', onClick: async () => { voile.remove(); await seDeconnecter(); } }, 'Se déconnecter'),
      h('button', { class: 'bouton-lien', onClick: () => voile.remove() }, 'Annuler'))));
  document.body.append(voile);
}
// Hors ligne, la dernière séance n'a pas pu partir : on prévient avant d'effacer le téléphone.
async function seDeconnecter(force = false) {
  const ok = await envoyerProgression();
  if (!force && !ok && (etat.modifie || 0) > (etat.compte?.sync || 0)) {
    const voile = h('div', { class: 'voile' }, h('div', { class: 'boite', role: 'dialog', 'aria-label': 'Séance non sauvegardée' },
      h('h2', {}, 'Ta dernière séance n’est pas encore sauvegardée'),
      h('p', {}, 'Te déconnecter maintenant l’effacera de ce téléphone. Reconnecte-toi à internet pour la garder.'),
      h('div', { class: 'boite-actions' },
        h('button', { class: 'bouton-or', onClick: () => voile.remove() }, 'Rester connecté'),
        h('button', { class: 'bouton-lien', onClick: async () => { voile.remove(); await seDeconnecter(true); } }, 'Me déconnecter quand même'))));
    document.body.append(voile);
    return;
  }
  await deconnexion(); remplacerEtat({}); sauverMaintenant(); location.reload();
}

// CONNEXION ---------------------------------------------------------------------------
const EMAIL_ACTIF = true;
function ecranConnexion(erreur) {
  afficherOnglets(false);
  const email = h('input', { class: 'code', type: 'email', inputmode: 'email', autocomplete: 'email', placeholder: 'ton.adresse@email.fr', 'aria-label': 'Adresse email' });
  const code = h('input', { class: 'code', inputmode: 'numeric', autocomplete: 'one-time-code', placeholder: 'Code reçu par email', 'aria-label': 'Code reçu par email', maxlength: 10 });
  const etape2 = h('div', { class: 'connexion-code', hidden: true }, h('p', { class: 'aide-claire' }, 'Regarde tes emails, y compris les indésirables.'), code,
    h('button', { class: 'bouton-or', onClick: async (e) => {
      if (code.value.replace(/\s/g, '').length < 6) return toast('Tape le code reçu.');
      const bouton = e.currentTarget; bouton.disabled = true;
      try { await verifierCode(email.value, code.value); suivre('connexion', { via: 'email' }); location.reload(); } catch (err) { toast(err.message); bouton.disabled = false; }
    } }, 'Valider le code'));
  const envoyer = h('button', { class: 'bouton-fantome', onClick: async () => {
    if (!/^\S+@\S+\.\S+$/.test(email.value.trim())) return toast('Adresse email incomplète.');
    envoyer.disabled = true;
    try { await envoyerCode(email.value); etape2.hidden = false; code.focus(); toast('Code envoyé.'); } catch (err) { toast(err.message); } finally { envoyer.disabled = false; }
  } }, 'Recevoir un code par email');
  suivre('connexion_vue', { installee: estInstallee() });
  racine.replaceChildren(h('main', { class: 'connexion' },
    chouette('clin', { taille: 170, tenue: false }),
    h('h1', {}, 'Gdroit'),
    h('p', { class: 'connexion-sous' }, 'Ton cours de droit en épreuves de cinq minutes, chaque jour.'),
    h('ul', { class: 'connexion-gains' },
      h('li', {}, 'Ta progression sur tous tes appareils'),
      h('li', {}, 'Ta série du jour et tes chambres gagnées'),
      h('li', {}, 'Tes amis et leurs défis')),
    erreur ? h('p', { class: 'connexion-erreur', role: 'alert' }, erreur) : null,
    h('button', { class: 'bouton-or connexion-google', onClick: () => { if (navigator.onLine === false) return toast('Il faut du réseau pour se connecter.'); connexionGoogle(); } }, logoG(), 'Continuer avec Google'),
    // Le code par email part par Resend, depuis connexion@gdroit.eu.
    EMAIL_ACTIF || new URLSearchParams(location.search).has('email') ? [h('p', { class: 'connexion-ou' }, 'ou'), email, envoyer, etape2] : null,
    // Qui n'a encore rien essayé peut jouer une épreuve avant de créer un compte.
    !decouverteFaite() ? h('button', { class: 'bouton-lien connexion-essai', onClick: () => { suivre('decouverte_suite', { choix: 'essai_connexion' }); location.assign(`${location.pathname}?visiteur`); } }, 'Essayer une épreuve sans compte') : null,
    h('p', { class: 'aide-claire connexion-note' }, etat.stats.seances ? 'La progression déjà sur ce téléphone sera rattachée à ton compte.' : 'Gratuit. Le compte se crée à la première connexion.'),
    liensLegaux()));
}
function logoG() {
  const s = document.createElementNS('http://www.w3.org/2000/svg', 'svg');
  s.setAttribute('viewBox', '0 0 48 48'); s.setAttribute('width', '22'); s.setAttribute('height', '22'); s.setAttribute('aria-hidden', 'true');
  s.innerHTML = '<path fill="#EA4335" d="M24 9.5c3.5 0 6.6 1.2 9.1 3.6l6.8-6.8C35.8 2.4 30.3 0 24 0 14.6 0 6.6 5.4 2.7 13.3l7.9 6.2C12.5 13.6 17.8 9.5 24 9.5z"/><path fill="#4285F4" d="M46.1 24.6c0-1.6-.1-3.1-.4-4.6H24v9h12.4c-.5 2.9-2.2 5.3-4.6 6.9l7.4 5.8c4.3-4 6.9-9.9 6.9-17.1z"/><path fill="#FBBC05" d="M10.6 28.5c-.5-1.4-.8-2.9-.8-4.5s.3-3.1.8-4.5l-7.9-6.2C1 16.6 0 20.2 0 24s1 7.4 2.7 10.7l7.9-6.2z"/><path fill="#34A853" d="M24 48c6.5 0 11.9-2.1 15.9-5.8l-7.4-5.8c-2.1 1.4-4.8 2.2-8.5 2.2-6.2 0-11.5-4.1-13.4-9.8l-7.9 6.2C6.6 42.6 14.6 48 24 48z"/>';
  return s;
}

// Au démarrage, un compte connecté récupère sa progression avant d'ouvrir le Palais.
definirNommeur((id) => { const a = ix?.parId?.get(id); return a ? (a.article ? a.nom : a.court || a.nom) : null; });
async function ouvrirCompte(params) {
  const requis = Boolean(SUPABASE_URL) && !(modeTest() && !params.has('compte'));
  if (!requis) return true;
  let erreur = null;
  try { if (await retourConnexion()) suivre('connexion', { via: 'google' }); } catch (e) { erreur = e.message; }
  if (!connecte()) {
    if (estVisiteur()) return true;
    ecranConnexion(erreur);
    return false;
  }
  if (navigator.onLine === false) return true;
  racine.replaceChildren(h('div', { class: 'attente' }, chouette('pause', { taille: 210, tenue: false }), h('p', {}, 'Ta progression arrive')));
  const delai = { depasse: false };
  try {
    await completerUtilisateur();
    const r = await Promise.race([synchroniser(delai), new Promise((ok) => setTimeout(() => { delai.depasse = true; ok('delai'); }, 6000))]);
    if (r === 'en-ligne') setTimeout(() => toast('Progression de ton compte récupérée.'), 600);
    else if (r === 'fusion') setTimeout(() => toast('Progression de tes appareils réunie.'), 600);
    await Promise.race([lireProfil(), new Promise((ok) => setTimeout(ok, 4000))]).catch(() => {});
  } catch (e) {
    if (!connecte()) { ecranConnexion(e.message); return false; }
  }
  if (etat.compte?.acces === 'aucun') { ecranPlacesPrises(); return false; }
  return true;
}

// Au-delà des places de test, le compte existe mais l'appli reste fermée.
function ecranPlacesPrises() {
  afficherOnglets(false);
  const conteneurAlerte = h('div', { class: 'places-alerte' });
  etatRappel().then((r) => {
    if (r === 'indisponible') {
      conteneurAlerte.replaceChildren(h('p', { class: 'aide-claire' }, estInstallee() ? 'Ce téléphone ne reçoit pas les notifications.' : 'Pour être prévenu quand une place s’ouvre, ajoute Gdroit à ton écran d’accueil, puis reviens ici.'));
    } else if (r === 'refuse') {
      conteneurAlerte.replaceChildren(h('p', { class: 'aide-claire' }, 'Les notifications sont refusées pour Gdroit. Active-les dans les réglages du téléphone pour être prévenu.'));
    } else if (r === 'actif') {
      conteneurAlerte.replaceChildren(h('p', { class: 'aide-claire' }, 'Tu seras prévenu par notification dès qu’une place s’ouvre.'));
    } else {
      conteneurAlerte.replaceChildren(h('button', { class: 'bouton-fantome', onClick: async () => {
        try {
          await activerRappel();
          const s = await abonnementActuel();
          if (s) await inscrireAppareil(s);
          toast('C’est noté : tu seras prévenu dès qu’une place s’ouvre.');
          conteneurAlerte.replaceChildren(h('p', { class: 'aide-claire' }, 'Tu seras prévenu par notification dès qu’une place s’ouvre.'));
        } catch (err) {
          toast(err.message || 'Notifications refusées.');
        }
      } }, 'Me prévenir dès qu’une place se libère'));
    }
  }).catch(() => {});

  racine.replaceChildren(h('main', { class: 'connexion' },
    chouette('pause', { taille: 170, tenue: false }),
    h('h1', {}, 'Les places de test sont prises'),
    h('p', { class: 'connexion-sous' }, 'Gdroit est en test fermé, et les places sont toutes occupées. Ton compte est bien créé : tu pourras entrer dès l’ouverture.'),
    h('p', { class: 'aide-claire' }, `Connecté : ${etat.compte?.email || 'ton compte'}.`),
    conteneurAlerte,
    h('button', { class: 'bouton-fantome', onClick: () => location.reload() }, 'Réessayer'),
    h('button', { class: 'bouton-lien', onClick: async () => { await deconnexion(); remplacerEtat({}); sauverMaintenant(); location.reload(); } }, 'Se déconnecter')));
}

// Après deux jours sans séance, Lexou boude un instant, puis saute de joie.
function retourDeLexou() {
  const dernier = etat.serie?.dernier; if (!dernier || document.querySelector('.voile')) return;
  const absent = jour() - dernier; if (absent < 2) return;
  const figure = h('div', { class: 'retour-lexou-figure' }, chouette('pause', { taille: 150, tenue: false }));
  const texte = h('p', {}, absent >= 7 ? `${pluriel(absent, 'jour')} sans toi. Lexou avait commencé une lettre très triste.` : `${pluriel(absent, 'jour')} sans toi. Lexou faisait semblant que ça allait.`);
  const voile = h('div', { class: 'voile', onClick: (e) => { if (e.target === voile) voile.remove(); } }, h('div', { class: 'boite retour-lexou', role: 'dialog', 'aria-label': 'Lexou' }, figure, texte,
    h('div', { class: 'boite-actions' }, h('button', { class: 'bouton-or', onClick: () => voile.remove() }, 'Je suis là'))));
  document.body.append(voile);
  setTimeout(() => { figure.replaceChildren(chouette('clin', { taille: 150, tenue: false })); figure.classList.add('saute'); texte.textContent = 'Il te pardonne. Allez, une séance ?'; son('parfait'); }, 1600);
}

// PRISE EN MAIN : quatre écrans courts au premier lancement, puis une bulle à la découverte de chaque exercice.
// En mode test, les guides restent muets, sauf demande expresse (?guide).
const guidesMuets = () => { const p = new URLSearchParams(location.search); return modeTest() && !p.has('guide'); };
const PRISE_EN_MAIN = [
  ['clin', 'Bienvenue sur Gdroit', 'Gdroit complète ton cours, sans pression. Un peu chaque jour suffit : cinq minutes, une séance, et c’est gagné.'],
  ['tribune', 'Le Palais', 'Le Défi du jour pose ton sceau et fait grandir ta série. Vers l’examen et Le rôle sont là quand tu veux plus.'],
  ['echelle', 'Les chambres', 'Une chambre par partie du cours. L’audience d’une chambre ouvre la suivante.'],
  ['lunettes', 'Les fiches', 'Chaque arrêt monte de palier quand tu le réussis sur plusieurs jours. Les termes soulignés en pointillé s’expliquent d’un toucher.'],
];
function priseEnMain(depuisProfil = false) {
  if (!depuisProfil && guidesMuets()) return accueilTesteur();
  let i = 0;
  const contenu = h('div', { class: 'boite prise-en-main', role: 'dialog', 'aria-label': 'Prise en main' });
  const voile = h('div', { class: 'voile' }, contenu);
  const fermer = (jouer = false) => { voile.remove(); etat.reglages.priseEnMain = true; sauver(); if (!depuisProfil && !jouer) setTimeout(accueilTesteur, 300); };
  const premiereFois = !depuisProfil && decouverteDue() && document.querySelector('.tribune');
  const rendre = () => {
    const [pose, titre, texte] = PRISE_EN_MAIN[i];
    const dernier = i === PRISE_EN_MAIN.length - 1;
    contenu.replaceChildren(chouette(pose, { taille: 130, tenue: false }), h('h2', {}, titre), h('p', {}, texte),
      h('div', { class: 'pips-prise', 'aria-label': `Écran ${i + 1} sur ${PRISE_EN_MAIN.length}` }, PRISE_EN_MAIN.map((_, k) => h('i', { class: k === i ? 'actif' : '' }))),
      h('div', { class: 'boite-actions' },
        premiereFois ? h('button', { class: 'bouton-or', 'data-essayer': '', onClick: () => { fermer(true); lancerDecouverte(0); } }, 'Essayer : une minute') : null,
        dernier ? (premiereFois ? null : h('button', { class: 'bouton-or', onClick: () => { fermer(); if (!depuisProfil && document.querySelector('.tribune')) lancerDefi(); } }, depuisProfil ? 'Terminer' : 'Faire mon premier défi'))
          : h('button', { class: premiereFois ? 'bouton-fantome' : 'bouton-or', onClick: () => { i++; son('tap'); rendre(); } }, premiereFois && i === 0 ? 'Visite rapide' : 'Suivant'),
        h('button', { class: 'bouton-lien', onClick: () => fermer() }, dernier ? 'Plus tard' : 'Passer')));
  };
  rendre(); document.body.append(voile);
}
const BULLES = {
  paires: 'Touche un élément, puis celui qui va avec. Contre la montre.',
  puzzle: 'Remets chaque bloc de la fiche à sa place, puis trouve le problème de droit.',
  juge: 'Lis l’affaire, tranche, puis choisis ta motivation.',
  plan: 'Choisis le meilleur plan, puis dis ce qui cloche dans les autres.',
  architecte: 'Construis le plan en plaçant les titres, puis range les arrêts dans les bonnes parties.',
  cas: 'Suis la méthode étape par étape : qualification, règle, application, solution.',
  qualif: 'Relie chaque situation à sa qualification.',
  remede: 'Choisis la sanction, puis son fondement.',
  frise: 'Les années sont posées : place chaque décision à sa date. Touche deux décisions pour les échanger.',
  flash: 'Écris l’apport de mémoire, puis compare au corrigé et note-toi honnêtement.',
  plaide: 'Réponds sans choix proposés, puis compare au corrigé.',
  trous: 'Touche les mots dans l’ordre des trous.',
  express: 'Trouve la phrase qui porte une partie, puis le bon plan.',
  syllogisme: 'Pose la règle, les faits, puis la conclusion. Attention : chaque case a son leurre.',
  tri: 'Fais glisser la carte vers le bon bord, ou touche le bord.',
  rangement: 'Touche la colonne où ranger la pièce, avant qu’elle touche le sol.',
  memory: 'Retourne deux cartes : si elles vont ensemble, elles restent. Retiens bien les autres.',
  nuancier: 'Fais glisser chaque État vers sa nuance, de l’unitaire à la confédération.',
  casnu: 'Le cas sans les étapes nommées : à toi de savoir où tu en es. Le corrigé vient à la fin.',
  appel: 'Tes erreurs reviennent sous une autre forme. Gagne l’appel pour les sortir du carnet.',
};
function bulleExercice(type) {
  const vus = etat.reglages.bullesVues || (etat.reglages.bullesVues = {});
  if (guidesMuets() || !BULLES[type] || vus[type] || !document.querySelector('.scene')) return;
  vus[type] = true; sauver();
  const b = h('div', { class: 'bulle-exercice', role: 'status' }, chouette('clin', { taille: 56, tenue: false }), h('p', {}, BULLES[type]), h('button', { class: 'bouton-lien', onClick: () => b.remove() }, 'Compris'));
  document.body.append(b);
  setTimeout(() => b.remove(), 9000);
}

// Le mot d'accueil des testeurs, une seule fois.
function accueilTesteur() {
  if (etat.compte?.acces !== 'testeur' || etat.reglages.accueilTesteur) { demanderNotifs(); return; }
  etat.reglages.accueilTesteur = true; sauver();
  const voile = h('div', { class: 'voile' }, h('div', { class: 'boite accueil-testeur', role: 'dialog', 'aria-label': 'Bienvenue, testeur' },
    chouette('clin', { taille: 120, tenue: false }),
    h('h2', {}, 'Tu es testeur'),
    h('p', {}, 'Tu fais partie des premiers testeurs de Gdroit. Le but, c’est d’abord de t’amuser en révisant.'),
    h('p', {}, 'Mais tu as aussi un rôle : repérer ce qui cloche. Une erreur de droit, un écran confus, un bouton qui ne marche pas, une idée : touche « Faire un retour », dans ton profil ou en fin de séance. C’est lu par le créateur de l’appli.'),
    h('div', { class: 'boite-actions' }, h('button', { class: 'bouton-or', onClick: () => { voile.remove(); setTimeout(demanderNotifs, 400); } }, 'C’est parti'))));
  document.body.append(voile);
}

// Une fois par téléphone (et une fois pour les comptes déjà là à cette mise à jour) : proposer les notifications.
// Sur iPhone, la demande d'autorisation doit suivre un toucher : d'où la fenêtre et son bouton.
const DEMANDE_NOTIFS = 1;
async function demanderNotifs() {
  if (!connecte() || modeTest()) return;
  if ((etat.reglages.demandeNotifs || 0) >= DEMANDE_NOTIFS) return;
  if (document.querySelector('.voile')) { setTimeout(demanderNotifs, 1500); return; }
  const r = await etatRappel().catch(() => 'indisponible');
  if (r !== 'inactif') return;
  etat.reglages.demandeNotifs = DEMANDE_NOTIFS; sauver();
  const voile = h('div', { class: 'voile' }, h('div', { class: 'boite demande-notifs', role: 'dialog', 'aria-label': 'Activer les notifications' },
    chouette('lunettes', { taille: 110, tenue: false }),
    h('h2', {}, 'Ne rate rien'),
    h('p', {}, 'Gdroit te prévient quand un ami te défie, quand une nouvelle version arrive, ou quand une place de test s’ouvre.'),
    h('p', { class: 'aide-claire' }, 'Le rappel de révision reste éteint : tu l’allumes dans ton profil si tu le veux.'),
    h('div', { class: 'boite-actions' },
      h('button', { class: 'bouton-or', onClick: async (e) => {
        e.currentTarget.disabled = true;
        try { await activerRappel(); const ab = await abonnementActuel(); if (!ab) throw new Error('Notifications refusées.'); await inscrireAppareil(ab); toast('Notifications activées.'); } catch (err) { toast(err.message || 'Notifications refusées.'); }
        voile.remove();
      } }, 'Activer les notifications'),
      h('button', { class: 'bouton-lien', onClick: () => voile.remove() }, 'Plus tard'))));
  document.body.append(voile);
}

// Faire un retour : erreur de droit, interface, bug, idée.
const GENRES_RETOUR = [['droit', 'Erreur de droit'], ['interface', 'Interface'], ['bug', 'Bug'], ['idee', 'Idée'], ['autre', 'Autre']];
function faireRetour(ecran) {
  let genre = null;
  const texte = h('textarea', { class: 'code retour-texte', rows: 5, maxlength: 3000, placeholder: 'Ce que tu as vu, où, et ce qui serait mieux.', 'aria-label': 'Ton retour' });
  const puces = h('div', { class: 'puces-retour', role: 'radiogroup', 'aria-label': 'Type de retour' }, GENRES_RETOUR.map(([v, nom]) => h('button', { class: 'puce', role: 'radio', 'aria-checked': 'false', 'data-genre': v, onClick: (e) => {
    genre = v; puces.querySelectorAll('.puce').forEach((b) => b.setAttribute('aria-checked', String(b === e.currentTarget)));
  } }, nom)));
  const voile = h('div', { class: 'voile', onClick: (e) => { if (e.target === voile) voile.remove(); } }, h('div', { class: 'boite admin-fiche', role: 'dialog', 'aria-label': 'Faire un retour' },
    h('h2', {}, 'Faire un retour'),
    h('p', { class: 'aide-claire' }, 'Lu par le créateur de Gdroit. L’écran où tu es est joint automatiquement.'),
    puces, texte,
    h('div', { class: 'boite-actions' },
      h('button', { class: 'bouton-or', onClick: async (e) => {
        if (!genre) return toast('Choisis le type de retour.');
        if (texte.value.trim().length < 3) return toast('Écris ton retour.');
        const b = e.currentTarget; b.disabled = true;
        try { await envoyerRetour(genre, texte.value.trim(), ecran); voile.remove(); toast('Merci, ton retour est envoyé.'); } catch { b.disabled = false; toast('Pas de connexion. Réessaie.'); }
      } }, 'Envoyer'),
      h('button', { class: 'bouton-lien', onClick: () => voile.remove() }, 'Annuler'))));
  document.body.append(voile); texte.focus();
}

// L'installation sur l'écran d'accueil, expliquée pour le navigateur qu'on a dans la main.
// Android (Chrome, Edge, Samsung) propose sa propre fenêtre : un bouton suffit quand elle est prête.
let invitationAndroid = null;
addEventListener('beforeinstallprompt', (e) => { e.preventDefault(); invitationAndroid = e; document.querySelectorAll('.installer-direct').forEach((b) => { b.hidden = false; }); });
addEventListener('appinstalled', () => { invitationAndroid = null; suivre('installer_clic', { fait: true }); });
function telephone() { const c = contexte(); return c.ios || c.android; }
function copierLien() {
  const lien = location.origin + location.pathname;
  (navigator.clipboard?.writeText(lien) || Promise.reject()).then(() => toast('Lien copié.'), () => toast(lien));
}
function guideInstallation() {
  const c = contexte();
  suivre('installer_vu', { os: c.os, nav: c.nav });
  const etapes = (illustre, ...l) => h('ol', { class: 'guide', 'data-guide': `${c.os}-${c.nav}` },
    l.map((x, i) => h('li', {}, illustre ? illustrationInstall(c.ios ? 'ios' : 'android', i + 1) : null, x)));
  const icone = 'Ouvre Gdroit depuis sa nouvelle icône, sur l’écran d’accueil.';
  if (c.inapp) {
    return h('div', { class: 'guide-bloc' },
      h('p', {}, c.ios ? 'Tu es dans le navigateur d’une autre appli : l’installation n’y marche pas. Ouvre d’abord Gdroit dans Safari.' : 'Tu es dans le navigateur d’une autre appli : l’installation n’y marche pas. Ouvre d’abord Gdroit dans Chrome.'),
      etapes(false, c.ios ? 'Touche les trois points ou l’icône de boussole, puis « Ouvrir dans Safari ». Sinon, copie le lien et colle-le dans Safari.' : 'Touche les trois points, puis « Ouvrir dans Chrome ». Sinon, copie le lien et colle-le dans Chrome.', 'Suis ensuite les étapes qui s’affichent.'),
      h('button', { class: 'bouton-fantome', onClick: copierLien }, 'Copier le lien'));
  }
  if (c.ios && c.nav === 'Chrome') {
    return etapes(true, 'Dans Chrome, touche le bouton Partager, à droite de la barre d’adresse (un carré avec une flèche vers le haut). S’il n’y est pas, touche « ⋯ » en bas, puis Partager.',
      'Fais défiler et choisis « Sur l’écran d’accueil », puis Ajouter.', icone);
  }
  if (c.ios && c.nav !== 'Safari') {
    return h('div', { class: 'guide-bloc' }, h('p', {}, 'Le plus simple : ouvre ce lien dans Safari, puis suis les étapes.'),
      etapes(false, 'Copie le lien, ouvre Safari et colle-le dans la barre d’adresse.', 'Touche le bouton Partager (un carré avec une flèche), puis « Sur l’écran d’accueil ».', icone),
      h('button', { class: 'bouton-fantome', onClick: copierLien }, 'Copier le lien'));
  }
  if (c.ios) {
    return etapes(true, 'Dans Safari, touche le bouton Partager (un carré avec une flèche vers le haut). S’il n’est pas visible, touche d’abord « ⋯ ».',
      'Fais défiler et choisis « Sur l’écran d’accueil », puis Ajouter.', icone);
  }
  const direct = h('button', { class: 'bouton-or installer-direct', hidden: !invitationAndroid, onClick: async () => {
    if (!invitationAndroid) return;
    suivre('installer_clic', { os: c.os, nav: c.nav });
    invitationAndroid.prompt();
    const r = await invitationAndroid.userChoice.catch(() => null);
    if (r?.outcome === 'accepted') toast('Gdroit est sur ton écran d’accueil.');
    invitationAndroid = null; direct.hidden = true;
  } }, 'Installer Gdroit');
  const manuel = c.nav === 'Samsung'
    ? etapes(false, 'Touche le menu (trois traits) en bas à droite.', 'Choisis « Ajouter la page à », puis « Écran d’accueil ».', icone)
    : c.nav === 'Firefox'
      ? etapes(false, 'Touche les trois points, puis « Installer » ou « Ajouter à l’écran d’accueil ».', icone)
      : etapes(true, `Dans ${c.nav === 'Edge' ? 'Edge' : 'Chrome'}, touche les trois points en haut à droite.`, 'Choisis « Ajouter à l’écran d’accueil » ou « Installer l’application », puis Installer.', icone);
  return h('div', { class: 'guide-bloc' }, direct, manuel);
}

// DÉMARRAGE --------------------------------------------------------------------------
function bandeauMiseAJour(reg) {
  if (document.querySelector('.maj')) return;
  document.body.append(h('button', { class: 'maj', onClick: () => { reg.waiting?.postMessage('activer'); } }, 'Nouvelle version disponible : recharger'));
}

// Un téléphone qui peine garde la fluidité : les effets d'ambiance s'arrêtent d'eux-mêmes.
function surveillerFluidite() {
  if (!effets()) return;
  const t0 = performance.now(); let n = 0;
  requestAnimationFrame(function pas(t) {
    n++;
    if (t - t0 < 1600) { requestAnimationFrame(pas); return; }
    if (!document.hidden && n / ((t - t0) / 1000) < 34 && document.documentElement.dataset.effets === 'oui') document.documentElement.dataset.effets = 'leger';
  });
}

async function demarrer() {
  const params = new URLSearchParams(location.search);
  if (modeTest()) document.documentElement.dataset.test = 'oui';
  { const c = contexte(); suivre('ouverture', { os: c.os, nav: c.nav, installee: estInstallee(), connecte: connecte(), largeur: innerWidth }); }
  // Un lien d'invitation survit à la connexion : le code attend dans le téléphone.
  if (params.get('ami')) { try { localStorage.setItem('gdroit-ami', params.get('ami')); } catch { /* rien */ } history.replaceState(null, '', location.pathname); }
  // Une ouverture lente : la chouette patiente, montre en main.
  const attente = setTimeout(() => racine.replaceChildren(h('div', { class: 'attente' }, chouette('pause', { taille: 210, tenue: false }), h('p', {}, 'Le Palais ouvre ses portes'))), 700);
  if (params.has('decalage')) fixerDecalage(+params.get('decalage'));
  const [admin, admin2, oblig2, oblig1, intro, intro2, constit, formulesData] = await Promise.all([fetch('content.json').then((r) => r.json()), fetch('admin2.json').then((r) => r.json()), fetch('oblig.json').then((r) => r.json()), fetch('oblig1.json').then((r) => r.json()), fetch('intro.json').then((r) => r.json()), fetch('intro2.json').then((r) => r.json()), fetch('constit.json').then((r) => r.json()), fetch('formules.json').then((r) => r.json()), charger().then(chargerImages)]);
  FORMULES = formulesData;
  clearTimeout(attente);
  if (estInstallee() && !etat.reglages?.installeCompte) {
    suivre('installer_clic', { fait: true, premiere: true });
    etat.reglages = etat.reglages || {};
    etat.reglages.installeCompte = true;
    sauver();
  }
  if (!(await ouvrirCompte(params))) { enregistrerServiceWorker(); return; }
  // Une ancienne sauvegarde connaît déjà le jour de la dernière séance.
  if (etat.chouette.seance === null) etat.chouette.seance = etat.serie.dernier;
  // ?equipe=1 : les tests ouvrent directement une équipe, sans passer par la question.
  if (params.has('equipe')) changerEquipe(+params.get('equipe'));
  PAR_EQUIPE[1] = oblig1; PAR_EQUIPE[2] = oblig2;
  // Les tests gardent l'administratif de l'équipe 1, sauf s'ils demandent une équipe.
  ADMIN_PAR_EQUIPE.brut = { 1: admin, 2: modeTest() && !params.has('equipe') ? admin : admin2 };
  INTRO_PAR_EQUIPE.brut = { 2: intro2, 3: intro };
  indexerAdmin(); indexerObligations(); indexerIntro(); CONTENUS.constit = indexer(constit, 2, FORMULES);
  if (modeTest() && !params.has('choix')) etat.matiere = ['oblig', 'intro', 'constit'].includes(params.get('matiere')) ? params.get('matiere') : etat.matiere;
  if (modeTest() && ['intro', 'constit'].includes(params.get('matiere'))) { etat.annee = 'L1'; etat.equipeL1 = +params.get('l1') || 3; indexerIntro(); }
  // Une matière qui n'est pas de l'année revient à la première de l'année.
  if (etat.annee && !matieresAnnee().some((m) => m.id === etat.matiere)) etat.matiere = matieresAnnee()[0].id;
  ix = CONTENUS[etat.matiere];
  appliquerTheme();
  appliquerSession();
  surveillerAudio();
  for (const ev of ['pointerdown', 'pointerup', 'touchend', 'click']) document.addEventListener(ev, reveillerAudio, { passive: true });
  const evenement = verifierSerie();
  // L'appli s'ouvre sur le choix de la matière. Les tests vont droit à la matière demandée.
  if (modeTest() && !params.has('visiteur') && !params.has('annee') && !etat.annee) etat.annee = 'L2';
  if (modeTest() && !params.has('visiteur') && !params.has('choix') && !params.has('annee')) aller('palais');
  else if (!etat.annee) ecranAnnee();
  else if (etat.annee === 'L1') accueilL1();
  else if (!etat.equipeChoisie && (!modeTest() || params.has('groupe'))) choisirEquipe();
  else matieres();
  if (rembourse) toast(`Anciennes tenues retirées : ${fmt(rembourse)} jetons remboursés.`);
  if (evenement?.type === 'sursis') toast(`${pluriel(evenement.n, 'sursis', 'sursis')} utilisé${evenement.n > 1 ? 's' : ''} : ta série est sauve.`);
  if (modeTest()) window.__app = { etat: () => etat, chouette, TENUES, reagir, resultats, get ix() { return ix; }, aller, ouvrirMatiere, matieres, lancerDefi, releverDefi, sauver, rendreSon, NOMS_SONS, appliquerTheme, guideInstallation, lancer, tirerRound, aRattraper, lancerRevisionJour, composerRevision, lancerFragile, zonesPartiel, roundsChambre, monClassement, cartePodium, lundi, jour, accueil, ficheCompte, coucou };
  setTimeout(surveillerFluidite, 1200);
  precharger();

  enregistrerServiceWorker();
  if (connecte()) {
    envoyerSignalements();
    compterNouvelles();
    setTimeout(() => (etat.reglages.priseEnMain ? accueilTesteur() : priseEnMain()), 900);
    setTimeout(retourDeLexou, 700);
    navigator.serviceWorker?.addEventListener('message', (e) => { if (e.data === 'amis') aller('amis'); });
    let invite = null; try { invite = localStorage.getItem('gdroit-ami'); localStorage.removeItem('gdroit-ami'); } catch { /* rien */ }
    if (invite) proposerAmi(invite);
    else if (params.has('amis')) aller('amis');
    window.addEventListener('online', () => { envoyerProgression(); envoyerSignalements(); });
    document.addEventListener('visibilitychange', () => { if (document.hidden) envoyerProgression(); else compterNouvelles(); });
    window.addEventListener('unhandledrejection', (e) => suivre('erreur', { m: String(e.reason?.message || e.reason).slice(0, 120) }));
    recevoirCadeauxCompte().then((n) => {
      if (!n) return;
      if (document.querySelector('.tribune')) accueil();
      else if (document.querySelector('.porte-oblig')) matieres();
      toast(n > 0 ? `${monnaie(n)} offerts, ils sont dans ta réserve.` : `${monnaie(-n)} retirés de ta réserve.`);
    });
  }
}

async function enregistrerServiceWorker() {
  if ('serviceWorker' in navigator) {
    try {
      const reg = await navigator.serviceWorker.register('sw.js');
      if (reg.waiting) bandeauMiseAJour(reg);
      reg.addEventListener('updatefound', () => {
        const n = reg.installing;
        n?.addEventListener('statechange', () => { if (n.state === 'installed' && navigator.serviceWorker.controller) bandeauMiseAJour(reg); });
      });
      let recharge = false;
      // Le téléphone garde son abonnement aux notifications à jour sur le compte.
      if (connecte()) abonnementActuel().then((s) => s && inscrireAppareil(s)).catch(() => {});
      navigator.serviceWorker.addEventListener('controllerchange', () => { if (!recharge && document.querySelector('.maj')) { recharge = true; location.reload(); } });
    } catch (e) { console.warn('Service worker indisponible', e); }
  }
}

demarrer().catch((e) => {
  console.error(e);
  racine.replaceChildren(h('main', { class: 'erreur' }, h('p', {}, 'L’appli n’a pas pu démarrer. Vérifie ta connexion pour la première ouverture, puis recharge.')));
});
