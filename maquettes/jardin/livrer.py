# Convertit les rendus en webp pour l'appli et écrit app/js/jardin-reperes.js (largeur, hauteur, ancrage x, y).
import json, os, sys
from PIL import Image
ici = os.path.dirname(os.path.abspath(__file__)); app = sys.argv[1]
rep = json.load(open(f'{ici}/rendus/reperes.json')); out = f'{app}/app/img/jardin'; os.makedirs(out, exist_ok=True)
garde = [k for k in rep if k.startswith('m_') or k.startswith('d_') or k in 'vipere niche fontaine banc tilleul rosiers buis allee reverbere lavande pin parasol bonhomme mare morris dirigeable chene'.split()]
l, total = [], 0
for k in garde:
    n = k.replace('m_', '', 1) if k.startswith('m_') else k.replace('_', '-')
    im = Image.open(f'{ici}/rendus/{k}.png').convert('RGBA'); f = f'{out}/{n}.webp'; im.save(f, quality=80 if 'plan' not in k else 70, method=6, alpha_quality=85); total += os.path.getsize(f)
    r = rep[k]; l.append(f"  '{n}': [{r['l']}, {r['h']}, {r['ax']}, {r['ay']}],")
open(f'{app}/app/js/jardin-reperes.js', 'w').write("// Produit par maquettes/jardin/livrer.py : largeur, hauteur et point posé au sol de chaque image, à 160 pixels par case.\nexport const REPERES = {\n" + '\n'.join(sorted(l)) + '\n};\n')
print(len(l), 'images', total // 1024, 'Ko')
