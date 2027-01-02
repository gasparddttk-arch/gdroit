// Le dessin du jardin : un terrain vu de trois quarts sur un seul canvas, qu'on fait glisser et qu'on agrandit.
// Rien ne tourne en boucle : on redessine seulement quand quelque chose bouge.
import { REPERES } from './jardin-reperes.js';
import { biomes, biomeDe, hasard, bruit, peutPoser, cotes, BORD } from './jardin.js';

const S = 80; // pixels par unité de case au zoom 1 ; les images sont faites pour 160
const R2 = Math.SQRT2;
const ZOOM = [.42, 1.5];
const MARGE = 26; // cases peintes au-delà du bord, pour ne jamais voir la fin du sol
const FIN = 3; // points de couleur du sol par case
const DOSSIER = 'img/jardin/';

const COULEURS = { prairie: [183, 201, 155], sousbois: [145, 174, 139], neige: [232, 237, 245], garrigue: [214, 202, 158], rivage: [236, 220, 184], mer: [135, 190, 207] };
const DECORS = {
  prairie: ['d-touffe', 'd-touffe', 'd-fleurette', 'd-touffe', 'd-caillou'],
  sousbois: ['d-sapinet', 'd-fougere', 'd-fougere', 'd-champignon', 'd-souche', 'd-sapinet', 'd-touffe'],
  neige: ['d-sapinneige', 'd-congere', 'd-rocneige', 'd-congere', 'd-sapinneige'],
  garrigue: ['d-lavandine', 'd-seche', 'd-seche', 'd-lavandine', 'd-caillou'],
  rivage: ['d-oyat', 'd-galet', 'd-coquillage', 'd-oyat', 'd-galet'],
};
const DENSITE = { prairie: .1, sousbois: .2, neige: .14, garrigue: .17, rivage: .11, mer: 0 };

const images = new Map();
export function image(nom, pret) {
  let im = images.get(nom);
  if (!im) { im = new Image(); im.decoding = 'async'; im.src = `${DOSSIER}${nom}.webp`; images.set(nom, im); }
  if (pret && !im.complete) im.addEventListener('load', pret, { once: true });
  return im;
}
export const adresse = (nom) => `${DOSSIER}${nom}.webp`;

// Le sol : une petite image calculée une fois, étirée et adoucie par le navigateur.
let sol = null;
function peindreSol() {
  if (sol) return sol;
  const c = BORD + MARGE; const n = c * 2 * FIN; const d = new ImageData(n, n);
  for (let v = 0; v < n; v++) for (let u = 0; u < n; u++) {
    const x = -c + (u + .5) / FIN; const y = -c + (v + .5) / FIN; const w = biomes(x, y);
    const terre = 1 - w.mer; let r = 0; let g = 0; let b = 0;
    for (const k of ['prairie', 'neige', 'garrigue', 'sousbois', 'rivage']) { const q = w[k] * terre; r += COULEURS[k][0] * q; g += COULEURS[k][1] * q; b += COULEURS[k][2] * q; }
    const somme = (w.prairie + w.neige + w.garrigue + w.sousbois + w.rivage) * terre || 1;
    r = r / somme * (1 - w.mer) + COULEURS.mer[0] * w.mer; g = g / somme * (1 - w.mer) + COULEURS.mer[1] * w.mer; b = b / somme * (1 - w.mer) + COULEURS.mer[2] * w.mer;
    const t = bruit(x / 3.2, y / 3.2, 5) * 5 + bruit(x * 1.1, y * 1.1, 6) * 2.5;
    const ecume = w.mer > .12 && w.mer < .5 ? 26 * (1 - Math.abs(w.mer - .31) / .19) : 0;
    const p = (v * n + u) * 4; d.data[p] = r + t + ecume; d.data[p + 1] = g + t + ecume; d.data[p + 2] = b + t + ecume; d.data[p + 3] = 255;
  }
  sol = document.createElement('canvas'); sol.width = sol.height = n; sol.getContext('2d').putImageData(d, 0, 0);
  return sol;
}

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

export const nomImage = (o) => `${o.type}${o.plan ? '-plan' : o.or ? '-or' : ''}`;

/* options : objets() rend la liste à dessiner, lexou l'image du personnage ou null, doux : mouvement réduit,
   surObjet(objet), surLexou(), surFantome(valide) appelés quand on touche ou déplace. */
export function creerScene(canvas, options) {
  const ctx = canvas.getContext('2d');
  const cam = { x: 0, y: 0, z: 1 }; let L = 0; let H = 0; let ratio = 1;
  let fantome = null; let choisi = null; let demande = 0; let vivant = true; let anim = null; let elan = null; let chute = null;
  const centre = { dy: 0 }; // le milieu visible, entre le bandeau et les onglets
  const k = () => S * cam.z / R2;
  const versEcran = (x, y) => [(x + y - cam.x - cam.y) * k() + L / 2, (x - y - cam.x + cam.y) * k() / 2 + H / 2 + centre.dy];
  const versGrille = (X, Y) => { const a = (X - L / 2) / k(); const b = 2 * (Y - H / 2 - centre.dy) / k(); return [(a + b) / 2 + cam.x, (a - b) / 2 + cam.y]; };
  const borner = () => { const m = BORD - 2; cam.x = Math.max(-m, Math.min(m, cam.x)); cam.y = Math.max(-m, Math.min(m, cam.y)); cam.z = Math.max(ZOOM[0], Math.min(ZOOM[1], cam.z)); };
  const redessiner = () => { if (!demande && vivant) demande = requestAnimationFrame(() => { demande = 0; dessiner(); }); };

  function sprite(nom, x, y, { alpha = 1, leve = 0, echelle = 1 } = {}) {
    const r = REPERES[nom]; if (!r) return;
    const im = image(nom, redessiner); if (!im.complete || !im.naturalWidth) return;
    const [X, Y] = versEcran(x, y); const q = cam.z * S / 160 * echelle;
    if (X + r[0] * q < -40 || X - r[2] * q > L + 40 || Y + r[1] * q < -40 || Y - r[3] * q > H + 40) return;
    ctx.globalAlpha = alpha; ctx.drawImage(im, X - r[2] * q, Y - r[3] * q - leve, r[0] * q, r[1] * q); ctx.globalAlpha = 1;
  }
  function losange(x, y, n, couleur, trait) {
    const p = [[x, y], [x + n, y], [x + n, y + n], [x, y + n]].map(([a, b]) => versEcran(a, b));
    ctx.beginPath(); p.forEach(([a, b], i) => (i ? ctx.lineTo(a, b) : ctx.moveTo(a, b))); ctx.closePath();
    if (couleur) { ctx.fillStyle = couleur; ctx.fill(); }
    if (trait) { ctx.strokeStyle = trait; ctx.lineWidth = 2; ctx.stroke(); }
  }
  function dessiner() {
    if (!L) return;
    ctx.setTransform(ratio, 0, 0, ratio, 0, 0); ctx.imageSmoothingEnabled = true; ctx.imageSmoothingQuality = 'high';
    // Le sol
    const c = BORD + MARGE; const q = k() / FIN; const [ox, oy] = versEcran(-c, -c);
    ctx.save(); ctx.transform(q, q / 2, q, -q / 2, ox, oy); ctx.drawImage(peindreSol(), 0, 0); ctx.restore();
    // Les cases visibles
    const coins = [versGrille(0, 0), versGrille(L, 0), versGrille(0, H + 60), versGrille(L, H + 60)];
    const x0 = Math.max(-c, Math.floor(Math.min(...coins.map((p) => p[0]))) - 1); const x1 = Math.min(c - 1, Math.ceil(Math.max(...coins.map((p) => p[0]))) + 1);
    const y0 = Math.max(-c, Math.floor(Math.min(...coins.map((p) => p[1]))) - 1); const y1 = Math.min(c - 1, Math.ceil(Math.max(...coins.map((p) => p[1]))) + 1);
    const visible = (x, y) => { const [X, Y] = versEcran(x + .5, y + .5); return X > -90 && X < L + 90 && Y > -60 && Y < H + 110; };
    // Le quadrillage : des croisillons discrets, et de vraies cases quand on place un objet
    if (fantome) {
      ctx.strokeStyle = 'rgba(40, 52, 30, .2)'; ctx.lineWidth = 1; ctx.beginPath();
      for (let x = Math.max(-BORD, x0); x <= Math.min(BORD, x1 + 1); x++) { const a = versEcran(x, Math.max(-BORD, y0)); const b = versEcran(x, Math.min(BORD, y1 + 1)); ctx.moveTo(...a); ctx.lineTo(...b); }
      for (let y = Math.max(-BORD, y0); y <= Math.min(BORD, y1 + 1); y++) { const a = versEcran(Math.max(-BORD, x0), y); const b = versEcran(Math.min(BORD, x1 + 1), y); ctx.moveTo(...a); ctx.lineTo(...b); }
      ctx.stroke();
    } else if (cam.z > .6) {
      ctx.fillStyle = 'rgba(50, 62, 40, .16)'; const d = 1.5 * Math.min(1, cam.z);
      for (let x = Math.max(-BORD, x0); x <= Math.min(BORD, x1); x++) for (let y = Math.max(-BORD, y0); y <= Math.min(BORD, y1); y++) {
        if (!visible(x, y)) continue;
        const [X, Y] = versEcran(x, y); ctx.beginPath(); ctx.ellipse(X, Y, d * 1.5, d * .8, 0, 0, 7); ctx.fill();
      }
    }
    const objets = options.objets(); const aDessiner = []; const prises = new Set();
    for (const o of objets) {
      if (fantome && (o.id === fantome.id || o.plan)) continue;
      for (let i = 0; i < o.n; i++) for (let j = 0; j < o.n; j++) prises.add(`${o.x + i},${o.y + j}`);
      aDessiner.push({ p: o.x - o.y, plat: o.plat, o });
    }
    for (const d of [true, false]) for (const a of aDessiner) if (a.plat === d && d) poserObjet(a.o);
    // Ce qui pousse tout seul, caché là où quelque chose est posé
    for (let x = x0; x <= x1; x++) for (let y = y0; y <= y1; y++) {
      const h1 = hasard(x, y, 3); if (h1 > .2 || prises.has(`${x},${y}`) || !visible(x, y)) continue;
      if (Math.abs(x) + Math.abs(y) < 2) continue;
      const b = biomeDe(x + .5, y + .5); if (h1 > DENSITE[b]) continue;
      const l = DECORS[b]; if (!l) continue;
      const nom = l[Math.floor(hasard(x, y, 4) * l.length)];
      aDessiner.push({ p: x - y, plat: false, decor: nom, x: x + .5 + (hasard(x, y, 8) - .5) * .45, y: y + .5 + (hasard(x, y, 9) - .5) * .45, e: .8 + hasard(x, y, 10) * .35 });
    }
    if (options.lexou) { const l = options.lexou; aDessiner.push({ p: l.x - l.y, plat: false, lexou: l }); }
    aDessiner.filter((a) => !a.plat).sort((a, b) => a.p - b.p).forEach((a) => {
      if (a.decor) sprite(a.decor, a.x, a.y, { echelle: a.e });
      else if (a.lexou) dessinerLexou(a.lexou);
      else poserObjet(a.o);
    });
    if (fantome) {
      const ok = peutPoser(fantome.type, fantome.x, fantome.y, fantome.id, objets.filter((o) => !o.plan));
      losange(fantome.x, fantome.y, fantome.n, ok ? 'rgba(94, 200, 140, .45)' : 'rgba(232, 88, 64, .45)', ok ? '#2E9C67' : '#C8452B');
      sprite(nomImage(fantome), fantome.x + fantome.n / 2, fantome.y + fantome.n / 2, { alpha: .92, leve: 7 * cam.z });
    }
    options.surDessin?.({ cam, versEcran });
  }
  function poserObjet(o) {
    if (o.id === choisi) losange(o.x, o.y, o.n, 'rgba(242, 197, 92, .5)', '#D9A63A');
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
    const l = [...options.objets()].sort((a, b) => (b.plat ? 0 : 1) - (a.plat ? 0 : 1) || (b.x - b.y + b.n * .01) - (a.x - a.y + a.n * .01));
    for (const o of l) {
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
    if (!fantome) return false;
    const [cx, cy] = versEcran(fantome.x + fantome.n / 2, fantome.y + fantome.n / 2); const r = REPERES[nomImage(fantome)] || [160, 160, 80, 120]; const q = cam.z * S / 160;
    return X > cx - Math.max(50, r[2] * q + 12) && X < cx + Math.max(50, r[2] * q + 12) && Y > cy - r[3] * q - 24 && Y < cy + 44 * fantome.n * cam.z + 24;
  };
  function bougerFantome(X, Y) {
    const [gx, gy] = versGrille(X - geste.dx, Y - geste.dy); const x = Math.round(gx - fantome.n / 2); const y = Math.round(gy - fantome.n / 2);
    if (x !== fantome.x || y !== fantome.y) { fantome.x = x; fantome.y = y; options.surFantome?.(valide()); redessiner(); }
  }
  const valide = () => Boolean(fantome) && peutPoser(fantome.type, fantome.x, fantome.y, fantome.id, options.objets().filter((o) => !o.plan));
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
      if (fantome) { const [gx, gy] = versGrille(...p); fantome.x = Math.round(gx - fantome.n / 2); fantome.y = Math.round(gy - fantome.n / 2); options.surFantome?.(valide()); redessiner(); return; }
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
    if (f) { e.preventDefault(); if (fantome) { const d = e.key === 'ArrowUp' ? [0, 1] : e.key === 'ArrowDown' ? [0, -1] : e.key === 'ArrowLeft' ? [-1, 0] : [1, 0]; fantome.x += d[0]; fantome.y += d[1]; options.surFantome?.(valide()); viser(fantome.x + fantome.n / 2, fantome.y + fantome.n / 2, null, 0); } else glisser(...{ ArrowUp: [0, 60], ArrowDown: [0, -60], ArrowLeft: [60, 0], ArrowRight: [-60, 0] }[e.key]); } else if (e.key === '+' || e.key === '=') zoomer(cam.z * 1.2); else if (e.key === '-') zoomer(cam.z / 1.2); else if (e.key === 'Enter' || e.key === 'Escape') options.surTouche?.(e.key);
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
    decaler: (dy) => { centre.dy = dy; redessiner(); },
    choisir: (id) => { choisi = id; redessiner(); },
    tenir: (f) => { fantome = f ? { ...f, n: cotes(f.type) } : null; options.surFantome?.(valide()); redessiner(); },
    tenu: () => (fantome ? { ...fantome } : null), valide,
    tomber: (id) => { if (!options.doux) chute = { id, t0: performance.now() }; redessiner(); },
    milieu: () => versGrille(L / 2, H / 2 + centre.dy),
  };
}
