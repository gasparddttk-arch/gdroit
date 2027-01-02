// Tests de bout en bout sur écran d'iPhone : parties complètes, série, boutique, sauvegarde, mode avion.
const path = require('path');
const fs = require('fs');
const globalModules = path.resolve(process.execPath, '../../lib/node_modules');
if (fs.existsSync(globalModules) && !module.paths.includes(globalModules)) {
  module.paths.push(globalModules);
}
const { chromium, devices } = require('playwright');
const assert = require('assert');
const os = require('os');
const cp = require('child_process');
const serveur = require('./serveur.cjs');

const args = process.argv.slice(2);
const seulIdx = args.indexOf('--seul');
const filtreSeul = seulIdx !== -1 ? args[seulIdx + 1] : null;
const groupeIdx = args.indexOf('--groupe');
const filtreGroupe = groupeIdx !== -1 ? parseInt(args[groupeIdx + 1], 10) : null;
const isParallele = args.includes('--parallele');
const portIdx = args.indexOf('--port');
const PORT_PAR_DEFAUT = portIdx !== -1 ? parseInt(args[portIdx + 1], 10) : 8124;

const CAP = 'tests/captures/';
let tDernier = Date.now();
const dureesBlocs = [];
const log = (...a) => {
  const texte = a.map((x) => (typeof x === 'object' ? JSON.stringify(x) : String(x))).join(' ');
  const s = ((Date.now() - tDernier) / 1000).toFixed(1);
  tDernier = Date.now();
  dureesBlocs.push({ texte, s: parseFloat(s) });
  console.log(...a, `(${s}s)`);
};

const normaliser = (s) => (s || '').toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '');
const matchSeul = (nom) => !filtreSeul || normaliser(nom).includes(normaliser(filtreSeul));

// Le bon plan et l'architecte demandent d'abord le type de sujet.
async function ouvrirMode(p, m, genre = 'hasard') {
  await p.locator(`.role-ligne[data-mode="${m}"]`).click();
  if (m === 'plan' || m === 'architecte') await p.locator(`.boite-genre [data-genre="${genre}"]`).click();
}
async function etat(p) { return p.evaluate(() => JSON.parse(JSON.stringify(window.__app.etat()))); }

// Aucun texte technique ne doit jamais apparaître à l'écran.
async function textePropre(p) {
  const tache = await p.evaluate(() => (document.body.innerText.match(/\b(null|undefined|NaN)\b|\[object/) || [null])[0]);
  if (tache) console.log("CONTEXTE", await p.evaluate(() => { const t = document.body.innerText; const i = t.search(/\b(null|undefined|NaN)\b/); return t.slice(Math.max(0, i - 120), i + 40); }));
  assert.equal(tache, null, `Texte technique affiché : ${tache}`);
}

async function verifierContrasteOptions(p) {
  const resultats = await p.evaluate(() => {
    function parseRgb(color) {
      const m = color.match(/rgba?\((\d+),\s*(\d+),\s*(\d+)/);
      if (!m) return [255, 255, 255];
      return [parseInt(m[1], 10), parseInt(m[2], 10), parseInt(m[3], 10)];
    }
    function luminance(rgb) {
      const a = rgb.map((v) => {
        v /= 255;
        return v <= 0.03928 ? v / 12.92 : Math.pow((v + 0.055) / 1.055, 2.4);
      });
      return a[0] * 0.2126 + a[1] * 0.7152 + a[2] * 0.0722;
    }
    function contraste(rgb1, rgb2) {
      const l1 = luminance(rgb1);
      const l2 = luminance(rgb2);
      return (Math.max(l1, l2) + 0.05) / (Math.min(l1, l2) + 0.05);
    }
    function getCouleurFond(el) {
      let cur = el;
      while (cur && cur !== document.body) {
        const bg = window.getComputedStyle(cur).backgroundColor;
        if (bg && bg !== 'transparent' && !bg.startsWith('rgba(0, 0, 0, 0)')) {
          const m = bg.match(/rgba?\((\d+),\s*(\d+),\s*(\d+)(?:,\s*([\d.]+))?\)/);
          if (m && (m[4] === undefined || parseFloat(m[4]) > 0.5)) {
            return [parseInt(m[1]), parseInt(m[2]), parseInt(m[3])];
          }
        }
        cur = cur.parentElement;
      }
      return [10, 14, 34];
    }
    const options = [...document.querySelectorAll('.option:not(.retire)')];
    return options.map((opt) => {
      const t = opt.querySelector('.option-t') || opt;
      const st = window.getComputedStyle(t);
      const colTexte = parseRgb(st.color);
      const colFond = getCouleurFond(opt);
      const ratio = contraste(colTexte, colFond);
      const opacite = parseFloat(st.opacity) * parseFloat(window.getComputedStyle(opt).opacity);
      return { ratio, opacite };
    });
  });
  assert(resultats.length > 0, 'options trouvées pour vérification de contraste');
  for (const { ratio, opacite } of resultats) {
    assert(ratio >= 4.5, `Contraste insuffisant (${ratio.toFixed(2)}:1, attendu >= 4.5:1)`);
    assert(opacite >= 0.95, `Opacité réduite sur le texte (${opacite})`);
  }
}

// Touche un élément pour de vrai ; s'il vient de disparaître, on passe.
async function toucher(e) { try { await e.click({ timeout: 900 }); return true; } catch { return false; } }

// Joue jusqu'à l'écran de résultats, en touchant ce qui est disponible.
// Le sceau du jour demande une séance réussie : le robot joue juste, sauf demande contraire.

// Les jeux de la L1, joués juste grâce aux repères du mode test. Renvoie vrai si un geste a été fait.
const pasL1 = (p) => p.evaluate(() => {
  const clic = (e) => { if (!e) return false; e.click(); return true; };
  const q = (s) => document.querySelector(s);
  // L'atelier du cas pratique : surligner les faits utiles, remplir le plan dans l'ordre, brancher les bons faits.
  const segs = [...document.querySelectorAll('.at-seg:not(.fige)')];
  if (segs.length) { for (const x of segs) if (x.dataset.utile === 'true' && !x.classList.contains('surligne')) x.click(); return clic(q('.pied .cta')); }
  const plan = q('.at-plan li.cible');
  if (plan && q('.at-pile')) { const k = document.querySelectorAll('.at-plan li.plein').length; return clic(q(`.at-pile .at-carte-p[data-p="p${k + 1}"]`)); }
  const atJ = q('.at-jeton[data-ok="true"]'); if (atJ) return clic(atJ);
  const sc = q('.sc-choix[data-ok="true"]:not([disabled])'); if (sc) return clic(sc);
  if (q('.scene .pied button')) return false;
  const carte = q('.tri-carte[data-bon]:not(.tamponnee)'); if (carte) return clic(q(`.tri-bord[data-bord="${carte.dataset.bon}"]`));
  const grille = q('.mot-grille');
  if (grille && !grille.querySelector('.retourne') && !grille.querySelector('.pleine')) { for (const l of grille.dataset.mot) q(`.mot-touche[data-touche="${l}"]`).click(); return clic(q('.mot-touche[data-touche="OK"]')); }
  const piece = q('.rg-piece[data-bon]'); if (piece) return clic(q(`.rg-colonne[data-col="${piece.dataset.bon}"]`));
  const med = q('.qad-medaillon[data-ok="true"]:not([disabled])'); if (med) return clic(med);
  // Droit constitutionnel : l'architecte, le nuancier, la plume.
  const ar = q('.ecran.pouvoirs[data-reste]');
  if (ar && q('.ar-organe')) { const reste = JSON.parse(ar.dataset.reste); if (reste.length) { const [de, a, t] = reste[0]; q(`.ar-organe[data-id="${de}"]`).click(); q(`.ar-organe[data-id="${a}"]`).click(); const c = q(`.ar-choix[data-type="${t}"]`); return clic(c); } }
  const jeton = q('.nu-jeton[data-bon]'); if (jeton && !jeton.style.opacity) return clic(q(`.nu-zone[data-k="${jeton.dataset.bon}"]`));
  const trou = q('.pl-trou.cible'); if (trou) return clic(q(`.pl-tuile[data-mot="${trou.dataset.m}"]:not([disabled])`));
  const sceau = q('.pl-sceau[data-ok="true"]:not([disabled])'); if (sceau) return clic(sceau);
  const memPret = q('.mem-pret'); if (memPret) return clic(memPret);
  const cartes = [...document.querySelectorAll('.mem-carte:not(.trouvee):not(.ouverte)')];
  if (cartes.length && !document.querySelector('.mem-carte.ouverte:not(.trouvee)')) { const a = cartes[0]; const b2 = cartes.find((c) => c !== a && c.dataset.paire === a.dataset.paire); a.click(); b2.click(); return true; }
  return false;
});

async function jouer(p, { capture = false, auHasard = false, max = 1500 } = {}) {
  if (!auHasard && !capture) return jouerParfait(p);
  const vus = new Set();
  for (let n = 0; n < max; n++) {
    await textePropre(p);
    if (await p.$('.resultats')) return;
    if (capture) {
      const nom = await p.evaluate(() => (['.tri', '.mot', '.rangement', '.quiadit', '.scanner', '.memory', '.paires', '.puzzle', '.libre', '.trous', '.qcm', '.bonplan', '.architecte', '.fin-epreuve'].find((s) => document.querySelector(s)) || '').slice(1));
      if (nom && !vus.has(nom)) { vus.add(nom); await p.screenshot({ path: `${CAP}${capture}-${nom}.png` }); }
    }
    if (await pasL1(p)) { await p.waitForTimeout(120); continue; }
    // Dans la séance seulement : le pied des résultats ramènerait au Palais avant que le test ne les voie.
    const pied = await p.$('.scene .pied button:not([disabled])');
    if (pied) { await toucher(pied); await p.waitForTimeout(15); continue; }
    const pieceSelect = await p.$('.banc-piece.selectionnee, .banc-piece-posee.selectionnee');
    if (pieceSelect) {
      const caseCible = await p.$('.banc-case.vide, button.case-plan.vide, .banc-ecart');
      if (caseCible) { await toucher(caseCible); await p.waitForTimeout(15); continue; }
    }
    const pieceBanc = await p.$('.banc-reserve .banc-piece');
    if (pieceBanc) { await toucher(pieceBanc); await p.waitForTimeout(15); continue; }
    const sel = ['.chip:not([disabled]):not(.reussi)', '.option:not([disabled])', '.vers:not(.occupe)', 'button.case-plan:not(.pleine)', 'button.decision', '.etiquette-mot:not([disabled])', '.piece-syllo'];
    let fait = false;
    for (const s of sel) {
      const e = await p.$(s);
      if (!e) continue;
      fait = await toucher(e);
      if (fait && s.startsWith('.chip')) {
        const cartes = await p.$$('.carte-paire:not([disabled])');
        for (const c of cartes) { await toucher(c); await p.waitForTimeout(5); if (await p.evaluate(() => !document.querySelector('.chip.vise'))) break; }
      }
      break;
    }
    if (!fait) await p.waitForTimeout(60);
  }
  throw new Error('Partie non terminée');
}

// Joue en donnant les bonnes réponses, grâce aux repères du mode test.
async function jouerParfait(p) {
  for (let n = 0; n < 2500; n++) {
    await textePropre(p);
    if (await p.$('.resultats')) return;
    if (await pasL1(p)) { await p.waitForTimeout(120); continue; }
    const fait = await p.evaluate(() => {
      const clic = (e) => { e.click(); return true; };
      const rail = document.querySelector('.plans-rail'); const bon = document.querySelector('.plan-carte[data-ok="true"]');
      if (rail && bon && !document.querySelector('.plan-carte.juste') && !bon.classList.contains('centree')) { rail.scrollLeft = bon.offsetLeft - rail.firstChild.offsetLeft; return false; }
      const memPret = document.querySelector('.mem-pret'); if (memPret) return clic(memPret);
      const pied = document.querySelector('.scene .pied button:not([disabled])'); if (pied) return clic(pied);
      const chip = document.querySelector('.chip:not([disabled]):not(.reussi)');
      if (chip) {
        if (!chip.classList.contains('vise')) chip.click();
        const cible = document.querySelector(`.carte-paire[data-id="${chip.dataset.id}"]:not([disabled])`);
        return cible ? clic(cible) : false;
      }
      const opt = document.querySelector('.option[data-ok="true"]:not([disabled])'); if (opt) return clic(opt);
      const trou = document.querySelector('.trou.cible');
      if (trou) return clic(document.querySelector(`.etiquette-mot[data-mot="${trou.dataset.m}"]:not([disabled])`));
      const decision = document.querySelector('.decision');
      if (decision) { const c = document.querySelector(`.jalon-case[data-i="${decision.dataset.rang}"]`); return clic(c.classList.contains('cible') ? decision : c); }
      const caseS = document.querySelector('.case-syllo.cible');
      if (caseS) return clic(document.querySelector(`.piece-syllo[data-k="${caseS.dataset.k}"][data-ok="true"]`));
      const pieceSelect = document.querySelector('.banc-piece.selectionnee, .banc-piece-posee.selectionnee');
      if (pieceSelect) {
        const ecart = document.querySelector('.banc-ecart');
        if (pieceSelect.dataset.cle === 'piege' || pieceSelect.dataset.case === 'leurre') {
          return clic(ecart);
        }
        if (pieceSelect.dataset.cle) {
          const c = document.querySelector(`.banc-case[data-k="${pieceSelect.dataset.cle}"]`);
          return clic(c);
        }
        if (pieceSelect.dataset.case) {
          const c = document.querySelector(`.banc-case[data-c="${pieceSelect.dataset.case}"], .case-plan[data-c="${pieceSelect.dataset.case}"]`);
          return clic(c);
        }
      }
      const pieceBanc = document.querySelector('.banc-reserve .banc-piece');
      if (pieceBanc) return clic(pieceBanc);
      const ecarter = document.querySelector('.dock-bas .bouton-fantome');
      const piece = document.querySelector('.carte-piece');
      if (piece) return piece.dataset.cle === 'piege' ? clic(ecarter) : clic(document.querySelector(`.vers[data-k="${piece.dataset.cle}"]`));
      const tuile = document.querySelector('.tuile');
      if (tuile) return tuile.dataset.case === 'leurre' ? clic(ecarter) : clic(document.querySelector(`.case-plan[data-c="${tuile.dataset.case}"]`));
      return false;
    });
    await p.waitForTimeout(fait ? 8 : 30);
  }
  throw new Error('Partie parfaite non terminée');
}

async function debordement(p, nom) {
  const d = await p.evaluate(() => ({ s: document.documentElement.scrollWidth, c: document.documentElement.clientWidth }));
  assert(d.s <= d.c + 1, `Débordement horizontal sur ${nom} : ${d.s} > ${d.c}`);
}

// -----------------------------------------------------------------------------
// GROUPE 1 : Parcours d'accueil, défi, modes, boutique, série, tenues, sons
// -----------------------------------------------------------------------------
async function execGroupe1(b, PORT, erreurs) {
  const URLB = `http://localhost:${PORT}/`;
  let ctx = null; let p = null;
  async function pageG1() {
    if (!p) {
      ctx = await b.newContext({ ...devices['iPhone 13'], serviceWorkers: 'allow' });
      p = await ctx.newPage();
      p.on('pageerror', (e) => erreurs.push(e.message));
      p.on('console', (m) => { if (m.type() === 'error' && !/favicon/.test(m.text())) erreurs.push(m.text()); });
      await p.goto(URLB + '?test'); await p.waitForSelector('.tribune');
      await p.evaluate(() => document.fonts.ready);
    }
    return p;
  }

  // 0. Accueil
  if (matchSeul('accueil')) {
    await pageG1();
    log('accueil ok');
  }

  // 0 bis. Reprise
  if (matchSeul('reprise')) {
    await pageG1();
    if (!p.url().includes(URLB)) { await p.goto(URLB + '?test'); await p.waitForSelector('.tribune'); }
    await p.tap('text=Défi du jour');
    await p.waitForSelector('.chip');
    for (let k = 0; k < 40 && !(await p.$('.pied button')); k++) {
      const c = await p.$('.chip:not([disabled]):not(.reussi)'); if (!c) break;
      await c.click();
      for (const x of await p.$$('.carte-paire:not([disabled])')) { await x.click(); await p.waitForTimeout(5); if (await p.evaluate(() => !document.querySelector('.chip.vise'))) break; }
    }
    await p.locator('.pied button').click();
    await p.waitForTimeout(100);
    await p.reload(); await p.waitForSelector('.reprise');
    await p.screenshot({ path: CAP + 'reprise.png' });
    assert.equal((await etat(p)).enCours.i, 1, 'séance mémorisée à la deuxième épreuve');
    await p.locator('.reprise .bouton-or').click();
    await p.waitForSelector('.pips i.fait');
    await p.tap('.quitter');
    await p.tap('text=Quitter >> nth=-1');
    await p.waitForSelector('.tribune');
    assert.equal((await etat(p)).enCours, null, 'séance abandonnée');
    log('reprise ok');
  }

  // 1. Défi du jour complet
  if (matchSeul('défi')) {
    await pageG1();
    if (!p.url().includes(URLB)) { await p.goto(URLB + '?test'); await p.waitForSelector('.tribune'); }
    await p.tap('text=Défi du jour');
    await jouerParfait(p);
    await jouer(p, { capture: 'defi' }).catch(() => {});
    await p.waitForTimeout(1200);
    await p.screenshot({ path: CAP + 'resultats.png' });
    let e = await etat(p);
    assert.equal(e.serie.n, 1, 'la série doit valoir 1'); assert(e.xp > 0, 'XP'); assert(e.stats.seances === 1);
    assert(Object.keys(e.arrets).length > 3, 'arrêts notés');
    log('défi terminé :', { xp: e.xp, jetons: e.jetons, vus: Object.keys(e.arrets).length });
    await p.tap('text=Retour au Palais');
  }

  // 1 bis. Partie parfaite
  if (matchSeul('partie parfaite')) {
    await pageG1();
    if (!p.url().includes(URLB)) { await p.goto(URLB + '?test'); await p.waitForSelector('.tribune'); }
    await p.evaluate(() => { const e = window.__app.etat(); e.xp = 295; e.serie.n = 6; e.serie.dernier -= 1; });
    await p.evaluate(() => { const e = window.__app.etat(); e.jours = {}; window.__app.aller('palais'); });
    await p.tap('text=Défi du jour');
    await jouerParfait(p);
    await p.waitForTimeout(1300);
    await p.screenshot({ path: CAP + 'parfait.png', fullPage: true });
    let e = await etat(p);
    assert.equal(e.serie.n, 7, 'série à 7'); assert(e.coffres[7], 'coffre des 7 jours');
    assert(e.stats.parfaites >= 1, 'séance parfaite comptée'); assert(e.trophees.sansfaute, 'trophée sans faute');
    assert(await p.locator('.decret').count(), 'décret de nomination affiché');
    log('partie parfaite ok');
    await p.tap('text=Retour au Palais');
  }

  // 1 ter. Audience gagnée
  if (matchSeul('audience gagnée')) {
    await pageG1();
    if (!p.url().includes(URLB)) { await p.goto(URLB + '?test'); await p.waitForSelector('.tribune'); }
    await p.evaluate(() => { window.__app.etat().reglages.vueChambres = 'liste'; });
    await p.locator('.onglet', { hasText: 'Chambres' }).click();
    await p.locator('.salle', { hasText: 'Normes constitutionnelles' }).locator('button').click();
    await p.tap('text=Audience solennelle');
    await jouerParfait(p);
    let e = await etat(p);
    assert(e.zones.gagnees.includes(2), 'audience gagnée'); assert(e.zones.ouvertes.includes(3), 'chambre suivante ouverte');
    assert(e.zones.parfaites.includes(2), 'audience sans faute'); assert(e.trophees.bossParfait, 'trophée audience');
    log('audience gagnée ok');
    await p.tap('text=Retour au Palais');
  }

  // 2. Chaque mode, seul, plusieurs fois
  for (const m of ['Paires', 'Puzzle d’arrêt', 'Le juge, c’est toi', 'Le bon plan', 'Architecte', 'Frise de la jurisprudence', 'Memory', 'Le grand rangement']) {
    if (matchSeul(m) || matchSeul('mode')) {
      await pageG1();
      for (let i = 0; i < 3; i++) {
        await p.evaluate(() => window.__app.aller('role')); await p.locator('.role-ligne', { hasText: m }).click();
        if (await p.locator('.boite-genre').count()) await p.locator(`.boite-genre [data-genre="${['C', 'D', 'hasard'][i]}"]`).click();
        await jouer(p, { capture: i === 0 ? 'mode-' + m.slice(0, 4).replace(/\W/g, '') : false });
        await debordement(p, m);
        await p.tap('text=Retour au Palais');
      }
      log('mode ok :', m);
    }
  }

  // 3. Audience solennelle et ouverture de la chambre suivante
  if (matchSeul('audience jouée') || matchSeul('audience')) {
    await pageG1();
    await p.evaluate(() => { window.__app.etat().reglages.vueChambres = 'liste'; window.__app.aller('carte'); });
    await p.screenshot({ path: CAP + 'chambres.png' });
    await debordement(p, 'chambres');
    await p.locator('.salle', { hasText: 'Naissance' }).locator('button').click();
    await p.screenshot({ path: CAP + 'chambre.png' });
    await p.tap('text=Audience solennelle');
    await jouer(p, { capture: 'boss' });
    await debordement(p, 'résultats audience');
    await p.screenshot({ path: CAP + 'boss-fin.png' });
    log('audience jouée');
    await p.tap('text=Retour au Palais');
  }

  // 4. Arrêts, fiche, boutique, profil
  if (matchSeul('écrans')) {
    await pageG1();
    await p.evaluate(() => window.__app.aller('arrets'));
    await p.screenshot({ path: CAP + 'arrets.png' }); await debordement(p, 'arrêts');
    await p.fill('.recherche', 'perreux'); await p.waitForTimeout(50);
    assert.equal(await p.locator('.carte-arret').count(), 1, 'recherche');
    await p.locator('.carte-arret').first().click();
    await p.screenshot({ path: CAP + 'fiche.png', fullPage: true }); await debordement(p, 'fiche');
    await p.evaluate(() => window.__app.aller('boutique'));
    await p.screenshot({ path: CAP + 'boutique.png' }); await debordement(p, 'boutique');
    const avant = (await etat(p)).inv.indice;
    await p.evaluate(() => { window.__app.etat().jetons = 500; window.__app.aller('boutique'); });
    await p.locator('.article', { hasText: 'Note du rapporteur' }).locator('button').click();
    assert.equal((await etat(p)).inv.indice, avant + 1, 'achat');
    const avantRose = (await etat(p)).jetons;
    await p.locator('.theme-rose button').click();
    assert.equal(await p.evaluate(() => document.documentElement.dataset.theme), 'rose');
    assert.equal((await etat(p)).jetons, avantRose - 200, 'la tenue rose coûte 200 jetons');
    await p.screenshot({ path: CAP + 'theme-rose.png' });
    await p.locator('.theme-palais button').click();
    assert.equal(await p.evaluate(() => document.documentElement.dataset.theme), 'palais');
    await p.locator('.theme-rose button').click();
    assert.equal((await etat(p)).jetons, avantRose - 200, 'changer de tenue est gratuit');
    await p.locator('.theme-palais button').click();
    await p.evaluate(() => { window.__app.etat().jetons = 900; window.__app.aller('boutique'); });
    await p.locator('.article', { hasText: 'Les colonnes' }).locator('button').click();
    await p.locator('.article', { hasText: 'La plume' }).locator('button').click();
    await p.screenshot({ path: CAP + 'boutique-suite.png', fullPage: true });
    await p.evaluate(() => window.__app.aller('palais'));
    await p.screenshot({ path: CAP + 'decor.png' });
    await p.evaluate(() => window.__app.aller('profil'));
    await p.screenshot({ path: CAP + 'profil.png', fullPage: true }); await debordement(p, 'profil');
    log('écrans ok');
  }

  // 5. Sauvegarde
  let xpMemorise = 0;
  if (matchSeul('sauvegarde')) {
    await pageG1();
    await p.evaluate(() => window.__app.aller('profil'));
    assert.equal(await p.locator('text=Restaurer ce code').count(), 0, 'sauvegarde par code retirée');
    xpMemorise = (await etat(p)).xp;
    log('sauvegarde ok');
  }

  // 6. Copie de secours
  if (matchSeul('copie de secours')) {
    await pageG1();
    await p.waitForTimeout(150);
    const xpActuel = xpMemorise || (await etat(p)).xp;
    await p.evaluate(() => localStorage.clear());
    await p.reload(); await p.waitForSelector('.tribune');
    assert.equal((await etat(p)).xp, xpActuel, 'copie de secours');
    log('copie de secours ok');
  }

  // 7. Série
  if (matchSeul('série')) {
    await pageG1();
    let e = await etat(p); const n0 = e.serie.n;
    await p.goto(URLB + '?test&decalage=1'); await p.waitForSelector('.tribune');
    assert.equal((await etat(p)).serie.n, n0, 'le lendemain, la série tient');
    await p.evaluate(() => window.__app.aller('role')); await p.tap('.role-ligne[data-mode="express"]'); await jouer(p);
    assert.equal((await etat(p)).serie.n, n0 + 1, 'série prolongée');
    await p.tap('text=Retour au Palais');
    const sursis = (await etat(p)).inv.sursis;
    await p.goto(URLB + '?test&decalage=3'); await p.waitForSelector('.tribune');
    e = await etat(p);
    assert.equal(e.serie.n, n0 + 1, 'un jour manqué couvert par un sursis'); assert.equal(e.inv.sursis, sursis - 1, 'sursis consommé');
    await p.evaluate(() => { window.__app.etat().inv.sursis = 0; window.__app.etat().jetons = 300; localStorage.setItem('arrets-admin.v1', JSON.stringify(window.__app.etat())); });
    await p.goto(URLB + '?test&decalage=6'); await p.waitForSelector('.rupture');
    await p.screenshot({ path: CAP + 'rupture.png' });
    e = await etat(p); assert.equal(e.serie.n, 0, 'série rompue'); assert(e.rompue);
    await p.locator('.rupture button').click();
    e = await etat(p); assert.equal(e.serie.n, n0 + 1, 'série rétablie');
    await p.evaluate(() => window.__app.aller('role')); await p.tap('.role-ligne[data-mode="express"]'); await jouer(p);
    assert.equal((await etat(p)).serie.n, n0 + 2, 'série prolongée après relevé');
    log('série ok');
  }

  // 8. Mode avion
  if (matchSeul('mode avion')) {
    await pageG1();
    await p.goto(URLB + '?test'); await p.waitForSelector('.tribune');
    await p.evaluate(() => navigator.serviceWorker.ready);
    await p.waitForTimeout(500);
    await p.reload(); await p.waitForSelector('.tribune');
    await ctx.setOffline(true);
    await p.reload(); await p.waitForSelector('.tribune');
    await p.tap('text=Défi du jour'); await jouer(p);
    await p.tap('text=Retour au Palais');
    await p.evaluate(() => window.__app.aller('arrets'));
    await p.locator('.carte-arret').first().click();
    await ctx.setOffline(false);
    log('mode avion ok');
  }

  if (ctx) await ctx.close();

  // 9. Petit écran (iPhone SE)
  if (matchSeul('petit') || !filtreSeul) {
    const petit = await b.newContext({ viewport: { width: 320, height: 568 }, deviceScaleFactor: 2, isMobile: true, hasTouch: true, userAgent: devices['iPhone SE'].userAgent });
    const q = await petit.newPage();
    q.on('pageerror', (x) => erreurs.push(x.message));
    await q.goto(URLB + '?test'); await q.waitForSelector('.tribune');
    await q.screenshot({ path: CAP + 'petit-accueil.png' }); await debordement(q, 'accueil 320');
    for (const o of ['carte', 'arrets', 'boutique', 'profil']) { await q.evaluate((x) => window.__app.aller(x), o); await debordement(q, o + ' 320'); }
    await q.evaluate(() => window.__app.aller('palais'));
    await q.tap('text=Défi du jour'); await jouer(q, { capture: 'petit' }); await debordement(q, 'résultats 320');
    await petit.close();
  }

  // 10. Mise à jour
  if (matchSeul('mise à jour')) {
    const copie = fs.mkdtempSync(path.join(os.tmpdir(), 'arrets-'));
    fs.cpSync('docs', copie, { recursive: true });
    const s2 = await serveur(copie, PORT + 1);
    const URL2 = `http://localhost:${PORT + 1}/`;
    const maj = await b.newContext({ ...devices['iPhone 13'] });
    const m = await maj.newPage();
    m.on('pageerror', (x) => erreurs.push(x.message));
    await m.goto(URL2 + '?test'); await m.waitForSelector('.tribune');
    await m.evaluate(() => navigator.serviceWorker.ready); await m.waitForTimeout(500);
    await m.evaluate(() => window.__app.aller('role')); await m.tap('.role-ligne[data-mode="express"]'); await jouer(m); await m.tap('text=Retour au Palais');
    const avantMaj = await etat(m);
    assert.equal(avantMaj.serie.n, 1, 'une séance jouée avant la mise à jour');
    // Une image du jardin vue une fois reste sur le téléphone, même après une mise à jour.
    await m.reload(); await m.waitForSelector('.tribune'); await m.evaluate(() => fetch('img/jardin/tilleul.webp').then((r) => r.blob())); await m.waitForTimeout(300);
    const gardee = () => m.evaluate(async () => { const c = (await caches.keys()).filter((k) => k.startsWith('jardin-')); return c.length === 1 && Boolean(await (await caches.open(c[0])).match('img/jardin/tilleul.webp')); });
    assert(await gardee(), 'image du jardin gardée');
    const fsw = path.join(copie, 'sw.js');
    fs.writeFileSync(fsw, fs.readFileSync(fsw, 'utf8').replace(/const VERSION = '[^']+'/, "const VERSION = 'nouvelle'"));
    const fc = path.join(copie, 'content.json'); const neuf = JSON.parse(fs.readFileSync(fc, 'utf8')); neuf.version = 'version-neuve';
    fs.writeFileSync(fc, JSON.stringify(neuf));
    await m.reload(); await m.waitForSelector('.maj', { timeout: 10000 });
    await m.tap('.maj');
    await m.waitForFunction(() => document.querySelector('.tribune') && !document.querySelector('.maj'), null, { timeout: 10000 });
    await m.waitForFunction(() => window.__app); await m.evaluate(() => window.__app.aller('profil'));
    assert.match(await m.textContent('.version'), /version-neuve/, 'le contenu neuf est servi');
    const apresMaj = await etat(m);
    assert.deepEqual([apresMaj.serie, apresMaj.xp, apresMaj.jetons], [avantMaj.serie, avantMaj.xp, avantMaj.jetons], 'progression intacte');
    assert(await gardee(), 'image du jardin gardée après la mise à jour');
    await maj.close(); s2.close(); fs.rmSync(copie, { recursive: true, force: true });
    log('mise à jour ok');
  }

  // 11. Anciennes tenues
  if (matchSeul('anciennes tenues')) {
    const vieux = await b.newContext({ ...devices['iPhone 13'] });
    await vieux.addInitScript(() => { if (!localStorage.getItem('arrets-admin.v1')) localStorage.setItem('arrets-admin.v1', JSON.stringify({ v: 1, xp: 40, jetons: 10, themes: ['palais', 'tapis', 'pourpre'], theme: 'tapis', serie: { n: 4, dernier: null, record: 4 } })); });
    const vp = await vieux.newPage(); vp.on('pageerror', (x) => erreurs.push(x.message));
    await vp.goto(URLB + '?test'); await vp.waitForSelector('.toast');
    let ev = await etat(vp);
    assert.deepEqual([ev.theme, ev.themes, ev.jetons, ev.xp], ['palais', ['palais'], 460, 40], 'tenues remboursées, progression intacte');
    await vp.reload(); await vp.waitForSelector('.tribune');
    assert.equal((await etat(vp)).jetons, 460, 'remboursement unique');
    ev = await etat(vp);
    assert.deepEqual([ev.matiere, ev.oblig.xp, ev.xp], ['admin', 0, 40], 'ancienne progression rattachée au droit administratif');
    await vieux.close();
    log('anciennes tenues ok');
  }

  // 12. Tenue rose
  if (matchSeul('tenue rose')) {
    const rose = await b.newContext({ ...devices['iPhone 13'] });
    const r = await rose.newPage(); r.on('pageerror', (x) => erreurs.push(x.message));
    await r.goto(URLB + '?test'); await r.waitForSelector('.tribune');
    await r.evaluate(() => window.__app.aller('role')); await r.tap('.role-ligne[data-mode="paires"]'); await r.waitForSelector('.chip');
    await r.evaluate(() => document.querySelectorAll('.chip')[0].click());
    await r.evaluate(() => { const c = document.querySelector('.chip.vise'); [...document.querySelectorAll('.carte-paire')].find((x) => x.dataset.id !== c.dataset.id).click(); });
    assert.equal(await r.locator('.bebew').count(), 0, 'pas de message rose en tenue bleue');
    await r.tap('.quitter'); await r.tap('.boite .bouton-or'); await r.waitForSelector('.tribune');
    await r.evaluate(() => { const e = window.__app.etat(); e.jetons = 200; window.__app.aller('boutique'); });
    await r.locator('.theme-rose button').click();
    await r.evaluate(() => window.__app.aller('palais'));
    assert(await r.locator('.figure-chouette .chouette').count(), 'chouette à l’accueil');
    assert(await r.locator('.figure-chouette img[src$="debout-livre.webp"]').count(), 'livre rose en tenue rose');
    await r.screenshot({ path: CAP + 'rose-accueil.png' }); await debordement(r, 'accueil rose');
    await r.evaluate(() => window.__app.aller('role')); await r.tap('.role-ligne[data-mode="paires"]'); await r.waitForSelector('.chip');
    await r.evaluate(() => document.querySelectorAll('.chip')[0].click());
    await r.evaluate(() => { const c = document.querySelector('.chip.vise'); [...document.querySelectorAll('.carte-paire')].find((x) => x.dataset.id !== c.dataset.id).click(); });
    assert.equal(await r.textContent('.bebew'), 'Pas du tout Bebew', 'message d’erreur en tenue rose');
    await r.tap('.quitter'); await r.tap('.boite .bouton-or'); await r.waitForSelector('.tribune');
    await r.evaluate(() => window.__app.aller('role')); await r.tap('.role-ligne[data-mode="paires"]');
    await r.evaluate(() => { const o = new MutationObserver(() => { if (document.querySelector('.slay')) window.__slay = true; }); o.observe(document.body, { childList: true }); });
    await jouerParfait(r);
    assert(await r.evaluate(() => window.__slay), 'Slay Diva après une épreuve à 100 %');
    await r.tap('text=Retour au Palais');
    await r.evaluate(() => window.__app.aller('profil'));
    const fauxPng = await r.evaluate(() => { const c = document.createElement('canvas'); c.width = 300; c.height = 300; const g = c.getContext('2d'); g.fillStyle = '#FFD0DC'; g.fillRect(0, 0, 300, 300); g.fillStyle = '#123456'; g.beginPath(); g.arc(150, 150, 80, 0, 7); g.fill(); return c.toDataURL('image/png').split(',')[1]; });
    await r.locator('.ligne-image[data-type="mascotte"] input[type=file]').setInputFiles({ name: 'moi.png', mimeType: 'image/png', buffer: Buffer.from(fauxPng, 'base64') });
    await r.waitForSelector('.ligne-image[data-type="mascotte"] .bouton-lien');
    await r.locator('.ligne-image[data-type="jeton"] input[type=file]').setInputFiles({ name: 'jeton.png', mimeType: 'image/png', buffer: Buffer.from(fauxPng, 'base64') });
    await r.waitForFunction(() => document.documentElement.style.getPropertyValue('--jeton-image').startsWith('url('));
    await r.evaluate(() => window.__app.aller('palais'));
    await r.waitForSelector('.mascotte-perso');
    const img = await r.evaluate(async () => { const i = document.querySelector('.mascotte-perso'); await i.decode(); const c = document.createElement('canvas'); c.width = i.naturalWidth; c.height = i.naturalHeight; const g = c.getContext('2d'); g.drawImage(i, 0, 0); return { l: i.naturalWidth, h: i.naturalHeight, coin: g.getImageData(1, 1, 1, 1).data[3], centre: g.getImageData(i.naturalWidth / 2, i.naturalHeight / 2, 1, 1).data[3] }; });
    assert(img.l <= 170 && img.h <= 170, `image recadrée sur le sujet (${img.l}x${img.h})`);
    assert.equal(img.centre, 255, 'le sujet reste opaque'); assert(img.coin < 10, 'le fond uni devient transparent');
    assert(!(await r.evaluate(() => JSON.stringify(window.__app.etat()))).includes('data:image'), 'image absente de la progression');
    await r.reload(); await r.waitForSelector('.mascotte-perso');
    log('tenue rose ok');
    await r.evaluate(() => window.__app.aller('profil'));
    await r.locator('.reglage', { hasText: 'Effets visuels' }).locator('input').click();
    assert.equal(await r.evaluate(() => document.documentElement.dataset.effets), 'non', 'effets coupés');
    await rose.close();
  }

  // 12 bis. Lisibilité (Tâche H)
  if (matchSeul('lisibilité') || matchSeul('lisibilite')) {
  // Lisibilité : décor masqué pendant les épreuves, contraste des options, grade coupé en haut
  const lis = await b.newContext({ ...devices['iPhone 13'] });
  const lp = await lis.newPage(); lp.on('pageerror', (x) => erreurs.push(x.message));
  await lp.goto(URLB + '?test'); await lp.waitForSelector('.tribune');

  // Grade en haut : complet sans troncature sous 390 px, version courte sous 360 px
  const txt390 = await lp.evaluate(() => document.querySelector('.haut-nom .nom-long')?.innerText.trim());
  assert.equal(txt390, 'Auditeur de 2e classe', 'grade complet affiché sans troncature');
  assert.equal(await lp.evaluate(() => window.getComputedStyle(document.querySelector('.haut-nom .nom-long')).display), 'inline');
  assert.equal(await lp.evaluate(() => window.getComputedStyle(document.querySelector('.haut-nom .nom-court')).display), 'none');

  await lp.setViewportSize({ width: 340, height: 600 });
  assert.equal(await lp.evaluate(() => window.getComputedStyle(document.querySelector('.haut-nom .nom-court')).display), 'inline');
  assert.equal(await lp.evaluate(() => window.getComputedStyle(document.querySelector('.haut-nom .nom-long')).display), 'none');
  const txt340 = await lp.evaluate(() => document.querySelector('.haut-nom .nom-court')?.innerText.trim());
  assert.equal(txt340, 'Auditeur 2e cl.', 'version courte du grade sous 360 px');
  await lp.setViewportSize({ width: 390, height: 844 });

  // Décor : feuilles du jardin visibles à l'accueil et aux résultats, masquées pendant les épreuves
  await lp.evaluate(() => { window.__app.etat().decor = 'jardin'; window.__app.appliquerTheme(); window.__app.aller('palais'); });
  await lp.waitForSelector('.tribune .feuille');
  assert.equal(await lp.locator('.tribune .feuille').count(), 3, 'feuilles du jardin à l’accueil');

  await lp.evaluate(() => window.__app.aller('role'));
  await lp.locator('.role-ligne[data-mode="juge"]').click();
  await lp.waitForSelector('.palais-portes', { state: 'detached' });
  await lp.waitForSelector('.option');
  await verifierContrasteOptions(lp);
  await lp.screenshot({ path: CAP + 'qcm-contraste.png' });

  // Pendant l'épreuve : les feuilles sont masquées
  const feuillesVisibles = await lp.evaluate(() => {
    const f = document.querySelectorAll('.feuille');
    return [...f].some((el) => window.getComputedStyle(el).display !== 'none');
  });
  assert.strictEqual(feuillesVisibles, false, 'feuilles du décor masquées pendant l’épreuve');

  await jouerParfait(lp);
  await lp.waitForSelector('.resultats');
  assert(await lp.locator('.res-scene .feuille').count() >= 3, 'feuilles du décor présentes sur l’écran de résultats');
  await lp.screenshot({ path: CAP + 'resultats-jardin.png' });

  // Grand rangement : lisibilité et capture
  await lp.tap('text=Retour au Palais');
  await lp.waitForSelector('.tribune');
  await lp.evaluate(() => window.__app.aller('role'));
  await lp.locator('.role-ligne[data-mode="rangement"]').click();
  await lp.waitForSelector('.palais-portes', { state: 'detached' });
  await lp.waitForSelector('.rg-colonne');
  await debordement(lp, 'grand rangement lisible');
  await lp.screenshot({ path: CAP + 'rangement-lisible.png' });
  await lp.tap('.quitter'); await lp.tap('.boite .bouton-or');
  await lis.close();
  log('lisibilité ok');
  }

  // 13. Sons
  if (matchSeul('sons')) {
    const sn = await b.newContext({ ...devices['iPhone 13'] });
    const sp = await sn.newPage(); await sp.goto(URLB + '?test'); await sp.waitForSelector('.tribune');
    const niveaux = await sp.evaluate(async () => { const o = []; for (const nom of window.__app.NOMS_SONS) for (const rose of [false, true]) o.push(await window.__app.rendreSon(nom, { niveau: 3 }, rose)); return o; });
    for (const n of niveaux) { assert(n.pic > 0.02 && n.pic < 1, `niveau de ${n.nom} : ${n.pic}`); assert(n.fin < 3.4, `longueur de ${n.nom} : ${n.fin}`); }
    fs.writeFileSync(CAP + 'sons.json', JSON.stringify(niveaux, null, 1));
    await sn.close();
    log('sons ok :', niveaux.length, 'rendus');
  }

  if (matchSeul('visiteur')) {
    // Parcours visiteur iPhone (sans ?test de compte) : année → équipe → matière → découverte → bloc d'installation → « Continuer sur le site » → écran de connexion
    {
      const vc = await b.newContext({ ...devices['iPhone 13'], serviceWorkers: 'block' });
      const vp = await vc.newPage(); vp.on('pageerror', (x) => erreurs.push(x.message));
      await vp.goto(URLB);
      await vp.waitForSelector('.porte-annee');
      assert(await vp.$('.choix-amorce'), 'amorce visiteur présente');
      assert.equal(await vp.evaluate(() => document.querySelector('#onglets')?.hidden), true, 'onglets cachés pour le visiteur');
      await vp.screenshot({ path: CAP + 'visiteur-annee.png' }); await debordement(vp, 'visiteur choix annee');

      // Année L2
      await vp.locator('.porte-annee[data-annee="L2"]').click();
      await vp.waitForSelector('.porte-equipe');
      await vp.screenshot({ path: CAP + 'visiteur-equipe.png' }); await debordement(vp, 'visiteur choix equipe');

      // Équipe 1
      await vp.locator('.porte-equipe[data-equipe="1"]').click();
      await vp.waitForSelector('.porte-oblig');
      assert.equal(await vp.$('.tribune'), null, 'pas de Palais avant la matière');
      await vp.screenshot({ path: CAP + 'visiteur-matieres.png' }); await debordement(vp, 'visiteur choix matieres');

      // Matière -> directement découverte (pas de Palais)
      await vp.locator('.porte-oblig').click();
      await vp.waitForSelector('.quitter');
      assert.equal(await vp.$('.tribune'), null, 'pas de Palais pour le visiteur');

      // Séance découverte
      await jouerParfait(vp);
      await vp.waitForSelector('.installer-visiteur');
      assert(await vp.$('.installer-visiteur h2'), 'titre installer présent');
      assert(await vp.$('.installer-note-ios'), 'note ios présente');
      assert.equal(await vp.locator('button', { hasText: 'Encore une minute' }).count(), 1, 'bouton encore une minute');
      assert.equal(await vp.locator('button', { hasText: 'Continuer sur le site' }).count(), 1, 'bouton continuer sur le site');
      await vp.screenshot({ path: CAP + 'visiteur-fin.png' }); await debordement(vp, 'visiteur fin decouverte');

      // « Continuer sur le site » ouvre l'écran de connexion sans bloc d'installation
      await vp.locator('button', { hasText: 'Continuer sur le site' }).click();
      await vp.waitForSelector('.connexion');
      assert.equal(await vp.locator('.installer').count(), 0, 'pas de bloc d’installation sur écran de connexion');
      await vp.screenshot({ path: CAP + 'visiteur-connexion.png' }); await debordement(vp, 'visiteur connexion');
      await vc.close();
    }
    log('visiteur iPhone ok');
  }

  if (matchSeul('icône installée')) {
    // Icône installée non connectée : écran de connexion directement, sans bloc d'installation
    {
      const ic = await b.newContext({ ...devices['iPhone 13'], serviceWorkers: 'block' });
      const ip = await ic.newPage(); ip.on('pageerror', (x) => erreurs.push(x.message));
      await ip.addInitScript(() => {
        Object.defineProperty(navigator, 'standalone', { get: () => true });
      });
      await ip.goto(URLB);
      await ip.waitForSelector('.connexion');
      assert.equal(await ip.locator('.installer').count(), 0, 'pas de bloc d’installation dans l’icône installée');
      await ip.screenshot({ path: CAP + 'icone-non-connectee.png' }); await debordement(ip, 'icône non connectée');
      await ic.close();
    }
    log('icône installée non connectée ok');
  }

  if (matchSeul('rappel installation')) {
    // Connecté dans le navigateur sur téléphone : rappel d'installation après chaque séance
    {
      const tc = await b.newContext({ ...devices['iPhone 13'], serviceWorkers: 'block' });
      await tc.route('https://jhpgxisxayceixmppxuu.supabase.co/auth/v1/token**', (route) => route.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify({ access_token: 'jeton_test', refresh_token: 'refresh_test', expires_in: 3600, user: { id: 'u-test', email: 'test@exemple.fr', user_metadata: {} } }) }));
      const tp = await tc.newPage(); tp.on('pageerror', (x) => erreurs.push(x.message)); await tp.addInitScript(() => { if (location.search.includes('code=')) localStorage.setItem('gdroit-pkce', JSON.stringify({ v: 'verificateur-test', t: Date.now() })); });
      await tp.goto(URLB + '?test&compte&code=code-test');
      await tp.waitForSelector('.tribune');
      await tp.evaluate(() => window.__app.resultats({ scores: [1], rounds: [{}], parfaites: 1, xp: 50, jetons: 5, comboMax: 3, touches: new Map() }, true));
      await tp.waitForSelector('.resultats');
      await tp.waitForSelector('.res-rappel-install');
      assert.match(await tp.locator('.res-rappel-install p').innerText(), /Installe Gdroit/);
      assert.equal(await tp.locator('.res-rappel-install button', { hasText: 'Comment faire' }).count(), 1);
      assert.equal(await tp.locator('.res-rappel-install button', { hasText: 'Plus tard' }).count(), 1);
      assert.equal(await tp.locator('.res-rappel-install button', { hasText: 'Ne plus proposer' }).count(), 1);
      await tp.screenshot({ path: CAP + 'rappel-installation-resultats.png' }); await debordement(tp, 'rappel installation');
      await tp.locator('.res-rappel-install button', { hasText: 'Comment faire' }).click();
      await tp.waitForSelector('.boite .installer');
      await tp.locator('.boite button', { hasText: 'Compris' }).click();
      await tp.waitForSelector('.boite', { state: 'detached' });
      await tp.locator('.res-rappel-install button', { hasText: 'Plus tard' }).click();
      assert.equal(await tp.locator('.res-rappel-install').count(), 0, 'rappel masqué');
      await tc.close();
    }
    log('rappel installation connecté ok');
  }

  // 14c. Exercice La formule (Tâche K)
  if (matchSeul('formule')) {
    // 1. Obligations (équipe 1) : version courte avec mauvaise réponse à l'étape 1, puis version entière
    const c1 = await b.newContext({ ...devices['iPhone 13'], serviceWorkers: 'block' });
    const p1 = await c1.newPage(); p1.on('pageerror', (x) => erreurs.push(x.message));
    p1.on('console', (m) => { if (m.type() === 'error' && !/favicon/.test(m.text())) erreurs.push(m.text()); });
    await p1.goto(URLB + '?test&matiere=oblig&equipe=1'); await p1.waitForSelector('.tribune');

    // Version courte avec mauvaise réponse volontaire à l'étape 1
    await p1.evaluate(() => window.__app.lancer({
      type: 'mode', mode: 'formule', titre: 'La formule (courte)',
      rounds: [window.__app.tirerRound(window.__app.ix, 'formule', window.__app.ix.zones.map((z) => z.id), [], Math.random, new Set(), false)],
    }));
    await p1.waitForSelector('.ecran.formule');
    await debordement(p1, 'formule courte oblig');

    // Étape 1 : Lire (mauvaise réponse)
    const btnFaux = p1.locator('.formule .option[data-ok="false"]').first();
    await btnFaux.click();
    await p1.waitForSelector('.formule-signe');
    const signeTxt = await p1.locator('.formule-signe').innerText();
    assert(signeTxt.length > 5, 'le signe s’affiche après une mauvaise réponse');
    await p1.screenshot({ path: CAP + 'formule-lire.png' });
    await p1.locator('.scene .pied button').click();

    // Étape 2 : Choisir
    await p1.waitForSelector('.formule-carte');
    await p1.locator('.formule-carte[data-ok="true"]').click();
    await p1.waitForSelector('.formule-type-nom:not([hidden])');
    await p1.locator('.scene .pied button').click();

    // Fin d'épreuve puis résultats
    await p1.waitForSelector('.ecran.fin-epreuve');
    await p1.locator('.scene .pied button').click();
    await p1.waitForSelector('.resultats');
    await p1.tap('text=Retour au Palais'); await p1.waitForSelector('.tribune');

    // Version entière (via Le rôle)
    await p1.evaluate(() => window.__app.aller('role'));
    await p1.locator('.role-ligne[data-mode="formule"]').click();
    await p1.waitForSelector('.ecran.formule');
    // Étape 1
    await p1.locator('.formule .option[data-ok="true"]').click();
    await p1.locator('.scene .pied button').click();
    // Étape 2
    await p1.locator('.formule-carte[data-ok="true"]').click();
    await p1.locator('.scene .pied button').click();
    // Étape 3 : Remplir (avec banc)
    await p1.waitForSelector('.banc-composant');
    await p1.screenshot({ path: CAP + 'formule-remplir.png' });
    await debordement(p1, 'formule remplir oblig');
    await jouerParfait(p1);
    await p1.waitForSelector('.resultats');
    await p1.tap('text=Retour au Palais'); await p1.waitForSelector('.tribune');
    await c1.close();

    // 2. Administratif (équipe 2) : version courte et version entière
    const c2 = await b.newContext({ ...devices['iPhone 13'], serviceWorkers: 'block' });
    const p2 = await c2.newPage(); p2.on('pageerror', (x) => erreurs.push(x.message));
    p2.on('console', (m) => { if (m.type() === 'error' && !/favicon/.test(m.text())) erreurs.push(m.text()); });
    await p2.goto(URLB + '?test&matiere=admin&equipe=2'); await p2.waitForSelector('.tribune');

    // Version courte
    await p2.evaluate(() => window.__app.lancer({
      type: 'mode', mode: 'formule', titre: 'La formule (courte)',
      rounds: [window.__app.tirerRound(window.__app.ix, 'formule', window.__app.ix.zones.map((z) => z.id), [], Math.random, new Set(), false)],
    }));
    await p2.waitForSelector('.ecran.formule');
    await debordement(p2, 'formule courte admin');
    await jouerParfait(p2);
    await p2.waitForSelector('.resultats');
    await p2.tap('text=Retour au Palais'); await p2.waitForSelector('.tribune');

    // Version entière : la formule puise dans les chambres ouvertes
    await p2.evaluate(() => { const e = window.__app.etat(); e.zones.ouvertes = window.__app.ix.zones.map((z) => z.id); window.__app.sauver(); window.__app.aller('role'); });
    await p2.locator('.role-ligne[data-mode="formule"]').click();
    await p2.waitForSelector('.ecran.formule');
    await debordement(p2, 'formule entiere admin');
    await jouerParfait(p2);
    await p2.waitForSelector('.resultats');
    await p2.tap('text=Retour au Palais'); await p2.waitForSelector('.tribune');
    await c2.close();

    log('formule ok');
  }

  // 14b. Production réservée aux examens et aux audiences
  if (matchSeul('skins animes')) {
    // Goumin et 6-7 jouent leur film en boucle, au Palais et dans l'aperçu de la boutique (animations complètes).
    const c = await b.newContext({ ...devices['iPhone 13'], locale: 'fr-FR', serviceWorkers: 'block', recordVideo: { dir: CAP + 'video-skins/', size: { width: 390, height: 844 } } });
    const p = await c.newPage(); p.on('pageerror', (e) => erreurs.push(e.message));
    await p.goto(`${URLB}?test&anim&matiere=admin&equipe=1`); await p.waitForSelector('.tribune');
    await p.evaluate(() => { const e = window.__app.etat(); e.chouette.skins = ['goumin', 'six-sept']; e.chouette.skin = 'goumin'; window.__app.aller('palais'); });
    await p.waitForSelector('.figure-chouette .lexou-anime.pret', { timeout: 60000 });
    await p.waitForTimeout(2500);
    await p.evaluate(() => document.querySelector('.figure-chouette').click());
    assert.equal(await p.locator('.figure-chouette .lexou-anime').count(), 1, 'le film continue après un tap');
    await p.evaluate(() => window.__app.aller('boutique'));
    await p.locator('.skin-carte[data-skin-carte="six-sept"]').click();
    await p.waitForSelector('.boite-skin .lexou-anime.pret', { timeout: 60000 });
    assert.equal(await p.locator('.boite-skin .skin-rarete').innerText(), 'Légendaire, animé');
    await p.waitForTimeout(3000);
    await p.locator('.boite-skin .bouton-lien').click();
    await p.waitForSelector('.boite-skin', { state: 'detached' }); await p.waitForTimeout(500);
    await p.locator('.skin-carte[data-skin-carte="goumin"]').scrollIntoViewIfNeeded();
    await p.locator('.skin-carte[data-skin-carte="goumin"]').click();
    await p.waitForSelector('.boite-skin .lexou-anime.pret', { timeout: 60000 });
    assert.equal(await p.locator('.boite-skin .skin-rarete').innerText(), 'Classique, animé');
    await p.waitForTimeout(3000);
    // Chaque skin de la boutique a désormais son film : l'aperçu doit se charger pour tous.
    for (const id of ['performative', 'survet', 'bosslady', 'loco', 'nana', 'alcoolique', 'tung', 'noel']) {
      await p.locator('.boite-skin .bouton-lien').click();
      await p.waitForSelector('.boite-skin', { state: 'detached' });
      await p.locator(`.skin-carte[data-skin-carte="${id}"]`).first().scrollIntoViewIfNeeded();
      await p.locator(`.skin-carte[data-skin-carte="${id}"]`).first().click();
      await p.waitForSelector('.boite-skin .lexou-anime.pret', { timeout: 60000 }).catch((e) => { throw new Error(`skin ${id} : ${e.message.split('\n')[0]}`); });
      await p.waitForTimeout(1500);
    }
    await c.close();
    log('skins animes ok');
  }

  if (matchSeul('sans null')) {
    // Aucun « null », « undefined » ou « NaN » ne doit apparaître à l'écran (ex. « null » à côté de « Audience »).
    const c = await b.newContext({ ...devices['iPhone 13'], locale: 'fr-FR', serviceWorkers: 'block' });
    const p = await c.newPage(); p.on('pageerror', (e) => erreurs.push(e.message));
    const verifier = async (ou) => {
      await p.waitForTimeout(300);
      const t = await p.evaluate(() => document.body.innerText);
      const m = t.split('\n').find((l) => /\b(null|undefined|NaN)\b/.test(l));
      assert(!m, `${ou} : « ${m} »`);
    };
    for (const [mat, eq] of [['admin', 1], ['oblig', 1], ['oblig', 2], ['intro', 1], ['constit', 1]]) {
      await p.goto(`${URLB}?test&matiere=${mat}&equipe=${eq}`); await p.waitForSelector('.tribune');
      await p.evaluate((m) => window.__app.ouvrirMatiere(m), mat); await p.waitForSelector('.tribune');
      await verifier(`${mat}${eq} palais`);
      for (const ecran of ['carte', 'arrets', 'profil', 'boutique', 'progression', 'examen', 'role', 'lexique', 'carnet', 'amis']) {
        try { await p.evaluate((e) => window.__app.aller(e), ecran); } catch { continue; }
        await verifier(`${mat}${eq} ${ecran}`);
      }
      // La tour, chambre par chambre, puis la liste.
      await p.evaluate(() => window.__app.aller('carte')); await p.waitForTimeout(300);
      const n = await p.locator('.tour-etage').count();
      for (let i = 0; i < n; i++) {
        await p.locator('.tour-etage').nth(i).evaluate((e) => e.click()); await verifier(`${mat}${eq} tour, étage ${i}`);
      }
      await p.evaluate(() => { window.__app.etat().reglages.vueChambres = 'liste'; window.__app.aller('carte'); });
      await verifier(`${mat}${eq} liste des chambres`);
      await p.evaluate(() => { window.__app.etat().reglages.vueChambres = 'tour'; });
    }
    await c.close();
    log('sans null ok');
  }

  if (matchSeul('solennelle l1')) {
    // L1 : aucune épreuve d'une audience solennelle, d'une révision ou d'un défi ne doit arriver vide.
    const { indexer, composerBoss, composerRevision, composerDefiIntro, introVide, creerRng } = await import('../app/js/engine.js');
    for (const [f, eq] of [['intro.json', 1], ['intro2.json', 2], ['constit.json', 1]]) {
      const ix = indexer(JSON.parse(fs.readFileSync('docs/' + f)), eq);
      const rng = creerRng(7);
      for (const z of ix.zones.filter((x) => !x.travaux)) {
        for (let i = 0; i < 150; i++) {
          const seances = [composerBoss(ix, z.id, rng), composerRevision(ix, [z.id], [], rng), composerDefiIntro(ix, [z.id], [], rng)];
          for (const r of seances.flat()) assert(!introVide(r), `${f} chambre ${z.id} : épreuve vide (${r?.type})`);
        }
      }
    }
    log('solennelle l1 ok');
  }

  if (matchSeul('mot du juriste')) {
    // Retour de testeur : le mot du juriste reproposait toujours les mêmes mots.
    // La première notion due ne doit pas ouvrir chaque séance, et une séance ne répète pas un mot.
    const { indexer, tirerIntro, creerRng } = await import('../app/js/engine.js');
    const ix = indexer(JSON.parse(fs.readFileSync('docs/intro.json')), 1);
    const rng = creerRng(11);
    for (const z of ix.zones.filter((x) => !x.travaux)) {
      const ids = ix.mots.filter((m) => m.zones.includes(z.id)).map((m) => m.carte);
      if (ids.length < 3) continue;
      const premiers = new Set();
      for (let i = 0; i < 40; i++) {
        const deja = new Set();
        const seance = [0, 1, 2].map(() => tirerIntro(ix, 'mot', [z.id], ids, rng, deja));
        assert(seance.every((r) => r.type === 'mot'), `chambre ${z.id} : épreuve qui n'est pas le mot du juriste`);
        assert.equal(new Set(seance.map((r) => r.mot)).size, 3, `chambre ${z.id} : mot répété dans une séance`);
        premiers.add(seance[0].mot);
      }
      assert(premiers.size >= 2, `chambre ${z.id} : la séance commence toujours par le même mot`);
    }
    log('mot du juriste ok');
  }

  if (matchSeul('suivi sans doublon')) {
    // Un même téléphone renvoyait le même lot d'étapes à chaque ouverture : l'appli était suspendue
    // pendant l'envoi, le lot restait dans la file et repartait. Le lot quitte la file avant l'envoi,
    // et n'y revient que si l'envoi échoue.
    const sc = await b.newContext({ ...devices['iPhone 13'], serviceWorkers: 'block' });
    const sp = await sc.newPage();
    await sp.route(/supabase\.co/, (r) => r.abort());
    await sp.goto(URLB);
    let liberer; let recus = 0; let echec = false;
    await sp.unroute(/supabase\.co/);
    await sp.route(/supabase\.co/, async (r) => {
      if (!r.request().url().includes('noter_evenements')) return r.abort();
      recus++;
      if (echec) return r.fulfill({ status: 500, body: '' });
      await new Promise((ok) => { liberer = ok; });
      return r.fulfill({ status: 204, body: '' });
    });
    const file = () => sp.evaluate(() => JSON.parse(localStorage.getItem('gdroit-suivi') || '[]').filter((e) => e.d && e.d.essai).length);
    await sp.evaluate(async () => { const m = await import('./js/suivi.js'); window.__suivi = m; localStorage.setItem('gdroit-suivi', '[]'); });
    // noter() est muet en mode test : on remplit la file à la main, puis on vide.
    await sp.evaluate(() => { localStorage.setItem('gdroit-suivi', JSON.stringify([{ t: 'ouverture', d: { essai: 1 }, q: new Date().toISOString() }])); });
    await sp.reload();
    await sp.waitForFunction(() => true);
    await sp.evaluate(async () => { const m = await import('./js/suivi.js'); m.vider(); });
    await sp.waitForFunction(() => JSON.parse(localStorage.getItem('gdroit-suivi') || '[]').every((e) => !e.d || !e.d.essai), null, { timeout: 5000 });
    assert.equal(await file(), 0, 'pendant l’envoi, le lot n’est plus dans la file');
    assert(recus >= 1, 'le lot est bien parti');
    if (liberer) liberer();
    // Échec franc du serveur : le lot revient dans la file.
    echec = true;
    await sp.evaluate(() => { localStorage.setItem('gdroit-suivi', JSON.stringify([{ t: 'ouverture', d: { essai: 2 }, q: new Date().toISOString() }])); });
    await sp.reload();
    await sp.evaluate(async () => { const m = await import('./js/suivi.js'); await m.vider(); });
    assert.equal(await file(), 1, 'après un échec, le lot attend dans la file');
    await sc.close();
    log('suivi sans doublon ok');
  }

  if (matchSeul('suivi sans robot')) {
    // Les navigateurs pilotés (robots, outils de capture) comptaient comme de nouveaux visiteurs.
    const rc = await b.newContext({ ...devices['iPhone 13'], serviceWorkers: 'block' });
    const rp = await rc.newPage();
    let envois = 0;
    await rp.route(/supabase\.co/, (r) => { if (r.request().url().includes('noter_evenements')) envois++; return r.abort(); });
    await rp.goto(URLB);
    const essai = () => rp.evaluate(async () => { const m = await import('./js/suivi.js'); localStorage.setItem('gdroit-suivi', '[]'); m.noter('ouverture', { essai: 1 }); return JSON.parse(localStorage.getItem('gdroit-suivi') || '[]').length; });
    assert.equal(await rp.evaluate(() => navigator.webdriver), true, 'Playwright se déclare piloté');
    assert.equal(await essai(), 0, 'un navigateur piloté ne note rien');
    await rp.waitForTimeout(4500);
    assert.equal(envois, 0, 'aucun envoi depuis un navigateur piloté');
    await rc.close();
    // Un vrai téléphone, lui, note toujours ses étapes.
    const hc = await b.newContext({ ...devices['iPhone 13'], serviceWorkers: 'block' });
    await hc.addInitScript(() => { Object.defineProperty(Navigator.prototype, 'webdriver', { get: () => false }); });
    const hp = await hc.newPage();
    await hp.route(/supabase\.co/, (r) => r.abort());
    await hp.goto(URLB);
    const n = await hp.evaluate(async () => { const m = await import('./js/suivi.js'); localStorage.setItem('gdroit-suivi', '[]'); m.noter('ouverture', { essai: 1 }); return JSON.parse(localStorage.getItem('gdroit-suivi') || '[]').filter((e) => e.d && e.d.essai).length; });
    assert.equal(n, 1, 'un téléphone ordinaire note son ouverture');
    await hc.close();
    log('suivi sans robot ok');
  }

  if (matchSeul('suivi decouverte')) {
    // Aucun nouveau visiteur n'avait d'épreuve ni de fin enregistrée : on suit un vrai téléphone
    // (non piloté, sans compte) de l'ouverture à la fin de sa première séance et on lit ce qui part.
    const dc = await b.newContext({ ...devices['iPhone 13'], serviceWorkers: 'block' });
    await dc.addInitScript(() => { Object.defineProperty(Navigator.prototype, 'webdriver', { get: () => false }); });
    const dp = await dc.newPage(); dp.on('pageerror', (x) => erreurs.push(x.message));
    const partis = [];
    await dp.route(/supabase\.co/, (r) => {
      if (!r.request().url().includes('noter_evenements')) return r.abort();
      try { partis.push(...JSON.parse(r.request().postData() || '{}').lot); } catch { /* corps illisible */ }
      return r.fulfill({ status: 204, body: '' });
    });
    await dp.goto(URLB);
    await dp.waitForSelector('.porte-annee');
    await dp.locator('.porte-annee[data-annee="L2"]').click();
    await dp.locator('.porte-equipe[data-equipe="1"]').click();
    await dp.locator('.porte-oblig').click();
    await dp.waitForSelector('.quitter');
    await jouerParfait(dp);
    await dp.waitForSelector('.installer-visiteur');
    await dp.evaluate(async () => { const m = await import('./js/suivi.js'); await m.vider(); });
    await dp.waitForFunction(() => JSON.parse(localStorage.getItem('gdroit-suivi') || '[]').length === 0, null, { timeout: 8000 });
    const types = partis.map((e) => e.t);
    for (const t of ['ouverture', 'seance_debut', 'epreuve', 'seance_fin']) assert(types.includes(t), `le visiteur envoie « ${t} » (reçu : ${types.join(', ')})`);
    const debut = partis.find((e) => e.t === 'seance_debut');
    assert.equal(debut.d.visiteur, true, 'la séance est marquée comme celle d’un visiteur');
    assert.equal(partis.filter((e) => e.t === 'epreuve').length, debut.d.n, 'une étape par épreuve jouée');
    assert.equal(partis.find((e) => e.t === 'seance_fin').d.seance, debut.d.seance, 'la fin porte le même type de séance');
    // Les trois écrans de l'arrivée sont notés, dans l'ordre, une fois chacun, avant le début de séance.
    const ecrans = partis.filter((e) => e.t === 'ecran');
    assert.deepEqual(ecrans.map((e) => e.d.e), ['annee', 'equipe', 'matieres'], `écrans d'arrivée notés : ${ecrans.map((e) => e.d.e).join(', ')}`);
    assert(ecrans.every((e) => e.d.visiteur === true), 'les écrans d’un visiteur sont marqués comme tels');
    assert(types.indexOf('ecran') < types.indexOf('seance_debut'), 'les écrans partent avant le début de séance');
    await dc.close();
    log('suivi decouverte ok :', types.join(', '));
  }

  if (matchSeul('banc cases basses')) {
    // Sur iPhone, « Déposer ici » passait sous le libellé : chaque case vide doublait de hauteur
    // et les pièces du puzzle restaient cachées sous « Vérifier ».
    const bc = await b.newContext({ ...devices['iPhone 13'], serviceWorkers: 'block' });
    const bp = await bc.newPage();
    await bp.goto(`${URLB}?test&matiere=admin&equipe=1`); await bp.waitForSelector('.tribune');
    await bp.evaluate(() => { const ix = window.__app.ix; const r = window.__app.tirerRound(ix, 'puzzle', ix.zones.map((z) => z.id), [], Math.random, new Set()); window.__app.lancer({ type: 'express', titre: 'Puzzle', rounds: [r] }); });
    await bp.waitForSelector('.ecran.puzzle .banc-composant');
    const m = await bp.evaluate(() => ({ cases: [...document.querySelectorAll('.banc-case')].map((x) => x.getBoundingClientRect().height), reserve: document.querySelector('.banc-reserve').getBoundingClientRect().top, pied: document.querySelector('.ecran.puzzle .pied').getBoundingClientRect().top }));
    assert(m.cases.every((hh) => hh <= 52), `case vide trop haute : ${m.cases.join(', ')}`);
    assert(m.reserve + 60 < m.pied, 'les pièces commencent au-dessus de « Vérifier »');
    await bc.close();
    log('banc cases basses ok');
  }

  if (matchSeul('reserve defile')) {
    // La réserve du puzzle déborde sur iPhone : au doigt, un geste vertical rapide la fait défiler,
    // et une pièce tenue un court instant se glisse toujours jusqu'à sa case.
    const rc = await b.newContext({ ...devices['iPhone 13'], serviceWorkers: 'block' });
    const rp = await rc.newPage(); rp.on('pageerror', (x) => erreurs.push(x.message));
    await rp.goto(`${URLB}?test&matiere=admin&equipe=1`); await rp.waitForSelector('.tribune');
    let deborde = false;
    for (let essai = 0; essai < 8 && !deborde; essai++) {
      await rp.evaluate(() => { const ix = window.__app.ix; const r = window.__app.tirerRound(ix, 'puzzle', ix.zones.map((z) => z.id), [], Math.random, new Set()); window.__app.lancer({ type: 'express', titre: 'Puzzle', rounds: [r] }); });
      await rp.waitForSelector('.ecran.puzzle .banc-composant');
      await rp.waitForTimeout(150);
      deborde = await rp.evaluate(() => document.querySelector('.banc-reserve').classList.contains('deborde'));
    }
    assert(deborde, 'la réserve devrait déborder sur iPhone 13');
    const cdp = await rc.newCDPSession(rp);
    const toucher = (type, x, y) => cdp.send('Input.dispatchTouchEvent', { type, touchPoints: type === 'touchEnd' ? [] : [{ x, y }] });
    const zone = await rp.evaluate(() => { const r = document.querySelector('.banc-reserve').getBoundingClientRect(); const pc = document.querySelector('.banc-reserve .banc-piece').getBoundingClientRect(); return { x: pc.left + pc.width / 2, bas: r.bottom - 12, haut: r.top + 12 }; });
    // Geste rapide vers le haut : la réserve défile, aucune case ne se remplit.
    await toucher('touchStart', zone.x, zone.bas);
    for (let i = 1; i <= 8; i++) await toucher('touchMove', zone.x, zone.bas - i * 12);
    await toucher('touchEnd');
    await rp.waitForTimeout(300);
    const apres = await rp.evaluate(() => ({ haut: document.querySelector('.banc-reserve').scrollTop, pleines: document.querySelectorAll('.banc-case.pleine').length }));
    assert(apres.haut > 20, `la réserve n'a pas défilé (scrollTop ${apres.haut})`);
    assert.equal(apres.pleines, 0, 'le défilement ne pose aucune pièce');
    // Pièce tenue puis glissée jusqu'à la première case : elle s'y pose. On prend la pièce la plus visible,
    // touchée au milieu de sa partie visible (une pièce longue peut dépasser la hauteur de la réserve).
    await rp.evaluate(() => { document.querySelector('.banc-reserve').scrollTop = 0; });
    await rp.waitForTimeout(150);
    const cible = await rp.evaluate(() => {
      const rr = document.querySelector('.banc-reserve').getBoundingClientRect();
      const vis = [...document.querySelectorAll('.banc-reserve .banc-piece')].map((x) => { const r = x.getBoundingClientRect(); const t = Math.max(r.top, rr.top), bo = Math.min(r.bottom, rr.bottom); return { r, t, bo, h: bo - t }; }).sort((u, v) => v.h - u.h)[0];
      const c = document.querySelector('.banc-case').getBoundingClientRect();
      return { px: vis.r.left + vis.r.width / 2, py: (vis.t + vis.bo) / 2, cx: c.left + c.width / 2, cy: c.top + c.height / 2 };
    });
    await toucher('touchStart', cible.px, cible.py);
    await rp.waitForTimeout(260);
    for (let i = 1; i <= 10; i++) await toucher('touchMove', cible.px + (cible.cx - cible.px) * i / 10, cible.py + (cible.cy - cible.py) * i / 10);
    await toucher('touchEnd');
    await rp.waitForTimeout(200);
    assert.equal(await rp.locator('.banc-case.pleine').count(), 1, 'la pièce tenue puis glissée est posée');
    await rc.close();
    log('reserve defile ok');
  }

  if (matchSeul('production')) {
    const { indexer, composerDefi, composerBoss, estProduction, creerRng, tirerRound, melange, typesIntro } = await import('../app/js/engine.js');
    const read = (f) => JSON.parse(fs.readFileSync('docs/' + f));
    const matieres = [
      { mat: 'admin', eq: 1, f: 'content.json' },
      { mat: 'admin', eq: 2, f: 'admin2.json' },
      { mat: 'oblig', eq: 1, f: 'oblig1.json' },
      { mat: 'oblig', eq: 2, f: 'oblig.json' },
      { mat: 'intro', eq: 2, f: 'intro.json' },
      { mat: 'constit', eq: 2, f: 'constit.json' },
    ];
    const formes = read('formules.json');

    for (const m of matieres) {
      const ix = indexer(read(m.f), m.eq, formes);
      const rng = creerRng(77);
      const zones = ix.zones.map((z) => z.id);

      // 200 défis du jour : aucun type de production
      for (let i = 0; i < 200; i++) {
        const rounds = composerDefi(ix, zones, [], rng);
        for (const r of rounds) {
          assert(!estProduction(r), `Production trouvée dans défi ${m.mat} eq ${m.eq} : ${r.type}`);
        }
      }

      // 200 Trois minutes : aucun type de production
      for (let i = 0; i < 200; i++) {
        const types = m.mat === 'constit' ? ['pouvoirs', 'mot', 'nuancier'] : m.mat === 'intro' ? ['tri', 'mot', 'memory'] : m.mat === 'oblig' ? ['qualif', 'remede', 'qualif'] : ['paires', 'puzzle', 'paires'];
        const deja = new Set();
        const rounds = types.map((t) => tirerRound(ix, t, zones, [], rng, deja));
        for (const r of rounds) {
          assert(!estProduction(r), `Production trouvée dans Trois minutes ${m.mat} : ${r.type}`);
        }
      }

      // 200 Révisions : aucun type de production
      for (let i = 0; i < 200; i++) {
        const z = zones[i % zones.length];
        const deja = new Set();
        let rounds = [];
        if (m.mat === 'intro' || m.mat === 'constit') {
          const dispo = melange(typesIntro(ix, [z]).filter((t) => t !== 'memory' && t !== 'plume'), rng);
          rounds = ['memory', dispo[0], dispo[1] || 'mot'].map((t) => tirerRound(ix, t, [z], [], rng, deja));
        } else {
          const base = m.mat === 'oblig' ? 'qualif' : 'paires';
          const pool = m.mat === 'oblig' ? ['cas', 'remede', 'frise'] : ['puzzle', 'juge', 'plan'];
          if ((ix.formules || []).some((f) => f.zones.includes(z))) pool.push('formule');
          const types = melange(pool, rng);
          rounds = [base, types[0], base].map((t) => tirerRound(ix, t, [z], [], rng, deja));
        }
        for (const r of rounds) {
          assert(!estProduction(r), `Production trouvée dans Révision ${m.mat} : ${r.type}`);
        }
      }

      // Révision des arrêts (obligations) : aucune production non plus.
      if (m.mat === 'oblig') {
        const { roundsArrets } = await import('../app/js/engine.js');
        for (let i = 0; i < 200; i++) {
          const z = zones[i % zones.length];
          for (const r of roundsArrets(ix, z, [], zones.filter((x) => x < z), rng) || []) assert(!estProduction(r), `Production dans la révision des arrêts : ${r.type}`);
        }
      }

      // 200 audiences : exactement une production, jamais en premier
      for (let i = 0; i < 200; i++) {
        const z = zones[i % zones.length];
        const rounds = composerBoss(ix, z, rng);
        assert.equal(rounds.length, 6, `Audience ${m.mat} taille != 6`);
        const prods = rounds.map((r, idx) => ({ r, idx })).filter(({ r }) => estProduction(r, m.mat));
        assert.equal(prods.length, 1, `Audience ${m.mat} eq ${m.eq} zone ${z} : ${prods.length} production(s) (${rounds.map((r) => r.type).join(', ')})`);
        assert.notEqual(prods[0].idx, 0, `Audience ${m.mat} eq ${m.eq} zone ${z} : production en premier (${rounds[0].type})`);
      }
    }
    log('production ok');
  }

  // 14c. Révision du jour (Tâche M)
  if (matchSeul('fusion progression')) {
    const { fusionner3 } = await import('../app/js/fusion.js');
    const base = { xp: 100, jetons: 50, modifie: 1, serie: { n: 3, dernier: 10, record: 5 }, themes: ['palais'], arrets: { a: { b: 1, d: 10 }, c: { b: 2, d: 12 } }, oblig: { xp: 10, zones: { gagnees: [1] } }, inv: { sursis: 1 } };
    const local = { ...structuredClone(base), xp: 140, jetons: 35, modifie: 5, themes: ['palais', 'nuit'], arrets: { a: { b: 2, d: 12 }, c: { b: 2, d: 12 } }, inv: { sursis: 0 } };
    const distant = { ...structuredClone(base), jetons: 56, modifie: 4, serie: { n: 4, dernier: 11, record: 5 }, themes: ['palais', 'rose'], arrets: { a: { b: 1, d: 10 }, c: { b: 3, d: 16 } }, oblig: { xp: 40, zones: { gagnees: [1, 2] } } };
    const f = fusionner3(base, local, distant);
    assert.equal(f.xp, 140); assert.equal(f.jetons, 41, 'jetons : gains et dépenses des deux côtés'); assert.equal(f.oblig.xp, 40);
    assert.deepEqual(f.oblig.zones.gagnees, [1, 2]); assert.deepEqual(f.themes, ['palais', 'nuit', 'rose']);
    assert.deepEqual(f.arrets.a, { b: 2, d: 12 }); assert.deepEqual(f.arrets.c, { b: 3, d: 16 });
    assert.deepEqual(f.serie, { n: 4, dernier: 11, record: 5 }); assert.equal(f.inv.sursis, 0); assert.equal(f.modifie, 5);
    assert.deepEqual(fusionner3({ arrets: { a: { b: 1 } } }, { modifie: 9, arrets: { a: { b: 0 } } }, { modifie: 3, arrets: { a: { b: 2 } } }).arrets.a, { b: 0 }, 'le plus récent gagne');
    assert.equal(fusionner3({ jetons: 10 }, { jetons: 0 }, { jetons: 0 }).jetons, 0, 'jamais sous zéro');
    log('fusion progression ok');
  }

  if (matchSeul('révision du jour') || matchSeul('revision')) {
    const { indexer, composerRevision, PRODUCTION } = await import('../app/js/engine.js');
    const { aRattraper } = await import('../app/js/state.js');
    const read = (f) => JSON.parse(fs.readFileSync('docs/' + f));
    const matieres = [
      { mat: 'admin', eq: 1, f: 'content.json', attendu: ['paires', 'juge', 'paires'] },
      { mat: 'admin', eq: 2, f: 'admin2.json', attendu: ['paires', 'juge', 'paires'] },
      { mat: 'oblig', eq: 1, f: 'oblig1.json', attendu: ['qualif', 'remede', 'qualif'] },
      { mat: 'oblig', eq: 2, f: 'oblig.json', attendu: ['qualif', 'remede', 'qualif'] },
      { mat: 'intro', eq: 2, f: 'intro.json', attendu: ['mot', 'memory', 'mot'] },
      { mat: 'constit', eq: 2, f: 'constit.json', attendu: ['mot', 'memory', 'mot'] },
    ];
    const formes = read('formules.json');

    for (const m of matieres) {
      const ix = indexer(read(m.f), m.eq, formes);
      const zones = ix.zones.filter((z) => !z.travaux).map((z) => z.id);
      const rounds = composerRevision(ix, zones, []);
      assert.equal(rounds.length, 3, `Révision ${m.mat} taille != 3`);
      assert.deepEqual(rounds.map((r) => r.type), m.attendu, `Types révision ${m.mat}`);
      for (const r of rounds) {
        assert(!PRODUCTION.includes(r.type), `Révision ${m.mat} ne doit pas contenir de production (${r.type})`);
      }
    }

    p = null; await pageG1(); // page neuve : celle du groupe a pu être fermée plus haut
    // 1. Jouer une séance avec deux erreurs volontaires
    await p.evaluate(() => {
      const ix = window.__app.ix;
      const c1 = ix.cartes[0].id;
      const c2 = ix.cartes[1].id;
      const rounds = [
        { type: 'appel', carte: c1, nom: 'Fiche 1', q: 'Question test 1', options: [{ t: 'Faux', ok: false }, { t: 'Vrai', ok: true }] },
        { type: 'appel', carte: c2, nom: 'Fiche 2', q: 'Question test 2', options: [{ t: 'Faux', ok: false }, { t: 'Vrai', ok: true }] },
      ];
      window.__app.lancer({ type: 'express', titre: 'Séance erreurs test', rounds });
    });
    // Premier round (c1) : erreur volontaire
    await p.waitForSelector('.qcm.appel');
    await p.locator('.option[data-ok="false"]').click();
    await p.locator('.pied button:not([disabled])').click();
    // Deuxième round (c2) : erreur volontaire
    await p.waitForSelector('.qcm.appel');
    await p.locator('.option[data-ok="false"]').click();
    await p.locator('.pied button:not([disabled])').click();
    // Écran de fin
    await p.waitForSelector('.resultats');
    await p.tap('text=Retour au Palais');
    await p.waitForSelector('.tribune');

    // 2. Le lendemain (?test&decalage=1) : l'entrée « À revoir aujourd'hui » affiche 2 fiches
    await p.goto(URLB + '?test&decalage=1');
    await p.waitForSelector('.tribune');
    const btnRevision = await p.waitForSelector('[data-revision]');
    const txtRevision = await btnRevision.innerText();
    assert.match(txtRevision, /À revoir aujourd’hui/);
    assert.match(txtRevision, /2 fiches que tu as ratées reviennent/);
    await p.screenshot({ path: CAP + 'palais-revision.png' }); await debordement(p, 'palais revision');

    // 3. La séance les propose
    await p.tap('[data-revision]');
    await jouer(p);
    await p.waitForSelector('.resultats');
    const resRevision = await p.waitForSelector('.res-revision');
    const txtRes = await resRevision.innerText();
    assert.match(txtRes, /Fiches revues/);
    assert.match(txtRes, /Revue, elle reviendra plus tard/);
    await p.screenshot({ path: CAP + 'revision-resultats.png' }); await debordement(p, 'revision resultats');

    // 4. Après réussite, retour au Palais -> l'entrée disparaît
    await p.tap('text=Retour au Palais');
    await p.waitForSelector('.tribune');
    assert.equal(await p.$('[data-revision]'), null, 'l’entrée disparaît après la révision');
    log('révision du jour ok');
    await ctx.close(); p = null; ctx = null;
  }

  // 14d. Le grand rangement L2 (Tâche E)
  if (matchSeul('rangement L2')) {
    const rc = await b.newContext({ ...devices['iPhone 13'] });
    const rp = await rc.newPage();
    rp.on('pageerror', (x) => erreurs.push(x.message));
    rp.on('console', (m) => { if (m.type() === 'error' && !/favicon/.test(m.text())) erreurs.push(m.text()); });

    const matieres = [
      { id: 'oblig', equipe: 1, nom: 'obligations' },
      { id: 'admin', equipe: 1, nom: 'administratif' },
    ];

    for (const m of matieres) {
      await rp.goto(`${URLB}?test&matiere=${m.id}&equipe=${m.equipe}`);
      await rp.waitForSelector('.tribune');
      await rp.evaluate((mat) => window.__app.ouvrirMatiere(mat), m.id);
      await rp.waitForSelector('.tribune');

      await rp.evaluate(() => window.__app.aller('role'));
      await rp.waitForSelector('.role-ligne[data-mode="rangement"]');
      await rp.locator('.role-ligne[data-mode="rangement"]').click();
      await rp.waitForSelector('.palais-portes', { state: 'detached' });
      await rp.waitForSelector('.rg-colonne');

      const colonnes = await rp.$$('.rg-colonne');
      assert(colonnes.length >= 2, `${m.nom} : au moins 2 colonnes (trouvé ${colonnes.length})`);

      const noms = await rp.$$eval('.rg-colonne .rg-nom', (els) => els.map((el) => el.textContent.trim()));
      assert.equal(noms.length, colonnes.length);
      for (const nom of noms) {
        assert(nom.length > 0, `${m.nom} : nom de colonne non vide`);
        assert(!/\?\s*$/.test(nom), `${m.nom} : nom de colonne sans '?' final ("${nom}")`);
      }

      let premierePiece = true;
      while (!(await rp.$('.fin-epreuve'))) {
        await rp.waitForSelector('.rg-piece', { timeout: 10000 });
        const piece = rp.locator('.rg-piece');

        const texte = (await piece.innerText()).trim();
        assert(texte.length > 0, `${m.nom} : chaque pièce qui tombe porte un texte`);

        const bonId = await piece.getAttribute('data-bon');
        assert(bonId, `${m.nom} : repère de la bonne colonne présent`);

        if (premierePiece) {
          const mauvaiseCol = rp.locator(`.rg-colonne:not([data-col="${bonId}"])`).first();
          await mauvaiseCol.click();

          assert.equal(await rp.locator('.rg-piece').count(), 1, `${m.nom} : la pièce ne disparaît pas sur mauvaise colonne`);

          const noteMauvaise = (await rp.locator('.rg-note').innerText()).trim();
          assert(noteMauvaise.length > 0, `${m.nom} : note non vide après mauvaise colonne`);
          assert(noteMauvaise.includes('Pas dans cette colonne'), `${m.nom} : mauvaise colonne affiche "Pas dans cette colonne."`);

          premierePiece = false;
        }

        const bonneCol = rp.locator(`.rg-colonne[data-col="${bonId}"]`);
        await bonneCol.click();

        await rp.waitForSelector('.rg-note.explique', { timeout: 3000 });
        const explication = (await rp.locator('.rg-note').innerText()).trim();
        assert(explication.length > 0, `${m.nom} : explication de la pièce affichée`);

        await rp.waitForSelector('.rg-piece', { state: 'detached', timeout: 3000 });
        await rp.waitForSelector('.rg-piece, .fin-epreuve', { timeout: 6000 });
      }

      await rp.waitForSelector('.fin-epreuve .revelation');
      const titreRecap = await rp.$eval('.revelation h3', (el) => el.textContent.trim());
      assert.equal(titreRecap, 'Le rangement', `${m.nom} : titre récapitulatif "Le rangement"`);

      const recapItems = await rp.$$('.mem-recap li');
      assert(recapItems.length >= 5, `${m.nom} : au moins 5 pièces dans le récapitulatif (${recapItems.length})`);

      await debordement(rp, `récapitulatif grand rangement ${m.nom}`);

      await rp.locator('.fin-epreuve .pied button:not([disabled])').click();
      await rp.waitForSelector('.resultats');
      await debordement(rp, `résultats grand rangement ${m.nom}`);

      await rp.tap('text=Retour au Palais');
      await rp.waitForSelector('.tribune');
    }

    await rc.close();
    log('rangement L2 ok');
  }

  // 14b. Animations de passage d'écran et du Palais (Tâche P)
  if (matchSeul('animations')) {
    const ac = await b.newContext({ ...devices['iPhone 13'], locale: 'fr-FR' });
    const ap = await ac.newPage();
    await ap.goto(`${URLB}?test&anim`);
    await ap.waitForSelector('.tribune');

    await debordement(ap, 'Palais initial avec animations');

    // Navigation Palais -> Vers l'examen
    await ap.locator('.role-ligne[data-mode="vers-examen"]').click();

    // 1. Le nouvel écran est cliquable tout de suite
    const btnNiveau1 = ap.locator('.role-ligne[data-mode="niveau-1"]');
    assert(await btnNiveau1.isVisible(), 'Nouvel écran visible tout de suite');
    const pointerEvents = await btnNiveau1.evaluate((el) => window.getComputedStyle(el).pointerEvents);
    assert.notEqual(pointerEvents, 'none', 'Nouvel écran cliquable tout de suite');

    // Débordement pendant l'animation
    await debordement(ap, 'Pendant animation navigation');

    // 2. Le clone sortant a disparu au bout de 700 ms
    await ap.waitForTimeout(700);
    const clonesRestants = await ap.locator('.clone-sortant').count();
    assert.equal(clonesRestants, 0, 'Le clone sortant a disparu au bout de 700 ms');

    // Débordement après l'animation
    await debordement(ap, 'Après animation navigation');

    // 3. Navigation retour vers le Palais
    await ap.locator('.bouton-matiere:has-text("Retour au Palais")').click();
    await ap.waitForSelector('.tribune');
    await debordement(ap, 'Pendant animation retour');

    await ap.waitForTimeout(700);
    assert.equal(await ap.locator('.clone-sortant').count(), 0, 'Le clone sortant de retour a disparu au bout de 700 ms');
    await debordement(ap, 'Palais après retour');

    // 4. Test navigation par onglet (Chambres)
    await ap.locator('button.onglet[data-onglet="carte"]').click();
    await ap.waitForSelector('.page, .tour-ecran');
    await debordement(ap, 'Pendant animation onglet');

    await ap.waitForTimeout(700);
    assert.equal(await ap.locator('.clone-sortant').count(), 0, 'Le clone sortant d’onglet a disparu au bout de 700 ms');
    await debordement(ap, 'Chambres après animation');

    await ac.close();
    log('animations ok');
  }

  // 14c. Mode test réservé à la machine locale (Tâche 1a)
  // Politique de sécurité du contenu : aucune violation sur les écrans principaux ni sur la page de partage.
  // Sauvegarde groupée : un rechargement aussitôt après une séance ne perd rien.
  // Fenêtres au clavier : focus dedans, Échap ferme, focus rendu ; faux boutons activables au clavier.
  // Défi d'ami illisible (épreuve inconnue) : refusé proprement, sans séance.
  if (matchSeul('defi illisible')) {
    const c = await b.newContext({ ...devices['iPhone 13'], locale: 'fr-FR', serviceWorkers: 'block' });
    const p = await c.newPage(); p.on('pageerror', (e) => erreurs.push(e.message));
    await p.addInitScript(() => localStorage.setItem('gdroit-session', JSON.stringify({ access_token: 'jeton', refresh_token: 'r', expire: Date.now() + 3600000, user: { id: 'u-1' } })));
    await p.route('**/rest/v1/rpc/lire_defi', (route) => route.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify({ id: 'd-1', statut: 'ouvert', matiere: 'admin', pseudo_auteur: 'Ami', score_auteur: 1, rounds: [{ type: 'inexistant' }] }) }));
    await p.goto(URLB + '?test'); await p.waitForSelector('.tribune');
    await p.evaluate(() => window.__app.releverDefi('d-1'));
    await p.waitForSelector('text=Ce défi est illisible.');
    assert.equal(await p.locator('.entete-seance').count(), 0, 'aucune séance lancée');
    await c.close();
    log('defi illisible ok');
  }

  if (matchSeul('encore une')) {
    const c = await b.newContext({ ...devices['iPhone 13'], locale: 'fr-FR', serviceWorkers: 'block' });
    const p = await c.newPage(); p.on('pageerror', (e) => erreurs.push(e.message));
    await p.goto(URLB + '?test'); await p.waitForSelector('.tribune');
    await p.evaluate(() => window.__app.aller('role')); await p.tap('.role-ligne[data-mode="paires"]'); await jouer(p);
    await p.waitForSelector('[data-encore-mode]');
    assert.equal(await p.locator('[data-vers-defi]').count(), 1, 'Défi du jour proposé tant qu’il n’est pas fait');
    await p.waitForTimeout(2500); await p.locator('[data-encore-mode]').scrollIntoViewIfNeeded(); await p.screenshot({ path: CAP + 'encore-une.png' });
    const boutons = await p.locator('.resultats .pied button').allInnerTexts();
    assert.ok(boutons[0].includes('Encore une') && boutons.indexOf('Retour au Palais') > 1, `ordre des boutons : ${boutons}`);
    await p.tap('[data-encore-mode]');
    await p.waitForSelector('.entete-seance'); await p.waitForSelector('.paires');
    assert.equal(await p.locator('.resultats').count(), 0, 'la nouvelle séance remplace les résultats');
    await jouer(p);
    // Le défi fait aujourd'hui, le second bouton disparaît.
    await p.evaluate(() => window.__app.lancerDefi()); await p.waitForSelector('.entete-seance'); await jouer(p);
    await p.tap('text=Retour au Palais'); await p.waitForSelector('.tribune');
    await p.evaluate(() => window.__app.aller('role')); await p.tap('.role-ligne[data-mode="paires"]'); await jouer(p);
    await p.waitForSelector('[data-encore-mode]');
    assert.equal(await p.locator('[data-vers-defi]').count(), 0, 'plus de renvoi au défi une fois fait');
    await c.close();
    log('encore une ok');
  }

  if (matchSeul('tour')) {
    const c = await b.newContext({ ...devices['iPhone 13'], locale: 'fr-FR', serviceWorkers: 'block' });
    const p = await c.newPage(); p.on('pageerror', (e) => erreurs.push(e.message));
    await p.goto(URLB + '?test&jour=2026-12-20'); await p.waitForSelector('.tribune'); // hors chambre temporaire
    await p.evaluate(() => { const e = window.__app.etat(); e.zones.ouvertes = [1, 2, 3, 4, 5]; e.zones.gagnees = [1, 2, 3, 4]; e.zones.parfaites = [2]; window.__app.aller('carte'); });
    await p.waitForSelector('.tour-ecran');
    const n = await p.evaluate(() => window.__app.ix.zones.length);
    assert.equal(await p.locator('.tour-etage').count(), n, 'un étage par chambre');
    const etats = await p.evaluate(() => Object.fromEntries([...document.querySelectorAll('.tour-etage')].map((e) => [e.dataset.zone, e.dataset.etat])));
    assert.equal(etats[1], 'gagnee'); assert.equal(etats[2], 'parfaite'); assert.equal(etats[5], 'cours'); assert.equal(etats[6], 'fermee');
    assert.match(await p.locator('.tour-tiroir h2').innerText(), new RegExp((await p.evaluate(() => window.__app.ix.zones.find((z) => z.id === 5).titre)).slice(0, 8)), 'le tiroir montre la chambre en cours');
    await p.waitForTimeout(400); await p.screenshot({ path: CAP + 'tour.png' });
    await debordement(p, 'tour');
    await p.tap('.tour-poignee'); await p.waitForSelector('.tour-tiroir.ouvert .tour-liste .carte-arret');
    await p.tap('.tour-poignee');
    // Descendre d'un étage change le tiroir.
    await p.evaluate(() => { const d = document.querySelector('.tour-defile'); d.scrollBy({ top: d.querySelector('.tour-etage').offsetHeight }); });
    await p.waitForFunction(() => document.querySelector('.tour-tiroir .tour-etiquette').textContent === 'Chambre 4');
    // Une audience gagnée depuis la dernière visite s'allume.
    await p.evaluate(() => { const e = window.__app.etat(); e.zones.gagnees.push(5); e.zones.ouvertes.push(6); window.__app.aller('palais'); window.__app.aller('carte'); });
    await p.waitForSelector('.tour-etage.allumage[data-zone="5"]');
    // La liste reste à un geste, et le choix est retenu.
    await p.tap('[data-vers-liste]'); await p.waitForSelector('.parcours .salle');
    assert.equal((await etat(p)).reglages.vueChambres, 'liste');
    await p.tap('[data-vers-tour]'); await p.waitForSelector('.tour-ecran');
    await c.close();
    log('tour ok');
  }

  if (matchSeul('arrets chambre')) {
    // Obligations : la chambre se révise en deux parties, ses arrêts et ses cas pratiques.
    const c = await b.newContext({ ...devices['iPhone 13'], locale: 'fr-FR', serviceWorkers: 'block' });
    const p = await c.newPage(); p.on('pageerror', (e) => erreurs.push(e.message));
    for (const eq of [1, 2]) {
      await p.goto(`${URLB}?test&matiere=oblig&equipe=${eq}`); await p.waitForSelector('.tribune');
      await p.evaluate(() => window.__app.ouvrirMatiere('oblig')); await p.waitForSelector('.tribune');
      await p.evaluate(() => { const e = window.__app.etat().oblig; e.zones.ouvertes = [1, 2, 3, 4]; e.zones.gagnees = [1, 2, 3]; window.__app.aller('carte'); });
      await p.waitForSelector('.tour-ecran');
      await p.waitForFunction(() => document.querySelector('.tour-tiroir .tour-etiquette').textContent === 'Chambre 4');
      await p.waitForSelector('.tour-actions.deux [data-reviser-arrets]');
      assert.equal(await p.locator('.tour-actions [data-reviser]').innerText(), 'Cas pratiques');
      await p.waitForTimeout(400); await p.screenshot({ path: `${CAP}arrets-chambre-${eq}.png` });
      await debordement(p, 'tiroir obligations');
      await p.tap('[data-reviser-arrets]'); await p.waitForSelector('.scene');
      const types = await p.evaluate(() => window.__app.etat().oblig.enCours.rounds.map((r) => r.type));
      assert.deepEqual(types, ['puzzle', 'paires', 'puzzle'], 'arrêts : une fiche, les apports, une autre fiche');
      await jouer(p, { capture: `arrets-${eq}`, auHasard: true });
      await p.waitForSelector('.resultats');
    }
    await c.close();
    log('arrets chambre ok');
  }

  if (matchSeul('fiche parcours')) {
    const c = await b.newContext({ ...devices['iPhone 13'], locale: 'fr-FR', serviceWorkers: 'block' });
    const p = await c.newPage(); p.on('pageerror', (e) => erreurs.push(e.message));
    await p.addInitScript(() => localStorage.setItem('gdroit-session', JSON.stringify({ access_token: 'faux', refresh_token: 'faux', expire: Date.now() + 36e5, user: { id: '00000000-0000-0000-0000-0000000000aa', email: 'admin@exemple.fr' } })));
    await p.route('**/rest/v1/**', (r) => r.fulfill({ status: 200, contentType: 'application/json', body: '[]' }));
    await p.route('**/auth/v1/**', (r) => r.fulfill({ status: 200, contentType: 'application/json', body: '{}' }));
    const fiche = { cree_le: '2026-10-01T10:00:00Z', vu_le: new Date().toISOString(), serie: { n: 2, record: 4 }, porte: {}, jours: [{ j: new Date().toLocaleDateString('sv-SE'), n: 2 }], etapes: { connexion: '2026-10-02T10:00:00Z', premiere: '2026-10-03T10:00:00Z', cinquieme: null, serie3: null }, seances: { debut: 5, fin: 4, duree: 200, score: 70 }, abandons: [{ epreuve: 'memory', i: 1, n: 1, duree: 20 }], jeux: [{ jeu: 'memory', n: 3, score: 60 }], heures: Array.from({ length: 24 }, (_, k) => (k === 21 ? 3 : 0)), matieres: [{ cle: 'admin', nom: 'Droit administratif', xp: 400, gagnees: 1, ouvertes: 2, parfaites: 0, acquis: 3, vues: 10 }], appareil: { os: 'iOS', installee: true }, notifications: 0, social: { amis: 1 }, suivi_depuis: '2026-11-08T10:00:00Z' };
    await p.route('**/rest/v1/rpc/admin_fiche_parcours', (r) => r.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify(fiche) }));
    await p.goto(URLB + '?test'); await p.waitForSelector('.tribune');
    await p.evaluate(() => window.__app.ficheCompte({ id: '00000000-0000-0000-0000-000000000001', pseudo: 'Exemple', email: 'exemple@exemple.fr', acces: 'testeur', jetons: 0, cree_le: '2026-10-01T10:00:00Z', vu_le: new Date().toISOString() }));
    await p.waitForSelector('.pf');
    assert.equal(await p.locator('.pf-cal .cal-case').count(), 56, 'huit semaines');
    assert.equal(await p.locator('.pf-etapes li.fait').count(), 3, 'trois étapes franchies');
    assert.equal(await p.locator('.pf-heures i').count(), 24);
    assert.match(await p.locator('.pf-pastille').innerText(), /Occasionnel|Régulier/);
    await debordement(p, 'fiche parcours');
    await c.close();
    log('fiche parcours ok');
  }

  if (matchSeul('commentaires')) {
    const c = await b.newContext({ ...devices['iPhone 13'], locale: 'fr-FR', serviceWorkers: 'block' });
    const p = await c.newPage(); p.on('pageerror', (e) => erreurs.push(e.message));
    await p.goto(URLB + '?test&jour=2026-11-18'); await p.waitForSelector('.tribune');
    // Réservé au droit administratif, équipe 1, jusqu'à l'évaluation du 19 novembre 2026.
    await p.evaluate(() => { const e = window.__app.etat(); e.matiere = 'admin'; e.equipe = 2; window.__app.aller('carte'); });
    await p.waitForSelector('.tour-ecran'); assert(await p.waitForFunction(() => document.querySelectorAll('.tour-ecran').length === 1 && !document.querySelector('.tour-etage[data-zone="td"]'), null, { timeout: 4000 }).then(() => true, () => false), 'pas en équipe 2');
    await p.evaluate(() => { const e = window.__app.etat(); e.equipe = 1; e.reglages.bullesVues = { commentaire: true }; window.__app.aller('palais'); window.__app.aller('carte'); });
    await p.waitForSelector('.tour-etage[data-zone="td"][data-etat="cours"]');
    assert.equal(await p.locator('[data-mode="commentaire"]').count(), 0, 'rien dans le rôle');
    await p.evaluate(() => document.querySelector('.tour-etage[data-zone="td"] .tour-boite').click()); await p.waitForSelector('.cmt-arrets');
    assert.equal(await p.locator('.cmt-arret').count(), 11, 'onze arrêts');
    await p.tap('[data-cmt="mc"]');
    await p.waitForSelector('.cmt-qcm'); await p.tap('.option[data-ok="true"]'); await p.tap('.pied .cta');
    await p.waitForSelector('.cmt-qcm .option'); await p.tap('.option[data-ok="true"]'); await p.tap('.pied .cta');
    await p.waitForSelector('.cmt-trous');
    for (const m of ['décret du Président', 'conseil des ministres', 'l’avait prévu', 'incompétence']) {
      // les mots se replacent dans l'ordre du texte
      await p.locator('.cmt-reserve .cmt-morceau', { hasText: m }).first().tap();
    }
    await p.tap('.pied .cta'); await p.tap('.pied .cta');
    await p.waitForSelector('.cmt-ligne');
    const n = await p.locator('.cmt-reserve .cmt-morceau').count();
    for (let i = 0; i < n; i++) await p.tap(`.cmt-reserve .cmt-morceau[data-i="${i}"]`);
    await p.tap('.pied .cta'); await p.waitForSelector('.cmt-corrige.juste'); await p.tap('.pied .cta');
    await p.waitForSelector('.cmt-plan');
    for (const t of ['Un décret présidentiel par sa seule délibération en conseil des ministres', 'L’application de la jurisprudence Meyet', 'Le principe du parallélisme des compétences', 'L’incompétence du Premier ministre faute d’habilitation', 'La faculté d’autoriser la modification par décret simple (Collas)', 'L’absence d’autorisation dans le décret de 1991']) await p.locator('.cmt-reserve .cmt-morceau', { hasText: t }).first().tap();
    await p.tap('.pied .cta'); assert.equal(await p.locator('.cmt-plan li.juste').count(), 6, 'plan exact');
    await p.tap('.pied .cta');
    await p.waitForSelector('.cmt-champs');
    const modeles = ['Le Premier ministre peut-il modifier par décret simple un décret délibéré en conseil des ministres alors que cette délibération n’était pas obligatoire ?', 'La délibération en conseil des ministres suffit-elle à soustraire un décret à la compétence du Premier ministre ?', 'Un décret présidentiel par sa seule délibération en conseil des ministres', 'L’incompétence du Premier ministre faute d’habilitation'];
    for (let i = 0; i < modeles.length; i++) await p.locator('.cmt-ecrit').nth(i).fill(modeles[i]);
    await p.tap('.pied .cta'); await p.waitForSelector('.cmt-bilan');
    assert.equal(await p.locator('.cmt-bilan.juste').count(), 4, 'restitution exacte reconnue');
    await debordement(p, 'commentaire');
    await p.tap('.pied .cta'); await p.waitForSelector('.resultats');
    const s = await p.evaluate(() => window.__app.etat().commentaires.mc);
    assert.equal(s.niveau, 1, 'l’arrêt monte d’un niveau'); assert.equal(s.seances, 1);
    // Tous au niveau « Maîtrisé » : la chambre bonus est validée et s'allume.
    await p.evaluate(() => { const e = window.__app.etat(); for (const id of ['perreux', 'americains', 'mc', 'tende', 'gip', 'airfrance', 'fnvsa', 'fas', 'ablyazov', 'polynesie', 'amp']) e.commentaires[id] = { niveau: 2, seances: 3, scores: {} }; window.__app.aller('carte'); });
    await p.waitForSelector('.tour-etage.allumage[data-zone="td"][data-etat="gagnee"]');
    await c.close();
    log('commentaires ok');
  }

  if (matchSeul('eval oblig')) {
    // Obligations, équipe 1 : la chambre temporaire des 59 questions, jusqu'au 29 novembre 2026.
    const c = await b.newContext({ ...devices['iPhone 13'], locale: 'fr-FR', serviceWorkers: 'block' });
    const p = await c.newPage(); p.on('pageerror', (e) => erreurs.push(e.message));
    const ouvrir = async (jour, equipe) => {
      await p.goto(`${URLB}?test&jour=${jour}&matiere=oblig&equipe=${equipe}`); await p.waitForSelector('.tribune');
      await p.evaluate(() => window.__app.ouvrirMatiere('oblig')); await p.waitForSelector('.tribune');
      await p.waitForFunction((eq) => window.__app.etat().matiere === 'oblig' && window.__app.etat().equipe === eq, equipe);
      await p.evaluate(() => { window.__app.etat().reglages.bullesVues = { commentaire: true }; window.__app.aller('carte'); }); await p.waitForSelector('.tour-ecran .tour-etage');
    };
    await ouvrir('2026-11-20', 2); assert(await p.waitForFunction(() => document.querySelectorAll('.tour-ecran').length === 1 && !document.querySelector('.tour-etage[data-zone="td"]'), null, { timeout: 4000 }).then(() => true, () => false), 'pas en équipe 2');
    await ouvrir('2026-11-30', 1); assert(await p.waitForFunction(() => document.querySelectorAll('.tour-ecran').length === 1 && !document.querySelector('.tour-etage[data-zone="td"]'), null, { timeout: 4000 }).then(() => true, () => false), 'fermée après le 29 novembre');
    // Le droit administratif a perdu sa chambre bonus : l'évaluation est passée.
    await p.evaluate(() => { const e = window.__app.etat(); e.matiere = 'admin'; window.__app.aller('carte'); }); await p.waitForSelector('.tour-ecran');
    assert(await p.waitForFunction(() => document.querySelectorAll('.tour-ecran').length === 1 && !document.querySelector('.tour-etage[data-zone="td"]'), null, { timeout: 4000 }).then(() => true, () => false), 'plus de chambre bonus en administratif');
    await ouvrir('2026-11-29', 1);
    await p.waitForSelector('.tour-etage[data-zone="td"][data-etat="cours"]');
    await p.evaluate(() => document.querySelector('.tour-etage[data-zone="td"] .tour-boite').click()); await p.waitForSelector('.cmt-arrets');
    assert.equal(await p.locator('.cmt-arret').count(), 59, '59 questions');
    const D = await p.evaluate(async () => { const m = await import('./js/eval-oblig-data.js'); return m.QUESTIONS.map((x) => ({ n: x.n, mots: [...x.trou.matchAll(/\{\{(.+?)\}\}/g)].map((y) => y[1]), points: x.points })); });
    await p.tap('[data-cmt-prio]');
    // Une séance parfaite : 4 questions à reconnaître et compléter, et 4 pièges au milieu.
    for (let k = 0; k < 20; k++) {
      await p.waitForSelector('.cmt-qcm .options:not(.repondu) .option, .cmt-trous .cmt-trou:not([disabled]), .resultats');
      if (await p.locator('.resultats').count()) break;
      if (await p.locator('.cmt-trous').count()) {
        const n = Number((await p.locator('.cmt-ref').innerText()).match(/Question (\d+)/)[1]);
        for (const m of D.find((x) => x.n === n).mots) await p.locator('.cmt-reserve .cmt-morceau', { hasText: m }).filter({ hasText: new RegExp(`^${m.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}$`) }).first().tap();
        await p.tap('.pied .cta'); assert.equal(await p.locator('.cmt-trou.faux').count(), 0, `trous de la question ${n}`);
        await p.tap('.pied .cta');
      } else { await p.tap('.options:not(.repondu) .option[data-ok="true"]'); await p.tap('.pied .cta'); }
    }
    await p.waitForSelector('.resultats');
    const suivis = await p.evaluate(() => window.__app.etat().evalOblig);
    assert.deepEqual(Object.keys(suivis).filter((n) => suivis[n].seances).map(Number).sort((a, b) => a - b), [1, 2, 3, 4], 'les quatre premières questions');
    assert(Object.values(suivis).filter((s) => s.seances).every((s) => s.niveau === 1), 'elles passent « Reconnue »');
    // Au niveau « Maîtrisée », on restitue : une réponse complète retrouve tous les points.
    await p.evaluate(() => { window.__app.etat().evalOblig[25] = { niveau: 2, seances: 2, scores: {} }; window.__app.aller('carte'); });
    await p.waitForSelector('.tour-ecran');
    await p.evaluate(() => document.querySelector('.tour-etage[data-zone="td"] .tour-boite').click()); await p.waitForSelector('.cmt-arrets');
    await p.tap('[data-cmt="25"]');
    await p.waitForSelector('.cmt-ecrit');
    await p.locator('.cmt-ecrit').fill(D.find((x) => x.n === 25).points.join('. '));
    await p.tap('.pied .cta'); await p.waitForSelector('.eval-points');
    assert.equal(await p.locator('.eval-points li.faux').count(), 0, 'tous les points retrouvés');
    await debordement(p, 'restitution');
    await p.tap('.pied .cta');
    // Puis les pièges, et la fin.
    for (let k = 0; k < 6 && !(await p.locator('.resultats').count()); k++) { await p.waitForSelector('.cmt-qcm .options:not(.repondu) .option, .resultats'); if (await p.locator('.resultats').count()) break; await p.tap('.options:not(.repondu) .option[data-ok="true"]'); await p.tap('.pied .cta'); }
    await p.waitForSelector('.resultats');
    assert.equal(await p.evaluate(() => window.__app.etat().evalOblig[25].niveau), 3, 'question 25 restituée');
    // Toutes maîtrisées : la salle est validée.
    await p.evaluate(() => { const e = window.__app.etat(); for (let n = 1; n <= 59; n++) e.evalOblig[n] = { niveau: 2, seances: 2, scores: {} }; window.__app.aller('carte'); });
    await p.waitForSelector('.tour-etage[data-zone="td"][data-etat="gagnee"]');
    await c.close();
    log('eval oblig ok');
  }

  if (matchSeul('galop admin')) {
    // Administratif, équipe 2 : la chambre temporaire du galop, jusqu'au 7 décembre 2026.
    const c = await b.newContext({ ...devices['iPhone 13'], locale: 'fr-FR', serviceWorkers: 'block' });
    const p = await c.newPage(); p.on('pageerror', (e) => erreurs.push(e.message));
    const ouvrir = async (jour, equipe) => {
      await p.goto(`${URLB}?test&jour=${jour}&matiere=admin&equipe=${equipe}`); await p.waitForSelector('.tribune');
      await p.evaluate(() => window.__app.ouvrirMatiere('admin')); await p.waitForSelector('.tribune');
      await p.waitForFunction((eq) => window.__app.etat().matiere === 'admin' && window.__app.etat().equipe === eq, equipe);
      await p.evaluate(() => { window.__app.etat().reglages.bullesVues = { commentaire: true }; window.__app.aller('carte'); }); await p.waitForSelector('.tour-ecran .tour-etage');
    };
    await ouvrir('2026-12-01', 1); assert(await p.waitForFunction(() => document.querySelectorAll('.tour-ecran').length === 1 && !document.querySelector('.tour-etage[data-zone="td"]'), null, { timeout: 4000 }).then(() => true, () => false), 'pas en équipe 1');
    await ouvrir('2026-11-23', 2); assert(await p.waitForFunction(() => document.querySelectorAll('.tour-ecran').length === 1 && !document.querySelector('.tour-etage[data-zone="td"]'), null, { timeout: 4000 }).then(() => true, () => false), 'pas avant le 24 novembre');
    await ouvrir('2026-12-08', 2); assert(await p.waitForFunction(() => document.querySelectorAll('.tour-ecran').length === 1 && !document.querySelector('.tour-etage[data-zone="td"]'), null, { timeout: 4000 }).then(() => true, () => false), 'fermée après le 7 décembre');
    await ouvrir('2026-12-07', 2);
    await p.waitForSelector('.tour-etage[data-zone="td"][data-etat="cours"]');
    await p.evaluate(() => document.querySelector('.tour-etage[data-zone="td"] .tour-boite').click()); await p.waitForSelector('.cmt-arrets');
    const D = await p.evaluate(async () => { const m = await import('./js/galop-admin-data.js'); return m.QUESTIONS.map((x) => ({ n: x.n, mots: [...x.trou.matchAll(/\{\{(.+?)\}\}/g)].map((y) => y[1]), points: x.points })); });
    assert.equal(await p.locator('.cmt-arret').count(), D.length, 'toutes les questions listées');
    assert.equal(await p.locator('.cmt-liste h1').innerText(), 'Galop');
    await p.tap('[data-cmt-prio]');
    for (let k = 0; k < 20; k++) {
      await p.waitForSelector('.cmt-qcm .options:not(.repondu) .option, .cmt-trous .cmt-trou:not([disabled]), .resultats');
      if (await p.locator('.resultats').count()) break;
      if (await p.locator('.cmt-trous').count()) {
        const n = Number((await p.locator('.cmt-ref').innerText()).match(/Question (\d+)/)[1]);
        for (const m of D.find((x) => x.n === n).mots) await p.locator('.cmt-reserve .cmt-morceau').filter({ hasText: new RegExp(`^${m.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}$`) }).first().tap();
        await p.tap('.pied .cta'); assert.equal(await p.locator('.cmt-trou.faux').count(), 0, `trous de la question ${n}`);
        await p.tap('.pied .cta');
      } else { await p.tap('.options:not(.repondu) .option[data-ok="true"]'); await p.tap('.pied .cta'); }
    }
    await p.waitForSelector('.resultats');
    const suivis = await p.evaluate(() => window.__app.etat().galopAdmin);
    assert.deepEqual(Object.keys(suivis).filter((n) => suivis[n].seances).map(Number).sort((a, b) => a - b), [1, 2, 3, 4], 'les quatre premières questions');
    assert.equal(await p.evaluate(() => window.__app.etat().evalOblig), undefined, 'le suivi d’obligations reste à part');
    // Restitution complète d'une question d'arrêt.
    await p.evaluate(() => { window.__app.etat().galopAdmin[44] = { niveau: 2, seances: 2, scores: {} }; window.__app.aller('carte'); });
    await p.waitForSelector('.tour-ecran');
    await p.evaluate(() => document.querySelector('.tour-etage[data-zone="td"] .tour-boite').click()); await p.waitForSelector('.cmt-arrets');
    await p.tap('[data-cmt="44"]'); await p.waitForSelector('.cmt-ecrit');
    await p.locator('.cmt-ecrit').fill(D.find((x) => x.n === 44).points.join('. '));
    await p.tap('.pied .cta'); await p.waitForSelector('.eval-points');
    assert.equal(await p.locator('.eval-points li.faux').count(), 0, 'tous les points retrouvés');
    await debordement(p, 'restitution galop');
    await p.screenshot({ path: 'tests/captures/galop-restitution.png' });
    await p.evaluate(() => { const e = window.__app.etat(); for (const x of Object.keys(e.galopAdmin)) delete e.galopAdmin[x]; for (let n = 1; n <= 57; n++) e.galopAdmin[n] = { niveau: 2, seances: 2, scores: {} }; window.__app.aller('carte'); });
    await p.waitForSelector('.tour-etage[data-zone="td"][data-etat="gagnee"]');
    await c.close();
    log('galop admin ok');
  }

  if (matchSeul('hebdo')) {
    // L'article de la semaine : fenêtre à l'arrivée (une fois), carte sur l'accueil, exercice, score gardé.
    const c = await b.newContext({ ...devices['iPhone 13'], locale: 'fr-FR', serviceWorkers: 'block' });
    const p = await c.newPage(); p.on('pageerror', (e) => erreurs.push(e.message));
    for (const [mat, eq] of [['intro', 1], ['admin', 2]]) {
      await p.goto(`${URLB}?test&hebdo&matiere=${mat}&equipe=${eq}`); await p.waitForSelector('.tribune');
      await p.evaluate((m) => { window.__app.ouvrirMatiere(m); }, mat); await p.waitForSelector('.tribune');
      await p.waitForSelector('[data-hebdo]');
    }
    await p.evaluate(() => { const e = window.__app.etat(); e.hebdo = {}; window.__app.aller('palais'); });
    await p.waitForSelector('.boite-hebdo');
    assert.match(await p.locator('.boite-hebdo').innerText(), /Droit au but[\s\S]*@media_droit_au_but[\s\S]*Lis l’article avant/);
    await debordement(p, 'fenêtre hebdo');
    await p.tap('[data-hebdo-fenetre]');
    const nbHebdo = await p.evaluate(async () => (await import('./js/hebdo.js')).articleCourant().questions.length);
    for (let k = 0; k < 20; k++) {
      await p.waitForSelector('.hebdo-qcm .options:not(.repondu) .option, .resultats');
      if (await p.locator('.resultats').count()) break;
      await p.tap('.options:not(.repondu) .option[data-ok="true"]'); await p.tap('.pied .cta');
    }
    await p.waitForSelector('.resultats');
    const sv = await p.evaluate(() => Object.values(window.__app.etat().hebdo)[0]);
    assert(sv.fait && sv.meilleur === nbHebdo, `exercice fait, ${nbHebdo} sur ${nbHebdo}`);
    // Fait : la carte est repliée, avec le score ; on peut la déplier et la replier.
    await p.evaluate(() => window.__app.aller('palais')); await p.waitForSelector('.hebdo.repliee [data-hebdo-plier][aria-expanded="false"]');
    assert.match(await p.locator('.hebdo-fait').innerText(), new RegExp(`${nbHebdo} sur ${nbHebdo}`));
    await p.tap('[data-hebdo-plier]'); await p.waitForSelector('.hebdo:not(.repliee)');
    assert.match(await p.locator('[data-hebdo-jouer]').innerText(), new RegExp(`meilleur score : ${nbHebdo} sur ${nbHebdo}`));
    await p.tap('[data-hebdo-plier]'); await p.waitForSelector('.hebdo.repliee');
    assert.equal(await p.evaluate(() => Object.values(window.__app.etat().hebdo)[0].repliee), true, 'le choix est gardé');
    assert.equal(await p.locator('.boite-hebdo').count(), 0, 'la fenêtre ne revient pas');
    await c.close();
    log('hebdo ok');
  }

  if (matchSeul('fenetres clavier')) {
    const c = await b.newContext({ ...devices['iPhone 13'], locale: 'fr-FR', serviceWorkers: 'block' });
    const p = await c.newPage(); p.on('pageerror', (e) => erreurs.push(e.message));
    await p.goto(URLB + '?test'); await p.waitForSelector('.tribune');
    // Une fenêtre bâtie comme celles de l'appli (fond qui ferme au toucher), ouverte depuis un bouton.
    await p.evaluate(() => {
      const b = document.createElement('button'); b.id = 'ouvre'; b.textContent = 'Ouvrir'; document.body.append(b);
      b.addEventListener('click', () => {
        const voile = document.createElement('div'); voile.className = 'voile';
        voile.addEventListener('click', (e) => { if (e.target === voile) voile.remove(); });
        voile.innerHTML = '<div class="boite"><p>Essai</p><button>Un</button><button>Deux</button></div>';
        document.body.append(voile);
      });
    });
    await p.focus('#ouvre'); await p.keyboard.press('Enter');
    await p.waitForSelector('.voile .boite[aria-modal="true"][role="dialog"]');
    await p.waitForTimeout(100);
    assert(await p.evaluate(() => document.querySelector('.voile').contains(document.activeElement)), 'focus dans la fenêtre');
    for (let i = 0; i < 5; i++) await p.keyboard.press('Tab');
    assert(await p.evaluate(() => document.querySelector('.voile').contains(document.activeElement)), 'Tab reste dans la fenêtre');
    await p.keyboard.press('Escape');
    await p.waitForSelector('.voile', { state: 'detached' });
    assert.equal(await p.evaluate(() => document.activeElement?.id), 'ouvre', 'focus rendu au bouton');
    // Une fenêtre qui exige un choix ne se ferme pas avec Échap.
    await p.evaluate(() => { const v = document.createElement('div'); v.className = 'voile'; v.innerHTML = '<div class="boite"><button>Choisir</button></div>'; document.body.append(v); });
    await p.keyboard.press('Escape'); await p.waitForTimeout(100);
    assert.equal(await p.locator('.voile').count(), 1, 'fenêtre obligatoire gardée');
    await p.evaluate(() => document.querySelector('.voile').remove());
    // Un faux bouton (role="button") s'active au clavier.
    await p.evaluate(() => { const s = document.createElement('span'); s.id = 'faux'; s.setAttribute('role', 'button'); s.tabIndex = 0; s.addEventListener('click', () => { s.dataset.clic = 'oui'; }); document.body.append(s); });
    await p.focus('#faux'); await p.keyboard.press(' ');
    assert.equal(await p.getAttribute('#faux', 'data-clic'), 'oui', 'faux bouton activé par Espace');
    await c.close();
    log('fenetres clavier ok');
  }

  if (matchSeul('sauvegarde groupee')) {
    const c = await b.newContext({ ...devices['iPhone 13'], locale: 'fr-FR', serviceWorkers: 'block' });
    const p = await c.newPage(); p.on('pageerror', (e) => erreurs.push(e.message));
    await p.goto(URLB + '?test'); await p.waitForSelector('.tribune');
    const avant = await p.evaluate(() => window.__app.etat().xp);
    await p.evaluate(() => { window.__app.etat().xp += 77; window.__app.sauver(); location.reload(); });
    await p.waitForSelector('.tribune');
    assert.equal(await p.evaluate(() => window.__app.etat().xp), avant + 77, 'points gardés malgré le rechargement immédiat');
    await p.evaluate(() => { window.__app.etat().jetons = 4321; window.__app.sauver(); });
    assert.notEqual(await p.evaluate(() => JSON.parse(localStorage.getItem('arrets-admin.v1')).jetons), 4321, 'écriture différée');
    await p.waitForTimeout(450);
    assert.equal(await p.evaluate(() => JSON.parse(localStorage.getItem('arrets-admin.v1')).jetons), 4321, 'écrite après 300 ms');
    await c.close();
    log('sauvegarde groupee ok');
  }

  if (matchSeul('csp')) {
    const c = await b.newContext({ ...devices['iPhone 13'], locale: 'fr-FR', serviceWorkers: 'block' });
    const p = await c.newPage(); const violations = [];
    p.on('console', (m) => { if (/Content Security Policy|Content-Security-Policy/i.test(m.text())) violations.push(m.text()); });
    p.on('pageerror', (e) => erreurs.push(e.message));
    await p.addInitScript(() => document.addEventListener('securitypolicyviolation', (e) => console.error(`Content Security Policy : ${e.violatedDirective} ${e.blockedURI}`)));
    await p.goto(URLB + '?test'); await p.waitForSelector('.tribune');
    for (const ecran of ['boutique', 'profil', 'palais']) { await p.evaluate((e) => window.__app.aller(e), ecran); await p.waitForTimeout(400); }
    await p.evaluate(() => window.__app.lancerDefi()); await p.waitForSelector('.epreuve, .scene', { timeout: 8000 }).catch(() => {});
    await p.waitForTimeout(800);
    await p.goto(URLB + 'partager.html'); await p.waitForSelector('.partager');
    assert.deepEqual(violations, [], 'aucune violation CSP');
    await c.close();
    log('csp ok');
  }

  if (matchSeul('mode test')) {
    const c1 = await b.newContext({ ...devices['iPhone 13'], locale: 'fr-FR' });
    const p1 = await c1.newPage();
    p1.on('pageerror', (e) => erreurs.push(e.message));
    await p1.goto(`http://127.0.0.1:${PORT}/?test`);
    await p1.waitForSelector('.tribune');
    const aApp1 = await p1.evaluate(() => typeof window.__app !== 'undefined');
    assert(aApp1, 'window.__app existe sur 127.0.0.1');

    const c2 = await b.newContext({ ...devices['iPhone 13'], locale: 'fr-FR' });
    const p2 = await c2.newPage();
    p2.on('pageerror', (e) => erreurs.push(e.message));
    await p2.goto(`http://gdroit.localhost:${PORT}/?test`);
    await p2.waitForSelector('.choix');
    const aApp2 = await p2.evaluate(() => typeof window.__app);
    assert.equal(aApp2, 'undefined', 'window.__app est undefined sur gdroit.localhost');
    const dataOkCount = await p2.locator('[data-ok]').count();
    assert.equal(dataOkCount, 0, 'aucun élément [data-ok] n\'existe sur gdroit.localhost');

    await c1.close();
    await c2.close();
    log('mode test ok');
  }

  // 14d. Épreuve en erreur (Tâche 7a)
  if (matchSeul('epreuve en erreur')) {
    const c = await b.newContext({ ...devices['iPhone 13'], locale: 'fr-FR' });
    const p = await c.newPage();
    p.on('pageerror', (e) => erreurs.push(e.message));
    p.on('console', (m) => {
      if (m.type() === 'error' && !/favicon/.test(m.text()) && !/is not a function/.test(m.text())) {
        erreurs.push(m.text());
      }
    });
    await p.goto(`${URLB}?test`);
    await p.waitForSelector('.tribune');
    await p.evaluate(() => {
      window.__app.lancer({
        type: 'express',
        titre: 'Test erreur',
        rounds: [{ type: 'inexistant' }],
      });
    });
    await p.waitForSelector('.erreur');
    const txtErreur = await p.locator('.erreur p').innerText();
    assert(txtErreur.includes('Cette épreuve n’a pas pu s’afficher'), 'Message d’erreur présent');
    await p.locator('.erreur button:has-text("Continuer")').click();
    await p.waitForSelector('.resultats');
    await c.close();
    log('epreuve en erreur ok');
  }

  if (matchSeul('quitter en cours')) {
    const c = await b.newContext({ ...devices['iPhone 13'], locale: 'fr-FR' });
    const p = await c.newPage();
    p.on('pageerror', (e) => erreurs.push(e.message));
    p.on('console', (m) => {
      if (m.type() === 'error' && !/favicon/.test(m.text())) {
        erreurs.push(m.text());
      }
    });
    await p.goto(`${URLB}?test&matiere=oblig`);
    await p.waitForSelector('.tribune');

    // 1. Quitter au milieu de dunk
    await p.evaluate(() => window.__app.aller('role'));
    await p.locator('.dunk-choix button').first().click();
    await p.waitForSelector('.dunk-question');
    await p.locator('.quitter').click();
    await p.waitForSelector('.tribune');

    // 2. Quitter au milieu d'une épreuve pièces (rangement)
    await p.evaluate(() => {
      window.__app.lancer({
        type: 'express',
        titre: 'Test pièces',
        rounds: [{
          type: 'rangement',
          titre: 'Le grand rangement',
          colonnes: [{ k: 'pub', nom: 'Droit public' }, { k: 'priv', nom: 'Droit privé' }],
          pieces: [{ k: 'pub', t: 'Une loi', w: 'Explication' }, { k: 'priv', t: 'Un contrat', w: 'Explication 2' }],
        }],
      });
    });
    await p.waitForSelector('.rg-piece');
    await p.locator('.quitter').click();
    await p.waitForSelector('.boite .bouton-or');
    await p.locator('.boite .bouton-or').click();
    await p.waitForSelector('.tribune');

    // 3. Attendre 3 s : aucune erreur et aucun élément persistant
    await p.waitForTimeout(3000);
    const count = await p.evaluate(() => document.querySelectorAll('.dunk, .rg-piece').length);
    assert.equal(count, 0, 'aucun élément .dunk ni .rg-piece persistant');

    await c.close();
    log('quitter en cours ok');
  }

  if (matchSeul('installation')) {
    // Tâche B : L'installation proposée au bon moment, avec un pas-à-pas illustré
    {
      const tc = await b.newContext({ ...devices['iPhone 13'], serviceWorkers: 'block' });
      await tc.route('https://jhpgxisxayceixmppxuu.supabase.co/auth/v1/token**', (route) => route.fulfill({
        status: 200, contentType: 'application/json',
        body: JSON.stringify({ access_token: 'jeton_test', refresh_token: 'refresh_test', expires_in: 3600, user: { id: 'u-test', email: 'test@exemple.fr', user_metadata: {} } }),
      }));
      const tp = await tc.newPage();
      tp.on('pageerror', (x) => erreurs.push(x.message));
      await tp.addInitScript(() => {
        if (location.search.includes('code=')) localStorage.setItem('gdroit-pkce', JSON.stringify({ v: 'verificateur-test', t: Date.now() }));
      });
      await tp.goto(URLB + '?test&compte&code=code-test');
      await tp.waitForSelector('.tribune');

      // 1. resultats avec moyenne 0,5 : n'affiche pas .res-rappel-install
      await tp.evaluate(() => window.__app.resultats({ scores: [0.5], rounds: [{}], parfaites: 0, xp: 20, jetons: 2, comboMax: 1, touches: new Map() }, true));
      await tp.waitForSelector('.resultats');
      assert.equal(await tp.locator('.res-rappel-install').count(), 0, 'moyenne 0,5 : pas de rappel d’installation');

      // 2. resultats avec moyenne 0,9 : l'affiche
      await tp.evaluate(() => window.__app.resultats({ scores: [0.9], rounds: [{}], parfaites: 1, xp: 50, jetons: 5, comboMax: 3, touches: new Map() }, true));
      await tp.waitForSelector('.res-rappel-install');
      assert.equal(await tp.locator('.res-rappel-install').count(), 1, 'moyenne 0,9 : rappel d’installation affiché');
      assert.equal(await tp.locator('.res-rappel-install button', { hasText: 'Ne plus proposer' }).count(), 1);

      // Guide modal sur iPhone Safari : 3 svg
      await tp.locator('.res-rappel-install button', { hasText: 'Comment faire' }).click();
      await tp.waitForSelector('.boite .installer');
      assert.equal(await tp.locator('.boite .installer .guide svg').count(), 3, 'le guide modal contient 3 svg sur iPhone Safari');
      await tp.screenshot({ path: CAP + 'install-guide-ios.png' });
      await debordement(tp, 'install-guide-ios');
      await tp.locator('.boite button', { hasText: 'Compris' }).click();
      await tp.waitForSelector('.boite', { state: 'detached' });

      // « Ne plus proposer » puis une nouvelle séance réussie ne l'affiche plus
      await tp.locator('.res-rappel-install button', { hasText: 'Ne plus proposer' }).click();
      assert.equal(await tp.locator('.res-rappel-install').count(), 0, 'rappel fermé après ne plus proposer');

      await tp.evaluate(() => window.__app.resultats({ scores: [0.9], rounds: [{}], parfaites: 1, xp: 50, jetons: 5, comboMax: 3, touches: new Map() }, true));
      await tp.waitForTimeout(200);
      assert.equal(await tp.locator('.res-rappel-install').count(), 0, 'ne plus proposer : plus de rappel affiché');

      await tc.close();
    }

    // Capture Android : install-guide-android.png
    {
      const ac = await b.newContext({ ...devices['Pixel 7'], serviceWorkers: 'block' });
      const ap = await ac.newPage();
      ap.on('pageerror', (x) => erreurs.push(x.message));
      await ap.goto(URLB + '?test');
      await ap.waitForSelector('.tribune');
      await ap.evaluate(() => {
        const boite = document.createElement('div');
        boite.className = 'boite';
        const h2 = document.createElement('h2');
        h2.textContent = 'Installer Gdroit';
        const sec = document.createElement('section');
        sec.className = 'installer';
        sec.append(window.__app.guideInstallation());
        boite.append(h2, sec);
        document.getElementById('app').replaceChildren(boite);
      });
      await ap.waitForSelector('.boite .installer .guide');
      assert.equal(await ap.locator('.boite .installer .guide svg').count(), 2, 'le guide contient 2 svg sur Android Chrome');
      await ap.screenshot({ path: CAP + 'install-guide-android.png' });
      await debordement(ap, 'install-guide-android');
      await ac.close();
    }

    log('installation ok');
  }

  if (matchSeul('podium')) {
    // Tâche E : Carte du podium de la semaine sur le Palais
    {
      const tc = await b.newContext({ ...devices['iPhone 13'], serviceWorkers: 'block' });
      await tc.route('https://jhpgxisxayceixmppxuu.supabase.co/auth/v1/token**', (route) => route.fulfill({
        status: 200, contentType: 'application/json',
        body: JSON.stringify({ access_token: 'jeton_test', refresh_token: 'refresh_test', expires_in: 3600, user: { id: 'u-test', email: 'test@exemple.fr', user_metadata: {} } }),
      }));

      const jourActuel = Math.floor(Date.UTC(new Date().getFullYear(), new Date().getMonth(), new Date().getDate()) / 864e5);
      const lundiActuel = jourActuel - ((new Date(jourActuel * 864e5).getUTCDay() + 6) % 7);
      const semaineDerniere = lundiActuel - 7;

      let reponseClassement = {
        semaine: semaineDerniere,
        rang: 2,
        sur: 4,
        xp: 150,
        podium: [
          { pseudo: 'Alice', xp: 220, moi: false },
          { pseudo: 'Moi', xp: 150, moi: true },
          { pseudo: 'Bob', xp: 90, moi: false },
        ],
      };

      await tc.route('**/rest/v1/rpc/mon_classement', (route) => route.fulfill({
        status: 200, contentType: 'application/json',
        body: JSON.stringify(reponseClassement),
      }));

      const tp = await tc.newPage();
      tp.on('pageerror', (x) => erreurs.push(x.message));
      await tp.addInitScript(() => {
        if (location.search.includes('code=')) localStorage.setItem('gdroit-pkce', JSON.stringify({ v: 'verificateur-test', t: Date.now() }));
      });

      // 1. La carte s'affiche avec 3 lignes et le texte « Tu finis 2e sur 4 »
      await tp.goto(URLB + '?test&compte&code=code-test');
      await tp.waitForSelector('.tribune');
      await tp.waitForSelector('.carte-podium');
      assert.equal(await tp.locator('.carte-podium ol li').count(), 3, '3 lignes de podium');
      assert.match(await tp.locator('.carte-podium p').innerText(), /Tu finis 2e sur 4/);
      assert.equal(await tp.locator('.carte-podium ol li.moi').count(), 1, 'ligne moi présente');
      await tp.screenshot({ path: CAP + 'podium.png' });
      await debordement(tp, 'podium');

      // 2. « Fermer » la retire et elle ne revient pas au rechargement
      await tp.locator('.carte-podium button', { hasText: 'Fermer' }).click();
      assert.equal(await tp.locator('.carte-podium').count(), 0, 'carte podium fermée');

      await tp.reload();
      await tp.waitForSelector('.tribune');
      await tp.waitForTimeout(300);
      assert.equal(await tp.locator('.carte-podium').count(), 0, 'ne revient pas au rechargement');

      // 3. Une réponse null n'affiche rien
      reponseClassement = null;
      await tp.evaluate(() => {
        const e = JSON.parse(localStorage.getItem('arrets-admin.v1') || '{}');
        if (e.reglages) delete e.reglages.podiumVu;
        localStorage.setItem('arrets-admin.v1', JSON.stringify(e));
      });
      await tp.reload();
      await tp.waitForSelector('.tribune');
      await tp.waitForTimeout(300);
      assert.equal(await tp.locator('.carte-podium').count(), 0, 'une réponse null n’affiche rien');

      await tc.close();
    }

    log('podium ok');
  }

  if (matchSeul('chambres fragiles')) {
    // Vers l'examen : les chambres où l'on se trompe le plus, et une séance tirée dans la seule chambre choisie.
    const c = await b.newContext({ ...devices['iPhone 13'], locale: 'fr-FR', serviceWorkers: 'block' });
    const p = await c.newPage(); p.on('pageerror', (e) => erreurs.push(e.message));
    // Toutes les épreuves viennent de la chambre z : l'élément tiré (id ou origine) appartient à z.
    const dansChambre = (z) => p.evaluate((z) => {
      const ix = window.__app.ix; const r = window.__app.etat()[window.__app.etat().matiere === 'admin' ? 'admin' : 'oblig'];
      const sources = [ix.cartes, ix.qualifs, ix.remedes, ix.cas, ix.frises, ix.juges, ix.sujets].flat().filter(Boolean);
      const zonesDe = (id) => { const x = sources.find((s) => s.id === id); return x?.zones || ix.parId.get(id)?.zones || []; };
      return r.enCours.rounds.map((rd) => { const ids = [...(rd.origine || []), ...(rd.id ? [rd.id] : [])]; return ids.length > 0 && ids.every((id) => zonesDe(id).includes(z)); });
    }, z);
    // 1. Sans données : pas de bloc, l'écran reste celui d'avant (obligations, administratif, L1).
    for (const mat of ['oblig', 'admin', 'intro', 'constit']) {
      await p.goto(`${URLB}?test&matiere=${mat}&equipe=1`); await p.waitForSelector('.tribune');
      await p.evaluate(() => window.__app.aller('examen')); await p.waitForSelector('.role-ligne[data-mode="niveau-1"]');
      assert.equal(await p.locator('.fragiles').count(), 0, `pas de chambre fragile sans données (${mat})`);
      await textePropre(p);
    }
    // 2. Obligations, équipe 1 : six fiches ratées dans la chambre 2, une chambre 1 réussie.
    await p.goto(`${URLB}?test&matiere=oblig&equipe=1`); await p.waitForSelector('.tribune');
    await p.evaluate(() => window.__app.ouvrirMatiere('oblig')); await p.waitForSelector('.tribune');
    await p.evaluate(() => {
      const A = window.__app; const e = A.etat().oblig; const j = A.jour(); const de = (z) => A.ix.cartes.filter((a) => a.zones[0] === z);
      de(2).slice(0, 6).forEach((a) => { e.arrets[a.id] = { b: 0, d: j, ok: 1, ko: 3, c: {} }; });
      de(1).slice(0, 6).forEach((a) => { e.arrets[a.id] = { b: 3, d: j + 5, ok: 4, ko: 0, c: {} }; });
      A.sauver(); A.aller('examen');
    });
    await p.waitForSelector('.fragiles [data-fragile]');
    assert.deepEqual(await p.locator('.fragiles [data-fragile]').evaluateAll((l) => l.map((x) => x.dataset.fragile)), ['2'], 'seule la chambre ratée est fragile');
    assert.match(await p.locator('.fragiles').innerText(), /25 %/);
    await textePropre(p); await debordement(p, 'chambres fragiles');
    await p.screenshot({ path: `${CAP}chambres-fragiles.png` });
    await p.tap('[data-fragile="2"]'); await p.waitForSelector('.quitter');
    const n = await p.evaluate(() => window.__app.etat().oblig.enCours.rounds.length);
    assert.equal(n, 4, 'séance de quatre épreuves');
    assert.equal(await p.evaluate(() => window.__app.etat().oblig.enCours.fragile), true, 'la séance est marquée fragile pour le suivi');
    assert.deepEqual(await dansChambre(2), [true, true, true, true], 'toutes les épreuves dans la chambre fragile');
    await p.waitForSelector('.palais-portes', { state: 'detached' });
    await jouer(p, { auHasard: true }); await p.waitForSelector('.resultats');
    await c.close();
    log('chambres fragiles ok');
  }

  if (matchSeul('partiels')) {
    // Les partiels : une date facultative, un programme par jour sur tout le cours, et l'enchaînement des chambres.
    const c = await b.newContext({ ...devices['iPhone 13'], locale: 'fr-FR', serviceWorkers: 'block' });
    const p = await c.newPage(); p.on('pageerror', (e) => erreurs.push(e.message));
    const iso = (n) => p.evaluate((n) => new Date((window.__app.jour() + n) * 864e5).toISOString().slice(0, 10), n);
    // 1. Sans ?partiels, l'accueil des autres parcours ne change pas.
    await p.goto(`${URLB}?test&matiere=admin&equipe=1`); await p.waitForSelector('.tribune');
    assert.equal(await p.locator('.convocation').count(), 0);
    // 2. La carte propose une date, et se retire pour qui n'a pas de partiel.
    await p.goto(`${URLB}?test&matiere=admin&equipe=1&partiels`); await p.waitForSelector('[data-partiel-date]');
    await textePropre(p); await debordement(p, 'partiels, sans date');
    await p.tap('text=Je n’en ai pas'); await p.waitForSelector('.tribune');
    assert.equal(await p.locator('.convocation').count(), 0, 'sans partiel : plus de carte');
    await p.evaluate(() => { window.__app.etat().partiels = { dates: {}, sans: {} }; window.__app.aller('palais'); });
    // 3. Une date dans 4 jours : quatre chambres par jour en administratif (14 chambres, ouvertes ou non), la fragile en tête.
    await p.evaluate(() => { const A = window.__app; const j = A.jour(); A.ix.cartes.filter((a) => a.zones[0] === 5).slice(0, 5).forEach((a) => { A.etat().arrets[a.id] = { b: 0, d: j, ok: 1, ko: 3, c: {} }; }); });
    await p.tap('text=Donner ma date'); await p.waitForSelector('#partiel-admin');
    await p.fill('#partiel-admin', await iso(-2)); await p.tap('text=Enregistrer'); await p.waitForSelector('.toast');
    assert.equal(await p.evaluate(() => window.__app.etat().partiels.dates.admin), undefined, 'date passée refusée');
    await p.fill('#partiel-admin', await iso(4)); await p.tap('text=Enregistrer'); await p.waitForSelector('.page-partiels');
    const prog = await p.locator('[data-programme]').evaluateAll((l) => l.map((x) => +x.dataset.programme));
    assert.equal(prog.length, 4, `quatre chambres par jour : ${prog}`); assert.equal(prog[0], 5, 'la chambre fragile d’abord');
    assert.match(await p.locator('.convocation').innerText(), /Dans 4 jours/);
    await textePropre(p); await debordement(p, 'partiels');
    await p.screenshot({ path: `${CAP}partiels.png`, fullPage: true });
    // 4. Une séance du programme finie : la chambre est cochée, la suivante s'enchaîne, le programme ne bouge pas.
    await p.tap('[data-programme-suite]'); await p.waitForSelector('.quitter');
    const s = await p.evaluate(() => { const e = window.__app.etat().enCours; return { prog: e.duProgramme, revue: e.revue, fragile: e.fragile }; });
    assert.deepEqual(s, { prog: true, revue: 5, fragile: true });
    await p.waitForSelector('.palais-portes', { state: 'detached' });
    await jouer(p, { auHasard: true }); await p.waitForSelector('.resultats');
    await p.waitForSelector('[data-programme-suite]');
    await p.evaluate(() => window.__app.aller('partiels')); await p.waitForSelector('.chambre-jour.faite');
    assert.deepEqual(await p.locator('[data-programme]').evaluateAll((l) => l.map((x) => +x.dataset.programme)), prog, 'programme stable dans la journée');
    // 5. Le jour J : rien de neuf, seulement trois minutes.
    await p.evaluate((d) => { window.__app.etat().partiels.dates.admin = d; window.__app.aller('partiels'); }, await iso(0)); await p.waitForSelector('text=Le jour J');
    assert.equal(await p.locator('[data-programme]').count(), 0);
    // 6. Chaque chambre de chaque cours donne une séance jouable, même pas encore ouverte.
    for (const [mat, eq] of [['admin', 1], ['admin', 2], ['oblig', 1], ['oblig', 2], ['intro', 3], ['intro', 2], ['constit', 3]]) {
      await p.goto(`${URLB}?test&matiere=${mat}${['admin', 'oblig'].includes(mat) ? `&equipe=${eq}` : `&l1=${eq}`}&partiels`); await p.waitForSelector('.tribune');
      const manque = await p.evaluate(() => { const A = window.__app; return A.zonesPartiel().filter((z) => { try { return A.roundsChambre(z).some((r) => !r || !r.type); } catch (e) { return true; } }); });
      assert.deepEqual(manque, [], `chambres sans séance (${mat}, équipe ${eq}) : ${manque}`);
    }
    await c.close(); log('partiels ok');
  }

  if (matchSeul('jardin')) {
    // Le jardin : monuments gagnés à l'audience, terrain posé case par case, deux boutiques, visite chez un ami.
    const c = await b.newContext({ ...devices['iPhone 13'], locale: 'fr-FR', serviceWorkers: 'block' });
    const p = await c.newPage(); p.on('pageerror', (e) => erreurs.push(e.message));
    await p.goto(`${URLB}?test&matiere=admin&equipe=1`); await p.waitForSelector('.tribune');
    // 1. Le calcul, sans écran : rotation de la boutique, codage pour les amis, fusion de deux téléphones.
    const calcul = await p.evaluate(async () => {
      const J = await import('./js/jardin.js'); const F = await import('./js/fusion.js'); const A = window.__app; const e = A.etat();
      const jours = [0, 1, 2, 3, 4, 5, 6, 7].map((k) => J.rayonDuJour(40000 + k));
      const duJour = (r) => [r.vedette, ...r.autres]; const objets = Object.keys(J.OBJETS).filter((k) => !J.OBJETS[k].suite);
      const vus = new Set(jours.slice(0, 7).flatMap(duJour).map((x) => x.type));
      const o = { biomes: jours.map((r) => new Set(duJour(r).map((x) => x.biome)).size), promos: jours.map((r) => duJour(r).filter((x) => x.remise).length), permanents: jours[0].permanents.map((x) => x.type), manquants: objets.filter((k) => !vus.has(k) && J.OBJETS[k].biome !== 'prairie').length,
        memeJour: JSON.stringify(J.rayonDuJour(40003)) === JSON.stringify(jours[3]), dimanche: jours.filter((r) => r.vedette.remise === 50).length, familles: Object.keys(J.BIOMES).map((b) => objets.filter((k) => J.OBJETS[k].biome === b).length) };
      // Un jardin très plein tient dans le résumé accepté par le serveur.
      const garde = JSON.stringify(e.jardin); const vide = (pose, gagnes = {}) => ({ inv: {}, pose, gagnes, achats: { jour: 0, types: [] } });
      e.jardin = vide({ 'admin.1.2': ['paravent', -3, 1, 'neige'], o1: ['mare', 20, -31, 'prairie'], o2: ['allee', -32, 31, 'rivage'], a: ['terrain', 0, 0, 'mer'], b: ['terrain', 1, 0, 'mer'], c: ['terrain', 2, 0, 'garrigue'] }, { 'admin.1.2': 2 });
      const code = J.coderJardin(); const relu = J.lireJardin(code).map((x) => [x.type, x.x, x.y, x.biome, x.or]);
      const pose = {}; for (let k = 0; k < 900; k++) pose[`t${k}`] = ['terrain', -20 + (k % 40), -20 + Math.floor(k / 40), Object.keys(J.BIOMES)[(k * 7 + Math.floor(k / 3)) % 6]]; for (let k = 0; k < 200; k++) pose[`p${k}`] = ['allee', -20 + (k % 40), -20 + Math.floor(k / 40), 'prairie'];
      e.jardin = vide(pose); const plein = J.coderJardin();
      // Les règles de pose : ce qui flotte veut de l'eau, un ruisseau ne traverse pas la mer, deux objets ne se chevauchent pas.
      e.jardin = vide({ a: ['terrain', 0, 0, 'mer'], b: ['terrain', 1, 0, 'prairie'], c: ['mare', 4, 4, 'prairie'] });
      const regles = { bateauEau: J.peutPoser('voilier', 0, 0), bateauHerbe: J.peutPoser('voilier', 1, 0), bateauVide: J.peutPoser('voilier', 9, 9), ruisseauMer: J.peutPoser('ruisseau', 0, 0), ruisseauHerbe: J.peutPoser('ruisseau', 1, 0), dessus: J.peutPoser('buis', 5, 5), terrainDouble: J.peutPoser('terrain', 1, 0), terrainSousObjet: J.peutPoser('terrain', 5, 5), voisin: J.biomeConseille('buis', -1, 0), seul: J.biomeConseille('lavande', -9, 9) };
      // Les motifs : deux cases voisines ne se ressemblent jamais, chaque motif a son image ; les surprises n'arrivent qu'au cœur d'un biome.
      const R = (await import('./js/jardin-reperes.js')).REPERES; const sol = new Map(); for (let x = 0; x < 14; x++) for (let y = 0; y < 14; y++) sol.set(`${x},${y}`, { biome: 'prairie' });
      const mo = (x, y) => J.motif(x, y, 'prairie', sol); let pareils = 0; let rares = 0; let sansImage = 0; const coin = mo(0, 0);
      for (let x = 0; x < 14; x++) for (let y = 0; y < 14; y++) { const a = mo(x, y); if (x < 13 && a === mo(x + 1, y)) pareils++; if (y < 13 && a === mo(x, y + 1)) pareils++; if (a > 6) { rares++; if (!x || !y || x === 13 || y === 13) pareils += 100; } }
      for (const b of Object.keys(J.BIOMES)) { for (const k of '12345678abc') if (!R[`${b}-${k}`]) sansImage++; if (!R[`sol-${b}`]) sansImage++; }
      for (const k of Object.keys(J.OBJETS)) if (!J.OBJETS[k].suite && !R[k]) sansImage++; for (const k of Object.keys(J.MONUMENTS)) for (const f of ['', '-or', '-plan']) if (!R[k + f]) sansImage++;
      for (const t of ['ruisseau', 'allee', 'cloture', 'haie', 'muret']) for (let k = 0; k < 16; k++) if (!R[`${t}-${k}`]) sansImage++;
      // Les raccords : l'allée passe sur le pont, le ruisseau dessous, et il se jette dans la mer.
      const po = [['pont', 1, 1], ['ruisseau', 1, 0], ['ruisseau', 1, 2], ['allee', 0, 1], ['allee', 2, 1], ['terrain', 1, 3, 'mer']].map(([type, x, y, biome], i) => ({ id: `z${i}`, type, x, y, n: 1, biome: biome || 'prairie', sol: type === 'terrain' })); const carte = J.carteDuSol(po);
      const raccords = po.slice(0, 5).map((q) => J.raccord(q, po, carte));
      e.jardin = JSON.parse(garde);
      const base = { jetons: 100, jardin: { inv: { banc: 1 }, pose: { a: ['buis', 0, 0], b: ['banc', 1, 1] }, gagnes: { 'admin.1.1': 1 } }, modifie: 1 };
      const t1 = { ...base, jetons: 82, jardin: { inv: { banc: 2 }, pose: { a: ['buis', 5, 5] }, gagnes: { 'admin.1.1': 2 } }, modifie: 2 };
      const t2 = { ...base, jetons: 88, jardin: { inv: { banc: 1, rosiers: 1 }, pose: { a: ['buis', 0, 0], b: ['banc', 1, 1], c: ['pin', 3, 3] }, gagnes: { 'admin.1.1': 1, 'admin.1.2': 1 } }, modifie: 3 };
      const types = new Set(); for (const [m, n] of [['admin.1', 15], ['oblig.1', 19]]) for (let z = 1; z <= n; z++) types.add(J.typeDe(`${m}.${z}`));
      return { ...o, code, relu, regles, pareils, rares, sansImage, coin, raccords, longueurs: Object.values(plein).map((x) => x.length), taille: JSON.stringify(plein).length, fusion: F.fusionner3(base, t1, t2), types: types.size };
    });
    assert.deepEqual(calcul.biomes, Array(8).fill(6), 'un objet par biome chaque jour'); assert.deepEqual(calcul.promos, Array(8).fill(1), 'une promotion par jour'); assert.deepEqual(calcul.permanents, ['terrain', 'ruisseau', 'allee', 'pont', 'cloture', 'haie', 'muret']);
    assert.equal(calcul.manquants, 0, 'chaque biome montre tous ses objets en une semaine'); assert(calcul.familles.every((n) => n >= 4)); assert(calcul.memeJour, 'la même boutique toute la journée'); assert(calcul.dimanche >= 1, 'moitié prix le dimanche');
    assert.deepEqual(calcul.relu.sort(), [['allee', -32, 31, 'rivage', false], ['mare', 20, -31, 'prairie', false], ['paravent', -3, 1, 'neige', true], ['terrain', 0, 0, 'mer', false], ['terrain', 1, 0, 'mer', false], ['terrain', 2, 0, 'garrigue', false]], 'le jardin d’un ami se relit à l’identique');
    assert.equal(calcul.pareils, 0, 'pas deux cases voisines pareilles'); assert(calcul.rares >= 5 && calcul.rares <= 30, `surprises : ${calcul.rares}`); assert.equal(calcul.sansImage, 0, 'chaque motif, raccord et objet a son image');
    assert.deepEqual(calcul.raccords, ['pont-x', 'ruisseau-2', 'ruisseau-10', 'allee-1', 'allee-4']);
    assert.deepEqual(calcul.regles, { bateauEau: true, bateauHerbe: false, bateauVide: true, ruisseauMer: false, ruisseauHerbe: true, dessus: false, terrainDouble: false, terrainSousObjet: true, voisin: 'mer', seul: 'garrigue' });
    assert(calcul.longueurs.every((n) => n <= 60) && calcul.taille < 1500, `résumé trop long : ${calcul.longueurs}`);
    assert.equal(calcul.fusion.jetons, 70, 'les achats des deux téléphones sont payés'); assert.deepEqual(calcul.fusion.jardin.inv, { banc: 2, rosiers: 1 });
    assert.deepEqual(calcul.fusion.jardin.pose, { a: ['buis', 5, 5], c: ['pin', 3, 3] }, 'déplacé d’un côté, ajouté de l’autre'); assert.deepEqual(calcul.fusion.jardin.gagnes, { 'admin.1.1': 2, 'admin.1.2': 1 });
    assert(calcul.types >= 18, `monuments différents : ${calcul.types}`);
    // 2. Première visite : les chambres déjà gagnées ont leur monument sur de la prairie, et six cases sont offertes.
    await p.evaluate(() => { const A = window.__app; const e = A.etat(); e.jetons = 200; e.zones.gagnees = [1, 2, 5]; e.zones.parfaites = [2]; e.zones.ouvertes = [1, 2, 3, 4, 5, 6]; A.aller('palais'); });
    assert(await p.locator('[data-onglet="jardin"].neuf').count(), 'un point signale la boutique du jour');
    await p.tap('[data-onglet="jardin"]'); await p.waitForSelector('[data-jardin-commencer]');
    let e = await etat(p); assert.deepEqual(Object.keys(e.jardin.pose).filter((k) => e.jardin.gagnes[k]).sort(), ['admin.1.1', 'admin.1.2', 'admin.1.5']); assert(Object.values(e.jardin.pose).some((q) => q[0] === 'terrain' && q[3] === 'prairie')); assert.equal(e.jardin.inv.terrain, 6);
    await textePropre(p); await debordement(p, 'jardin, accueil');
    // 3. Le terrain, case par case : posée, repeinte, reprise.
    await p.tap('[data-jardin-commencer]'); await p.waitForSelector('[data-biome="sousbois"].actif'); await debordement(p, 'jardin, terrain'); await textePropre(p);
    const sol = (x, y) => p.evaluate(([x, y]) => { const q = window.__jardin.liste().find((o) => o.sol && o.x === x && o.y === y); return q ? q.biome : null; }, [x, y]);
    const [cx, cy] = await p.evaluate(() => { const l = window.__jardin.liste(); for (let r = 0; r < 12; r++) for (let x = -r; x <= r; x++) for (let y = -r; y <= r; y++) if (!l.some((o) => x >= o.x && x < o.x + o.n && y >= o.y && y < o.y + o.n)) return [x, y]; return null; });
    await p.evaluate(([x, y]) => window.__jardin.scene().viser(x + .5, y + .5, 1, 0), [cx, cy]); await p.waitForTimeout(400);
    const toucher = async (x, y) => { const q = await p.evaluate(([x, y]) => window.__jardin.scene().versEcran(x + .5, y + .5), [x, y]); await p.touchscreen.tap(...q); await p.waitForTimeout(120); };
    await toucher(cx, cy); assert.equal(await sol(cx, cy), 'sousbois'); assert.equal((await etat(p)).jardin.inv.terrain, 5);
    await p.tap('[data-biome="neige"]'); await toucher(cx, cy); assert.equal(await sol(cx, cy), 'neige', 'une case change de biome'); assert.equal((await etat(p)).jardin.inv.terrain, 5, 'repeindre ne coûte rien');
    await toucher(cx, cy); assert.equal(await sol(cx, cy), null, 'la même case se reprend'); assert.equal((await etat(p)).jardin.inv.terrain, 6); await toucher(cx, cy);
    await p.tap('[data-jardin-fini]'); await p.waitForSelector('[data-jardin-objets]');
    // Un objet : refusé sur un monument, accepté à côté ; dans le vide, il apporte le sol qu'on choisit.
    await p.tap('[data-jardin-objets]'); await p.tap('[data-jardin-prendre="tilleul"]'); await p.waitForSelector('[data-jardin-poser]');
    await p.evaluate(() => { const o = window.__jardin.liste().find((q) => q.id === 'admin.1.1'); window.__jardin.scene().situer(o.x, o.y); }); assert(await p.locator('[data-jardin-poser]').isDisabled(), 'case occupée');
    await p.evaluate(() => window.__jardin.scene().situer(14, 14)); await p.waitForSelector('.jd-sol [data-biome="prairie"].actif'); await p.tap('.jd-sol [data-biome="garrigue"]'); await debordement(p, 'jardin, pose'); await p.tap('[data-jardin-poser]'); await p.waitForSelector('[data-jardin-objets]');
    e = await etat(p); assert(Object.values(e.jardin.pose).some((q) => q.join() === 'tilleul,14,14,garrigue')); assert.equal(e.jardin.inv.tilleul, 0);
    await p.tap('[data-jardin-centre]'); await p.waitForTimeout(700); await debordement(p, 'jardin'); await p.screenshot({ path: `${CAP}jardin.png` });
    // 4. Le terrain glisse sous le doigt, et un objet touché ouvre sa fiche.
    const camera = () => p.evaluate(() => window.__jardin.scene().camera());
    const avant = await camera(); await p.mouse.move(200, 330); await p.mouse.down(); await p.mouse.move(120, 250, { steps: 6 }); await p.mouse.up(); await p.waitForTimeout(700);
    const apres = await camera(); assert(Math.hypot(apres.x - avant.x, apres.y - avant.y) > .5, 'le terrain suit le doigt');
    await p.tap('[data-jardin-centre]'); await p.waitForTimeout(700);
    const [X, Y] = await p.evaluate(() => { const o = window.__jardin.liste().find((q) => q.id === 'admin.1.5'); return window.__jardin.scene().versEcran(o.x + 1, o.y + 1); });
    await p.touchscreen.tap(X, Y - 14); await p.waitForSelector('.jd-fiche'); assert.match(await p.locator('.jd-fiche').innerText(), /kiosque à café/);
    await p.waitForTimeout(500); assert.equal(await p.locator('.jd-fiche').count(), 1, 'la fiche reste ouverte');
    await p.tap('[data-jardin-fiche]'); await p.waitForSelector('.fiche'); assert.match(await p.locator('.fiche h1').innerText(), /Vabre/);
    // 5. Deux boutiques : celle de Lexou reste telle quelle, celle du jardin vend le terrain et les objets du jour.
    await p.evaluate(() => window.__app.aller('jardin')); await p.tap('[data-sous-onglet="boutique"]'); await p.waitForSelector('#rayon-skins'); assert.equal(await p.locator('.jd-vedette').count(), 0); await p.tap('[data-sous-onglet="boutique-jardin"]'); await p.waitForSelector('.jd-vedette'); await textePropre(p); await debordement(p, 'boutique du jardin');
    const [type, prix] = await p.locator('.jd-vedette [data-jardin-achat]').evaluate((b) => [b.dataset.jardinAchat, +b.getAttribute('aria-label').match(/pour (\d+)/)[1]]);
    const jetons = (await etat(p)).jetons; await p.tap('.jd-vedette [data-jardin-achat]'); await p.waitForSelector('.jd-vedette [data-jardin-placer]');
    e = await etat(p); assert.equal(e.jetons, jetons - prix); assert(e.jardin.inv[type] >= 1);
    await p.waitForTimeout(300); await p.evaluate(() => document.querySelector('.recu, .adjuge')?.remove()); await p.tap('[data-jardin-lot]'); await p.waitForTimeout(200); { const q = await etat(p); assert.equal(q.jetons, e.jetons - 12); assert.equal(q.jardin.inv.terrain, e.jardin.inv.terrain + 5, 'cinq cases pour douze jetons'); }
    assert.equal(await p.locator('.jd-remise').count(), 0, 'une seule fois au prix réduit');
    await p.waitForTimeout(400); await p.screenshot({ path: `${CAP}jardin-boutique.png`, fullPage: true });
    await p.evaluate(() => document.querySelector('.recu, .adjuge')?.remove()); await p.tap('.jd-vedette [data-jardin-placer]'); await p.waitForSelector('[data-jardin-poser]:not(:disabled)'); await p.tap('[data-jardin-annuler]');
    // 6. Une audience gagnée donne son monument, à placer tout de suite.
    await p.evaluate(() => window.__app.aller('palais')); await p.waitForSelector('.tribune');
    await p.evaluate(() => window.__app.resultats({ type: 'boss', zone: 4, vies: 3, titre: 'Audience', rounds: [1, 2, 3, 4, 5, 6], touches: new Map(), scores: [1, 1, 1, 1, 1, 1], parfaites: 6, xp: 80, jetons: 12, comboMax: 5, montees: 2, debut: Date.now() - 2e5, partsAvant: {} }, true));
    await p.waitForSelector('.res-monument[data-monument="admin.1.4"]'); await debordement(p, 'résultats avec monument');
    await p.tap('[data-monument-placer]'); await p.waitForSelector('[data-jardin-poser]:not(:disabled)'); await p.tap('[data-jardin-poser]'); await p.waitForSelector('[data-jardin-objets]');
    e = await etat(p); assert.equal(e.jardin.pose['admin.1.4'][0], 'avion'); assert.equal(e.jardin.gagnes['admin.1.4'], 2, 'sans perdre une vie : bordé d’or');
    // 7. Ranger puis reprendre : un monument ne se perd pas.
    await p.tap('[data-jardin-objets]'); await p.locator('.jd-liste button', { hasText: 'avion' }).tap(); await p.tap('[data-jardin-ranger]'); await p.tap('[data-jardin-objets]');
    assert.equal(await p.locator('[data-jardin-prendre="admin.1.4"]').count(), 1); await p.tap('.jd-fermer');
    // Une séance ordinaire offre une case de terrain, trois par jour au plus.
    const seance = () => p.evaluate(() => { const A = window.__app; A.aller('palais'); A.resultats({ type: 'zone', zone: 4, titre: 'Séance', rounds: [1, 2, 3], touches: new Map(), scores: [1, 1, 1], parfaites: 3, xp: 30, jetons: 3, comboMax: 2, montees: 1, debut: Date.now() - 9e4, partsAvant: {} }, true); return A.etat().jardin.inv.terrain; });
    const cases = await p.evaluate(() => { window.__app.etat().jardin.recus = { jour: 0, n: 0 }; return window.__app.etat().jardin.inv.terrain; });
    assert.equal(await seance(), cases + 1); await p.waitForSelector('[data-case-offerte]'); assert.equal(await seance(), cases + 2); assert.equal(await seance(), cases + 3); assert.equal(await seance(), cases + 3); await p.waitForTimeout(900); assert.equal(await p.locator('[data-case-offerte]').count(), 0, 'pas plus de trois par jour');
    // 8. Chez un ami : on regarde, on ne touche à rien.
    await p.evaluate((resume) => window.__app.aller('jardin', { ami: { id: 'u-9', pseudo: 'Camille', resume } }), calcul.code); await p.waitForSelector('.page-jardin.visite');
    assert.match(await p.locator('.page-jardin').innerText(), /Le jardin de Camille[\s\S]*1 monument[\s\S]*2 objets, 5 biomes/); assert.equal(await p.locator('[data-jardin-objets]').count(), 0);
    await p.evaluate(() => window.__app.aller('palais')); await p.waitForSelector('.tribune'); assert.equal(await p.locator('.jd-voile').count(), 0);
    await c.close(); log('jardin ok');
  }
}

// -----------------------------------------------------------------------------
// GROUPE 2 : Obligations, Dunk, Chouette, Équipes, Admin 2, Skins, L1 & L1 eq 2
// -----------------------------------------------------------------------------
async function execGroupe2(b, PORT, erreurs) {
  const URLB = `http://localhost:${PORT}/`;

  // 15. Obligations & 16. Dunk shot
  if (matchSeul('obligations') || matchSeul('dunk')) {
    const ob = await b.newContext({ ...devices['iPhone 13'] });
    const o = await ob.newPage(); o.on('pageerror', (x) => erreurs.push(x.message));
    o.on('console', (m) => { if (m.type() === 'error' && !/favicon/.test(m.text())) erreurs.push(m.text()); });
    await o.goto(URLB + '?test&choix'); await o.waitForSelector('.portes');
    await debordement(o, 'écran de choix');
    await o.screenshot({ path: CAP + 'choix.png' });
    await o.locator('.porte-oblig').click(); await o.waitForSelector('.tribune');
    assert.equal((await etat(o)).matiere, 'oblig', 'matière choisie');
    for (const m of ['qualif', 'cas', 'remede', 'frise', 'plan']) {
      await o.evaluate(() => window.__app.aller('role')); await ouvrirMode(o, m);
      await jouerParfait(o);
      await debordement(o, `résultats ${m}`);
      await o.tap('text=Retour au Palais');
    }
    let oe = await etat(o);
    assert(oe.oblig.xp > 0, 'points gagnés en obligations'); assert.equal(oe.xp, 0, 'carrière administrative intacte');
    assert.equal(oe.oblig.gains.n, 22, 'deux pièces par épreuve réussie');
    assert.equal(oe.jetons, 52, 'pièces créditées');
    assert(oe.stats.cas >= 2 && oe.stats.frise >= 2, 'statistiques des exercices');
    await o.tap('text=Défi du jour'); await jouerParfait(o);
    await o.waitForSelector('.res-texte');
    oe = await etat(o);
    assert.equal(oe.oblig.gains.n, 30, 'plafond de 30 pièces par jour'); assert.equal(oe.jetons, 60, 'plafond respecté');
    assert.equal(oe.serie.n, 1, 'la séance d’obligations garde la série');
    await o.tap('text=Retour au Palais');
    await o.tap('.bouton-matiere'); await o.waitForSelector('.portes');
    await o.locator('.porte-admin').click(); await o.waitForSelector('.tribune');
    await o.evaluate(() => window.__app.aller('role')); await o.tap('.role-ligne[data-mode="express"]'); await jouerParfait(o);
    oe = await etat(o);
    assert.equal(oe.gains.n, 6, 'plafond propre à l’administratif'); assert(oe.xp > 0, 'points en administratif');
    assert(oe.trophees.deux, 'trophée des deux matières');
    await o.tap('text=Retour au Palais');
    log('obligations ok');

    // 16. Dunk shot : achat en boutique, cinq paniers, puis partie infinie.
    await o.evaluate(() => { const e = window.__app.etat(); e.jetons = 300; window.__app.ouvrirMatiere('oblig'); window.__app.aller('boutique'); });
    await o.locator('.article', { hasText: 'Dunk shot infini' }).locator('button').click();
    oe = await etat(o);
    assert.equal(oe.jetons, 0, '300 pièces'); assert(oe.dunk.infini, 'infini débloqué');
    await o.evaluate(() => window.__app.aller('palais'));
    await debordement(o, 'accueil avec dunk');
    const panier = async (ok) => {
      await o.waitForSelector('.dunk-question:not([data-fini]) .option', { timeout: 6000 });
      await textePropre(o);
      await o.evaluate((v) => [...document.querySelectorAll('.dunk-question .option')].find((x) => x.dataset.ok === String(v)).click(), ok);
      await o.waitForTimeout(20);
    };
    await o.evaluate(() => window.__app.aller('role')); await o.locator('.dunk-choix button').first().click();
    for (let i = 0; i < 5; i++) await panier(true);
    await o.waitForSelector('.dunk-fin');
    await debordement(o, 'fin de dunk');
    oe = await etat(o);
    assert.equal(oe.dunk.record, 5, 'record de cinq paniers'); assert(oe.trophees.dunk5 === undefined || oe.trophees.dunk5, 'trophée possible');
    await o.tap('text=Retour au Palais');
    await o.evaluate(() => window.__app.aller('role')); await o.locator('.dunk-choix button').last().click();
    for (let i = 0; i < 7; i++) await panier(true);
    await panier(false);
    await o.waitForSelector('.dunk-question .pied button'); await o.locator('.dunk-question .pied button').click();
    await o.waitForSelector('.dunk-fin');
    oe = await etat(o);
    assert.equal(oe.dunk.record, 7, 'l’erreur met fin à la partie infinie');
    assert.equal(oe.oblig.gains.n, 30, 'le plafond vaut aussi pour Dunk shot');
    await o.tap('text=Retour au Palais');
    await o.reload(); await o.waitForSelector('.portes');
    assert.equal((await etat(o)).matiere, 'oblig', 'dernière matière retenue');
    await ob.close();
    log('dunk ok');
  }

  // 17. Petit écran obligations
  if (matchSeul('petit écran obligations')) {
    const po = await b.newContext({ ...devices['iPhone 13'], viewport: { width: 320, height: 568 } });
    const q2 = await po.newPage(); q2.on('pageerror', (x) => erreurs.push(x.message));
    await q2.goto(URLB + '?test&matiere=oblig'); await q2.waitForSelector('.tribune');
    for (const m of ['qualif', 'cas', 'remede', 'frise', 'plan', 'memory', 'rangement']) {
      await q2.evaluate(() => window.__app.aller('role')); await ouvrirMode(q2, m);
      await jouer(q2, { capture: 'oblig-petit' });
      await debordement(q2, `petit ${m}`);
      await q2.tap('text=Retour au Palais');
    }
    await po.close();
    log('petit écran obligations ok');
  }

  // 18. La chouette
  if (matchSeul('chouette')) {
    const ch = await b.newContext({ ...devices['iPhone 13'], serviceWorkers: 'block' });
    const c = await ch.newPage(); c.on('pageerror', (x) => erreurs.push(x.message));
    await c.goto(URLB + '?test&choix'); await c.waitForSelector('.portes');
    assert(await c.locator('.chouette-guide').count(), 'chouette au choix de la matière');
    await c.locator('.porte-admin').click(); await c.waitForSelector('.tribune');
    assert.equal(await c.locator('.figure-chouette .chouette').first().getAttribute('data-pose'), 'debout', 'chouette à l’accueil en tenue bleue');
    assert.equal(await c.locator('.sceau-vivant').count(), 0, 'le sceau cède sa place');
    // Une pose différente par exercice.
    const poses = {};
    for (const [matiere, modes] of [['admin', ['paires', 'puzzle', 'juge', 'plan', 'architecte', 'frise']], ['oblig', ['cas', 'qualif', 'remede', 'frise', 'plan']]]) {
      await c.evaluate((m) => window.__app.ouvrirMatiere(m), matiere); await c.waitForSelector('.tribune');
      for (const m of modes) {
        await c.evaluate(() => window.__app.aller('role')); await ouvrirMode(c, m);
        await c.waitForSelector('.palais-portes .chouette', { state: 'attached' });
        poses[m] = await c.getAttribute('.palais-portes .chouette', 'data-pose');
        await c.waitForSelector('.quitter'); await c.waitForSelector('.palais-portes', { state: 'detached' });
        await c.tap('.quitter'); await c.tap('.boite .bouton-or'); await c.waitForSelector('.tribune');
      }
    }
    assert.deepEqual(poses, { paires: 'reflexion', puzzle: 'piles', juge: 'marteau', plan: 'notes', architecte: 'tableau', cas: 'serment', qualif: 'lunettes', remede: 'balance', frise: 'echelle' }, 'une chouette par exercice');
    // Un appui ouvre les portes tout de suite, un double appui n'en lance pas deux.
    await c.evaluate(() => { window.__portes = 0; window.__reactions = 0; new MutationObserver((l) => { for (const x of l) for (const n of x.addedNodes) { if (n.classList?.contains('palais-portes')) window.__portes++; if (n.classList?.contains('reaction')) window.__reactions++; } }).observe(document.body, { childList: true }); });
    await c.evaluate(() => { const b = document.querySelector('.cta.brille'); b.click(); b.click(); });
    await c.waitForSelector('.palais-portes.ferme');
    await c.evaluate(() => { const v = document.querySelector('.palais-portes'); const t0 = performance.now(); v.click(); new MutationObserver((_, o) => { if (v.classList.contains('ouvre')) { window.__ouvert = performance.now() - t0; o.disconnect(); } }).observe(v, { attributes: true }); });
    await c.waitForSelector('.palais-portes', { state: 'detached' });
    assert(await c.evaluate(() => window.__ouvert) < 330, 'un appui passe l’animation');
    await jouer(c);
    assert.equal(await c.evaluate(() => window.__portes), 1, 'les portes ne jouent qu’en début de séance');
    assert(await c.evaluate(() => window.__reactions) >= 3, 'une réaction à chaque fin d’épreuve');
    assert(await c.locator('.res-scene .res-chouette').count(), 'chouette aux résultats');
    await debordement(c, 'résultats chouette');
    await c.screenshot({ path: CAP + 'chouette-resultats.png' });
    await c.tap('text=Retour au Palais');
    // Le retour après une absence, et le réveil une seule fois par jour.
    await c.evaluate(() => { const e = window.__app.etat(); e.chouette.seance -= 5; e.chouette.reveil = -1; e.chouette.retour = null; window.__app.aller('palais'); });
    const heure = await c.evaluate(() => new Date().getHours());
    if (heure >= 12) await c.waitForSelector('.bulle-accueil');
    await c.evaluate(() => { window.__app.etat().chouette.retour = -1; window.__app.etat().chouette.reveil = 99999; window.__app.etat().chouette.seance = 99999; window.__app.aller('palais'); });
    assert.equal(await c.locator('.bulle-accueil').count(), 0, 'pas de bulle sans absence');
    // Dix touches sur la chouette : le geste rare.
    for (let i = 0; i < 9; i++) await c.evaluate(() => document.querySelector('.figure-chouette').click());
    await c.waitForTimeout(40);
    await c.evaluate(() => document.querySelector('.figure-chouette').click());
    await c.waitForSelector('.chouette.pirouette'); await c.waitForSelector('.plumes', { state: 'attached' });
    // La garde-robe.
    await c.evaluate(() => { const e = window.__app.etat(); e.jetons = 1000; window.__app.aller('boutique'); });
    await c.locator('[data-tenue="toque"] .prix').click();
    await c.waitForSelector('.essayage .acc-toque');
    await c.waitForSelector('.adjuge', { state: 'attached' });
    await c.locator('[data-tenue="laurier"] .prix').click();
    await c.waitForSelector('.essayage .acc-laurier');
    assert.equal(await c.locator('.essayage .acc-toque').count(), 0, 'une seule coiffe à la fois');
    await c.locator('[data-tenue="robe"] .prix').click();
    await c.waitForSelector('.essayage img[src$="debout-robe.webp"]');
    await c.locator('[data-tenue="robe"] .prix').click();
    assert.equal(await c.locator('.essayage img[src$="debout-robe.webp"]').count(), 0, 'retirer une tenue');
    assert.equal((await etat(c)).jetons, 1000 - 180 - 250 - 400, 'prix des tenues');
    await c.reload(); await c.waitForSelector('.portes');
    await c.locator('.porte-admin').click(); await c.waitForSelector('.figure-chouette .acc-laurier');
    // Effets coupés : ni portes ni réaction.
    await c.evaluate(() => { window.__app.etat().reglages.effets = false; window.__app.appliquerTheme(); window.__app.aller('palais'); });
    await c.evaluate(() => window.__app.aller('role')); await c.locator('.role-ligne[data-mode="paires"]').click(); await c.waitForSelector('.chip');
    assert.equal(await c.locator('.palais-portes').count(), 0, 'pas de portes sans effets');
    await c.tap('.quitter'); await c.tap('.boite .bouton-or'); await c.waitForSelector('.tribune');
    await c.evaluate(() => { window.__app.etat().reglages.effets = true; window.__app.appliquerTheme(); window.__app.aller('palais'); });
    // L'image personnelle remplace la chouette, jusque dans les portes.
    await c.evaluate(() => window.__app.aller('profil'));
    const png = await c.evaluate(() => { const k = document.createElement('canvas'); k.width = 200; k.height = 200; const g = k.getContext('2d'); g.fillStyle = '#fff'; g.fillRect(0, 0, 200, 200); g.fillStyle = '#0a0'; g.fillRect(50, 50, 100, 100); return k.toDataURL('image/png').split(',')[1]; });
    await c.locator('.ligne-image[data-type="mascotte"] input[type=file]').setInputFiles({ name: 'moi.png', mimeType: 'image/png', buffer: Buffer.from(png, 'base64') });
    await c.waitForSelector('.ligne-image[data-type="mascotte"] .bouton-lien');
    await c.evaluate(() => window.__app.aller('palais'));
    await c.waitForSelector('.figure-chouette .mascotte-perso');
    assert.equal(await c.locator('.figure-chouette [data-pose]').count(), 0, 'image personnelle à l’accueil');
    await c.evaluate(() => window.__app.aller('role')); await c.locator('.role-ligne[data-mode="paires"]').click();
    await c.waitForSelector('.palais-portes .mascotte-perso', { state: 'attached' });
    await c.waitForSelector('.quitter'); await c.waitForSelector('.palais-portes', { state: 'detached' });
    await c.tap('.quitter'); await c.tap('.boite .bouton-or'); await c.waitForSelector('.tribune');
    await ch.close();
    // 320 px : la chouette garde sa place.
    const pc = await b.newContext({ ...devices['iPhone 13'], viewport: { width: 320, height: 568 }, serviceWorkers: 'block' });
    const c2 = await pc.newPage(); c2.on('pageerror', (x) => erreurs.push(x.message));
    await c2.goto(URLB + '?test&choix'); await c2.waitForSelector('.portes');
    await debordement(c2, 'choix 320'); await c2.screenshot({ path: CAP + 'chouette-choix-petit.png' });
    await c2.locator('.porte-oblig').click(); await c2.waitForSelector('.tribune'); await debordement(c2, 'accueil 320');
    await c2.evaluate(() => window.__app.aller('boutique')); await debordement(c2, 'boutique 320');
    await c2.evaluate(() => window.__app.aller('profil')); await debordement(c2, 'profil 320');
    await pc.close();
    log('chouette ok');
  }

  // 19. Les deux équipes
  if (matchSeul('équipes')) {
    const eq = await b.newContext({ ...devices['iPhone 13'], serviceWorkers: 'block' });
    const e1 = await eq.newPage(); e1.on('pageerror', (x) => erreurs.push(x.message));
    await e1.goto(URLB + '?test&choix&groupe'); await e1.waitForSelector('.porte-equipe');
    assert.equal(await e1.locator('.porte-equipe').count(), 2, 'deux équipes proposées');
    await debordement(e1, 'choix de l’équipe');
    await e1.screenshot({ path: CAP + 'equipe-choix.png' });
    await e1.locator('.porte-equipe[data-equipe="1"]').click();
    await e1.waitForSelector('.porte-oblig');
    let et = await etat(e1);
    assert.equal(et.equipe, 1); assert.equal(et.equipeChoisie, true);
    assert.match(await e1.locator('.porte-oblig').innerText(), /équipe 1/);
    await e1.reload(); await e1.waitForSelector('.porte-oblig');
    assert.equal(await e1.locator('.porte-equipe').count(), 0, 'question posée une seule fois');
    await e1.locator('.porte-oblig').click(); await e1.waitForSelector('.tribune');
    let ixe = await e1.evaluate(() => ({ eq: window.__app.ix.equipe, zones: window.__app.ix.zones.length, cas: window.__app.ix.cas.map((c) => c.id), travaux: window.__app.ix.zones.filter((z) => z.travaux).map((z) => z.id), arrets: window.__app.ix.arrets.map((a) => a.id) }));
    assert.equal(ixe.eq, 1); assert.equal(ixe.zones, 19); assert.deepEqual(ixe.travaux, []);
    assert.ok(!ixe.arrets.includes('mixte2006'), 'pas d’arrêt propre à l’équipe 2');
    assert.ok(!ixe.cas.includes('michel'), 'pas de cas propre à l’équipe 2');
    await e1.evaluate(() => { window.__app.etat().reglages.vueChambres = 'liste'; window.__app.aller('carte'); }); await e1.waitForSelector('.salle');
    assert.equal(await e1.locator('.salle').count(), 19);
    await debordement(e1, 'chambres équipe 1');
    await e1.screenshot({ path: CAP + 'equipe-chambres.png', fullPage: true });
    assert.equal(await e1.locator('.salle', { hasText: 'L’ordre public' }).count(), 1, 'chambre de l’ordre public');
    for (const z of [1, 3, 6, 10, 12, 13, 14, 15, 16, 17, 18, 19]) {
      const r = await e1.evaluate((id) => { const ix = window.__app.ix; return ix.cartes.filter((a) => a.zones.includes(id)).length; }, z);
      assert.ok(r > 0, `chambre ${z} vide`);
    }
    await e1.evaluate(() => window.__app.aller('palais')); await e1.waitForSelector('.tribune');
    await e1.evaluate(() => window.__app.lancerDefi()); await jouer(e1);
    et = await etat(e1);
    assert.equal(et.stats.seances, 1, 'séance terminée en équipe 1');
    await e1.evaluate(() => window.__app.etat().oblig.zones.gagnees.push(1));
    await e1.evaluate(() => { window.__app.etat().oblig.arrets.manoukian = { b: 3, d: 0, ok: 3, ko: 0, c: {} }; window.__app.aller('profil'); });
    await e1.waitForSelector('.bascule');
    await e1.locator('.bascule button', { hasText: 'Équipe 2' }).click();
    await e1.waitForFunction(() => window.__app.etat().equipe === 2);
    et = await etat(e1);
    assert.deepEqual(et.oblig.zones.gagnees, [], 'les chambres de l’équipe 2 sont à part');
    assert.equal(et.oblig.arrets.manoukian.b, 3, 'la fiche commune reste acquise');
    assert.equal(await e1.evaluate(() => window.__app.ix.zones.length), 12);
    await e1.locator('.bascule button', { hasText: 'Équipe 1' }).click();
    await e1.waitForFunction(() => window.__app.etat().equipe === 1);
    et = await etat(e1);
    assert.deepEqual(et.oblig.zones.gagnees, [1], 'les chambres de l’équipe 1 reviennent');
    await e1.evaluate(() => window.__app.aller('arrets')); await e1.waitForSelector('.grille-cartes, .liste-cartes, .filtre');
    await debordement(e1, 'fiches équipe 1');
    await eq.close();

    const anc = await b.newContext({ ...devices['iPhone 13'], serviceWorkers: 'block' });
    const a2 = await anc.newPage(); a2.on('pageerror', (x) => erreurs.push(x.message));
    await a2.addInitScript(() => { if (!sessionStorage.getItem('pose')) { sessionStorage.setItem('pose', '1'); localStorage.setItem('arrets-admin.v1', JSON.stringify({ v: 1, m: 2, xp: 500, jetons: 777, matiere: 'oblig', equipe: 2, oblig: { xp: 900, arrets: { manoukian: { b: 4, d: 0, ok: 4, ko: 0, c: {} } }, zones: { ouvertes: [1, 2, 3], gagnees: [1, 2], parfaites: [] } }, serie: { n: 12, dernier: null, record: 12 } })); } });
    await a2.goto(URLB + '?test&choix&groupe'); await a2.waitForSelector('.porte-equipe');
    await a2.locator('.porte-equipe[data-equipe="1"]').click(); await a2.waitForSelector('.porte-oblig');
    await a2.waitForTimeout(400); // la sauvegarde est groupée : écrite 300 ms après le dernier changement
    const ancien = await a2.evaluate(() => JSON.parse(localStorage.getItem('arrets-admin.v1')));
    assert.equal(ancien.jetons, 777); assert.equal(ancien.oblig.xp, 900); assert.equal(ancien.oblig.arrets.manoukian.b, 4);
    assert.deepEqual(ancien.oblig.parEquipe['2'].zones.gagnees, [1, 2], 'la progression de l’équipe 2 est gardée');
    assert.deepEqual(ancien.oblig.zones.ouvertes, [1, 2], 'l’équipe 1 commence à ses premières chambres');
    await anc.close();
    log('équipes ok');
  }

  // 20. Administratif équipe 2
  if (matchSeul('administratif équipe 2')) {
    const ad = await b.newContext({ ...devices['iPhone 13'], serviceWorkers: 'block' });
    const d2 = await ad.newPage(); d2.on('pageerror', (x) => erreurs.push(x.message));
    d2.on('console', (m) => { if (m.type() === 'error' && !/favicon/.test(m.text())) erreurs.push(m.text()); });
    await d2.addInitScript(() => { if (!sessionStorage.getItem('pose')) { sessionStorage.setItem('pose', '1'); localStorage.setItem('arrets-admin.v1', JSON.stringify({ v: 1, m: 2, annee: 'L2', xp: 300, jetons: 50, equipe: 2, equipeChoisie: true, arrets: { blanco: { b: 4, d: 0, ok: 4, ko: 0, c: {} } }, zones: { ouvertes: [1, 2, 3], gagnees: [1, 2], parfaites: [] } })); } });
    await d2.goto(URLB + '?test&equipe=2'); await d2.waitForSelector('.tribune');
    let ad2 = await etat(d2);
    assert.equal(ad2.adminEquipe, 2); assert.deepEqual(ad2.adminParEquipe['1'].zones.gagnees, [1, 2], 'chambres de l’équipe 1 rangées');
    assert.deepEqual(ad2.zones.ouvertes, [1, 2], 'l’équipe 2 commence à ses premières chambres'); assert.equal(ad2.arrets.blanco.b, 4, 'fiche commune gardée');
    const ix2 = await d2.evaluate(() => ({ zones: window.__app.ix.zones.length, bonus: window.__app.ix.zones.some((z) => z.bonus), ids: window.__app.ix.arrets.map((a) => a.id) }));
    assert.equal(ix2.zones, 9); assert.equal(ix2.bonus, false);
    assert.ok(ix2.ids.includes('tiktok') && ix2.ids.includes('blanco'), 'arrêts de l’équipe 2 et fiches reprises');
    assert.ok(!ix2.ids.includes('eky'), 'pas d’arrêt propre à l’équipe 1');
    for (let z = 1; z <= 9; z++) assert.ok(await d2.evaluate((id) => window.__app.ix.cartes.filter((a) => a.zones.includes(id)).length, z) >= 3, `chambre ${z} trop maigre`);
    await d2.evaluate(() => { window.__app.etat().reglages.vueChambres = 'liste'; window.__app.aller('carte'); }); await d2.waitForSelector('.salle');
    assert.equal(await d2.locator('.salle').count(), 9, 'neuf chambres');
    await debordement(d2, 'chambres admin équipe 2');
    await d2.screenshot({ path: CAP + 'admin2-chambres.png', fullPage: true });
    await d2.locator('.salle', { hasText: 'Un droit à part' }).locator('button').click();
    await d2.tap('text=Audience solennelle'); await jouerParfait(d2);
    assert.ok((await etat(d2)).zones.gagnees.includes(1), 'audience de l’équipe 2 gagnée');
    await d2.tap('text=Retour au Palais');
    await d2.evaluate(() => { window.__app.etat().reglages.toutOuvert = true; });
    for (const m of ['paires', 'puzzle', 'juge', 'plan', 'architecte', 'frise', 'memory', 'rangement']) {
      for (const g of m === 'plan' || m === 'architecte' ? ['D', 'C'] : ['hasard']) {
        await d2.evaluate(() => window.__app.aller('role')); await ouvrirMode(d2, m, g);
        await jouerParfait(d2); await textePropre(d2); await debordement(d2, `admin équipe 2 ${m}`);
        await d2.tap('text=Retour au Palais');
      }
    }
    await d2.evaluate(() => window.__app.matieres()); await d2.waitForSelector('.porte-admin');
    assert.match(await d2.locator('.porte-admin').innerText(), /équipe 2/);
    await d2.evaluate(() => window.__app.ouvrirMatiere('admin')); await d2.waitForSelector('.tribune');
    await d2.evaluate(() => window.__app.aller('profil')); await d2.waitForSelector('.bascule');
    await d2.locator('.bascule button', { hasText: 'Équipe 1' }).click();
    await d2.waitForFunction(() => window.__app.etat().equipe === 1);
    ad2 = await etat(d2);
    assert.deepEqual(ad2.zones.gagnees, [1, 2], 'les chambres de l’équipe 1 reviennent');
    assert.equal(await d2.evaluate(() => window.__app.ix.zones.length), 15);
    await d2.locator('.bascule button', { hasText: 'Équipe 2' }).click();
    await d2.waitForFunction(() => window.__app.etat().equipe === 2);
    assert.deepEqual((await etat(d2)).zones.gagnees, [1], 'les chambres de l’équipe 2 reviennent');
    assert.equal(await d2.evaluate(() => window.__app.ix.zones.length), 9);
    await ad.close();
    log('administratif équipe 2 ok');
  }

  // 21. Son
  if (matchSeul('son')) {
    const audio = await b.newContext({ ...devices['iPhone 13'], serviceWorkers: 'block' });
    await audio.addInitScript(() => {
      const AC = window.AudioContext; window.__ctx = [];
      window.AudioContext = class extends AC { constructor(...a) { super(...a); window.__ctx.push(this); } };
    });
    const a1 = await audio.newPage(); a1.on('pageerror', (x) => erreurs.push(x.message));
    await a1.goto(URLB + '?test&choix'); await a1.waitForSelector('.portes');
    await a1.locator('.porte-oblig').click(); await a1.waitForSelector('.tribune');
    const nbCtx = () => a1.evaluate(() => window.__ctx.length);
    const etats = () => a1.evaluate(() => window.__ctx.map((c) => c.state));
    await a1.tap('.tribune'); assert.equal(await nbCtx(), 1, 'un seul contexte');
    await a1.tap('.tribune'); assert.equal(await nbCtx(), 1, 'pas de contexte de plus à chaque geste');
    await a1.evaluate(() => { Object.defineProperty(document, 'hidden', { configurable: true, get: () => true }); document.dispatchEvent(new Event('visibilitychange')); delete document.hidden; document.dispatchEvent(new Event('visibilitychange')); });
    await a1.tap('.tribune');
    assert.equal(await nbCtx(), 2, 'contexte remplacé au retour');
    await a1.waitForFunction(() => window.__ctx[0].state === 'closed' && window.__ctx[1].state === 'running');
    await a1.evaluate(() => window.__ctx[1].suspend()); await a1.waitForFunction(() => window.__ctx[1].state === 'suspended');
    await a1.tap('.tribune'); await a1.waitForFunction(() => window.__ctx.at(-1).state === 'running');
    assert.ok((await etats()).at(-1) === 'running', 'le son revient après une suspension');
    assert.equal((await a1.evaluate(() => JSON.parse(JSON.stringify(window.__app.etat())))).reglages.son, true, 'le réglage ne change pas');
    await audio.close();
    log('son ok');
  }

  // 22. Skins
  if (matchSeul('skins')) {
    const sk = await b.newContext({ ...devices['iPhone 13'], serviceWorkers: 'block' });
    const k = await sk.newPage(); k.on('pageerror', (x) => erreurs.push(x.message));
    await k.goto(URLB + '?test&choix'); await k.waitForSelector('.portes');
    await k.locator('.porte-admin').click(); await k.waitForSelector('.tribune');
    const skinPalais = () => k.locator('.figure-chouette [data-skin]');
    await k.evaluate(() => { const e = window.__app.etat(); e.jetons = 150; e.chouette.tenues = ['toque']; e.chouette.porte.tete = 'toque'; window.__app.aller('boutique'); });
    assert.equal(await k.locator('.skin-carte').count(), 10, 'dix skins en boutique');
    await debordement(k, 'skins');
    await k.locator('.skin-carte[data-skin-carte="goumin"]').click();
    assert.match(await k.locator('.boite-skin .bouton-or').innerText(), /Il te manque 50 jetons/);
    await textePropre(k);
    assert.ok(await k.locator('.boite-skin .bouton-or').isDisabled(), 'pas d’achat sans jetons');
    await k.screenshot({ path: CAP + 'skin-apercu.png' });
    await k.locator('.boite-skin .bouton-lien').click();
    await k.evaluate(() => { window.__app.etat().jetons = 750; window.__app.aller('boutique'); });
    await k.locator('.skin-carte[data-skin-carte="goumin"]').click();
    assert.match(await k.locator('.boite-skin .bouton-or').innerText(), /Acheter pour 200 jetons/);
    await k.locator('.boite-skin .bouton-or').click();
    await k.waitForSelector('.adjuge', { state: 'attached' });
    assert.equal(await k.locator('.boite-skin .bouton-or').innerText(), 'Retirer');
    let ek = await etat(k);
    assert.equal(ek.jetons, 550, 'prix d’un skin classique'); assert.deepEqual(ek.chouette.skins, ['goumin']); assert.equal(ek.chouette.skin, 'goumin');
    await k.locator('.boite-skin .bouton-lien').click();
    await k.evaluate(() => window.__app.aller('palais'));
    await k.waitForSelector('.figure-chouette [data-skin="goumin"]');
    assert.equal(await k.locator('.figure-chouette [data-pose]').count(), 0, 'le skin remplace la chouette');
    assert.equal(await k.locator('.figure-chouette .acc-toque').count(), 0, 'le skin ne se combine pas avec les tenues');
    await k.evaluate(() => document.querySelector('.figure-chouette').click());
    await k.waitForSelector('.figure-chouette [data-skin="goumin"].saute');
    await k.screenshot({ path: CAP + 'skin-palais.png' });
    await k.evaluate(() => window.__app.aller('role')); await k.locator('.role-ligne[data-mode="paires"]').click();
    await k.waitForSelector('.palais-portes [data-pose]', { state: 'attached' });
    assert.equal(await k.locator('.palais-portes [data-skin]').count(), 0, 'pas de skin dans les portes');
    await k.waitForSelector('.quitter'); await k.waitForSelector('.palais-portes', { state: 'detached' });
    await k.tap('.quitter'); await k.tap('.boite .bouton-or'); await k.waitForSelector('.tribune');
    await k.evaluate(() => window.__app.aller('boutique'));
    await k.locator('.skin-carte[data-skin-carte="six-sept"]').click();
    await k.waitForSelector('.boite-skin .danse');
    await k.locator('.boite-skin .bouton-or').click();
    assert.equal((await etat(k)).jetons, 50, 'prix du légendaire');
    const vus = await k.evaluate(async () => {
      const el = document.querySelector('.boite-skin [data-skin]'); const o = new Set();
      const debut = performance.now();
      while (performance.now() - debut < 1000) { const a = getComputedStyle(el.querySelector('.bras-droit')).opacity; const c = getComputedStyle(el.querySelector('.bras-gauche')).opacity; o.add(a + c); await new Promise((f) => requestAnimationFrame(f)); }
      return [...o];
    });
    assert.ok(vus.includes('10') && vus.includes('01'), `les deux bras alternent : ${vus}`);
    await k.waitForFunction(() => !document.querySelector('.boite-skin .danse'), null, { timeout: 2600 });
    assert.equal(await k.evaluate(() => getComputedStyle(document.querySelector('.boite-skin .bras-leves')).opacity), '1', 'les deux bras levés au repos');
    await k.locator('.boite-skin .bouton-lien').click();
    await k.evaluate(() => window.__app.aller('palais'));
    await k.waitForSelector('.figure-chouette [data-skin="six-sept"].danse');
    await k.waitForSelector('.figure-chouette [data-skin="six-sept"]:not(.danse)', { timeout: 2600 });
    await k.evaluate(() => document.querySelector('.figure-chouette').click());
    await k.waitForSelector('.figure-chouette [data-skin="six-sept"].danse');
    await k.evaluate(() => { const e = window.__app.etat(); e.chouette.tapes = 9; document.querySelector('.figure-chouette').click(); });
    await k.waitForSelector('.figure-chouette [data-skin].pirouette');
    await k.waitForTimeout(1600);
    await k.reload(); await k.waitForSelector('.portes'); await k.locator('.porte-admin').click();
    await k.waitForSelector('.figure-chouette [data-skin="six-sept"]');
    await k.evaluate(() => window.__app.aller('boutique'));
    await k.locator('.skin-carte[data-skin-carte="six-sept"]').click();
    await k.locator('.boite-skin .bouton-or').click();
    assert.equal(await k.locator('.boite-skin .bouton-or').innerText(), 'Équiper');
    await k.locator('.boite-skin .bouton-lien').click();
    await k.evaluate(() => window.__app.aller('palais'));
    await k.waitForSelector('.figure-chouette .acc-toque');
    assert.equal(await skinPalais().count(), 0, 'chouette rendue');
    await k.evaluate(() => { const e = window.__app.etat(); e.chouette.skin = 'survet'; e.chouette.skins.push('survet'); e.theme = 'rose'; window.__app.appliquerTheme(); window.__app.aller('palais'); });
    await k.waitForSelector('.figure-chouette [data-skin="survet"]');
    await k.screenshot({ path: CAP + 'skin-palais-rose.png' });
    await k.evaluate(() => window.__app.aller('boutique'));
    await k.locator('.skin-carte[data-skin-carte="bosslady"]').click();
    assert.match(await k.locator('.boite-skin .bouton-or').innerText(), /Il te manque 150 canettes/);
    await k.locator('.boite-skin .bouton-lien').click();
    await k.evaluate(() => { window.__app.etat().theme = 'palais'; window.__app.appliquerTheme(); });
    await k.setViewportSize({ width: 320, height: 568 });
    await k.evaluate(() => window.__app.aller('boutique')); await debordement(k, 'skins 320');
    await k.locator('.skin-carte[data-skin-carte="six-sept"]').click(); await debordement(k, 'aperçu 320');
    const hautBoite = await k.locator('.boite-skin').boundingBox();
    assert.ok(hautBoite.y >= 0, 'aperçu entier à 320 px');
    await k.screenshot({ path: CAP + 'skin-apercu-petit.png' });
    await sk.close();

    const av = await b.newContext({ ...devices['iPhone 13'], serviceWorkers: 'block', reducedMotion: 'reduce' });
    const v = await av.newPage(); v.on('pageerror', (x) => erreurs.push(x.message));
    await v.goto(URLB + '?test&choix'); await v.waitForSelector('.portes');
    await v.locator('.porte-admin').click(); await v.waitForSelector('.tribune');
    await v.waitForTimeout(400); // sauvegarde groupée : on laisse partir l'écriture avant de trafiquer le stockage
    await v.evaluate(() => { const c = Object.keys(localStorage).find((x) => { try { return JSON.parse(localStorage.getItem(x)).chouette; } catch { return false; } }); const o = JSON.parse(localStorage.getItem(c)); delete o.chouette.skins; delete o.chouette.skin; localStorage.setItem(c, JSON.stringify(o)); });
    await v.reload(); await v.waitForSelector('.portes'); await v.locator('.porte-admin').click(); await v.waitForSelector('.tribune');
    const eAncien = await etat(v);
    assert.deepEqual(eAncien.chouette.skins, [], 'ancienne sauvegarde lue'); assert.equal(eAncien.chouette.skin, null);
    await v.evaluate(() => { const e = window.__app.etat(); e.chouette.skins = ['six-sept']; e.chouette.skin = 'six-sept'; e.jetons = 0; window.__app.aller('palais'); });
    await v.waitForSelector('.figure-chouette [data-skin="six-sept"]');
    assert.equal(await v.locator('.danse').count(), 0, 'mouvements réduits : pas d’alternance');
    await av.close();
    log('skins ok');
  }

  // 23. Palais
  if (matchSeul('palais')) {
    const pa = await b.newContext({ ...devices['iPhone 13'], serviceWorkers: 'block' });
    const u = await pa.newPage(); u.on('pageerror', (x) => erreurs.push(x.message));
    await u.goto(URLB + '?test&choix'); await u.waitForSelector('.portes');
    await u.locator('.porte-oblig').click(); await u.waitForSelector('.tribune');
    assert.equal(await u.locator('.cta').count(), 1, 'un seul Défi');
    assert.equal(await u.locator('.role-ligne').count(), 2, 'deux entrées sous le Défi');
    await u.locator('.tribune .figure-chouette').waitFor();
    await u.locator('.role-ligne[data-mode="vers-role"]').click();
    assert.equal(await u.locator('.role-ligne').count(), 10, 'trois minutes, huit exercices et Dunk');
    await u.screenshot({ path: CAP + 'palais-role.png' }); await debordement(u, 'le rôle');
    await u.locator('.bouton-matiere').click(); await u.waitForSelector('.tribune');
    await u.locator('.role-ligne[data-mode="vers-examen"]').click();
    assert.equal(await u.locator('.role-ligne').count(), 4, 'trois niveaux et le partiel blanc');
    await u.screenshot({ path: CAP + 'palais-examen.png' }); await debordement(u, 'vers l’examen');
    await u.locator('.role-ligne[data-mode="niveau-3"]').click();
    await u.waitForSelector('.quitter'); await u.waitForSelector('.palais-portes', { state: 'detached' });
    await u.locator('.quitter').click(); await u.locator('.boite .bouton-or').click(); await u.waitForSelector('.tribune');
    await u.screenshot({ path: CAP + 'palais-entrees.png', fullPage: true });
    await pa.close();
    log('palais ok');
  }

  // 24. Année
  if (matchSeul('année')) {
    const an = await b.newContext({ ...devices['iPhone 13'], serviceWorkers: 'block' });
    const yan = await an.newPage(); yan.on('pageerror', (x) => erreurs.push(x.message));
    await yan.goto(URLB + '?test&annee'); await yan.waitForSelector('[data-annee="L1"]');
    assert.ok(await yan.locator('[data-annee="L3"]').isDisabled(), 'L3 fermée');
    await yan.screenshot({ path: CAP + 'annee.png' }); await debordement(yan, 'année');
    await yan.locator('[data-annee="L1"]').click(); await yan.waitForSelector('[data-equipe-l1="3"]');
    assert.ok(!(await yan.locator('[data-equipe-l1="1"]').isDisabled()), 'équipe 1 ouverte au droit constitutionnel');
    await yan.locator('[data-equipe-l1="3"]').click(); await yan.waitForSelector('.porte-constit');
    assert.equal(await yan.locator('.porte-intro').count(), 1, 'introduction proposée à l’équipe 3');
    await yan.locator('.porte-intro').click(); await yan.waitForSelector('.tribune');
    let ea = await etat(yan); assert.equal(ea.annee, 'L1'); assert.equal(ea.equipeL1, 3); assert.equal(ea.matiere, 'intro', 'la L1 ouvre l’introduction au droit');
    assert.match(await yan.locator('.bouton-matiere').innerText(), /Introduction au droit/);
    await yan.reload(); await yan.waitForSelector('.porte-intro'); await yan.locator('.porte-intro').click(); await yan.waitForSelector('.tribune');
    assert.match(await yan.evaluate(() => document.getElementById('onglets').textContent), /Notions/, 'onglet des notions en L1');
    await yan.evaluate(() => window.__app.aller('profil')); await yan.locator('[data-annees] button', { hasText: 'L2' }).click();
    ea = await etat(yan); assert.equal(ea.annee, 'L2', 'retour en L2'); assert.equal(ea.matiere, 'admin', 'la L2 rouvre une matière de L2');
    await an.close();
    log('année ok');
  }

  // 25. L1
  if (matchSeul('L1 ok') || (matchSeul('L1') && !matchSeul('L1 équipe 2'))) {
    const l1 = await b.newContext({ ...devices['iPhone 13'], serviceWorkers: 'block' });
    const un = await l1.newPage(); un.on('pageerror', (x) => erreurs.push(x.message));
    await un.goto(URLB + '?test&matiere=intro'); await un.waitForSelector('.tribune');
    const ixL1 = await un.evaluate(() => ({ zones: window.__app.ix.zones.length, notions: window.__app.ix.articles.length, tri: window.__app.ix.tri.length }));
    assert.equal(ixL1.zones, 13, 'treize chambres en L1'); assert(ixL1.notions >= 60, 'au moins soixante notions'); assert.equal(ixL1.tri, 40, 'quarante cartes à trier');
    await un.screenshot({ path: CAP + 'l1-palais.png' }); await debordement(un, 'palais L1');
    await un.evaluate(() => window.__app.aller('role'));
    assert.equal(await un.locator('.role-ligne[data-mode="cas-l1"]').count(), 1, 'cas pratique annoncé');
    assert.match(await un.locator('.role-ligne[data-mode="cas-l1"]').innerText(), /Bientôt/);
    await un.evaluate(() => { window.__app.etat().reglages.toutOuvert = true; });
    for (const m of ['tri', 'mot', 'rangement', 'quiadit', 'scanner', 'memory', 'frise']) {
      await un.evaluate(() => window.__app.aller('role')); await un.locator(`.role-ligne[data-mode="${m}"]`).click();
      await un.waitForSelector('.quitter'); await un.waitForSelector('.palais-portes', { state: 'detached' });
      await un.waitForTimeout(300); await un.screenshot({ path: CAP + `l1-${m}.png` }); await debordement(un, `L1 ${m}`);
      await jouer(un);
      await un.waitForSelector('.resultats'); await un.tap('text=Retour au Palais'); await un.waitForSelector('.tribune');
    }
    const eL1 = await etat(un);
    assert(eL1.intro.xp > 0, 'points gagnés en L1'); assert(Object.keys(eL1.intro.arrets).length > 0, 'notions notées');
    assert.equal(eL1.xp, 0, 'la L2 ne bouge pas');
    await un.locator('.cta').first().click(); await un.waitForSelector('.quitter'); await jouer(un); await un.waitForSelector('.resultats');
    await un.tap('text=Retour au Palais'); await un.waitForSelector('.tribune');
    await un.evaluate(() => window.__app.aller('arrets'));
    assert.match(await un.locator('.page h1').innerText(), /Les notions/);
    await un.locator('.carte-arret').first().click(); await un.waitForSelector('.fiche-notion');
    await un.screenshot({ path: CAP + 'l1-fiche.png' });
    await un.evaluate(() => window.__app.aller('role')); await un.locator('.dunk-choix button').first().click();
    await un.waitForSelector('.dunk-question .option'); await un.screenshot({ path: CAP + 'l1-dunk.png' });
    await l1.close();
    log('L1 ok');
  }

  // 26. L1 équipe 2
  if (matchSeul('L1 équipe 2')) {
    const l2e = await b.newContext({ ...devices['iPhone 13'], serviceWorkers: 'block' });
    const de = await l2e.newPage(); de.on('pageerror', (x) => erreurs.push(x.message));
    de.on('console', (m) => { if (m.type() === 'error' && !/favicon/.test(m.text())) erreurs.push(m.text()); });
    await de.goto(URLB + '?test&annee'); await de.locator('[data-annee="L1"]').click();
    await de.locator('[data-equipe-l1="2"]').click(); await de.waitForSelector('.porte-intro');
    await de.locator('.porte-intro').click(); await de.waitForSelector('.tribune');
    let e2 = await etat(de); assert.equal(e2.equipeL1, 2); assert.equal(e2.matiere, 'intro');
    const ixE2 = await de.evaluate(() => ({ zones: window.__app.ix.zones.length, ids: window.__app.ix.articles.map((a) => a.id) }));
    assert.equal(ixE2.zones, 12); assert.ok(ixE2.ids.includes('preteur') && ixE2.ids.includes('droit-objectif'), 'notions de l’équipe 2 et notions communes');
    assert.ok(!ixE2.ids.includes('lex-mercatoria'), 'pas de notion absente du cours de l’équipe 2');
    await de.evaluate(() => { window.__app.etat().reglages.toutOuvert = true; });
    await de.evaluate(() => window.__app.aller('role'));
    const modesL1 = await de.evaluate(() => [...document.querySelectorAll('.role-ligne[data-mode]')].map((x) => x.dataset.mode).filter((m) => m !== 'cas-l1' && m !== 'dunk'));
    for (const m of modesL1) {
      await de.evaluate(() => window.__app.aller('role')); await ouvrirMode(de, m);
      await de.waitForSelector('.quitter'); await jouer(de); await de.waitForSelector('.resultats');
      await textePropre(de); await debordement(de, `L1 équipe 2 ${m}`);
      await de.tap('text=Retour au Palais'); await de.waitForSelector('.tribune');
    }
    e2 = await etat(de); assert(e2.intro.xp > 0, 'points gagnés en équipe 2');
    await de.evaluate(() => { window.__app.etat().intro.zones.gagnees = [1]; window.__app.aller('profil'); });
    await de.locator('[data-equipes-l1] button', { hasText: 'Équipe 3' }).click();
    await de.waitForFunction(() => window.__app.etat().equipeL1 === 3);
    e2 = await etat(de); assert.deepEqual(e2.intro.zones.gagnees, [], 'les chambres de l’équipe 3 sont à part');
    assert.ok(!(await de.evaluate(() => window.__app.ix.articles.some((a) => a.id === 'preteur'))), 'contenu de l’équipe 3');
    await de.locator('[data-equipes-l1] button', { hasText: 'Équipe 2' }).click();
    await de.waitForFunction(() => window.__app.etat().equipeL1 === 2);
    assert.deepEqual((await etat(de)).intro.zones.gagnees, [1], 'les chambres de l’équipe 2 reviennent');
    for (let k = 0; k < 2; k++) for (const niv of [2, 3]) {
      await de.evaluate(() => window.__app.aller('examen')); await de.locator(`.role-ligne[data-mode="niveau-${niv}"]`).click();
      await de.waitForSelector('.quitter'); await jouer(de); await de.waitForSelector('.resultats');
      await textePropre(de); await de.tap('text=Retour au Palais'); await de.waitForSelector('.tribune');
    }
    await l2e.close();
    log('L1 équipe 2 ok');
  }

  // 27. Premier vrai/faux : la séance s'ouvre sur une affirmation à trancher d'un geste, puis continue.
  if (matchSeul('premier-vrai-faux')) {
    const vc = await b.newContext({ ...devices['iPhone 13'], serviceWorkers: 'block' });
    const v = await vc.newPage(); v.on('pageerror', (x) => erreurs.push(x.message));
    v.on('console', (m) => { if (m.type() === 'error' && !/favicon/.test(m.text())) erreurs.push(m.text()); });
    await v.goto(URLB + '?test&vraifaux'); await v.waitForSelector('.tribune');
    await v.evaluate(() => window.__app.lancerDefi()); await v.waitForSelector('.vf-ouverture');
    const ouv = await v.evaluate(() => ({ r: window.__app.etat().enCours.rounds, opts: [...document.querySelectorAll('.vf-ouverture .option')].map((o) => o.textContent), jokers: !!document.querySelector('.vf-ouverture .jokers') }));
    assert.equal(ouv.r[0].type, 'vraifaux', 'la séance commence par le vrai/faux');
    assert.equal(ouv.r[1].type, 'paires', 'puis le défi habituel');
    assert.deepEqual(ouv.opts, ['Vrai', 'Faux']); assert.ok(!ouv.jokers, 'pas de joker sur une question à deux réponses');
    assert.match(ouv.r[0].t, /^(L’arrêt|La décision) «\s.+\s» date de \d{4}\.$/);
    // L'affirmation porte l'année réelle si elle est vraie, celle d'un autre arrêt sinon.
    const ix = await v.evaluate((id) => { const a = window.__app.ix.parId.get(id); return { an: a.an, nf: !!a.nf }; }, ouv.r[0].id);
    assert.equal(ouv.r[0].t.includes(String(ix.an)), ouv.r[0].vrai, 'année cohérente avec la réponse'); assert.ok(!ix.nf);
    await textePropre(v); await debordement(v, 'premier vrai/faux');
    await v.locator('.vf-ouverture .option[data-ok="true"]').click();
    await v.waitForSelector('.vf-ouverture .option.juste .option-w');
    await v.locator('.scene .pied button').click();
    await v.waitForSelector('.chip');
    assert.equal(await v.evaluate(() => window.__app.etat().enCours.i), 1, 'la séance continue sur l’épreuve habituelle');
    // Sans le paramètre, la séance démarre comme avant.
    await v.goto(URLB + '?test'); await v.waitForSelector('.tribune');
    await v.evaluate(() => window.__app.lancerDefi()); await v.waitForSelector('.chip');
    assert.equal(await v.evaluate(() => window.__app.etat().enCours.rounds[0].type), 'paires');
    await vc.close();
    // Un nom d'arrêt qui contient une année (« Revirement de 2021 ») ne doit jamais sortir : il soufflerait la réponse.
    const { indexer: indexerVf, vraiFauxOuverture: vfo } = await import('../app/js/engine.js');
    for (const [f, eq] of [['oblig.json', 2], ['oblig1.json', 1], ['content.json', 1], ['admin2.json', 2]]) {
      const ixv = indexerVf(JSON.parse(fs.readFileSync('docs/' + f)), eq);
      const zs = ixv.zones.map((z) => z.id);
      for (let k = 0; k < 300; k++) {
        const q = vfo(ixv, zs);
        assert.ok(q && !/\d{4}/.test(q.t.replace(/date de \d{4}\.$/, '')), `année soufflée par le nom : ${q && q.t}`);
      }
    }
    log('premier-vrai-faux ok');
  }
}

// -----------------------------------------------------------------------------
// GROUPE 3 : Droit constitutionnel, Ateliers, Découverte, Examens, Frise, Compte
// -----------------------------------------------------------------------------
async function execGroupe3(b, PORT, erreurs) {
  const URLB = `http://localhost:${PORT}/`;

  // 27. Droit constitutionnel
  if (matchSeul('droit constitutionnel')) {
    const dc = await b.newContext({ ...devices['iPhone 13'], serviceWorkers: 'block' });
    const co = await dc.newPage(); co.on('pageerror', (x) => erreurs.push(x.message));
    co.on('console', (m) => { if (m.type() === 'error' && !/favicon/.test(m.text())) erreurs.push(m.text()); });
    await co.goto(URLB + '?test&annee'); await co.locator('[data-annee="L1"]').click();
    await co.locator('[data-equipe-l1="1"]').click(); await co.waitForSelector('.porte-constit');
    assert.equal(await co.locator('.porte-intro').count(), 0, 'pas d’introduction pour l’équipe 1');
    assert.match(await co.locator('.porte-constit').innerText(), /équipe 2/);
    await debordement(co, 'matières L1'); await co.screenshot({ path: CAP + 'constit-matieres.png' });
    await co.locator('.porte-constit').click(); await co.waitForSelector('.tribune');
    assert.equal((await etat(co)).matiere, 'constit');
    const ixC = await co.evaluate(() => ({ zones: window.__app.ix.zones.length, travaux: window.__app.ix.zones.filter((z) => z.travaux).length, notions: window.__app.ix.articles.length }));
    assert.equal(ixC.zones, 10); assert.equal(ixC.travaux, 1); assert(ixC.notions >= 80, 'au moins quatre-vingts notions');
    await co.evaluate(() => { window.__app.etat().reglages.vueChambres = 'liste'; window.__app.aller('carte'); }); await co.waitForSelector('.salle');
    await debordement(co, 'chambres constit'); await co.screenshot({ path: CAP + 'constit-chambres.png', fullPage: true });
    await co.evaluate(() => { window.__app.etat().reglages.toutOuvert = true; window.__app.aller('role'); });
    for (const m of ['pouvoirs', 'nuancier', 'plume']) assert.equal(await co.locator(`.role-ligne[data-mode="${m}"]`).count(), 1, `mode ${m}`);
    assert.equal(await co.locator('.role-ligne[data-mode="tri"]').count(), 0, 'pas de tri en droit constitutionnel');
    for (const m of ['pouvoirs', 'pouvoirs', 'pouvoirs', 'nuancier', 'plume', 'plume', 'mot', 'quiadit', 'memory', 'frise']) {
      await co.evaluate(() => window.__app.aller('role')); await co.locator(`.role-ligne[data-mode="${m}"]`).click();
      await co.waitForSelector('.quitter'); await co.waitForTimeout(500); await co.screenshot({ path: CAP + `constit-${m}.png` }); await debordement(co, `constit ${m}`);
      await jouerParfait(co); await textePropre(co); await debordement(co, `constit ${m} résultats`);
      await co.tap('text=Retour au Palais'); await co.waitForSelector('.tribune');
    }
    const eC = await etat(co); assert(eC.constit.xp > 0, 'points en droit constitutionnel'); assert.equal(eC.intro.xp, 0, 'l’introduction ne bouge pas');
    await co.tap('text=Défi du jour'); await jouerParfait(co); await co.tap('text=Retour au Palais'); await co.waitForSelector('.tribune');
    for (const niv of [2, 3]) {
      await co.evaluate(() => window.__app.aller('examen')); await co.locator(`.role-ligne[data-mode="niveau-${niv}"]`).click();
      await co.waitForSelector('.quitter'); await jouer(co); await co.waitForSelector('.resultats'); await co.tap('text=Retour au Palais'); await co.waitForSelector('.tribune');
    }
    await co.evaluate(() => window.__app.aller('arrets')); assert.match(await co.locator('.page h1').innerText(), /Les notions/);
    await dc.close();
    log('droit constitutionnel ok');
  }

  // 28. Atelier obligations
  if (matchSeul('atelier ok') || (matchSeul('atelier') && !matchSeul('atelier administratif'))) {
    for (const eq of [1, 2]) {
      const at = await b.newContext({ ...devices['iPhone 13'], serviceWorkers: 'block' });
      const ap = await at.newPage(); ap.on('pageerror', (x) => erreurs.push(x.message));
      ap.on('console', (m) => { if (m.type() === 'error' && !/favicon/.test(m.text())) erreurs.push(m.text()); });
      await ap.goto(URLB + `?test&matiere=oblig&equipe=${eq}`); await ap.waitForSelector('.tribune');
      const nb = await ap.evaluate(() => window.__app.ix.ateliers.length);
      assert(nb >= 9, `au moins neuf cas pour l’équipe ${eq}`);
      await ap.evaluate(() => { window.__app.etat().reglages.toutOuvert = true; });
      for (let k = 0; k < nb; k++) {
        const niv = [1, 2, 3, 'hasard'][k % 4];
        await ap.evaluate(() => window.__app.aller('role')); await ap.locator('.role-ligne[data-mode="atelier"]').click();
        await ap.locator(`[data-niveau="${niv}"]`).click(); await ap.waitForSelector('.at-dossier');
        if (k === 0) {
        await ap.screenshot({ path: CAP + `atelier-${eq}.png` });
        await debordement(ap, 'atelier dossier');
        if (eq === 1) {
          while (!(await ap.$('.at-tableau'))) {
            await pasL1(ap);
            const pied = await ap.$('.scene .pied button');
            if (pied) await toucher(pied);
            const opt = await ap.$('.option[data-ok="true"]:not([disabled])');
            if (opt) await toucher(opt);
            await ap.waitForTimeout(50);
          }
          while (await ap.$('.at-jeton')) {
            await ap.evaluate(() => {
              const atJ = document.querySelector('.at-jeton[data-ok="true"]');
              if (atJ) atJ.click();
            });
            await ap.waitForTimeout(100);
          }
          await debordement(ap, 'atelier mineure');
          await ap.screenshot({ path: CAP + 'atelier-mineure.png' });
        }
      }
        await jouerParfait(ap); await textePropre(ap);
        await ap.tap('text=Retour au Palais'); await ap.waitForSelector('.tribune');
      }
      assert((await etat(ap)).oblig.xp > 0, 'points gagnés à l’atelier');
      await ap.evaluate(() => window.__app.aller('examen')); await ap.locator('.role-ligne[data-mode="niveau-3"]').click();
      await ap.waitForSelector('.quitter'); await jouer(ap); await ap.waitForSelector('.resultats');
      await at.close();
    }
    log('atelier ok');
  }

  // 29. Atelier administratif
  if (matchSeul('atelier administratif')) {
    for (const eq of [1, 2]) {
      const at = await b.newContext({ ...devices['iPhone 13'], serviceWorkers: 'block' });
      const ap = await at.newPage(); ap.on('pageerror', (x) => erreurs.push(x.message));
      ap.on('console', (m) => { if (m.type() === 'error' && !/favicon/.test(m.text())) erreurs.push(m.text()); });
      await ap.goto(URLB + `?test&equipe=${eq}`); await ap.waitForSelector('.tribune');
      const nb = await ap.evaluate(() => window.__app.ix.ateliers.length);
      assert(nb >= (eq === 1 ? 4 : 7), `cas d’administratif pour l’équipe ${eq}`);
      await ap.evaluate(() => { window.__app.etat().reglages.toutOuvert = true; });
      for (let k = 0; k < nb + 1; k++) {
        const niv = [1, 2, 'hasard'][k % 3];
        await ap.evaluate(() => window.__app.aller('role')); await ap.locator('.role-ligne[data-mode="atelier"]').click();
        await ap.locator(`[data-niveau="${niv}"]`).click(); await ap.waitForSelector('.at-dossier');
        if (k === 0) { await ap.screenshot({ path: CAP + `atelier-admin-${eq}.png` }); await debordement(ap, 'atelier admin'); }
        await jouerParfait(ap); await textePropre(ap);
        await ap.tap('text=Retour au Palais'); await ap.waitForSelector('.tribune');
      }
      await ap.evaluate(() => window.__app.aller('examen')); await ap.locator('.role-ligne[data-mode="niveau-1"]').click();
      await ap.waitForSelector('.quitter'); await jouer(ap); await ap.waitForSelector('.resultats');
      await at.close();
    }
    log('atelier administratif ok');
  }

  // 30. Première séance
  if (matchSeul('première séance') || matchSeul('seance')) {
    for (const mat of ['admin', 'oblig', 'intro', 'constit']) {
      const dc = await b.newContext({ ...devices['iPhone 13'], serviceWorkers: 'block' });
      const dp = await dc.newPage(); dp.on('pageerror', (x) => erreurs.push(x.message));
      await dp.goto(URLB + `?test&decouverte${mat === 'admin' ? '' : `&matiere=${mat}`}`); await dp.waitForSelector('.tribune');
      const sansPortes = () => dp.waitForFunction(() => !document.querySelector('.palais-portes'));
      await sansPortes(); await dp.locator('.cta[data-decouverte]').click(); await dp.waitForSelector('.quitter');
      assert.equal(await dp.evaluate(() => JSON.parse(JSON.stringify(window.__app.etat())).stats.seances), 0);
      await jouerParfait(dp); await dp.waitForSelector('.decouverte-suite');
      if (mat === 'admin') { await dp.screenshot({ path: CAP + 'decouverte-fin.png' }); await debordement(dp, 'fin de la première séance'); }
      await sansPortes(); await dp.locator('[data-encore]').click(); await dp.waitForSelector('.quitter');
      await jouerParfait(dp); await dp.waitForSelector('.decouverte-suite');
      await dp.tap('text=Retour au Palais'); await dp.waitForSelector('.tribune');
      assert.equal(await dp.locator('.cta[data-decouverte]').count(), 0, `${mat} : le Défi du jour reprend la main`);
      await dc.close();
    }
    log('première séance ok');
  }

  // 31. Guide d'installation
  if (matchSeul('guide')) {
    const UA = {
      'iOS-Chrome': 'Mozilla/5.0 (iPhone; CPU iPhone OS 18_5 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) CriOS/140.0.7339.122 Mobile/15E148 Safari/604.1',
      'iOS-Safari': devices['iPhone 13'].userAgent,
      'Android-Chrome': devices['Pixel 7'].userAgent,
      'iOS-dans une appli': 'Mozilla/5.0 (iPhone; CPU iPhone OS 18_5 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Mobile/22F76 Instagram 380.0.0.0 (iPhone14,5; iOS 18_5; fr_FR)',
    };
    for (const [cle, ua] of Object.entries(UA)) {
      const gc = await b.newContext({ ...(cle.startsWith('Android') ? devices['Pixel 7'] : devices['iPhone 13']), userAgent: ua, serviceWorkers: 'block' });
      const gp = await gc.newPage(); gp.on('pageerror', (x) => erreurs.push(x.message));
      await gp.goto(URLB + '?test'); await gp.waitForSelector('.tribune');
      await gp.evaluate(() => {
        const s = document.createElement('section');
        s.className = 'installer';
        s.append(window.__app.guideInstallation());
        document.querySelector('.tribune').append(s);
      });
      await gp.waitForSelector(`.installer [data-guide="${cle}"]`);
      if (cle.includes('appli')) assert.equal(await gp.locator('.installer button', { hasText: 'Copier le lien' }).count(), 1, 'copier le lien');
      await gp.screenshot({ path: CAP + `installer-${cle.replace(/\W+/g, '-')}.png` }); await debordement(gp, `installation ${cle}`);
      await gc.close();
    }
    log('guide d’installation ok');
  }

  // 32. Memory lisible
  if (matchSeul('memory lisible')) {
    const mc = await b.newContext({ ...devices['iPhone 13'], serviceWorkers: 'block' });
    const mp = await mc.newPage(); mp.on('pageerror', (x) => erreurs.push(x.message));
    await mp.goto(URLB + '?test&matiere=intro'); await mp.waitForSelector('.tribune');
    await mp.evaluate(() => window.__app.aller('role')); await mp.locator('.role-ligne[data-mode="memory"]').click();
    await mp.waitForSelector('.mem-carte');
    assert.equal(await mp.locator('.mem-carte.ouverte').count(), 12, '12 cartes ouvertes au départ');
    assert.match(await mp.locator('.mem-consigne').innerText(), /Mémorise/, 'consigne de mémorisation');
    await mp.screenshot({ path: CAP + 'memory-memorise.png' }); await debordement(mp, 'memory phase mémorise');
    await mp.locator('.mem-pret').click();
    assert.equal(await mp.locator('.mem-carte.ouverte').count(), 0, 'aucune carte ouverte après C’est mémorisé');
    const lettres = await mp.evaluate(() => [...document.querySelectorAll('.mem-carte .mem-repere')].map((el) => el.innerText.trim()));
    assert.deepEqual(lettres, ['A', 'B', 'C', 'D', 'E', 'F', 'G', 'H', 'I', 'J', 'K', 'L'], 'repères distincts A à L sur le dos des cartes Memory');
    await mp.evaluate(() => { const c = [...document.querySelectorAll('.mem-carte')]; const a = c[0]; const z = c.find((x) => x.dataset.paire !== a.dataset.paire); a.click(); z.click(); });
    await mp.waitForTimeout(1500);
    assert.equal(await mp.locator('.mem-carte.ouverte').count(), 2, 'les deux cartes restent lisibles');
    await mp.locator('.mem-consigne').click();
    await mp.waitForTimeout(600);
    assert.equal(await mp.locator('.mem-carte.ouverte').count(), 0, 'un toucher les referme');
    await mc.close();
    log('memory lisible ok');
  }

  // 33. Examen
  if (matchSeul('examen')) {
    const ex = await b.newContext({ ...devices['iPhone 13'], serviceWorkers: 'block' });
    const xe = await ex.newPage(); xe.on('pageerror', (x) => erreurs.push(x.message));
    for (const mat of ['admin', 'oblig', 'intro']) {
      await xe.goto(URLB + `?test&matiere=${mat}`); await xe.waitForSelector('.tribune');
      await xe.evaluate(() => { window.__app.etat().reglages.toutOuvert = true; });
      for (const niv of [2, 3]) {
        await xe.evaluate(() => window.__app.aller('examen')); await xe.locator(`.role-ligne[data-mode="niveau-${niv}"]`).click();
        await xe.waitForSelector('.quitter'); await xe.waitForSelector('.palais-portes', { state: 'detached' });
        await jouer(xe, { capture: `examen-${mat}-${niv}` });
        await xe.waitForSelector('.resultats'); await xe.tap('text=Retour au Palais'); await xe.waitForSelector('.tribune');
      }
      // Partiel blanc : joué jusqu'au bout en droit admin, coupé par le temps en obligations.
      await xe.evaluate(() => window.__app.aller('examen')); await xe.locator('.role-ligne[data-mode="niveau-4"]').click();
      await xe.waitForSelector('.quitter'); await xe.waitForSelector('.palais-portes', { state: 'detached' });
      await xe.waitForFunction(() => /\d+:\d\d/.test(document.querySelector('.chrono-partiel')?.textContent || ''));
      if (mat === 'admin') await jouer(xe);
      else { await jouer(xe, { auHasard: true, max: 6 }).catch(() => {}); await xe.evaluate(() => { const d = Date.now; Date.now = () => d() + 21 * 60000; }); }
      await xe.waitForSelector('.res-bilan', { timeout: 5000 });
      if (mat === 'oblig') assert.match(await xe.locator('.res-bilan').innerText(), /Temps écoulé/, 'partiel coupé par le temps');
      await xe.screenshot({ path: CAP + `partiel-${mat}.png`, fullPage: true });
      await xe.tap('text=Retour au Palais'); await xe.waitForSelector('.tribune');
    }
    await ex.close();
    log('examen ok');
  }

  // 34. Mesure
  if (matchSeul('mesure')) {
    const mj = await b.newContext({ ...devices['iPhone 13'], serviceWorkers: 'block' });
    const w = await mj.newPage(); w.on('pageerror', (x) => erreurs.push(x.message));
    await w.goto(URLB + '?test&choix'); await w.waitForSelector('.portes');
    await w.locator('.porte-oblig').click(); await w.waitForSelector('.tribune');
    const mesure = await w.evaluate(async () => {
      const m = await import('./js/state.js'); const e = window.__app.etat(); const a = () => e.oblig.arrets.dol;
      const r = {}; const j = m.jour();
      for (let i = 0; i < 5; i++) m.noter('dol', true);
      r.unJour = a().b; r.d = a().d - j;
      a().d = j; m.noter('dol', false); m.noter('dol', false); r.apresErreurs = a().b; r.ko = a().ko; r.du = a().d - j;
      m.noter('dol', true); r.remonte = a().b;
      a().rate = null; a().monte = null; a().d = j; r.aide = m.noter('dol', true, null, true); r.aideB = a().b;
      a().b = 5; a().d = j; a().monte = null; m.noter('dol', true); r.grand = a().b; r.grandD = a().d - j;
      return r;
    });
    assert.equal(mesure.unJour, 1, 'une seule montée par jour'); assert.equal(mesure.d, 1, 'revue demain');
    assert.equal(mesure.apresErreurs, 1); assert.equal(mesure.ko, 2); assert.equal(mesure.du, 0, 'une fiche ratée reste due');
    assert.equal(mesure.remonte, 1, 'pas de remontée le jour d’une erreur');
    assert.equal(mesure.aide, false); assert.equal(mesure.aideB, 1, 'une réponse aidée ne fait pas monter');
    assert.equal(mesure.grand, 5); assert.equal(mesure.grandD, 45, 'dernier intervalle utilisé');
    const prime = await w.evaluate(async () => {
      const m = await import('./js/state.js'); const e = window.__app.etat(); const a = () => e.oblig.arrets.baldus; const j = m.jour();
      const jour = () => { if (a()) { a().d = j; a().monte = null; a().rate = null; } };
      const avant = e.jetons; const r = [];
      for (let i = 0; i < 4; i++) { jour(); r.push(m.noter('baldus', true)); }
      const apres = e.jetons; a().b = 2; jour(); m.noter('baldus', true); jour(); const bis = m.noter('baldus', true);
      e.oblig.arrets.dol.b = 5; e.oblig.arrets.dol.m = 0; e.oblig.arrets.dol.d = j; e.oblig.arrets.dol.monte = null; e.oblig.arrets.dol.rate = null;
      return { r, gagne: apres - avant, bis, total: e.jetons - apres, ancienne: m.noter('dol', true) };
    });
    assert.deepEqual(prime.r, [true, true, true, 'prime'], 'prime à la quatrième montée');
    assert.equal(prime.gagne, 10, 'dix jetons'); assert.equal(prime.bis, true); assert.equal(prime.total, 0, 'une seule prime par fiche');
    assert.equal(prime.ancienne, true, 'un ancien niveau ne suffit pas');
    const tirage = await w.evaluate(async () => {
      const en = await import('./js/engine.js'); const ix = window.__app.ix; const cible = ix.cas[20];
      const z = ix.zones.filter((x) => !x.travaux).map((x) => x.id);
      const pris = en.tirerRound(ix, 'cas', z, [cible.liens[0]], Math.random, new Set());
      const lie = ix.cas.filter((c) => c.liens.includes(cible.liens[0])).map((c) => c.id);
      return { lie: lie.includes(pris.id), vus: Object.keys(window.__app.etat().oblig.exos || {}).length };
    });
    assert(tirage.lie, 'le cas tiré travaille la fiche due'); assert(tirage.vus >= 1, 'exercice mémorisé');
    await w.evaluate(() => { const e = window.__app.etat(); e.serie.dernier = null; e.serie.n = 3; window.__app.aller('role'); });
    await w.locator('.role-ligne[data-mode="remede"]').click();
    await w.waitForSelector('.quitter'); await w.waitForSelector('.palais-portes', { state: 'detached' });
    for (let i = 0; i < 400; i++) {
      if (await w.$('.resultats')) break;
      await w.evaluate(() => { const suite = document.querySelector('.scene .pied button'); (suite || document.querySelector('.scene .option[data-ok="false"]'))?.click(); });
      await w.waitForTimeout(60);
    }
    await w.waitForSelector('.resultats');
    assert.match(await w.locator('.resultats').innerText(), /Sceau du jour non obtenu/, 'séance ratée sans sceau');
    assert.equal((await etat(w)).serie.dernier, null, 'la série n’est pas validée');
    await w.evaluate(() => window.__app.aller('boutique'));
    const titres = await w.$$eval('.page h2', (l) => l.map((x) => x.textContent));
    assert.equal(titres[0], 'Skins de Lexou'); assert.equal(titres.at(-1), 'Aides');
    assert.equal(await w.locator('.article', { hasText: 'Note du rapporteur' }).count(), 0, 'pas d’indice à vendre en obligations');
    await w.evaluate(() => window.__app.aller('role'));
    await w.locator('.dunk-choix button').first().click(); await w.waitForSelector('.dunk-question');
    await w.locator('.quitter').click().catch(() => {});
    await w.evaluate(() => window.__app.aller('arrets')); await w.locator('.carte-arret').first().click();
    await w.locator('.signaler').click(); await w.locator('.boite textarea').fill('La date me semble fausse.');
    await w.locator('.boite .bouton-or').click();
    assert.equal((await etat(w)).signalements.length, 1, 'signalement gardé');
    await w.evaluate(() => window.__app.aller('profil'));
    assert.match(await w.locator('.ecran-page, main, body').first().innerText(), /Mes signalements/);
    await mj.close();
    log('mesure ok');
  }

  // 35. Commentaire
  if (matchSeul('commentaire')) {
    const cm = await b.newContext({ ...devices['iPhone 13'], serviceWorkers: 'block' });
    const y = await cm.newPage(); y.on('pageerror', (x) => erreurs.push(x.message));
    await y.goto(URLB + '?test&choix'); await y.waitForSelector('.portes');
    await y.locator('.porte-oblig').click(); await y.waitForSelector('.tribune');
    await y.evaluate(() => { const ix = window.__app.ix; ix.sujets = ix.sujets.filter((x) => x.type === 'C'); window.__app.aller('role'); });
    await ouvrirMode(y, 'plan', 'C');
    await y.waitForSelector('.ecran.commentaire'); await y.waitForSelector('.palais-portes', { state: 'detached' });
    assert(await y.locator('.ecran.commentaire .bandeau-arret').evaluate((d) => d.open), 'arrêt ouvert à la lecture');
    assert.match(await y.locator('.bandeau-arret summary').innerText(), /\d{4}/, 'date de l’arrêt dans le bandeau');
    await y.screenshot({ path: CAP + 'commentaire-lecture.png' }); await debordement(y, 'lecture de l’arrêt');
    await y.locator('.pied button').click(); await y.waitForSelector('.plans-rail');
    assert.equal(await y.locator('.bandeau-arret').evaluate((d) => d.open), false, 'bandeau replié sur le plan');
    await y.locator('.bandeau-arret summary').click(); await y.screenshot({ path: CAP + 'commentaire-bandeau.png' }); await y.locator('.bandeau-arret summary').click();
    const etapes = new Set();
    for (let i = 0; i < 600 && !(await y.$('.corrige-plan')); i++) {
      const t = await y.evaluate(() => document.querySelector('.scene .surtitre')?.textContent);
      if (t) etapes.add(t);
      if (t?.startsWith('Justifie') && !(await y.$('.commentaire-vu'))) { await y.evaluate(() => document.body.classList.add('commentaire-vu')); await y.screenshot({ path: CAP + 'commentaire-justifie.png' }); }
      await y.evaluate(() => {
        const r = document.querySelector('.plans-rail');
        if (r) { const bon = document.querySelector('.plan-carte[data-ok="true"]'); if (bon && !bon.classList.contains('centree')) { r.scrollLeft = bon.offsetLeft - r.firstChild.offsetLeft; return; } }
        const suite = document.querySelector('.scene .pied button'); if (suite) return suite.click();
        document.querySelector('.scene .option[data-ok="true"]')?.click();
      });
      await y.waitForTimeout(80);
    }
    assert(await y.$('.corrige-plan'), 'corrigé affiché');
    await y.screenshot({ path: CAP + 'commentaire-corrige.png' });
    const vues = [...etapes];
    assert.equal(vues.filter((x) => x.startsWith('Justifie')).length, 1, 'une partie à justifier');
    assert.equal(vues.filter((x) => x.startsWith('Diagnostic')).length, 1, 'un seul diagnostic');

    const ya = await cm.newPage(); ya.on('pageerror', (x) => erreurs.push(x.message));
    await ya.goto(URLB + '?test'); await ya.waitForSelector('.tribune');
    await ya.evaluate(() => window.__app.ouvrirMatiere('admin')); await ya.waitForSelector('.tribune');
    for (const [m, g] of [['plan', 'C'], ['architecte', 'C'], ['plan', 'D']]) {
      await ya.evaluate(() => window.__app.aller('role')); await ouvrirMode(ya, m, g);
      await ya.waitForSelector('.quitter'); await ya.waitForSelector('.palais-portes', { state: 'detached' });
      const titre = await ya.locator('.scene .question, .question').first().innerText();
      const bandeau = await ya.$('.bandeau-arret');
      if (g === 'C') { assert(bandeau, `bandeau de l’arrêt en ${m} administratif`); assert.match(await ya.locator('.bandeau-arret summary').innerText(), /\d{4}/); }
      else assert(!bandeau && !/^(CE|TC|CC)\b/.test(titre), `dissertation demandée : ${titre}`);
      await ya.screenshot({ path: CAP + `admin-${m}-${g}.png` });
      await ya.tap('.quitter'); await ya.tap('.boite .bouton-or'); await ya.waitForSelector('.tribune');
    }
    await cm.close();
    log('commentaire ok');
  }

  // 35 bis. Banc de pièces : glisser réel (dragTo) sur un iPhone 390 px (Tâche F)
  if (matchSeul('banc glisser') || matchSeul('banc') || matchSeul('glisser')) {
  // Le banc de pièces : glisser réel (dragTo) sur un iPhone 390 px, sans débordement
  const bp = await b.newContext({ ...devices['iPhone 13'], serviceWorkers: 'allow' });
  const pBanc = await bp.newPage();
  pBanc.on('pageerror', (x) => erreurs.push(x.message));
  await pBanc.goto(URLB + '?test');
  await pBanc.waitForSelector('.tribune');
  await pBanc.evaluate(() => window.__app.ouvrirMatiere('admin'));
  await pBanc.waitForSelector('.tribune');
  await pBanc.evaluate(() => window.__app.aller('role'));
  await ouvrirMode(pBanc, 'puzzle');
  await pBanc.waitForSelector('.palais-portes', { state: 'detached' });
  await pBanc.waitForSelector('.banc-composant');
  await debordement(pBanc, 'banc puzzle iPhone 390');

  const piece1 = pBanc.locator('.banc-reserve .banc-piece').first();
  const textePiece1 = (await piece1.innerText()).trim();
  const caseCible = pBanc.locator('.banc-case').first();
  await piece1.dragTo(caseCible);
  assert.equal(await pBanc.locator('.banc-case.pleine').count(), 1, 'une case remplie après dragTo');
  assert.ok((await caseCible.innerText()).includes(textePiece1.slice(0, 15)), 'la pièce glissée est dans la case');

  const piece2 = pBanc.locator('.banc-reserve .banc-piece').first();
  const ecart = pBanc.locator('.banc-ecart');
  await piece2.dragTo(ecart);
  assert.ok((await ecart.innerText()).includes('1'), 'compteur écartées incrémenté après dragTo');

  const piecePosee = pBanc.locator('.banc-case.pleine .banc-piece-posee').first();
  const reserve = pBanc.locator('.banc-reserve');
  await piecePosee.dragTo(reserve);
  assert.equal(await pBanc.locator('.banc-case.pleine').count(), 0, 'case libérée après dragTo vers le banc');

  await debordement(pBanc, 'banc puzzle après glisser');
  await pBanc.screenshot({ path: CAP + 'banc-glisser.png' });
  await pBanc.tap('.quitter');
  await pBanc.tap('.boite .bouton-or');
  await bp.close();
  log('banc glisser ok');
  }

  // 36. Frise
  if (matchSeul('frise')) {
    const fr = await b.newContext({ ...devices['iPhone 13'], serviceWorkers: 'block' });
    const f = await fr.newPage(); f.on('pageerror', (x) => erreurs.push(x.message));
    await f.goto(URLB + '?test&matiere=oblig'); await f.waitForSelector('.tribune');
    await f.evaluate(() => window.__app.aller('role')); await f.locator('.role-ligne[data-mode="frise"]').click();
    await f.waitForSelector('.jalons'); await f.waitForSelector('.palais-portes', { state: 'detached' });
    await f.screenshot({ path: CAP + 'frise-debut.png' }); await debordement(f, 'frise');
    while (await f.$('.decision')) await f.locator('.decision').last().click();
    await f.screenshot({ path: CAP + 'frise-placee.png' });
    for (let k = 0; k < 10; k++) {
      const mal = await f.evaluate(() => {
        const r = window.__frise; if (!r) return null;
        const i = r.place.findIndex((d, n) => n > 0 && d.rang !== n);
        if (i < 0) return null;
        return [i, r.place.findIndex((d) => d.rang === i)];
      });
      if (!mal) break;
      await f.locator(`.jalon-case[data-i="${mal[0]}"]`).click(); await f.locator(`.jalon-case[data-i="${mal[1]}"]`).click();
    }
    await f.locator('.scene .pied button').click(); await f.waitForSelector('.frise-vraie');
    assert.match(await f.locator('.frise .question').innerText(), /Toute la frise est juste/, 'échanges qui remettent la frise en ordre');
    await f.screenshot({ path: CAP + 'frise-corrige.png' });

    await f.locator('.haut-rang').first().click().catch(() => {});
    await f.evaluate(() => window.__app.aller('progression')); await f.waitForSelector('.progression');
    assert.equal(await f.locator('.progression h2').count(), 4, 'trois échelles et Vers l’examen');
    await f.screenshot({ path: CAP + 'progression.png', fullPage: true }); await debordement(f, 'progression');
    await f.evaluate(() => window.__app.aller('examen')); await f.waitForSelector('text=Première instance');

    await f.goto(URLB + '?test'); await f.waitForSelector('.tribune');
    await f.evaluate(() => window.__app.ouvrirMatiere('admin')); await f.waitForSelector('.tribune');
    await f.evaluate(() => window.__app.aller('role')); await f.locator('.role-ligne[data-mode="paires"]').click();
    await jouer(f, { auHasard: true });
    let carnetN = await f.evaluate(() => Object.values(window.__app.etat().erreurs || {}).filter((e) => !e.corrige).length);
    for (let k = 0; k < 4 && !carnetN; k++) {
      await f.tap('text=Retour au Palais'); await f.evaluate(() => window.__app.aller('role')); await f.locator('.role-ligne[data-mode="puzzle"]').click(); await jouer(f, { auHasard: true });
      carnetN = await f.evaluate(() => Object.values(window.__app.etat().erreurs || {}).filter((e) => !e.corrige).length);
    }
    assert(carnetN > 0, 'erreurs au carnet');
    const jetonsAvant = await f.evaluate(() => window.__app.etat().jetons);
    await f.locator('[data-appel]').click(); await f.waitForSelector('.qcm.appel');
    await f.screenshot({ path: CAP + 'appel.png' });
    await jouer(f);
    assert.equal(await f.evaluate(() => window.__app.etat().jetons), jetonsAvant, 'appel sans jetons');
    const restantes = await f.evaluate(() => Object.values(window.__app.etat().erreurs).filter((e) => !e.corrige).length);
    assert(restantes < carnetN, `appel gagné qui sort du carnet : ${carnetN} puis ${restantes}`);
    await f.tap('text=Retour au Palais');
    await f.evaluate(() => window.__app.aller('arrets')); await f.locator('[data-carnet]').click(); await f.waitForSelector('.carnet');
    assert(await f.locator('.carnet-ligne.corrige').count() > 0, 'erreur corrigée barrée');
    await f.screenshot({ path: CAP + 'carnet.png', fullPage: true }); await debordement(f, 'carnet');

    await f.evaluate(() => window.__app.aller('arrets')); await f.locator('[data-lexique]').click(); await f.waitForSelector('.lexique dt');
    assert(await f.locator('.lexique').first().locator('dt').count() >= 30, 'lexique administratif');
    await f.screenshot({ path: CAP + 'lexique.png' }); await debordement(f, 'lexique');
    await f.evaluate(() => { const q = document.createElement('h2'); q.className = 'question'; q.textContent = 'Le juge écarte-t-il la loi-écran face à un acte de gouvernement ?'; document.getElementById('app').append(q); });
    await f.waitForSelector('.question .terme');
    let bulleTxt = '';
    for (let k = 0; k < 4 && !bulleTxt.includes(':'); k++) {
      await f.locator('.question .terme').first().click();
      bulleTxt = await f.waitForFunction(() => document.querySelector('.bulle-terme')?.textContent || '', null, { timeout: 3000 }).then((x) => x.jsonValue()).catch(() => '');
    }
    assert.match(bulleTxt, /:/, 'définition affichée');
    await f.screenshot({ path: CAP + 'terme.png' });
    await f.evaluate(() => window.__app.aller('profil')); await f.locator('text=Revoir la prise en main').click(); await f.waitForSelector('.prise-en-main');
    await f.screenshot({ path: CAP + 'prise-en-main.png' });
    for (let k = 0; k < 3; k++) await f.locator('.prise-en-main .bouton-or').click();
    await f.locator('.prise-en-main .bouton-or').click(); await f.waitForSelector('.prise-en-main', { state: 'detached' });

    await f.goto(URLB + '?test'); await f.waitForSelector('.tribune');
    await f.evaluate(() => window.__app.ouvrirMatiere('admin')); await f.waitForSelector('.tribune');
    await f.evaluate(() => { window.__app.etat().reglages.toutOuvert = true; window.__app.aller('role'); });
    await f.locator('.role-ligne[data-mode="frise"]').click(); await f.waitForSelector('.jalons'); await f.waitForSelector('.palais-portes', { state: 'detached' });
    await f.screenshot({ path: CAP + 'frise-admin.png' }); await debordement(f, 'frise administrative');
    await jouer(f); await f.tap('text=Retour au Palais');
    await fr.close();
    log('frise ok');
  }

  // 37. Annonce admin & Compte
  if (matchSeul('annonce admin') || matchSeul('compte')) {
    const SUPA = 'https://jhpgxisxayceixmppxuu.supabase.co';
    const faux = { progression: null, envois: [], signalements: [], otp: [], rpc: [], pousse: 0, defi: null, retours: [], acces: 'admin', amis: null, defis: null, lire_defi: null, notifications: null };
    const jourParis = (() => { const t = new Intl.DateTimeFormat('en-CA', { timeZone: 'Europe/Paris', year: 'numeric', month: '2-digit', day: '2-digit' }).format(new Date()).split('-').map(Number); return Math.floor(Date.UTC(t[0], t[1] - 1, t[2]) / 864e5); })();
    const lundiT = jourParis - ((new Date(jourParis * 864e5).getUTCDay() + 6) % 7);
    const simuler = async (ctx) => ctx.route(SUPA + '/**', async (route) => {
      const r = route.request(); const u = new URL(r.url()); const corps = r.postData() ? JSON.parse(r.postData()) : null;
      const json = (x, status = 200) => route.fulfill({ status, contentType: 'application/json', body: JSON.stringify(x) });
      const jetonOk = { access_token: 'jeton', refresh_token: 'renouveau', expires_in: 3600, user: { id: 'u-1', email: 'test@exemple.fr', user_metadata: { full_name: 'Testeur' } } };
      if (u.pathname === '/auth/v1/otp') { faux.otp.push(corps.email); return json({}); }
      if (u.pathname === '/auth/v1/verify') return corps.token === '123456' ? json(jetonOk) : json({ msg: 'Token has expired or is invalid' }, 403);
      if (u.pathname === '/auth/v1/user') return json(jetonOk.user);
      if (u.pathname === '/auth/v1/token') return json(jetonOk);
      if (u.pathname === '/auth/v1/logout') return route.fulfill({ status: 204 });
      assert.equal(r.headers().authorization, 'Bearer jeton', 'appel authentifié');
      if (u.pathname === '/rest/v1/progressions' && r.method() === 'GET') return json(faux.progression ? [faux.progression] : []);
      if (u.pathname === '/rest/v1/progressions' && r.method() === 'PATCH') {
        // Écriture conditionnelle : seulement si la date connue est celle en ligne.
        const attendue = (u.searchParams.get('maj') || '').replace(/^eq\./, '');
        if (!faux.progression || faux.progression.maj !== attendue) return json([]);
        faux.progression = { donnees: corps.donnees, maj: corps.maj }; faux.envois.push(corps); return json([{ maj: corps.maj }]);
      }
      if (u.pathname === '/rest/v1/progressions') { faux.progression = { donnees: corps.donnees, maj: corps.maj }; faux.envois.push(corps); return json([{ maj: corps.maj }], 201); }
      if (u.pathname === '/functions/v1/pousser') { faux.pousse++; return json({ envoyees: 0 }); }
      if (u.pathname === '/rest/v1/profils' && r.method() === 'GET') return json([{ pseudo: 'Testeur', equipe: null, acces: faux.acces, code_ami: 'TEST-2345', masquer: false, notifs: { demandes: true, defis: true, revisions: false } }]);
      if (u.pathname.startsWith('/rest/v1/rpc/')) {
        const nom = u.pathname.split('/').pop(); faux.rpc.push([nom, corps]);
        if (nom === 'admin_comptes') return json([{ id: 'u-1', email: 'test@exemple.fr', pseudo: 'Testeur', acces: 'admin', jetons: 50, xp: 10, xp_oblig: 0, seances: 1, vu_le: new Date().toISOString(), en_attente: 0 }, { id: 'u-2', email: 'camille.tres.longue.adresse@exemple.fr', pseudo: 'Camille', acces: 'testeur', jetons: 120, xp: 300, xp_oblig: 40, seances: 9, vu_le: null, en_attente: -20 }]);
        if (nom === 'admin_signalements') return json([{ id: 1, nom: 'Blanco', carte: 'blanco', texte: 'Date fausse', pseudo: 'Camille', cree_le: new Date().toISOString(), traite: false, equipe: 1 }]);
        if (nom === 'admin_lire_reglage') return json('testeur');
        if (nom === 'admin_quota') return json({ quota: 28, testeurs: 4, sans_acces: 0 });
        if (nom === 'admin_notifier') return json(4);
        if (nom === 'admin_retours') return json([{ id: 1, genre: 'interface', texte: 'Le bouton est trop petit', ecran: 'Profil', pseudo: 'Camille', cree_le: new Date().toISOString(), traite: false }]);
        if (nom === 'mes_amis') return json(faux.amis || [{ id: 'u-2', pseudo: 'Camille', equipe: 1, lien: 'ami', masque: false, resume: { jour: jourParis, serie: 3, sceau: true, grade: 'Licencié en droit', xp: 900, xpAdmin: 500, xpOblig: 400, semaine: lundiT, xpSemaine: 5240, maitrises: 12, equipe: 1, seances: 20 } }, { id: 'u-3', pseudo: 'Léa', lien: 'recue' }]);
        if (nom === 'mes_notifications') return json(faux.notifications || [{ id: 1, type: 'demande', pseudo: 'Léa', donnees: {}, cree_le: new Date().toISOString(), lu: false }, { id: 2, type: 'defi_recu', pseudo: 'Camille', donnees: { defi: 'd-1' }, cree_le: new Date().toISOString(), lu: false }]);
        if (nom === 'mes_defis') return json(faux.defis || [{ id: 'd-1', recu: true, autre: 'u-2', pseudo: 'Camille', matiere: 'admin', score_auteur: 0.5, statut: 'ouvert', cree_le: new Date().toISOString() }]);
        if (nom === 'mes_bloques') return json([]);
        if (nom === 'demander_ami') return json('envoyee');
        if (nom === 'creer_defi') { faux.defi = corps; return json('d-2'); }
        if (nom === 'lire_defi') {
          if (faux.lire_defi) return json(typeof faux.lire_defi === 'function' ? faux.lire_defi(corps) : faux.lire_defi);
          return json({ id: 'd-1', statut: 'ouvert', matiere: 'admin', equipe: null, score_auteur: 0.5, pseudo_auteur: 'Camille', rounds: faux.defi?.rounds || [] });
        }
        return route.fulfill({ status: 204 });
      }
      if (u.pathname === '/rest/v1/profils') return route.fulfill({ status: 204 });
      if (u.pathname === '/rest/v1/retours') { faux.retours.push(corps); return route.fulfill({ status: 201 }); }
      if (u.pathname === '/rest/v1/signalements') { faux.signalements.push(...corps); return route.fulfill({ status: 201 }); }
      if (u.pathname === '/rest/v1/cadeaux') return json([{ id: 'cadeau-1', jetons: 7 }]);
      return json({});
    });
    const t1 = await b.newContext({ ...devices['iPhone 13'], serviceWorkers: 'block' }); await simuler(t1);
    const k1 = await t1.newPage(); k1.on('pageerror', (x) => erreurs.push(x.message));
    await k1.goto(URLB + '?test&compte&email'); await k1.waitForSelector('.connexion');
    assert.equal(await k1.$('.tribune'), null, 'rien sans connexion');
    await k1.screenshot({ path: CAP + 'connexion.png' }); await debordement(k1, 'connexion');
    await k1.fill('.connexion input[type="email"]', 'Test@Exemple.fr'); await k1.locator('text=Recevoir un code par email').click();
    await k1.waitForSelector('.connexion-code:not([hidden])'); assert.deepEqual(faux.otp, ['test@exemple.fr']);
    await k1.fill('.connexion-code input', '000000'); await k1.locator('text=Valider le code').click();
    await k1.waitForSelector('.toast, .notif', { timeout: 5000 }).catch(() => {});
    assert(await k1.$('.connexion'), 'code faux refusé');
    await k1.fill('.connexion-code input', '123456'); await k1.locator('text=Valider le code').click();
    await k1.waitForSelector('.tribune');
    let ec = await etat(k1);
    assert.equal(ec.compte.id, 'u-1'); assert.equal(ec.compte.email, 'test@exemple.fr');
    await k1.waitForFunction(() => window.__app.etat().jetons >= 7, null, { timeout: 5000 });
    await k1.evaluate(() => window.__app.aller('role')); await k1.tap('.role-ligne[data-mode="express"]'); await jouer(k1); await k1.tap('text=Retour au Palais');
    for (let i = 0; i < 60 && !(faux.progression?.donnees.stats.seances >= 1); i++) await k1.waitForTimeout(100);
    assert(faux.progression.donnees.stats.seances >= 1, 'progression envoyée');
    assert(!('compte' in faux.progression.donnees) && !faux.progression.donnees.enCours, 'ni compte ni séance en cours en ligne');
    await k1.evaluate(() => { window.__app.etat().signalements.push({ id: 'blanco', nom: 'Blanco', txt: 'Date fausse', le: '2026-11-06', equipe: 1 }); window.dispatchEvent(new Event('online')); });
    await k1.waitForFunction(() => window.__app.etat().signalements.every((x) => x.envoye), null, { timeout: 5000 });
    assert.equal(faux.signalements[0].carte, 'blanco', 'signalement reçu en ligne');
    // Un autre appareil a écrit entre-temps : l'envoi suivant fusionne au lieu d'écraser.
    {
      const avant = await etat(k1);
      const ailleurs = structuredClone(faux.progression.donnees); ailleurs.jetons += 100; ailleurs.themes = [...new Set([...(ailleurs.themes || []), 'rose'])]; ailleurs.modifie = 1;
      faux.progression = { donnees: ailleurs, maj: '2030-01-01T00:00:00.000Z' };
      await k1.evaluate(() => { window.__app.etat().jetons -= 3; window.__app.etat().modifie = Date.now(); Object.defineProperty(document, 'hidden', { value: true, configurable: true }); document.dispatchEvent(new Event('visibilitychange')); });
      for (let i = 0; i < 50 && faux.progression.maj === '2030-01-01T00:00:00.000Z'; i++) await k1.waitForTimeout(100);
      await k1.evaluate(() => { delete document.hidden; });
      assert.notEqual(faux.progression.maj, '2030-01-01T00:00:00.000Z', 'réécrit après fusion');
      assert.equal(faux.progression.donnees.jetons, avant.jetons - 3 + 100, 'jetons des deux appareils');
      assert((await etat(k1)).themes.includes('rose'), 'tenue achetée ailleurs récupérée');
    }
    const xp1 = (await etat(k1)).xp;
    await k1.evaluate(() => window.__app.aller('profil')); await k1.waitForSelector('.compte');
    await k1.screenshot({ path: CAP + 'compte-profil.png' });

    await k1.locator('[data-retour]').click(); await k1.waitForSelector('.puces-retour');
    await k1.locator('.puce[data-genre="droit"]').click(); await k1.fill('.retour-texte', 'La date de Blanco est fausse');
    await k1.locator('.boite .bouton-or', { hasText: 'Envoyer' }).click();
    for (let i = 0; i < 20 && !faux.retours.length; i++) await k1.waitForTimeout(100);
    assert.deepEqual([faux.retours[0].genre, faux.retours[0].texte, faux.retours[0].ecran], ['droit', 'La date de Blanco est fausse', 'Profil'], 'retour envoyé');

    await k1.locator('[data-admin]').click(); await k1.waitForSelector('.admin-compte');
    assert.equal(await k1.locator('.admin-compte').count(), 2);
    await k1.screenshot({ path: CAP + 'admin.png', fullPage: true }); await debordement(k1, 'administration');
    await k1.locator('.admin-compte[data-compte="u-2"]').click(); await k1.waitForSelector('.admin-fiche');
    await k1.screenshot({ path: CAP + 'admin-fiche.png' });
    await k1.fill('.admin-fiche input[type="number"]', '25'); await k1.locator('.admin-duo .bouton-fantome').click();
    await k1.waitForSelector('.admin-fiche', { state: 'detached' });
    assert.deepEqual(faux.rpc.find(([n]) => n === 'admin_jetons')[1], { cible: 'u-2', montant: -25, raison: null }, 'retrait de jetons');
    await k1.locator('.admin-compte[data-compte="u-2"]').click(); await k1.locator('.admin-fiche .bascule button', { hasText: 'Payé' }).click();
    await k1.waitForSelector('.admin-fiche', { state: 'detached' });
    assert.deepEqual(faux.rpc.find(([n]) => n === 'admin_statut')[1], { cible: 'u-2', statut: 'paye' }, 'statut changé');
    await k1.locator('.admin-compte[data-compte="u-1"]').click(); assert.equal(await k1.locator('.admin-fiche .bascule').count(), 0, 'pas de statut pour soi'); await k1.locator('.admin-fiche .bouton-lien').click();
    await k1.locator('text=Marquer comme traité').last().click(); await k1.waitForTimeout(300);
    assert(faux.rpc.some(([n, c]) => n === 'admin_traiter' && c.fait === true), 'signalement traité');

    const texteAnnonce = 'Une nouvelle version est en ligne sur gdroit.eu !';
    await k1.fill('textarea[aria-label="Message aux testeurs"]', texteAnnonce);
    await k1.locator('button', { hasText: 'Notifier les testeurs' }).click();
    for (let i = 0; i < 20 && !faux.rpc.some(([n]) => n === 'admin_notifier'); i++) await k1.waitForTimeout(100);
    const appelNotif = faux.rpc.find(([n]) => n === 'admin_notifier');
    assert(appelNotif, 'admin_notifier appelé');
    assert.equal(appelNotif[1].genre, 'maj_appli');
    assert.equal(appelNotif[1].donnees?.titre, texteAnnonce);
    assert.equal(appelNotif[1].donnees?.url, 'https://gdroit.eu/');
    log('annonce admin ok');

    await k1.evaluate(() => window.__app.aller('palais')); await k1.waitForSelector('.haut-amis .pastille');
    await k1.waitForSelector('.defi-attente'); assert.match(await k1.locator('.defi-attente').innerText(), /Camille te défie/, 'défi reçu visible au Palais');
    await k1.locator('.haut-amis').click(); await k1.waitForSelector('.classement');
    assert.equal(await k1.locator('.classement li').count(), 2, 'toi et Camille');
    assert.match(await k1.locator('.classement li').first().innerText(), /Camille[\s\S]*240/, 'Camille en tête de la semaine');
    await k1.screenshot({ path: CAP + 'amis.png', fullPage: true }); await debordement(k1, 'amis');
    await k1.locator('button', { hasText: 'Accepter' }).click();
    await k1.waitForFunction(() => true); for (let i = 0; i < 20 && !faux.rpc.some(([n]) => n === 'repondre_ami'); i++) await k1.waitForTimeout(100);
    assert.deepEqual(faux.rpc.find(([n]) => n === 'repondre_ami')[1], { autre: 'u-3', accepter: true });
    await k1.waitForSelector('.classement');
    await k1.fill('.amis input[aria-label="Code ami"]', 'abcd efgh'); await k1.locator('text=Envoyer la demande').click();
    await k1.waitForTimeout(400); assert(!faux.rpc.some(([n, c]) => n === 'demander_ami'), 'code mal formé refusé');
    await k1.fill('.amis input[aria-label="Code ami"]', 'abcdefgh'); await k1.locator('text=Envoyer la demande').click();
    for (let i = 0; i < 20 && !faux.rpc.some(([n]) => n === 'demander_ami'); i++) await k1.waitForTimeout(100);
    assert.deepEqual(faux.rpc.find(([n]) => n === 'demander_ami')[1], { code: 'ABCD-EFGH' });
    await k1.waitForSelector('.classement');
    await k1.locator('.ami-ligne').first().click(); await k1.waitForSelector('.comparer');
    await k1.screenshot({ path: CAP + 'ami-fiche.png' });
    await k1.locator('.admin-fiche .bouton-or', { hasText: 'Administratif' }).click();
    await jouer(k1);
    for (let i = 0; i < 30 && !faux.defi; i++) await k1.waitForTimeout(100);
    assert(faux.defi && faux.defi.invite === 'u-2' && faux.defi.rounds.length >= 3 && faux.defi.score >= 0 && faux.defi.score <= 1, 'défi envoyé avec ses questions');
    assert(faux.pousse > 0, 'notification poussée');
    await k1.tap('text=Retour au Palais'); await k1.locator('.haut-amis').click(); await k1.waitForSelector('.classement');
    await k1.locator('.amis .bouton-or', { hasText: 'Relever' }).first().click();
    await jouer(k1);
    for (let i = 0; i < 30 && !faux.rpc.some(([n]) => n === 'repondre_defi'); i++) await k1.waitForTimeout(100);
    assert.equal(faux.rpc.find(([n]) => n === 'repondre_defi')[1].defi, 'd-1', 'score renvoyé');
    assert.match(await k1.locator('.resultats').innerText(), /Camille/, 'comparaison avec Camille');
    await k1.tap('text=Retour au Palais');
    // Défis entre amis en L1 : comparaison, matières selon l'équipe et refus si équipe différente en intro.
    await k1.evaluate(() => {
      const e = window.__app.etat();
      e.annee = 'L1';
      e.equipeL1 = 2;
      if (!e.constit || !e.constit.zones) e.constit = { xp: 150, zones: { ouvertes: [1, 2], gagnees: [], parfaites: [] }, arrets: {}, gains: { jour: null, n: 0 } };
      else e.constit.xp = 150;
      if (!e.intro || !e.intro.zones) e.intro = { xp: 80, zones: { ouvertes: [1, 2], gagnees: [], parfaites: [] }, arrets: {}, gains: { jour: null, n: 0 } };
      else e.intro.xp = 80;
      window.__app.sauver();
      window.__app.ouvrirMatiere('constit');
    });
    await k1.waitForSelector('.tribune');
    faux.amis = [
      { id: 'u-4', pseudo: 'Sacha', lien: 'ami', masque: false, resume: { grade: 'Étudiant', annee: 'L1', equipe: 2, xp: 500, xpConstit: 300, xpIntro: 200, serie: 4, maitrises: 8, seances: 15, jour: jourParis, semaine: lundiT, xpSemaine: 500 } },
      { id: 'u-5', pseudo: 'Robin', lien: 'ami', masque: false, resume: { grade: 'Étudiant', annee: 'L1', equipe: 3, xp: 400, xpConstit: 400, xpIntro: 0, serie: 2, maitrises: 5, seances: 10, jour: jourParis, semaine: lundiT, xpSemaine: 400 } },
      { id: 'u-2', pseudo: 'Camille', lien: 'ami', masque: false, resume: { grade: 'Licencié en droit', annee: 'L2', equipe: 1, xp: 900, xpAdmin: 500, xpOblig: 400, serie: 3, maitrises: 12, seances: 20, jour: jourParis, semaine: lundiT, xpSemaine: 900 } },
    ];
    await k1.locator('.haut-amis').click(); await k1.waitForSelector('.classement');
    // 1. Ami en L2 alors qu'on est en L1 : message d'absence de matière commune, pas de bouton de défi
    await k1.locator('.ami-ligne', { hasText: 'Camille' }).click(); await k1.waitForSelector('.comparer');
    assert.match(await k1.locator('.admin-fiche').innerText(), /Vous n’avez pas de matière en commun/, 'pas de matière commune L1/L2');
    assert.equal(await k1.locator('.admin-fiche .admin-duo button').count(), 0, 'aucun bouton de défi pour une autre année');
    await k1.locator('.admin-fiche .bouton-lien', { hasText: 'Fermer' }).click();
    await k1.waitForSelector('.admin-fiche', { state: 'detached' });
    // 2. Ami en L1 d'une autre équipe : constit permis, intro désactivée
    await k1.locator('.ami-ligne', { hasText: 'Robin' }).click(); await k1.waitForSelector('.comparer');
    assert.match(await k1.locator('.admin-fiche').innerText(), /L’introduction au droit se défie entre membres de la même équipe/, 'avertissement autre équipe intro');
    assert.equal(await k1.locator('.admin-fiche button', { hasText: 'Droit constitutionnel' }).getAttribute('disabled'), null, 'constit actif');
    assert.notEqual(await k1.locator('.admin-fiche button', { hasText: 'Introduction au droit' }).getAttribute('disabled'), null, 'intro désactivée pour autre équipe');
    await k1.locator('.admin-fiche .bouton-lien', { hasText: 'Fermer' }).click();
    await k1.waitForSelector('.admin-fiche', { state: 'detached' });
    // 3. Ami en L1 de la même équipe : tableau avec intro et constit, les deux défis possibles
    await k1.locator('.ami-ligne', { hasText: 'Sacha' }).click(); await k1.waitForSelector('.comparer');
    const txtComparer = await k1.locator('.comparer').innerText();
    assert.match(txtComparer, /Constitutionnel/, 'ligne constit dans comparer');
    assert.match(txtComparer, /Introduction/, 'ligne intro dans comparer');
    assert(!txtComparer.includes('Administratif'), 'pas de ligne admin en L1');
    assert.equal(await k1.locator('.admin-fiche button', { hasText: 'Droit constitutionnel' }).getAttribute('disabled'), null, 'constit actif');
    assert.equal(await k1.locator('.admin-fiche button', { hasText: 'Introduction au droit' }).getAttribute('disabled'), null, 'intro active même équipe');
    // Lancer un défi en Droit constitutionnel
    faux.defi = null;
    await k1.locator('.admin-fiche .bouton-or', { hasText: 'Droit constitutionnel' }).click();
    await jouer(k1);
    for (let i = 0; i < 30 && !faux.defi; i++) await k1.waitForTimeout(100);
    assert(faux.defi && faux.defi.invite === 'u-4' && faux.defi.matiere === 'constit' && faux.defi.equipe === null, 'défi constit envoyé sans équipe');
    await k1.tap('text=Retour au Palais'); await k1.waitForSelector('.tribune');
    // Lancer un défi en Introduction au droit
    await k1.locator('.haut-amis').click(); await k1.waitForSelector('.classement');
    await k1.locator('.ami-ligne', { hasText: 'Sacha' }).click(); await k1.waitForSelector('.comparer');
    faux.defi = null;
    await k1.locator('.admin-fiche .bouton-or', { hasText: 'Introduction au droit' }).click();
    await jouer(k1);
    for (let i = 0; i < 30 && !faux.defi; i++) await k1.waitForTimeout(100);
    assert(faux.defi && faux.defi.invite === 'u-4' && faux.defi.matiere === 'intro' && faux.defi.equipe === 2, 'défi intro envoyé avec equipeL1');
    await k1.tap('text=Retour au Palais'); await k1.waitForSelector('.tribune');
    // Relever un défi en intro de l'autre équipe : refusé
    faux.lire_defi = { id: 'd-intro-diff', statut: 'ouvert', matiere: 'intro', equipe: 3, score_auteur: 0.7, pseudo_auteur: 'Robin', rounds: [] };
    await k1.evaluate(() => window.__app.releverDefi('d-intro-diff'));
    await k1.waitForFunction(() => document.querySelector('.toast')?.innerText.includes('autre équipe'));
    // Relever un défi en intro de la même équipe
    const roundsIntro = faux.defi.rounds;
    faux.defis = [{ id: 'd-intro-meme', recu: true, autre: 'u-4', pseudo: 'Sacha', matiere: 'intro', score_auteur: 0.6, statut: 'ouvert', cree_le: new Date().toISOString() }];
    faux.lire_defi = { id: 'd-intro-meme', statut: 'ouvert', matiere: 'intro', equipe: 2, score_auteur: 0.6, pseudo_auteur: 'Sacha', rounds: roundsIntro };
    await k1.locator('.haut-amis').click(); await k1.waitForSelector('.classement');
    await k1.locator('.amis .bouton-or', { hasText: 'Relever' }).first().click();
    await jouer(k1);
    for (let i = 0; i < 30 && !faux.rpc.some(([n, c]) => n === 'repondre_defi' && c.defi === 'd-intro-meme'); i++) await k1.waitForTimeout(100);
    assert(faux.rpc.some(([n, c]) => n === 'repondre_defi' && c.defi === 'd-intro-meme'), 'score défi intro renvoyé');
    await k1.tap('text=Retour au Palais'); await k1.waitForSelector('.tribune');
    // Rétablir L2 pour la suite du test
    await k1.evaluate(() => {
      const e = window.__app.etat();
      e.annee = 'L2';
      e.equipe = 1;
      window.__app.sauver();
      window.__app.ouvrirMatiere('admin');
    });
    await k1.waitForSelector('.tribune');
    faux.amis = null; faux.defis = null; faux.lire_defi = null;
    faux.rpc.length = 0;
    await k1.goto(URLB + '?test&compte&ami=WXYZ-2345'); await k1.waitForSelector('.boite');
    await k1.locator('.boite .bouton-or').click();
    for (let i = 0; i < 20 && !faux.rpc.some(([n]) => n === 'demander_ami'); i++) await k1.waitForTimeout(100);
    assert.deepEqual(faux.rpc.find(([n]) => n === 'demander_ami')[1], { code: 'WXYZ-2345' }, 'lien d’invitation');

    const t2 = await b.newContext({ ...devices['iPhone 13'], serviceWorkers: 'block' }); await simuler(t2);
    const k2 = await t2.newPage(); k2.on('pageerror', (x) => erreurs.push(x.message));
    await k2.addInitScript(() => { if (location.search.includes('code=')) localStorage.setItem('gdroit-pkce', JSON.stringify({ v: 'verificateur-test', t: Date.now() })); });
    await k2.goto(URLB + '?test&compte&code=code-test'); await k2.waitForSelector('.tribune');
    assert(!new URL(k2.url()).searchParams.has('code'), 'code retiré de l’adresse');
    assert.equal(await k2.evaluate(() => localStorage.getItem('gdroit-pkce')), null, 'vérificateur effacé');
    ec = await etat(k2); assert(ec.xp >= xp1 && ec.xp === faux.progression.donnees.xp, 'progression retrouvée sur le second téléphone'); assert.equal(ec.compte.id, 'u-1');

    await k2.evaluate(() => window.__app.aller('profil')); await k2.waitForSelector('.compte');
    // Hors ligne avec une séance non envoyée : on prévient avant d'effacer le téléphone.
    await t2.setOffline(true);
    await k2.evaluate(() => { window.__app.etat().xp += 5; window.__app.sauver(); });
    await k2.locator('text=Se déconnecter').click(); await k2.locator('.boite .bouton-or').click();
    await k2.waitForSelector('text=Ta dernière séance n’est pas encore sauvegardée');
    await k2.locator('.boite button', { hasText: 'Rester connecté' }).click();
    await k2.waitForSelector('.voile', { state: 'detached' });
    assert.equal(await k2.locator('.connexion').count(), 0, 'toujours connecté');
    await t2.setOffline(false);
    // Ce téléphone était abonné aux notifications : la déconnexion le retire du compte et le désabonne.
    const suppressions = []; k2.on('request', (r) => { if (r.method() === 'DELETE' && r.url().includes('/rest/v1/appareils?point=eq.')) suppressions.push(r.url()); });
    await k2.evaluate(() => Object.defineProperty(navigator, 'serviceWorker', { configurable: true, value: { getRegistration: async () => ({ pushManager: { getSubscription: async () => ({ endpoint: 'https://web.push.apple.com/essai', unsubscribe: async () => { localStorage.setItem('desabonne', '1'); return true; } }) } }) } }));
    await k2.locator('text=Se déconnecter').click(); await k2.locator('.boite .bouton-or').click();
    await k2.waitForSelector('.connexion');
    assert.equal(suppressions.length, 1, 'appareil retiré du compte'); assert(suppressions[0].includes(encodeURIComponent('https://web.push.apple.com/essai')));
    assert.equal(await k2.evaluate(() => localStorage.getItem('desabonne')), '1', 'téléphone désabonné');
    const apres = await k2.evaluate(() => JSON.parse(localStorage.getItem('arrets-admin.v1')));
    assert.equal(apres.xp, 0, 'téléphone effacé après déconnexion');

    {
      const tp = await t2.newPage(); tp.on('pageerror', (x) => erreurs.push(x.message));
      await tp.evaluate(() => 0).catch(() => {});
      await tp.goto(URLB + '?test&compte#access_token=piege&refresh_token=piege&expires_in=3600');
      await tp.waitForSelector('.connexion'); assert.match(await tp.locator('.connexion').innerText(), /n’est plus valable/, 'lien à session refusé');
      await tp.close();
    }
    faux.acces = 'aucun';
    const t3 = await b.newContext({ ...devices['iPhone 13'], serviceWorkers: 'block' }); await simuler(t3);
    const k3 = await t3.newPage(); k3.on('pageerror', (x) => erreurs.push(x.message));
    await k3.addInitScript(() => { if (location.search.includes('code=')) localStorage.setItem('gdroit-pkce', JSON.stringify({ v: 'verificateur-test', t: Date.now() })); });
    await k3.goto(URLB + '?test&compte&code=code-test');
    await k3.waitForSelector('text=Les places de test sont prises'); assert.equal(await k3.$('.tribune'), null, 'appli fermée sans accès');
    await k3.screenshot({ path: CAP + 'places-prises.png' });

    faux.acces = 'testeur';
    await k3.goto(URLB + '?test&compte'); await k3.waitForSelector('.accueil-testeur');
    await k3.screenshot({ path: CAP + 'accueil-testeur.png' });
    await k3.locator('.accueil-testeur .bouton-or').click(); await k3.reload(); await k3.waitForSelector('.tribune'); await k3.waitForTimeout(1500);
    assert.equal(await k3.$('.accueil-testeur'), null, 'accueil une seule fois');
    await t1.close(); await t2.close(); await t3.close();
    log('compte ok');
  }
}

// -----------------------------------------------------------------------------
// POINT D'ENTRÉE PRINCIPAL
// -----------------------------------------------------------------------------
(async () => {
  if (isParallele) {
    const t0 = Date.now();
    console.log('Lancement des 3 groupes de tests en parallèle...');
    const envChild = { ...process.env, NODE_PATH: process.env.NODE_PATH || globalModules };
    const g1 = cp.spawn(process.execPath, [__filename, '--groupe', '1', '--port', '8124'], { env: envChild, stdio: ['inherit', 'pipe', 'pipe'] });
    const g2 = cp.spawn(process.execPath, [__filename, '--groupe', '2', '--port', '8130'], { env: envChild, stdio: ['inherit', 'pipe', 'pipe'] });
    const g3 = cp.spawn(process.execPath, [__filename, '--groupe', '3', '--port', '8136'], { env: envChild, stdio: ['inherit', 'pipe', 'pipe'] });



    const dureesBlocsParallele = [];
    const pipeChild = (child, prefix) => {
      let buf = '';
      child.stdout.on('data', (d) => {
        process.stdout.write(d);
        buf += d.toString();
        const lines = buf.split('\n');
        buf = lines.pop();
        for (const line of lines) {
          const m = line.match(/^(.*?)\s*\((\d+(?:\.\d+)?)s\)$/);
          if (m && !m[1].includes('Tous les tests')) {
            dureesBlocsParallele.push({ texte: m[1].trim(), s: parseFloat(m[2]) });
          }
        }
      });
      child.stderr.on('data', (d) => process.stderr.write(d));
    };
    pipeChild(g1, 'G1');
    pipeChild(g2, 'G2');
    pipeChild(g3, 'G3');

    const waitChild = (child) => new Promise((resolve) => child.on('close', resolve));
    const [c1, c2, c3] = await Promise.all([waitChild(g1), waitChild(g2), waitChild(g3)]);
    const s = ((Date.now() - t0) / 1000).toFixed(1);
    if (c1 !== 0 || c2 !== 0 || c3 !== 0) {
      console.error(`\nÉCHEC : au moins un groupe a échoué (G1:${c1}, G2:${c2}, G3:${c3}) en ${s}s`);
      process.exit(1);
    }
    console.log(`\nTous les tests sont passés en parallèle en ${s}s.`);
    const top10 = dureesBlocsParallele.sort((a, b) => b.s - a.s).slice(0, 10);
    console.log('\n--- TOP 10 DES BLOCS LES PLUS LENTS ---');
    top10.forEach((b, i) => console.log(`${i + 1}. ${b.texte} : ${b.s}s`));
    console.log('--------------------------------------\n');
    process.exit(0);
  }

  const PORT = PORT_PAR_DEFAUT;
  const s = await serveur('docs', PORT);
  const b = await chromium.launch();
  const erreurs = [];

  try {
    if (filtreGroupe === 1) {
      await execGroupe1(b, PORT, erreurs);
    } else if (filtreGroupe === 2) {
      await execGroupe2(b, PORT, erreurs);
    } else if (filtreGroupe === 3) {
      await execGroupe3(b, PORT, erreurs);
    } else {
      // Exécution complète séquentielle (ou avec filtre --seul)
      await execGroupe1(b, PORT, erreurs);
      await execGroupe2(b, PORT, erreurs);
      await execGroupe3(b, PORT, erreurs);
    }
  } finally {
    await b.close();
    s.close();
  }

  if (erreurs.length) {
    console.error('ERREURS CONSOLE', [...new Set(erreurs)]);
    process.exit(1);
  }

  if (!filtreSeul && !filtreGroupe) {
    log('\nTous les tests sont passés.');
    const top10 = dureesBlocs.filter((b) => !b.texte.includes('Tous les tests')).sort((a, b) => b.s - a.s).slice(0, 10);
    console.log('\n--- TOP 10 DES BLOCS LES PLUS LENTS ---');
    top10.forEach((b, i) => console.log(`${i + 1}. ${b.texte} : ${b.s}s`));
    console.log('--------------------------------------\n');
  } else {
    log('\nTests terminés.');
  }
})().catch((e) => {
  console.error('ÉCHEC :', e.message); if (process.env.PILE) console.error(e.stack);
  process.exit(1);
});
