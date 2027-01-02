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


def tilleul():
    m=_Decor("À l’ombre",61)
    m.z(0,0,0,.718,.084,_bois,.052)
    for a in _tour(5):
        x,y=.191*cos(a),.191*sin(a)
        m.t((0,0,.351),(x,y,.665),.042,_bois,.024)
        m.e((x,y,.714+.043*sin(a)),(.236,.232,.25),[_vert,"6BAC49",_clair][int(a*5/pi)%3])
        m.z(x,y,0,.164,.034,_fer)
    m.e((0,0,.837),(.316,.325,.247),"A1C94C")
    for r in (.171,.267):
        m.o((0,0,.176),r,.049,_miel)
    for x,y,a in ((.33,-.261,.2),(-.21,-.343,1.3),(.322,.183,-.4),(.093,-.378,.8)):
        m.e((x,y,.016),(.062,.032,.016),_or,_q(a))
    return m.root


def rosiers():
    m=_Decor("Trois parfums",62)
    m.b((0,0,.126),(.866,.39,.252),_pierre,.043)
    m.b((0,0,.233),(.922,.454,.077),_lin,.021)
    m.b((0,0,.273),(.826,.352,.034),_bois)
    for x,z,c in ((-.287,.664,"FA6974"),(0,.847,_rouge),(.281,.607,"FF994C")):
        m.z(x,0,.28,z,.026,_vert)
        m.e((x,.01,z),(.188,.176,.171),_vert)
        m.e((x+.05,0,z-.16),(.103,.051,.041),_clair,_q(-.48,(0,1,0)))
        for dx,y,dz in ((-.064,-.13,.027),(.104,-.075,.069),(-.023,.043,.144)):
            p=(x+dx,y,z+dz)
            m.e(p,.091,c)
            m.o((p[0],y-.052,p[2]+.04),.046,.023,"FFAC8B",_q(.91,(1,0,0)))
    for x in (-.343,0,.343):
        m.e((x,-.2,.124),(.049,.021,.049),_lin)
    for i in range(5):
        m.e((.343-.156*i,-.331+.051*sin(4*i),.012),(.039,.025,.012),["FF7674",_rouge][i%2],_q(i))
    return m.root


def buis():
    m=_Decor("La vrille",63)
    m.b((0,0,.182),(.441,.441,.251),_bleu,.022)
    for x in (-.212,.212):
        for y in (-.212,.212):
            m.b((x,y,.178),(.066,.066,.356),"183E6C")
            m.e((x,y,.366),.043,_or)
    for z in (.087,.289):
        m.b((0,0,z),(.478,.478,.04),"479BC2")
    m.e((0,-.224,.189),(.054,.019,.054),_or)
    m.z(0,0,.301,1,.047,_bois)
    for i in range(37):
        u=i/36
        r=.194*(1-u)+.021
        a=4.8*pi*u-.98
        m.e((r*cos(a),r*sin(a),.432+.548*u),
            (.11-.042*u,.152-.067*u,.109-.04*u),[_vert,"419C52",_clair][min(2,i//13)],_q(a))
    m.e((0,0,1.005),.091,_clair)
    for x in (-.19,.19):
        for z in (.088,.289):
            m.e((x,-.241,z),.015,_or)
    for i in range(5):
        m.e((.331*cos(i),.354*sin(i),.015),(.053,.028,.015),[_vert,_clair][i%2],_q(2*i))
    return m.root


def banc():
    m=_Decor("La pause de midi",64)
    for x in (-.345,.345):
        for s in (-1,1):
            m.t((x,.183*s,.009),(x,.106*s,.259),.032,_fer)
        m.t((x,.106,.227),(x,.211,.61),.032,_fer)
        m.fil([(x,-.15,.237),(x,-.15,.392),(x,.154,.392)],.026,_fer)
    for i in range(3):
        m.b((0,-.134+.134*i,.248),(.923,.122,.057),_miel)
    for i in range(2):
        m.b((0,.149+i*.037,.441+i*.127),(.92,.059,.119),_miel,.016,_q(-.25,(1,0,0)))
    for i,c in enumerate((_bleu,_rouge)):
        q=_q(.17-i*.43)
        z=.29+i*.073
        m.b((-.172,-.046,z),(.269,.205,.018),c,.008,q)
        m.b((-.172,-.046,z+.03),(.245,.187,.041),_lin,.006,q)
        m.b((-.172,-.046,z+.056),(.268,.204,.02),c,.007,q)
    m.e((.158,-.047,.298),(.185,.16,.022),_or)
    m.z(.158,-.047,.302,.404,.119,_or,.088)
    m.o((.158,-.047,.333),.106,.02,_rouge)
    for x in (-.34,.34):
        for z in (.441,.568):
            m.e((x,.118+.037*(z>.5),z),.014,_or)
    for i in range(4):
        m.e((.239-.141*i,-.313+.066*sin(5*i),.014),(.052,.031,.014),[_clair,_or][i%2],_q(2*i))
    return m.root


def niche():
    m=_Decor("Thérond fait la sieste",65)
    m.f((-.087,.124,0),[(-.31,0),(.31,0),(.31,.438),(0,.718),(-.31,.438)],.541,_miel)
    m.arch("Entrée",(-.087,-.153,0),(0,-1,0),.408,.429,.027,_material("412E32"))
    for s in (-1,1):
        m.beam("Toiture",(-.087,.097,.726),(-.087+s*.362,.097,.402),.081,.72,_material(_rouge),.017)
        m.e((-.087+s*.136,-.323,.083),(.079,.111,.066),_lin)
    m.t((-.087,-.264,.727),(-.087,.459,.727),.048,"AC3038")
    m.e((-.087,-.235,.202),(.18,.161,.156),"E89543")
    for s in (-1,1):
        m.e((-.087+s*.163,-.266,.193),(.073,.088,.134),_bois,_q(-s*.23,(0,1,0)))
        x=-.087+s*.075
        m.e((x,-.378,.231),(.039,.015,.011),"402633",_q(.15*s,(0,1,0)))
    m.e((-.087,-.374,.153),(.106,.085,.074),_lin)
    m.e((-.087,-.447,.178),(.044,.031,.028),_fer)
    m.l((.334,-.201,0),[(.144,0),(.124,.107),(.097,.109),(.079,.06),(0,.056)],_bleu)
    m.z(.334,-.201,.06,.085,.09,"75DFEC")
    m.b((-.087,-.161,.511),(.247,.043,.081),_bois,.023)
    for s in (-1,1):
        m.e((-.087+s*.084,-.185,.511),.016,_or)
        for t in (-1,1):
            m.e((.337+s*.073,-.412+t*.025,.026),.026,_lin)
    m.t((.264,-.412,.029),(.41,-.412,.029),.025,_lin)
    return m.root


def reverbere():
    m=_Decor("L’allumeur",66)
    m.l((-.087,.062,0),[(.156,0),(.15,.077),(.082,.137),(.04,.299),(.034,.65),(.133,.701)],_fer)
    m.cyl("Gaz",(-.087,.062,.692),(-.087,.062,.929),.105,_material("FFE386",emission=1.5),.01,8,.159)
    for a in _tour(4):
        m.t((-.087+.104*cos(a),.062+.104*sin(a),.689),(-.087+.16*cos(a),.062+.16*sin(a),.938),.014,_fer)
    m.z(-.087,.062,.919,1.019,.203,_fer,.052)
    m.e((-.087,.062,1.043),.047,_or)
    m.t((-.313,.062,.638),(.15,.062,.638),.022,_or)
    for x in (-.202,.028):
        m.t((x,-.397,.011),(x,.048,.686),.022,_miel)
    for i in range(5):
        y=-.331+.082*i
        m.t((-.21,y,.11+.124*i),(.036,y,.11+.124*i),.016,_bois)
    m.z(.265,-.11,0,.177,.09,_fer,.131)
    m.o((.265,-.11,.181),.125,.015,_or)
    for a in _tour(3):
        m.e((.265+.061*cos(a),-.11+.061*sin(a),.177),.056,"34313D")
    return m.root


def morris():
    m=_Decor("La conférence",67)
    m.l((0,0,0),[(.311,0),(.311,.085),(.249,.149),(.249,.79),(.327,.843),(.326,.89),(.269,.905),(.21,.98),(0,1.023)],"146058")
    m.e((0,0,1.039),.055,_or)
    for z in (.144,.793):
        m.o((0,0,z),.257,.018,_or)
    for i,c in enumerate((_lin,"EF7957","83C4D7",_or)):
        a=pi*i/2+.24
        # Affiches cintrées, déchirure oblique en bas de la première.
        verts=[]
        for j in range(15):
            t=a-.73+j*1.46/14
            h=.185+(.21*(j/14)**2+.03*(j%2) if i==0 else 0)
            for z in (h,.756):
                verts.append((.256*sin(t),-.256*cos(t),z))
        m.mesh("Affiche",verts,[(j,j+2,j+3,j+1) for j in range(0,28,2)],_material(c),True)
    m.t((.061,-.237,.565),(.074,-.295,.565),.119,_bleu)
    m.e((.075,-.302,.587),.051,_lin)
    m.f((.151,-.228,.34),[(-.091,-.063),(.128,.009),(.079,.092)],.022,"FFE4A5")
    for a in _tour(8):
        m.e((.273*cos(a),.273*sin(a),.89),.024,_or)
    for i in range(4):
        m.b((.224-.123*i,-.351,.013+.012*i),(.163,.127,.014),[_lin,"FFA655"][i%2],.006,_q(.24*i))
    return m.root


def vipere():
    m=_Decor("La prime Terrier",68)
    m.e((-.063,.038,.129),(.393,.346,.129),"829299")
    m.e((-.111,.056,.205),(.327,.303,.1),"ABB7B6")
    for i in range(40):
        u=i/39
        a=u*3.65*pi
        r=.272-.15*u
        m.e((-.075+r*cos(a),.04+r*sin(a),.27+.142*u),
            (.033+min(u,.33)*.113,.079,.066),"568444",_q(a))
        if i%4==2:
            m.e((-.075+r*cos(a),.04+r*sin(a),.327+.142*u),(.043,.026,.018),_or,_q(a))
    m.e((.051,-.108,.479),(.143,.126,.094),_clair)
    for x in (-.015,.128):
        m.e((x,-.204,.503),.028,_fer)
    m.t((.071,-.214,.453),(.114,-.328,.428),.013,_rouge)
    for x,y,n in ((.336,-.139,3),(.19,-.329,1),(.34,.056,2)):
        for i in range(n):
            m.z(x,y,.039*i,.039*i+.033,.088,_or)
    return m.root

