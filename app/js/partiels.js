// LES PARTIELS : l'étudiant donne sa date, l'appli répartit les chambres sur les jours qui restent.
// Facultatif : sans date, rien ne presse ; une matière sans partiel se retire d'un toucher.
// Ici, seulement le calcul. L'affichage est dans main.js.
import { etat, M, jour, sauver } from './state.js';
import { modeTest } from './ui.js';

// La période où l'accueil propose de donner sa date. Après, la carte s'en va d'elle-même.
export const PERIODE = { debut: '2027-01-02', fin: '2027-01-31' };
const MAX_CHAMBRES = 4;
const REPOS = 7; // une chambre revue il y a moins de 7 jours n'est plus à faire

const enJours = (iso) => Math.floor(Date.parse(`${iso}T00:00:00Z`) / 864e5);
export const enIso = (j) => new Date(j * 864e5).toISOString().slice(0, 10);

export const suiviPartiels = () => (etat.partiels ||= { dates: {}, sans: {} });
// En test, la carte ne sort que sur demande (?partiels), pour ne pas changer l'accueil des autres parcours.
export function periodeOuverte() {
  if (modeTest()) return new URLSearchParams(location.search).has('partiels');
  return jour() >= enJours(PERIODE.debut) && jour() <= enJours(PERIODE.fin);
}
export const datePartiel = (m = etat.matiere) => suiviPartiels().dates[m] || null;
export const joursAvant = (m = etat.matiere) => (datePartiel(m) ? enJours(datePartiel(m)) - jour() : null);
export function fixerDate(m, iso) {
  const s = suiviPartiels();
  if (iso) { s.dates[m] = iso; delete s.sans[m]; } else delete s.dates[m];
  M(m).programme = null; sauver();
}
export function sansPartiel(m) { const s = suiviPartiels(); s.sans[m] = true; delete s.dates[m]; M(m).programme = null; sauver(); }

// Une chambre est revue quand une séance entière s'y est terminée.
export function noterRevue(zone) { if (zone) (M().revues ||= {})[zone] = jour(); }
const revueLe = (z) => M().revues?.[z] ?? null;

// Le programme d'un jour : tiré une fois le matin, il ne bouge plus de la journée.
// Les chambres fragiles d'abord, puis celles jamais revues, les moins avancées en tête.
export function programme({ zones, part, fragiles }) {
  const j = jour(); const reste = joursAvant();
  if (reste === null || reste < 1) return [];
  const m = M();
  if (m.programme?.jour === j && m.programme.zones.every((z) => zones.includes(z))) return m.programme.zones;
  const aFaire = zones.filter((z) => revueLe(z) === null || j - revueLe(z) >= REPOS);
  const rang = (z) => { const i = fragiles.indexOf(z); return i < 0 ? 99 : i; };
  aFaire.sort((a, b) => rang(a) - rang(b) || part(a) - part(b) || a - b);
  const n = Math.max(1, Math.min(MAX_CHAMBRES, Math.ceil(aFaire.length / reste)));
  m.programme = { jour: j, zones: aFaire.slice(0, n) };
  sauver();
  return m.programme.zones;
}
export const faiteAujourdhui = (z) => revueLe(z) === jour();
export const suivanteDuProgramme = () => { const p = M().programme; return p?.jour === jour() ? p.zones.find((z) => !faiteAujourdhui(z)) ?? null : null; };
