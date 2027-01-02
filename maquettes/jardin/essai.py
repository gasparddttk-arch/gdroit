# Copie d'essai de l'appli pour Gaspard : même code, sans compte, sans suivi, sans réseau. Jamais publiée sur gdroit.eu.
import json, os, re, shutil, subprocess
S = '/home/claude/wt/docs'; D = '/home/claude/essai/page'
if os.path.exists(D): shutil.rmtree(D)
garde = {'robe-feu', 'victoire', 'lecture', 'robe-gratte'}
def filtre(d, noms):
    r = os.path.relpath(d, S)
    if r == 'img/lexou': return [n for n in noms if re.sub(r'-\d+\.webp$', '', n) not in garde]
    if r == '.': return [n for n in noms if n in ('sw.js', 'CNAME', 'manifest.webmanifest', 'icons') or n.endswith('.html') and n != 'index.html' or n == '.nojekyll']
    return []
shutil.copytree(S, D, ignore=filtre)
def ed(f, l):
    p = f'{D}/{f}'; s = open(p).read()
    for a, b in l:
        assert a in s, (f, a[:80]); s = s.replace(a, b, 1)
    open(p, 'w').write(s)
open(f'{D}/js/config.js', 'w').write('export const CLE_PUBLIQUE_VAPID = "";\nexport const SUPABASE_URL = "";\nexport const SUPABASE_CLE = "";\n')
ed('js/suivi.js', [('export function noter(t, d = {}) {', 'export function noter(t, d = {}) {\n  return;')])
ed('js/main.js', [('const estVisiteur = () => {', 'const estVisiteur = () => {\n  return false;'), ('async function enregistrerServiceWorker() {', 'async function enregistrerServiceWorker() {\n  return;'), ('if (modeTest()) window.__app = ', 'window.__app = ')])
m = open(f'{D}/js/main.js').read(); m2 = re.sub(r'(function \w*[Aa]nnonce\w*Hebdo\w*\([^)]*\) \{|function fenetreHebdo\([^)]*\) \{)', lambda q: q[0] + '\n  return;', m); print('hebdo coupé :', m != m2); open(f'{D}/js/main.js', 'w').write(m2)
s = open(f'{D}/js/notif.js').read(); s2 = re.sub(r'export (const estInstallee = [^;]*;|function estInstallee\(\) \{)', lambda m: 'export const estInstallee = () => true;' if 'const' in m[1] else 'export function estInstallee() { return true;', s); assert s != s2; open(f'{D}/js/notif.js', 'w').write(s2)
ed('js/state.js', [("if (!brut) brut = await lireSecours();", "if (!brut) brut = await lireSecours();\n  if (!brut) brut = window.__DEPART || null;")])
ed('js/ecran-jardin.js', [('if (!o.connecte()) {', 'if (false) {'), ("amis = (await o.mesAmis()).filter((a) => a.lien === 'ami');", 'amis = window.__AMIS;')])
# L'état de départ : un étudiant de L2 qui a gagné cinq chambres et avance dans la troisième.
js = '''
import fs from 'fs'; import * as J from '/home/claude/wt/app/js/jardin.js'; import { etat, jour } from '/home/claude/wt/app/js/state.js';
const c = JSON.parse(fs.readFileSync('/home/claude/wt/docs/content.json')); const j = jour(); const arrets = {};
for (const z of [1, 2, 4, 5, 7]) c.arrets.filter((a) => a.zones.includes(z)).forEach((a, i) => { arrets[a.id] = { b: 3 + (i % 3 === 0 ? 1 : 0), d: j + 3 + i % 5, ok: 4, ko: 0, c: {} }; });
c.arrets.filter((a) => a.zones.includes(3)).slice(0, 8).forEach((a, i) => { arrets[a.id] ||= { b: 2 + i % 2, d: j + 2, ok: 3, ko: 1, c: {} }; });
const depart = { v: 1, m: 2, annee: 'L2', equipe: 1, adminEquipe: 1, equipeChoisie: true, matiere: 'admin', jetons: 160, xp: 940, decouverteFaite: true, decouverte: 2, arrets, zones: { ouvertes: [1, 2, 3, 4, 5, 6, 7, 8], gagnees: [1, 2, 4, 5, 7], parfaites: [2, 4] }, serie: { n: 4, dernier: j - 1, record: 9 }, stats: { seances: 31, parfaites: 6, comboMax: 9 }, jours: { [j - 1]: 1, [j - 2]: 1, [j - 3]: 1, [j - 4]: 1 }, oblig: { xp: 120, zones: { ouvertes: [1, 2, 3], gagnees: [1], parfaites: [] } } };
const ami = (id, pseudo, l, or) => { etat.jardin = { inv: {}, pose: Object.fromEntries(l.map((q, i) => [or.includes(i) ? `admin.1.${i + 1}` : `x${i}`, q])), gagnes: Object.fromEntries(or.map((i) => [`admin.1.${i + 1}`, 2])), achats: { jour: 0, types: [] } }; return { id, pseudo, lien: 'ami', resume: J.coderJardin() }; };
const ligne = (x, y, n, dx, dy) => Array.from({ length: n }, (_, k) => ['allee', x + k * dx, y + k * dy]);
const amis = [
  ami('e1', 'Camille', [['fontaine', 0, 0], ['kiosque', 3, 1], ['portail', -1, -4], ['bac', 0, 4], ['wagonnet', -4, 0], ['chene', -4, 4], ['tilleul', 3, 4], ['tilleul', 4, -2], ['reverbere', 2, -2], ['reverbere', -1, 2], ['banc', 2, 3], ['rosiers', -2, -1], ['buis', 1, -2], ['morris', 4, 4], ['niche', -2, 3], ...ligne(0, -2, 2, 0, 1), ...ligne(2, 0, 2, 0, 1), ...ligne(0, 2, 2, 0, 1), ...ligne(-2, 0, 2, 0, 1)], [1, 3]),
  ami('e2', 'Inès', [['mare', -1, 9], ['cheval', 2, 7], ['arche', -5, 9], ['bonhomme', 1, 10], ['bonhomme', -2, 8], ['pin', -3, 11], ['pin', 0, 7], ['pin', 3, 10], ['reverbere', 1, 8], ['banc', -2, 10], ...ligne(1, 7, 1, 1, 0)], [2]),
  ami('e3', 'Noé', [['parasol', 7, 2], ['parasol', 8, 1], ['dirigeable', 6, 4], ['urne', 4, 1], ['lavande', 5, 4]], []),
];
console.log(JSON.stringify({ depart, amis }));
'''
open('/home/claude/essai/etat.mjs', 'w').write(js)
o = json.loads(subprocess.run(['node', '/home/claude/essai/etat.mjs'], capture_output=True, text=True, check=True).stdout.strip().splitlines()[-1])
open(f'{D}/js/essai-depart.js', 'w').write('window.__DEPART = ' + json.dumps(json.dumps(o['depart']), ensure_ascii=False) + ';\nwindow.__AMIS = ' + json.dumps(o['amis'], ensure_ascii=False) + ';\n')
open(f'{D}/js/essai.js', 'w').write('''// Les commandes de la copie d'essai. Elles n'existent pas dans l'appli.
import { etat, sauver, sauverMaintenant, jour, fixerDecalage } from './state.js';
import { h, toast } from './ui.js';
let decalage = 0;
const A = () => window.__app;
function remettre(depart) { Object.keys(etat).forEach((k) => delete etat[k]); Object.assign(etat, structuredClone(depart)); sauver(); sauverMaintenant(); location.reload(); }
const vierge = () => { const d = JSON.parse(window.__DEPART); return { ...d, jetons: 30, xp: 0, arrets: {}, zones: { ouvertes: [1, 2], gagnees: [], parfaites: [] }, serie: { n: 0, dernier: null, record: 0 }, stats: { seances: 1 }, jours: {}, oblig: { xp: 0, zones: { ouvertes: [1, 2], gagnees: [], parfaites: [] } } }; };
function gagner() {
  const z = A().ix.zones.find((x) => !x.travaux && !x.bonus && !(etat.matiere === 'admin' ? etat : etat[etat.matiere]).zones.gagnees.includes(x.id));
  if (!z) return toast('Toutes les audiences de cette matière sont gagnées.');
  document.getElementById('onglets').hidden = true;
  A().resultats({ type: 'boss', zone: z.id, vies: 3, titre: z.titre, rounds: [1, 2, 3, 4, 5, 6], touches: new Map(), scores: [1, 1, 1, 1, 1, 1], parfaites: 6, xp: 80, jetons: 12, comboMax: 5, montees: 2, debut: Date.now() - 2e5, partsAvant: {} }, true);
}
function ouvrir() {
  const action = (txt, f) => h('button', { class: 'bouton-fantome', onClick: () => { voile.remove(); f(); } }, txt);
  const voile = h('div', { class: 'voile', onClick: (e) => { if (e.target === voile) voile.remove(); } }, h('div', { class: 'boite', role: 'dialog', 'aria-label': 'Essai' },
    h('h2', { style: 'font-size:26px;font-weight:400' }, 'Copie d’essai'), h('p', { class: 'aide-claire' }, 'Rien ici ne touche ton compte ni gdroit.eu. Les trois amis sont inventés.'),
    h('div', { class: 'boite-actions' }, action('Gagner l’audience suivante', gagner), action('Passer au lendemain', () => { fixerDecalage(++decalage); A().aller('boutique'); toast('Nouveau jour, nouvelle boutique.'); }), action('Recevoir 100 jetons', () => { etat.jetons += 100; sauver(); A().aller('boutique'); }), action('Repartir comme un nouvel inscrit', () => remettre(vierge())), action('Revenir au départ de l’essai', () => remettre(JSON.parse(window.__DEPART))),
      h('button', { class: 'bouton-lien', onClick: () => voile.remove() }, 'Fermer'))));
  document.body.append(voile);
}
document.body.append(h('button', { id: 'essai', onClick: ouvrir }, 'Essai'));
''')
ed('index.html', [(re.search(r'  <meta http-equiv="Content-Security-Policy"[^\n]*\n', open(f'{D}/index.html').read())[0], ''), ('<title>Gdroit</title>', '<title>Gdroit, essai du jardin</title>\n  <meta name="claude:search" content="Copie d’essai de Gdroit, l’appli de révision du droit, avec le jardin et la séance partiels. On y gagne des monuments tirés des arrêts, on achète des objets en jetons, on les place sur un terrain à cinq biomes. Jeu de gestion façon jardin isométrique.">'),
  (re.search(r'  <link rel="manifest"[^\n]*\n', open(f'{D}/index.html').read())[0], ''), (re.search(r'  <link rel="apple-touch-icon"[^\n]*\n', open(f'{D}/index.html').read())[0], ''), (re.search(r'  <link rel="icon"[^\n]*\n', open(f'{D}/index.html').read())[0], ''),
  ('  <script type="module" src="js/main.js"></script>', '  <style>#essai{position:fixed;z-index:30;left:12px;top:calc(58px + env(safe-area-inset-top,0px));min-height:36px;padding:0 14px;border-radius:18px;font:700 14px/36px var(--ui);color:#fff;background:#C8452B;box-shadow:0 4px 12px rgba(0,0,0,.3)}body:has(.scene) #essai,body.jd-pose #essai,body:has(.voile) #essai{display:none}body:not(:has(.page-jardin)) #essai{top:auto;bottom:calc(92px + env(safe-area-inset-bottom,0px))}</style>\n  <script src="js/essai-depart.js"></script>\n  <script type="module" src="js/main.js"></script>\n  <script type="module" src="js/essai.js"></script>')])
n = sum(len(f) for _, _, f in os.walk(D)); t = sum(os.path.getsize(os.path.join(a, x)) for a, _, f in os.walk(D) for x in f); print(n, 'fichiers', t // 1048576, 'Mo')
r = subprocess.run(['grep', '-rnoE', 'sb_(publishable|secret)[A-Za-z_0-9]*|eyJ[A-Za-z0-9_-]{20,}', D], capture_output=True, text=True).stdout; print('clés trouvées :', r.count('\n'))
# Les images du jardin et de Lexou voyagent dans un seul fichier : moins de pièces à publier.
import base64
pack = {}
for d in ('img/jardin', 'img/chouette'):
    for f in sorted(os.listdir(f'{D}/{d}')): pack[f'{d}/{f}'] = 'data:image/webp;base64,' + base64.b64encode(open(f'{D}/{d}/{f}', 'rb').read()).decode()
    shutil.rmtree(f'{D}/{d}')
open(f'{D}/js/essai-images.js', 'w').write('window.__IMG = ' + json.dumps(pack) + ''';
(() => { const P = window.__IMG; const d = Object.getOwnPropertyDescriptor(HTMLImageElement.prototype, 'src'); const poser = Element.prototype.setAttribute;
  Object.defineProperty(HTMLImageElement.prototype, 'src', { configurable: true, get: d.get, set(v) { d.set.call(this, P[v] || v); } });
  HTMLImageElement.prototype.setAttribute = function (n, v) { return poser.call(this, n, n === 'src' ? P[v] || v : v); }; })();
''')
ed('index.html', [('  <script src="js/essai-depart.js"></script>', '  <script src="js/essai-images.js"></script>\n  <script src="js/essai-depart.js"></script>')])
for f in ('test-veille.webmanifest',):
    if os.path.exists(f'{D}/{f}'): os.remove(f'{D}/{f}')
print(sum(len(f) for _, _, f in os.walk(D)), 'fichiers au final', os.path.getsize(f'{D}/js/essai-images.js') // 1024, 'Ko d’images')
