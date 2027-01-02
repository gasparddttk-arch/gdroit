# Atelier des objets du jardin Gdroit : modélisation et rendu isométrique (Blender en module Python, Cycles, contours Freestyle).
# Usage : python3 atelier.py [nom ...]   Sans nom : tous les objets.
import bpy, math, sys, random, json, os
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
def tube(pts, r, m, ferme=False, res=10):
    cu = bpy.data.curves.new('c', 'CURVE'); cu.dimensions = '3D'; cu.bevel_depth = r; cu.bevel_resolution = 5; cu.resolution_u = res
    sp = cu.splines.new('BEZIER'); sp.bezier_points.add(len(pts) - 1)
    for p, q in zip(sp.bezier_points, pts): p.co = q; p.handle_left_type = p.handle_right_type = 'AUTO'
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

OBJETS = dict(wagonnet=(wagonnet, 1.5), bac=(bac, 1.7), kiosque=(kiosque, 1.6), chevalet=(chevalet, 1), ecluse=(ecluse, 2), pioche=(pioche, 1), reverbere=(reverbere, .6), vipere=(vipere, 1), niche=(niche, 1), fontaine=(fontaine, 1.9), banc=(banc, 1), tilleul=(tilleul, 1), rosiers=(rosiers, 1), buis=(buis, .6), justice=(justice, 1.4), allee=(allee, 1), codecivil=(codecivil, 1.3), urne=(urne, 1), boiteauxlettres=(boiteauxlettres, .8), terrain=(terrain, 6.4))
def nettoyer(f):
    from PIL import Image; import numpy as np
    a = np.asarray(Image.open(f).convert('RGBA')).astype(float); al = a[..., 3] / 255; lum = a[..., :3].max(-1)
    o = (al < .93) & (lum < 40); k = np.clip((al - .05) / .95, 0, 1) * .62; al = np.where(o, k, al); a[..., 3] = al * 255
    for i, c in enumerate((10, 14, 34)): a[..., i] = np.where(o, c, a[..., i])
    Image.fromarray(a.round().astype('uint8')).save(f)
def vide():
    bpy.ops.wm.read_factory_settings(use_empty=True); mats.clear()
def rendre(nom, ech=64, s=S, plan=False):
    vide(); f, emprise = OBJETS[nom]; f(); sc = bpy.context.scene
    if plan:
        pm = bpy.data.materials.new('plan'); pm.use_nodes = True; nt = pm.node_tree; nt.nodes.clear(); em = nt.nodes.new('ShaderNodeEmission'); em.inputs[0].default_value = hexa('#1B2A66'); ou = nt.nodes.new('ShaderNodeOutputMaterial'); nt.links.new(em.outputs[0], ou.inputs[0])
        for o in sc.objects:
            if o.type == 'MESH': o.data.materials.clear(); o.data.materials.append(pm); [setattr(p, 'material_index', 0) for p in o.data.polygons]
    if nom != 'terrain' and not plan:  # un sol qui reçoit l'ombre sans se voir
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
    sc.render.use_freestyle = True; vl = bpy.context.view_layer; vl.use_freestyle = True; fs = vl.freestyle_settings; fs.crease_angle = math.radians(128)
    for l in list(fs.linesets): fs.linesets.remove(l)
    ls = fs.linesets.new('t'); ls.select_silhouette = True; ls.select_border = True; ls.select_crease = nom != 'terrain' or True; ls.select_external_contour = True
    if ls.linestyle is None: ls.linestyle = bpy.data.linestyles.new('st')
    st = ls.linestyle; st.color = hexa('#8FB0FF' if plan else '#5B3226')[:3]; st.thickness = (1.5 if plan else 1.9) * s / 160; st.alpha = .9
    fic = f'{DIR}/{nom}{"-plan" if plan else ""}.png'; sc.render.filepath = fic; bpy.ops.render.render(write_still=True)
    if not plan: nettoyer(fic)
    from PIL import Image
    im = Image.open(fic).convert('RGBA'); bb = im.getchannel('A').point(lambda v: 255 if v > 4 else 0).getbbox(); px, py = -u0 / W * im.width - bb[0], v1 / H * im.height - bb[1]; im = im.crop(bb); im.save(fic)
    return dict(l=im.width, h=im.height, ax=round(px, 1), ay=round(py, 1), emprise=emprise, s=s)
if __name__ == '__main__':
    noms = [a for a in sys.argv[1:] if not a.startswith('-')] or list(OBJETS); ech = 24 if '-vite' in sys.argv else 72
    fj = f'{DIR}/reperes.json'; rep = json.load(open(fj)) if os.path.exists(fj) else {}
    MON = ['wagonnet', 'bac', 'kiosque', 'chevalet', 'ecluse', 'pioche', 'justice', 'codecivil', 'urne', 'boiteauxlettres']
    for n in noms:
        rep[n] = rendre(n, ech)
        if n in MON: rep[n + '-plan'] = rendre(n, 4, plan=True)
        json.dump(rep, open(fj, 'w'), indent=1); print('OK', n, rep[n], flush=True)
