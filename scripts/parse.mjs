// Lit les fichiers de contenu (format texte) et produit un objet JSON typographié.
import { readFileSync } from 'node:fs';
import { join } from 'node:path';

const D = (f) => readFileSync(join('content', f), 'utf8');

// Typographie française : apostrophes courbes et espaces insécables.
export function typo(t) {
  return t
    .replace(/'/g, '’')
    .replace(/\s+([:;?!»])/g, ' $1')
    .replace(/«\s+/g, '« ')
    .replace(/(\d) (\d{3})\b/g, '$1 $2')
    .replace(/\b(n°|art\.|al\.|§) (\d)/g, '$1 $2');
}

export const ZONES = [
  { id: 1, titre: 'Naissance du droit administratif', lieu: 'Introduction, les origines' },
  { id: 2, titre: 'Normes constitutionnelles', lieu: 'Préambule, PFRLR, loi-écran' },
  { id: 3, titre: 'Traités : notion et place', lieu: 'Normativité, Constitution, article 55' },
  { id: 4, titre: 'Traités et actes administratifs', lieu: 'Droit originaire, règlements, directives' },
  { id: 5, titre: 'Traités et lois', lieu: 'Des palliatifs à Nicolo, puis ses suites' },
  { id: 6, titre: 'Loi et règlement', lieu: 'Articles 34 et 37, ordonnances, article 16' },
  { id: 7, titre: 'Pouvoir réglementaire', lieu: 'Titulaires, lignes directrices, hiérarchie' },
  { id: 8, titre: 'Normes jurisprudentielles', lieu: 'Auteurs, méthode, contenu, autorité des PGD' },
  { id: 9, titre: "L'administration et ses juges", lieu: 'Juge naturel, juridiction, CE, TA et CAA, cassation' },
  { id: 11, titre: 'Les recours', lieu: 'Annulation, déclaration, réformation, recevabilité' },
  { id: 12, titre: 'Délais et jugement', lieu: 'Délai, cristallisation, référés, injonction' },
  { id: 13, titre: 'Séparation des pouvoirs', lieu: 'Justice, Parlement, actes de gouvernement, suffrage' },
  { id: 14, titre: 'Séparation des autorités', lieu: 'Questions préjudicielles, SPIC, domaine privé' },
  { id: 15, titre: 'Le juge judiciaire gardien', lieu: 'Voie de fait, emprise, Tribunal des conflits' },
  { id: 10, titre: 'Bonus TD', lieu: 'Arrêts des fiches 2 et 3 absents de la carte', bonus: true },
].map((z) => ({ ...z, titre: typo(z.titre) }));

export const DEFAUTS = {
  RECIT: ['Question de cours', 'Le plan récite le cours sans défendre de thèse.'],
  CHRONO: ['Plan chronologique', 'Le plan raconte des périodes au lieu de démontrer.'],
  BANAL: ['Division banale', 'Le plan juxtapose des catégories sans problématique.'],
  NIVEAU: ['Distinction bancale', 'Les deux parties ne se situent pas au même niveau.'],
  DESCR: ['Intitulés descriptifs', 'Les titres nomment un thème sans énoncer une idée.'],
  HORS: ['Hors sujet', 'Le plan traite une question voisine du sujet posé.'],
  REDITE: ['Redite', 'Les deux parties finissent par dire la même chose.'],
  CONTRESENS: ['Contresens', 'Le plan repose sur une erreur de droit.'],
  DESEQ: ['Plan déséquilibré', 'Une partie porte le devoir, et l’autre reste vide.'],
  COMPROC: ['Découpage interdit', 'Les parties reprennent procédure, solution ou portée.'],
  PRETEXTE: ['Arrêt prétexte', 'Le texte disparaît derrière le cours récité.'],
};

function parseArrets(fichiers = ['arrets-1.txt', 'arrets-2.txt', 'arrets-3.txt', 'arrets-4.txt'], heritage = null) {
  const out = [];
  for (const file of fichiers) {
    let cur = null;
    for (const raw of D(file).split('\n')) {
      const l = raw.trim();
      if (!l || l.startsWith('#')) continue;
      // « =id | chambres | importance » reprend une fiche de l'équipe 2 : même identifiant, donc même progression.
      if (l.startsWith('=')) {
        const [id, zones, imp] = l.slice(1).split('|').map((s) => s.trim());
        const b = heritage?.get(id);
        if (!b) throw new Error(`Fiche à reprendre inconnue : ${id}`);
        const z = zones.split(',').map(Number);
        const ap = Object.values(b.ap)[0];
        cur = { ...b, zones: z, imp: imp ? +imp : b.imp, ap: Object.fromEntries(z.map((k) => [k, ap])), x: [...b.x] };
        out.push(cur);
        continue;
      }
      if (l.startsWith('@')) {
        const [id, nom, ref, juge, an, imp, zones] = l.slice(1).split('|').map((s) => s.trim());
        cur = { id, nom: typo(nom), ref: typo(ref), juge, an: +an, imp: +imp,
          zones: zones.split(',').map(Number), ap: {}, x: [] };
        out.push(cur);
        continue;
      }
      const m = l.match(/^([a-z]+\d*): ?(.*)$/);
      if (!m) throw new Error(`Ligne illisible dans ${file} : ${l}`);
      const [, k, v] = m;
      if (k === 'ap') for (const z of cur.zones) cur.ap[z] = typo(v);
      else if (/^ap\d+$/.test(k)) cur.ap[k.slice(2)] = typo(v);
      else if (k === 'x') { const [t, w] = v.split('||').map((s) => s.trim()); cur.x.push({ t: typo(t), w: typo(w) }); }
      else if (k === 'nf') cur.nf = 1;
      else cur[k] = typo(v);
    }
  }
  for (const a of out) {
    a.formation = /Ass\./.test(a.ref) ? 'Assemblée' : /Sect\./.test(a.ref) ? 'Section'
      : /ch\. mixte/.test(a.ref) ? 'Chambre mixte' : /1re civ/.test(a.ref) ? '1re chambre civile' : '';
  }
  return out;
}

function parseFamilles(fichier = 'familles.txt') {
  const out = []; let cur = null;
  for (const raw of D(fichier).split('\n')) {
    const l = raw.trim();
    if (!l || l.startsWith('#')) continue;
    if (l.startsWith('%')) { const [id, titre] = l.slice(1).split('|').map((s) => s.trim()); cur = { id, titre: typo(titre), m: [] }; out.push(cur); continue; }
    if (l.startsWith('p:')) cur.p = typo(l.slice(2).trim());
    else if (l.startsWith('m:')) { const [id, k] = l.slice(2).split(' = ').map((s) => s.trim()); cur.m.push({ id, k: typo(k) }); }
    else throw new Error('familles : ' + l);
  }
  return out;
}

function parseJuges(fichier = 'juge.txt') {
  const out = []; let cur = null;
  for (const raw of D(fichier).split('\n')) {
    const l = raw.trim();
    if (!l || l.startsWith('#')) continue;
    if (l.startsWith('%')) { cur = { id: l.slice(1).trim(), rx: [] }; out.push(cur); continue; }
    if (l.startsWith('c:')) cur.c = typo(l.slice(2).trim());
    else if (l.startsWith('d:')) cur.d = l.slice(2).split(' | ').map((s) => typo(s.trim()));
    else if (l.startsWith('rx:')) { const [t, w] = l.slice(3).split('||').map((s) => s.trim()); cur.rx.push({ t: typo(t), w: typo(w) }); }
    else if (l.startsWith('r:')) cur.r = typo(l.slice(2).trim());
    else throw new Error('juge : ' + l);
  }
  return out;
}

// Les arrêts à lire pendant un commentaire, communs aux deux équipes.
const avecArret = (sujets, fichier = 'oblig/commentaires.txt') => { const c = parseCommentaires(fichier); return sujets.map((s) => (c[s.id] ? { ...s, arret: c[s.id] } : s)); };
function parseCommentaires(fichier) {
  const out = {}; let cur = null;
  for (const raw of D(fichier).split('\n')) {
    const l = raw.trim();
    if (!l || l.startsWith('#')) continue;
    if (l.startsWith('&')) { cur = { txt: [], just: {} }; out[l.slice(1).trim()] = cur; continue; }
    const m = l.match(/^(date|ref|source|res|t|j):\s?(.*)$/);
    if (!m) throw new Error('commentaires : ' + l);
    const [, k, v] = m;
    if (k === 't') cur.txt.push(typo(v));
    else if (k === 'j') { const [c, bon, f1, f2, w] = v.split('||').map((s) => typo(s.trim())); if (!w) throw new Error('commentaire incomplet : ' + v); cur.just[c] = { bon, faux: [f1, f2], w }; } else cur[k] = typo(v);
  }
  return out;
}

function parseSujets(fichier = 'sujets.txt', heritage = null) {
  const out = []; let cur = null;
  const titreIds = (v) => { const [t, ids = ''] = v.split('|').map((s) => s.trim()); return { t: typo(t), ids: ids ? ids.split(',').map((s) => s.trim()) : [] }; };
  for (const raw of D(fichier).split('\n')) {
    const l = raw.trim();
    if (!l || l.startsWith('#')) continue;
    if (l.startsWith('=')) {
      const [id, zones] = l.slice(1).split('|').map((x) => x.trim());
      const b = heritage?.find((x) => x.id === id);
      if (!b) throw new Error(`sujet à reprendre inconnu : ${id}`);
      cur = null; out.push({ ...b, zones: zones.split(',').map(Number), herite: true }); continue;
    }
    if (l.startsWith('&')) {
      const [id, type, titre, zones] = l.slice(1).split('|').map((s) => s.trim());
      cur = { id, type, titre: typo(titre), zones: zones.split(',').map(Number), bon: {}, mauvais: [] };
      out.push(cur); continue;
    }
    const m = l.match(/^(pb|m|b|1a|1b|2a|2b|1|2):\s?(.*)$/);
    if (!m) throw new Error('sujets : ' + l);
    const [, k, v] = m;
    if (k === 'pb') cur.pb = typo(v);
    else if (k === 'm') cur.m = typo(v);
    else if (k === '1' || k === '2') cur.bon[k] = typo(v);
    else if (k === 'b') {
      const [code, pourquoi, a, aa, ab, b, ba, bb] = v.split('||').map((s) => s.trim());
      if (!bb) throw new Error('plan incomplet : ' + v);
      cur.mauvais.push({ code, pourquoi: typo(pourquoi), plan: { 1: typo(a), '1a': typo(aa), '1b': typo(ab), 2: typo(b), '2a': typo(ba), '2b': typo(bb) } });
    } else cur.bon[k] = titreIds(v);
  }
  return out;
}

// DROIT DES OBLIGATIONS -----------------------------------------------------------
const lignes = (f) => D(f).split('\n').map((l) => l.trim()).filter((l) => l && !l.startsWith('#'));

// Syllogismes : majeure, mineure, conclusion, chacune avec son leurre.
function parseSyllogismes(matiere) {
  const out = []; let cur = null;
  for (const l of lignes('syllogismes.txt')) {
    if (l.startsWith('%')) { const [id, m, zones, carte] = l.slice(1).split('|').map((x) => x.trim()); cur = { id, mat: m, zones: listeZones(zones), carte }; out.push(cur); continue; }
    const k = l.slice(0, 2); const [bon, faux] = l.slice(2).split('||').map((x) => typo(x.trim()));
    if (!['M:', 'm:', 'C:'].includes(k) || !bon || !faux) throw new Error('syllogisme : ' + l);
    cur[{ 'M:': 'majeure', 'm:': 'mineure', 'C:': 'conclusion' }[k]] = [bon, faux];
  }
  return out.filter((x) => x.mat === matiere).map(({ mat, ...x }) => x);
}

// Lexique : les termes expliqués dans les exercices, par matière.
function parseLexique(matiere) {
  return lignes('lexique.txt').map((l) => { const [t, m, d, formes] = l.split('|').map((x) => x.trim()); return { t, m, d: typo(d), formes: formes ? formes.split(',').map((x) => x.trim()).filter(Boolean) : [] }; })
    .filter((x) => x.m === matiere || x.m === 'tous').map(({ t, d, formes }) => ({ t, d, formes }));
}
const cases = (l) => l.split('|').map((s) => s.trim());
const paire = (l) => l.split('||').map((s) => typo(s.trim()));
const listeZones = (s) => s.split(',').map(Number);
const liens = (s) => s.split(',').map((x) => x.trim()).filter(Boolean);

export const ZONES_OBLIG = [
  { id: 1, titre: 'Le contrat et ses classifications', lieu: 'Sources, définition, grandes distinctions' },
  { id: 2, titre: 'Les négociations', lieu: 'Bonne foi, information, confidentialité' },
  { id: 3, titre: 'Offre et acceptation', lieu: 'Rencontre des volontés, silence, contrat en ligne' },
  { id: 4, titre: 'Les avant-contrats', lieu: 'Pacte de préférence, promesses' },
  { id: 5, titre: "L'erreur et le dol", lieu: 'Validité, vices du consentement' },
  { id: 6, titre: 'Violence et capacité', lieu: 'Violence, abus de dépendance, incapacités' },
  { id: 7, titre: 'Le contenu du contrat', lieu: 'Ordre public, prestation, prix' },
  { id: 10, titre: 'La nullité', lieu: 'Absolue ou relative, confirmation, prescription' },
  { id: 11, titre: 'La caducité', lieu: 'Élément essentiel disparu, contrats interdépendants' },
  { id: 12, titre: 'La force obligatoire', lieu: 'Intangibilité, bonne foi, révision, imprévision' },
  { id: 8, titre: 'Inexécution et sanctions', lieu: 'Exercices généraux, en attendant le cours', travaux: true },
  { id: 9, titre: 'La responsabilité civile', lieu: 'Exercices généraux, en attendant le cours', travaux: true },
].map((z) => ({ ...z, titre: typo(z.titre) }));

// L'équipe 1 suit son propre cours : ses chambres ont leur ordre, et leur progression reste à part.
export const ZONES_OBLIG1 = [
  { id: 1, titre: "L'obligation", lieu: 'Lien de droit, sources, évolution de la matière' },
  { id: 2, titre: 'La réforme dans le temps', lieu: 'Ordonnance, ratification, anticipation' },
  { id: 3, titre: 'Le fondement du contrat', lieu: 'La volonté, la loi, leurs conséquences' },
  { id: 4, titre: 'La notion de contrat', lieu: 'Courtoisie, autostop, assistance bénévole' },
  { id: 5, titre: "L'acte unilatéral", lieu: 'Renvoi au contrat, engagement unilatéral' },
  { id: 6, titre: 'Les classifications', lieu: 'Les distinctions du Code civil' },
  { id: 7, titre: "L'offre et la promesse", lieu: 'Rétractation, caducité, avant-contrat' },
  { id: 8, titre: "L'acceptation", lieu: 'Silence, conditions générales, moment du contrat' },
  { id: 9, titre: 'Les pourparlers', lieu: 'Liberté, bonne foi, préjudice réparable' },
  { id: 10, titre: "L'information", lieu: 'Devoir général, droits spéciaux, formalisme' },
  { id: 11, titre: "L'erreur", lieu: 'Substance, personne, erreurs indifférentes' },
  { id: 12, titre: 'Le dol', lieu: 'Tromperie, intention, domaine, sanctions' },
  { id: 13, titre: 'La violence', lieu: 'Contrainte, voie de droit, abus de dépendance' },
  { id: 14, titre: "L'ordre public", lieu: 'Licéité, corps humain, économie, bonnes mœurs' },
  { id: 15, titre: 'Le prix', lieu: 'Prestation déterminée, contrats-cadres, fixation unilatérale' },
  { id: 16, titre: 'La contrepartie', lieu: 'Aléa, contrepartie dérisoire, obligation essentielle' },
  { id: 17, titre: 'Les clauses abusives', lieu: 'Consommation, commerce, article 1171' },
  { id: 18, titre: 'La nullité', lieu: 'Absolue ou relative, étendue, restitutions' },
  { id: 19, titre: 'La force obligatoire', lieu: 'Interprétation, bonne foi, révision, imprévision' },
].map((z) => ({ ...z, titre: typo(z.titre) }));

const ARTICLES_TEXTES = { '9-ord': ["Art. 9 de l'ordonnance", 'Ord. 9'], '16-loi': ['Art. 16 de la loi de 2018', 'Loi 16'], '212-1': ['Art. L. 212-1 C. conso.', 'Conso. L. 212-1'] };
const labelArticle = (n) => (ARTICLES_TEXTES[n]?.[0] ?? (/^1242-/.test(n) ? `Art. 1242 al. ${n.slice(5)}` : `Art. ${n}`));
function parseArticles(fichier = 'oblig/articles.txt', heritage = null) {
  return lignes(fichier).map((l) => {
    const [num, zones, imp, titre, regle] = cases(l);
    const z = listeZones(zones);
    // Sans titre ni règle, l'article reprend le texte déjà écrit pour l'équipe 2.
    const base = regle ? null : heritage?.get(`a${num}`);
    if (!regle && !base) throw new Error('article incomplet : ' + l);
    const t = base ? base.titre : typo(titre); const r = base ? base.regle : typo(regle);
    return { id: `a${num}`, num, nom: typo(labelArticle(num)), etiquette: ARTICLES_TEXTES[num]?.[1], zones: z, imp: +imp, titre: t, regle: r, ap: Object.fromEntries(z.map((k) => [k, r])), article: 1 };
  });
}

// « =id | chambres » reprend un exercice de l'équipe 2 dans les chambres de l'équipe 1.
function repris(l, heritage, nature) {
  const [id, zones] = cases(l.slice(1));
  const b = heritage?.find((x) => x.id === id);
  if (!b) throw new Error(`${nature} à reprendre inconnu : ${id}`);
  return { ...b, zones: listeZones(zones), eq: '1', herite: true };
}

function parseCas(fichier = 'oblig/cas.txt', heritage = null) {
  const out = []; let cur = null; let etape = null;
  for (const l of lignes(fichier)) {
    if (l.startsWith('=')) { cur = null; out.push(repris(l, heritage, 'cas')); continue; }
    if (l.startsWith('%')) {
      const [id, titre, zones, eq, source] = cases(l.slice(1));
      cur = { id, titre: typo(titre), zones: listeZones(zones), eq, source, etapes: [], liens: [] }; out.push(cur); continue;
    }
    const m = l.match(/^([a-z]): ?(.*)$/);
    if (!m) throw new Error('cas : ' + l);
    const [, k, v] = m;
    if (k === 'c') cur.c = typo(v);
    else if (k === 'v') cur.v = typo(v);
    else if (k === 'a') cur.liens = liens(v);
    else if (k === 's') {
      const [label, q, t, w] = paire(v);
      if (!w) throw new Error('étape incomplète : ' + l);
      etape = { label, q, t, w, x: [] }; cur.etapes.push(etape);
    } else if (k === 'x') {
      const [t, w] = paire(v);
      if (!w) throw new Error('mauvaise réponse sans explication : ' + l);
      etape.x.push({ t, w });
    } else throw new Error('cas : ' + l);
  }
  return out;
}

function parseQualifs(fichier = 'oblig/qualif.txt', heritage = null) {
  const out = []; let cur = null;
  for (const l of lignes(fichier)) {
    if (l.startsWith('=')) { cur = null; out.push(repris(l, heritage, 'famille')); continue; }
    if (l.startsWith('%')) { const [id, titre, zones] = cases(l.slice(1)); cur = { id, titre: typo(titre), zones: listeZones(zones), m: [] }; out.push(cur); continue; }
    if (!l.startsWith('m:')) throw new Error('qualif : ' + l);
    const [n, a, t, w] = cases(l.slice(2));
    if (!w) throw new Error('qualif incomplète : ' + l);
    cur.m.push({ n: typo(n), a: typo(a.replace('9-ord', "9 de l'ordonnance").replace('16-loi', '16 de la loi de 2018')), t: typo(t), w: typo(w), carte: `a${a.match(/\d+(-(\d+|ord|loi))?/)[0]}` });
  }
  return out;
}

function parseRemedes(fichier = 'oblig/remedes.txt', heritage = null) {
  const out = []; let cur = null;
  for (const l of lignes(fichier)) {
    if (l.startsWith('=')) { cur = null; out.push(repris(l, heritage, 'remède')); continue; }
    if (l.startsWith('%')) { const [id, zones, eq] = cases(l.slice(1)); cur = { id, zones: listeZones(zones), eq, dx: [], rx: [], liens: [] }; out.push(cur); continue; }
    const m = l.match(/^(c|d|dx|r|rx|a): ?(.*)$/);
    if (!m) throw new Error('remède : ' + l);
    const [, k, v] = m;
    if (k === 'a') cur.liens = liens(v);
    else if (k === 'dx' || k === 'rx') { const [t, w] = paire(v); if (!w) throw new Error('explication manquante : ' + l); cur[k].push({ t, w }); } else cur[k] = typo(v);
  }
  return out;
}

function parseFrises(fichier = 'oblig/frises.txt', heritage = null) {
  const out = []; let cur = null;
  for (const l of lignes(fichier)) {
    if (l.startsWith('=')) { cur = null; out.push(repris(l, heritage, 'frise')); continue; }
    if (l.startsWith('%')) { const [id, titre, zones, eq] = cases(l.slice(1)); cur = { id, titre: typo(titre), zones: listeZones(zones), eq, e: [] }; out.push(cur); continue; }
    const m = l.match(/^(p|e|q): ?(.*)$/);
    if (!m) throw new Error('frise : ' + l);
    const [, k, v] = m;
    if (k === 'p') cur.p = typo(v);
    else if (k === 'e') { const [an, n, t, ch, carte] = cases(v); cur.e.push({ an: +an, n: typo(n), t: typo(t), ch: typo(ch), carte: carte || null }); } else { const [q, r] = cases(v); cur.q = typo(q); cur.r = +r; }
  }
  return out;
}

function parseQuestions(fichier = 'oblig/questions.txt') {
  return lignes(fichier).map((l) => {
    const i = l.indexOf('|'); const j = l.indexOf('|', i + 1);
    const [q, bonne, ...faux] = paire(l.slice(j + 1));
    if (faux.length < 2) throw new Error('question incomplète : ' + l);
    return { zones: listeZones(l.slice(0, i).trim()), n: +l.slice(i + 1, j).trim(), q, bonne, faux };
  });
}

export function lireObligations() {
  return {
    matiere: 'oblig',
    zones: ZONES_OBLIG,
    arrets: parseArrets(['oblig/arrets.txt']),
    articles: parseArticles(),
    familles: [], juges: [],
    cas: parseCas(), qualifs: parseQualifs(), remedes: parseRemedes(), frises: parseFrises(), questions: parseQuestions(), lexique: parseLexique('oblig'), syllogismes: parseSyllogismes('oblig'),
    sujets: avecArret(parseSujets('oblig/sujets.txt')),
    defauts: Object.fromEntries(Object.entries(DEFAUTS).map(([k, [l, t]]) => [k, { l, t }])),
  };
}

// L'équipe 1 reprend ce qui est commun aux deux programmes. Les fiches gardent leur identifiant :
// un arrêt déjà travaillé reste acquis quand on change d'équipe.
export function lireObligations1() {
  const b = lireObligations();
  const parId = new Map([...b.arrets, ...b.articles].map((a) => [a.id, a]));
  const arrets = parseArrets(['oblig1/arrets.txt'], parId);
  const articles = parseArticles('oblig1/articles.txt', parId);
  const connues = new Set([...arrets, ...articles].map((a) => a.id));
  // Un exercice repris ne garde que les liens vers des fiches du programme de l'équipe.
  const lier = (x) => (x.herite ? { ...x, liens: x.liens.filter((id) => connues.has(id)) } : x);
  const frise = (f) => (f.herite ? { ...f, e: f.e.map((e) => ({ ...e, carte: connues.has(e.carte) ? e.carte : null })) } : f);
  const sujet = (s) => {
    if (!s.herite) return s;
    const bon = { ...s.bon };
    for (const k of ['1a', '1b', '2a', '2b']) bon[k] = { ...bon[k], ids: bon[k].ids.filter((id) => connues.has(id)) };
    return { ...s, bon };
  };
  return {
    matiere: 'oblig',
    equipe: 1,
    zones: ZONES_OBLIG1,
    arrets, articles,
    familles: [], juges: [],
    cas: parseCas('oblig1/cas.txt', b.cas).map(lier),
    qualifs: parseQualifs('oblig1/qualif.txt', b.qualifs),
    remedes: parseRemedes('oblig1/remedes.txt', b.remedes).map(lier),
    frises: parseFrises('oblig1/frises.txt', b.frises).map(frise),
    questions: parseQuestions('oblig1/questions.txt'),
    lexique: b.lexique,
    syllogismes: b.syllogismes,
    sujets: avecArret(parseSujets('oblig1/sujets.txt', b.sujets)).map(sujet),
    defauts: Object.fromEntries(Object.entries(DEFAUTS).map(([k, [l, t]]) => [k, { l, t }])),
  };
}

export function lireContenu() {
  return {
    matiere: 'admin',
    zones: ZONES,
    arrets: parseArrets(),
    familles: parseFamilles(),
    juges: parseJuges(),
    frises: parseFrises('frises.txt'),
    lexique: parseLexique('admin'),
    syllogismes: parseSyllogismes('admin'),
    sujets: avecArret(parseSujets(), 'commentaires.txt'),
    defauts: Object.fromEntries(Object.entries(DEFAUTS).map(([k, [l, t]]) => [k, { l, t }])),
  };
}

// L1, introduction au droit : le contenu est écrit en JavaScript dans content/intro.mjs.
// L1 : l'équipe 3 dans intro.mjs, l'équipe 2 dans intro2.mjs, qui reprend l'équipe 3 et l'adapte à son cours.
export async function lireIntro(fichier = 'intro.mjs') {
  const c = await import(new URL(`../content/${fichier}`, import.meta.url));
  const SANS_LEXIQUE = new Set(['regle', 'decision', 'trois-adjectifs', 'qualites-code', 'coutumes-droit-ecrit', 'autonomie', 'generale-impersonnelle', 'lege', 'devoir-etre',
    'statut-personnel', 'auguste-comte', 'marxisme', 'invention-droit', 'redaction-coutumes', 'ordonnances', 'redacteurs', 'critere-sociologique', 'droit-commun-special']);
  const articles = c.notions.map((n, i) => ({
    id: n.id, num: String(i + 1), nom: n.nom, titre: n.nom, etiquette: n.etiquette, zones: n.z, imp: 2,
    regle: n.regle, c: n.c, ex: n.ex, pg: n.pg, mot: n.mot, ap: Object.fromEntries(n.z.map((z) => [z, n.regle])), article: 1, notion: 1,
  }));
  const lexique = c.notions.filter((n) => n.etiquette !== 'Adage' && !SANS_LEXIQUE.has(n.id)).map((n) => {
    const t = n.nom.replace(/\s*\(.*\)$/, '');
    return { t: t.charAt(0).toLowerCase() + t.slice(1), d: n.regle, formes: [] };
  });
  const auteur = (k) => c.auteurs[k];
  return {
    matiere: 'intro', zones: c.zones, arrets: [], articles, familles: [], juges: [], cas: [], qualifs: [], remedes: [],
    frises: c.frises, questions: [], lexique, syllogismes: [], sujets: c.sujets,
    defauts: Object.fromEntries(Object.entries(DEFAUTS).map(([k, [l, t]]) => [k, { l, t }])),
    tri: (c.tri || []).map(([t, k, w], i) => ({ id: `tri-${i}`, t, k, w })),
    rangement: (c.rangement || []).map(([t, k, w], i) => ({ id: `rg-${i}`, t, k, w })),
    citations: c.citations.map(([a, t, z, ctx], i) => ({ id: `cit-${i}`, a, nom: auteur(a), t, zones: [z], ctx: ctx || null })),
    idees: c.idees.map(([a, t, z]) => ({ a, nom: auteur(a), t, zones: [z] })),
    auteurs: c.auteurs,
    scanner: (c.scanner || []).map(([t, src, manque, w], i) => ({ id: `sc-${i}`, t, src, manque, w })),
    mots: c.mots.map(([mot, indice, carte, z], i) => ({ id: `mot-${i}`, mot, indice, carte, zones: [z] })),
  };
}

// L1, DROIT CONSTITUTIONNEL (Pr Le Divellec) : même forme que l'introduction, plus les données
// des trois jeux propres à la matière (régimes, nuancier, textes).
const COURTS = { ddhc: 'DDHC 1789', c1791: '1791', charte1814: 'Charte 1814', charte1830: 'Charte 1830', weimar: 'Weimar 1919', autriche: 'Autriche 1920', c1848: '1848', lc1875: 'Lois de 1875' };
export async function lireConstit() {
  const c = await import(new URL('../content/constit.mjs', import.meta.url));
  const base = await lireIntro('constit.mjs');
  // Un texte à trous : « {bon|leurre|leurre} » devient un morceau à choisir.
  const morceaux = (t) => t.split(/(\{[^}]+\})/).filter(Boolean).map((m) => {
    if (!m.startsWith('{')) return typo(m);
    const [bon, ...leurres] = m.slice(1, -1).split('|');
    return { bon: typo(bon), leurres: leurres.map(typo) };
  });
  return {
    ...base, matiere: 'constit', tri: [], rangement: [], scanner: [],
    liensTypes: c.liensTypes,
    regimes: c.regimes.map((r) => ({ ...r, nom: typo(r.nom), organes: r.organes.map(([id, n]) => [id, typo(n)]), liens: r.liens.map((l) => [l[0], l[1], l[2], typo(l[3])]), pieges: r.pieges.map((l) => [l[0], l[1], l[2], typo(l[3])]) })),
    nuances: c.nuances,
    nuancier: c.nuancier.map(([t, k, w], i) => ({ id: `nu-${i}`, t: typo(t), k, w: typo(w), zones: [2] })),
    sources: Object.fromEntries(Object.entries(c.sources).map(([k, nom]) => [k, { k, nom: typo(nom), court: COURTS[k] }])),
    textes: c.textes.map(([src, ref, t, zones], i) => ({ id: `tx-${i}`, src, ref, morceaux: morceaux(t), zones })),
  };
}

// DROIT ADMINISTRATIF, ÉQUIPE 2 (Pr Plessix) ----------------------------------------
export const ZONES_ADMIN2 = [
  { id: 1, titre: 'Un droit à part', lieu: 'Caractères et domaine du droit administratif' },
  { id: 2, titre: 'La soumission au droit', lieu: 'Légalité, obligation d’agir, urgence, privilège du préalable' },
  { id: 3, titre: 'Les sources internes', lieu: 'Constitution, Charte de l’environnement, PFRLR, PGD' },
  { id: 4, titre: 'Les sources supranationales', lieu: 'Traités, Convention européenne, droit de l’Union' },
  { id: 5, titre: 'Les conflits de normes', lieu: 'Loi, traité, Constitution : qui l’emporte ?' },
  { id: 6, titre: 'L’administration au sens fonctionnel', lieu: 'Actes de gouvernement, justice, assemblées' },
  { id: 7, titre: 'L’administration au sens organique', lieu: 'Personnes publiques, personnes privées, faisceau d’indices' },
  { id: 8, titre: 'Le juge administratif', lieu: 'Justice retenue et déléguée, indépendance, impartialité' },
  { id: 9, titre: 'La compétence du juge administratif', lieu: 'Critères, matières réservées, questions préjudicielles' },
].map((z) => ({ ...z, titre: typo(z.titre) }));

// Les fiches de l'équipe 1 reprises gardent leur identifiant : la progression suit l'étudiant qui change d'équipe.
// Les exercices de l'équipe 1 (juge, faux jumeaux, syllogismes) qui portent sur ces fiches sont repris d'office.
export function lireAdmin2() {
  const b = lireContenu();
  const parId = new Map(b.arrets.map((a) => [a.id, a]));
  const arrets = parseArrets(['admin2/arrets.txt'], parId);
  const connues = new Set(arrets.map((a) => a.id));
  const zonesDe = new Map(arrets.map((a) => [a.id, a.zones]));
  const juges = [...b.juges.filter((j) => connues.has(j.id)), ...parseJuges('admin2/juge.txt')];
  const familles = [...b.familles.map((f) => ({ ...f, m: f.m.filter((x) => connues.has(x.id)) })).filter((f) => f.m.length >= 2), ...parseFamilles('admin2/familles.txt')];
  const syllogismes = b.syllogismes.filter((x) => connues.has(x.carte)).map((x) => ({ ...x, zones: zonesDe.get(x.carte) }));
  const frise = (f) => (f.herite ? { ...f, e: f.e.map((e) => ({ ...e, carte: connues.has(e.carte) ? e.carte : null })) } : f);
  const sujet = (x) => {
    if (!x.herite) return x;
    const bon = { ...x.bon };
    for (const k of ['1a', '1b', '2a', '2b']) bon[k] = { ...bon[k], ids: bon[k].ids.filter((id) => connues.has(id)) };
    return { ...x, bon };
  };
  for (const j of juges) if (!connues.has(j.id)) throw new Error(`juge : fiche inconnue ${j.id}`);
  for (const f of familles) for (const m of f.m) if (!connues.has(m.id)) throw new Error(`faux jumeaux : fiche inconnue ${m.id}`);
  return {
    matiere: 'admin',
    zones: ZONES_ADMIN2,
    arrets,
    familles,
    juges,
    frises: parseFrises('admin2/frises.txt', b.frises).map(frise),
    lexique: b.lexique,
    syllogismes,
    sujets: avecArret(parseSujets('admin2/sujets.txt', b.sujets), 'admin2/commentaires.txt').map(sujet),
    defauts: b.defauts,
  };
}

// L'atelier du cas pratique : les cas d'une équipe, avec ses chambres. Les textes passent par la typographie.
export async function lireAteliers(equipe, fichier = 'ateliers.mjs') {
  const { ateliers } = await import(new URL('../content/' + fichier, import.meta.url));
  const t = (x) => (typeof x === 'string' ? typo(x) : Array.isArray(x) ? x.map(t) : x && typeof x === 'object' ? Object.fromEntries(Object.entries(x).map(([k, v]) => [k, t(v)])) : x);
  return ateliers.filter((a) => a.zones[equipe]?.length).map((a) => ({ ...t({ ...a, zones: undefined }), zones: a.zones[equipe] }));
}
