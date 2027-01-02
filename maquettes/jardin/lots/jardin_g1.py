from outils import _material, _Miniature, _grass, _pine, _sack
from math import sin, cos, pi, tau
from mathutils import Quaternion as Q, Vector as V

_wood, _oak, _dark, _iron, _gold, _cream, _red, _blue, _leaf, _lime, _aqua, _white = (
    "935339", "D69453", "523035", "28394A", "FFBB40", "FFE7AC",
    "DF3938", "23589A", "287354", "84BE45", "48C4D5", "FFFBED")


def _rot(a):
    return Q((0, 0, 1), a)


class _Kit(_Miniature):
    def b(self, p, size, c, bevel=.015, q=None):
        return self.box("Menuiserie", p, size, _material(c), bevel, q)

    def e(self, p, size, c, q=None):
        return self.ball("Volume", p, size, _material(c), q)

    def r(self, p, end, radius, c, top=None):
        return self.cyl("Tige", p, end, radius, _material(c), radius_top=top)

    def t(self, p, radius, tube, c, q=None):
        return self.torus("Anneau", p, radius, tube, _material(c), q)

    def l(self, p, profile, c, scale=(1, 1)):
        return self.lathe("Profil", p, profile, _material(c), scale=scale)

    def path(self, pts, radius, c):
        for a, b in zip(pts, pts[1:]):
            self.r(a, b, radius, c)
        for p in pts[1:-1]:
            self.e(p, radius, c)

    def blade(self, a, b, width, c):
        a, b = V(a), V(b)
        self.e((a+b)/2, (width, width*.52, (a-b).length*.52), c,
               (b-a).to_track_quat('Z', 'Y'))


def igloo():
    m = _Kit("Le bivouac", 101)
    frost = "B6DAF3"
    m.l((-.18,.16,0),[(.657*cos(i*pi/20),.717*sin(i*pi/20)) for i in range(11)],"88B6D7")
    for j,n in enumerate((16,15,12,9,6)):
        a = (j+.5)*.274
        d = .68*cos(a)
        for i in range(n):
            u = tau*(i+.48*(j%2))/n
            m.b((d*cos(u)-.18,d*sin(u)+.16,.68*sin(a)+.023),
                (.154,2*d*sin(pi/n)+.024,.207), (_white,"E6F6FF","D7EDFF")[(i+j)%3],
                .035,_rot(u) @ Q((0,1,0),-a))
    m.e((-.18,.16,.702),(.223,.223,.073),_white)
    for y in (-.57,-.76):
        m.arch("Tunnel",(-.18,y,0),(0,-1,0),.61,.55,.213,_material(frost),.033)
    m.arch("Nuit",(-.18,-.876,0),(0,-1,0),.406,.45,.025,_material("203A62"))
    for s in (-1,1):
        m.b((-.18+s*.264,-.87,.124),(.12,.112,.248),_white,.022)
    for i in range(7):
        a = pi*(i+.5)/7
        m.b((-.18+.267*cos(a),-.87,.24+.267*sin(a)),(.123,.128,.124),_white,.018,Q((0,1,0),-a))
    for i in range(4):
        m.e((.25+i*.08,-.53+.042*sin(i*3),.023),(.1,.22,.022),(_oak,_wood)[i%2])
    for i in range(2):
        x = .58+.156*i
        m.b((x,.36,.509),(.103,.058,1.02),_red,.025,Q((1,0,0),-.19))
        m.e((x,.426,1.005),(.052,.065,.076),_red)
        m.b((x,.389,.828),(.108,.065,.075),_cream,.012,Q((1,0,0),-.19))
        m.b((x,.253,.41),(.088,.098,.127),_iron)
    for i in range(8):
        a = i*pi/4
        m.e((.714+.203*cos(a),-.284+.203*sin(a),.052),(.085,.075,.052),"778397")
    for s in (-1,1):
        m.r((.565,-.284+s*.11,.084),(.86,-.284-s*.11,.084),.043,_wood)
        m.e((.71+s*.062,-.275,.221),(.08,.09,.157),"FF6929",Q((0,1,0),s*.32))
    m.ball("Braise",(.731,-.34,.234),(.079,.067,.201),_material("FFCC36",emission=.8))
    return m.root


def chene():
    m = _Kit("Sous le chêne de Vincennes", 102)
    m.l((-.16,.14,0),[(.41,0),(.332,.176),(.264,.51),(.297,.783),(.243,1.22)],_wood)
    for i in range(7):
        a = i*tau/7-.48
        def root(t):
            r = .186+.53*t
            return (-.16+r*cos(a+.29*sin(t*pi)),.14+r*sin(a+.29*sin(t*pi)),.037+.09*(1-t)+.402*(1-t)**3)
        for j in range(5):
            r = .127-.018*j
            m.r(root(j/5),root((j+1)/5),r,("A36237",_wood)[i%2],r-.018)
            if j<4:
                m.e(root((j+1)/5),r-.018,("A36237",_wood)[i%2])
        x,y = -.102+.452*cos(a),.111+.433*sin(a)
        z = 1.35+.068*sin(3*a)
        if i%2==0:
            m.path([(-.16,.14,.625),(x*.95,y*.95,.984),(x,y,z)],.112,_wood)
        m.e((x,y,z),(.402,.39,.298),("519945","74AC34","398553")[i%3])
        m.e((x*.92,y*.92,z+.178),(.295,.31,.234),_lime)
    m.e((-.12,.13,1.572),(.573,.548,.304),"85BC39")
    m.e((.036,-.055,.61),(.096,.107,.166),"663523")
    # Une chouette dans la fourche
    m.r((-.14,.03,.69),(-.39,-.264,.815),.089,_wood,.056)
    m.e((-.35,-.223,.92),(.12,.109,.147),_oak)
    for d in (-1,1):
        m.e((-.297+d*.038,-.276+d*.038,.966),.051,_cream)
        m.e((-.27+d*.038,-.303+d*.038,.97),.024,_dark)
    m.e((-.273,-.302,.918),.025,_gold)
    for x,y in ((-.413,-.502),(-.225,-.625),(.488,.154),(.611,.229)):
        m.e((x,y,.054),(.048,.048,.054),_oak)
        m.e((x,y,.087),(.053,.053,.029),_dark)
    # Trône tourné vers la caméra
    q = _rot(pi/4)
    def seat(x,y,z):
        return V((.604,-.167,0))+q @ V((x,y,z))
    for x in (-.219,.219):
        for y in (-.159,.159):
            m.r(seat(x,y,0),seat(x,y,.398 if y<0 else .753),.031,_gold)
            m.e(seat(x,y,.402 if y<0 else .755),.044,_gold)
        m.b(seat(x,0,.368),(.075,.417,.066),_oak,.018,q)
    m.b(seat(0,0,.201),(.51,.429,.083),_gold,.028,q)
    m.b(seat(0,0,.266),(.433,.386,.088),_blue,.039,q)
    for y,w,h,c in ((.172,.46,.58,_gold),(.14,.384,.54,_blue)):
        m.arch("Dossier",seat(0,y,.229),q @ V((0,-1,0)),w,h,.048,_material(c),.012)
    for s in (-1,0,1):
        m.blade(seat(0,.098,.501),seat(s*.111,.098,.69-.08*abs(s)),.036,_gold)
    m.b(seat(0,.087,.504),(.156,.042,.034),_gold,.01,q)
    for x,y in ((-.62,-.54),(-.38,-.69),(.63,.28),(.72,.15)):
        m.e((x,y,.015),(.09,.046,.015),"E7A432",_rot(3*x))
    return m.root


def fontaine():
    m = _Kit("Les vœux du Palais", 103)
    stone = "E7C297"
    def octagon(bottom,top,r,c):
        m.cyl("Octogone",(0,0,bottom),(0,0,top),r,_material(c),.019,8)
    octagon(0,.1,.966,stone)
    octagon(.084,.38,.911,_cream)
    octagon(.35,.434,.962,stone)
    octagon(.425,.481,.879,_aqua)
    for i in range(8):
        a = (i+.5)*pi/4
        m.b((.834*cos(a),.834*sin(a),.463),(.112,.683,.128),_cream,.018,_rot(a))
    m.l((0,0,.473),[(.376,0),(.367,.067),(.245,.128),(.154,.263),(.136,.916)],stone)
    m.t((0,0,.554),.304,.026,_gold)
    for z,r,h in ((1.095,.507,.169),):
        m.l((0,0,z),[(0,-h),(.36*r,-h),(.77*r,-h*.72),(r,-.048),
                     (r,.02),(r-.055,.02),(r-.08,-.081),(0,-.081)],_cream)
        m.t((0,0,z+.017),r-.023,.034,stone)
        m.r((0,0,z-.074),(0,0,z-.008),r-.062,_aqua)
        m.t((0,0,z-h),r*.375,.029,_gold)
    for i in range(6):
        a = i*tau/6+.19
        x,y = cos(a),sin(a)
        def jet(t):
            return ((.42+.255*t)*x,(.42+.255*t)*y,1.087+.313*t-.921*t*t)
        m.path([jet(j/7) for j in range(8)],.026,"94E9F7")
        m.t((.675*x,.675*y,.486),.081,.012,_white)
        m.e((.675*x,.675*y,.498),(.047,.047,.044),_white)
        m.blade((0,0,1.28),(.176*x,.176*y,1.505),.062,_gold)
    m.e((0,0,1.521),(.085,.085,.173),_aqua)
    m.e((0,0,1.776),.049,"94E9F7")
    for x,y in ((.35,-.32),(.46,-.27),(-.23,-.52),(.59,.09),(-.42,.25)):
        m.r((x,y,.477),(x,y,.5),.05,_gold)
    for x,y in ((-.35,-.36),(.31,.398),(.21,-.55)):
        m.e((x,y,.49),(.101,.046,.014),_lime,_rot(x*5))
    return m.root


def mare():
    m = _Kit("Le passeur des nénuphars",104)
    m.l((0,0,0),[(0,0),(.91,0),(.965,.031),(.93,.066),(0,.066)],"329FA9",(1,.924))
    m.e((0,0,.065),(.873,.79,.029),_aqua)
    for i in range(13):
        a = i*tau/13
        m.e((.869*cos(a),.81*sin(a),.059),(.128,.102,.059),("859496","B7B6A1")[i%2])
    for i in range(6):
        m.b((-.44,-.867+i*.132,.164),(.493,.124,.065),(_oak,"B87444")[i%2])
    for x in (-.64,-.24):
        for y in (-.839,-.23):
            m.r((x,y,0),(x,y,.252),.043,_wood)
            m.t((x,y,.21),.045,.012,_cream)
    for i in range(5):
        x,y = -.65+i*.12,.324+.128*sin(.73*i)
        z = .514+.093*cos(3*i)
        m.r((x,y,.052),(x,y,z),.014,_leaf)
        m.e((x,y,z),(.042,.042,.119),_wood)
        m.blade((x,y,.06),(x+.103,y+.127,z*.83),.06,_lime)
    for x,y,r in ((.346,-.43,.235),(.061,-.568,.124),(-.052,-.009,.155),(.54,-.068,.13)):
        m.r((x,y,.076),(x,y,.113),r,_leaf)
        if r<.2:
            for i in range(5):
                a = tau*i/5
                m.blade((x,y,.114),(x+.099*cos(a),y+.099*sin(a),.19),.042,"FF91AF")
            m.e((x,y,.161),.038,_gold)
    m.e((.33,-.421,.204),(.155,.146,.119),_lime)
    m.e((.389,-.49,.29),(.157,.139,.108),_lime)
    for s in (-1,1):
        m.e((.331+s*.108,-.417+s*.108,.17),(.08,.071,.061),_leaf)
        x,y = .426+s*.062,-.527+s*.062
        m.e((x,y,.367),.055,_white)
        m.e((x+.03,y-.032,.378),.029,_iron)
    m.l((.297,.347,.081),[(0,0),(.259,0),(.38,.178),(.34,.178),(.237,.042),(0,.042)],_red,(1,.51))
    for x in (.155,.398):
        m.b((x,.347,.224),(.085,.325,.034),_oak)
    m.r((.18,.564,.298),(.62,.073,.29),.019,_wood)
    m.blade((.592,.105,.29),(.742,-.059,.279),.059,_oak)
    return m.root


def ile():
    m = _Kit("L'île du doublon",105)
    m.l((0,0,0),[(0,.001),(.971,.001),(.971,.006),(0,.006)],"EEFFFF",(1,.917))
    m.l((0,0,0),[(0,0),(.914,0),(.849,.088),(.671,.171),(.396,.196),(0,.196)],"FFD884",(1,.909))
    for i in range(7):
        a = i*.82+.45
        m.e((.726*cos(a),.661*sin(a),.121),(.148,.124,.117),("828999","ADB1B0")[i%2])
    for i in range(8):
        def trunk(t):
            return (-.426+.31*t*t,.184,.128+1.235*t)
        m.r(trunk(i/8),trunk((i+1.11)/8),.087-i*.004,_wood if i%2 else _oak,.106-i*.004)
    for i in range(8):
        a = i*pi/4
        # Palmes arquées, nervure centrale en relief
        verts, faces = [], []
        for j in range(11):
            t = j/10
            for k in (-1,0,1):
                w = k*(.003+.148*sin(pi*t))
                verts.append((-.116+.717*t*cos(a)-w*sin(a),.184+.717*t*sin(a)+w*cos(a),
                              1.371+.88*t-(1.14+.147*(i%2))*t*t-.39*abs(w)))
            if j:
                for n in (3*j,3*j+1):
                    faces.append((n-3,n,n+1,n-2))
        palm = m.mesh("Palme",verts,faces,_material((_lime,_leaf)[i%2]),True)
        palm.modifiers.new("Épaisseur","SOLIDIFY").thickness=.021
    for i in range(3):
        m.e((-.12+.11*cos(i*2),.184+.11*sin(i*2),1.312),.101,"81402B")
    m.b((.234,-.263,.313),(.621,.413,.273),_wood,.043)
    m.b((.234,-.263,.453),(.554,.354,.032),_dark)
    q = Q((1,0,0),-pi/3)
    hinge = V((.234,-.057,.448))
    lid = hinge + q @ V((0,-.206,.021))
    m.r((-.052,-.057,.448),(.521,-.057,.448),.033,_dark)
    for x in (.021,.447):
        m.r((x-.043,-.057,.448),(x+.043,-.057,.448),.046,_gold)
    for x in (.234,.021,.447):
        c = _oak if x==.234 else _gold
        m.b((x,lid.y,lid.z),(.628,.436,.154) if x==.234 else (.059,.454,.173),c,.041 if x==.234 else .01,q)
        if x!=.234:
            m.b((x,-.263,.317),(.057,.428,.278),c)
    m.b((.234,-.484,.411),(.112,.044,.115),_gold)
    m.e((.234,-.513,.414),.022,_dark)
    for i in range(10):
        m.e((.011+i%5*.107,-.362+i//5*.107,.478+.025*sin(i)),(.066,.06,.044),(_gold,_gold,"24CCAD")[i%3])
    m.blade((.556,.257,.117),(.602,.26,.379),.127,_iron)
    m.r((.593,.26,.31),(.712,.26,.85),.029,_oak)
    m.t((.73,.26,.894),.077,.022,_red,Q((1,0,0),pi/2))
    m.e((-.206,-.578,.147),(.126,.086,.073),"EF4D2B")
    for d in (-1,1):
        m.e((-.206+d*.055,-.601,.219),.032,_white)
        m.e((-.193+d*.055,-.624,.224),.016,_iron)
        m.r((-.206+d*.085,-.58,.143),(-.206+d*.169,-.636,.21),.024,_red)
        m.e((-.206+d*.173,-.641,.22),(.059,.047,.061),_red)
        for j in range(3):
            m.r((-.206+d*.079,-.556-j*.033,.132),(-.206+d*.157,-.511-j*.059,.072),.015,_red)
    return m.root

