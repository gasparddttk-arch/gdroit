// Le dessin du jardin : un quadrillage vide vu de trois quarts, sur un seul canvas, qu'on fait glisser et qu'on agrandit.
// Le sol est tracé ici, d'une couleur continue : les lisières ondulent d'une case à l'autre, l'eau borde la terre d'écume.
// Les motifs, les raccords et les objets sont des images posées dessus.
// Rien ne tourne en boucle : on redessine seulement quand quelque chose bouge.
import { REPERES } from './jardin-reperes.js';
import { hasard, peutPoser, carteDuSol, motif, raccord, cotes, BORD, OBJETS } from './jardin.js';

const S = 80; // pixels par unité de case au zoom 1 ; les images sont faites pour 160
const R2 = Math.SQRT2;
const ZOOM = [.42, 1.5];
const EPAISSEUR = .2; // hauteur des blocs, en unités de case
const DOSSIER = 'img/jardin/';
// Les couleurs d'un biome : le dessus, ses taches claires et foncées, puis les deux côtés visibles du bloc.
const TEINTES = {
  prairie: ['#B4DD84', '#C4E799', '#A4D272', '#7FA650', '#5F8540'], sousbois: ['#7DB36F', '#8EC17D', '#6DA361', '#5B8450', '#42683C'], neige: ['#EDF2FC', '#FFFFFF', '#DCE7F7', '#BFCBE0', '#98A7C6'],
  garrigue: ['#F4D795', '#FAE3AC', '#E9C87F', '#B9A05E', '#927B45'], rivage: ['#FCEBB6', '#FFF5D2', '#F2DEA0', '#D3BA80', '#AE9562'], mer: ['#79CDEB', '#90D9F2', '#63C0E2', '#4AA3BC', '#327F98'],
};
// Qui déborde sur qui : chaque biome mord un peu sur ceux qui le précèdent.
const ORDRE = ['mer', 'rivage', 'garrigue', 'prairie', 'sousbois', 'neige'];

const images = new Map();
export function image(nom, pret) {
  let im = images.get(nom);
  if (!im) { im = new Image(); im.decoding = 'async'; im.src = `${DOSSIER}${nom}.webp`; images.set(nom, im); }
  if (pret && !im.complete) im.addEventListener('load', pret, { once: true });
  return im;
}
export const adresse = (nom) => `${DOSSIER}${nom}.webp`;

// Les contours opaques de chaque image, réduits huit fois : on touche l'objet, pas son cadre.
const masques = new Map();
function masque(nom) {
  if (masques.has(nom)) return masques.get(nom);
  const im = images.get(nom); if (!im?.complete || !im.naturalWidth) return null;
  const l = Math.ceil(im.naturalWidth / 8); const ht = Math.ceil(im.naturalHeight / 8);
  const c = document.createElement('canvas'); c.width = l; c.height = ht; const x = c.getContext('2d', { willReadFrequently: true });
  x.drawImage(im, 0, 0, l, ht); let d; try { d = x.getImageData(0, 0, l, ht).data; } catch { return null; }
  const m = { l, ht, plein: (a, b) => a >= 0 && b >= 0 && a < l && b < ht && d[(b * l + a) * 4 + 3] > 150 };
  masques.set(nom, m); return m;
}

export const nomImage = (o) => (o.sol || o.type === 'terrain' ? `sol-${o.biome || 'prairie'}` : o.type === 'pont' ? 'pont-x' : OBJETS[o.type]?.raccord ? `${o.type}-5` : `${o.type}${o.plan ? '-plan' : o.or ? '-or' : ''}`);

// Une image posée sur la grille. vers : passage de la grille à l'écran, z : le zoom.
function coller(ctx, vers, z, nom, x, y, pret, { alpha = 1, leve = 0, echelle = 1, cadre = null } = {}) {
  const r = REPERES[nom]; if (!r) return;
  const im = image(nom, pret); if (!im.complete || !im.naturalWidth) return;
  const [X, Y] = vers(x, y); const q = z * S / 160 * echelle;
  if (cadre && (X + r[0] * q < -40 || X - r[2] * q > cadre[0] + 40 || Y + r[1] * q < -40 || Y - r[3] * q > cadre[1] + 40)) return;
  ctx.globalAlpha = alpha; ctx.drawImage(im, X - r[2] * q, Y - r[3] * q - leve, r[0] * q, r[1] * q); ctx.globalAlpha = 1;
}
function quad(ctx, pts, couleur) { ctx.beginPath(); pts.forEach(([a, b], i) => (i ? ctx.lineTo(a, b) : ctx.moveTo(a, b))); ctx.closePath(); ctx.fillStyle = couleur; ctx.fill(); }
const hauteurBloc = (z) => EPAISSEUR * S * z * .866;
// --- Le sol ------------------------------------------------------------------------------------------------------------
// Un bruit doux, continu d'une case à l'autre : il fait onduler les lisières.
function onde(x, y) {
  const X = Math.floor(x); const Y = Math.floor(y); const d = (t) => t * t * (3 - 2 * t); const a = d(x - X); const b = d(y - Y);
  return (hasard(X, Y, 9) * (1 - a) + hasard(X + 1, Y, 9) * a) * (1 - b) + (hasard(X, Y + 1, 9) * (1 - a) + hasard(X + 1, Y + 1, 9) * a) * b;
}
const debord = (x, y) => .05 + .1 * onde(x * 2.3 + 7, y * 2.3 - 3);
function rond(chemin, x, y, a, b = a) { chemin.moveTo(x + a, y); chemin.ellipse(x, y, a, b, 0, 0, Math.PI * 2); }
// Les bandes par lesquelles les cases d'un biome débordent sur leurs voisines choisies par sur(biome).
function lisieres(chemin, cases, sol, sur, plus = 0) {
  let n = 0; const vu = new Set();
  for (const [x, y] of cases) for (const [dx, dy] of [[1, 0], [0, 1], [-1, 0], [0, -1]]) {
    const v = sol.get(`${x + dx},${y + dy}`); if (!v || !sur(v.biome)) continue; n++;
    const pts = []; for (let i = 0; i <= 8; i++) { const t = i / 8; const px = dx ? x + (dx > 0 ? 1 : 0) : x + t; const py = dx ? y + t : y + (dy > 0 ? 1 : 0); const e = debord(px, py) + plus; pts.push([px + dx * e, py + dy * e]); }
    const a = dx ? [x + (dx > 0 ? .98 : .02), y + 1] : [x + 1, y + (dy > 0 ? .98 : .02)]; const b = dx ? [a[0], y] : [x, a[1]]; const tout = [...pts, a, b];
    // Toutes les bandes tournent dans le même sens, pour s'ajouter au lieu de se trouer.
    let aire = 0; tout.forEach((p, i) => { const q = tout[(i + 1) % tout.length]; aire += p[0] * q[1] - q[0] * p[1]; }); if (aire < 0) tout.reverse();
    tout.forEach((p, i) => (i ? chemin.lineTo(...p) : chemin.moveTo(...p))); chemin.closePath();
    for (const t of [0, 1]) { const px = dx ? x + (dx > 0 ? 1 : 0) : x + t; const py = dx ? y + t : y + (dy > 0 ? 1 : 0); const k = `${px},${py}`; if (!vu.has(k)) { vu.add(k); rond(chemin, px, py, debord(px, py) + plus); } }
  }
  return n;
}
// Les tracés du sol, en coordonnées de grille : on ne les recalcule que si le terrain change.
let dernierSol = { cle: null, traces: null };
function tracesDuSol(sol, garder = true) {
  const cle = [...sol].map(([k, v]) => k + v.biome[0] + v.biome[1]).join(';'); if (garder && dernierSol.cle === cle) return dernierSol.traces;
  const par = Object.fromEntries(ORDRE.map((b) => [b, []])); const tout = new Path2D();
  for (const [k, v] of sol) { const [x, y] = k.split(',').map(Number); par[v.biome].push([x, y]); tout.rect(x - .004, y - .004, 1.008, 1.008); }
  const couches = [];
  ORDRE.forEach((b, rang) => {
    const cases = par[b]; if (!cases.length) return;
    const avant = ORDRE.slice(0, rang); const aire = new Path2D(); const [dessus, clair, fonce, cote] = TEINTES[b];
    // Au bord de l'eau : une eau plus claire, l'écume, puis le sable mouillé.
    if (b !== 'mer') for (const [plus, couleur] of [[.17, '#A4E1F5'], [.085, '#FFFFFF'], ...(b === 'rivage' ? [[.03, '#EBCF8E']] : b === 'neige' ? [[.03, '#C6DDF4']] : [[.045, '#F0DA9C']])]) { const c = new Path2D(); if (lisieres(c, cases, sol, (v) => v === 'mer', plus)) couches.push([c, couleur]); }
    const ombre = new Path2D(); if (lisieres(ombre, cases, sol, (v) => v !== 'mer' && avant.includes(v), .022)) couches.push([ombre, cote, .45]);
    for (const [x, y] of cases) aire.rect(x - .004, y - .004, 1.008, 1.008);
    lisieres(aire, cases, sol, (v) => avant.includes(v)); couches.push([aire, dessus]);
    const taches = [new Path2D(), new Path2D()];
    for (const [x, y] of cases) for (let i = 0; i < 2; i++) if (hasard(x, y, 70 + i) < .72) { const t = .14 + .3 * hasard(x, y, 80 + i); rond(taches[hasard(x, y, 90 + i) < .55 ? 0 : 1], x + hasard(x, y, 71 + i * 2), y + hasard(x, y, 75 + i * 2), t, t * .74); }
    couches.push([taches[1], fonce, .55, aire], [taches[0], clair, .7, aire]);
  });
  const traces = { tout, couches }; if (garder) dernierSol = { cle, traces }; return traces;
}
// Les côtés d'un bloc, du fond vers l'avant, avec leur contour : une case plus proche les recouvre ensuite.
function tracerSol(ctx, vers, z, sol, { garder = () => true, fixe = true } = {}) {
  const ep = hauteurBloc(z); const la = (x, y) => sol.has(`${x},${y}`);
  const cases = [...sol].map(([k, v]) => { const [x, y] = k.split(',').map(Number); return { x, y, ...v }; }).filter((c) => garder(c.x, c.y)).sort((a, b) => (a.x - a.y) - (b.x - b.y));
  ctx.strokeStyle = 'rgba(70, 42, 34, .55)'; ctx.lineWidth = Math.max(.8, 1.3 * z); ctx.lineJoin = 'round';
  const ligne = (p, q, h = 0) => { ctx.moveTo(p[0], p[1] + h); ctx.lineTo(q[0], q[1] + h); }; const montant = (p) => { ctx.moveTo(...p); ctx.lineTo(p[0], p[1] + ep); };
  for (const c of cases) {
    const devant = !la(c.x, c.y - 1); const droite = !la(c.x + 1, c.y); if (!devant && !droite) continue;
    const a = vers(c.x, c.y); const b = vers(c.x + 1, c.y); const d = vers(c.x + 1, c.y + 1); const t = TEINTES[c.biome];
    if (devant) quad(ctx, [[a[0], a[1] - .5], [b[0] + .3, b[1] - .5], [b[0] + .3, b[1] + ep], [a[0], a[1] + ep]], t[3]);
    if (droite) quad(ctx, [[b[0] - .3, b[1] - .5], [d[0], d[1] - .5], [d[0], d[1] + ep], [b[0] - .3, b[1] + ep]], t[4]);
    ctx.beginPath();
    if (devant) { ligne(a, b, ep); if (!la(c.x - 1, c.y) && !la(c.x - 1, c.y - 1)) montant(a); }
    if (droite) { ligne(b, d, ep); if (!la(c.x, c.y + 1) && !la(c.x + 1, c.y + 1)) montant(d); }
    if (devant && droite) montant(b);
    ctx.stroke();
  }
  // Le dessus : la grille est une transformation droite de l'écran, on peint donc directement en coordonnées de grille.
  const { tout, couches } = tracesDuSol(sol, fixe); const k = S * z / R2; const [tx, ty] = vers(0, 0);
  ctx.save(); ctx.transform(k, k / 2, k, -k / 2, tx, ty); ctx.save(); ctx.clip(tout);
  for (const [chemin, couleur, alpha = 1, dans = null] of couches) { ctx.globalAlpha = alpha; ctx.fillStyle = couleur; if (dans) { ctx.save(); ctx.clip(dans); ctx.fill(chemin); ctx.restore(); } else ctx.fill(chemin); }
  ctx.restore(); ctx.restore(); ctx.globalAlpha = 1;
  // Un liseré clair sur les arêtes de devant, un trait brun sur celles du fond.
  ctx.strokeStyle = 'rgba(255, 255, 255, .5)'; ctx.lineWidth = Math.max(.8, 1.5 * z); ctx.beginPath();
  for (const c of cases) { const b = vers(c.x + 1, c.y); if (!la(c.x, c.y - 1)) ligne(vers(c.x, c.y), b); if (!la(c.x + 1, c.y)) ligne(b, vers(c.x + 1, c.y + 1)); }
  ctx.stroke(); ctx.strokeStyle = 'rgba(70, 42, 34, .55)'; ctx.lineWidth = Math.max(.8, 1.3 * z); ctx.beginPath();
  for (const c of cases) { const e = vers(c.x, c.y + 1); if (!la(c.x - 1, c.y)) ligne(vers(c.x, c.y), e); if (!la(c.x, c.y + 1)) ligne(e, vers(c.x + 1, c.y + 1)); }
  ctx.stroke();
  return cases;
}
// Les motifs des cases libres, à trier avec les objets.
const motifs = (cases, sol) => cases.filter((c) => !c.dessus).map((c) => ({ p: c.x - c.y, nom: `${c.biome}-${motif(c.x, c.y, c.biome, sol)}`, x: c.x + .5, y: c.y + .5 }));

// Une petite scène fixe pour la boutique et les listes : l'objet sur son morceau de terrain.
export function portrait(liste, l, ht, { marge = 8, nu = false } = {}) {
  const canvas = document.createElement('canvas'); const ratio = Math.min(2, window.devicePixelRatio || 1); canvas.width = l * ratio; canvas.height = ht * ratio;
  canvas.className = 'jd-portrait'; canvas.style.aspectRatio = `${l} / ${ht}`; canvas.setAttribute('aria-hidden', 'true');
  const sol = carteDuSol(liste.map((o) => ({ biome: 'prairie', n: cotes(o.type), sol: o.type === 'terrain', ...o, plan: false })));
  const debout = liste.filter((o) => o.type !== 'terrain').map((o) => ({ n: cotes(o.type), ...o })).sort((a, b) => (a.x - a.y) - (b.x - b.y));
  const nomDe = (o) => (OBJETS[o.type]?.raccord ? raccord(o, debout, sol) : nomImage(o));
  const brut = (x, y) => [(x + y) * S / R2, (x - y) * S / R2 / 2];
  // Le cadre qui contient tout, ombres comprises sauf leur pointe.
  const b = [Infinity, Infinity, -Infinity, -Infinity]; const inclure = (x0, y0, x1, y1) => { b[0] = Math.min(b[0], x0); b[1] = Math.min(b[1], y0); b[2] = Math.max(b[2], x1); b[3] = Math.max(b[3], y1); };
  for (const k of sol.keys()) { const [x, y] = k.split(',').map(Number); inclure(brut(x, y)[0], brut(x, y + 1)[1], brut(x + 1, y + 1)[0], brut(x + 1, y)[1] + hauteurBloc(1)); }
  for (const o of debout) { const r = REPERES[nomDe(o)]; if (!r) continue; const [X, Y] = brut(o.x + o.n / 2, o.y + o.n / 2); inclure(X - r[2] / 2, Y - r[3] / 2, X + Math.min(r[0] - r[2], r[2]) / 2, Y); }
  const z = Math.min((l - 2 * marge) / (b[2] - b[0]), (ht - 2 * marge) / (b[3] - b[1]));
  const vers = (x, y) => { const [X, Y] = brut(x, y); return [(X - (b[0] + b[2]) / 2) * z + l / 2, (Y - (b[1] + b[3]) / 2) * z + ht / 2]; };
  let prevu = 0; const bientot = () => { if (!prevu) prevu = requestAnimationFrame(() => { prevu = 0; peindre(); }); };
  function peindre() {
    const ctx = canvas.getContext('2d'); ctx.setTransform(ratio, 0, 0, ratio, 0, 0); ctx.clearRect(0, 0, l, ht); ctx.imageSmoothingQuality = 'high';
    const cases = tracerSol(ctx, vers, z, sol, { fixe: false });
    const poses = debout.map((o) => ({ p: OBJETS[o.type]?.plat ? -99 : o.x - o.y, nom: nomDe(o), x: o.x + o.n / 2, y: o.y + o.n / 2 }));
    for (const q of [...poses, ...(nu ? [] : motifs(cases, sol))].sort((a, b) => a.p - b.p)) coller(ctx, vers, z, q.nom, q.x, q.y, bientot);
  }
  peindre();
  return canvas;
}

/* options : objets() rend la liste à dessiner, lexou l'image du personnage ou null, doux : mouvement réduit,
   surObjet(objet), surLexou(), surFantome(valide) appelés quand on touche ou déplace. */
export function creerScene(canvas, options) {
  const ctx = canvas.getContext('2d');
  const cam = { x: 0, y: 0, z: 1 }; let L = 0; let H = 0; let ratio = 1;
  let fantome = null; let choisi = null; let demande = 0; let vivant = true; let anim = null; let elan = null; let chute = null; let teintes = null;
  const centre = { dy: 0 }; // le milieu visible, entre le bandeau et les onglets
  const k = () => S * cam.z / R2;
  const versEcran = (x, y) => [(x + y - cam.x - cam.y) * k() + L / 2, (x - y - cam.x + cam.y) * k() / 2 + H / 2 + centre.dy];
  const versGrille = (X, Y) => { const a = (X - L / 2) / k(); const b = 2 * (Y - H / 2 - centre.dy) / k(); return [(a + b) / 2 + cam.x, (a - b) / 2 + cam.y]; };
  const borner = () => { const m = BORD - 2; cam.x = Math.max(-m, Math.min(m, cam.x)); cam.y = Math.max(-m, Math.min(m, cam.y)); cam.z = Math.max(ZOOM[0], Math.min(ZOOM[1], cam.z)); };
  const redessiner = () => { if (!demande && vivant) demande = requestAnimationFrame(() => { demande = 0; dessiner(); }); };

  const sprite = (nom, x, y, o = {}) => coller(ctx, versEcran, cam.z, nom, x, y, redessiner, { ...o, cadre: [L, H] });
  function losange(x, y, n, couleur, trait) {
    const p = [[x, y], [x + n, y], [x + n, y + n], [x, y + n]].map(([a, b]) => versEcran(a, b));
    ctx.beginPath(); p.forEach(([a, b], i) => (i ? ctx.lineTo(a, b) : ctx.moveTo(a, b))); ctx.closePath();
    if (couleur) { ctx.fillStyle = couleur; ctx.fill(); }
    if (trait) { ctx.strokeStyle = trait; ctx.lineWidth = 2; ctx.stroke(); }
  }
  const couleurs = () => { const c = getComputedStyle(canvas); return { fond: c.getPropertyValue('--jd-fond').trim() || '#121935', trait: c.getPropertyValue('--jd-trait').trim() || 'rgba(255,255,255,.08)', fort: c.getPropertyValue('--jd-trait-fort').trim() || 'rgba(255,255,255,.2)' }; };
  function dessiner() {
    if (!L) return;
    ctx.setTransform(ratio, 0, 0, ratio, 0, 0); ctx.imageSmoothingEnabled = true; ctx.imageSmoothingQuality = 'high';
    teintes ||= couleurs();
    ctx.fillStyle = teintes.fond; ctx.fillRect(0, 0, L, H);
    // Le quadrillage continue au-delà du terrain : on n'en voit jamais le bout.
    const coins = [versGrille(0, 0), versGrille(L, 0), versGrille(0, H + 60), versGrille(L, H + 60)];
    const x0 = Math.floor(Math.min(...coins.map((p) => p[0]))) - 1; const x1 = Math.ceil(Math.max(...coins.map((p) => p[0]))) + 1;
    const y0 = Math.floor(Math.min(...coins.map((p) => p[1]))) - 1; const y1 = Math.ceil(Math.max(...coins.map((p) => p[1]))) + 1;
    ctx.strokeStyle = fantome ? teintes.fort : teintes.trait; ctx.lineWidth = 1; ctx.beginPath();
    for (let x = x0; x <= x1 + 1; x++) { ctx.moveTo(...versEcran(x, y0)); ctx.lineTo(...versEcran(x, y1 + 1)); }
    for (let y = y0; y <= y1 + 1; y++) { ctx.moveTo(...versEcran(x0, y)); ctx.lineTo(...versEcran(x1 + 1, y)); }
    ctx.stroke();
    const objets = options.objets().filter((o) => !fantome || (!o.plan && (fantome.pinceau || o.id !== fantome.id)));
    const sol = carteDuSol(objets); let tombe = null;
    // Une case qu'on vient de poser descend : elle est tracée à part, le temps d'arriver.
    if (chute) for (const [k, v] of sol) if (v.id === chute.id) { const t = Math.min(1, (performance.now() - chute.t0) / 260); if (t < 1) { const [x, y] = k.split(',').map(Number); tombe = { x, y, biome: v.biome, h: (1 - t) ** 2 * 18 * cam.z }; sol.delete(k); redessiner(); } else chute = null; break; }
    const cases = tracerSol(ctx, versEcran, cam.z, sol, { garder: (x, y) => x >= x0 - 1 && x <= x1 && y >= y0 - 1 && y <= y1 + 1 });
    if (fantome) { ctx.strokeStyle = 'rgba(40, 52, 40, .16)'; ctx.lineWidth = 1; ctx.beginPath(); for (const c of cases) { ctx.moveTo(...versEcran(c.x, c.y)); ctx.lineTo(...versEcran(c.x + 1, c.y)); ctx.lineTo(...versEcran(c.x + 1, c.y + 1)); } ctx.stroke(); }
    if (tombe) { const v = (x, y) => { const q = versEcran(x, y); return [q[0], q[1] - tombe.h]; }; tracerSol(ctx, v, cam.z, new Map([[`${tombe.x},${tombe.y}`, { biome: tombe.biome }]]), { fixe: false }); }
    for (const o of objets) if (o.id === choisi) losange(o.x, o.y, o.n, 'rgba(242, 197, 92, .45)', '#F2C55C');
    for (const o of objets) if (OBJETS[o.type]?.plat) sprite(raccord(o, objets, sol), o.x + .5, o.y + .5);
    const la = options.lexou && !fantome ? options.lexou : null; // rien ne pousse sous les pattes de Lexou, ni juste derrière sa tête
    const aDessiner = [...motifs(la ? cases.filter((c) => !(c.x === la.x && c.y === la.y) && !(c.x === la.x - 1 && c.y === la.y + 1)) : cases, sol), ...objets.filter((o) => !o.sol && !OBJETS[o.type]?.plat).map((o) => ({ p: o.x - o.y, o }))];
    if (options.lexou && !fantome) { const l = options.lexou; aDessiner.push({ p: l.x - l.y + .1, lexou: l }); }
    aDessiner.sort((a, b) => a.p - b.p).forEach((a) => { if (a.nom) sprite(a.nom, a.x, a.y); else if (a.lexou) dessinerLexou(a.lexou); else if (OBJETS[a.o.type]?.raccord) sprite(raccord(a.o, objets, sol), a.o.x + .5, a.o.y + .5); else poserObjet(a.o); });
    if (fantome) dessinerFantome();
  }
  function dessinerFantome() {
    const f = fantome; const ok = valide(); const leve = f.pinceau ? 0 : 7 * cam.z;
    // Tenu au-dessus du vide, l'objet montre le sol qu'il apporterait.
    if (!f.pinceau && ok && !f.surTerrain) tracerSol(ctx, versEcran, cam.z, carteDuSol([{ ...f, sol: false }]), { fixe: false });
    losange(f.x, f.y, f.n, f.pinceau ? 'rgba(242, 197, 92, .22)' : ok ? 'rgba(94, 200, 140, .3)' : 'rgba(232, 88, 64, .5)', f.pinceau ? '#F2C55C' : ok ? '#5EC88C' : '#E85840');
    if (!f.pinceau) sprite(nomImage(f), f.x + f.n / 2, f.y + f.n / 2, { alpha: .94, leve });
  }
  function poserObjet(o) {
    let leve = 0; let echelle = 1;
    if (chute?.id === o.id) { const t = Math.min(1, (performance.now() - chute.t0) / 420); const e = 1 - (1 - t) ** 3; leve = (1 - e) * 46 * cam.z; echelle = t < .8 ? 1 : 1 + Math.sin((t - .8) / .2 * Math.PI) * .03; if (t < 1) redessiner(); else chute = null; }
    sprite(nomImage(o), o.x + o.n / 2, o.y + o.n / 2, { alpha: o.plan ? .8 : 1, leve, echelle });
  }
  const cadreLexou = (l) => { const [X, Y] = versEcran(l.x + .5, l.y + .5); const t = 92 * cam.z; return [X - t / 2, Y - t * .94, t]; };
  function dessinerLexou(l) {
    const im = l.image; if (!im.complete || !im.naturalWidth) { im.addEventListener('load', redessiner, { once: true }); return; }
    const [X, Y] = versEcran(l.x + .5, l.y + .5); const [a, b, t] = cadreLexou(l);
    ctx.fillStyle = 'rgba(40, 46, 60, .2)'; ctx.beginPath(); ctx.ellipse(X + 5 * cam.z, Y + 1, 21 * cam.z, 8 * cam.z, 0, 0, 7); ctx.fill();
    const prop = im.naturalWidth / im.naturalHeight; ctx.drawImage(im, a + t * (1 - Math.min(1, prop)) / 2, b, t * Math.min(1, prop), t / Math.max(1, prop));
  }

  // --- Toucher -------------------------------------------------------------------------------------------------------
  function sous(X, Y) {
    const l = [...options.objets()].sort((a, b) => (a.sol ? 1 : 0) - (b.sol ? 1 : 0) || (b.x - b.y + b.n * .01) - (a.x - a.y + a.n * .01));
    for (const o of l) {
      if (o.sol || OBJETS[o.type]?.raccord) continue;
      const nom = nomImage(o); const r = REPERES[nom]; if (!r) continue;
      const [cx, cy] = versEcran(o.x + o.n / 2, o.y + o.n / 2); const q = cam.z * S / 160;
      const a = (X - cx) / q + r[2]; const b = (Y - cy) / q + r[3];
      const m = masque(nom); if (m ? m.plein(Math.floor(a / 8), Math.floor(b / 8)) : a >= 0 && b >= 0 && a < r[0] && b < r[1]) return o;
    }
    // À défaut, la case touchée.
    const [gx, gy] = versGrille(X, Y);
    return l.find((o) => gx >= o.x && gy >= o.y && gx < o.x + o.n && gy < o.y + o.n) || null;
  }
  const doigts = new Map(); let geste = null;
  const point = (e) => { const r = canvas.getBoundingClientRect(); return [e.clientX - r.left, e.clientY - r.top]; };
  const surLeFantome = (X, Y) => {
    if (!fantome || fantome.pinceau) return false;
    const [cx, cy] = versEcran(fantome.x + fantome.n / 2, fantome.y + fantome.n / 2); const r = REPERES[nomImage(fantome)] || [160, 160, 80, 120]; const q = cam.z * S / 160;
    return X > cx - Math.max(50, r[2] * q + 12) && X < cx + Math.max(50, r[2] * q + 12) && Y > cy - r[3] * q - 24 && Y < cy + 44 * fantome.n * cam.z + 24;
  };
  function bougerFantome(X, Y) {
    const [gx, gy] = versGrille(X - geste.dx, Y - geste.dy); const x = Math.round(gx - fantome.n / 2); const y = Math.round(gy - fantome.n / 2);
    if (x !== fantome.x || y !== fantome.y) { situer(x, y); }
  }
  const valide = () => Boolean(fantome) && peutPoser(fantome.type, fantome.x, fantome.y, fantome.id, options.objets());
  // Déplace l'objet tenu ; l'écran du jardin choisit alors son biome selon ce qui l'entoure.
  function situer(x, y) { fantome.x = x; fantome.y = y; Object.assign(fantome, options.surPlace?.({ ...fantome }) || {}); options.surFantome?.(valide()); redessiner(); }
  canvas.addEventListener('pointerdown', (e) => {
    canvas.setPointerCapture?.(e.pointerId); const p = point(e); doigts.set(e.pointerId, p); anim = null; elan = null;
    if (doigts.size === 2) { const [a, b] = [...doigts.values()]; geste = { genre: 'pince', d: Math.hypot(a[0] - b[0], a[1] - b[1]), z: cam.z }; return; }
    if (surLeFantome(...p)) { const [cx, cy] = versEcran(fantome.x + fantome.n / 2, fantome.y + fantome.n / 2); geste = { genre: 'fantome', dx: p[0] - cx, dy: p[1] - cy, bouge: false }; return; }
    geste = { genre: 'terrain', p0: p, p, t: performance.now(), t0: performance.now(), vx: 0, vy: 0, bouge: false };
  });
  const glisser = (dx, dy) => { const a = dx / k(); const b = 2 * dy / k(); cam.x -= (a + b) / 2; cam.y -= (a - b) / 2; borner(); redessiner(); };
  canvas.addEventListener('pointermove', (e) => {
    if (!doigts.has(e.pointerId) || !geste) return;
    const p = point(e); doigts.set(e.pointerId, p);
    if (geste.genre === 'pince' && doigts.size >= 2) {
      const [a, b] = [...doigts.values()]; const d = Math.hypot(a[0] - b[0], a[1] - b[1]); zoomer(geste.z * d / Math.max(20, geste.d), (a[0] + b[0]) / 2, (a[1] + b[1]) / 2);
    } else if (geste.genre === 'fantome') { bougerFantome(...p); surBord(p); } else if (geste.genre === 'terrain') {
      if (!geste.bouge && Math.hypot(p[0] - geste.p0[0], p[1] - geste.p0[1]) > 7) { geste.bouge = true; options.surGlisse?.(true); }
      if (!geste.bouge) return;
      const t = performance.now(); const dt = Math.max(1, t - geste.t); const dx = p[0] - geste.p[0]; const dy = p[1] - geste.p[1];
      geste.vx = geste.vx * .6 + dx / dt * .4; geste.vy = geste.vy * .6 + dy / dt * .4; geste.p = p; geste.t = t; glisser(dx, dy);
    }
  });
  // Un objet tenu près du bord fait avancer le terrain.
  function surBord(p) {
    const pas = 7; const dx = p[0] < 34 ? pas : p[0] > L - 34 ? -pas : 0; const dy = p[1] < 90 ? pas : p[1] > H - 150 ? -pas : 0;
    geste.bord = dx || dy ? { dx, dy, p } : null;
    if (geste.bord && !geste.boucle) { geste.boucle = true; const suite = () => { if (geste?.genre !== 'fantome' || !geste.bord) { if (geste) geste.boucle = false; return; } glisser(geste.bord.dx, geste.bord.dy); bougerFantome(...geste.bord.p); requestAnimationFrame(suite); }; requestAnimationFrame(suite); }
  }
  const fin = (e) => {
    options.surGlisse?.(false);
    if (!doigts.has(e.pointerId)) return; const p = point(e); doigts.delete(e.pointerId); const g = geste;
    if (doigts.size) { const q = [...doigts.values()][0]; geste = { genre: 'terrain', p0: q, p: q, t: performance.now(), t0: 0, vx: 0, vy: 0, bouge: true }; return; }
    geste = null; if (!g || e.type === 'pointercancel') return;
    if (g.genre === 'terrain' && !g.bouge && performance.now() - g.t0 < 600) {
      if (fantome) { const [gx, gy] = versGrille(...p); situer(Math.round(gx - fantome.n / 2), Math.round(gy - fantome.n / 2)); if (fantome?.pinceau) options.surCase?.(fantome.x, fantome.y); return; }
      const l = options.lexou; if (l) { const [a, b, t] = cadreLexou(l); if (p[0] > a + t * .2 && p[0] < a + t * .8 && p[1] > b && p[1] < b + t) { options.surLexou?.(); return; } }
      const o = sous(...p); options.surObjet?.(o);
    } else if (g.genre === 'terrain' && g.bouge && !options.doux && performance.now() - g.t < 60) {
      elan = { vx: g.vx, vy: g.vy, t: performance.now() };
      const suite = () => { if (!elan || !vivant) return; const t = performance.now(); const dt = t - elan.t; elan.t = t; glisser(elan.vx * dt, elan.vy * dt); const f = .994 ** dt; elan.vx *= f; elan.vy *= f; if (Math.hypot(elan.vx, elan.vy) > .02) requestAnimationFrame(suite); else elan = null; };
      requestAnimationFrame(suite);
    }
  };
  canvas.addEventListener('pointerup', fin); canvas.addEventListener('pointercancel', fin);
  function zoomer(z, X = L / 2, Y = H / 2 + centre.dy) {
    const [gx, gy] = versGrille(X, Y); cam.z = z; borner(); const [hx, hy] = versGrille(X, Y); cam.x += gx - hx; cam.y += gy - hy; borner(); redessiner();
  }
  canvas.addEventListener('wheel', (e) => { e.preventDefault(); const p = point(e); if (e.ctrlKey || e.metaKey || !e.deltaX) zoomer(cam.z * Math.exp(-e.deltaY * (e.ctrlKey ? .01 : .0016)), ...p); else glisser(-e.deltaX, -e.deltaY); }, { passive: false });
  // Au clavier : les flèches déplacent l'objet tenu, sinon le terrain ; + et - changent le zoom.
  canvas.addEventListener('keydown', (e) => {
    const f = { ArrowUp: [-1, 1], ArrowDown: [1, -1], ArrowLeft: [-1, -1], ArrowRight: [1, 1] }[e.key];
    if (f) { e.preventDefault(); if (fantome) { const d = e.key === 'ArrowUp' ? [0, 1] : e.key === 'ArrowDown' ? [0, -1] : e.key === 'ArrowLeft' ? [-1, 0] : [1, 0]; situer(fantome.x + d[0], fantome.y + d[1]); viser(fantome.x + fantome.n / 2, fantome.y + fantome.n / 2, null, 0); } else glisser(...{ ArrowUp: [0, 60], ArrowDown: [0, -60], ArrowLeft: [60, 0], ArrowRight: [-60, 0] }[e.key]); } else if (e.key === '+' || e.key === '=') zoomer(cam.z * 1.2); else if (e.key === '-') zoomer(cam.z / 1.2); else if (e.key === 'Enter' || e.key === 'Escape') options.surTouche?.(e.key);
  });

  function viser(x, y, z = null, ms = 420) {
    anim = null; elan = null;
    if (options.doux || !ms) { cam.x = x; cam.y = y; if (z) cam.z = z; borner(); redessiner(); return; }
    const a = { ...cam }; const t0 = performance.now(); const moi = {}; anim = moi;
    const pas = () => { if (anim !== moi || !vivant) return; const t = Math.min(1, (performance.now() - t0) / ms); const e = 1 - (1 - t) ** 3; cam.x = a.x + (x - a.x) * e; cam.y = a.y + (y - a.y) * e; if (z) cam.z = a.z + (z - a.z) * e; borner(); redessiner(); if (t < 1) requestAnimationFrame(pas); else anim = null; };
    requestAnimationFrame(pas);
  }
  function mesurer() {
    const r = canvas.getBoundingClientRect(); const l = canvas.clientWidth || r.width; const ht = canvas.clientHeight || r.height; if (!l || !ht) return;
    L = l; H = ht; ratio = Math.min(2, window.devicePixelRatio || 1); canvas.width = Math.round(L * ratio); canvas.height = Math.round(H * ratio); dessiner();
  }
  const obs = 'ResizeObserver' in window ? new ResizeObserver(() => { if (!canvas.isConnected) { arreter(); return; } mesurer(); }) : null;
  obs?.observe(canvas);
  function arreter() { vivant = false; anim = null; elan = null; obs?.disconnect(); cancelAnimationFrame(demande); }

  return {
    redessiner, mesurer, arreter, viser, zoomer, versEcran,
    camera: () => ({ ...cam }), fixer: (c) => { Object.assign(cam, c); borner(); redessiner(); },
    // Le milieu visible remonte quand une barre couvre le bas de l'écran.
    decaler: (dy, ms = 0) => {
      const moi = {}; centre.qui = moi; const a = centre.dy; if (options.doux || !ms) { centre.dy = dy; redessiner(); return; }
      const t0 = performance.now(); const pas = () => { if (centre.qui !== moi || !vivant) return; const t = Math.min(1, (performance.now() - t0) / ms); centre.dy = a + (dy - a) * (1 - (1 - t) ** 3); redessiner(); if (t < 1) requestAnimationFrame(pas); };
      requestAnimationFrame(pas);
    },
    choisir: (id) => { choisi = id; redessiner(); },
    tenir: (f) => { fantome = f ? { ...f, n: cotes(f.type) } : null; options.surFantome?.(valide()); redessiner(); },
    retoucher: (c) => { if (fantome) { Object.assign(fantome, c); options.surFantome?.(valide()); redessiner(); } },
    situer, theme: () => { teintes = null; redessiner(); },
    tenu: () => (fantome ? { ...fantome } : null), valide,
    tomber: (id) => { if (!options.doux) chute = { id, t0: performance.now() }; redessiner(); },
    milieu: () => versGrille(L / 2, H / 2 + centre.dy),
  };
}
