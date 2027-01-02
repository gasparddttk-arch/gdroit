# Les cases calmes : de la végétation sans objet principal, pour que le terrain respire entre deux motifs.
from jardin_t1 import _Tile, _circle
from math import sin, cos, pi

def _bouquet(m, x, y, h, c, n=5, e=1.0):
    """Une touffe d'herbe en éventail."""
    for k in range(n):
        t = (k - (n - 1) / 2) / max(1, (n - 1) / 2)
        H = h * (1 - .35 * abs(t)) * m.rng.uniform(.88, 1.1)
        m.o((x + t * h * .34 * e, y + t * h * .16, H * .46), (h * .13, h * .1, H * .54), c[k % len(c)], (0, t * 34, 24))

def _fleur(m, x, y, h, c, r=2.5, tige="7FB84A", coeur="FFD052"):
    m.l((x, y, 0), (x, y, h), .9, tige)
    for u, v in _circle(5): m.o((x + r * .95 * u, y + r * .95 * v, h + v * r * .3), (r * .78, r * .68, r * .5), c)
    m.o((x, y - .4, h + r * .36), r * .56, coeur)

def _galet(m, x, y, r, c): m.o((x, y, r * .3), (r, r * .74, r * .5), c, (0, 0, m.rng.uniform(0, 180)))

def _semer(m, n, f, x=46, y=46):
    """Répartit n éléments en grille un peu décalée, jusqu'aux bords."""
    k = max(2, round(n ** .5)); pts = []
    for i in range(k):
        for j in range(k): pts.append((-x + 2 * x * (i + .5) / k + m.rng.uniform(-.34, .34) * 2 * x / k, -y + 2 * y * (j + .5) / k + m.rng.uniform(-.34, .34) * 2 * y / k))
    m.rng.shuffle(pts)
    for q, (a, b) in enumerate(pts[:n]): f(q, a, b)

HERBE = ("7FB84A", "98CC62", "CDEB9A")
def prairie_a():
    m = _Tile("Hautes herbes", 501)
    for x, y, h in [(-27, 20, 21), (-15, 30, 17), (-36, 6, 14), (24, -18, 20), (36, -6, 15), (14, -31, 14), (18, 28, 15)]: _bouquet(m, x, y, h, HERBE[:2] if h > 15 else HERBE[1:])
    for x, y in [(-6, -4), (4, 8), (-22, -24), (-32, -33), (40, 38)]:
        for u, v in _circle(3): m.o((x + 3.2 * u, y + 3.2 * v, 3.4), (3.1, 2.8, 1.3), "5FA04A")
        m.l((x, y, 0), (x, y, 3), .8, "5FA04A")
    for x, y in [(4, -14), (30, 12), (-45, -12)]: _galet(m, x, y, 4.4, "D9CDB0")

def prairie_b():
    m = _Tile("Tapis de fleurs", 502)
    for (x, y), c in zip([(-26, 18), (20, 22), (8, -24), (-32, -28)], ("FFF7E4", "F0523F", "FFC43A", "F39AB8")):
        for u, v in _circle(6): _fleur(m, x + 11 * u * m.rng.uniform(.6, 1.15), y + 10 * v * m.rng.uniform(.6, 1.15), m.rng.uniform(6, 11), c, 2.9, coeur="FFB32B" if c != "FFC43A" else "B96A22")
    for x, y, h in [(-4, 4, 12), (38, -8, 13), (-42, 0, 11), (36, 40, 11), (30, -36, 10)]: _bouquet(m, x, y, h, HERBE, 4)

def prairie_c():
    m = _Tile("Pissenlits", 503)
    for x, y, h in [(-22, 16, 17), (-30, 5, 12), (-12, 24, 13), (26, -14, 14), (34, -26, 10)]:
        m.l((x, y, 0), (x + 1, y, h), .9, "8DBF58"); m.o((x + 1, y, h + 3), 4, "FFFDF2")
        for u, v in _circle(4): m.o((x + 1 + 2.7 * u, y + 2.7 * v, h + 3.4), 2.4, "FFFFFF")
    for x, y, r, c in [(8, 10, 7, "D9CDB0"), (15, 3, 5, "EFE3C6"), (1, 2, 4, "BDB59C"), (-34, -30, 5, "EFE3C6"), (-26, -36, 4, "D9CDB0")]: _galet(m, x, y, r, c)
    for x, y, h in [(-8, -20, 12), (40, 20, 13), (-44, 28, 11), (10, 40, 12), (4, -40, 9)]: _bouquet(m, x, y, h, HERBE, 4)
    for s in (-1, 1):  # le papillon
        m.o((10 + s * 4, 12 + s * 2, 19), (4.6, 1, 4.4), "FF9F3A", (0, s * 24, 24)); m.o((10 + s * 3, 12 + s * 1.5, 14.6), (3, 1, 2.8), "FFD052", (0, -s * 24, 24))
    m.l((10, 11.6, 13), (10, 11.6, 21), .9, "422D34")

def _fronde(m, x, y, h, a, c, d):
    """Une feuille de fougère : deux palettes larges, l'une monte, l'autre retombe."""
    u, v = cos(a), sin(a)
    m.o((x + u * h * .36, y + v * h * .36, h * .36), (h * .42, h * .17, h * .06), c, (0, -38, a * 57.3))
    m.o((x + u * h * .84, y + v * h * .84, h * .46), (h * .36, h * .15, h * .055), d, (0, 22, a * 57.3))

def sousbois_a():
    m = _Tile("Fougères", 511)
    for x, y, h, c, d in [(-20, 16, 22, "4F9A4A", 0), (22, 24, 16, "6BB356", .4), (18, -18, 20, "418B52", .2), (-28, -26, 15, "6BB356", .7)]:
        for k in range(7): _fronde(m, x, y, h, d + k * pi * 2 / 7, c, ("6BB356", "98CC62")[k % 2])
        m.o((x, y, 2), 2.6, "2F6B45")
    for x, y, r in [(-2, -2, 5), (40, 2, 4), (-42, 6, 4)]: _galet(m, x, y, r, "8E9AA0")

FEUILLES = ("E98A32", "F2B33D", "C9552C", "D9A441")
def sousbois_b():
    m = _Tile("Feuilles d'automne", 512)
    for x, y, a, b in [(-22, 18, 19, 14), (20, -20, 16, 12), (30, 30, 12, 9)]: m.o((x, y, 0), (a, b, 6), "5FA04A"); m.o((x - 3, y + 2, 3), (a * .55, b * .55, 5), "7CBB59")
    def f(q, x, y): m.o((x, y, 1 + (q % 3) * .5 + (4.4 if (x + 22) ** 2 + (y - 18) ** 2 < 220 else 0)), (5.2, 2.9, .8), FEUILLES[q % 4], (0, 0, m.rng.uniform(0, 180)))
    _semer(m, 22, f)
    for x, y in [(2, 4), (9, -2), (-30, -24)]: m.o((x, y, 3), (3, 3, 3.6), "B8763A"); m.o((x, y, 5.6), (3.5, 3.5, 1.7), "7A4A2C"); m.l((x, y, 6), (x, y, 9), .7, "7A4A2C")

def sousbois_c():
    m = _Tile("Petites pousses", 513)
    for x, y, h in [(-24, 20, 15), (-12, 27, 10), (22, -12, 14), (31, -22, 10), (6, 2, 9), (-34, -20, 11), (30, 32, 12)]:
        m.l((x, y, 0), (x, y, h * .7), 1, "6BB356")
        for s in (-1, 1): m.o((x + s * h * .3, y, h * .82), (h * .36, h * .2, 1.4), "98CC62" if h > 11 else "6BB356", (0, -s * 24, 20))
    for x, y, r, c in [(-18, 4, 7, "8E9AA0"), (-10, -2, 5, "A9B4B4"), (12, 24, 5, "8E9AA0"), (-4, -32, 6, "A9B4B4"), (4, -36, 4, "8E9AA0")]: _galet(m, x, y, r, c)
    for x, y, h in [(38, 6, 8), (33, 11, 5.5), (-40, 34, 7), (14, -38, 6)]: m.l((x, y, 0), (x, y, h), 1.7, "FFF0D8"); m.o((x, y, h), (4, 4, 2.7), "C98652")

def neige_a():
    m = _Tile("Neige soufflée", 521)
    for x, y, a, b, h, c in [(-14, 20, 30, 9, 8, "FFFFFF"), (-20, 12, 26, 7, 4, "CFE0F7"), (22, -12, 28, 9, 7, "FFFFFF"), (18, -20, 24, 6, 3.5, "CFE0F7"), (-30, -26, 18, 7, 5, "FFFFFF"), (34, 30, 16, 7, 5, "FFFFFF")]: m.o((x, y, 0), (a, b, h), c, (0, 0, 18))
    for x, y in [(4, 4), (-42, 2), (8, 38), (40, 8), (-4, -38)]: m.o((x, y, .6), (5, 3, 2), "B7D3F2")

def neige_b():
    m = _Tile("Flaque gelée", 522)
    for x, y, a, b in [(8, -8, 30, 18), (-8, 2, 18, 12)]: m.o((x, y, 0), (a, b, 1), "A9D4F2", (0, 0, 14))
    for x, y, a, l in [(2, -12, 30, 12), (16, -4, -20, 9), (-10, 4, 10, 8)]: m.o((x, y, 1.3), (l, .9, .35), "FFFFFF", (0, 0, a))
    for x, y, h in [(-32, 24, 17), (-24, 32, 12), (32, 22, 15), (38, 14, 10), (-36, -20, 12)]:
        for k in (-1, 0, 1): m.l((x, y, 0), (x + k * h * .34, y + k * 2, h * (1 - .18 * abs(k))), .9, "9DB8D6"); m.o((x + k * h * .34, y + k * 2, h * (1 - .18 * abs(k))), 2.1, "FFFFFF")
    for x, y, r in [(-20, -30, 7), (6, 34, 6), (40, -34, 6)]: m.o((x, y, 0), (r * 1.3, r, r * .7), "FFFFFF")

def neige_c():
    m = _Tile("Traces de lièvre", 523)
    for k in range(5):
        x, y = -34 + 16 * k, -28 + 13 * k + (4 if k % 2 else 0)
        for dx, dy, a, b in [(-3, 3.4, 4.2, 2), (-3, -3.4, 4.2, 2), (4, 1.6, 2.2, 1.6), (6.6, -1.6, 2.2, 1.6)]: m.o((x + dx, y + dy, .4), (a, b, .5), "AFC7E8", (0, 0, 38))
    for x, y in [(-24, 24), (-14, 31), (32, -24)]:
        for z, r in ((2.4, 4.6), (4.8, 4), (7, 2.8)): m.o((x, y, z), (r, r, 1.9), "8A5A3A" if z != 4.8 else "A56E45")
        m.o((x, y, 8.6), (2.6, 2.6, 1.4), "FFFFFF")
    for x, y, r in [(-36, 6, 7), (6, 36, 9), (18, 30, 6), (12, -34, 8), (40, 2, 6)]: m.o((x, y, 0), (r * 1.3, r, r * .62), "FFFFFF")

SEC = ("D9A93E", "EBC766", "B98A33")
def garrigue_a():
    m = _Tile("Herbes sèches", 531)
    for x, y, h in [(-26, 20, 20), (-14, 28, 15), (24, -16, 19), (35, -26, 13), (30, 28, 14), (-38, -22, 13)]: _bouquet(m, x, y, h, SEC)
    for x, y, r in [(0, 2, 9), (-20, -24, 7), (10, 34, 7), (8, -36, 6)]:
        m.o((x, y, r * .5), (r, r * .85, r * .7), "8FA15A")
        for u, v in _circle(5): m.o((x + r * .6 * u, y + r * .5 * v - 1, r * 1.05), 1.5, "E8A3C0")
    for x, y, r in [(14, 8, 5), (-38, 4, 4), (42, 4, 4)]: _galet(m, x, y, r, "FFF1D0")

def garrigue_b():
    m = _Tile("Dalles de calcaire", 532)
    for x, y, a, b, h, r in [(-18, 16, 34, 24, 5, 14), (18, 10, 24, 20, 3.6, -20), (-6, -20, 28, 18, 4.2, 6), (30, -22, 17, 14, 3, 30)]: m.b((x, y, h / 2), (a, b, h), "F7EBD0" if h > 4 else "EAD9B4", 1.8, (0, 0, r))
    for x, y in [(2, -4), (4, 26), (34, 30), (-36, -12), (14, -36), (-32, 36)]:
        m.o((x, y, 1.6), (4, 3, 2), "8FA15A")
        for u, v in _circle(3): _fleur(m, x + 3.4 * u, y + 3.4 * v, 5.5, "FFC93C", 1.9, "8FA15A", "E08A26")

def garrigue_c():
    m = _Tile("Lavandes sauvages", 533)
    for x, y, h in [(-26, 18, 17), (-13, 26, 13), (22, -18, 16), (33, -8, 12), (2, -2, 11), (-34, -28, 12), (30, 32, 13)]:
        m.o((x, y, h * .16), (h * .4, h * .34, h * .26), "8FA15A")
        for u, v in _circle(5): m.l((x + 1.5 * u, y + 1.5 * v, 2), (x + h * .3 * u, y + h * .26 * v, h * .7), .7, "7C9350"); m.o((x + h * .32 * u, y + h * .28 * v, h * .88), (1.9, 1.9, h * .26), "7B52C0" if u > 0 else "9A74DB", (0, 14 * u, 0))
    for x, y, r in [(-4, -24, 6), (4, -29, 4), (12, 14, 5), (-40, 2, 5), (42, 12, 4), (-10, 42, 4)]: _galet(m, x, y, r, "FFF6E2")

def rivage_a():
    m = _Tile("Rides de sable", 541)
    for k, (y, x, a) in enumerate([(34, -6, 36), (20, 8, 38), (6, -8, 34), (-8, 10, 36), (-22, -6, 36), (-36, 6, 34)]): m.o((x, y, 0), (a, 3.4, 2.5), "FFF4CC" if k % 2 else "EBD594", (0, 0, 7))
    for x, y, c in [(-26, 12, "F59E85"), (18, -2, "FFE9DC"), (30, -30, "F59E85")]:
        for k in range(-2, 3): m.o((x + k * 1.9, y + abs(k) * .8, 2.6), (1.5, 4, 2), c, (0, 0, -k * 20))
    m.o((-14, -30, 2), (4, 3, 3), "FFF7E6"); m.o((38, 14, 2), (3.4, 2.6, 2.4), "E9B98F")

def rivage_b():
    m = _Tile("Galets et algues", 542)
    G = ("C9C2B4", "E6DCC6", "A9A79F", "D9A48A")
    for q, (x, y, r) in enumerate([(-28, 20, 8), (-18, 25, 6), (-22, 12, 5), (-12, 17, 4), (20, -14, 9), (30, -18, 6), (26, -26, 5), (13, -22, 4), (34, 28, 6), (26, 34, 4), (-36, -26, 6), (-28, -32, 4)]): _galet(m, x, y, r, G[q % 4])
    for x, y, a in [(2, 4, 20), (-4, -28, -30), (38, 4, 70)]:
        for k in range(5): m.o((x - 8 + 4 * k, y + 2.6 * sin(k * 1.7), 1.4), (4, 2.1, 1.2), ("3E8B62", "5FA97A")[k % 2], (0, 0, a + 32 * cos(k * 1.7)))

def rivage_c():
    m = _Tile("Pas dans le sable", 543)
    for k in range(5):
        x, y, s = -34 + 17 * k, 24 - 12 * k, 1 if k % 2 else -1; a = -35
        cx, cy = x + 3.6 * s * .57, y + 3.6 * s * .82
        m.o((cx, cy, .4), (4.6, 2.5, .5), "DDC486", (0, 0, a)); m.o((cx - 5 * .82, cy + 5 * .57, .4), (2.2, 1.9, .5), "DDC486")
    for x, y, h in [(28, 28, 20), (37, 20, 15), (18, 35, 14), (-30, -24, 18), (-21, -32, 13), (-40, -14, 12)]: _bouquet(m, x, y, h, ("9DB35E", "C6CF7E", "B7A24E"), 5, .9)
    for x, y, r in [(4, 30, 4), (34, -28, 5), (-6, -36, 4)]: _galet(m, x, y, r, "F3B79A")

def _ride(m, x, y, a, b, c="EAF8FF", d=0, f=pi, w=1.1, rot=0):
    """Un arc d'écume plat."""
    from math import radians; vs = []; n = 16; R = radians(rot)
    for k in range(n + 1):
        t = d + f * k / n; e = w * sin(pi * k / n) ** .6 + .12
        for s in (-1, 1): X, Y = (a + s * e) * cos(t), (b + s * e) * sin(t); vs.append(((x + X * cos(R) - Y * sin(R)) / 100, (y + X * sin(R) + Y * cos(R)) / 100, .006))
    from jardin_t1 import _material
    m.mesh("Ride", vs, [(2 * k, 2 * k + 1, 2 * k + 3, 2 * k + 2) for k in range(n)], _material(c))

def mer_a():
    m = _Tile("Grandes rides", 551)
    for x, y, a, c in [(-20, 16, 15, "EAF8FF"), (-20, 10, 20, "A9E2F5"), (20, 24, 12, "A9E2F5"), (18, -14, 16, "EAF8FF"), (18, -20, 21, "A9E2F5"), (-28, -28, 12, "EAF8FF"), (38, 2, 8, "EAF8FF")]: _ride(m, x, y, a, a * .5, c, .35, 2.45, 1.5, 28)

def mer_b():
    m = _Tile("Reflets", 552)
    for x, y, a in [(-22, 20, 13), (-10, 14, 9), (24, 18, 10), (14, -18, 14), (28, -24, 9), (-30, -18, 10), (2, 38, 8), (-4, -38, 9)]: m.o((x, y, .3), (a, 1.7, .4), "BDEBF8", (0, 0, 28))
    for x, y, r in [(0, 0, 3), (5, 4, 2), (-3, 5, 1.6), (34, -4, 2.4), (30, 0, 1.5), (-38, 6, 2.2)]: m.o((x, y, .9), r, "EAF8FF")

def mer_c():
    m = _Tile("Banc de poissons", 553)
    for x, y in [(-16, 12), (-2, 20), (4, 6), (-20, -4), (16, 14), (18, -4), (-4, -10)]:
        a = 28; m.o((x, y, .3), (6.4, 2.8, .4), "4BA9CC", (0, 0, a)); m.o((x - 7 * cos(a / 57.3), y - 7 * sin(a / 57.3), .3), (2.6, 3, .35), "4BA9CC", (0, 0, a))
    for x, y, a in [(-30, 32, 11), (30, -28, 13), (34, 30, 9), (-34, -30, 10)]: _ride(m, x, y, a, a * .5, "EAF8FF", .35, 2.45, 1.3, 28)
