# Rend les fonctions d'un lot : python3 rendre_lot.py jardin_t1 [noms...] -- en parallèle, une image par fonction.
import sys, os, json, ast, importlib, subprocess
from concurrent.futures import ThreadPoolExecutor
ICI = os.path.dirname(os.path.abspath(__file__)); SORTIE = ICI + '/rendus'; os.makedirs(SORTIE, exist_ok=True)
PERMIS = {'bpy', 'bmesh', 'math', 'random', 'mathutils', 'outils', 'itertools', 'functools', 'collections', 'colorsys', 'jardin_t1'}
GRANDS = 'moulin phare cabane igloo chene fontaine mare ile'.split()
DIRS = ['x+', 'y+', 'x-', 'y-']
def controler(f):
    t = ast.parse(open(f).read())
    for n in ast.walk(t):
        if isinstance(n, ast.Import): m = [a.name.split('.')[0] for a in n.names]
        elif isinstance(n, ast.ImportFrom): m = [(n.module or '').split('.')[0]]
        else: m = []
        if set(m) - PERMIS: raise SystemExit(f'import refusé : {m}')
        if isinstance(n, ast.Call) and ast.unparse(n.func) in ('open', 'exec', 'eval', 'compile', '__import__', 'getattr', 'setattr') and ast.unparse(n.func) not in ('getattr', 'setattr'): raise SystemExit('appel refusé : ' + ast.unparse(n.func))
        if isinstance(n, ast.Attribute) and ast.unparse(n).startswith(('bpy.ops.wm', 'bpy.app', 'bpy.utils', 'bpy.types')): raise SystemExit('accès refusé : ' + ast.unparse(n))
    return [n.name for n in t.body if isinstance(n, ast.FunctionDef) and not n.name.startswith('_')]
RACCORDS = ('haie', 'cloture', 'muret', 'ruisseau', 'allee')
def decouper(fic, r, cotes):
    """Coupe l'image au bord exact de la case : un second rendu donne la position de chaque point, on efface ce qui dépasse des côtés raccordés."""
    import bpy, numpy as np; from PIL import Image; from bpy_extras.object_utils import world_to_camera_view; from mathutils import Vector
    sc = bpy.context.scene; m = bpy.data.materials.new('pos'); m.use_nodes = True; t = m.node_tree; t.nodes.clear(); N = t.nodes.new; L = t.links.new
    g = N('ShaderNodeNewGeometry'); a = N('ShaderNodeVectorMath'); a.operation = 'ADD'; a.inputs[1].default_value = (.8, .8, .8); b = N('ShaderNodeVectorMath'); b.operation = 'SCALE'; b.inputs[3].default_value = 1 / 1.6; e = N('ShaderNodeEmission'); o = N('ShaderNodeOutputMaterial')
    L(g.outputs['Position'], a.inputs[0]); L(a.outputs[0], b.inputs[0]); L(b.outputs[0], e.inputs[0]); L(e.outputs[0], o.inputs[0])
    for q in sc.objects:
        if q.type == 'MESH':
            q.is_shadow_catcher = False; q.data.materials.clear(); q.data.materials.append(m)
            for f in q.data.polygons: f.material_index = 0
        elif q.type == 'LIGHT': q.hide_render = True
    sc.render.use_freestyle = False; sc.cycles.samples = 1; sc.cycles.use_denoising = False; sc.view_settings.view_transform = 'Raw'; sc.cycles.pixel_filter_type = 'BOX' if 'BOX' in sc.cycles.bl_rna.properties['pixel_filter_type'].enum_items else 'BLACKMAN_HARRIS'; sc.cycles.filter_width = .01
    sc.render.filepath = fic + '.pos.png'; bpy.ops.render.render(write_still=True); P = np.asarray(Image.open(fic + '.pos.png').convert('RGB')).astype(float) / 255 * 1.6 - .8
    c = world_to_camera_view(sc, sc.camera, Vector((0, 0, 0))); W, H = sc.render.resolution_x, sc.render.resolution_y; x0, y0 = round(c.x * W - r['ax']), round((1 - c.y) * H - r['ay'])
    im = Image.open(fic).convert('RGBA'); D = np.asarray(im).copy(); P = P[y0:y0 + im.height, x0:x0 + im.width]; E = .506; ote = np.zeros(P.shape[:2], bool)
    # Seul l'élément lui-même est coupé : les herbes semées à cheval sur le bord restent entières.
    for d in cotes: i = 'xy'.index(d[0]); ote |= ((P[..., i] > E) if d[1] == '+' else (P[..., i] < -E)) & (np.abs(P[..., 1 - i]) < .222)
    D[ote] = 0; Image.fromarray(D).save(fic); os.remove(fic + '.pos.png')
def un(lot, nom, ech, mode):
    sys.path[:0] = [ICI, os.path.dirname(ICI)]; sys.argv = ['x']
    import atelier as A, bpy
    L = importlib.import_module(lot); A.DIR = SORTIE; A.SANS_TRAIT = ('mer_a', 'mer_b', 'mer_c')
    f, _, arg = nom.partition('-')
    fn = getattr(L, f); appel = fn
    if f in ('haie', 'cloture', 'muret', 'ruisseau', 'allee'): k = int(arg); appel = lambda: fn({d for i, d in enumerate(DIRS) if k >> i & 1})
    elif f == 'pont': appel = lambda: fn(arg)
    n = 2 if f in GRANDS or mode.startswith('m') else 1
    if mode.startswith('m'):
        base = appel
        def appel():
            A.socle(mode == 'mor'); avant = set(bpy.context.scene.objects); base()
            for o in bpy.context.scene.objects:
                if o not in avant and o.parent is None: o.location.z += .075
    cle = {'m': 'm_' + nom, 'mor': 'm_' + nom + '-or', 'mplan': 'm_' + nom}.get(mode, nom)
    A.OBJETS[cle] = (appel, n); r = A.rendre(cle, ech, plan=mode == 'mplan')
    if f in RACCORDS or f == 'pont': decouper(f'{SORTIE}/{cle}.png', r, {d for i, d in enumerate(DIRS) if f == 'pont' or k >> i & 1})
    nb = [o for o in bpy.context.scene.objects if o.type == 'MESH']
    print('REP ' + json.dumps({cle + ('-plan' if mode == 'mplan' else ''): r})); print(f'INFO {cle} {len(nb)} objets, {sum(len(o.data.polygons) for o in nb)} faces')
if __name__ == '__main__':
    if sys.argv[1] == '--un': un(sys.argv[2], sys.argv[3], int(sys.argv[4]), sys.argv[5]); raise SystemExit
    lot = sys.argv[1]; noms = controler(f'{ICI}/{lot}.py'); vite = '-vite' in sys.argv; choix = [a for a in sys.argv[2:] if not a.startswith('-')]
    t = []
    for n in noms:
        if choix and n not in choix: continue
        if n in ('haie', 'cloture', 'muret', 'ruisseau', 'allee'): t += [(f'{n}-{k}', 'n') for k in range(16)]
        elif n == 'pont': t += [('pont-x', 'n'), ('pont-y', 'n')]
        elif '_m' in lot: t += [(n, 'm')] if vite else [(n, 'm'), (n, 'mor'), (n, 'mplan')]
        else: t.append((n, 'n'))
    def go(a):
        r = subprocess.run([sys.executable, __file__, '--un', lot, a[0], '20' if vite else '36', a[1]], capture_output=True, text=True, timeout=900)
        for l in r.stdout.splitlines():
            if l.startswith('INFO'): print(l[5:], flush=True)
            if l.startswith('REP'): return json.loads(l[4:])
        print('ERREUR', a, (r.stderr or r.stdout)[-700:], flush=True); return {}
    with ThreadPoolExecutor(int(os.environ.get('N', '4'))) as ex: res = list(ex.map(go, t))
    fj = SORTIE + '/reperes.json'; rep = json.load(open(fj)) if os.path.exists(fj) else {}
    for r in res: rep.update(r)
    json.dump(rep, open(fj, 'w')); print(len([r for r in res if r]), 'rendus sur', len(t))
