# Atelier des objets du jardin Gdroit : modélisation et rendu isométrique (Blender en module Python, Cycles, contours Freestyle).
# Usage : python3 atelier.py [nom ...]   Sans nom : tous les objets.
import bpy, bmesh, math, sys, random, json, os
from mathutils import Vector
S = 160            # pixels par unité (une case du jardin = 1 unité)
DIR = os.path.join(os.path.dirname(os.path.abspath(__file__)), 'rendus')
def hexa(h):
    h = h.lstrip('#'); c = [int(h[i:i+2], 16) / 255 for i in (0, 2, 4)]
    return tuple((x / 12.92 if x <= .04045 else ((x + .055) / 1.055) ** 2.4) for x in c) + (1,)
P = dict(pierre='#E9D6BE', pierre2='#CDB196', socle='#C9A99A', herbe='#7FA65A', herbe2='#6A9450', feuille='#4F8A4B', feuille2='#6BA356', feuille3='#3C6E45',
         bois='#A5673A', bois2='#7C4726', or_='#E5AE45', noir='#2C2A3A', bleu='#3352E0', bleu2='#2A3C9A', rouge='#C8452B', cire='#E8705A', blanc='#F7F1E4', eau='#5FB4D8',
         eau2='#9AD4E8', fer='#5A6076', rose='#E58AA0', rose2='#F4B9C4', lumiere='#FFE2A0', terre='#8A5A3A', jaune='#F2C55C', violet='#8C78DC', gravier='#E2CFAE', tuile='#B4563C')
mats = {}
def mat(nom, emission=0, rug=.85, metal=0):
    k = (nom, emission, rug, metal)
    if k in mats: return mats[k]
    m = bpy.data.materials.new(str(k)); m.use_nodes = True
    b = m.node_tree.nodes['Principled BSDF']
    b.inputs['Base Color'].default_value = hexa(P.get(nom, nom)); b.inputs['Roughness'].default_value = rug; b.inputs['Metallic'].default_value = metal
    if emission:
        b.inputs['Emission Color'].default_value = hexa(P.get(nom, nom)); b.inputs['Emission Strength'].default_value = emission
    mats[k] = m; return m
def fin(o, m, bis=0, lisse=False):
    o.data.materials.append(m if not isinstance(m, str) else mat(m))
    if bis:
        md = o.modifiers.new('b', 'BEVEL'); md.width = bis; md.segments = 3; md.limit_method = 'ANGLE'
    if lisse:
        for p in o.data.polygons: p.use_smooth = True
    return o
def boite(x, y, z, l, p, h, m, bis=.02, rz=0, rx=0, ry=0):
    bpy.ops.mesh.primitive_cube_add(size=1, location=(x, y, z + h / 2), rotation=(rx, ry, rz)); o = bpy.context.object; o.scale = (l, p, h)
    bpy.ops.object.transform_apply(location=False, rotation=False, scale=True); return fin(o, m, bis)
def cyl(x, y, z, r, h, m, v=28, r2=None, bis=.012, rx=0, ry=0, rz=0, lisse=True):
    if r2 is None: bpy.ops.mesh.primitive_cylinder_add(radius=r, depth=h, vertices=v, location=(x, y, z + h / 2), rotation=(rx, ry, rz))
    else: bpy.ops.mesh.primitive_cone_add(radius1=r, radius2=r2, depth=h, vertices=v, location=(x, y, z + h / 2), rotation=(rx, ry, rz))
    o = bpy.context.object; fin(o, m, bis)
    if lisse:
        for p in o.data.polygons: p.use_smooth = len(p.vertices) == 4
    return o
def boule(x, y, z, r, m, sz=1, sub=3, sx=1, sy=1):
    bpy.ops.mesh.primitive_ico_sphere_add(radius=r, subdivisions=sub, location=(x, y, z)); o = bpy.context.object; o.scale = (sx, sy, sz); return fin(o, m, 0, True)
def tore(x, y, z, R, r, m, rx=0, ry=0, v=40):
    bpy.ops.mesh.primitive_torus_add(major_radius=R, minor_radius=r, major_segments=v, minor_segments=12, location=(x, y, z), rotation=(rx, ry, 0)); return fin(bpy.context.object, m, 0, True)
def tour(x, y, z, profil, m, v=36):
    vs, fs = [], []; n = len(profil)
    for i in range(v):
        a = 2 * math.pi * i / v
        for (r, h) in profil: vs.append((r * math.cos(a), r * math.sin(a), h))
    for i in range(v):
        for j in range(n - 1):
            a, b = i * n + j, ((i + 1) % v) * n + j; fs.append((a, b, b + 1, a + 1))
    me = bpy.data.meshes.new('t'); me.from_pydata(vs, [], fs); me.update(); o = bpy.data.objects.new('t', me); bpy.context.collection.objects.link(o); o.location = (x, y, z); return fin(o, m, 0, True)
def tube(pts, r, m, ferme=False, res=10, pointe=None):
    cu = bpy.data.curves.new('c', 'CURVE'); cu.dimensions = '3D'; cu.bevel_depth = r; cu.bevel_resolution = 5; cu.resolution_u = res
    sp = cu.splines.new('BEZIER'); sp.bezier_points.add(len(pts) - 1)
    for p, q in zip(sp.bezier_points, pts): p.co = q; p.handle_left_type = p.handle_right_type = 'AUTO'
    if pointe is not None:
        for k, p in enumerate(sp.bezier_points): p.radius = pointe[k]
    sp.use_cyclic_u = ferme; cu.use_fill_caps = True; o = bpy.data.objects.new('c', cu); bpy.context.collection.objects.link(o); o.data.materials.append(mat(m) if isinstance(m, str) else m)
    bpy.context.view_layer.objects.active = o; o.select_set(True); bpy.ops.object.convert(target='MESH'); o.select_set(False); return bpy.context.object
def poly(pts, m, ep=.02, pos=(0, 0, 0), rot=(0, 0, 0)):
    me = bpy.data.meshes.new('p'); me.from_pydata(pts, [], [list(range(len(pts)))]); o = bpy.data.objects.new('p', me); bpy.context.collection.objects.link(o); o.location = pos; o.rotation_euler = rot
    md = o.modifiers.new('s', 'SOLIDIFY'); md.thickness = ep; md.offset = 0; return fin(o, m)
def matfeuille(c):
    k = ('feuille',) + tuple(c)
    if k in mats: return mats[k]
    m = bpy.data.materials.new(str(k)); m.use_nodes = True; nt = m.node_tree; b = nt.nodes['Principled BSDF']; b.inputs['Roughness'].default_value = .9
    g = nt.nodes.new('ShaderNodeNewGeometry'); d = nt.nodes.new('ShaderNodeVectorMath'); d.operation = 'DOT_PRODUCT'; d.inputs[1].default_value = Vector((.15, -.35, .92)).normalized()
    mr = nt.nodes.new('ShaderNodeMapRange'); mr.inputs[1].default_value = -1; mr.inputs[2].default_value = 1
    r = nt.nodes.new('ShaderNodeValToRGB'); r.color_ramp.interpolation = 'EASE'; e = r.color_ramp.elements; e[0].position = .28; e[0].color = hexa(P.get(c[2], c[2])); e[1].position = .97; e[1].color = hexa(P.get(c[1], c[1]))
    x = r.color_ramp.elements.new(.66); x.color = hexa(P.get(c[0], c[0]))
    nt.links.new(g.outputs['Normal'], d.inputs[0]); nt.links.new(d.outputs['Value'], mr.inputs[0]); nt.links.new(mr.outputs[0], r.inputs[0]); nt.links.new(r.outputs[0], b.inputs['Base Color']); mats[k] = m; return m
def feuillage(x, y, z, r, n, c, graine=1, ap=.66, t=(.26, .44)):
    R = random.Random(graine); n = int(n * 2.6) + 8; obs = []
    bpy.ops.mesh.primitive_ico_sphere_add(radius=r * .78, subdivisions=3, location=(x, y, z)); obs.append(bpy.context.object)
    for i in range(n):
        u = 1 - 1.75 * (i + .5) / n; a = i * 2.39996 + R.uniform(-.25, .25); k = math.sqrt(max(0, 1 - u * u)); q = R.uniform(*t) * r; e = ap * R.uniform(.92, 1.12)
        bpy.ops.mesh.primitive_ico_sphere_add(radius=q, subdivisions=2, location=(x + k * math.cos(a) * r * e, y + k * math.sin(a) * r * e, z + u * r * e)); obs.append(bpy.context.object)
    for o in bpy.context.selected_objects: o.select_set(False)
    for o in obs: o.select_set(True)
    bpy.context.view_layer.objects.active = obs[0]; bpy.ops.object.join(); o = bpy.context.object
    md = o.modifiers.new('r', 'REMESH'); md.mode = 'VOXEL'; md.voxel_size = max(.008, r * .055); md.use_smooth_shade = True; sm = o.modifiers.new('l', 'SMOOTH'); sm.factor = .5; sm.iterations = 2
    o.data.materials.append(matfeuille(c)); o.select_set(False); return o
def fleurs(x, y, z, r, n, c, g=3, t=.045):
    R = random.Random(g)
    for i in range(n):
        a = i * 2.399; d = r * math.sqrt((i + .5) / n); boule(x + d * math.cos(a), y + d * math.sin(a), z + R.uniform(-.015, .03), t * R.uniform(.85, 1.2), c[i % len(c)], sub=2)
def lampe(x, y, z, e=18, c=(1, .78, .42), r=.06):
    l = bpy.data.lights.new('l', 'POINT'); l.energy = e; l.color = c; l.shadow_soft_size = r; o = bpy.data.objects.new('l', l); o.location = (x, y, z); bpy.context.collection.objects.link(o)
def dalle(c='pierre', d=.92, h=.06): boite(0, 0, 0, d, d, h, c, .025)
V = ['feuille', 'feuille2', 'feuille3']

# ---------- Monuments de chambre ----------
def wagonnet():
    dalle('gravier', 1.5, .05)
    for y in (-.3, .3): boite(0, y, .07, 1.46, .05, .05, 'fer', .01)
    for k in range(6): boite(-.6 + k * .24, 0, .04, .1, .84, .04, 'bois2', .01)
    for x in (-.34, .34):
        for y in (-.33, .33):
            cyl(x, y, .0, .15, .06, 'noir', rx=math.pi / 2).location.z = .27; cyl(x, y * 1.1, 0, .06, .05, 'or_', rx=math.pi / 2).location.z = .27
    boite(0, 0, .3, 1.02, .52, .09, 'bois2', .015)
    o = boite(0, 0, .39, .9, .66, .46, 'bois', .02)
    for v in o.data.vertices:
        if v.co.z < 0: v.co.x *= .82; v.co.y *= .8
    for x in (-.3, 0, .3): boite(x, -.335, .5, .045, .03, .36, 'fer', .008)
    for x in (-.47, .47): boite(x, 0, .802, .05, .64, .076, 'fer', .01)
    for y in (-.345, .345): boite(0, y, .8, .99, .05, .08, 'fer', .01)
    boite(0, 0, .74, .84, .6, .09, 'terre', .01)
    feuillage(-.2, 0, .9, .25, 12, V, 4); feuillage(.2, .03, .88, .23, 12, V, 9); fleurs(-.2, -.02, 1.07, .2, 9, ['rose', 'rose2', 'blanc']); fleurs(.2, .0, 1.05, .19, 9, ['jaune', 'blanc', 'cire'], 7)
def bac():
    cyl(0, 0, 0, .86, .09, 'pierre', 48); cyl(0, 0, .05, .76, .05, mat('eau', 0, .15), 48, bis=0)
    for a in (.5, 2.4, 4.2): tore(.45 * math.cos(a), .45 * math.sin(a), .101, .1, .008, 'eau2')
    o = boite(0, 0, .11, 1.06, .56, .2, 'bois', .03)
    for v in o.data.vertices:
        if v.co.z < 0: v.co.x *= .84; v.co.y *= .84
    boite(0, 0, .3, 1.08, .58, .04, 'bois2', .012)
    for k in range(7): boite(-.42 + k * .14, 0, .33, .11, .46, .02, 'bois', .004)
    for y in (-.26, .26):
        for x in (-.46, -.15, .15, .46): cyl(x, y, .33, .018, .2, 'blanc', 12)
        boite(0, y, .52, .98, .03, .03, 'blanc', .008)
    for x in (-.28, .28):
        for y in (-.18, .18): cyl(x, y, .33, .022, .46, 'bois2', 12)
    o = boite(0, 0, .78, .78, .56, .1, 'rouge', .02)
    for v in o.data.vertices:
        if v.co.z > 0: v.co.x *= .7; v.co.y *= .5
    for k in (-.24, 0, .24): boite(k, -.285, .74, .12, .02, .07, 'blanc', .005)
    tore(.3, -.285, .43, .07, .022, 'cire', rx=math.pi / 2); cyl(-.4, 0, .34, .05, .34, 'or_', 20, .035)
    feuillage(-.62, -.52, .12, .1, 6, V, 2); feuillage(.66, .44, .12, .11, 6, V, 5)
def kiosque():
    cyl(0, 0, 0, .7, .1, 'pierre', 8, lisse=False); cyl(0, 0, .1, .6, .04, 'gravier', 8, lisse=False)
    cyl(0, 0, .14, .46, .42, 'bleu', 8, lisse=False); cyl(0, 0, .55, .54, .06, 'bois', 8, lisse=False)
    for k in range(8):
        a = math.pi / 8 + k * math.pi / 4; cyl(.5 * math.cos(a), .5 * math.sin(a), .14, .025, 1.02, 'or_', 12)
    for k in range(8):
        a0, a1 = math.pi / 8 + k * math.pi / 4, math.pi / 8 + (k + 1) * math.pi / 4; R = .72
        poly([(R * math.cos(a0), R * math.sin(a0), 1.14), (R * math.cos(a1), R * math.sin(a1), 1.14), (.05 * math.cos(a1), .05 * math.sin(a1), 1.52), (.05 * math.cos(a0), .05 * math.sin(a0), 1.52)], 'blanc' if k % 2 else 'bleu', .03)
    boule(0, 0, 1.57, .07, 'or_')
    boite(.02, -.2, .61, .26, .2, .24, 'cire', .03); cyl(-.03, -.31, .68, .02, .06, 'fer', 12); boite(.02, -.2, .85, .22, .16, .03, 'fer', .01)
    for x in (-.28, -.36): cyl(x, -.24 + (x + .28), .61, .035, .05, 'blanc', 16, .045)
    for (x, y) in ((.33, -.06), (.3, .1)): cyl(x, y, .61, .05, .13, 'terre', 16); cyl(x, y, .74, .052, .02, 'or_', 16)
    lampe(0, 0, 1.05, 14)
    for (x, y, g) in ((-.62, -.44, 3), (.62, -.5, 8)): cyl(x, y, 0, .1, .16, 'tuile', 20, .13); feuillage(x, y, .28, .15, 9, V, g); fleurs(x, y - .03, .4, .1, 6, ['rouge', 'cire'], g, .03)
def chevalet():
    dalle('gravier', .94, .05)
    for x in (-.24, .24): tube([(x * 1.25, -.16, .05), (x * .35, .04, 1.32)], .026, 'bois2')
    tube([(0, .36, .05), (0, .07, 1.25)], .024, 'bois2'); boite(0, -.1, .42, .74, .12, .045, 'bois', .01)
    t = math.radians(-10)
    boite(0, -.045, .46, .78, .06, .64, 'or_', .02, rx=t); boite(0, -.088, .51, .66, .03, .54, 'blanc', .005, rx=t)
    boite(0, -.1, .512, .64, .02, .2, '#7FA65A', .003, rx=t); boite(0, -.088, .7, .64, .02, .33, '#9CC6E0', .003, rx=t)
    boule(.17, -.085, .93, .055, 'jaune', sy=.25); boule(-.14, -.15, .71, .1, 'feuille3', sy=.25, sz=1.2); boule(.05, -.15, .68, .07, 'feuille', sy=.3, sz=1.15)
    cyl(.34, -.33, .05, .07, .12, 'tuile', 16, .085)
    for (a, c) in ((-.03, 'rouge'), (.02, 'bleu'), (.05, 'jaune')): tube([(.34 + a * .4, -.33, .14), (.34 + a * 1.6, -.33 - a * .5, .33)], .01, 'bois'); boule(.34 + a * 1.7, -.33 - a * .5, .35, .024, c, 1.5, 2)
def ecluse():
    boite(0, 0, 0, 1.94, 1.1, .1, 'herbe', .03); boite(0, 0, .04, 1.9, .5, .07, mat('eau', 0, .15), 0)
    for y in (-.31, .31): boite(0, y, .02, 1.9, .14, .17, 'pierre', .02); [boite(-.8 + k * .32, y, .19, .28, .16, .025, 'pierre2', .008) for k in range(6)]
    for x in (-.45, .45): tore(x * 1.3, 0, .112, .08, .008, 'eau2')
    n = 11
    for k in range(n):
        a = math.pi * (k + .9) / (n + .8); x = -.0 + math.cos(a) * .0; yy = math.cos(a) * .5; zz = .2 + math.sin(a) * .24; boite(0, yy, zz, .46, .145, .05, 'bois', 0, rx=-(a - math.pi / 2) * .55 * -1)
    for x in (-.22, .22):
        tube([(x, -.47, .5), (x, -.25, .66), (x, 0, .72), (x, .25, .66), (x, .47, .5)], .022, 'bois2')
        for y in (-.43, -.22, 0, .22, .43): cyl(x * .93, y * .985, .21 + .24 * math.cos(y * 2.6), .018, .27, 'bois2', 10)
    for (x, y, g) in ((-.75, -.47, 2), (.72, .47, 6), (.8, -.46, 11), (-.55, .48, 14)): feuillage(x, y, .17, .11, 7, V, g); fleurs(x, y - .02, .26, .08, 5, ['violet', 'blanc', 'rose'], g, .026)
def pioche():
    cyl(0, 0, 0, .42, .05, 'herbe', 40); o = boule(.04, .03, .04, .3, 'terre', .45); feuillage(-.25, .2, .1, .1, 7, V, 4)
    tube([(.06, .0, .12), (-.12, -.02, .98)], .034, 'bois')
    c = (-.115, -.02, .96)
    tube([(c[0] - .36, c[1] - .0, c[2] - .2), (c[0] - .16, c[1], c[2] + .0), (c[0], c[1], c[2] + .03), (c[0] + .18, c[1], c[2] + .06), (c[0] + .38, c[1], c[2] - .04)], .035, 'fer')
    boite(c[0], c[1], c[2] - .05, .11, .11, .15, 'fer', .02); tube([(-.03, -.045, .5), (.04, -.1, .56), (.1, -.06, .5)], .016, 'rouge'); fleurs(.1, -.2, .14, .12, 6, ['jaune', 'blanc'], 5, .03)
# ---------- Boutique ----------
def reverbere():
    cyl(0, 0, 0, .2, .06, 'pierre', 32); tour(0, 0, .06, [(.13, 0), (.13, .05), (.08, .1), (.055, .2), (.07, .24), (.035, .3), (.03, 1.1), (.05, 1.14), (.03, 1.18), (.03, 1.24), (.07, 1.3), (0, 1.3)], 'noir')
    tube([(-.16, 0, 1.15), (0, 0, 1.13), (.16, 0, 1.15)], .014, 'noir'); boule(-.17, 0, 1.15, .025, 'or_', 1, 2); boule(.17, 0, 1.15, .025, 'or_', 1, 2)
    cyl(0, 0, 1.36, .085, .24, mat('lumiere', 3.2), 6, .13, 0, lisse=False)
    for k in range(6): a = k * math.pi / 3; tube([(.088 * math.cos(a), .088 * math.sin(a), 1.35), (.134 * math.cos(a), .134 * math.sin(a), 1.61)], .012, 'noir')
    cyl(0, 0, 1.6, .17, .12, 'noir', 6, .05, .008, lisse=False); boule(0, 0, 1.75, .035, 'or_', 1.3, 2); lampe(.0, -.0, 1.2, 9)
    feuillage(.15, -.17, .1, .08, 6, V, 3); feuillage(-.17, .12, .1, .08, 6, V, 7)
def vipere():
    cyl(0, 0, 0, .42, .05, 'pierre', 40); cyl(0, 0, .05, .36, .05, 'terre', 32); pts = []
    for k in range(30): a = k * .6 + .4; r = .255 - k * .0042; pts.append((r * math.cos(a), r * math.sin(a), .16 + k * .0155))
    f = pts[-1]; pts += [(.07, .1, .74), (.09, .0, .92), (.07, -.13, 1.03), (.05, -.25, 1.0)]
    o = tube(pts, .082, 'feuille2', res=6); o.data.materials.clear(); o.data.materials.append(matfeuille(V)); boule(pts[0][0], pts[0][1], pts[0][2], .08, matfeuille(V))
    boule(.045, -.3, .985, .115, matfeuille(V), .76, 3, .95, 1.25)
    for x in (-.065, .065): boule(.045 + x, -.365, 1.05, .034, 'blanc', 1, 2); boule(.045 + x * 1.1, -.395, 1.053, .018, 'noir', 1, 2)
    tube([(.045, -.43, .94), (.045, -.5, .91), (.015, -.55, .92)], .009, 'rouge'); tube([(.045, -.5, .91), (.075, -.55, .9)], .009, 'rouge')
    for (x, y, g) in ((-.3, -.22, 2), (.31, .2, 5)): fleurs(x, y, .12, .07, 5, ['blanc', 'jaune'], g, .026)
def niche():
    dalle('herbe', .96, .05); boite(0, .04, .05, .62, .6, .36, 'bois', .015)
    for z in (.14, .23, .32): boite(0, -.265, z, .63, .012, .008, 'bois2', 0); boite(-.316, .04, z, .012, .58, .008, 'bois2', 0)
    poly([(-.31, 0, .41), (.31, 0, .41), (0, 0, .72)], 'bois', .58, (0, .04, 0))
    for s in (-1, 1):
        L = math.hypot(.4, .4); boite(s * .19, .02, .55, .05, .74, L, 'bleu', .012, ry=s * -.785).location.z = .56
    boite(0, .02, .735, .1, .76, .05, 'bleu2', .015)
    cyl(0, -.265, .05, .14, .02, 'noir', 32, rx=math.pi / 2, bis=0).location.z = .23; boite(0, -.272, .05, .28, .012, .18, 'noir', 0); 
    boite(0, -.3, .43, .26, .03, .08, 'or_', .01); cyl(.33, -.34, .05, .09, .06, 'rouge', 24, .075); cyl(.33, -.34, .09, .065, .025, mat('eau', 0, .15), 24, bis=0)
    tube([(-.36, -.36, .08), (-.2, -.4, .08)], .025, 'blanc')
    for (x, y) in ((-.37, -.33), (-.36, -.39), (-.19, -.37), (-.2, -.43)): boule(x, y, .085, .032, 'blanc', 1, 2)
    feuillage(-.37, .3, .13, .11, 7, V, 6)
def fontaine():
    cyl(0, 0, 0, .9, .06, 'pierre2', 48); tour(0, 0, .06, [(.8, 0), (.82, .06), (.78, .12), (.82, .24), (.86, .28), (.84, .32), (.74, .32), (.72, .2), (.72, .02)], 'pierre', 48); cyl(0, 0, .2, .73, .04, mat('eau', 0, .12), 48, bis=0)
    tour(0, 0, .2, [(.22, 0), (.2, .08), (.1, .16), (.08, .34), (.13, .4), (.1, .44), (.36, .56), (.42, .6), (.4, .63), (.3, .6), (0, .58)], 'pierre', 40); cyl(0, 0, .79, .36, .02, mat('eau', 0, .12), 40, bis=0)
    tour(0, 0, .78, [(.1, 0), (.06, .06), (.05, .2), (.17, .28), (.2, .3), (.18, .32), (0, .3)], 'pierre', 32); boule(0, 0, 1.2, .08, 'or_', 1.15)
    for k in range(8):
        a = k * math.pi / 4 + .2; c, s = math.cos(a), math.sin(a); tube([(.38 * c, .38 * s, .8), (.47 * c, .47 * s, .74), (.55 * c, .55 * s, .5), (.58 * c, .58 * s, .25)], .016, mat('eau2', .25, .2)); tore(.58 * c, .58 * s, .245, .05, .008, 'eau2', v=20)
    for k in range(8): a = k * math.pi / 4; boule(.83 * math.cos(a), .83 * math.sin(a), .2, .05, 'or_', 1, 2)
def banc():
    for x in (-.36, .36): boite(x, 0, 0, .07, .34, .05, 'noir', .01); tube([(x, -.14, .04), (x, -.12, .24), (x, .1, .24), (x, .16, .58)], .024, 'noir'); tube([(x, .1, .24), (x, .14, .04)], .022, 'noir'); tube([(x, -.17, .38), (x, -.05, .4), (x, .12, .4)], .018, 'noir')
    for y in (-.13, -.04, .05): boite(0, y, .25, .88, .075, .035, 'bois', .01)
    for (y, z) in ((.125, .36), (.145, .46), (.165, .56)): boite(0, y, z, .88, .03, .075, 'bois', .01, rx=-.2)
    boite(.2, -.05, .285, .2, .15, .05, 'bleu2', .008, .2); boite(.2, -.05, .335, .19, .14, .012, 'blanc', .003, .2); boite(.19, -.04, .35, .18, .13, .04, 'rouge', .008, -.15)
def tilleul():
    cyl(0, 0, 0, .3, .04, 'pierre', 36); cyl(0, 0, .03, .24, .03, 'terre', 32); tube([(0, 0, .04), (.02, 0, .4), (-.01, .01, .75)], .06, 'bois2'); tube([(0, 0, .5), (.14, -.05, .75)], .032, 'bois2'); tube([(0, 0, .55), (-.13, .04, .78)], .03, 'bois2')
    feuillage(0, 0, 1.05, .46, 30, ['feuille2', 'feuille', '#86B865'], 5)
def rosiers():
    boite(0, 0, 0, .92, .5, .12, 'pierre', .025); boite(0, 0, .09, .82, .4, .05, 'terre', .01)
    for (x, g, c) in ((-.27, 2, ['rouge', 'cire']), (0, 5, ['rose', 'rose2']), (.27, 9, ['blanc', 'jaune'])): feuillage(x, 0, .25, .18, 12, V, g); fleurs(x, -.03, .41, .15, 8, c, g, .046); fleurs(x + .02, -.15, .29, .1, 4, c, g + 1, .042)
def buis():
    boite(0, 0, 0, .44, .44, .06, 'bleu', .015); boite(0, 0, .06, .38, .38, .24, 'bleu', .02); boite(0, 0, .29, .44, .44, .05, 'bleu2', .015)
    for s in (-1, 1): boule(s * .19, -.19, .36, .03, 'or_', 1, 2)
    cyl(0, 0, .32, .025, .5, 'bois2', 12); feuillage(0, 0, .5, .2, 14, V, 3, .55); feuillage(0, 0, .88, .14, 12, V, 8, .55)
def justice():
    cyl(0, 0, 0, .66, .08, 'pierre2', 8, lisse=False); cyl(0, 0, .08, .54, .08, 'pierre', 8, lisse=False); tour(0, 0, .16, [(.3, 0), (.3, .06), (.24, .1), (.22, .44), (.28, .5), (.28, .55), (0, .55)], 'pierre', 8)
    boite(0, -.225, .32, .2, .02, .14, 'or_', .008)
    tour(0, 0, .7, [(.13, 0), (.14, .04), (.05, .1), (.035, .2), (.05, .26), (.03, .3), (.028, .74), (.05, .78), (0, .8)], mat('or_', 0, .35, .6)); boule(0, 0, 1.54, .07, mat('or_', 0, .35, .6))
    g = mat('or_', 0, .35, .6); tube([(-.44, 0, 1.33), (-.2, 0, 1.4), (0, 0, 1.38), (.2, 0, 1.4), (.44, 0, 1.33)], .024, g)
    for s in (-1, 1):
        for (dx, dy) in ((-.13, 0), (.13, 0), (0, -.13), (0, .13)): tube([(s * .44, 0, 1.32), (s * .44 + dx, dy, .98)], .006, g)
        tour(s * .44, 0, .93, [(0, 0), (.1, .012), (.16, .05), (.165, .065), (.15, .06), (0, .03)], g, 32)
    for k in range(6): a = k * math.pi / 3 + .3; feuillage(.5 * math.cos(a), .5 * math.sin(a), .2, .09, 6, V, k); fleurs(.5 * math.cos(a), .5 * math.sin(a) - .02, .28, .07, 5, ['rouge', 'blanc', 'jaune'], k, .024)
def codecivil():
    cyl(0, 0, 0, .62, .08, 'pierre2', 8, lisse=False); cyl(0, 0, .08, .5, .07, 'pierre', 8, lisse=False); tour(0, 0, .15, [(.2, 0), (.2, .04), (.13, .1), (.11, .34), (.18, .42), (.18, .46), (0, .46)], 'pierre', 8)
    t = math.radians(28)
    def sur(x, u, e): return (x, -.02 + u * math.cos(t) - e * math.sin(t) * 1, .74 + u * math.sin(t) + e * math.cos(t))
    def plaque(x, u, e, l, p, h, m, bis=.012, ry=0): o = boite(0, 0, 0, l, p, h, m, bis); o.location = sur(x, u, e); o.rotation_euler = (t, ry, 0); return o
    plaque(0, 0, 0, 1.0, .72, .05, 'bleu2', .02)
    for s_ in (-1, 1): plaque(s_ * .235, 0, .065, .45, .64, .08, 'blanc', .03, s_ * .1)
    for s_ in (-1, 1):
        for k in range(5): plaque(s_ * .235, .2 - k * .09, .112 + .0 * k, .3 - (k % 2) * .06, .018, .006, 'pierre2', 0, s_ * .1)
    plaque(.05, -.33, .1, .05, .2, .012, 'rouge', .003)
    for k in range(5): a = k * 2 * math.pi / 5 - .6; feuillage(.47 * math.cos(a), .47 * math.sin(a), .2, .085, 6, V, k); fleurs(.47 * math.cos(a), .47 * math.sin(a) - .02, .275, .06, 4, ['bleu', 'blanc', 'rouge'], k, .024)
def urne():
    dalle('pierre', .96, .06); boite(0, 0, .06, .62, .62, .1, 'pierre2', .02); boite(0, 0, .16, .5, .5, .5, mat('#CFE3EE', 0, .25), .02)
    for x in (-.25, .25):
        for y in (-.25, .25): boite(x, y, .16, .05, .05, .52, 'or_', .01)
    boite(0, 0, .66, .6, .6, .07, 'bleu', .02); boite(0, 0, .725, .3, .05, .015, 'noir', .004); boite(.02, 0, .7, .24, .02, .2, 'blanc', .003, .0, .12); boite(0, -.258, .34, .2, .02, .14, 'blanc', .005); boite(-.033, -.27, .34, .066, .01, .14, 'bleu', 0); boite(.067, -.27, .34, .066, .01, .14, 'rouge', 0)
    for (x, y, g) in ((-.36, -.36, 2), (.37, .34, 6)): feuillage(x, y, .13, .09, 6, V, g); fleurs(x, y - .02, .21, .06, 4, ['blanc', 'rouge'], g, .024)
def boiteauxlettres():
    cyl(0, 0, 0, .34, .05, 'pierre', 36); cyl(0, 0, .05, .05, .5, 'noir', 16); boite(0, 0, .5, .4, .3, .5, 'jaune', .05); boite(0, 0, .97, .46, .36, .05, 'or_', .02); boite(0, -.155, .84, .26, .03, .045, 'noir', .005); boite(0, -.16, .6, .22, .012, .14, 'blanc', .004)
    o = boite(.02, -.2, .83, .18, .16, .012, 'blanc', .002, .0, -.35); feuillage(-.2, -.18, .1, .09, 6, V, 3); feuillage(.2, .16, .1, .1, 6, V, 7); fleurs(-.2, -.2, .18, .06, 5, ['cire', 'blanc'], 4, .024)
def haie(x0, y0, x1, y1, h=.34, e=.2, g=1):
    R = random.Random(g); L = math.hypot(x1 - x0, y1 - y0); n = int(L / .17); obs = []
    bpy.ops.mesh.primitive_cube_add(size=1, location=((x0 + x1) / 2, (y0 + y1) / 2, h / 2)); o = bpy.context.object; o.scale = (abs(x1 - x0) + e, abs(y1 - y0) + e, h); bpy.ops.object.transform_apply(location=False, rotation=False, scale=True); obs.append(o)
    for i in range(n + 1):
        t = i / n
        for dz in (.1, h - .04):
            bpy.ops.mesh.primitive_ico_sphere_add(radius=R.uniform(.12, .15), subdivisions=2, location=(x0 + (x1 - x0) * t + R.uniform(-.03, .03), y0 + (y1 - y0) * t + R.uniform(-.03, .03), dz)); obs.append(bpy.context.object)
    for q in bpy.context.selected_objects: q.select_set(False)
    for q in obs: q.select_set(True)
    bpy.context.view_layer.objects.active = obs[0]; bpy.ops.object.join(); o = bpy.context.object
    md = o.modifiers.new('r', 'REMESH'); md.mode = 'VOXEL'; md.voxel_size = .022; md.use_smooth_shade = True; sm = o.modifiers.new('l', 'SMOOTH'); sm.iterations = 2; o.data.materials.append(matfeuille(V)); o.select_set(False)
def terrain(n=6):
    k = n / 2
    boite(0, 0, -.5, n + .9, n + .9, .3, 'socle', .16); boite(0, 0, -.26, n + .7, n + .7, .16, 'pierre', .07); boite(0, 0, -.14, n + .5, n + .5, .115, 'gravier', .03); boite(0, 0, -.08, n, n, .078, 'herbe', .02)
    for i in range(n):
        for j in range(n):
            if (i + j) % 2 == 0:
                o = boite(-k + .5 + i, -k + .5 + j, -.006, 1, 1, .009, '#78A055', 0)
    haie(-k - .02, -k + .35, -k - .02, k - .35, g=3); haie(-k + .35, k + .02, k - .35, k + .02, g=5)
    for (x, y) in ((-k - .02, k + .02), (-k - .02, -k + .0), (k - .0, k + .02)): boite(x, y, 0, .3, .3, .5, 'pierre', .02); boite(x, y, .5, .38, .38, .06, 'pierre2', .015); boule(x, y, .65, .1, 'or_')
def allee(): [boite(-.33 + i * .33, -.33 + j * .33, 0, .3, .3, .035, ['pierre', 'gravier', 'pierre2'][(i * 2 + j) % 3], .015) for i in range(3) for j in range(3)]


# ---------- Monuments sur quatre cases ----------
def socle(dore=False):
    boite(0, 0, 0, 1.88, 1.88, .07, 'pierre', .05); b = 'or_' if dore else 'pierre2'
    for s_ in (-1, 1): boite(0, s_ * .87, .065, 1.78, .07, .035, b, .012); boite(s_ * .87, 0, .065, .07, 1.67, .035, b, .012)
    boite(0, 0, .055, 1.68, 1.68, .02, 'gravier', 0)
    for x in (-.87, .87):
        for y in (-.87, .87): boule(x, y, .13, .055, 'or_', 1, 2)
def gazon(l=1.5, p=1.5, x=0, y=0): boite(x, y, 0, l, p, .035, 'herbe', .02)
def coins(g=1, c=('rouge', 'blanc'), d=.66, r=.11):
    for k, (x, y) in enumerate(((-d, -d), (d, -d), (-d, d), (d, d))): feuillage(x, y, .09, r, 7, V, g + k); fleurs(x, y - .02, .09 + r * .85, r * .75, 5, list(c), g + k, .028)
def brouette(x, y, k=1.35):
    av = set(bpy.context.scene.objects); _brouette(x, y); piv = bpy.data.objects.new('pb', None); bpy.context.collection.objects.link(piv); piv.location = (x, y, 0); bpy.context.view_layer.update()
    for o in set(bpy.context.scene.objects) - av - {piv}: o.parent = piv; o.matrix_parent_inverse = piv.matrix_world.inverted()
    piv.scale = (k, k, k)
def _brouette(x, y):
    boite(x, y, .2, .36, .26, .16, 'rouge', .02); cyl(x - .27, y, 0, .09, .05, 'noir', 24, rx=math.pi / 2).location.z = .09
    for s_ in (-1, 1): tube([(x - .27, y + s_ * .05, .1), (x, y + s_ * .11, .2), (x + .42, y + s_ * .14, .28)], .016, 'bois2'); tube([(x + .13, y + s_ * .1, .2), (x + .15, y + s_ * .1, .01)], .014, 'fer')
    boule(x, y, .36, .15, 'terre', .5, 3, 1.1, .8)
def pioche2():
    gazon(); cyl(-.1, .12, .02, .58, .03, 'terre', 44); boule(-.22, .2, .05, .36, 'terre', .5); boule(.14, .36, .04, .24, 'terre', .45)
    tube([(-.16, .1, .16), (-.42, .08, 1.22)], .045, 'bois'); c = (-.415, .08, 1.2)
    tube([(c[0] - .46, c[1], c[2] - .24), (c[0] - .2, c[1], c[2]), (c[0], c[1], c[2] + .04), (c[0] + .24, c[1], c[2] + .08), (c[0] + .5, c[1], c[2] - .04)], .045, 'fer'); boite(c[0], c[1], c[2] - .07, .15, .15, .2, 'fer', .02)
    brouette(.3, -.42); tube([(-.62, -.6, .03), (-.62, -.6, .24)], .02, 'bois2'); tube([(.62, .6, .03), (.62, .6, .24)], .02, 'bois2'); tube([(-.62, -.6, .2), (.0, 0, .17), (.62, .6, .2)], .006, 'blanc'); feuillage(-.6, .6, .1, .12, 8, V, 4); fleurs(-.6, .58, .2, .09, 5, ['jaune', 'blanc'], 3, .03)
def chevalet2():
    boite(0, 0, 0, 1.3, 1.3, .03, 'bois', .015); [boite(-.52 + k * .26, 0, .02, .245, 1.28, .018, 'bois', .004) for k in range(5)]
    for x in (-.32, .32): tube([(x * 1.25 - .1, -.06, .04), (x * .35 - .1, .2, 1.62)], .032, 'bois2')
    tube([(-.1, .6, .04), (-.1, .22, 1.52)], .03, 'bois2'); boite(-.1, .0, .5, .96, .14, .05, 'bois2', .01); t = math.radians(-10)
    boite(-.1, .07, .55, 1.02, .07, .82, 'or_', .025, rx=t); boite(-.1, .02, .62, .86, .035, .68, 'blanc', .005, rx=t); boite(-.1, .003, .62, .84, .02, .26, '#7FA65A', .003, rx=t); boite(-.1, .018, .86, .84, .02, .42, '#9CC6E0', .003, rx=t)
    boule(.13, .02, 1.14, .07, 'jaune', sy=.25); boule(-.3, -.055, .88, .13, 'feuille3', sy=.25, sz=1.25); boule(-.05, -.05, .84, .09, 'feuille', sy=.3, sz=1.2)
    cyl(.42, -.42, .03, .17, .05, 'rouge', 28); [tube([(.42 + .12 * math.cos(a), -.42 + .12 * math.sin(a), -.0 + .34), (.42 + .17 * math.cos(a), -.42 + .17 * math.sin(a), .03)], .016, 'bois2') for a in (.5, 2.6, 4.7)]; bpy.context.view_layer.update(); cyl(.42, -.42, .33, .18, .045, 'rouge', 28)
    boite(-.45, -.45, .03, .3, .2, .09, 'bois2', .01); [boule(-.55 + k * .065, -.47, .135, .028, c, .7, 2) for k, c in enumerate(('rouge', 'bleu', 'jaune', 'blanc'))]; feuillage(.66, .62, .1, .12, 8, V, 6)
def colis(x, y, z, l, p, h, rz=0):
    boite(x, y, z, l, p, h, '#C99A62', .015, rz); boite(x, y, z, l * 1.01, .03, h * 1.01, 'rouge', 0, rz); boite(x, y, z, .03, p * 1.01, h * 1.01, 'rouge', 0, rz)
def boite2():
    gazon(1.5, 1.5); cyl(-.28, .22, .03, .32, .04, 'pierre', 40); cyl(-.28, .22, .06, .07, .62, 'noir', 20); boite(-.28, .22, .66, .58, .42, .66, 'jaune', .07); boite(-.28, .22, 1.3, .66, .5, .06, 'or_', .025); boite(-.28, .005, 1.1, .38, .03, .06, 'noir', .005); boite(-.28, 0, .8, .32, .014, .18, 'blanc', .004); boite(-.24, -.05, 1.09, .25, .2, .014, 'blanc', .002, 0, -.35)
    colis(.36, .2, .03, .44, .36, .3, .1); colis(.33, .22, .33, .3, .26, .2, -.25); colis(.14, -.46, .03, .3, .24, .18, .3); boite(.5, -.42, .03, .22, .15, .012, 'blanc', .002, .5); coins(4, ('cire', 'blanc'), .64, .1)
def code2():
    gazon(1.55, 1.55); codecivil()
    for o in bpy.context.scene.objects:
        if o.name not in AVANT: pass
    coins(3, ('bleu', 'blanc', 'rouge'), .66, .12)
def urne2():
    boite(0, 0, 0, 1.45, 1.45, .03, 'pierre', .015); boite(-.3, -.25, .03, .66, .6, .36, 'bois', .02); boite(-.3, -.25, .39, .5, .46, .42, mat('#CFE3EE', 0, .25), .02)
    for x in (-.55, -.05):
        for y in (-.48, -.02): boite(x, y, .39, .045, .045, .44, 'or_', .008)
    boite(-.3, -.25, .81, .6, .56, .06, 'bleu', .018); boite(-.3, -.25, .868, .28, .05, .014, 'noir', .003); boite(-.28, -.25, .85, .22, .02, .18, 'blanc', .003, 0, .12); boite(-.3, -.565, .14, .24, .02, .16, 'blanc', .005); boite(-.38, -.575, .14, .08, .01, .16, 'bleu', 0); boite(-.22, -.575, .14, .08, .01, .16, 'rouge', 0)
    for (x, y) in ((.12, .06), (.66, .06), (.12, .6), (.66, .6)): cyl(x, y, .03, .022, 1.1, 'or_', 12)
    boite(.39, .33, 1.12, .6, .6, .05, 'bleu2', .02); [cyl(.16 + k * .052, .07, .2, .034, .9, 'bleu', 12, bis=0) for k in range(10)]; [cyl(.65, .1 + k * .052, .2, .034, .9, 'bleu', 12, bis=0) for k in range(10)]; feuillage(-.58, .55, .12, .14, 8, V, 2); fleurs(-.58, .53, .23, .1, 6, ['blanc', 'rouge', 'bleu'], 3, .03); feuillage(.58, -.56, .1, .11, 8, V, 7)
def olivier(x, y, h=.62, r=.26, g=4): tube([(x, y, .03), (x + .03, y, h * .5), (x - .02, y, h)], .045, 'bois2'); feuillage(x, y, h + r * .55, r, 16, ['#9DB07A', '#B7C79A', '#6F8A5C'], g)
def canal2():
    boite(0, 0, 0, 1.68, 1.68, .05, 'herbe', .02); boite(0, -.1, .03, 1.68, .5, .05, mat('eau', 0, .15), 0)
    for y in (-.4, .2): boite(0, y, .02, 1.68, .13, .16, 'pierre', .02); [boite(-.7 + k * .28, y, .18, .25, .15, .025, 'pierre2', .008) for k in range(6)]
    n = 11
    for k in range(n): a = math.pi * (k + .9) / (n + .8); boite(-.32, -.1 + math.cos(a) * .47, .17 + math.sin(a) * .24, .44, .13, .05, 'bois', 0, rx=(a - math.pi / 2) * .55)
    for x in (-.54, -.1):
        tube([(x, -.55, .48), (x, -.33, .63), (x, -.1, .7), (x, .13, .63), (x, .35, .48)], .022, 'bois2')
        for y in (-.5, -.3, -.1, .1, .3): cyl(x * 1, y, .2 + .24 * math.cos((y + .1) * 2.6), .018, .26, 'bois2', 10)
    for y in (-.33, .13): boite(.5, y, .05, .07, .07, .62, 'bois2', .01)
    boite(.5, -.1, .64, .09, .6, .07, 'bois2', .01); boite(.5, -.1, .12, .04, .4, .26, 'bois', .005); cyl(.5, -.1, .36, .018, .44, 'fer', 12); tore(.5, -.1, .83, .1, .016, 'or_')
    olivier(-.55, .58, .5, .22, 3); olivier(.45, .6, .58, .24, 8)
    for k in range(9): x = -.72 + k * .18; feuillage(x, -.68, .09, .06, 5, V, k); fleurs(x, -.69, .17, .05, 5, ['violet', '#A994EE'], k, .022)
def paravent():
    gazon(1.5, .7, 0, .42); cyl(.05, .45, .03, .2, .5, 'pierre', 8, .16, lisse=False); boite(.05, .45, .53, .46, .42, .05, 'pierre2', .015); boite(.05, .45, .6, .4, .32, .1, 'bleu2', .02, .2, .25); boite(.05, .45, .7, .37, .29, .02, 'blanc', .005, .2, .25)
    a = .62; w = .42; x = -.68; y = -.28
    for k in range(4):
        s_ = 1 if k % 2 else -1; dx, dy = w * math.cos(a), w * math.sin(a) * s_; cx, cy = x + dx / 2, y + dy / 2; r = math.atan2(dy, dx)
        boite(cx, cy, .08, w, .05, 1.02, 'or_', .015, r); n = Vector((math.sin(r), -math.cos(r), 0)) * .022; boite(cx + n.x, cy + n.y, .16, w - .1, .03, .86, 'bleu', .01, r); boule(cx + n.x * 2, cy + n.y * 2, .82, .05, 'or_', 1, 2); boite(cx + n.x * 1.9, cy + n.y * 1.9, .3, w - .2, .012, .025, 'or_', 0, r); boite(cx + n.x * 1.9, cy + n.y * 1.9, .38, w - .2, .012, .025, 'or_', 0, r)
        x += dx; y += dy
    for (x, y) in ((-.66, -.66), (.66, -.66)): feuillage(x, y, .09, .1, 7, V, 3); fleurs(x, y - .02, .17, .08, 5, ['blanc', 'jaune'], 4, .028)
def buisson(formes, vox=.02, c=V):
    obs = []
    for (x, y, z, rx_, ry_, rz_, rot) in formes: bpy.ops.mesh.primitive_ico_sphere_add(radius=1, subdivisions=4, location=(x, y, z), rotation=(0, 0, rot)); o = bpy.context.object; o.scale = (rx_, ry_, rz_); bpy.ops.object.transform_apply(location=False, rotation=True, scale=True); obs.append(o)
    R = random.Random(5)
    for o in list(obs):
        vs = o.data.vertices
        for k in range(26): v = vs[R.randrange(len(vs))].co; bpy.ops.mesh.primitive_ico_sphere_add(radius=R.uniform(.04, .065), subdivisions=2, location=(o.location.x + v.x * .93, o.location.y + v.y * .93, o.location.z + v.z * .93)); obs.append(bpy.context.object)
    for q in bpy.context.selected_objects: q.select_set(False)
    for q in obs: q.select_set(True)
    bpy.context.view_layer.objects.active = obs[0]; bpy.ops.object.join(); o = bpy.context.object; md = o.modifiers.new('r', 'REMESH'); md.mode = 'VOXEL'; md.voxel_size = vox; md.use_smooth_shade = True; sm = o.modifiers.new('l', 'SMOOTH'); sm.iterations = 1; o.data.materials.append(matfeuille(c)); o.select_set(False); return o
def avion():
    gazon(); cyl(0, 0, .03, .24, .1, 'pierre', 32); cyl(0, 0, .1, .03, .5, 'or_', 14)
    buisson([(0, 0, .78, .17, .74, .17, 0), (0, -.02, .76, .8, .17, .05, 0), (0, .62, .82, .3, .1, .04, 0), (0, .66, 1.02, .05, .12, .22, 0)])
    for x in (-.36, .36): cyl(x, -.24, .6, .075, .2, 'pierre', 20, rx=math.pi / 2).location.z = .68
    for k in range(5): boule(.155, -.42 + k * .17, .86, .03, 'eau2', 1, 2)
    coins(6, ('blanc', 'bleu'), .64, .12)
def roue(x, y, r=.2):
    o = tore(x, y, r + .03, r, .045, 'noir', rx=math.pi / 2)
    for k in range(8): a = k * math.pi / 4; tube([(x, y, r + .03), (x + r * .95 * math.cos(a), y, r + .03 + r * .95 * math.sin(a))], .012, 'or_')
    cyl(x, y, 0, .05, .07, 'or_', 20, rx=math.pi / 2).location.z = r + .03
def voiture():
    for y in (-.34, .34): [roue(x, y) for x in (-.5, .48)]
    boite(0, 0, .2, 1.24, .5, .08, 'noir', .02); boite(-.44, 0, .28, .46, .44, .27, 'rouge', .05); boite(.02, 0, .28, .24, .56, .12, 'rouge', .02); boite(.36, 0, .28, .56, .58, .3, 'rouge', .05); boite(.3, 0, .5, .36, .46, .1, 'bois2', .03); boite(.56, 0, .5, .12, .5, .34, 'bois2', .05)
    boite(-.68, 0, .3, .03, .36, .24, 'or_', .02); [boite(-.7, -.13 + k * .052, .32, .012, .014, .2, 'noir', 0) for k in range(6)]
    for y in (-.25, .25): cyl(-.66, y, 0, .07, .09, 'or_', 24, ry=math.pi / 2).location.z = .5; cyl(-.71, y, 0, .055, .02, mat('lumiere', .9), 24, ry=math.pi / 2).location.z = .5
    boite(-.19, 0, .5, .025, .5, .26, mat('eau2', 0, .2), .008, 0, 0, -.12); tube([(-.05, -.12, .45), (.08, -.12, .66)], .014, 'noir'); tore(.09, -.12, .68, .09, .014, 'bois2', 0, .9)
    for (x, l) in ((-.5, 1), (.48, 1)):
        for y in (-.36, .36): tube([(x - .27, y, .22), (x - .18, y, .44), (x, y, .52), (x + .18, y, .44), (x + .28, y, .24)], .035, 'noir')
    for x in (.3, .62): tube([(x, -.27, .55), (x + .06, -.27, .88)], .012, 'noir'); tube([(x, .27, .55), (x + .06, .27, .88)], .012, 'noir')
    o = boite(.52, 0, .88, .54, .62, .06, '#E8DCC0', .03); coins(9, ('jaune', 'blanc'), .72, .08)
def barbier():
    for i in range(5):
        for j in range(5): boite(-.56 + i * .28, -.56 + j * .28, 0, .27, .27, .03, 'blanc' if (i + j) % 2 else 'noir', .004)
    x, y = -.38, .3; cyl(x, y, .03, .2, .1, 'or_', 32, .15); cyl(x, y, .12, .12, 1.0, 'blanc', 32); cyl(x, y, 1.1, .16, .08, 'or_', 32); boule(x, y, 1.27, .13, mat('lumiere', 1.2)); lampe(x, y, 1.3, 3)
    for (d, c) in ((0, 'rouge'), (math.pi, 'bleu')): tube([(x + .118 * math.cos(d + k * .5), y + .118 * math.sin(d + k * .5), .16 + k * .046) for k in range(21)], .03, c, res=5)
    x, y = .28, -.14; cyl(x, y, .03, .24, .05, 'or_', 36); cyl(x, y, .07, .06, .24, 'fer', 20); boite(x, y, .3, .44, .42, .11, 'rouge', .04); o = boite(x + .02, y + .22, .38, .42, .1, .52, 'rouge', .04, 0, -.18); boite(x + .02, y + .31, .9, .26, .09, .12, 'rouge', .03)
    for s_ in (-1, 1): boite(x + s_ * .25, y - .02, .5, .06, .36, .05, 'blanc', .02); cyl(x + s_ * .25, y - .1, .36, .018, .16, 'fer', 10)
    boite(x, y - .34, .12, .3, .12, .03, 'fer', .01); tube([(x - .1, y - .18, .32), (x - .1, y - .34, .14)], .016, 'fer'); tube([(x + .1, y - .18, .32), (x + .1, y - .34, .14)], .016, 'fer'); feuillage(.62, .62, .12, .13, 8, V, 4); feuillage(-.64, -.62, .1, .1, 7, V, 2)
def portail():
    gazon(1.55, 1.55); boite(0, 0, .02, .8, 1.5, .03, 'gravier', .01)
    for x in (-.62, .62): boite(x, 0, .03, .3, .3, 1.02, 'pierre', .02); boite(x, 0, 1.05, .4, .4, .08, 'pierre2', .02); boule(x, 0, 1.23, .12, 'pierre2'); boite(x, 0, .03, .38, .38, .12, 'pierre2', .02)
    for s_ in (-1, 1):
        xs = [s_ * (.05 + k * .082) for k in range(6)]
        for k, x in enumerate(xs): h = .78 + .035 * k; cyl(x, 0, .1, .016, h, 'noir', 10); cyl(x, 0, .1 + h, .028, .08, 'or_', 10, .002, 0)
        tube([(s_ * .04, 0, .2), (s_ * .47, 0, .2)], .018, 'noir'); tube([(s_ * .04, 0, .82), (s_ * .25, 0, .9), (s_ * .47, 0, .98)], .018, 'noir'); tore(s_ * .25, 0, .55, .1, .014, 'noir', rx=math.pi / 2)
    tube([(-.2, -.035, .62), (0, -.05, .56), (.2, -.035, .62)], .02, 'rouge'); cyl(0, -.07, 0, .1, .035, 'rouge', 28, rx=math.pi / 2).location.z = .55; cyl(0, -.092, 0, .06, .012, 'cire', 24, rx=math.pi / 2).location.z = .55; pass
    haie(-.74, .1, -.74, .7, .3, .14, 2); haie(.74, .1, .74, .7, .3, .14, 5); coins(8, ('blanc', 'cire'), .62, .09) if False else None
def cheval():
    cyl(0, 0, 0, .74, .07, 'bleu', 48); cyl(0, 0, .065, .66, .03, 'or_', 48); [boule(.72 * math.cos(k * math.pi / 8), .72 * math.sin(k * math.pi / 8), .05, .035, 'jaune', 1, 2) for k in range(16)]
    c = 'blanc'; boule(0, .02, .66, .2, c, 1, 3, .86, 1.75); boule(0, -.34, .86, .13, c, 1.6, 3, .8, 1); boule(0, -.46, 1.12, .11, c, 1, 3, .8, 1.5); boule(0, -.6, 1.05, .07, c, .9, 3, .85, 1.1)
    for x in (-.05, .05): cyl(x, -.4, 1.19, .025, .09, c, 10, .004, 0); boule(x * 1.7, -.5, 1.15, .017, 'noir', 1, 2)
    tube([(-.09, -.22, .56), (-.1, -.42, .44), (-.1, -.34, .2)], .045, c); tube([(.09, -.22, .56), (.1, -.5, .52), (.1, -.5, .28)], .045, c); tube([(-.09, .3, .56), (-.1, .4, .36), (-.1, .32, .14)], .05, c); tube([(.09, .3, .56), (.1, .5, .42), (.1, .52, .2)], .05, c)
    for q in ((-.1, -.34, .17), (.1, -.5, .25), (-.1, .32, .13), (.1, .52, .18)): cyl(q[0], q[1], q[2] - .03, .05, .07, 'or_', 14)
    for k in range(6): boule(0, -.29 + k * -.012, .84 + k * .075, .06, 'rouge', 1, 2, .6)
    tube([(0, .36, .74), (0, .52, .72), (0, .6, .5), (0, .56, .34)], .05, 'rouge'); boule(0, .02, .78, .15, 'rouge', .55, 3, 1.25, 1.1); boule(0, .02, .84, .1, 'or_', .5, 3, 1, 1.2); tube([(-.1, -.45, 1.08), (-.12, -.25, 1.0), (-.08, -.02, .9)], .012, 'or_'); tube([(.1, -.45, 1.08), (.12, -.25, 1.0), (.08, -.02, .9)], .012, 'or_')
    cyl(0, .02, .09, .028, 1.5, 'or_', 16); boule(0, .02, 1.62, .07, 'or_'); coins(5, ('rouge', 'jaune'), .72, .08)
def photo():
    gazon(); 
    for a in (.5, 2.6, 4.71): tube([(.52 * math.cos(a) - .1, .52 * math.sin(a), .03), (-.1 + .06 * math.cos(a), .06 * math.sin(a), .84)], .03, 'bois2')
    boite(-.1, 0, .82, .3, .3, .05, 'or_', .01); boite(-.1, .2, .87, .5, .1, .5, 'bois', .02); [boite(-.1, .12 - k * .05, .9 + k * .018, .4 - k * .035, .035, .42 - k * .035, 'noir', .004) for k in range(6)]; boite(-.1, -.2, .98, .24, .06, .26, 'bois', .015); cyl(-.1, -.27, 0, .085, .12, 'or_', 28, rx=math.pi / 2).location.z = 1.11; cyl(-.1, -.335, 0, .06, .012, mat('bleu2', 0, .15), 24, rx=math.pi / 2).location.z = 1.11
    o = boule(-.1, .3, 1.24, .3, 'noir', .62, 3, .95, .75); boite(-.1, .42, .86, .5, .05, .4, 'noir', .03, 0, .12)
    for (x, y, r, c) in ((.52, .3, .25, '#B98E5E'), (.56, -.2, -.1, '#8FA0B8')): boite(x, y, .05, .05, .36, .46, 'or_', .01, 0, 0, -.25); boite(x + .03, y, .095, .02, .28, .37, c, .002, 0, 0, -.25); boule(x + .0, y, .3, .075, 'blanc', 1, 2, .35); boule(x + .035, y, .15, .1, 'blanc', .6, 2, .3, 1.1)
    coins(7, ('rose', 'blanc'), .68, .09)
def pompe():
    boite(0, 0, 0, 1.4, 1.4, .05, 'pierre2', .03); x = -.18; cyl(x, .1, .04, .3, .1, 'pierre', 32); boite(x, .1, .12, .38, .34, .86, 'rouge', .06); boite(x, .1, .96, .44, .4, .07, 'blanc', .025); cyl(x, .1, 1.02, .07, .08, 'or_', 20); boule(x, .1, 1.24, .17, mat('blanc', .5), 1); cyl(x, -.085, 0, .13, .03, 'blanc', 32, rx=math.pi / 2).location.z = .76; tube([(x, -.11, .76), (x + .07, -.11, .82)], .01, 'noir'); boite(x, -.08, .34, .24, .02, .2, 'blanc', .01); boite(x, -.095, .4, .18, .01, .03, 'rouge', 0)
    tube([(x + .2, .1, .62), (x + .42, .05, .6), (x + .46, -.06, .28), (x + .34, -.12, .2), (x + .24, -.02, .42)], .024, 'noir'); boite(x + .225, -.0, .42, .05, .07, .16, 'fer', .01)
    cyl(.44, .42, .05, .13, .28, 'bleu', 24); cyl(.44, .42, .33, .05, .05, 'or_', 16); tube([(.44, .36, .33), (.5, .28, .4), (.56, .2, .42)], .018, 'or_'); roue(.5, -.42, .15); feuillage(-.6, -.58, .13, .12, 8, V, 4); fleurs(-.6, -.6, .24, .09, 5, ['cire', 'jaune'], 3, .03); feuillage(-.6, .6, .12, .11, 8, V, 9)
def liberte():
    gazon(); cyl(0, 0, .02, .5, .05, 'terre', 40); tube([(0, 0, .04), (.02, 0, .5), (-.01, 0, .95)], .07, 'bois2'); feuillage(0, 0, 1.28, .5, 30, ['feuille2', 'feuille', '#86B865'], 12)
    for (z, c) in ((.42, 'bleu'), (.5, 'blanc'), (.58, 'rouge')): tore(.01, 0, z, .075, .035, c)
    for (a, c) in ((-2.3, 'bleu'), (-1.57, 'blanc'), (-.85, 'rouge'), (-.1, 'bleu'), (3.0, 'rouge')): tube([(.3 * math.cos(a), .3 * math.sin(a), 1.0), (.46 * math.cos(a), .46 * math.sin(a), .84), (.47 * math.cos(a), .47 * math.sin(a), .56)], .02, c)
    cyl(0, -.47, 0, .13, .03, 'bleu', 28, rx=math.pi / 2).location.z = 1.28; cyl(0, -.495, 0, .09, .03, 'blanc', 28, rx=math.pi / 2).location.z = 1.28; cyl(0, -.52, 0, .05, .03, 'rouge', 24, rx=math.pi / 2).location.z = 1.28
    for k in range(14): a = k * 2 * math.pi / 14; boite(.66 * math.cos(a), .66 * math.sin(a), .03, .05, .05, .3, 'blanc', .012, a)
    tore(0, 0, .24, .66, .016, 'blanc'); tore(0, 0, .14, .66, .016, 'blanc')
def stele():
    gazon(); cyl(0, 0, .02, .5, .08, 'pierre2', 8, lisse=False); boite(0, 0, .1, .56, .56, .22, 'pierre', .025); boite(0, 0, .32, .64, .64, .05, 'pierre2', .015); o = boite(0, 0, .37, .38, .38, .9, 'pierre', .015)
    for v in o.data.vertices:
        if v.co.z > 0: v.co.x *= .68; v.co.y *= .68
    cyl(0, 0, 1.27, .183, .17, 'or_', 4, .004, .004, rz=math.pi / 4, lisse=False); boite(0, -.29, .15, .3, .02, .12, 'or_', .006); cyl(0, -.168, 0, .09, .02, 'or_', 28, rx=-math.pi / 2 + .07).location.z = .78; coins(2, ('rose', 'blanc', 'jaune'), .6, .14)
def colonne():
    gazon(); cyl(0, 0, .02, .46, .07, 'pierre2', 8, lisse=False); boite(0, 0, .09, .5, .5, .12, 'pierre', .02); cyl(0, 0, .2, .2, .07, 'pierre2', 32); cyl(0, 0, .26, .155, .86, 'pierre', 20, .135, lisse=False); cyl(0, 0, 1.11, .2, .06, 'pierre2', 32); boite(0, 0, 1.16, .44, .44, .07, 'pierre', .015)
    boule(0, 0, 1.36, .15, 'or_'); tore(0, 0, 1.36, .155, .016, 'or_', .9, .3); feuillage(0, 0, .2, .1, 1, V, 2) if False else None
    for k in range(13): a = k * .62; x, y = .175 * math.cos(a), .175 * math.sin(a); boule(x, y, .3 + k * .062, .04, ['feuille', 'feuille2', 'feuille3'][k % 3], .8, 2)
    coins(9, ('violet', 'blanc'), .62, .13)
def arche():
    gazon(); boite(0, 0, .03, .62, 1.5, .02, 'gravier', .01); R = random.Random(8)
    for y in (-.2, .2): tube([(-.46, y, .03), (-.46, y, .8), (-.3, y, 1.13), (0, y, 1.26), (.3, y, 1.13), (.46, y, .8), (.46, y, .03)], .026, 'blanc')
    for x in (-.46, .46): [boite(x, 0, .22 + k * .2, .025, .4, .025, 'blanc', .005) for k in range(4)]
    for k in range(5): a = .5 + k * .535; boite(.44 * math.cos(a), 0, .78 + .48 * math.sin(a), .025, .4, .025, 'blanc', .005)
    for k in range(25):
        t = k / 24; 
        if t < .3: x, z = -.46, .1 + t / .3 * .7
        elif t > .7: x, z = .46, .1 + (1 - t) / .3 * .7
        else: a = math.pi * (1 - (t - .3) / .4); x, z = .46 * math.cos(a), .8 + .47 * math.sin(a)
        for y in (-.2, .2): feuillage(x, y + R.uniform(-.04, .04), z, .075, 4, V, k); (boule(x + R.uniform(-.05, .05), y - .075, z + R.uniform(-.03, .05), .038, ['rose2', 'blanc', 'rose'][k % 3], 1, 2) if (k + (y > 0)) % 2 else None); boule(x + .075, y + R.uniform(-.04, .04), z + .01, .034, ['rose', 'rose2'][k % 2], 1, 2) if k % 3 == 0 else None
    coins(6, ('rose', 'blanc'), .68, .1)
def horloge():
    boite(0, 0, 0, 1.5, 1.5, .03, 'pierre', .015); cyl(0, 0, .03, .3, .09, 'pierre2', 8, lisse=False); cyl(0, 0, .11, .1, .1, 'noir', 20, .07); cyl(0, 0, .2, .045, .78, 'noir', 16); cyl(0, 0, .55, .07, .04, 'or_', 20); cyl(0, 0, .96, .09, .05, 'or_', 20)
    boite(0, 0, 1.0, .44, .44, .44, 'bleu2', .05); cyl(0, 0, 1.44, .3, .14, 'noir', 4, .06, rz=math.pi / 4, lisse=False); boule(0, 0, 1.62, .05, 'or_')
    cyl(0, -.225, 0, .17, .03, 'blanc', 36, rx=math.pi / 2).location.z = 1.22; tore(0, -.24, 1.22, .17, .018, 'or_', rx=math.pi / 2); tube([(0, -.25, 1.22), (0, -.25, 1.34)], .012, 'noir'); tube([(0, -.25, 1.22), (.075, -.25, 1.25)], .014, 'noir')
    cyl(.225, 0, 0, .17, .03, 'blanc', 36, ry=math.pi / 2).location.z = 1.22; tore(.24, 0, 1.22, .17, .018, 'or_', ry=math.pi / 2); tube([(.25, 0, 1.22), (.25, 0, 1.34)], .012, 'noir'); tube([(.25, 0, 1.22), (.25, .075, 1.25)], .014, 'noir')
    for (x, y) in ((-.52, -.5), (.52, -.5), (-.52, .5), (.52, .5)): boite(x, y, .03, .28, .28, .2, 'bleu', .015); feuillage(x, y, .27, .13, 9, V, 3); fleurs(x, y - .02, .36, .11, 6, ['jaune', 'blanc'], 5, .03)
# ---------- Boutique, suite ----------
def morris():
    cyl(0, 0, 0, .33, .07, 'pierre', 32); cyl(0, 0, .06, .27, .86, '#2E5E4A', 36); cyl(0, 0, .9, .34, .06, '#2E5E4A', 36); o = boule(0, 0, .95, .31, '#2E5E4A', .62); boule(0, 0, 1.17, .05, 'or_', 1.3, 2); tore(0, 0, .93, .335, .014, 'or_')
    for (a, c, b) in ((-1.57, 'blanc', 'rouge'), (-.1, 'jaune', 'bleu')):
        for k in range(7): q = a + (k - 3) * .14; boite(.272 * math.cos(q), .272 * math.sin(q), .2, .052, .012, .58, c, 0, q + math.pi / 2)
        for k in range(5): q = a + (k - 2) * .14; boite(.28 * math.cos(q), .28 * math.sin(q), .62, .045, .012, .07, b, 0, q + math.pi / 2); boite(.28 * math.cos(q), .28 * math.sin(q), .5, .045, .012, .025, 'noir', 0, q + math.pi / 2); boite(.28 * math.cos(q), .28 * math.sin(q), .42, .045, .012, .025, 'noir', 0, q + math.pi / 2)
def dirigeable():
    cyl(0, 0, 0, .4, .035, 'herbe', 32)
    for k in range(5): x = -.32 + k * .16; cyl(x, -.24, .03, .024, .42 + .05 * (k % 2), 'bois2', 10); cyl(x, -.24, .44 + .05 * (k % 2), .024, .2, 'fer', 10, .002, 0)
    for z in (.16, .34): boite(0, -.24, z, .78, .035, .05, 'bois', .005)
    boule(0, .08, 1.0, .25, 'blanc', 1, 4, 1.75, 1); 
    for d in (-.18, .0, .18): r = .25 * math.sqrt(max(0, 1 - (d / .4375) ** 2)); tore(d, .08, 1.0, r + .003, .016, 'rouge', ry=math.pi / 2)
    for (dy, dz) in ((0, .14), (0, -.14), (.14, 0), (-.14, 0)): boite(.4, .08 + dy, 1.0 + dz - .07, .15, .02 if dy == 0 else .16, .16 if dy == 0 else .02, 'rouge', .005)
    boite(-.03, .08, .62, .3, .14, .1, 'bois', .03); tube([(-.14, .08, .7), (-.14, .08, .8)], .01, 'noir'); tube([(.08, .08, .7), (.08, .08, .8)], .01, 'noir'); tube([(.0, .08, .62), (.05, .12, .3), (.0, .14, .03)], .008, 'bois2'); cyl(.0, .14, .03, .05, .05, 'pierre', 16)
def chene():
    cyl(0, 0, 0, .86, .04, 'herbe', 48); R = random.Random(4)
    tube([(0, 0, 0), (.03, 0, .4), (-.02, .02, .85)], .17, 'bois2')
    for a in (.4, 1.9, 3.2, 4.6, 5.6): tube([(0, 0, .2), (.2 * math.cos(a), .2 * math.sin(a), .08), (.36 * math.cos(a), .36 * math.sin(a), .03)], .06, 'bois2', pointe=(1.2, .9, .3))
    for (a, h) in ((.3, 1.1), (2.2, 1.15), (4.1, 1.05)): tube([(0, 0, .65), (.28 * math.cos(a), .28 * math.sin(a), .9), (.45 * math.cos(a), .45 * math.sin(a), h)], .07, 'bois2')
    buisson([(0, 0, 1.45, .52, .52, .4, 0), (.42, .1, 1.24, .36, .36, .28, 0), (-.42, -.05, 1.26, .36, .36, .28, 0), (.05, -.42, 1.22, .36, .34, .27, 0), (0, .42, 1.3, .36, .36, .28, 0)], .03, ['feuille2', 'feuille', '#7FA75A'])
    for a in (-2.2, -.95, .1): x, y = .58 * math.cos(a), .58 * math.sin(a); boite(x, y, .12, .3, .15, .045, 'bois', .012, a + math.pi / 2) ; boite(x + .1 * math.sin(a), y - .1 * math.cos(a), .03, .05, .12, .09, 'bois2', .005, a + math.pi / 2); boite(x - .1 * math.sin(a), y + .1 * math.cos(a), .03, .05, .12, .09, 'bois2', .005, a + math.pi / 2)

def lavande():
    boite(0, 0, 0, .94, .74, .09, 'pierre', .025); boite(0, 0, .07, .84, .64, .04, 'terre', .01)
    for r in range(3):
        for k in range(5): x = -.34 + k * .17; y = -.21 + r * .21; feuillage(x, y, .15, .085, 5, ['#8FA383', '#A7B798', '#6E8467'], k + r * 5); R = random.Random(k * 7 + r); [boule(x + R.uniform(-.07, .07), y + R.uniform(-.05, .05), .27 + R.uniform(-.02, .06), .021, ['violet', '#A994EE', '#7560C8'][q % 3], 2.1, 2) for q in range(7)]
def conifere(x=0, y=0, h=1.25, r=.4, neige=False, g=1, et=4):
    cyl(x, y, 0, .07, h * .25, 'bois2', 14); R = random.Random(g)
    for k in range(et):
        t = k / et; z = h * (.14 + t * .72); q = r * (1 - t * .68); o = cyl(x, y, z, q, h * .36, matfeuille(['#4F8160', '#6C9C74', '#35604A']), 22, .01, 0)
        for v in o.data.vertices:
            if v.co.z < 0: a = math.atan2(v.co.y, v.co.x); v.co.z += .03 * math.sin(a * 6 + k); f = 1 + .07 * math.sin(a * 6 + k + 1); v.co.x *= f; v.co.y *= f
        if neige:
            n_ = cyl(x, y, z + h * .1, q * .8, h * .285, '#F3F6FC', 22, .008, 0)
            for v in n_.data.vertices:
                if v.co.z < 0: a = math.atan2(v.co.y, v.co.x); v.co.z += .035 * math.sin(a * 5 + k * 2); f = 1 + .1 * math.sin(a * 6 + k + 1); v.co.x *= f; v.co.y *= f
def pin(): cyl(0, 0, 0, .34, .04, 'herbe2', 36); conifere(0, 0, 1.45, .44, g=3, et=5)
def parasol():
    boule(0, 0, .0, .46, '#EBD3A2', .16, 3); tube([(0, .05, .02), (.02, .05, 1.12)], .025, 'blanc')
    for k in range(8):
        a0, a1 = k * math.pi / 4, (k + 1) * math.pi / 4; poly([(.5 * math.cos(a0), .05 + .5 * math.sin(a0), .9), (.5 * math.cos(a1), .05 + .5 * math.sin(a1), .9), (.26 * math.cos(a1), .05 + .26 * math.sin(a1), 1.06), (.26 * math.cos(a0), .05 + .26 * math.sin(a0), 1.06)], 'blanc' if k % 2 else 'cire', .02); poly([(.26 * math.cos(a0), .05 + .26 * math.sin(a0), 1.06), (.26 * math.cos(a1), .05 + .26 * math.sin(a1), 1.06), (0.01, .05, 1.14)], 'blanc' if k % 2 else 'cire', .02)
    boule(0.02, .05, 1.16, .035, 'or_', 1, 2); boite(.12, -.25, .07, .5, .2, .02, 'bleu', .006, .2); boite(-.02, -.27, .09, .12, .16, .05, 'blanc', .01, .2); boite(.2, -.22, .09, .16, .12, .035, 'rouge', .006, .5)
def bonhomme():
    boule(0, 0, 0, .44, '#F3F6FC', .14, 3); boule(0, 0, .27, .29, '#F6F8FD'); boule(0, 0, .66, .2, '#F6F8FD'); boule(0, -.01, .95, .15, '#F6F8FD')
    boule(0, .02, .42, .315, 'noir', 1.22, 4, 1, .98); boule(0, -.06, .42, .3, '#F6F8FD', 1.2, 4, .6, 1.02); boite(0, -.24, .66, .09, .03, .15, 'blanc', .008, 0, -.2)
    cyl(0, -.17, 0, .026, .16, 'cire', 12, .004, rx=math.pi / 2).location = (0, -.2, .95)
    for x in (-.055, .055): boule(x, -.135, 1.0, .018, 'noir', 1, 2)
    cyl(0, 0, 1.06, .14, .1, 'noir', 28); tore(0, 0, 1.08, .142, .014, 'or_')
    for s_ in (-1, 1): tube([(s_ * .26, -.03, .66), (s_ * .42, -.1, .78), (s_ * .5, -.12, .92)], .018, 'bois2')
def mare():
    boule(0, 0, 0, .96, 'herbe', .05, 4); o = boule(0, 0, .012, .76, 'pierre2', .06, 4); cyl(0, 0, .03, .68, .03, mat('eau', 0, .12), 48, bis=0); R = random.Random(3)
    for k in range(22): a = k * 2 * math.pi / 22; boule(.73 * math.cos(a), .73 * math.sin(a), .05, R.uniform(.06, .1), ['pierre', 'pierre2', 'socle'][k % 3], .7, 2)
    for (x, y, r, f) in ((-.28, -.2, .14, 1), (.12, -.36, .11, 0), (.3, .12, .15, 1), (-.1, .25, .1, 0), (-.42, .12, .09, 0)):
        cyl(x, y, .058, r, .014, 'feuille2', 24)
        if f: fleurs(x, y, .1, .06, 6, ['rose2', 'blanc'], 3, .035); boule(x, y, .12, .025, 'jaune', 1, 2)
    for k in range(9): x, y = .42 + R.uniform(-.1, .14), .5 + R.uniform(-.1, .1); h = R.uniform(.4, .62); tube([(x, y, .03), (x + .02, y, h)], .012, 'feuille'); cyl(x + .02, y, h - .02, .025, .12, 'bois2', 10)
    boule(-.28, -.18, .115, .05, '#8FBF5A', .8, 2); [boule(-.3 + q * .04, -.215, .155, .016, 'blanc', 1, 2) for q in (0, 1)]
# ---------- Ce qui pousse tout seul dans chaque biome ----------
def brins(n, h, c, r=.09, e=.016, g=1, pench=.35):
    R = random.Random(g)
    for k in range(n): a = k * 2.4; d = r * math.sqrt(k / n); x, y = d * math.cos(a), d * math.sin(a); H = h * R.uniform(.7, 1.1); tube([(x, y, 0), (x * (1 + pench), y * (1 + pench), H * .6), (x * (1 + pench * 2.6), y * (1 + pench * 2.6), H)], e * 1.5 * R.uniform(.8, 1.1), c[k % len(c)], res=5, pointe=(.75, 1, .06))
def d_touffe(): brins(9, .2, ['#86AE62', '#72A055', '#9ABF74'])
def d_fleurette(): brins(6, .14, ['#86AE62', '#72A055'], .07); fleurs(0, 0, .17, .1, 5, ['blanc', 'jaune'], 3, .032)
def d_caillou(): boule(0, 0, .05, .13, '#C7AE8E', .7, 2); boule(.13, -.05, .03, .07, '#D6BF9F', .7, 2)
def d_seche(): brins(10, .24, ['#CDB878', '#B9A562', '#DDCB90'], .08, .013, 4, .5)
def d_lavandine(): feuillage(0, 0, .08, .1, 6, ['#8FA383', '#A7B798', '#6E8467'], 3); R = random.Random(2); [boule(R.uniform(-.09, .09), R.uniform(-.07, .07), .2 + R.uniform(-.02, .06), .022, ['violet', '#A994EE'][q % 2], 2.1, 2) for q in range(9)]
def d_fougere(): brins(9, .24, ['#4F8160', '#3F6E50', '#68986F'], .1, .028, 6, .9)
def d_champignon():
    for (x, y, h, r) in ((0, 0, .13, .1), (.13, -.05, .08, .065)): cyl(x, y, 0, .032, h, 'blanc', 12); boule(x, y, h, r, 'rouge', .62, 3); [boule(x + r * .6 * math.cos(a), y + r * .6 * math.sin(a), h + r * .42, r * .16, 'blanc', .6, 1) for a in (-2.4, -1, .6)]
def d_sapinet(): conifere(0, 0, .8, .27, g=2)
def d_souche(): cyl(0, 0, 0, .15, .17, 'bois2', 20, .13); cyl(0, 0, .165, .115, .012, '#D9B27C', 20); tore(0, 0, .175, .06, .006, 'bois'); brins(5, .12, ['#4F8160'], .06, .012, 3); 
def d_oyat(): brins(12, .34, ['#A9B77C', '#C4C98F', '#93A56B'], .09, .013, 8, .55)
def d_coquillage(): boule(0, 0, .03, .08, 'rose2', .5, 3, 1, 1.15); [boite(-.05 + k * .025, -.01, .035, .008, .14, .04, 'rose', .002) for k in range(5)]; boule(.13, -.03, .02, .035, 'blanc', .6, 2)
def d_galet(): boule(0, 0, .04, .12, '#B9B4AE', .5, 3, 1.2, .9); boule(.14, .03, .03, .07, '#D8D2C8', .55, 3); boule(.05, -.12, .025, .05, '#9EA0A6', .55, 3)
def d_sapinneige(): conifere(0, 0, .95, .31, True, 5)
def d_rocneige(): boule(0, 0, .08, .17, '#8E96AC', .8, 2); boule(-.01, .01, .17, .125, '#F6F8FD', .5, 3)
def d_congere(): boule(0, 0, 0, .24, '#FBFCFF', .42, 3, 1.25, .9); boule(.2, -.06, 0, .13, '#FBFCFF', .45, 3)
DECORS = ['touffe', 'fleurette', 'caillou', 'seche', 'lavandine', 'fougere', 'champignon', 'sapinet', 'souche', 'oyat', 'coquillage', 'galet', 'sapinneige', 'rocneige', 'congere']
AVANT = []
def sur_socle(f, dore=False, k=1.0):
    def g():
        f(); obs = list(bpy.context.scene.objects); piv = bpy.data.objects.new('piv', None); bpy.context.collection.objects.link(piv)
        for o in obs:
            if o.parent is None: o.parent = piv
        piv.location.z = .075; piv.scale = (k, k, k); socle(dore)
    return g
MON4 = dict(wagonnet=(wagonnet, 1.08), kiosque=(kiosque, 1.08), bac=(bac, .98), canal=(canal2, .99), justice=(justice, 1.2), code=(code2, 1.05), chevalet=(chevalet2, 1.05), urne=(urne2, 1.05), lettres=(boite2, 1.05), pioche=(pioche2, 1.05), paravent=(paravent, 1.05), avion=(avion, 1.02), voiture=(voiture, 1.02), barbier=(barbier, 1.08), portail=(portail, 1.02), cheval=(cheval, 1.0), photo=(photo, 1.05), pompe=(pompe, 1.08), liberte=(liberte, 1.0), stele=(stele, 1.08), colonne=(colonne, 1.05), arche=(arche, 1.02), horloge=(horloge, 1.05))


# ---------- Les cases de terrain ----------
SOLS = dict(prairie='#A6CB74', sousbois='#77A566', neige='#CCD7E8', garrigue='#DEC886', rivage='#F1DDAA', mer='#6CC2D8')
def en(f, x, y, k=1, rz=0, *a):
    av = set(bpy.context.scene.objects); f(*a); piv = bpy.data.objects.new('e', None); bpy.context.collection.objects.link(piv)
    for o in set(bpy.context.scene.objects) - av - {piv}:
        if o.parent is None: o.parent = piv
    piv.location = (x, y, 0); piv.scale = (k, k, k); piv.rotation_euler = (0, 0, rz)
def motte(x, y, r, c, h=.16, sx=1, sy=1, rz=0): o = boule(x, y, -r * h * .25, r, c, h, 4, sx, sy); o.rotation_euler = (0, 0, rz); return o
def base(b): boite(0, 0, -.03, 1.006, 1.006, .03, mat(SOLS[b], 0, .12 if b == 'mer' else .95), 0)
def herbes(x, y, c=('#8DB75C', '#7CA84F', '#B3D47F'), h=.13, n=6, g=1): en(brins, x, y, 1, 0, n, h, list(c), .05, .013, g, .6)
def petites(x, y, n, c, g=1, s=.026, z=.02): fleurs(x, y, z, .06, n, c, g, s)
def s_prairie(v):
    base('prairie'); R = random.Random(v * 7 + 1)
    for (x, y, r, a) in (((-.3, .28, .2, 1.3), (.3, -.3, .16, 1.1)), ((-.2, -.25, .26, 1.4), (.28, .25, .2, 1)), ((.22, -.12, .28, 1.2), (-.3, .3, .17, 1.2)), ((-.05, .1, .3, 1.35), (.33, -.33, .13, 1)))[v]: motte(x, y, r, '#B3D582', .1, a, 1, .5)
    pts = [[(-.38, -.36), (.38, .36), (.4, -.05)], [(-.35, .1), (.1, -.38), (.38, -.1), (-.05, .36)], [(-.36, -.3), (-.12, .36), (.38, .32), (.05, -.4)], [(-.4, -.1), (-.2, -.38), (.38, .1), (.15, .4), (-.38, .38)]][v]
    for k, (x, y) in enumerate(pts): herbes(x, y, g=k + v)
    if v == 1: petites(.12, .08, 5, ['blanc', 'jaune'], 2); petites(-.3, -.3, 3, ['blanc'], 5)
    if v == 2: en(d_caillou, .3, .05, .7); petites(-.1, -.12, 4, ['rose2', 'blanc'], 3); motte(-.34, .02, .07, '#8DB75C', .8)
    if v == 3: petites(.2, -.2, 6, ['blanc', 'jaune', 'rose2'], 4); petites(-.12, .18, 4, ['jaune'], 6); boule(.38, -.3, .03, .05, '#D9CDB8', .7, 2); boule(-.02, -.3, .025, .035, '#D9CDB8', .7, 2)
def s_sousbois(v):
    base('sousbois')
    for (x, y, r) in (((.3, .3, .18),), ((-.22, .2, .26), (.3, -.28, .18)), ((.2, .2, .24), (-.3, -.28, .2)), ((0, 0, .32),))[v]: motte(x, y, r, '#87B573', .16, 1.2)
    V2 = ('#5E8F52', '#4F8049', '#7BAA66')
    for k, (x, y) in enumerate([[(-.38, -.35), (.38, -.38)], [(-.38, -.2), (.4, .3)], [(.38, -.1), (-.38, .32), (0, -.4)], [(-.38, .36), (.4, -.35)]][v]): herbes(x, y, V2, .16, 7, k + v)
    R = random.Random(v + 3)
    for k in range((3, 9, 9, 7)[v]): x, y = R.uniform(-.42, .42), R.uniform(-.42, .42); boule(x, y, .012, .028, ['#C98A4B', '#B5703A', '#D9A65C'][k % 3], .25, 2, 1.5)
    if v == 1: en(d_champignon, .1, -.12, .8); en(d_fougere, -.3, .33, .7)
    if v == 2: en(d_souche, -.08, .05, .8); en(d_fougere, .32, .32, .6)
    if v == 3: en(d_fougere, -.14, .06, .95); en(d_fougere, .22, -.16, .75); en(d_champignon, .28, .26, .6); boule(-.34, -.26, .03, .075, '#9DA59A', .7, 2)
def s_neige(v):
    base('neige')
    for (x, y, r, a) in (((-.34, .32, .17, 1.2), (.34, -.34, .15, 1)), ((-.22, .2, .28, 1.2), (.26, -.22, .22, 1), (.34, .32, .13, 1)), ((.16, .2, .3, 1.1), (-.28, -.2, .22, 1.2), (.34, -.34, .12, 1)), ((-.28, -.28, .2, 1), (.3, .3, .19, 1.1), (-.3, .3, .16, 1), (.28, -.28, .15, 1)))[v]: motte(x, y, r, '#FBFCFF', .5, a, 1, .6)
    sec = ('#C9B878', '#DCCB8E', '#B7A566')
    for k, (x, y) in enumerate([[(.36, .36)], [(.02, -.38)], [(-.36, .3), (.1, -.36)], [(0, .02), (-.02, -.4)]][v]): herbes(x, y, sec, .15, 5, k + v)
    if v == 1: boule(-.36, -.34, .03, .085, '#A9AEC2', .65, 2); petites(.06, .06, 3, ['rouge'], 2, .024)
    if v == 2: boule(-.06, -.02, .03, .07, '#B8BCCB', .65, 2); boule(.04, -.06, .025, .045, '#9EA4BA', .65, 2)
    if v == 3: petites(.02, .1, 5, ['rouge'], 3, .024); boule(.02, .38, .02, .06, '#A9AEC2', .65, 2)
def s_garrigue(v):
    base('garrigue'); oc = ('#C6AE62', '#B59B50', '#D8C47E')
    for (x, y, r) in (((.3, -.3, .17),), ((-.2, -.2, .26), (.28, .3, .17)), ((.2, .1, .27),), ((-.1, .15, .3), (.32, -.3, .15)))[v]: motte(x, y, r, '#E8D598', .1, 1.3, 1, .4)
    for k, (x, y) in enumerate([[(-.38, .34), (.38, .3)], [(.36, -.1), (-.36, .36), (0, -.4)], [(-.34, -.3), (.38, .36)], [(-.38, -.1), (.1, -.38)]][v]): herbes(x, y, oc, .17, 7, k + v)
    if v == 1: en(d_lavandine, .1, .05, .9); boule(-.34, -.3, .03, .07, '#CBB79A', .65, 2)
    if v == 2: en(d_caillou, .05, -.05, 1.1); boule(-.3, .2, .03, .09, '#D9C7AA', .6, 2); herbes(.3, -.3, ('#8FA383', '#A7B798'), .12, 7, 9)
    if v == 3: en(d_lavandine, -.16, -.12, .8); en(d_lavandine, .22, .2, .95); boule(.34, -.02, .03, .06, '#CBB79A', .65, 2)
def s_rivage(v):
    base('rivage')
    for (x, y, r, a) in (((.3, .3, .2, 1.6),), ((-.15, .2, .28, 1.5), (.3, -.28, .17, 1.4)), ((.1, -.1, .32, 1.4),), ((-.25, -.2, .24, 1.5), (.25, .28, .2, 1.4)))[v]: motte(x, y, r, '#F8E9C2', .09, a, .8, .5)
    for k, (x, y) in enumerate([[(-.38, .36)], [(.38, .1), (-.38, -.3)], [(-.34, .34), (.38, -.36)], [(.02, .02), (-.38, .36)]][v]): herbes(x, y, ('#B9C187', '#CFD3A0', '#A2B077'), .2, 6, k + v)
    if v == 1: en(d_coquillage, .05, -.06, .85); boule(.36, .36, .02, .05, '#C9C0B2', .55, 2)
    if v == 2: en(d_galet, -.05, .1, .8); boule(.3, .22, .02, .03, 'rose2', .5, 2)
    if v == 3:
        for k in range(5): a = k * 2 * math.pi / 5; boite(.24 + .045 * math.cos(a), -.22 + .045 * math.sin(a), .0, .09, .035, .03, 'cire', .012, a)
        en(d_coquillage, -.3, -.05, .6)
def vague(x, y, l=.2, rz=0, c='#B5E6EE'): tube([(x - l * .5, y, .004), (x - l * .22, y + .03, .004), (x, y, .004), (x + l * .24, y + .03, .004), (x + l * .5, y, .004)], .008, c, res=6)
def s_mer(v):
    base('mer')
    for (x, y, l) in (((-.24, .22, .2), (.22, -.2, .18)), ((-.1, .3, .24), (.26, .02, .18), (-.26, -.24, .2)), ((.2, .26, .2), (-.25, .0, .22), (.1, -.32, .2)), ((-.28, .3, .18), (.3, -.3, .2)))[v]: vague(x, y, l)
    for (x, y, r) in (((.1, .1, .0),), ((.1, -.2, .16),), ((-.05, .15, .0),), ((.0, .0, .24),))[v]:
        if r: motte(x, y, r, mat('#86D0E0', 0, .12), .02, 1.6, 1, .5)
    if v == 2: boule(.16, -.02, .0, .1, '#9AA3AE', .9, 3); boule(.27, -.07, .0, .06, '#B4BAC1', .8, 2); tore(.19, -.03, .003, .17, .008, '#D9F4F7')
    if v == 3:
        for (x, y, r) in ((-.12, -.05, .1), (.08, .1, .08), (.13, -.1, .065)): cyl(x, y, .004, r, .012, 'feuille2', 20)
        fleurs(-.12, -.05, .04, .04, 5, ['rose2', 'blanc'], 3, .03)
# ---------- Ruisseau et allée : 16 raccords (1 : x+, 2 : y+, 4 : x-, 8 : y-) ----------
DIRS = {1: (1, 0), 2: (0, 1), 4: (-1, 0), 8: (0, -1)}
def trace(mk):
    """Points du tracé, de bord à bord, avec un peu de sinuosité."""
    d = [DIRS[b] for b in (1, 2, 4, 8) if mk & b]; L = []
    if len(d) == 2 and d[0][0] * d[1][0] + d[0][1] * d[1][1] == 0:
        cx, cy = (d[0][0] + d[1][0]) * .5, (d[0][1] + d[1][1]) * .5; a0 = math.atan2(d[0][1] * .5 - cy, d[0][0] * .5 - cx); a1 = math.atan2(d[1][1] * .5 - cy, d[1][0] * .5 - cx); da = (a1 - a0 + math.pi) % (2 * math.pi) - math.pi
        L.append([(cx + .5 * math.cos(a0 + da * k / 14), cy + .5 * math.sin(a0 + da * k / 14)) for k in range(15)])
    elif len(d) == 2:
        x = d[0][0] != 0; L.append([((k / 14 - .5), .055 * math.sin(k / 14 * 2 * math.pi)) if x else (.055 * math.sin(k / 14 * 2 * math.pi), (k / 14 - .5)) for k in range(15)])
    else:
        for q in d: L.append([(q[0] * .5 * k / 8, q[1] * .5 * k / 8) for k in range(9)])
        if len(d) < 2: L.append([(0, 0)])
    return L
def ruban(L, r, z, m, rond=0):
    """Une seule surface par bande : deux faces superposées au même niveau sortent en noir."""
    from shapely.geometry import LineString, Point, box as carre
    from shapely.ops import unary_union
    f = unary_union([LineString(l).buffer(r, 12) if len(l) > 1 else Point(l[0]).buffer(r + rond, 24) for l in L] + ([Point(0, 0).buffer(r + rond, 24)] if rond else [])).intersection(carre(-.502, -.502, .502, .502))
    for g in (f.geoms if hasattr(f, 'geoms') else [f]):
        bm = bmesh.new(); ar = []
        for an in [g.exterior, *g.interiors]:
            p = [bm.verts.new((x, y, z)) for (x, y) in list(an.coords)[:-1]]; ar += [bm.edges.new((a, b)) for a, b in zip(p, p[1:] + p[:1])]
        bmesh.ops.triangle_fill(bm, use_beauty=True, use_dissolve=False, edges=ar); bmesh.ops.recalc_face_normals(bm, faces=bm.faces[:])
        if sum(x.normal.z for x in bm.faces) < 0: bmesh.ops.reverse_faces(bm, faces=bm.faces[:])
        me = bpy.data.meshes.new('b'); bm.to_mesh(me); bm.free(); o = bpy.data.objects.new('b', me); bpy.context.collection.objects.link(o); fin(o, m)
def ruisseau(mk):
    L = trace(mk); seul = .06 if bin(mk).count('1') < 2 else 0
    ruban(L, .25, .006, '#DCCBA6', seul); ruban(L, .2, .011, mat('#5DB9D2', 0, .1), seul); ruban(L, .1, .0135, mat('#83D0E0', 0, .1), seul)
    R = random.Random(mk + 1)
    for l in L:
        for k in range(2, len(l) - 2, 3 if len(l) > 10 else 2):
            x, y = l[k]; a = math.atan2(l[k + 1][1] - l[k - 1][1], l[k + 1][0] - l[k - 1][0]) + math.pi / 2; c = R.choice((-1, 1)); q = R.uniform(.22, .26)
            px, py = x + c * q * math.cos(a), y + c * q * math.sin(a)
            if abs(px) < .42 and abs(py) < .42: boule(px, py, .02, R.uniform(.035, .06), ['#BDB6B4', '#D6CFC6', '#A7A5AE'][k % 3], .7, 2)
    for (x, y) in ((.05, .03), (-.12, -.06)):
        if seul or len(L[0]) > 10: tube([(x - .05 + L[0][len(L[0]) // 2][0], y + L[0][len(L[0]) // 2][1], .016), (x + .05 + L[0][len(L[0]) // 2][0], y + .015 + L[0][len(L[0]) // 2][1], .016)], .005, '#D9F4F7', res=4)
def allee2(mk):
    L = trace(mk); seul = .05 if bin(mk).count('1') < 2 else 0
    ruban(L, .22, .006, '#E6D3AE', seul); R = random.Random(mk + 5)
    def dalle(x, y, a, r=.1): o = cyl(x, y, .004, r, .026 + R.uniform(0, .012), ['pierre', '#DCC6AA', 'pierre2'][R.randrange(3)], 7, r * .92, .008, lisse=False); o.scale = (1.15, .95, 1); o.rotation_euler = (0, 0, a + R.uniform(-.4, .4))
    if len(L) > 2: dalle(0, 0, 0, .12)
    for l in L:
        if len(l) == 1: dalle(0, 0, 0, .12); continue
        pas = [1, 4, 7, 10, 13] if len(l) > 10 else [3, 6] if len(L) > 1 else [1, 4, 7]
        for k in pas: x, y = l[min(k, len(l) - 1)]; a = math.atan2(y - l[k - 1][1], x - l[k - 1][0]); c = .05 * (1 if k % 2 else -1); dalle(x - c * math.sin(a), y + c * math.cos(a), a, .095)
# ---------- De quoi bâtir un biome ----------
def sapins(): conifere(-.16, .16, 1.15, .3, g=2); conifere(.2, .02, .85, .25, g=4); conifere(-.12, -.24, .62, .2, g=6); en(d_champignon, .22, -.28, .7)
def sapinsneige(): conifere(-.14, .16, 1.2, .31, True, 2); conifere(.21, -.02, .88, .26, True, 4); conifere(-.14, -.25, .6, .2, True, 6); motte(.1, -.32, .13, '#FBFCFF', .5)
def champignons():
    for (x, y, h, r) in ((-.08, .08, .5, .3), (.25, -.12, .28, .18), (-.22, -.24, .2, .13)): cyl(x, y, 0, r * .3, h, 'blanc', 16, r * .22); boule(x, y, h, r, 'rouge', .62, 4); cyl(x, y, h - .015, r * .9, .02, '#F0DFC6', 28); [boule(x + r * d * math.cos(a), y + r * d * math.sin(a), h + r * .62 * math.sqrt(max(0, 1 - d * d)), r * .13, 'blanc', .6, 2) for (a, d) in ((-2.3, .55), (-1.1, .6), (.2, .6), (1.6, .5), (-1.7, .05), (-.6, .85), (-2.9, .85))]
def olivier1(): en(olivier, 0, 0, 1.15, 0, 0, 0, .62, .32, 5); cyl(0, 0, 0, .3, .05, 'pierre2', 9, lisse=False)
def cypres():
    for (x, y, h, r, g) in ((-.17, .14, 1.45, .15, 1), (.18, -.1, 1.1, .13, 2)): cyl(x, y, 0, .035, .14, 'bois2', 10); buisson([(x, y, .12 + h * .34, r, r, h * .33, 0), (x, y, .12 + h * .62, r * .7, r * .7, h * .32, 0)], .025, ['#4F7F52', '#6B9A62', '#3C6444'])
def palmier():
    tube([(-.06, .04, 0), (.02, .03, .4), (.1, 0, .82), (.12, -.02, 1.12)], .06, 'bois', pointe=(1.25, 1, .85, .7)); c = (.12, -.02, 1.13)
    for k in range(6): z = .12 + k * .17; tore(-.04 + k * .03, .035 - k * .008, z, .062 - k * .003, .012, 'bois2')
    for k in range(8):
        a = k * math.pi / 4 + .2; l = .52; vs, fs = [], []
        for q in range(9):
            t = q / 8; x, y = c[0] + l * t * math.cos(a), c[1] + l * t * math.sin(a); z = c[2] + .16 * math.sin(t * 2.3) - .36 * t * t; w = .085 * math.sin(math.pi * min(1, t * .85 + .12)) ** .8; nx, ny = -math.sin(a) * w, math.cos(a) * w
            vs += [(x + nx, y + ny, z - w * .45), (x, y, z), (x - nx, y - ny, z - w * .45)]
            if q: b = q * 3; fs += [(b - 3, b - 2, b + 1, b), (b - 2, b - 1, b + 2, b + 1)]
        me = bpy.data.meshes.new('f'); me.from_pydata(vs, [], fs); me.update(); o = bpy.data.objects.new('f', me); bpy.context.collection.objects.link(o); md = o.modifiers.new('s', 'SOLIDIFY'); md.thickness = .012; fin(o, ['feuille2', 'feuille'][k % 2], 0, True)
    [boule(c[0] + .07 * math.cos(a), c[1] + .07 * math.sin(a), c[2] - .05, .05, 'bois2', 1, 2) for a in (-2.2, -.9, .6)]
def rocher():
    for (x, y, r, sz) in ((-.06, .06, .3, 1.15), (.2, -.12, .18, .8), (-.25, -.16, .12, .7)): o = boule(x, y, 0, r, '#A8ADB8', sz, 2); R = random.Random(int(r * 100)); [setattr(v, 'co', v.co * R.uniform(.88, 1.08)) for v in o.data.vertices]; [setattr(p, 'use_smooth', False) for p in o.data.polygons]
    tore(0, 0, .004, .38, .012, '#D9F4F7')
def voilier():
    o = boule(0, 0, .1, .3, 'rouge', .5, 4, 1.35, .55); [v.co.__setitem__(2, min(v.co.z, .03)) for v in o.data.vertices]; boite(0, 0, .12, .62, .24, .02, 'bois', .01); cyl(.03, 0, .12, .016, .98, 'bois2', 10)
    poly([(.06, 0, .25), (.06, 0, 1.04), (.38, 0, .25)], 'blanc', .014); poly([(0, 0, .3), (0, 0, .92), (-.32, 0, .3)], '#F2DDBB', .014); poly([(.03, 0, 1.06), (.03, 0, 1.16), (-.12, 0, 1.11)], 'bleu', .012); tore(0, 0, .003, .42, .012, '#D9F4F7')
def barque():
    o = boule(0, 0, .16, .26, 'bleu', .62, 4, 1.6, .8); [v.co.__setitem__(2, min(v.co.z, .02)) for v in o.data.vertices]; o.rotation_euler = (0, 0, .5)
    en(lambda: (boite(0, 0, .165, .66, .3, .015, 'bois2', .01), boite(-.12, 0, .18, .08, .34, .025, 'bois', .005), boite(.14, 0, .18, .08, .34, .025, 'bois', .005)), 0, 0, 1, .5); tube([(-.3, -.3, .02), (.1, -.05, .24), (.34, .12, .3)], .014, 'bois'); tube([(.2, -.3, .05), (.3, -.34, .03), (.38, -.28, .03)], .012, 'pierre2')
def bouee():
    tore(0, 0, .004, .3, .012, '#D9F4F7'); cyl(0, 0, .0, .2, .14, 'rouge', 28, .2, .03); cyl(0, 0, .14, .16, .3, 'blanc', 28, .11); cyl(0, 0, .44, .112, .16, 'rouge', 28, .08); cyl(0, 0, .6, .03, .16, 'noir', 12); boule(0, 0, .82, .07, mat('lumiere', 1.3)); [tube([(.14 * math.cos(a), .14 * math.sin(a), .16), (.05 * math.cos(a), .05 * math.sin(a), .74)], .012, 'noir') for a in (.3, 1.87, 3.44, 5.0)]
def ile():
    tore(0, 0, .004, .86, .016, '#D9F4F7', v=64); boule(0, 0, -.02, .8, '#F1DDAA', .16, 4); boule(-.1, .1, .03, .5, '#9CC46C', .2, 4); en(palmier, -.16, .16, 1.15); en(palmier, .2, .3, .85, 2.2); en(d_coquillage, .42, -.38, 1); boule(.5, .1, .06, .1, '#A8ADB8', .7, 2); boite(-.05, -.42, .1, .34, .22, .16, 'bois', .02, .3); boite(-.05, -.42, .26, .36, .24, .07, 'bois2', .03, .3); boule(-.0, -.56, .24, .03, 'or_', 1, 2); herbes(-.42, -.1, h=.2, n=7)
def cabane():
    boite(0, 0, 0, 1.24, 1.0, .1, 'pierre2', .03)
    for k in range(7): [boite(0, s_ * .4, .1 + k * .1, 1.1, .1, .095, 'bois' if k % 2 else '#B5784A', .03) for s_ in (-1, 1)]; [boite(s_ * .5, 0, .1 + k * .1, .1, .84, .095, '#B5784A' if k % 2 else 'bois', .03) for s_ in (-1, 1)]
    for s_ in (-1, 1): poly([(s_ * .5, -.46, .8), (s_ * .5, .46, .8), (s_ * .5, 0, 1.26)], 'bois', .06); boite(0, s_ * .31, .97, 1.34, .72, .06, 'tuile', .015, 0, -s_ * .78)
    boite(0, 0, 1.235, 1.36, .12, .06, 'bois2', .02); boite(.545, -.02, .1, .03, .26, .48, 'bleu2', .01); boule(.57, .06, .34, .02, 'or_', 1, 2); boite(-.1, -.455, .36, .3, .03, .24, mat('lumiere', .9), .005); boite(-.1, -.47, .36, .03, .02, .24, 'bois2', 0); boite(-.1, -.47, .47, .3, .02, .03, 'bois2', 0)
    boite(-.3, .2, 1.1, .16, .16, .42, 'pierre', .02); [boule(-.3 + k * .05, .2 + k * .03, 1.6 + k * .14, .07 + k * .02, 'blanc', .8, 3) for k in range(3)]; conifere(-.72, .66, 1.2, .28, g=3); conifere(.72, .7, .9, .24, g=5)
    for k in range(3): cyl(-.45 + k * .13, -.66, .06, .06, .3, 'bois', 14, rx=math.pi / 2).location.z = .07
    cyl(-.385, -.66, .17, .06, .3, 'bois', 14, rx=math.pi / 2).location.z = .17; feuillage(.55, -.66, .1, .12, 8, V, 3); en(d_champignon, .2, -.72, .7)
def igloo():
    motte(0, 0, .95, '#FBFCFF', .08); o = boule(0, .1, 0, .6, '#F3F7FD', .95, 4)
    for k in range(4): z = .12 + k * .135; r = .6 * math.sqrt(max(0, 1 - (z / .57) ** 2)); tore(0, .1, z, r, .011, '#B9CBE2')
    cyl(0, -.5, 0, .27, .34, '#F3F7FD', 32, rx=math.pi / 2).location = (0, -.52, .1); cyl(0, -.7, 0, .2, .03, '#33457E', 32, rx=math.pi / 2).location = (0, -.7, .1); motte(0, -.62, .4, '#FBFCFF', .1)
    conifere(-.72, .66, 1.0, .27, True, 3); conifere(.74, .6, .75, .22, True, 5); tube([(.55, -.55, 0), (.55, -.55, .62)], .02, 'bois2'); poly([(.55, -.55, .62), (.55, -.55, .42), (.86, -.55, .52)], 'rouge', .014); boite(-.55, -.55, .03, .36, .2, .05, 'bois', .01, .4); [tube([(-.72, -.7 + s_ * .12, .02), (-.38, -.55 + s_ * .12, .02), (-.28, -.5 + s_ * .12, .1)], .014, 'rouge') for s_ in (0, 1)]
def moulin():
    cyl(0, .1, 0, .56, .1, 'pierre2', 10, lisse=False); cyl(0, .1, .09, .46, 1.0, '#F3E6CF', 10, .33, .015, lisse=False); cyl(0, .1, 1.08, .4, .05, 'bois2', 24); cyl(0, .1, 1.12, .37, .4, 'tuile', 24, .02); boule(0, .1, 1.53, .04, 'or_')
    boite(.02, -.335, .1, .24, .05, .42, 'bleu2', .015); boule(.09, -.37, .32, .018, 'or_', 1, 2); boite(.0, -.27, .68, .15, .05, .18, mat('lumiere', .8), .005); boite(.37, .0, .5, .05, .15, .18, mat('lumiere', .8), .005)
    c = Vector((.0, -.42, 1.12)); cyl(0, -.3, 0, .05, .3, 'bois2', 14, rx=math.pi / 2).location = (0, -.3, 1.12); boule(c.x, c.y - .04, c.z, .07, 'or_', 1, 3)
    for k in range(4):
        a = k * math.pi / 2 + .42; d = Vector((math.cos(a), 0, math.sin(a))); n = Vector((-d.z, 0, d.x)); tube([tuple(c), tuple(c + d * .74)], .018, 'bois2')
        p = [c + d * .16 + n * .02, c + d * .74 + n * .02, c + d * .74 + n * .2, c + d * .16 + n * .15]; poly([tuple(q) for q in p], 'blanc', .012); [tube([tuple(c + d * t + n * .0 + Vector((0, -.012, 0))), tuple(c + d * t + n * .18 + Vector((0, -.012, 0)))], .008, 'bois2') for t in (.28, .43, .58, .73)]
    en(d_lavandine, -.66, -.5, 1.3); en(d_lavandine, -.42, -.7, 1.2); en(d_lavandine, .62, -.62, 1.3); en(olivier, .68, .62, .9, 0, 0, 0, .5, .24, 7); boite(.5, -.3, 0, .2, .14, .2, '#E2CFA0', .05); boite(.62, -.16, 0, .2, .14, .2, '#D9C290', .05)
def phare():
    for (x, y, r) in ((0, 0, .6), (.45, -.3, .3), (-.45, -.35, .26), (-.5, .35, .24), (.45, .45, .22)): o = boule(x, y, 0, r, '#A8ADB8', .36, 2); R = random.Random(int(r * 90)); [setattr(v, 'co', v.co * R.uniform(.9, 1.07)) for v in o.data.vertices]; [setattr(p, 'use_smooth', False) for p in o.data.polygons]
    for k in range(5): z = .15 + k * .25; cyl(0, 0, z, .3 - k * .025, .252, 'blanc' if k % 2 else 'rouge', 32, .275 - k * .025, 0)
    cyl(0, 0, 1.4, .27, .05, 'noir', 28); [cyl(.24 * math.cos(a), .24 * math.sin(a), 1.45, .01, .12, 'noir', 8, bis=0) for a in [k * math.pi / 6 for k in range(12)]]; tore(0, 0, 1.57, .24, .012, 'noir'); cyl(0, 0, 1.45, .14, .22, mat('lumiere', 1.6), 20); cyl(0, 0, 1.67, .2, .14, 'rouge', 24, .02); boule(0, 0, 1.83, .035, 'or_'); lampe(0, 0, 1.56, 4)
    boite(.0, -.3, .16, .15, .06, .3, 'bleu2', .02); boite(.0, -.262, .78, .09, .05, .14, 'bleu2', .01)
for _b in SOLS:
    for _v in range(4): globals()[f's_{_b}{_v}'] = (lambda b, v: lambda: globals()['s_' + b](v))(_b, _v)

OBJETS = dict(wagonnet=(wagonnet, 1.5), bac=(bac, 1.7), kiosque=(kiosque, 1.6), chevalet=(chevalet, 1), ecluse=(ecluse, 2), pioche=(pioche, 1), reverbere=(reverbere, .6), vipere=(vipere, 1), niche=(niche, 1), fontaine=(fontaine, 1.9), banc=(banc, 1), tilleul=(tilleul, 1), rosiers=(rosiers, 1), buis=(buis, .6), justice=(justice, 1.4), allee=(allee, 1), codecivil=(codecivil, 1.3), urne=(urne, 1), boiteauxlettres=(boiteauxlettres, .8), terrain=(terrain, 6.4), lavande=(lavande, 1), pin=(pin, 1), parasol=(parasol, 1), bonhomme=(bonhomme, 1), mare=(mare, 2), morris=(morris, 1), dirigeable=(dirigeable, 1), chene=(chene, 2))
for _n, (_f, _k) in MON4.items(): OBJETS['m_' + _n] = (sur_socle(_f, False, _k), 2); OBJETS['m_' + _n + '-or'] = (sur_socle(_f, True, _k), 2)
for _n in DECORS: OBJETS['d_' + _n] = (globals()['d_' + _n], 1)
for _b in SOLS:
    for _v in range(4): OBJETS[f's_{_b}{_v}'] = (globals()[f's_{_b}{_v}'], 1)
for _k in range(16): OBJETS[f'r_{_k}'] = ((lambda k: lambda: ruisseau(k))(_k), 1); OBJETS[f'a_{_k}'] = ((lambda k: lambda: allee2(k))(_k), 1)
for _n in ('sapins', 'sapinsneige', 'champignons', 'olivier1', 'cypres', 'palmier', 'rocher', 'voilier', 'barque', 'bouee'): OBJETS[_n] = (globals()[_n], 1)
for _n in ('cabane', 'igloo', 'moulin', 'phare', 'ile'): OBJETS[_n] = (globals()[_n], 2)
def nettoyer(f):
    from PIL import Image; import numpy as np
    a = np.asarray(Image.open(f).convert('RGBA')).astype(float); al = a[..., 3] / 255; lum = a[..., :3].max(-1)
    o = (al < .93) & (lum < 40); k = np.clip((al - .05) / .95, 0, 1) * .62; al = np.where(o, k, al); a[..., 3] = al * 255
    for i, c in enumerate((10, 14, 34)): a[..., i] = np.where(o, c, a[..., i])
    Image.fromarray(a.round().astype('uint8')).save(f)
def vide():
    bpy.ops.wm.read_factory_settings(use_empty=True); mats.clear()
SANS_TRAIT = ()  # modèles rendus sans contour (reflets sur l'eau)
def rendre(nom, ech=64, s=S, plan=False):
    vide(); f, emprise = OBJETS[nom]; f(); sc = bpy.context.scene
    if plan:
        pm = bpy.data.materials.new('plan'); pm.use_nodes = True; nt = pm.node_tree; nt.nodes.clear(); em = nt.nodes.new('ShaderNodeEmission'); em.inputs[0].default_value = hexa('#1B2A66'); ou = nt.nodes.new('ShaderNodeOutputMaterial'); nt.links.new(em.outputs[0], ou.inputs[0])
        for o in sc.objects:
            if o.type == 'MESH': o.data.materials.clear(); o.data.materials.append(pm); [setattr(p, 'material_index', 0) for p in o.data.polygons]
    case = nom[:2] in ('s_', 'r_', 'a_') or nom in SANS_TRAIT
    if nom != 'terrain' and not plan and nom[:2] != 's_':  # un sol qui reçoit l'ombre sans se voir
        bpy.ops.mesh.primitive_plane_add(size=12, location=(0, 0, 0)); bpy.context.object.is_shadow_catcher = True
    w = bpy.data.worlds.new('w'); sc.world = w; w.use_nodes = True; w.node_tree.nodes['Background'].inputs[0].default_value = hexa('#C9CFF2'); w.node_tree.nodes['Background'].inputs[1].default_value = .75
    sl = bpy.data.lights.new('s', 'SUN'); sl.energy = 3.1; sl.angle = .35; sl.color = (1, .9, .74); so = bpy.data.objects.new('s', sl); so.rotation_euler = (math.radians(34), math.radians(-6), math.radians(-62)); sc.collection.objects.link(so)
    bpy.context.view_layer.update(); dg = bpy.context.evaluated_depsgraph_get(); us, vs = [], []
    r2 = math.sqrt(2); c30, s30 = math.cos(math.radians(30)), .5
    for o in sc.objects:
        if o.type != 'MESH' or o.is_shadow_catcher: continue
        e = o.evaluated_get(dg); me = e.to_mesh()
        for v in me.vertices:
            p = e.matrix_world @ v.co; us.append((p.x - p.y) / r2 * 1); vs.append((p.x + p.y) / r2 * s30 + p.z * c30)
        e.to_mesh_clear()
    # caméra au sud-est : x_écran = (x + y')..., voir projection
    m = .14; u0, u1, v0, v1 = 0, 0, 0, 0
    cam = bpy.data.cameras.new('c'); cam.type = 'ORTHO'; co = bpy.data.objects.new('c', cam); sc.collection.objects.link(co); sc.camera = co
    az = math.radians(45); co.rotation_euler = (math.radians(60), 0, az); d = Vector((math.sin(az) * math.sin(math.radians(60)), -math.cos(az) * math.sin(math.radians(60)), math.cos(math.radians(60))))
    R = Vector((math.cos(az), math.sin(az), 0)); U = d.cross(R); us, vs = [], []
    for o in sc.objects:
        if o.type != 'MESH' or o.is_shadow_catcher: continue
        e = o.evaluated_get(dg); me = e.to_mesh()
        for v in me.vertices: p = e.matrix_world @ v.co; us.append(p.dot(R)); vs.append(p.dot(U))
        e.to_mesh_clear()
    u0, u1, v0, v1 = min(us) - m, max(us) + (m if plan else 1.1), min(vs) - (m if plan else .35), max(vs) + m; W, H = u1 - u0, v1 - v0
    sc.render.resolution_x, sc.render.resolution_y = round(W * s), round(H * s); cam.ortho_scale = max(W, H); co.location = R * ((u0 + u1) / 2) + U * ((v0 + v1) / 2) + d * 20; cam.clip_end = 60
    sc.render.engine = 'CYCLES'; sc.cycles.samples = ech; sc.cycles.use_denoising = True; sc.cycles.device = 'CPU'; sc.render.film_transparent = True; sc.view_settings.view_transform = 'Standard'; sc.render.image_settings.file_format = 'PNG'; sc.render.image_settings.color_mode = 'RGBA'
    sc.render.use_freestyle = not case; vl = bpy.context.view_layer; vl.use_freestyle = not case; fs = vl.freestyle_settings; fs.crease_angle = math.radians(128)
    for l in list(fs.linesets): fs.linesets.remove(l)
    ls = fs.linesets.new('t'); ls.select_silhouette = True; ls.select_border = True; ls.select_crease = nom != 'terrain' or True; ls.select_external_contour = True
    if ls.linestyle is None: ls.linestyle = bpy.data.linestyles.new('st')
    st = ls.linestyle; st.color = hexa('#8FB0FF' if plan else '#5B3226')[:3]; st.thickness = (1.5 if plan else 1.9) * s / 160; st.alpha = .9
    fic = f'{DIR}/{nom}{"-plan" if plan else ""}.png'; sc.render.filepath = fic; bpy.ops.render.render(write_still=True)
    if not plan and not case: nettoyer(fic)
    from PIL import Image
    im = Image.open(fic).convert('RGBA'); bb = im.getchannel('A').point(lambda v: 255 if v > 4 else 0).getbbox(); px, py = -u0 / W * im.width - bb[0], v1 / H * im.height - bb[1]; im = im.crop(bb); im.save(fic)
    return dict(l=im.width, h=im.height, ax=round(px, 1), ay=round(py, 1), emprise=emprise, s=s)
if __name__ == '__main__':
    noms = [a for a in sys.argv[1:] if not a.startswith('-')] or list(OBJETS); ech = 24 if '-vite' in sys.argv else 40
    fj = f'{DIR}/reperes.json'; rep = json.load(open(fj)) if os.path.exists(fj) else {}
    MON = ['wagonnet', 'bac', 'kiosque', 'chevalet', 'ecluse', 'pioche', 'justice', 'codecivil', 'urne', 'boiteauxlettres']
    for n in noms:
        rep[n] = rendre(n, ech)
        if n in MON or (n.startswith('m_') and not n.endswith('-or')): rep[n + '-plan'] = rendre(n, 4, plan=True)
        json.dump(rep, open(fj, 'w'), indent=1); print('OK', n, rep[n], flush=True)
