// L'écran du jardin : la scène en plein écran, et autour d'elle les boutons, les fiches et la pose des objets.
// main.js fournit ses outils (navigation, fiches de cours, amis) ; tout ce qui concerne le jardin est ici.
import { h, toast, effets, attendre, duree } from './ui.js';
import { icone } from './visuels.js';
import { son, vibrer } from './sons.js';
import { etat, sauver, jour } from './state.js';
import { images } from './images.js';
import { skinPorte } from './chouette.js';
import { noter as suivre } from './suivi.js';
import { creerScene, adresse, nomImage, portrait } from './jardin-scene.js';
import { REPERES } from './jardin-reperes.js';
import { OBJETS, BIOMES, LOT, jardin, recolter, aPlacer, poses, poser, peindre, planter, ranger, peutPoser, placeLibre, surTerrain, biomeConseille, biomeNatif, carteDuSol, rayonDuJour, acheterObjet, avantMinuit, lireJardin, ficheMonument, typeDe, estMonument, cotes, MONUMENTS } from './jardin.js';

const SKINS_FIXES = ['alcoolique', 'bosslady', 'goumin', 'loco', 'nana', 'noel', 'performative', 'survet', 'tung'];
const pluriel = (n, un, plusieurs = `${un}s`) => `${n} ${n > 1 ? plusieurs : un}`;

export function creerEcranJardin(o) {
  let camera = null; // la vue est gardée d'une visite à l'autre
  let scene = null;
  // L'ombre tombe à droite : on recentre chaque image sur l'objet, pas sur son cadre.
  const imageObjet = (nom, classe = '') => h('img', { class: `jd-img ${classe}`, style: `--decale:${REPERES[nom] ? Math.round((.5 - REPERES[nom][2] / REPERES[nom][0]) * 100) : 0}%`, src: adresse(nom), alt: '', draggable: 'false', decoding: 'async', loading: 'lazy' });

  // Un objet sur son morceau de terrain ; le sol, le ruisseau et l'allée montrent ce qu'ils donnent une fois assemblés.
  function apercu(type, l, ht, { biome = null, or = false } = {}) {
    if (type === 'terrain') return portrait(Object.keys(BIOMES).map((b, i) => ({ type, x: i % 3, y: 1 - Math.floor(i / 3), biome: b })), l, ht);
    const sol = (l2) => l2.map(([x, y]) => ({ type: 'terrain', x, y, biome: 'prairie' }));
    if (type === 'pont') return portrait([{ type, x: 1, y: 1 }, { type: 'ruisseau', x: 1, y: 0 }, { type: 'ruisseau', x: 1, y: 2 }, { type: 'allee', x: 0, y: 1 }, { type: 'allee', x: 2, y: 1 }].map((q) => ({ ...q, biome: 'prairie' })).concat(sol([[0, 0], [2, 0], [0, 2], [2, 2]])), l, ht, { nu: true });
    if (OBJETS[type]?.raccord) return portrait([[0, 0], [1, 0], [1, 1], [2, 1]].map(([x, y]) => ({ type, x, y, biome: 'prairie' })).concat(sol([[0, 1], [2, 0]])), l, ht, { nu: true });
    return portrait([{ type, x: 0, y: 0, biome: biome || biomeNatif(type), or }], l, ht);
  }
  const nomObjet = (q) => (estMonument(q.type) ? ficheMonument(q.cle || q.id).nom : OBJETS[q.type].nom);
  // Les trois écrans du jardin : le terrain, sa boutique, et celle de Lexou.
  const sousOnglets = (actif) => h('nav', { class: 'segments jd-onglets', 'aria-label': 'Le jardin et ses boutiques' }, [['jardin', 'Mon jardin'], ['boutique-jardin', 'Boutique jardin'], ['boutique', 'Boutique Lexou']].map(([id, nom]) => h('button', { class: id === actif ? 'actif' : '', 'data-sous-onglet': id, 'aria-current': id === actif ? 'page' : null, onClick: () => { if (id === actif) return; son('tap'); o.fixerSens(id === 'jardin' || actif === 'boutique' ? 'arriere' : 'avant'); o.aller(id); } }, nom)));

  // Le prochain monument : celui de la chambre en cours, dessiné en bleu sur le terrain.
  function plan() {
    const c = o.chambreEnCours(); if (!c || jardin().gagnes[c.cle]) return null;
    const type = typeDe(c.cle); const p = placeLibre(type);
    return p ? { ...c, id: 'plan', type, plan: true, n: 2, ...p } : null;
  }
  function personnage(liste) {
    const skin = skinPorte(); const im = new Image(); im.src = images.mascotte || (SKINS_FIXES.includes(skin) ? `img/skins/${skin}.webp` : 'img/chouette/debout.webp');
    const debout = liste.filter((q) => !q.sol); const sol = carteDuSol(liste);
    const libre = (x, y) => !debout.some((q) => x < q.x + q.n && x + 1 > q.x && y < q.y + q.n && y + 1 > q.y);
    // Sur la terre ferme si possible, et devant les objets plutôt que derrière eux.
    for (const ferme of [true, false]) for (let r = 0; r < 9; r++) for (let d = 0; d <= r; d++) for (const [x, y] of [[r - d, -d], [r - d, d - 1]]) { const c = sol.get(`${x},${y}`); if (libre(x, y) && (ferme ? c && c.biome !== 'mer' && libre(x + 1, y) && libre(x, y - 1) && libre(x + 1, y - 1) && libre(x + 2, y - 2) && libre(x - 1, y + 1) : !c)) return { image: im, x, y }; }
    return null;
  }

  // Une feuille qui monte du bas, sans assombrir le jardin.
  function feuille(titre, contenu, { classe = '', fermee = () => {} } = {}) {
    const fermer = () => { if (!voile.isConnected) return; voile.remove(); document.removeEventListener('keydown', touche); fermee(); };
    const touche = (e) => { if (e.key === 'Escape') fermer(); };
    // Le toucher qui ouvre la fiche se termine en clic sur le voile : on l'ignore.
    const ouverte = performance.now();
    const voile = h('div', { class: 'voile jd-voile', onClick: (e) => { if (e.target === voile && performance.now() - ouverte > 350) fermer(); } },
      h('div', { class: `boite jd-feuille ${classe}`, role: 'dialog', 'aria-label': titre },
        h('div', { class: 'jd-feuille-tete' }, h('h2', {}, titre), h('button', { class: 'jd-fermer', 'aria-label': 'Fermer', onClick: fermer }, icone('fermer', 20))),
        contenu(fermer)));
    document.addEventListener('keydown', touche); document.body.append(voile);
    voile.querySelector('button')?.focus?.({ preventScroll: true });
    return { fermer, voile };
  }

  function ouvrir(p = {}) {
    const ami = p.ami || null; const j = jardin();
    const visite = ami ? lireJardin(ami.resume) : null;
    let premiere = false; let bienvenue = [];
    if (!ami) {
      recolter(o.completes);
      if (!j.ouvert) {
        // Première ouverture : les chambres déjà gagnées se dressent d'un coup sur un peu de prairie, et Lexou offre de quoi commencer.
        premiere = true; j.ouvert = jour(); for (const [t, n] of [['terrain', 6], ['tilleul', 1], ['rosiers', 1]]) j.inv[t] = (j.inv[t] || 0) + n;
        bienvenue = aPlacer().filter((a) => a.cle && a.cle !== p.placer); planter(bienvenue.map((a) => a.cle));
      }
      j.vu = jour(); sauver(); suivre('jardin', { poses: Object.keys(j.pose).length });
    } else suivre('jardin_visite', { poses: visite.length });

    const canvas = h('canvas', { class: 'jd-canvas', tabindex: '0', role: 'img', 'aria-label': ami ? `Le jardin de ${ami.pseudo}` : 'Ton jardin. Le bouton Mes objets en donne la liste.' });
    const bas = h('div', { class: 'jd-bas' });
    const haut = ami
      ? h('header', { class: 'haut-simple jd-haut-ami' }, h('button', { class: 'quitter', 'aria-label': 'Retour', onClick: () => { son('retour'); o.retourAmi(); } }, icone('retour', 22)), h('h1', {}, `Le jardin de ${ami.pseudo || 'ton ami'}`))
      : o.barreHaut();
    const cote = ami ? null : h('div', { class: 'jd-cote' },
      h('button', { class: 'jd-rond', 'data-jardin-amis': '', 'aria-label': 'Visiter le jardin d’un ami', onClick: () => { son('tap'); visites(); } }, icone('equipe', 24)),
      h('button', { class: 'jd-rond', 'data-jardin-centre': '', 'aria-label': 'Revenir au milieu', onClick: () => { son('tap'); cadrer(420); } }, icone('centre', 22)));
    const page = h('section', { class: `page-jardin ${ami ? 'visite' : ''}` }, canvas, h('div', { class: 'jd-haut' }, haut, ami ? null : sousOnglets('jardin'), cote), bas);

    scene?.arreter();
    let liste = []; let bleu = null;
    const relire = () => { liste = visite || poses(); bleu = ami ? null : plan(); if (bleu) liste = [...liste, bleu]; options.lexou = personnage(liste); scene?.redessiner(); };
    const options = { objets: () => liste, lexou: null, doux: !effets(), surObjet: (q) => { if (!q) return; if (q.plan) ficheChambre(q); else if (!q.sol && !OBJETS[q.type]?.raccord) ficheObjet(q); else if (!ami) etaler(q.type, q.biome); }, surPlace, surCase, surLexou: parler, surGlisse: (oui) => page.classList.toggle('glisse', oui), surFantome: (ok) => { const b = bas.querySelector('[data-jardin-poser]'); if (b) b.disabled = !ok; }, surTouche: (t) => { const f = scene.tenu(); if (!f) return; if (f.pinceau) { if (t === 'Enter') surCase(f.x, f.y); else lacher(); } else if (t === 'Enter') valider(); else annuler(); } };
    relire();

    // --- En bas de l'écran ---------------------------------------------------------------------------------------
    function repos() {
      bas.className = 'jd-bas'; 
      if (ami) {
        const objets = liste.filter((q) => !q.sol); const m = objets.filter((q) => estMonument(q.type)).length; const b = new Set([...carteDuSol(liste).values()].map((c) => c.biome)).size;
        bas.replaceChildren(h('div', { class: 'jd-carte jd-bilan' }, h('b', {}, m ? pluriel(m, 'monument') : 'Pas encore de monument'), h('small', {}, [objets.length - m ? pluriel(objets.length - m, 'objet') : null, b ? pluriel(b, 'biome') : null].filter(Boolean).join(', '))));
        return;
      }
      const reste = aPlacer(); const n = reste.reduce((t, a) => t + a.n, 0);
      bas.replaceChildren(h('div', { class: 'jd-rangee' },
        h('button', { class: 'jd-carte jd-objets', 'data-jardin-objets': '', onClick: () => { son('tap'); mesObjets(); } },
          h('span', { class: 'jd-vignette' }, n ? imageObjet(nomImage(reste[0])) : icone('jardin', 26)),
          h('span', { class: 'jd-txt' }, h('b', {}, 'Mes objets'), h('small', {}, n ? `${n} à placer` : 'Tout est placé'))),
        bleu ? h('button', { class: 'jd-carte jd-prochain', 'data-jardin-plan': '', 'aria-label': `Prochain monument : ${ficheMonument(bleu.cle).nom}, ${Math.round(bleu.part * 100)} %`, onClick: () => { son('tap'); ficheChambre(bleu); } },
          h('span', { class: 'jd-vignette bleu' }, imageObjet(nomImage(bleu))),
          h('span', { class: 'jd-txt' }, h('b', {}, 'À gagner'), h('small', {}, `${Math.round(bleu.part * 100)} % acquis`), h('span', { class: 'jauge', 'aria-hidden': 'true' }, h('i', { style: `transform:scaleX(${bleu.part.toFixed(3)})` })))) : null));
    }
    const nuancier = (actuel, choisir) => h('div', { class: 'jd-biomes', role: 'group', 'aria-label': 'Choisir le sol' }, Object.entries(BIOMES).map(([id, nom]) => h('button', { class: id === actuel ? 'actif' : '', 'data-biome': id, 'aria-pressed': String(id === actuel), onClick: () => { son('tap'); choisir(id); } }, h('img', { src: adresse(`sol-${id}`), alt: '', draggable: 'false' }), h('span', {}, nom))));
    const barre = (titre, aide, ...reste) => h('div', { class: 'jd-carte jd-tenir', role: 'group', 'aria-label': titre }, h('p', {}, h('b', {}, titre), h('small', {}, aide)), ...reste);
    const REPOS = ami ? 10 : 4;
    function entrer() { document.body.classList.add('jd-pose'); bas.className = 'jd-bas pose'; scene.decaler(-70, 260); }
    function lacher() { enMain = null; pinceau = null; document.body.classList.remove('jd-pose'); scene.tenir(null); scene.decaler(REPOS, 260); relire(); repos(); }

    // --- Étaler : le terrain, l'allée et le ruisseau, une case après l'autre ------------------------------------------
    let pinceau = null;
    function etaler(type, biome = null) {
      const m = scene.milieu(); pinceau = { type, biome: biome || pinceau?.biome || 'prairie' }; enMain = null; entrer(); relire();
      scene.tenir({ type, pinceau: true, x: Math.floor(m[0]), y: Math.floor(m[1]), biome: pinceau.biome }); barrePinceau();
    }
    function barrePinceau() {
      const { type, biome } = pinceau; const reste = jardin().inv[type] || 0; const sol = type === 'terrain';
      bas.replaceChildren(barre(sol ? 'Ton terrain' : OBJETS[type].nom, reste ? `${pluriel(reste, 'case')} à poser` : sol ? 'Touche une case pour changer son biome' : 'Il n’en reste plus.',
        h('button', { class: 'bouton-or jd-fini', 'data-jardin-fini': '', onClick: () => { son('valide'); lacher(); o.envoyer(); } }, 'Terminé'),
        sol ? nuancier(biome, (b) => { pinceau.biome = b; scene.retoucher({ biome: b }); barrePinceau(); }) : null));
    }
    // Une case touchée : vide, on la pose ; d'un autre biome, on la repeint ; du même, on la reprend.
    function surCase(x, y) {
      if (!pinceau) return;
      const { type, biome } = pinceau; const ici = poses().filter((q) => x >= q.x && y >= q.y && x < q.x + q.n && y < q.y + q.n); const meme = ici.find((q) => q.type === type);
      let id = null;
      if (type === 'terrain') {
        const sujet = meme || ici.find((q) => !q.sol);
        if (biome !== 'mer' && ici.some((q) => OBJETS[q.type]?.marin)) return refuser('Ce qui flotte a besoin d’eau.');
        if (biome === 'mer' && ici.some((q) => OBJETS[q.type]?.raccord)) return refuser('Reprends d’abord le ruisseau ou l’allée.');
        if (sujet && sujet.biome !== biome) { peindre(sujet.id, biome); id = sujet.id; } else if (meme) ranger(meme.id); else if (sujet) return refuser('Ce sol est déjà en place.');
      } else if (meme) ranger(meme.id); else if (ici.some((q) => !q.sol)) return refuser('Il y a déjà quelque chose ici.');
      if (!meme && !id) {
        if (!(jardin().inv[type] > 0)) return refuser(type === 'terrain' ? 'Plus de case : la boutique en vend, et chaque séance finie en offre une.' : 'Il n’en reste plus. La boutique en vend toujours.');
        id = poser({ type, x, y, biome: type === 'terrain' ? biome : biomeConseille(type, x, y) });
        if (!id) return refuser('Impossible de poser ici.');
      }
      sauver(); vibrer(8); son(id ? 'carte' : 'retour'); relire(); if (id) scene.tomber(id); barrePinceau();
    }
    function refuser(txt) { son('ko'); toast(txt); }

    // --- Poser un objet ------------------------------------------------------------------------------------------------
    let enMain = null;
    // Le sol suit les cases voisines, tant qu'on ne l'a pas choisi soi-même.
    function surPlace(f) {
      if (!enMain || f.pinceau) return {};
      const l = poses().filter((q) => q.id !== f.id); const c = { surTerrain: surTerrain(f.type, f.x, f.y, l), biome: enMain.biomeChoisi || biomeConseille(f.type, f.x, f.y, l) };
      montrerSol({ ...f, ...c }); return c;
    }
    function montrerSol(f) {
      const zone = bas.querySelector('.jd-sol'); if (!zone) return;
      const libre = !f.surTerrain && !OBJETS[f.type]?.marin; zone.hidden = !libre;
      if (libre) zone.replaceChildren(nuancier(f.biome, (b) => { enMain.biomeChoisi = b; scene.retoucher({ biome: b }); montrerSol({ ...f, biome: b }); }));
    }
    function prendre(a) {
      // a : { cle } pour un monument gagné, { type } pour l'inventaire, { id } pour ce qui est déjà posé
      const type = a.type; if (OBJETS[type]?.suite) { etaler(type); return; }
      const m = scene.milieu(); let ou = a.id ? { x: a.x, y: a.y } : null;
      if (!ou && a.cle && bleu?.cle === a.cle) ou = { x: bleu.x, y: bleu.y };
      ou ||= placeLibre(type, Math.round(m[0] - cotes(type) / 2), Math.round(m[1] - cotes(type) / 2)) || placeLibre(type) || { x: 0, y: 0 };
      enMain = { ...a, biomeChoisi: null }; entrer();
      bas.replaceChildren(barre(nomObjet(a), 'Fais-le glisser, ou touche une case.', h('div', { class: 'jd-sol' }),
        h('div', { class: 'jd-tenir-actions' },
          h('button', { class: 'bouton-fantome', 'data-jardin-annuler': '', onClick: annuler }, 'Annuler'),
          h('button', { class: 'bouton-or', 'data-jardin-poser': '', onClick: valider }, 'Poser ici'))));
      scene.tenir({ id: a.id || null, type, or: Boolean(a.or), ...ou }); scene.situer(ou.x, ou.y);
      if (a.id) { scene.retoucher({ biome: a.biome }); montrerSol({ ...scene.tenu(), biome: a.biome }); }
      scene.viser(ou.x + cotes(type) / 2, ou.y + cotes(type) / 2, Math.max(.8, scene.camera().z));
    }
    function annuler() { son('retour'); lacher(); }
    function valider() {
      const f = scene.tenu(); if (!f || !enMain) return; const a = enMain;
      const id = poser({ id: a.id || null, cle: a.cle || null, type: a.type, x: f.x, y: f.y, biome: f.biome });
      if (!id) { refuser(OBJETS[a.type]?.marin ? 'Il lui faut de l’eau, ou une case vide.' : 'Il y a déjà quelque chose ici.'); return; }
      if (!a.id) suivre('jardin_pose', { objet: a.type });
      sauver(); vibrer(14); son(estMonument(a.type) ? 'sceau' : 'carte'); lacher(); scene.tomber(id); o.envoyer();
    }

    // --- Les fiches ------------------------------------------------------------------------------------------------
    const viserAuDessus = (q) => scene.viser(q.x + q.n / 2 + 1.6, q.y + q.n / 2 - 1.6, Math.max(.9, scene.camera().z));
    function ficheObjet(q) {
      son('carte'); scene.choisir(q.id); viserAuDessus(q);
      const mon = estMonument(q.type); const cle = mon && !ami ? q.id : null;
      const d = mon ? (cle ? ficheMonument(cle) : MONUMENTS[q.type]) : OBJETS[q.type];
      const origine = cle ? o.chambre(cle) : null; const cours = cle && d.arret ? o.fiche(cle, d.arret) : null;
      feuille(d.nom, (fermer) => [
        d.ref ? h('p', { class: 'jd-ref' }, d.ref) : null,
        d.txt ? h('p', {}, d.txt) : null,
        mon ? h('p', { class: 'jd-origine' }, origine ? (q.or ? `Gagné sans perdre une vie dans « ${origine.titre} » : ses bordures sont en or.` : `Gagné à l’audience de « ${origine.titre} ».`) : q.type === 'justice' ? null : ami ? 'Un monument se gagne à l’audience d’une chambre.' : null) : null,
        ami ? null : h('div', { class: 'jd-actions' },
          cours ? h('button', { class: 'bouton-or', 'data-jardin-fiche': '', onClick: () => { fermer(); cours(); } }, 'Revoir l’arrêt') : null,
          h('button', { class: cours ? 'bouton-fantome' : 'bouton-or', 'data-jardin-deplacer': '', onClick: () => { fermer(); prendre({ ...q }); } }, 'Déplacer'),
          h('button', { class: 'bouton-fantome', 'data-jardin-ranger': '', onClick: () => { fermer(); ranger(q.id); sauver(); son('tap'); relire(); repos(); o.envoyer(); } }, 'Ranger')),
      ], { classe: 'jd-fiche', fermee: () => scene.choisir(null) });
    }
    function ficheChambre(q) {
      viserAuDessus(q); const d = ficheMonument(q.cle);
      feuille(d.nom, (fermer) => [
        d.ref ? h('p', { class: 'jd-ref' }, d.ref) : null,
        h('p', {}, `Ce monument se dressera ici quand tu auras gagné l’audience de « ${q.titre} ». Sans perdre une vie, ses bordures seront en or.`),
        h('p', { class: 'jd-avance' }, h('span', { class: 'jauge', 'aria-hidden': 'true' }, h('i', { style: `transform:scaleX(${q.part.toFixed(3)})` })), h('b', {}, `${Math.round(q.part * 100)} %`)),
        h('div', { class: 'jd-actions' }, h('button', { class: 'bouton-or', 'data-jardin-chambre': '', onClick: () => { fermer(); o.ouvrirChambre(q.zone); } }, 'Continuer la chambre')),
      ], { classe: 'jd-fiche' });
    }
    function mesObjets() {
      const reste = aPlacer(); const posees = poses().filter((q) => !q.sol && !OBJETS[q.type]?.raccord);
      feuille('Mes objets', (fermer) => [
        reste.length ? h('ul', { class: 'jd-grille' }, reste.map((a) => h('li', {}, h('button', { 'data-jardin-prendre': a.cle || a.type, onClick: () => { fermer(); son('tap'); prendre(a); } },
          h('span', { class: 'jd-tuile' }, apercu(a.type, 108, 108, { or: a.or }), a.n > 1 ? h('span', { class: 'jd-nombre' }, `×${a.n}`) : null), h('span', { class: 'jd-nom' }, nomObjet(a))))))
          : h('p', { class: 'aide-claire' }, 'Tout est placé. La boutique du jardin change chaque jour à minuit.'),
        posees.length ? [h('h3', {}, 'Dans ton jardin'), h('ul', { class: 'jd-liste' }, posees.sort((a, b) => b.n - a.n).map((q) => h('li', {}, h('button', { onClick: () => { fermer(); ficheObjet(q); } }, h('span', { class: 'jd-vignette' }, imageObjet(nomImage(q))), h('span', {}, nomObjet(q))))))] : null,
      ]);
    }
    async function visites() {
      const corps = h('div', {}, h('p', { class: 'aide-claire' }, 'Chargement…'));
      const f = feuille('Visiter un jardin', () => corps);
      if (!o.connecte()) { corps.replaceChildren(h('p', {}, 'Connecte-toi et ajoute tes amis pour voir leur jardin.'), h('div', { class: 'jd-actions' }, h('button', { class: 'bouton-or', onClick: () => { f.fermer(); o.aller('profil'); } }, 'Ouvrir mon profil'))); return; }
      let amis; try { amis = (await o.mesAmis()).filter((a) => a.lien === 'ami'); } catch { corps.replaceChildren(h('p', {}, 'Il faut du réseau pour voir le jardin de tes amis.')); return; }
      const avec = amis.map((a) => ({ a, l: lireJardin(a.resume).filter((q) => !q.sol) })).sort((x, y) => y.l.length - x.l.length);
      corps.replaceChildren(avec.length ? h('ul', { class: 'jd-liste' }, avec.map(({ a, l }) => { const m = l.filter((q) => estMonument(q.type)); return h('li', {}, h('button', { disabled: !l.length, 'data-jardin-ami': a.id, onClick: () => { f.fermer(); son('carte'); o.aller('jardin', { ami: a, depuis: 'jardin' }); } },
        h('span', { class: 'jd-vignette' }, l.length ? imageObjet(nomImage(m[0] || l[0])) : icone('jardin', 24)), h('span', {}, h('b', {}, a.pseudo || 'Sans pseudo'), h('small', {}, l.length ? `${m.length ? pluriel(m.length, 'monument') : 'Aucun monument'}, ${pluriel(l.length - m.length, 'objet')}` : 'Son jardin est encore vide')))); }))
        : h('p', {}, 'Tu n’as pas encore d’ami ici. Le bouton Amis, en haut de l’écran, te donne ton code à partager.'));
    }
    function parler() {
      if (ami) return toast(`Lexou garde le jardin de ${ami.pseudo || 'ton ami'}.`);
      const n = Object.keys(jardin().gagnes).length; son('tap');
      toast(n ? `${pluriel(n, 'monument')} à ton palmarès. Le prochain se gagne à l’audience.` : 'Gagne l’audience d’une chambre, et son monument se dressera ici.');
    }

    // Cadre ce qui est posé, le plus près du milieu : tout y tient sans que les objets deviennent petits.
    function cadrer(ms) {
      const tri = liste.filter((q) => !q.sol).sort((a, b) => Math.hypot(a.x, a.y) - Math.hypot(b.x, b.y)); const l = tri.filter((q) => Math.hypot(q.x - tri[0].x, q.y - tri[0].y) < 7).slice(0, 7);
      if (!l.length) { scene.viser(.5, .5, .85, ms); return; }
      const mi = (f) => (Math.min(...l.map(f)) + Math.max(...l.map(f))) / 2; const dr = mi((q) => q.x + q.y + q.n); const ba = mi((q) => q.x - q.y);
      scene.viser((dr + ba) / 2, (dr - ba) / 2, .74, ms);
    }

    repos();
    o.montrer(page);
    scene = creerScene(canvas, options); scene.decaler(REPOS); scene.mesurer();
    if (camera && !ami) scene.fixer(camera); else cadrer(0);
    const garder = scene.camera; const actuelle = scene;
    quitter = () => { if (!ami) camera = garder(); document.body.classList.remove('jd-pose'); actuelle.arreter(); document.querySelectorAll('.jd-voile').forEach((v) => v.remove()); };
    if (premiere) accueillir(bienvenue, etaler);
    if (p.etaler) etaler(p.etaler);
    if (p.placer) { const a = aPlacer().find((q) => q.cle === p.placer || (!q.cle && q.type === p.placer)); if (a) prendre(a); }
    window.__jardin = { scene: () => scene, prendre, valider, etaler, surCase, liste: () => liste };
  }
  let quitter = null;

  async function accueillir(gagnes, etaler) {
    await attendre(duree(500)); if (!document.querySelector('.page-jardin')) return;
    feuille('Ton jardin', (fermer) => [
      h('p', {}, gagnes.length ? `${gagnes.length > 1 ? `Tes ${gagnes.length} audiences gagnées ont` : 'Ta première audience gagnée a'} déjà dressé ${gagnes.length > 1 ? 'leurs monuments' : 'son monument'}. Chaque nouvelle chambre en ajoutera un.` : 'Chaque audience gagnée y dresse un monument tiré d’un arrêt du cours.'),
      h('p', {}, 'Le terrain s’agrandit case par case, et tu choisis le biome de chacune. Entoure une case de son propre biome : il peut y arriver quelque chose. Chaque séance finie en offre une.'),
      h('div', { class: 'jd-actions' }, h('button', { class: 'bouton-or', 'data-jardin-commencer': '', onClick: () => { fermer(); son('tap'); etaler('terrain', 'sousbois'); } }, 'Poser mes six premières cases')),
    ], { classe: 'jd-fiche' });
  }

  // --- La boutique du jardin ------------------------------------------------------------------------------------------
  function boutique() {
    const r = rayonDuJour(); const inv = jardin().inv; jardin().vu = jour(); sauver();
    const reafficher = () => { const y = window.scrollY; boutique(); window.scrollTo(0, y); };
    const acheter = (a, lot = 1) => () => { if (!acheterObjet(a.type, lot)) return; suivre('jardin_achat', { objet: a.type, prix: lot > 1 ? LOT.prix : a.prix, promo: Boolean(a.remise) }); sauver(); son('jeton'); vibrer(10); o.adjuge(); reafficher(); o.envoyer(); };
    const bouton = (a) => h('button', { class: 'prix', 'data-jardin-achat': a.type, disabled: etat.jetons < a.prix, onClick: acheter(a), 'aria-label': `Acheter ${a.nom} pour ${o.monnaie(a.prix)}${a.remise ? ` au lieu de ${a.plein}` : ''}` }, h('i', { class: 'jeton' }), a.prix, a.remise ? h('s', {}, a.plein) : null);
    const placer = (a) => (inv[a.type] > 0 ? h('button', { class: 'jd-placer', 'data-jardin-placer': a.type, onClick: () => { son('tap'); o.fixerSens('arriere'); o.aller('jardin', a.suite ? { etaler: a.type } : { placer: a.type }); } }, inv[a.type] > 1 ? `Placer (${inv[a.type]})` : 'Placer') : null);
    const v = r.vedette; const [terrain, ...chemins] = r.permanents; const ou = (a) => `${BIOMES[a.biome]}${a.n === 2 ? ', quatre cases' : ''}`;
    const article = (a) => h('li', {}, h('span', { class: 'jd-scene' }, apercu(a.type, 168, 128)), h('b', {}, a.nom), h('small', {}, a.suite ? a.txt : ou(a)), h('span', { class: 'jd-achats' }, bouton(a), placer(a)));
    o.montrer(o.barreHaut(), sousOnglets('boutique-jardin'), h('section', { class: 'page page-boutique page-boutique-jardin' },
      h('h1', {}, 'La boutique du jardin'),
      h('p', { class: 'page-sous' }, `Un objet par biome, renouvelé chaque jour. Prochain changement dans ${avantMinuit()}.`),
      h('article', { class: 'jd-vedette' },
        h('span', { class: 'jd-scene' }, apercu(v.type, 340, 210, {}), v.remise ? h('span', { class: 'jd-remise' }, `−${v.remise} %`) : null),
        h('h2', {}, v.nom), v.ref ? h('p', { class: 'jd-ref' }, v.ref) : null, h('p', {}, v.txt), h('p', { class: 'jd-ou' }, ou(v)), h('div', { class: 'jd-vedette-actions' }, bouton(v), placer(v))),
      h('h2', { class: 'jd-rayon' }, 'Agrandir le terrain'),
      h('article', { class: 'jd-terrain' },
        h('span', { class: 'jd-scene' }, apercu('terrain', 340, 190)),
        h('p', {}, 'Une case, le biome de ton choix, et tu peux en changer. Au cœur d’un grand biome, il arrive des surprises.'),
        h('div', { class: 'jd-vedette-actions' },
          h('button', { class: 'prix', 'data-jardin-achat': 'terrain', disabled: etat.jetons < terrain.prix, onClick: acheter(terrain), 'aria-label': `Acheter une case pour ${o.monnaie(terrain.prix)}` }, '1 case', h('i', { class: 'jeton' }), terrain.prix),
          h('button', { class: 'prix', 'data-jardin-lot': '', disabled: etat.jetons < LOT.prix, onClick: acheter(terrain, LOT.n), 'aria-label': `Acheter ${LOT.n} cases pour ${o.monnaie(LOT.prix)}` }, `${LOT.n} cases`, h('i', { class: 'jeton' }), LOT.prix),
          placer(terrain))),
      h('h2', { class: 'jd-rayon' }, 'Relier les cases'),
      h('ul', { class: 'jd-etal' }, chemins.map(article)),
      h('h2', { class: 'jd-rayon' }, 'Aujourd’hui seulement'),
      h('ul', { class: 'jd-etal' }, r.autres.map(article))));
  }

  // À la fin d'une séance : la case de terrain gagnée.
  const offerte = () => h('button', { class: 'res-terrain', 'data-case-offerte': '', onClick: () => { son('tap'); o.fixerSens('avant'); o.aller('jardin', { etaler: 'terrain' }); } }, portrait([{ type: 'terrain', x: 0, y: 0, biome: 'prairie' }], 64, 48, { marge: 3 }), h('span', {}, h('b', {}, 'Une case de terrain'), h('small', {}, 'À poser dans ton jardin')), icone('chevron', 20));

  // Après une audience gagnée : le monument, et de quoi le poser tout de suite.
  function gagne(cles) {
    return cles.map((cle) => { const d = ficheMonument(cle); const or = jardin().gagnes[cle] === 2; return h('section', { class: 'res-monument', 'data-monument': cle },
      h('span', { class: 'jd-scene' }, apercu(typeDe(cle), 150, 160, { or })),
      h('div', {}, h('small', {}, or ? 'Nouveau monument, bordé d’or' : 'Nouveau monument'), h('h2', {}, d.nom), d.ref ? h('p', {}, d.ref) : null,
        h('button', { class: 'bouton-or', 'data-monument-placer': '', onClick: () => { o.fixerSens('avant'); o.aller('jardin', { placer: cle }); } }, 'Placer dans mon jardin'))); });
  }
  return { ouvrir, boutique, sousOnglets, gagne, offerte, partir: () => { quitter?.(); quitter = null; } };
}
