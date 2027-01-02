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


def _rose(m,x,y,z,r,c):
    for a in _tour(5):
        m.e((x+r*.51*cos(a),y,z+r*.51*sin(a)),r*.563,c)
    m.e((x,y-.43*r,z),r*.47,"FFAF74")


def arche():
    m=_Decor("Le banc des roses",51)
    for x in (-.544,.544):
        m.b((x,.093,.438),(.24,.34,.876),_pierre,.036)
        for z in (.092,.823):
            m.b((x,.093,z),(.332,.421,.154),_lin,.022)
    for i in range(11):
        a,b=i*pi/11+.005,(i+1)*pi/11-.005
        r=.719 if i==5 else .665
        m.f((0,.093,.879),[(d*cos(t),d*sin(t)) for d,t in
            ((.423,a),(r,a),(r,b),(.423,b))],.398 if i==5 else .344,[_lin,"EFD3A7"][i%2])
    for x in (-.304,.304):
        for y in (-.36,-.117):
            m.z(x,y,0,.26,.039,_fer)
        m.t((x,-.114,.204),(x,-.054,.565),.03,_fer)
    for i in range(3):
        m.b((0,-.372+.122*i,.268),(.851,.112,.061),_miel)
    for z in (.402,.524):
        m.b((0,-.089,z),(.834,.052,.11),_miel)
    for s,n in ((-1,12),(1,7)):
        pts=[]
        for i in range(n):
            a=max(0,i-5)*.242
            x=s*(.55*cos(a)+.045*sin(i*1.77))
            z=.081+.163*min(i,5)+.55*sin(a)
            pts.append((x,-.121,z))
            m.e((x,-.124,z),(.131,.082,.084),[_vert,_clair][i%2],_q(s*cos(i),(0,1,0)))
            if i%3==1:
                _rose(m,x,-.195,z,.109,[_rouge,"FF7171"][i%2])
        m.fil(pts,.028,_vert)
    for i,(x,y) in enumerate(((-.48,-.41),(-.227,-.566),(.084,-.605),(.386,-.514),(.564,-.336))):
        m.e((x,y,.021),(.131,.091,.021),[_pierre,"EFD7B7"][i%2],_q(.72*i))
        m.e((x+.05,y,.049),(.048,.026,.015),"FF7677",_q(i))
    for x in (-.302,.302):
        for z in (.402,.524):
            m.e((x,-.12,z),.015,_or)
    return m.root


def colonne():
    m=_Decor("Atlas",52)
    for i,w in enumerate((1.078,.885,.724)):
        m.b((0,0,.055+i*.101),(w,w,.11),[_pierre,_lin,_pierre][i],.027)
    m.z(0,0,.302,1.116,.201,_pierre,.16)
    for a in _tour(12):
        m.t((.193*cos(a),.193*sin(a),.353),(.16*cos(a),.16*sin(a),1.091),.051,_lin,.042)
    for z,r in ((.351,.285),(1.073,.245)):
        m.z(0,0,z-.044,z+.044,r,_lin)
        m.o((0,0,z+.022),r,.019,_or)
    m.b((0,0,1.143),(.566,.566,.097),_lin,.023)
    m.e((0,0,1.441),.261,_or)
    tilt=_q(.39,(0,1,0))
    for h in (-.129,0,.129):
        m.o(Vector((0,0,1.441))+tilt@Vector((0,0,h)),(.261**2-h*h)**.5,.011,"C47727",tilt)
    for a in _tour(3):
        m.o((0,0,1.441),.263,.01,"C47727",tilt@_q(a)@_q(pi/2,(1,0,0)))
    m.o((0,0,1.441),.289,.016,_fer,tilt@_q(pi/2,(1,0,0)))
    pts=[]
    for i in range(19):
        a=-2.6+.43*i
        r=.25 if i>3 else .348-.023*i
        p=(r*cos(a),r*sin(a),.333+.042*i)
        pts.append(p)
        m.e(p,(.056,.097,.045),[_vert,_clair][i%2],_q(a)@_q(.61*(-1)**i,(1,0,0)))
    m.fil(pts,.019,_vert)
    # Lunette de voyage sur son trépied et atlas déplié.
    for a in _tour(3):
        m.t((.511+.174*cos(a),-.456+.174*sin(a),.009),(.511,-.456,.489),.025,_bois)
    m.e((.511,-.456,.476),.065,_or)
    m.t((.609,-.563,.373),(.352,-.297,.821),.045,_fer,.087)
    m.t((.378,-.324,.778),(.342,-.288,.846),.105,_or)
    m.t((.342,-.288,.837),(.333,-.279,.857),.079,_bleu)
    for s in (-1,1):
        m.b((-.234+s*.099,-.58,.05),(.199,.237,.065),_lin,.014,_q(-.15*s,(0,1,0)))
        m.e((-.234+s*.099,-.58,.09),(.062,.079,.014),_bleu)
    for i in range(3):
        m.z(.036+.071*i,-.609,.001,.031,.047,_or)
    for a in _tour(4):
        m.e((.258*cos(a),.258*sin(a),1.105),.047,_or)
    return m.root


def horloge():
    m=_Decor("Le rendez-vous",53)
    m.l((-.08,.09,0),[(.342,0),(.342,.082),(.26,.13),(.23,.266),(.137,.37),(.122,.869),(.297,.98)],_fer)
    for h,r in ((.156,.253),(.377,.143),(.853,.145)):
        m.o((-.08,.09,h),r,.024,_or)
    m.b((-.08,.09,1.248),(.609,.609,.621),_bleu,.047)
    m.b((-.08,.09,1.539),(.695,.695,.063),_fer,.027)
    m.e((-.08,.09,1.557),(.317,.317,.131),_fer)
    m.e((-.08,.09,1.685),.057,_or)
    for a in (0,pi/2):
        def p(x,d,z):
            return Vector((-.08,.09,1.246))+_q(a)@Vector((x,-d,z))
        m.t(p(0,.29,0),p(0,.35,0),.269,_or)
        m.t(p(0,.34,0),p(0,.362,0),.235,_fer)
        for t in _tour(4):
            m.e(p(.198*cos(t),.364,.198*sin(t)),.019,_lin)
        for x,z in ((-.119,.075),(.089,.143)):
            m.t(p(0,.382,0),p(x,.382,z),.017,_or)
        m.e(p(0,.39,0),.034,_or)
    for x,y in ((-.484,-.411),(.468,.362)):
        m.z(x,y,0,.237,.139,_pierre,.193)
        m.o((x,y,.226),.185,.026,_lin)
        m.e((x,y,.397),.226,_vert)
        m.e((x-.04,y,.487),(.182,.192,.153),_clair)
    for i,(x,y) in enumerate(((-.144,-.532),(.121,-.518),(.381,-.437),(.504,-.205),(.542,.033))):
        m.b((x,y,.027),(.226,.168,.054),[_pierre,_lin][i%2],.026,_q(.35*i))
    for a in _tour(8):
        m.e((-.08+.194*cos(a),.09+.194*sin(a),.283),.034,_or)
    return m.root


def stele():
    m=_Decor("La veilleuse",54)
    m.b((-.078,.07,.092),(1.187,.797,.184),_pierre,.05)
    m.arch("Marbre",(-.094,.144,.163),(0,-1,0),.941,1.433,.348,_material(_lin),.038)
    m.arch("Cartouche",(-.094,-.033,.365),(0,-1,0),.723,1.112,.043,_material("577282"),.019)
    for i,w in enumerate((.33,.515,.438,.284)):
        m.b((-.094,-.061,.879-i*.112),(w,.022,.035),_or)
    m.o((-.094,-.081,1.189),.174,.032,_or,_q(pi/2,(1,0,0)))
    for a in _tour(12):
        m.e((-.094+.178*cos(a),-.104,1.189+.178*sin(a)),(.078,.033,.039),_clair,_q(-a-.91,(0,1,0)))
    for i in range(5):
        x=-.49+i*.154
        m.e((x,-.31,.233),(.131,.171,.098),_vert)
        _rose(m,x,-.393,.29+.065*sin(i),.108,[_rouge,"FF8764"][i%2])
    m.z(.464,-.434,0,.201,.172,_fer,.13)
    m.ball("Ambre",(.464,-.434,.324),(.124,.124,.172),_material("FFBF45",emission=1.6))
    m.z(.464,-.434,.441,.539,.164,_fer,.043)
    m.e((.464,-.434,.554),.044,_or)
    # Colombe perchée sur l’épaule du marbre.
    m.e((.216,.094,1.51),(.192,.133,.123),"FFFAEB",_q(-.31,(0,1,0)))
    m.e((.328,.043,1.619),.109,"FFFAEB")
    m.e((.346,-.052,1.646),.019,_fer)
    m.e((.176,-.007,1.511),(.136,.062,.078),"B7D6E4",_q(-.32,(0,1,0)))
    m.t((.39,.003,1.611),(.504,-.037,1.582),.046,_or,.005)
    m.t((.442,-.171,1.43),(.465,.04,1.69),.011,_vert)
    for i in range(3):
        m.e((.443+.046*(-1)**i,-.136+.041*i,1.467+.059*i),(.068,.038,.027),_clair,_q(.49*(-1)**i,(0,1,0)))
    # Une pile de livres, une plume et un ruban : la stèle célèbre une matière réussie.
    for i,(c,a,l) in enumerate((("2F5FA8",.16,.34),("C8453A",-.1,.31),("39875B",.24,.28))):
        m.b((-.33,-.56,.036+i*.074),(l,.235,.062),c,.014,_q(a))
        m.b((-.33+.012,-.566,.036+i*.074),(l-.03,.24,.04),"FFFAEB",.006,_q(a))
    m.t((-.3,-.56,.235),(-.13,-.5,.5),.012,"FFFAEB",.007)
    m.e((-.165,-.51,.44),(.028,.062,.115),"FFFAEB",_q(.5,(0,1,0)))
    for a,b in ((-.07,-.05),(.07,-.05)):
        m.b((.06+a,-.585,.03),(.075,.03,.05),_or,.01,_q(a*6,(0,1,0)))
    m.e((.06,-.585,.05),.032,_or)
    m.o((.464,-.434,.218),.131,.018,_or)
    return m.root

