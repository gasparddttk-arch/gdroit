from outils import _material, _Miniature, _grass, _pine
from math import sin, cos, pi, tau
from mathutils import Quaternion, Vector

_or, _bois, _miel, _lin, _fer, _vert, _clair, _rouge, _bleu, _pierre = (
    "FFC35B", "804431", "CB8045", "FFF0CF", "203949",
    "287653", "86BE54", "D73545", "276096", "D9BE93"
)


def _q(a, axis=(0, 0, 1)):
    return Quaternion(axis, a)


def _tour(n):
    return [tau*i/n for i in range(n)]


class _Decor(_Miniature):
    def b(self, p, size, c, r=.012, q=None):
        return self.box("Pan", p, size, _material(c), r, q)

    def e(self, p, size, c, q=None):
        return self.ball("Volume", p, size, _material(c), q)

    def t(self, a, b, r, c, end=None):
        return self.cyl("Tige", a, b, r, _material(c), .006, radius_top=end)

    def z(self, x, y, a, b, r, c, end=None):
        return self.t((x,y,a), (x,y,b), r, c, end)

    def o(self, p, r, d, c, q=None):
        return self.torus("Jonc", p, r, d, _material(c), q)

    def l(self, p, profile, c, scale=(1,1)):
        return self.lathe("Galbe", p, profile, _material(c), scale=scale)

    def f(self, p, outline, depth, c):
        return self.prism("Découpe", outline, p, (1,0,0), (0,-1,0),
                          depth, _material(c), .004)

    def fil(self, pts, r, c):
        for a,b in zip(pts, pts[1:]):
            self.t(a,b,r,c)
        for p in pts[1:-1]:
            self.e(p,r,c)


def _sapin(m,x,y,h,r,neige=False):
    _pine(m,x,y,h,r,_material(_bois),[_material(c) for c in ("19584E","26765B","399364","66AC5C")])
    if neige:
        for a,b,w in ((.15,.59,1),(.335,.75,.846),(.51,.885,.663),(.676,1,.462)):
            d=(b-a)*h
            m.l((x,y,a*h),[(k*r*w,t*d) for k,t in
                ((.65,.24),(.89,.25),(.94,.31),(.84,.392),(.49,.69),(.18,.963),(0,1.05))],"F6FCFF")


def pin():
    m=_Decor("Le garde-manger",71)
    _sapin(m,-.096,.083,1.089,.379)
    m.z(.172,-.214,0,.495,.032,_miel)
    m.b((.172,-.214,.459),(.34,.262,.048),_miel)
    for s in (-1,1):
        x=.172+s*.118
        m.z(x,-.214,.469,.656,.021,_bois)
        m.beam("Auvent",(.172,-.214,.731),(.172+s*.19,-.214,.599),.041,.318,_material(_rouge))
    m.e((.208,-.259,.507),(.097,.066,.037),_or)
    for x,y,z in ((-.23,-.328,.065),(-.084,-.363,.065),(.29,.194,.065)):
        m.e((x,y,z),(.089,.057,.065),_bois,_q(.35))
        for dx in (-.033,.017):
            m.o((x+dx,y,z),.055,.011,_miel,_q(pi/2,(0,1,0)))
    for x in (.054,.29):
        m.e((x,-.35,.457),.014,_or)
    m.e((.106,-.275,.539),(.056,.044,.061),_bleu)
    m.e((.133,-.297,.596),.043,_fer)
    m.t((.159,-.311,.593),(.207,-.328,.59),.022,_or,.003)
    return m.root


def _bosquet(neige):
    m=_Decor("Premières neiges" if neige else "La sapinière",72)
    for x,y,h,r in ((-.161,.146,1.065,.311),(.221,.174,.741,.246),(-.104,-.233,.559,.213)):
        _sapin(m,x,y,h,r,neige)
    for x,y,r in ((.245,-.205,.121),(.129,-.305,.069),(.358,-.299,.052)):
        m.e((x,y,r*.58),(r,r*.81,r*.58),"819199")
        if neige:
            m.e((x,y,r*.946),(r*.91,r*.735,r*.443),"EFF8FF")
    return m.root


def sapins():
    return _bosquet(False)


def sapinsneige():
    return _bosquet(True)


def _amanite(m,x,y,h,r,c):
    m.l((x,y,0),[(r*.49,0),(r*.54,h*.116),(r*.29,h*.57),(r*.41,h*.694)],_lin)
    m.l((x,y,h*.591),[(0,0),(.86*r,.012*h),(r,.084*h),(.984*r,.169*h),
        (.79*r,.309*h),(.432*r,.388*h),(0,.409*h)],c)
    for a in _tour(6):
        m.e((x+.73*r*cos(a),y+.73*r*sin(a),h*.911),(r*.143,r*.143,r*.087),_lin)
    m.e((x,y,h*.992),(r*.184,r*.173,r*.056),_lin)


def champignons():
    m=_Decor("La maison des spores",74)
    _amanite(m,-.136,.063,.912,.351,_rouge)
    _amanite(m,.271,.199,.536,.209,"FF773E")
    _amanite(m,.236,-.255,.314,.144,"ED5141")
    m.arch("Porte",(-.136,-.082,.008),(0,-1,0),.207,.327,.122,_material(_bois),.013)
    m.e((-.076,-.155,.145),.023,_or)
    m.t((-.08,.063,.398),(.001,.063,.398),.099,_bois)
    m.t((-.012,.063,.398),(.017,.063,.398),.073,"FFCD52")
    m.z(.027,.063,.322,.476,.012,_bois)
    for i in range(3):
        m.e((-.14+.046*i,-.212-i*.102,.019),(.082,.045,.019),_pierre)
    for a in _tour(4):
        m.e((.348+.065*cos(a),-.014+.083*sin(a),.028),(.053,.029,.028),_clair,_q(a))
    return m.root


def lavande():
    m=_Decor("Les sillons de Valensole",75)
    for j,y in enumerate((-.325,0,.325)):
        m.t((-.5,y,.068),(.5,y,.068),.068,_vert)
        for i in range(7):
            x=(i-3)*.14
            m.e((x,y,.098),(.08,.14,.095),"62945D")
            for s in (-1,0,1):
                h=.31+.135*m.rng.random()-.043*abs(s)
                m.t((x,y,.122),(x,y+.089*s,h-.063),.014,_clair)
                m.e((x,y+.084*s,h-.072),(.046,.044,.091),
                    ("7856BE","AD82EE","9462D2")[(i+s+j)%3],_q(-.32*s,(1,0,0)))
    return m.root


def cypres():
    m=_Decor("Les sentinelles",76)
    for x,y,h,r in ((-.204,.066,1.083,.193),(.166,.196,.813,.148)):
        m.z(x,y,0,h*.53,.047,_bois)
        m.l((x,y,0),[(r*k,h*t) for k,t in ((0,.103),(.73,.137),(1,.269),
            (.95,.483),(.716,.744),(.324,.941),(0,1))],_vert)
        for a in _tour(4):
            m.e((x+r*.48*cos(a),y+r*.48*sin(a),h*(.431+.091*sin(a))),
                (.56*r,.56*r,.252*h),"429050")
    m.l((.178,-.213,0),[(.089,0),(.17,.14),(.166,.237),(.086,.311),
        (.095,.392),(.066,.392),(.054,.29),(0,.211)],"D7693C")
    m.o((.178,-.213,.372),.094,.019,_or)
    for s in (-1,1):
        m.o((.178+s*.129,-.213,.274),.068,.019,_miel,_q(pi/2,(1,0,0)))
    for i in range(5):
        m.e((-.392+.083*i,-.246+.052*sin(i*3),.038),(.066,.041,.038),[_pierre,_lin][i%2],_q(i))
    m.o((.178,-.213,.186),.166,.013,_lin)
    return m.root


def olivier():
    m=_Decor("La récolte",77)
    m.fil([(-.156,.027,.077),(-.046,.044,.293),(-.16,.057,.483),(-.103,.087,.682)],.094,_bois)
    m.z(-.156,.027,0,.166,.143,_bois,.067)
    for i,(x,y,z) in enumerate(((-.276,.098,.657),(.12,.22,.711),(-.101,-.156,.713),(.234,-.048,.62),(-.083,.088,.866))):
        m.t((-.119,.049,.419),(x,y,z),.053,_miel,.031)
        m.e((x,y,z),(.216,.21,.162),("729744","9FB85D","5D914F")[i%3])
        for a in (-1.35,-.49):
            m.e((x+.181*cos(a),y+.181*sin(a),z-.051),(.032,.032,.047),"473855")
    for i in range(7):
        x=-.042+i*.077
        y=-.409+i*.062
        m.t((x,-.423,.025),(x,-.023,.025),.009,_bleu)
        m.t((-.056,y,.034),(.433,y,.034),.009,_bleu)
    for x,y in ((.304,-.139),(.23,-.307),(.149,-.248),(.068,-.36)):
        m.e((x,y,.065),(.049,.031,.033),"46364E",_q(x*9))
    return m.root

