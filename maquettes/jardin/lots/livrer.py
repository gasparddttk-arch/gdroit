# Convertit les rendus en webp pour l'appli et écrit app/js/jardin-reperes.js (largeur, hauteur, ancrage x, y) : python3 livrer.py <dossier de l'appli>
import json, math, os, shutil, sys
from PIL import Image, ImageDraw
ici = os.path.dirname(os.path.abspath(__file__)); app = sys.argv[1]; out = f'{app}/app/img/jardin'
A = ici + '/rendus/'; RA = json.load(open(A + 'reperes.json'))
BIOMES = {'prairie': ('#B4DD84', '#7FA650', '#5F8540', '2'), 'sousbois': ('#7DB36F', '#5B8450', '#42683C', '3'), 'neige': ('#EDF2FC', '#BFCBE0', '#98A7C6', '6'), 'garrigue': ('#F4D795', '#B9A05E', '#927B45', '1'), 'rivage': ('#FCEBB6', '#D3BA80', '#AE9562', '3'), 'mer': ('#79CDEB', '#4AA3BC', '#327F98', '7')}
PETITS = 'tilleul rosiers buis banc niche reverbere morris vipere pin sapins sapinsneige champignons lavande cypres olivier bonhomme barque palmier parasol dirigeable rocher bouee voilier igloo chene fontaine mare ile moulin phare cabane'.split()
MON = 'wagonnet paravent avion kiosque voiture barbier bac portail canal pioche cheval photo chevalet pompe lettres code liberte urne justice arche colonne horloge stele'.split()
src = {}
for b in BIOMES:
    for k in '12345678abc': src[f'{b}-{k}'] = (A, RA, f'{b}_{k}')
for t in ('ruisseau', 'allee', 'cloture', 'haie', 'muret'):
    for k in range(16): src[f'{t}-{k}'] = (A, RA, f'{t}-{k}')
for k in 'xy': src[f'pont-{k}'] = (A, RA, f'pont-{k}')
for n in PETITS: src[n] = (A, RA, n)
for n in MON:
    for s in ('', '-or', '-plan'): src[n + s] = (A, RA, f'm_{n}{s}')
manque = [n for n, (d, r, k) in src.items() if k not in r]; print('absents :', manque) if manque else None
if os.path.exists(out): shutil.rmtree(out)
os.makedirs(out); l, total = [], 0
def livrer(n, im, ax, ay, q=80):
    global total
    f = f'{out}/{n}.webp'; im.save(f, quality=q, method=6, alpha_quality=85); total += os.path.getsize(f); l.append(f"  '{n}': [{im.width}, {im.height}, {round(ax, 1)}, {round(ay, 1)}],")
for n, (d, r, k) in src.items():
    if k in r: livrer(n, Image.open(f'{d}{k}.png').convert('RGBA'), r[k]['ax'], r[k]['ay'], 70 if n.endswith('-plan') else 78)
# Une pastille par biome, pour choisir le sol : une case entière, avec son bloc.
for b, (c, g, dr, k) in BIOMES.items():
    K = 160 / math.sqrt(2) * .8; W, H = 190, 170; im = Image.new('RGBA', (W * 3, H * 3)); dd = ImageDraw.Draw(im); E = lambda x, y: (((x + y) * K + W / 2) * 3, ((x - y) * K / 2 + 105) * 3)
    a, b1, c1, e = E(-.5, -.5), E(.5, -.5), E(.5, .5), E(-.5, .5); ep = 22 * 3
    dd.polygon([a, b1, (b1[0], b1[1] + ep), (a[0], a[1] + ep)], fill=g); dd.polygon([b1, c1, (c1[0], c1[1] + ep), (b1[0], b1[1] + ep)], fill=dr); dd.polygon([a, b1, c1, e], fill=c); im = im.resize((W, H), Image.LANCZOS)
    r = RA[f'{b}_{k}']; s = Image.open(f'{A}{b}_{k}.png').convert('RGBA'); z = .8; s = s.resize((round(s.width * z), round(s.height * z)), Image.LANCZOS); im.alpha_composite(s, (max(0, round(W / 2 - r['ax'] * z)), max(0, round(105 - r['ay'] * z))))
    bb = im.getbbox(); im = im.crop(bb); livrer(f'sol-{b}', im, W / 2 - bb[0], 105 - bb[1])
open(f'{app}/app/js/jardin-reperes.js', 'w').write("// Produit par maquettes/jardin/livrer.py : largeur, hauteur et point posé au sol de chaque image, à 160 pixels par case.\nexport const REPERES = {\n" + '\n'.join(sorted(l)) + '\n};\n')
print(len(l), 'images', total // 1024, 'Ko')
