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

    def pot(self, x, y, c):
        self.l((x,y,0),[(.076,0),(.103,.135),(.114,.141),(.11,.176),(.088,.176),(.085,.14)],"CA643A")
        self.t((x,y,.131),.102,.009,_cream)
        for i in range(3):
            a = tau*i/3
            p = (x+.061*cos(a),y+.061*sin(a),.253+.047*cos(a))
            self.blade((x,y,.142),p,.051,_leaf)
            self.e(p,.052,c)
            self.e((p[0]+.018,p[1]-.02,p[2]+.035),.022,_gold)

    def stones(self, pts):
        for i,(x,y) in enumerate(pts):
            self.b((x,y,.022),(.155+i%2*.031,.115,.044),("D8B793","F1D4AA","BA9480")[i%3],.019,_rot(.193*sin(4*i)))

    def blade(self, a, b, width, c):
        a, b = V(a), V(b)
        self.e((a+b)/2, (width, width*.52, (a-b).length*.52), c,
               (b-a).to_track_quat('Z', 'Y'))


def wagonnet():
    m = _Kit("Le tabac en fleurs",111)
    for i in range(5):
        m.b((.305*(i-2),0,.035),(.138,1.08,.07),_wood)
    for s in (-1,1):
        m.b((0,s*.369,.099),(1.47,.077,.064),_iron)
        for x in (-.351,.351):
            m.r((x,s*.31,.293),(x,s*.43,.293),.162,_iron)
            m.r((x,s*.428,.293),(x,s*.445,.293),.111,"667581")
            m.r((x,s*.44,.293),(x,s*.478,.293),.049,_gold)
    m.b((0,0,.411),(1.18,.679,.094),_dark)
    for j in range(3):
        m.b((0,0,.523+j*.132),(1.12+j*.046,.663+j*.039,.124),("AE5130","CC6A3C")[j%2])
    m.b((0,0,.877),(1.26,.795,.069),_iron)
    m.b((0,0,.916),(1.149,.707,.04),_dark)
    for s in (-1,1):
        for x in (-.474,0,.474):
            m.b((x,s*.355,.653),(.076,.056,.431),_iron,.009,Q((1,0,0),-s*.1))
            for z in (.527,.804):
                m.e((x,s*(.384+(z-.65)*.1),z),.022,_gold)
    for x,z in ((-.342,1.105),(.109,1.056)):
        m.b((x,.056,z),(.424,.482,.398),"D6A152",.066)
        for d in (-.111,.111):
            m.b((x+d,.056,z),(.036,.5,.416),_cream,.016)
    for i in range(10):
        a = i*tau/10
        m.blade((.277,.051,.933),(.289+.391*cos(a),.045+.398*sin(a),1.389+.203*sin(3*a)),.103,(_leaf,_lime,"B5C548")[i%3])
    for i in range(5):
        x = -.49+i*.225
        z = 1.07+.071*cos(i*3)
        m.r((x,-.29,.926),(x,-.405,z),.018,_leaf)
        m.blade((x,-.29,.968),(x+.11,-.488,.849),.071,_lime)
        for j in range(5):
            a = j*tau/5
            m.e((x+.056*cos(a),-.413,z+.056*sin(a)),.044,("FF7270",_white)[i%2])
        m.e((x,-.45,z),.041,_gold)
    m.pot(.589,-.608,_red)
    for i in range(4):
        m.e((-.488+.233*i,-.613+.031*sin(i),.021),(.097,.045,.02),(_lime,_oak)[i%2],_rot(i))
    return m.root


def paravent():
    m = _Kit("La Constitution à demi cachée",112)
    # Panneaux en accordéon, avec un jour au-dessus du volet de droite.
    for i,(x,y,a,h) in enumerate(((-.403,-.346,-.21,1.32),(0,-.309,.39,1.47),(.402,-.268,-.19,1.195))):
        q = _rot(a)
        def p(u,v,z):
            return V((x,y,z))+q @ V((u,v,0))
        m.b(p(0,0,h/2+.039),(.406,.071,h-.078),_blue,.026,q)
        for s in (-1,1):
            m.r(p(s*.193,0,0),p(s*.193,0,h+.022),.023,_gold)
            m.e(p(s*.193,0,h+.028),.036,_gold)
            m.b(p(s*.154,-.041,h/2),(.015,.017,h-.298),_cream,.004,q)
        for z in (.15,h-.15):
            m.b(p(0,-.041,z),(.322,.02,.021),_gold,.005,q)
        m.t(p(0,-.051,h*.61),.106,.013,_gold,q @ Q((1,0,0),pi/2))
        for j in range(4):
            u = j*pi/2
            m.blade(p(0,-.063,h*.61),p(.081*cos(u),-.063,h*.61+.081*sin(u)),.022,_gold)
        for s in (-1,1):
            m.blade(p(0,-.054,.185),p(s*.104,-.055,.415),.037,"E8A23D")
    m.l((.178,.321,0),[(.313,0),(.31,.081),(.156,.148),(.077,.297),(.077,1.088),(.181,1.23)],_wood)
    for z in (.19,1.055):
        m.t((.178,.321,z),.099,.028,_gold)
    q = Q((1,0,0),.55)
    origin = V((.178,.321,1.259))
    m.b(origin,(.922,.582,.088),_oak,.018,q)
    for s in (-1,1):
        page = q @ Q((0,1,0),-.116*s)
        m.b(origin+q @ V((.206*s,0,.081)),(.419,.529,.042),_red,.01,page)
        m.b(origin+q @ V((.206*s,0,.128)),(.394,.494,.068),_cream,.016,page)
        for j in range(3):
            m.b(origin+q @ V((.206*s,.142-j*.07,.168)),(.263 if j else .184,.019,.01),_wood,.003,page)
    m.b(origin+q @ V((0,-.112,.161)),(.048,.421,.017),_red,.006,q)
    m.stones([(-.48,-.601),(-.259,-.611),(.061,-.601),(.281,-.584)])
    m.pot(.595,-.547,_white)
    for x in (-.199,.197):
        for z in (.276,1.004):
            m.r((x,-.379,z),(x,-.379,z+.149),.027,_oak)
    m.r((-.199,-.651,.087),(.112,-.651,.087),.048,_cream)
    m.t((-.054,-.651,.087),.05,.011,_red,Q((0,1,0),pi/2))
    return m.root


def avion():
    m = _Kit("Vol de buis",113)
    m.l((-.1,.04,0),[(.21,0),(.099,.17),(.069,.51),(.156,.608)],_wood)
    for i in range(7):
        a = tau*i/7
        m.e((-.106+.225*cos(a),.056+.204*sin(a),.134),(.172,.159,.134),(_leaf,_lime)[i%2])
    m.r((-.435,0,.699),(.502,0,.699),.123,"429441",.159)
    m.e((.486,0,.699),(.246,.161,.161),"429441")
    m.e((-.413,0,.702),(.318,.124,.128),"429441")
    for s in (-1,1):
        m.e((.019,.355*s,.701),(.137,.407,.057),_lime,_rot(.414*s))
        m.e((-.522,.135*s,.795),(.088,.234,.046),_lime,_rot(.379*s))
        m.e((-.114,s*.684,.756),(.076,.031,.106),_leaf,Q((0,1,0),-.35))
        m.r((-.04,.391*s,.596),(.245,.391*s,.596),.093,_leaf)
        m.r((.241,.391*s,.596),(.255,.391*s,.596),.065,"193F37")
        m.e((.259,.391*s,.596),.029,"B7D756")
        for i in range(6):
            x = -.326+.132*i
            m.e((x,s*(.109+.005*i),.766),(.037,.029,.041),"14392C")
            m.e((x,0,.819+.005*i),(.084,.071,.04),"60A53B")
        m.e((.556,.082*s,.806),(.093,.066,.029),"184936",Q((0,1,0),.318))
    m.prism("Dérive",[(-.652,.74),(-.29,.74),(-.541,1.126),(-.672,1.126)],
            (0,0,0),(1,0,0),(0,-1,0),.124,_material(_leaf),.034)
    for i in range(4):
        m.e((-.602+.048*i,0,1.078-.076*i),(.078,.08,.063),"509539")
    for x in (-.51,-.25):
        m.r((x,-.652,.008),(x,-.145,.817),.026,_oak)
    for j in range(6):
        t = .113+j*.157
        m.r((-.51,-.652+.507*t,.008+.809*t),(-.25,-.652+.507*t,.008+.809*t),.021,_wood)
    for s in (-1,1):
        m.t((.494,-.423+s*.077,.026),.059,.019,_red)
        m.blade((.45,-.423+s*.055,.032),(.164,-.423-s*.083,.037),.037,"A4B3BE")
    m.e((.338,-.423,.059),.034,_gold)
    m.pot(.533,.451,_white)
    for i in range(5):
        m.e((.169+.086*i,.247+.089*cos(i*2),.027),(.062,.032,.027),(_lime,_leaf)[i%2],_rot(i))
    m.stones([(.124,-.626),(.374,-.648)])
    return m.root


def kiosque():
    m = _Kit("Le petit noir",114)
    m.l((0,0,0),[(.486,0),(.49,.076),(.438,.105),(.438,.539),(.503,.568)],_blue)
    for z in (.104,.509):
        m.t((0,0,z),.444,.021,_gold)
    for i in range(12):
        a = tau*i/12
        if i%3==0:
            m.r((.398*cos(a),.398*sin(a),.568),(.398*cos(a),.398*sin(a),1.217),.034,_wood)
        m.b((.435*cos(a),.435*sin(a),.31),(.034,.051,.354),"4383B2",.012,_rot(a))
        # Fuseaux jointifs de la marquise
        c = (_white,_blue)[i%2]
        verts = []
        for r,z in ((.687,1.139),(.694,1.211),(.37,1.389),(.091,1.544)):
            for j in range(5):
                u = a+j*tau/48
                verts.append((r*cos(u),r*sin(u),z))
        faces = [(k,k+1,k+6,k+5) for k in range(15) if k%5!=4]
        m.mesh("Toile",verts,faces,_material(c),True)
        u = a+pi/12
        m.e((.662*cos(u),.662*sin(u),1.143),(.045,.177,.088),c,_rot(u))
    m.r((0,0,.559),(0,0,.638),.579,_oak)
    m.r((0,0,1.152),(0,0,1.195),.673,_dark)
    m.e((0,0,1.557),.108,_gold)
    m.l((-.189,.089,.639),[(.154,0),(.154,.055),(.107,.088),(.143,.133),(.143,.366),(.076,.42)],"C16B37")
    for z in (.788,.994):
        m.t((-.189,.089,z),.146,.017,_gold)
    m.e((-.189,.089,1.081),.04,_iron)
    m.path([(-.189,.002,.844),(-.189,-.134,.844),(-.189,-.134,.796)],.021,_gold)
    for x,y in ((-.189,-.134),(.195,-.32),(.366,.081)):
        m.r((x,y,.64),(x,y,.753),.061,_white,.083)
        m.r((x,y,.75),(x,y,.758),.069,_dark)
        m.t((x+.078,y,.707),.038,.012,_white,Q((1,0,0),pi/2))
    for x,y,k in ((.55,-.318,1.21),(.31,-.549,.93)):
        _sack(m,(x,y,0),k,.2,_material("D1A567"),_material(_red),_material(_dark))
    m.pot(-.397,-.564,_red)
    m.stones([(-.159,-.646),(.068,-.629),(.615,.021),(.57,.214)])
    for i in range(3):
        m.e((.473+.071*i,-.61+.039*sin(i),.024),(.038,.024,.024),_dark,_rot(i))
    return m.root

