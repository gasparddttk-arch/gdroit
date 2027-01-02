import bpy
import bmesh
import math
import random
from mathutils import Vector, Quaternion, Matrix


# ============================================================
# ATELIER — MINIATURES ISOMÉTRIQUES
# Blender 5.3
# ============================================================

_PI = math.pi
_TAU = math.tau
_S = math.sin
_C = math.cos
_V = Vector


# ------------------------------------------------------------
# Matériaux
# ------------------------------------------------------------

def _linear(c):
    c = c / 255.0
    return c / 12.92 if c <= 0.04045 else ((c + 0.055) / 1.055) ** 2.4


def _rgb(code):
    code = code.lstrip("#")
    return tuple(_linear(int(code[i:i + 2], 16)) for i in (0, 2, 4))


def _material(code, roughness=0.76, emission=0.0, metallic=0.0):
    color = _rgb(code)
    name = "Atelier_%s_%g_%g_%g" % (
        code.lstrip("#"), roughness, emission, metallic
    )

    mat = bpy.data.materials.get(name)
    if mat is not None:
        return mat

    mat = bpy.data.materials.new(name)
    mat.use_nodes = True
    mat.diffuse_color = (*color, 1.0)

    bsdf = next(
        n for n in mat.node_tree.nodes
        if n.type == 'BSDF_PRINCIPLED'
    )

    bsdf.inputs["Base Color"].default_value = (*color, 1.0)
    bsdf.inputs["Roughness"].default_value = roughness
    bsdf.inputs["Metallic"].default_value = metallic

    if "Specular IOR Level" in bsdf.inputs:
        bsdf.inputs["Specular IOR Level"].default_value = 0.27

    if emission > 0.0:
        bsdf.inputs["Emission Color"].default_value = (*color, 1.0)
        bsdf.inputs["Emission Strength"].default_value = emission

    return mat


# ------------------------------------------------------------
# Construction géométrique
# ------------------------------------------------------------

class _Miniature:

    def __init__(self, name, seed):
        self.collection = bpy.data.collections.new(name)
        bpy.context.scene.collection.children.link(self.collection)
        self.rng = random.Random(seed)

        self.root = bpy.data.objects.new(name, None)
        self.collection.objects.link(self.root)
        self.root.empty_display_type = 'PLAIN_AXES'
        self.root.empty_display_size = 0.12

    def mesh(self, name, verts, faces, mat, smooth=False):
        data = bpy.data.meshes.new(name)
        data.from_pydata(verts, [], faces)
        data.update()

        if smooth:
            for poly in data.polygons:
                poly.use_smooth = True

        obj = bpy.data.objects.new(name, data)
        self.collection.objects.link(obj)
        obj.parent = self.root
        data.materials.append(mat)
        return obj

    def bevel(self, obj, width, segments=3):
        if width <= 0.0:
            return obj

        mod = obj.modifiers.new("Arêtes douces", 'BEVEL')
        mod.width = width
        mod.segments = segments
        mod.limit_method = 'ANGLE'
        mod.angle_limit = math.radians(25)
        mod.use_clamp_overlap = True
        mod.harden_normals = True

        normal = obj.modifiers.new("Normales pondérées", 'WEIGHTED_NORMAL')
        normal.keep_sharp = True
        normal.weight = 50
        return obj

    def box(self, name, center, size, mat, bevel=0.0, rot=None):
        x, y, z = (v * 0.5 for v in size)

        verts = [
            (-x, -y, -z), (x, -y, -z),
            (x, y, -z), (-x, y, -z),
            (-x, -y, z), (x, -y, z),
            (x, y, z), (-x, y, z)
        ]

        faces = [
            (3, 2, 1, 0), (4, 5, 6, 7),
            (0, 1, 5, 4), (1, 2, 6, 5),
            (2, 3, 7, 6), (3, 0, 4, 7)
        ]

        obj = self.mesh(name, verts, faces, mat)
        obj.location = center

        if rot is not None:
            obj.rotation_mode = 'QUATERNION'
            obj.rotation_quaternion = rot

        return self.bevel(obj, bevel)

    def lathe(self, name, center, profile, mat, sides=32,
              scale=(1.0, 1.0), rot=None):
        verts = []
        faces = []
        rings = []

        for radius, height in profile:
            ring = []

            if radius < 0.000001:
                ring.append(len(verts))
                verts.append((0.0, 0.0, height))
            else:
                for i in range(sides):
                    a = _TAU * i / sides
                    ring.append(len(verts))
                    verts.append((
                        scale[0] * radius * _C(a),
                        scale[1] * radius * _S(a),
                        height
                    ))

            rings.append(ring)

        if len(rings[0]) > 1:
            faces.append(tuple(reversed(rings[0])))

        for j in range(len(rings) - 1):
            lower, upper = rings[j], rings[j + 1]

            for i in range(sides):
                k = (i + 1) % sides

                if len(lower) == 1:
                    faces.append((lower[0], upper[k], upper[i]))
                elif len(upper) == 1:
                    faces.append((lower[i], lower[k], upper[0]))
                else:
                    faces.append((
                        lower[i], lower[k], upper[k], upper[i]
                    ))

        if len(rings[-1]) > 1:
            faces.append(tuple(rings[-1]))

        obj = self.mesh(name, verts, faces, mat, smooth=True)
        obj.location = center

        if rot is not None:
            obj.rotation_mode = 'QUATERNION'
            obj.rotation_quaternion = rot

        if len(rings[0]) > 1:
            obj.data.polygons[0].use_smooth = False

        if len(rings[-1]) > 1:
            obj.data.polygons[-1].use_smooth = False

        return obj

    def ball(self, name, center, radii, mat, rot=None,
             sides=20, rings=12):
        if isinstance(radii, (int, float)):
            radii = (radii, radii, radii)

        x, y, z = radii
        profile = []

        for i in range(rings + 1):
            a = -_PI / 2 + _PI * i / rings
            profile.append((max(0.0, _C(a)), z * _S(a)))

        return self.lathe(
            name, center, profile, mat, sides,
            scale=(x, y), rot=rot
        )

    def cyl(self, name, a, b, radius, mat, bevel=0.0,
            sides=20, radius_top=None):
        a, b = _V(a), _V(b)
        direction = b - a
        length = direction.length

        if length < 0.000001:
            return None

        r1 = radius
        r2 = radius if radius_top is None else radius_top
        d = min(bevel, length * 0.24, r1 * 0.45, r2 * 0.45)

        if d > 0.00001:
            profile = [
                (r1 - d, 0),
                (r1 - d * 0.29, d * 0.29),
                (r1, d),
                (r2, length - d),
                (r2 - d * 0.29, length - d * 0.29),
                (r2 - d, length)
            ]
        else:
            profile = [(r1, 0), (r2, length)]

        rot = _V((0, 0, 1)).rotation_difference(direction.normalized())

        return self.lathe(
            name, a, profile, mat, sides=sides, rot=rot
        )

    def beam(self, name, a, b, width, depth, mat,
             bevel=0.006, normal=None):
        a, b = _V(a), _V(b)
        z = (b - a).normalized()

        if normal is None:
            normal = (0, 1, 0)

        y = _V(normal)
        y = y - z * y.dot(z)

        if y.length < 0.001:
            y = _V((1, 0, 0))
            y = y - z * y.dot(z)

        y.normalize()
        x = y.cross(z).normalized()
        rot = Matrix((x, y, z)).transposed().to_quaternion()

        return self.box(
            name, (a + b) * 0.5,
            (width, depth, (b - a).length),
            mat, bevel, rot
        )

    def torus(self, name, center, major, minor, mat,
              rot=None, sides=36, tube=10):
        verts = []
        faces = []

        for i in range(sides):
            a = _TAU * i / sides

            for j in range(tube):
                b = _TAU * j / tube
                r = major + minor * _C(b)
                verts.append((r * _C(a), r * _S(a), minor * _S(b)))

        for i in range(sides):
            for j in range(tube):
                ni = (i + 1) % sides
                nj = (j + 1) % tube
                faces.append((
                    i * tube + j,
                    ni * tube + j,
                    ni * tube + nj,
                    i * tube + nj
                ))

        obj = self.mesh(name, verts, faces, mat, smooth=True)
        obj.location = center

        if rot is not None:
            obj.rotation_mode = 'QUATERNION'
            obj.rotation_quaternion = rot

        return obj

    def prism(self, name, outline, origin, tangent, normal,
              thickness, mat, bevel=0.0):
        origin = _V(origin)
        tangent = _V(tangent).normalized()
        normal = _V(normal).normalized()
        up = _V((0, 0, 1))

        verts = [
            origin + tangent * x + up * z + normal * d
            for d in (-thickness * 0.5, thickness * 0.5)
            for x, z in outline
        ]

        n = len(outline)
        faces = [
            tuple(reversed(range(n))),
            tuple(range(n, 2 * n))
        ]

        for i in range(n):
            j = (i + 1) % n
            faces.append((i, j, j + n, i + n))

        obj = self.mesh(name, verts, faces, mat)
        return self.bevel(obj, bevel)

    def arch(self, name, origin, normal, width, height,
             thickness, mat, bevel=0.005):
        n = _V(normal).normalized()
        t = _V((-n.y, n.x, 0))
        r = width * 0.5
        h = height - r

        outline = [(-r, 0), (r, 0), (r, h)]

        for i in range(1, 17):
            a = _PI * i / 16
            outline.append((r * _C(a), h + r * _S(a)))

        return self.prism(
            name, outline, origin, t, n, thickness, mat, bevel
        )

    def rock(self, name, center, radii, mat, sides=9, angle=0.0):
        rx, ry, rz = radii
        verts = []
        faces = []
        shape = [self.rng.uniform(0.88, 1.08) for _ in range(sides)]
        heights = [self.rng.uniform(-0.09, 0.09) for _ in range(sides)]

        levels = [
            (0.77, -1.0),
            (0.97, -0.65),
            (1.00, -0.12),
            (0.87, 0.49),
            (0.57, 0.87),
            (0.32, 1.0)
        ]

        for j, (r, h) in enumerate(levels):
            for i in range(sides):
                a = angle + _TAU * i / sides
                k = shape[i] * r
                dz = heights[i] if 0 < j < len(levels) - 1 else 0
                verts.append((
                    rx * (k * _C(a) + 0.09 * h),
                    ry * (k * _S(a) - 0.05 * h),
                    rz * (h + dz)
                ))

        for j in range(len(levels) - 1):
            for i in range(sides):
                k = (i + 1) % sides
                faces.append((
                    j * sides + i,
                    j * sides + k,
                    (j + 1) * sides + k,
                    (j + 1) * sides + i
                ))

        faces.append(tuple(reversed(range(sides))))
        last = (len(levels) - 1) * sides
        faces.append(tuple(last + i for i in range(sides)))

        obj = self.mesh(name, verts, faces, mat, smooth=True)
        obj.location = center
        return obj


# ------------------------------------------------------------
# Éléments communs
# ------------------------------------------------------------

def _qz(angle):
    return Quaternion((0, 0, 1), angle)


def _facade_box(m, name, position, normal, size, mat, bevel=0.004):
    n = _V(normal).normalized()
    angle = math.atan2(n.x, -n.y)
    return m.box(name, position, size, mat, bevel, _qz(angle))


def _window(m, origin, normal, width, height,
            trim, glass, shadow, sill, cross=True):
    o = _V(origin)
    n = _V(normal).normalized()
    t = _V((-n.y, n.x, 0))
    up = _V((0, 0, 1))

    _facade_box(
        m, "Encadrement", o, n,
        (width, 0.047, height), trim, 0.012
    )

    _facade_box(
        m, "Feuillure", o + n * 0.022, n,
        (width * 0.80, 0.022, height * 0.82), shadow, 0.007
    )

    _facade_box(
        m, "Vitre", o + n * 0.035, n,
        (width * 0.69, 0.016, height * 0.71), glass, 0.005
    )

    if cross:
        _facade_box(
            m, "Petit bois vertical", o + n * 0.048, n,
            (0.014, 0.014, height * 0.76), trim, 0.003
        )
        _facade_box(
            m, "Petit bois horizontal", o + n * 0.049, n,
            (width * 0.75, 0.015, 0.014), trim, 0.003
        )

    _facade_box(
        m, "Appui de fenêtre",
        o - up * (height * 0.50) + n * 0.023, n,
        (width + 0.045, 0.086, 0.031), sill, 0.008
    )


def _round_window(m, center, normal, radius, trim, glass):
    o, n = _V(center), _V(normal).normalized()
    t = _V((-n.y, n.x, 0))
    up = _V((0, 0, 1))
    rot = up.rotation_difference(n)

    m.cyl(
        "Hublot", o - n * 0.018, o + n * 0.022,
        radius * 0.89, glass, 0.005, 28
    )

    m.torus(
        "Cerclage du hublot", o + n * 0.025,
        radius * 0.89, radius * 0.145, trim, rot, 32, 10
    )

    for axis in (t, up):
        m.cyl(
            "Croisillon", o + n * 0.039 - axis * radius * 0.79,
            o + n * 0.039 + axis * radius * 0.79,
            radius * 0.078, trim, 0.002, 12
        )


def _grass(m, position, size, mats, count=7):
    base = _V(position)

    for i in range(count):
        a = _TAU * i / count + m.rng.uniform(-0.22, 0.22)
        direction = _V((_C(a), _S(a), 0))
        height = size * m.rng.uniform(0.65, 1.15)
        lean = size * m.rng.uniform(0.23, 0.65)
        axis = direction * lean + _V((0, 0, height))
        rot = _V((0, 0, 1)).rotation_difference(axis.normalized())

        m.ball(
            "Feuille",
            base + direction * size * 0.08 + axis * 0.48,
            (size * 0.105, size * 0.16, axis.length * 0.51),
            mats[i % len(mats)], rot, 10, 7
        )


def _sack(m, position, scale, angle, canvas, collar, grain):
    p = _V(position)

    profile = [
        (0.078, 0.000),
        (0.110, 0.012),
        (0.127, 0.043),
        (0.132, 0.105),
        (0.123, 0.172),
        (0.103, 0.217),
        (0.064, 0.246),
        (0.054, 0.264),
        (0.066, 0.279),
        (0.079, 0.302),
        (0.073, 0.313),
        (0.050, 0.313),
        (0.044, 0.293)
    ]

    rot = _qz(angle)

    m.lathe(
        "Sac de grain", p,
        [(r * scale, z * scale) for r, z in profile],
        canvas, 28, (1.0, 0.84), rot
    )

    m.torus(
        "Ficelle", p + _V((0, 0, 0.260 * scale)),
        0.057 * scale, 0.009 * scale, collar, sides=24, tube=8
    )

    m.ball(
        "Blé", p + _V((0, 0, 0.301 * scale)),
        (0.049 * scale, 0.043 * scale, 0.017 * scale),
        grain, rot, 16, 8
    )

    n = rot @ _V((0, -1, 0))
    t = rot @ _V((1, 0, 0))
    knot = p + n * 0.052 * scale + _V((0, 0, 0.26 * scale))

    m.ball("Nœud", knot, 0.014 * scale, collar, sides=12, rings=8)

    for sign in (-1, 1):
        m.cyl(
            "Brin de ficelle", knot,
            knot + (t * sign * 0.029 + n * 0.024
                    + _V((0, 0, -0.047))) * scale,
            0.005 * scale, collar, 0.002, 10
        )


def _lavender(m, position, size, leaves, flowers):
    p = _V(position)

    _grass(m, p, size * 0.63, leaves, 11)

    for i in range(10):
        a = _TAU * i / 10 + m.rng.uniform(-0.20, 0.20)
        d = _V((_C(a), _S(a), 0))
        stem = d * size * m.rng.uniform(0.12, 0.40)
        stem.z = size * m.rng.uniform(0.65, 1.02)

        base = p + d * size * 0.09
        tip = base + stem
        unit = stem.normalized()
        rot = _V((0, 0, 1)).rotation_difference(unit)

        m.cyl(
            "Tige de lavande", base, tip,
            size * 0.014, leaves[i % len(leaves)], 0.001, 8
        )

        m.ball(
            "Épi de lavande", tip - unit * size * 0.045,
            (size * 0.054, size * 0.054, size * 0.16),
            flowers[i % len(flowers)], rot, 12, 8
        )

        m.ball(
            "Sommet fleuri", tip + unit * size * 0.084,
            (size * 0.036, size * 0.036, size * 0.063),
            flowers[(i + 1) % len(flowers)], rot, 10, 7
        )


# ============================================================
# 01 — LE MOULIN DU MEUNIER DE SANS-SOUCI
# ============================================================

def moulin():
    m = _Miniature("01 · Moulin de Sans-Souci", 1739)

    cream = _material("#F5D99C")
    ivory = _material("#FFF0C7")
    stone = _material("#C99A68")
    stone_light = _material("#E4BE87")
    wood = _material("#93502C")
    oak = _material("#BE743B")
    dark = _material("#603829")
    teal = _material("#367C78")
    teal_light = _material("#519D8D")
    glass = _material("#36596A", 0.40)
    brass = _material("#E8A83B", 0.40, 0.0, 0.18)
    cloth = _material("#FFF0BB")
    cloth_shadow = _material("#EAC783")

    tiles = [
        _material("#B83E27"),
        _material("#D6532D"),
        _material("#E96C36"),
        _material("#DE5429"),
        _material("#F17A3A")
    ]

    leaves = [
        _material("#54804D"),
        _material("#76A05A"),
        _material("#91B76C")
    ]

    flowers = [
        _material("#7651AE"),
        _material("#9464CC"),
        _material("#B281DC")
    ]

    # Tour légèrement galbée et soubassement en pierre.
    m.lathe(
        "Tour enduite", (0, 0, 0),
        [
            (0.397, 0.000),
            (0.412, 0.025),
            (0.414, 0.088),
            (0.400, 0.155),
            (0.374, 0.430),
            (0.343, 0.770),
            (0.310, 1.095),
            (0.310, 1.210),
            (0.323, 1.253)
        ],
        cream, 48
    )

    m.lathe(
        "Socle maçonné", (0, 0, 0),
        [
            (0.413, 0.000),
            (0.433, 0.018),
            (0.434, 0.086),
            (0.422, 0.116),
            (0.408, 0.125)
        ],
        stone, 48
    )

    for i in range(17):
        a = _TAU * i / 17
        n = _V((_C(a), _S(a), 0))

        if abs(a - 1.5 * _PI) < 0.33:
            continue

        _facade_box(
            m, "Pierre de taille",
            n * 0.419 + _V((0, 0, 0.069)),
            n, (0.137, 0.037, 0.081),
            stone_light if i % 3 else stone, 0.012
        )

    m.lathe(
        "Corniche de la tour", (0, 0, 0),
        [
            (0.312, 1.166),
            (0.337, 1.176),
            (0.351, 1.201),
            (0.350, 1.241),
            (0.330, 1.258)
        ],
        ivory, 48
    )

    m.lathe(
        "Sablière", (0, 0, 0),
        [
            (0.341, 1.219),
            (0.385, 1.237),
            (0.399, 1.259),
            (0.397, 1.282),
            (0.343, 1.310)
        ],
        dark, 48
    )

    # Toit en cinq rangs de tuiles à recouvrement.
    roof = [
        (1.258, 0.439),
        (1.354, 0.388),
        (1.447, 0.321),
        (1.535, 0.249),
        (1.613, 0.166),
        (1.689, 0.060)
    ]

    for i in range(5):
        z0, r0 = roof[i]
        z1, r1 = roof[i + 1]

        m.lathe(
            "Rang de tuiles %02d" % (i + 1), (0, 0, 0),
            [
                (r0 - 0.030, z0 - 0.009),
                (r0 - 0.008, z0 - 0.011),
                (r0 + 0.004, z0 + 0.001),
                (r0 + 0.003, z0 + 0.016),
                (r0 - 0.009, z0 + 0.030),
                (r1 - 0.009, z1 + 0.018)
            ],
            tiles[i], 48
        )

    m.lathe(
        "Chapeau de faîtage", (0, 0, 0),
        [
            (0.087, 1.663),
            (0.092, 1.677),
            (0.075, 1.705),
            (0.031, 1.738),
            (0.000, 1.746)
        ],
        tiles[1], 32
    )

    m.cyl("Épi de faîtage", (0, 0, 1.715), (0, 0, 1.789),
          0.018, dark, 0.004, 16)
    m.ball("Boule de faîtage", (0, 0, 1.794), 0.032, brass)

    # Porte cintrée, planches et ferrures.
    front = _V((0, -1, 0))

    m.arch("Chambranle de pierre", (0, -0.394, 0.015),
           front, 0.247, 0.412, 0.075, ivory, 0.012)

    m.arch("Ombre de la porte", (0, -0.432, 0.021),
           front, 0.204, 0.372, 0.026, dark, 0.006)

    m.arch("Porte peinte", (0, -0.448, 0.026),
           front, 0.179, 0.351, 0.022, teal, 0.005)

    for i in range(4):
        x = (i - 1.5) * 0.041
        h = 0.257 + math.sqrt(max(0, 0.083 ** 2 - x ** 2))

        m.box(
            "Planche de porte", (x, -0.462, 0.031 + h * 0.5),
            (0.037, 0.012, h),
            teal_light if i in (0, 3) else teal, 0.004
        )

    for z in (0.096, 0.258):
        m.box("Penture", (-0.045, -0.475, z),
              (0.084, 0.017, 0.017), dark, 0.004)

    m.ball("Poignée", (0.053, -0.488, 0.177), 0.017, brass)

    m.box("Seuil", (0, -0.482, 0.024),
          (0.283, 0.147, 0.048), stone_light, 0.014)
    m.box("Marche", (0, -0.565, 0.013),
          (0.323, 0.101, 0.026), stone, 0.009)

    # Fenêtres sur les deux faces visibles.
    _window(
        m, (0.346, -0.030, 0.618), (1, 0, 0),
        0.185, 0.237, ivory, glass, dark, oak
    )

    for sign in (-1, 1):
        _facade_box(
            m, "Volet", (0.345, -0.030 + sign * 0.133, 0.618),
            (1, 0, 0), (0.062, 0.038, 0.211), teal, 0.008
        )

        for z in (0.565, 0.675):
            _facade_box(
                m, "Traverse de volet",
                (0.367, -0.030 + sign * 0.133, z),
                (1, 0, 0), (0.057, 0.012, 0.015), teal_light, 0.003
            )

    n = _V((-0.41, -0.912, 0)).normalized()
    _round_window(
        m, n * 0.342 + _V((0, 0, 0.775)),
        n, 0.082, ivory, glass
    )

    # Les ailes sont presque de face pour la caméra isométrique.
    normal = _V((0.535, -0.845, 0)).normalized()
    tangent = _V((-normal.y, normal.x, 0))
    up = _V((0, 0, 1))
    hub = normal * 0.491 + up * 1.093

    m.cyl(
        "Arbre du moulin", normal * 0.248 + up * 1.093,
        hub + normal * 0.064, 0.064, dark, 0.009, 28
    )

    for i in range(4):
        angle = math.radians(24) + i * _PI / 2
        radial = tangent * _C(angle) + up * _S(angle)
        lateral = -tangent * _S(angle) + up * _C(angle)

        def sail_point(r, w, d=0.0):
            return hub + radial * r + lateral * w + normal * d

        # Toile légèrement bombée, trapézoïdale.
        verts = []
        faces = []
        rows = 7
        cols = 4

        for j in range(rows):
            f = j / (rows - 1)
            r = 0.188 + f * 0.507
            left = -0.020 - f * 0.018
            right = 0.082 + f * 0.074

            for k in range(cols):
                u = k / (cols - 1)
                w = left + (right - left) * u
                bulge = 0.012 * _S(_PI * u) * _S(_PI * f)
                verts.append(sail_point(r, w, -0.013 + bulge))

        for j in range(rows - 1):
            for k in range(cols - 1):
                a = j * cols + k
                faces.append((a, a + cols, a + cols + 1, a + 1))

        obj = m.mesh("Toile écrue", verts, faces, cloth, smooth=True)
        solid = obj.modifiers.new("Épaisseur de la toile", 'SOLIDIFY')
        solid.thickness = 0.008
        solid.offset = -1.0
        m.bevel(obj, 0.002, 2)

        m.beam(
            "Vergue principale",
            sail_point(0.025, -0.013, 0.018),
            sail_point(0.735, -0.040, 0.018),
            0.043, 0.038, wood, 0.008, normal
        )

        m.beam(
            "Bord de voile",
            sail_point(0.178, 0.080, 0.012),
            sail_point(0.708, 0.160, 0.012),
            0.020, 0.027, oak, 0.005, normal
        )

        for j in range(6):
            f = j / 5
            r = 0.188 + f * 0.507
            left = -0.020 - f * 0.018
            right = 0.082 + f * 0.074

            m.beam(
                "Barreau de l'aile",
                sail_point(r, left - 0.005, 0.015),
                sail_point(r, right + 0.007, 0.015),
                0.019 if j in (0, 5) else 0.013,
                0.021, oak if j in (0, 5) else cloth_shadow,
                0.003, normal
            )

    m.cyl(
        "Moyeu en chêne", hub - normal * 0.022,
        hub + normal * 0.092, 0.099, wood, 0.013, 32
    )

    m.cyl(
        "Disque du moyeu", hub + normal * 0.089,
        hub + normal * 0.112, 0.073, oak, 0.007, 28
    )

    m.ball("Boulon du moyeu", hub + normal * 0.119,
           0.033, brass, sides=20, rings=10)

    # Sacs de farine, grain et bouquets de lavande.
    canvas = _material("#E8BC78")
    canvas_light = _material("#F4D59A")
    rope = _material("#9C653A")
    grain = _material("#EBAF39")

    _sack(m, (0.476, -0.245, 0), 1.04, -0.27,
          canvas, rope, grain)
    _sack(m, (0.663, -0.338, 0), 0.83, 0.28,
          canvas_light, rope, grain)
    _sack(m, (0.564, -0.483, 0), 0.71, -0.42,
          canvas, rope, grain)

    for x, y, size in [
        (-0.475, -0.345, 0.286),
        (-0.618, -0.215, 0.213),
        (-0.355, -0.506, 0.236),
        (-0.215, -0.604, 0.151),
        (0.247, -0.554, 0.193),
        (0.478, 0.123, 0.238),
        (0.545, 0.258, 0.175)
    ]:
        _lavender(m, (x, y, 0.001), size, leaves, flowers)

    for x, y, size in [
        (-0.695, -0.350, 0.109),
        (0.745, -0.203, 0.093),
        (0.388, -0.640, 0.088),
        (-0.512, 0.040, 0.128)
    ]:
        _grass(m, (x, y, 0.001), size, leaves)

    return m.root


# ============================================================
# 02 — LE PHARE AUX ROCHERS
# ============================================================

def phare():
    m = _Miniature("02 · Phare des Rochers", 1847)

    white = _material("#FFF0D0")
    cool_white = _material("#E6E0CC")
    red = _material("#E34432")
    red_light = _material("#F45B3D")
    red_dark = _material("#B9302B")
    navy = _material("#253F51")
    blue = _material("#386073")
    wood = _material("#A05B35")
    gold = _material("#E9AD42", 0.42, 0.0, 0.25)
    glass = _material("#497F91", 0.33)
    glow = _material("#FFD15B", 0.35, 1.65)
    core = _material("#FFF0A0", 0.32, 2.70)

    rocks = [
        _material("#657B88"),
        _material("#81949A"),
        _material("#526B7B"),
        _material("#9AA6A3"),
        _material("#718995")
    ]

    greens = [
        _material("#4F8870"),
        _material("#7CA66A"),
        _material("#A0B96E")
    ]

    # Rochers distincts, arrondis par l'érosion.
    formations = [
        (-0.090, 0.055, 0.189, 0.475, 0.443, 0.189, 2),
        (0.221, -0.061, 0.160, 0.371, 0.345, 0.160, 0),
        (-0.403, -0.178, 0.142, 0.302, 0.273, 0.142, 1),
        (0.410, 0.260, 0.153, 0.315, 0.289, 0.153, 1),
        (0.438, -0.287, 0.127, 0.267, 0.250, 0.127, 2),
        (-0.177, -0.429, 0.111, 0.308, 0.223, 0.111, 0),
        (-0.490, 0.225, 0.168, 0.286, 0.252, 0.168, 4),
        (0.029, 0.466, 0.115, 0.323, 0.223, 0.115, 3),
        (0.630, 0.012, 0.088, 0.196, 0.207, 0.088, 4),
        (0.252, -0.538, 0.067, 0.191, 0.155, 0.067, 3),
        (-0.550, -0.420, 0.076, 0.192, 0.139, 0.076, 2),
        (-0.700, 0.019, 0.078, 0.151, 0.187, 0.078, 0),
        (0.618, 0.424, 0.067, 0.172, 0.154, 0.067, 0),
        (0.605, -0.486, 0.052, 0.131, 0.113, 0.052, 1)
    ]

    for i, (x, y, z, rx, ry, rz, color) in enumerate(formations):
        m.rock(
            "Rocher %02d" % (i + 1), (x, y, z),
            (rx, ry, rz), rocks[color],
            sides=9 + i % 3, angle=m.rng.random() * _TAU
        )

    # Assise de la tour.
    m.lathe(
        "Fondation", (0, 0, 0),
        [
            (0.301, 0.228),
            (0.351, 0.255),
            (0.365, 0.300),
            (0.356, 0.347),
            (0.325, 0.382),
            (0.294, 0.391)
        ],
        cool_white, 48
    )

    m.lathe(
        "Plinthe marine", (0, 0, 0),
        [
            (0.330, 0.325),
            (0.344, 0.338),
            (0.346, 0.366),
            (0.333, 0.386),
            (0.298, 0.397)
        ],
        navy, 48
    )

    # Une seule enveloppe continue pour les rayures.
    levels = [
        (0.378, 0.306),
        (0.405, 0.307),
        (0.591, 0.282),
        (0.785, 0.254),
        (0.970, 0.229),
        (1.155, 0.205),
        (1.309, 0.190),
        (1.337, 0.195)
    ]

    sides = 48
    verts = []
    faces = []

    for z, r in levels:
        for i in range(sides):
            a = _TAU * i / sides
            verts.append((r * _C(a), r * _S(a), z))

    for j in range(len(levels) - 1):
        for i in range(sides):
            k = (i + 1) % sides
            faces.append((
                j * sides + i, j * sides + k,
                (j + 1) * sides + k, (j + 1) * sides + i
            ))

    faces.append(tuple(reversed(range(sides))))
    top = (len(levels) - 1) * sides
    faces.append(tuple(top + i for i in range(sides)))

    tower = m.mesh("Tour rayée", verts, faces, white, smooth=True)
    tower.data.materials.append(red)

    for j in range(len(levels) - 1):
        for i in range(sides):
            tower.data.polygons[j * sides + i].material_index = (
                1 if j in (2, 4, 6) else 0
            )

    tower.data.polygons[-1].use_smooth = False
    tower.data.polygons[-2].use_smooth = False

    # Entrée et escalier sur le versant visible.
    n = _V((0.26, -0.966, 0)).normalized()
    t = _V((-n.y, n.x, 0))
    up = _V((0, 0, 1))

    m.arch(
        "Encadrement de la porte", n * 0.294 + up * 0.365,
        n, 0.177, 0.281, 0.049, navy, 0.009
    )

    m.arch(
        "Porte du gardien", n * 0.321 + up * 0.371,
        n, 0.139, 0.245, 0.023, blue, 0.006
    )

    _round_window(
        m, n * 0.337 + up * 0.536,
        n, 0.036, gold, glass
    )

    m.ball("Poignée de la porte", n * 0.351 + t * 0.042 + up * 0.449,
           0.011, gold, sides=14, rings=8)

    for i in range(4):
        distance = 0.327 + i * 0.080
        height = 0.361 - i * 0.050

        _facade_box(
            m, "Marche en pierre",
            n * distance + up * (height - 0.045),
            n, (0.211 + i * 0.021, 0.112, 0.090),
            cool_white if i % 2 == 0 else rocks[3], 0.012
        )

    for a, z, r in [
        (0.05, 0.711, 0.269),
        (-1.20, 0.877, 0.243),
        (0.14, 1.075, 0.218),
        (-1.04, 1.226, 0.198)
    ]:
        normal = _V((_C(a), _S(a), 0))
        _round_window(
            m, normal * r + up * z,
            normal, 0.060, navy, glass
        )

    # Galerie en encorbellement.
    m.lathe(
        "Console de galerie", (0, 0, 0),
        [
            (0.193, 1.284),
            (0.214, 1.298),
            (0.228, 1.326),
            (0.273, 1.352),
            (0.303, 1.365),
            (0.305, 1.381),
            (0.294, 1.392)
        ],
        white, 48
    )

    m.lathe(
        "Plateforme", (0, 0, 0),
        [
            (0.282, 1.370),
            (0.321, 1.379),
            (0.327, 1.395),
            (0.322, 1.411),
            (0.307, 1.418)
        ],
        navy, 48
    )

    m.cyl("Plancher de galerie", (0, 0, 1.407), (0, 0, 1.425),
          0.297, blue, 0.005, 48)

    for i in range(12):
        a = _TAU * i / 12
        p = _V((0.289 * _C(a), 0.289 * _S(a), 0))

        m.cyl(
            "Montant du garde-corps",
            p + up * 1.413, p + up * 1.535,
            0.009, navy, 0.003, 12
        )

    for z, radius in [(1.469, 0.007), (1.532, 0.012)]:
        m.torus(
            "Lisse de galerie", (0, 0, z),
            0.289, radius, navy, sides=48, tube=8
        )

    # Lanterne lumineuse sans objet Light.
    m.lathe(
        "Pied du fanal", (0, 0, 0),
        [
            (0.155, 1.420),
            (0.183, 1.433),
            (0.187, 1.460),
            (0.171, 1.478),
            (0.156, 1.483)
        ],
        red_dark, 40
    )

    m.cyl(
        "Chambre lumineuse", (0, 0, 1.477), (0, 0, 1.682),
        0.144, glow, 0.009, 40
    )

    for i in range(8):
        a = _TAU * i / 8 + _PI / 8
        p = _V((0.153 * _C(a), 0.153 * _S(a), 0))

        m.cyl(
            "Châssis de lanterne",
            p + up * 1.467, p + up * 1.695,
            0.011, navy, 0.003, 12
        )

        mid = a + _PI / 8
        normal = _V((_C(mid), _S(mid), 0))

        _facade_box(
            m, "Reflet du fanal",
            normal * 0.144 + up * 1.585, normal,
            (0.039, 0.009, 0.147), core, 0.004
        )

    for z in (1.479, 1.680):
        m.torus(
            "Anneau du fanal", (0, 0, z),
            0.154, 0.013, gold, sides=40, tube=10
        )

    m.lathe(
        "Corniche de lanterne", (0, 0, 0),
        [
            (0.161, 1.668),
            (0.192, 1.681),
            (0.211, 1.695),
            (0.208, 1.711),
            (0.181, 1.718)
        ],
        navy, 40
    )

    m.lathe(
        "Coupole écarlate", (0, 0, 0),
        [
            (0.190, 1.702),
            (0.211, 1.712),
            (0.210, 1.725),
            (0.191, 1.745),
            (0.158, 1.771),
            (0.114, 1.790),
            (0.064, 1.805),
            (0.024, 1.821),
            (0.000, 1.825)
        ],
        red_light, 48
    )

    m.cyl("Flèche", (0, 0, 1.806), (0, 0, 1.863),
          0.014, navy, 0.004, 16)
    m.ball("Pommeau", (0, 0, 1.864), 0.024, gold)

    # Bovins d'amarrage et cordage.
    for x, y, z in [(0.452, -0.181, 0.192), (0.545, 0.120, 0.170)]:
        m.cyl("Borne d'amarrage", (x, y, z), (x, y, z + 0.107),
              0.032, wood, 0.006, 18)
        m.cyl("Tête de borne", (x, y, z + 0.086), (x, y, z + 0.112),
              0.043, navy, 0.006, 18)

    # Bouée posée contre les rochers.
    buoy_n = _V((0.80, -0.60, 0.19)).normalized()
    buoy_rot = up.rotation_difference(buoy_n)
    buoy_center = _V((0.501, -0.348, 0.226))

    m.torus(
        "Bouée de sauvetage", buoy_center,
        0.091, 0.026, red_light, buoy_rot, 40, 12
    )

    for i in range(4):
        angle = _PI / 4 + i * _PI / 2
        verts = []
        faces = []
        na, nb = 7, 12

        for j in range(na + 1):
            a = angle - 0.20 + 0.40 * j / na

            for k in range(nb):
                b = _TAU * k / nb
                r = 0.091 + 0.0272 * _C(b)
                local = _V((r * _C(a), r * _S(a), 0.0272 * _S(b)))
                verts.append(buoy_center + buoy_rot @ local)

        for j in range(na):
            for k in range(nb):
                q = (k + 1) % nb
                faces.append((
                    j * nb + k, (j + 1) * nb + k,
                    (j + 1) * nb + q, j * nb + q
                ))

        m.mesh("Bande blanche de la bouée", verts, faces, white, True)

    for x, y, z, size in [
        (-0.449, -0.224, 0.244, 0.116),
        (0.368, 0.347, 0.254, 0.136),
        (-0.560, 0.230, 0.268, 0.095),
        (0.665, 0.012, 0.134, 0.083),
        (-0.339, -0.451, 0.157, 0.077)
    ]:
        _grass(m, (x, y, z), size, greens, 7)

    return m.root


# ============================================================
# 03 — LA CABANE DU BOIS JOLI
# ============================================================

def _pine(m, x, y, height, radius, trunk, foliage):
    m.cyl(
        "Tronc de sapin", (x, y, 0), (x, y, height * 0.75),
        radius * 0.175, trunk, 0.008, 18,
        radius_top=radius * 0.105
    )

    layers = [
        (0.150, 0.590, 1.000),
        (0.335, 0.750, 0.846),
        (0.510, 0.885, 0.663),
        (0.676, 1.000, 0.462)
    ]

    for i, (bottom, top, width) in enumerate(layers):
        h = (top - bottom) * height
        r = radius * width
        z = bottom * height

        m.lathe(
            "Couronne de sapin", (x, y, z),
            [
                (r * 0.30, 0.000),
                (r * 0.76, h * 0.017),
                (r * 0.95, h * 0.058),
                (r, h * 0.105),
                (r * 0.98, h * 0.158),
                (r * 0.86, h * 0.275),
                (r * 0.66, h * 0.438),
                (r * 0.47, h * 0.613),
                (r * 0.29, h * 0.771),
                (r * 0.13, h * 0.921),
                (r * 0.054, h * 0.985),
                (0.000, h)
            ],
            foliage[i], 28
        )


def cabane():
    m = _Miniature("03 · Cabane du Bois Joli", 1923)

    logs = [
        _material("#A95B30"),
        _material("#BA6B37"),
        _material("#C77A40"),
        _material("#B86734")
    ]

    endwood = _material("#E9AC64")
    heartwood = _material("#CE8747")
    dark = _material("#623824")
    walnut = _material("#7D452B")
    trim = _material("#E9B56F")
    cream = _material("#FFE2A1")
    door = _material("#347C78")
    door_light = _material("#46968A")
    glass = _material("#FFC75C", 0.40, 0.48)
    glint = _material("#FFE59A", 0.36, 0.61)
    brass = _material("#EDAB3E", 0.42, 0.0, 0.20)

    roof_colors = [
        _material("#285967"),
        _material("#316E78"),
        _material("#39818A"),
        _material("#337680"),
        _material("#428D90")
    ]

    brick = _material("#B94F36")
    brick_light = _material("#D56B44")
    mortar = _material("#E8BB89")
    smoke = _material("#E4E2D9")
    smoke_light = _material("#F4EDE0")

    greens = [
        _material("#245E49"),
        _material("#2E7955"),
        _material("#40905B"),
        _material("#62A665")
    ]

    grass = [
        _material("#64934F"),
        _material("#89AB58"),
        _material("#A6BC66")
    ]

    stone = _material("#8B938C")
    stone_light = _material("#B2A88D")

    cx, cy = -0.028, -0.035
    hx, hy = 0.486, 0.413
    front = cy - hy
    back = cy + hy
    left = cx - hx
    right = cx + hx

    # Sapins décalés afin de conserver la silhouette du chalet.
    _pine(m, -0.732, 0.313, 1.498, 0.246, walnut, greens)
    _pine(m, 0.399, 0.671, 1.145, 0.246, walnut, greens)

    # Pierres de fondation.
    for x in (left + 0.040, right - 0.040):
        for y in (front + 0.035, back - 0.035):
            m.box(
                "Pierre de fondation", (x, y, 0.068),
                (0.178, 0.172, 0.136), stone, 0.025
            )

    m.box(
        "Longrine", (cx, cy, 0.123),
        (1.012, 0.868, 0.098), dark, 0.019
    )

    # Cœur de la construction, en retrait des rondins.
    m.box(
        "Ossature", (cx, cy, 0.461),
        (0.943, 0.794, 0.674), walnut, 0.012
    )

    # Rondins croisés et bois de bout.
    for row in range(8):
        z = 0.170 + row * 0.088
        extra = 0.044 if row % 2 == 0 else 0.073
        extra_y = 0.072 if row % 2 == 0 else 0.043

        for side, y in enumerate((front, back)):
            a = _V((left - extra, y, z))
            b = _V((right + extra, y, z))

            m.cyl(
                "Rondin de façade", a, b, 0.054,
                logs[(row + side) % len(logs)], 0.007, 20
            )

            for sign, p in ((-1, a), (1, b)):
                axis = _V((sign, 0, 0))

                m.cyl(
                    "Bois de bout", p - axis * 0.003,
                    p + axis * 0.006, 0.045, endwood, 0.003, 20
                )

                if sign == 1 and row % 2 == 0:
                    m.cyl(
                        "Cœur du rondin", p + axis * 0.005,
                        p + axis * 0.009, 0.024,
                        heartwood, 0.002, 18
                    )

        for side, x in enumerate((left, right)):
            a = _V((x, front - extra_y, z + 0.008))
            b = _V((x, back + extra_y, z + 0.008))

            m.cyl(
                "Rondin latéral", a, b, 0.053,
                logs[(row + side + 2) % len(logs)], 0.007, 20
            )

            for sign, p in ((-1, a), (1, b)):
                axis = _V((0, sign, 0))

                m.cyl(
                    "Coupe du rondin", p - axis * 0.003,
                    p + axis * 0.006, 0.044, endwood, 0.003, 20
                )

                if sign == -1 and row % 2:
                    m.cyl(
                        "Cerne du bois", p + axis * 0.005,
                        p + axis * 0.009, 0.022,
                        heartwood, 0.002, 16
                    )

    # Pignons recouverts de planches verticales.
    eave = 0.810
    ridge = 1.270
    half_roof = 0.632
    roof_slope = (ridge - eave) / half_roof

    for sign in (-1, 1):
        n = _V((0, sign, 0))
        t = _V((-n.y, n.x, 0))
        y = front if sign == -1 else back

        m.prism(
            "Pignon",
            [(-0.514, 0.754), (0.514, 0.754), (0, 1.262)],
            (cx, y, 0), t, n, 0.061, walnut, 0.007
        )

        for j in range(-5, 6):
            x = j * 0.087
            h = 1.243 - abs(x) * 0.935 - 0.756

            if h > 0.020:
                m.box(
                    "Bardage du pignon",
                    (cx + x, y + sign * 0.035, 0.756 + h * 0.5),
                    (0.083, 0.024, h),
                    logs[(j + 5) % 4], 0.005
                )

    # Couverture en bardeaux, cinq rangs arrondis par versant.
    roof_length = 1.111
    angle = math.atan(roof_slope)
    slope_length = math.hypot(half_roof, ridge - eave)

    for side in (-1, 1):
        down = _V((side * _C(angle), 0, -_S(angle)))
        outward = _V((side * _S(angle), 0, _C(angle)))
        ridge_point = _V((cx, cy, ridge))
        rot = Quaternion((0, 1, 0), side * angle)

        m.box(
            "Sous-toiture",
            ridge_point + down * (slope_length * 0.5)
            - outward * 0.028,
            (slope_length + 0.015, roof_length, 0.070),
            dark, 0.014, rot
        )

        for row in range(5):
            step = slope_length / 5
            d = (row + 0.5) * step
            layer = 0.022 + (4 - row) * 0.009
            gap = 0.007
            tile_width = roof_length / 7
            offset = 0.5 * tile_width if row % 2 else 0.0

            for j in range(-1, 8):
                y0 = -roof_length / 2 + j * tile_width + offset
                y1 = y0 + tile_width

                y0 = max(y0, -roof_length / 2)
                y1 = min(y1, roof_length / 2)

                if y1 - y0 < 0.025:
                    continue

                pos = (
                    ridge_point + down * d
                    + outward * layer
                    + _V((0, (y0 + y1) / 2, 0))
                )

                color = roof_colors[
                    1 + ((row * 3 + j + (1 if side > 0 else 0)) % 4)
                ]

                m.box(
                    "Bardeau", pos,
                    (step + 0.035, y1 - y0 - gap, 0.040),
                    color, 0.012, rot
                )

        # Planche de rive du côté bas.
        edge = ridge_point + down * slope_length

        m.box(
            "Planche d'égout", edge - _V((0, 0, 0.027)),
            (0.063, roof_length + 0.037, 0.094),
            walnut, 0.012
        )

        for sy in (-1, 1):
            y = cy + sy * (roof_length / 2 + 0.016)
            a = _V((cx, y, ridge + 0.042))
            b = _V((cx + side * (half_roof + 0.015), y, eave - 0.013))

            m.beam(
                "Rive du pignon", a, b,
                0.077, 0.063, trim, 0.013, (0, 1, 0)
            )

    m.cyl(
        "Faîtage", (cx, cy - 0.598, ridge + 0.065),
        (cx, cy + 0.598, ridge + 0.065),
        0.050, roof_colors[0], 0.010, 24
    )

    # Fenêtre ronde sous le faîte.
    _round_window(
        m, (cx, front - 0.052, 0.988),
        (0, -1, 0), 0.099, cream, glass
    )

    # Porte et perron.
    door_x = cx - 0.183
    door_y = front - 0.054

    m.box(
        "Huisserie", (door_x, door_y, 0.403),
        (0.325, 0.080, 0.586), dark, 0.018
    )

    m.box(
        "Porte turquoise", (door_x, door_y - 0.043, 0.400),
        (0.257, 0.037, 0.531), door, 0.012
    )

    for i in range(5):
        m.box(
            "Planche de porte",
            (door_x + (i - 2) * 0.048, door_y - 0.066, 0.395),
            (0.044, 0.018, 0.505),
            door_light if i % 2 == 0 else door, 0.005
        )

    for sign in (-1, 1):
        m.box(
            "Montant de porte",
            (door_x + sign * 0.147, door_y - 0.034, 0.410),
            (0.047, 0.068, 0.587), trim, 0.008
        )

    m.box(
        "Linteau", (door_x, door_y - 0.041, 0.701),
        (0.369, 0.093, 0.066), trim, 0.012
    )

    for z in (0.219, 0.435):
        m.box(
            "Ferrure", (door_x - 0.076, door_y - 0.085, z),
            (0.101, 0.019, 0.022), dark, 0.005
        )

    m.ball(
        "Poignée", (door_x + 0.080, door_y - 0.103, 0.360),
        0.020, brass
    )

    _round_window(
        m, (door_x, door_y - 0.078, 0.548),
        (0, -1, 0), 0.061, cream, glint
    )

    for i in range(3):
        h = 0.135 - i * 0.044

        m.box(
            "Marche du perron",
            (door_x, front - 0.129 - i * 0.095, h * 0.5),
            (0.391 + i * 0.028, 0.120, h),
            logs[2 - i], 0.014
        )

        m.box(
            "Nez de marche",
            (door_x, front - 0.177 - i * 0.095, h - 0.009),
            (0.409 + i * 0.028, 0.034, 0.024),
            endwood, 0.006
        )

    # Fenêtres éclairées et volets.
    _window(
        m, (cx + 0.201, front - 0.058, 0.469),
        (0, -1, 0), 0.242, 0.265,
        trim, glass, dark, endwood
    )

    for sign in (-1, 1):
        x = cx + 0.201 + sign * 0.160

        m.box(
            "Volet de façade", (x, front - 0.078, 0.470),
            (0.066, 0.034, 0.238), door, 0.008
        )

        for z in (0.397, 0.536):
            m.box(
                "Traverse de volet", (x, front - 0.099, z),
                (0.063, 0.015, 0.018), door_light, 0.003
            )

    _window(
        m, (right + 0.052, cy - 0.110, 0.495),
        (1, 0, 0), 0.268, 0.270,
        trim, glass, dark, endwood
    )

    # Jardinière sous la fenêtre de façade.
    m.box(
        "Jardinière", (cx + 0.201, front - 0.136, 0.296),
        (0.274, 0.112, 0.077), walnut, 0.011
    )

    m.box(
        "Rebord de jardinière", (cx + 0.201, front - 0.140, 0.331),
        (0.291, 0.128, 0.027), logs[2], 0.006
    )

    flower_colors = [
        _material("#EF6545"),
        _material("#FFD15D"),
        _material("#F29475")
    ]

    for i in range(7):
        x = cx + 0.096 + i * 0.035
        y = front - 0.144 + (0.012 if i % 2 else -0.009)

        m.ball(
            "Feuillage de jardinière", (x, y, 0.352),
            (0.037, 0.035, 0.042),
            greens[2 + i % 2], sides=12, rings=8
        )

        m.ball(
            "Fleur", (x, y - 0.014, 0.379 + 0.008 * (i % 3)),
            0.022, flower_colors[i % 3], sides=12, rings=8
        )

    # Cheminée maçonnée traversant la pente droite.
    chimney_x = cx + 0.249
    chimney_y = cy + 0.202

    m.box(
        "Corps de cheminée", (chimney_x, chimney_y, 1.251),
        (0.183, 0.176, 0.497), mortar, 0.011
    )

    for j in range(5):
        z = 1.123 + j * 0.077

        m.box(
            "Rang de briques",
            (chimney_x, chimney_y, z),
            (0.193, 0.185, 0.067),
            brick if j % 2 == 0 else brick_light, 0.007
        )

        x_offset = 0.027 if j % 2 else -0.034
        y_offset = -0.029 if j % 2 else 0.018

        m.box(
            "Joint de brique",
            (chimney_x + x_offset, chimney_y - 0.094, z),
            (0.009, 0.008, 0.059), mortar, 0.002
        )

        m.box(
            "Joint latéral",
            (chimney_x + 0.098, chimney_y + y_offset, z),
            (0.007, 0.009, 0.058), mortar, 0.002
        )

    m.box(
        "Couronnement de cheminée",
        (chimney_x, chimney_y, 1.493),
        (0.239, 0.226, 0.073), brick, 0.014
    )

    m.box(
        "Ouverture de cheminée",
        (chimney_x, chimney_y, 1.532),
        (0.155, 0.145, 0.012), dark, 0.005
    )

    # Panache légèrement déporté vers la droite de l'image.
    smoke_puffs = [
        (0.000, 0.000, 1.567, 0.046, 0.043, 0.055),
        (0.016, 0.008, 1.625, 0.067, 0.059, 0.068),
        (0.058, 0.018, 1.680, 0.083, 0.071, 0.076),
        (0.114, 0.035, 1.740, 0.093, 0.078, 0.079),
        (0.188, 0.058, 1.784, 0.095, 0.082, 0.075),
        (0.258, 0.077, 1.820, 0.071, 0.060, 0.056)
    ]

    for i, (dx, dy, z, rx, ry, rz) in enumerate(smoke_puffs):
        m.ball(
            "Bouffée de fumée",
            (chimney_x + dx, chimney_y + dy, z),
            (rx, ry, rz),
            smoke if i < 3 else smoke_light,
            sides=24, rings=14
        )

    # Tas de bûches, coupes tournées vers +X.
    pile_y = cy + 0.173
    pile_x = right + 0.149

    for sy in (-1, 1):
        m.box(
            "Support du bois",
            (pile_x, pile_y + sy * 0.137, 0.041),
            (0.331, 0.045, 0.082), dark, 0.008
        )

    for row, count in enumerate((4, 3, 2)):
        for i in range(count):
            y = pile_y + (i - (count - 1) * 0.5) * 0.095
            z = 0.099 + row * 0.083
            length = m.rng.uniform(0.254, 0.304)
            x = pile_x + m.rng.uniform(-0.012, 0.012)

            a = _V((x - length * 0.5, y, z))
            b = _V((x + length * 0.5, y, z))

            m.cyl(
                "Bûche", a, b, 0.049,
                logs[(row + i) % 4], 0.005, 18
            )

            m.cyl(
                "Coupe de bûche", b - _V((0.002, 0, 0)),
                b + _V((0.007, 0, 0)),
                0.041, endwood, 0.003, 18
            )

            m.cyl(
                "Cœur de bûche", b + _V((0.006, 0, 0)),
                b + _V((0.009, 0, 0)),
                0.021, heartwood, 0.001, 16
            )

    # Hache plantée dans un billot.
    stump = _V((0.693, -0.322, 0))

    m.cyl(
        "Billot", stump, stump + _V((0, 0, 0.172)),
        0.105, walnut, 0.010, 24, radius_top=0.094
    )

    m.cyl(
        "Dessus du billot",
        stump + _V((0, 0, 0.166)),
        stump + _V((0, 0, 0.180)),
        0.087, endwood, 0.004, 24
    )

    m.cyl(
        "Manche de hache",
        stump + _V((-0.012, 0.008, 0.194)),
        stump + _V((0.089, 0.029, 0.424)),
        0.015, logs[2], 0.004, 14,
        radius_top=0.019
    )

    axe_steel = _material("#667D85", 0.46, 0.0, 0.25)
    axe_edge = _material("#B7C7C4", 0.36, 0.0, 0.30)

    m.prism(
        "Fer de hache",
        [
            (-0.085, 0.179), (0.032, 0.192),
            (0.037, 0.236), (-0.059, 0.251)
        ],
        stump, (1, 0, 0), (0, -1, 0),
        0.045, axe_steel, 0.006
    )

    m.beam(
        "Tranchant",
        stump + _V((-0.085, 0, 0.180)),
        stump + _V((-0.059, 0, 0.249)),
        0.012, 0.049, axe_edge, 0.003, (0, -1, 0)
    )

    # Pierres et végétation ponctuelle, sans dalle de terrain.
    for i, (x, y, r) in enumerate([
        (-0.592, -0.512, 0.085),
        (-0.661, -0.382, 0.063),
        (0.419, -0.632, 0.076),
        (0.797, -0.080, 0.058),
        (-0.462, -0.702, 0.065)
    ]):
        m.rock(
            "Pierre du sous-bois",
            (x, y, r * 0.54),
            (r * 1.15, r, r * 0.54),
            stone if i % 2 else stone_light,
            sides=9, angle=i * 0.8
        )

    for x, y, size in [
        (-0.626, -0.261, 0.162),
        (-0.555, -0.573, 0.126),
        (0.345, -0.593, 0.145),
        (0.540, -0.507, 0.103),
        (0.799, 0.235, 0.111),
        (0.611, 0.445, 0.151),
        (-0.784, 0.031, 0.131),
        (-0.409, -0.661, 0.090)
    ]:
        _grass(m, (x, y, 0.001), size, grass, 8)

    # Deux petits champignons au pied du chalet.
    mushroom_red = _material("#E35B38")

    for x, y, scale in [
        (-0.611, -0.438, 1.0),
        (-0.690, -0.487, 0.71)
    ]:
        m.cyl(
            "Pied de champignon",
            (x, y, 0.002), (x, y, 0.075 * scale),
            0.021 * scale, cream, 0.004, 14,
            radius_top=0.015 * scale
        )

        m.lathe(
            "Chapeau de champignon", (x, y, 0),
            [
                (0.015 * scale, 0.055 * scale),
                (0.045 * scale, 0.062 * scale),
                (0.052 * scale, 0.071 * scale),
                (0.047 * scale, 0.086 * scale),
                (0.032 * scale, 0.100 * scale),
                (0.000, 0.109 * scale)
            ],
            mushroom_red, 20
        )

        for a in (0.1, 2.2, 4.3):
            m.ball(
                "Point du champignon",
                (x + _C(a) * 0.026 * scale,
                 y + _S(a) * 0.026 * scale,
                 0.100 * scale),
                (0.008 * scale, 0.008 * scale, 0.005 * scale),
                cream, sides=10, rings=6
            )

    return m.root