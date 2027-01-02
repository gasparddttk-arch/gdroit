// L'écran du jardin : la scène en plein écran, et autour d'elle les boutons, les fiches et la pose des objets.
// main.js fournit ses outils (navigation, fiches de cours, amis) ; tout ce qui concerne le jardin est ici.
import { h, toast, effets, attendre, duree } from './ui.js';
import { icone } from './visuels.js';
import { son, vibrer } from './sons.js';
import { etat, sauver, jour } from './state.js';
import { images } from './images.js';
import { skinPorte } from './chouette.js';
import { noter as suivre } from './suivi.js';
import { creerScene, adresse, nomImage } from './jardin-scene.js';
import { REPERES } from './jardin-reperes.js';
import { OBJETS, jardin, recolter, aPlacer, poses, poser, ranger, peutPoser, placeLibre, rayonDuJour, acheterObjet, avantMinuit, lireJardin, ficheMonument, typeDe, estMonument, cotes, MONUMENTS } from './jardin.js';

const SKINS_FIXES = ['alcoolique', 'bosslady', 'goumin', 'loco', 'nana', 'noel', 'performative', 'survet', 'tung'];
const pluriel = (n, un, plusieurs = `${un}s`) => `${n} ${n > 1 ? plusieurs : un}`;

export function creerEcranJardin(o) {
  let camera = null; // la vue est gardée d'une visite à l'autre
  let scene = null;
  // L'ombre tombe à droite : on recentre chaque image sur l'objet, pas sur son cadre.
  const imageObjet = (nom, classe = '') => h('img', { class: `jd-img ${classe}`, style: `--decale:${REPERES[nom] ? Math.round((.5 - REPERES[nom][2] / REPERES[nom][0]) * 100) : 0}%`, src: adresse(nom), alt: '', draggable: 'false', decoding: 'async', loading: 'lazy' });

  // Le prochain monument : celui de la chambre en cours, dessiné en bleu sur le terrain.
  function plan() {
    const c = o.chambreEnCours(); if (!c || jardin().gagnes[c.cle]) return null;
    const type = typeDe(c.cle); const p = placeLibre(type);
    return p ? { ...c, id: 'plan', type, plan: true, n: 2, plat: false, ...p } : null;
  }
  function personnage(liste) {
    const skin = skinPorte(); const im = new Image(); im.src = images.mascotte || (SKINS_FIXES.includes(skin) ? `img/skins/${skin}.webp` : 'img/chouette/debout.webp');
    const libre = (x, y) => !liste.some((p) => x < p.x + p.n && x + 1 > p.x && y < p.y + p.n && y + 1 > p.y);
    // Devant les objets plutôt que derrière eux.
    for (let r = 1; r < 9; r++) for (let d = 0; d <= r; d++) for (const [x, y] of [[r - d, -d], [r - d, d - 1]]) if (libre(x, y) && libre(x + 1, y) && libre(x, y - 1)) return { image: im, x, y };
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
        // Première ouverture : les chambres déjà gagnées se dressent d'un coup, et Lexou offre de quoi commencer.
        premiere = true; j.ouvert = jour(); j.inv.tilleul = (j.inv.tilleul || 0) + 1; j.inv.rosiers = (j.inv.rosiers || 0) + 1;
        bienvenue = aPlacer().filter((a) => a.cle && a.cle !== p.placer);
        for (const a of bienvenue) { const l = placeLibre(a.type); if (l) poser({ cle: a.cle, type: a.type, ...l }); }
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
    const page = h('section', { class: `page-jardin ${ami ? 'visite' : ''}` }, canvas, h('div', { class: 'jd-haut' }, haut, cote), bas);

    scene?.arreter();
    let liste = []; let bleu = null;
    const relire = () => { liste = visite || poses(); bleu = ami ? null : plan(); if (bleu) liste = [...liste, bleu]; options.lexou = personnage(liste); scene?.redessiner(); };
    const options = { objets: () => liste, lexou: null, doux: !effets(), surObjet: (q) => (q ? (q.plan ? ficheChambre(q) : ficheObjet(q)) : null), surLexou: parler, surGlisse: (oui) => page.classList.toggle('glisse', oui), surFantome: (ok) => { const b = bas.querySelector('[data-jardin-poser]'); if (b) b.disabled = !ok; }, surTouche: (t) => { if (!scene.tenu()) return; if (t === 'Enter') valider(); else annuler(); } };
    relire();

    // --- En bas de l'écran ---------------------------------------------------------------------------------------
    function repos() {
      bas.className = 'jd-bas'; 
      if (ami) {
        const m = liste.filter((q) => estMonument(q.type)).length;
        bas.replaceChildren(h('div', { class: 'jd-carte jd-bilan' }, h('b', {}, m ? pluriel(m, 'monument') : 'Pas encore de monument'), h('small', {}, liste.length - m ? `et ${pluriel(liste.length - m, 'objet')}` : 'Touche un objet pour lire son histoire.')));
        return;
      }
      const reste = aPlacer(); const n = reste.reduce((t, a) => t + a.n, 0); const promo = rayonDuJour()[0];
      bas.replaceChildren(
        bleu ? h('button', { class: 'jd-carte jd-prochain', 'data-jardin-plan': '', onClick: () => { son('tap'); ficheChambre(bleu); } },
          h('span', { class: 'jd-vignette bleu' }, imageObjet(nomImage(bleu))),
          h('span', { class: 'jd-txt' }, h('small', {}, 'Prochain monument'), h('b', {}, ficheMonument(bleu.cle).nom), h('span', { class: 'jauge', 'aria-hidden': 'true' }, h('i', { style: `transform:scaleX(${bleu.part.toFixed(3)})` }))),
          h('strong', {}, `${Math.round(bleu.part * 100)} %`)) : null,
        h('div', { class: 'jd-rangee' },
          h('button', { class: 'jd-carte jd-objets', 'data-jardin-objets': '', onClick: () => { son('tap'); mesObjets(); } },
            h('span', { class: 'jd-vignette' }, n ? imageObjet(nomImage(reste[0])) : icone('jardin', 26)),
            h('span', { class: 'jd-txt' }, h('b', {}, 'Mes objets'), h('small', {}, n ? `${n} à placer` : 'Tout est placé'))),
          h('button', { class: 'jd-carte jd-boutique', 'data-jardin-boutique': '', onClick: () => { son('tap'); o.aller('boutique'); } },
            h('span', { class: 'jd-vignette' }, imageObjet(promo.type)),
            h('span', { class: 'jd-txt' }, h('b', {}, 'Boutique'), h('small', {}, promo.remise ? `Promo −${promo.remise} %` : `Change dans ${avantMinuit()}`)))));
    }

    // --- Poser ---------------------------------------------------------------------------------------------------
    let enMain = null;
    function prendre(a) {
      // a : { cle } pour un monument gagné, { type } pour l'inventaire, { id } pour ce qui est déjà posé
      const type = a.type; const m = scene.milieu(); let ou = a.id ? { x: a.x, y: a.y } : null;
      if (!ou && a.cle && bleu?.cle === a.cle) ou = { x: bleu.x, y: bleu.y };
      ou ||= a.pres && peutPoser(type, a.pres.x, a.pres.y) ? a.pres : placeLibre(type, Math.round(m[0] - cotes(type) / 2), Math.round(m[1] - cotes(type) / 2)) || placeLibre(type) || { x: 0, y: 0 };
      enMain = a; document.body.classList.add('jd-pose');
      bas.className = 'jd-bas pose';
      bas.replaceChildren(h('div', { class: 'jd-carte jd-tenir', role: 'group', 'aria-label': 'Placer l’objet' },
        h('p', {}, h('b', {}, a.cle || estMonument(type) ? ficheMonument(a.cle || a.id).nom : OBJETS[type].nom), h('small', {}, 'Fais-le glisser, ou touche une case.')),
        h('div', { class: 'jd-tenir-actions' },
          h('button', { class: 'bouton-fantome', 'data-jardin-annuler': '', onClick: annuler }, 'Annuler'),
          h('button', { class: 'bouton-or', 'data-jardin-poser': '', onClick: valider }, 'Poser ici'))));
      scene.tenir({ id: a.id || null, type, or: Boolean(a.or), ...ou });
      scene.viser(ou.x + cotes(type) / 2, ou.y + cotes(type) / 2, Math.max(.8, scene.camera().z));
    }
    function lacher() { enMain = null; document.body.classList.remove('jd-pose'); scene.tenir(null); relire(); repos(); }
    function annuler() { son('retour'); lacher(); }
    function valider() {
      const f = scene.tenu(); if (!f || !enMain) return; const a = enMain;
      const id = poser({ id: a.id || null, cle: a.cle || null, type: a.type, x: f.x, y: f.y });
      if (!id) { son('ko'); toast('Il y a déjà quelque chose ici.'); return; }
      if (!a.id) suivre('jardin_pose', { objet: a.type });
      sauver(); vibrer(14); son(estMonument(a.type) ? 'sceau' : 'carte'); lacher(); scene.tomber(id); o.envoyer();
      // Les dalles se posent à la suite, sans rouvrir la liste.
      if (!a.id && OBJETS[a.type]?.plat && jardin().inv[a.type] > 0) {
        const d = a.dernier ? { x: f.x - a.dernier.x, y: f.y - a.dernier.y } : { x: 1, y: 0 }; const pas = Math.abs(d.x) + Math.abs(d.y) === 1 ? d : { x: 1, y: 0 };
        prendre({ type: a.type, dernier: { x: f.x, y: f.y }, pres: { x: f.x + pas.x, y: f.y + pas.y } });
      }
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
      const reste = aPlacer(); const posees = poses();
      feuille('Mes objets', (fermer) => [
        reste.length ? h('ul', { class: 'jd-grille' }, reste.map((a) => h('li', {}, h('button', { 'data-jardin-prendre': a.cle || a.type, onClick: () => { fermer(); son('tap'); prendre(a); } },
          h('span', { class: 'jd-tuile' }, imageObjet(nomImage(a)), a.n > 1 ? h('span', { class: 'jd-nombre' }, `×${a.n}`) : null), h('span', { class: 'jd-nom' }, a.cle ? ficheMonument(a.cle).nom : OBJETS[a.type].nom)))))
          : h('p', { class: 'aide-claire' }, 'Tout est placé. La boutique change chaque jour à minuit.'),
        posees.length ? [h('h3', {}, 'Dans ton jardin'), h('ul', { class: 'jd-liste' }, posees.filter((q) => !q.plat).sort((a, b) => b.n - a.n).map((q) => h('li', {}, h('button', { onClick: () => { fermer(); ficheObjet(q); } }, h('span', { class: 'jd-vignette' }, imageObjet(nomImage(q))), h('span', {}, estMonument(q.type) ? ficheMonument(q.id).nom : OBJETS[q.type].nom)))))] : null,
      ]);
    }
    async function visites() {
      const corps = h('div', {}, h('p', { class: 'aide-claire' }, 'Chargement…'));
      const f = feuille('Visiter un jardin', () => corps);
      if (!o.connecte()) { corps.replaceChildren(h('p', {}, 'Connecte-toi et ajoute tes amis pour voir leur jardin.'), h('div', { class: 'jd-actions' }, h('button', { class: 'bouton-or', onClick: () => { f.fermer(); o.aller('profil'); } }, 'Ouvrir mon profil'))); return; }
      let amis; try { amis = (await o.mesAmis()).filter((a) => a.lien === 'ami'); } catch { corps.replaceChildren(h('p', {}, 'Il faut du réseau pour voir le jardin de tes amis.')); return; }
      const avec = amis.map((a) => ({ a, l: lireJardin(a.resume) })).sort((x, y) => y.l.length - x.l.length);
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
      const l = liste.filter((q) => !q.plat).sort((a, b) => Math.hypot(a.x, a.y) - Math.hypot(b.x, b.y)).slice(0, 7);
      if (!l.length) { scene.viser(.5, .5, .85, ms); return; }
      const mi = (f) => (Math.min(...l.map(f)) + Math.max(...l.map(f))) / 2; const dr = mi((q) => q.x + q.y + q.n); const ba = mi((q) => q.x - q.y);
      scene.viser((dr + ba) / 2, (dr - ba) / 2, .74, ms);
    }

    repos();
    o.montrer(page);
    scene = creerScene(canvas, options); scene.decaler(ami ? 10 : -34); scene.mesurer();
    if (camera && !ami) scene.fixer(camera); else cadrer(0);
    const garder = scene.camera; const actuelle = scene;
    quitter = () => { if (!ami) camera = garder(); document.body.classList.remove('jd-pose'); actuelle.arreter(); document.querySelectorAll('.jd-voile').forEach((v) => v.remove()); };
    if (premiere) accueillir(bienvenue, prendre);
    if (p.placer) { const a = aPlacer().find((q) => q.cle === p.placer || (!q.cle && q.type === p.placer)); if (a) prendre(a); }
    window.__jardin = { scene: () => scene, prendre, valider, liste: () => liste };
  }
  let quitter = null;

  async function accueillir(gagnes, prendre) {
    await attendre(duree(500)); if (!document.querySelector('.page-jardin')) return;
    feuille('Ton jardin', (fermer) => [
      h('p', {}, gagnes.length ? `${gagnes.length > 1 ? `Tes ${gagnes.length} audiences gagnées ont` : 'Ta première audience gagnée a'} déjà dressé ${gagnes.length > 1 ? 'leurs monuments' : 'son monument'}. Chaque nouvelle chambre en ajoutera un.` : 'Chaque audience gagnée y dresse un monument tiré d’un arrêt du cours.'),
      h('p', {}, 'Le reste s’achète avec tes jetons : la boutique change tous les jours, et tes amis peuvent venir voir.'),
      h('div', { class: 'jd-actions' }, h('button', { class: 'bouton-or', 'data-jardin-commencer': '', onClick: () => { fermer(); son('tap'); prendre({ type: 'tilleul', n: 1 }); } }, 'Planter le tilleul offert par Lexou')),
    ], { classe: 'jd-fiche' });
  }

  // --- Dans la boutique -------------------------------------------------------------------------------------------
  function rayon(reafficher) {
    const [vedette, ...autres] = rayonDuJour(); const inv = jardin().inv;
    const acheter = (a) => () => { if (!acheterObjet(a.type)) return; suivre('jardin_achat', { objet: a.type, prix: a.prix, promo: Boolean(a.remise) }); sauver(); son('jeton'); vibrer(10); o.adjuge(); reafficher(); o.envoyer(); };
    const bouton = (a) => h('button', { class: 'prix', 'data-jardin-achat': a.type, disabled: etat.jetons < a.prix, onClick: acheter(a), 'aria-label': `Acheter ${a.nom} pour ${o.monnaie(a.prix)}${a.remise ? ` au lieu de ${a.plein}` : ''}` }, h('i', { class: 'jeton' }), a.prix, a.remise ? h('s', {}, a.plein) : null);
    const placer = (a) => (inv[a.type] > 0 ? h('button', { class: 'jd-placer', 'data-jardin-placer': a.type, onClick: () => { son('tap'); o.aller('jardin', { placer: a.type }); } }, inv[a.type] > 1 ? `Placer (${inv[a.type]})` : 'Placer') : null);
    return [
      h('p', { class: 'aide-claire' }, `Quatre objets par jour, et les dalles. Ils changent dans ${avantMinuit()} et reviennent tous dans la semaine.`),
      h('article', { class: 'jd-vedette' },
        h('span', { class: 'jd-scene' }, imageObjet(vedette.type), vedette.remise ? h('span', { class: 'jd-remise' }, `−${vedette.remise} %`) : null),
        h('h3', {}, vedette.nom), vedette.ref ? h('p', { class: 'jd-ref' }, vedette.ref) : null, h('p', {}, vedette.txt), h('div', { class: 'jd-vedette-actions' }, bouton(vedette), placer(vedette))),
      h('ul', { class: 'jd-etal' }, autres.map((a) => h('li', {}, h('span', { class: 'jd-scene' }, imageObjet(a.type)), h('b', {}, a.nom), a.n === 2 ? h('small', {}, 'Quatre cases') : null, bouton(a), placer(a)))),
    ];
  }

  // Après une audience gagnée : le monument, et de quoi le poser tout de suite.
  function gagne(cles) {
    return cles.map((cle) => { const d = ficheMonument(cle); const or = jardin().gagnes[cle] === 2; return h('section', { class: 'res-monument', 'data-monument': cle },
      h('span', { class: 'jd-scene' }, imageObjet(nomImage({ type: typeDe(cle), or }))),
      h('div', {}, h('small', {}, or ? 'Nouveau monument, bordé d’or' : 'Nouveau monument'), h('h2', {}, d.nom), d.ref ? h('p', {}, d.ref) : null,
        h('button', { class: 'bouton-or', 'data-monument-placer': '', onClick: () => { o.fixerSens('avant'); o.aller('jardin', { placer: cle }); } }, 'Placer dans mon jardin'))); });
  }
  return { ouvrir, rayon, gagne, partir: () => { quitter?.(); quitter = null; } };
}
