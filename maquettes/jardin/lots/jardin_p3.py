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


def bonhomme():
    m=_Decor("Maître Flocon",81)
    m.e((0,0,.212),(.307,.299,.212),"EDF8FF")
    m.l((0,0,0),[(.324,.114),(.343,.153),(.258,.39),(.28,.537),(.187,.657)],"292939")
    for s in (-1,1):
        m.t((s*.19,0,.557),(s*.342,-.12,.333),.098,_fer,.13)
        m.e((s*.342,-.142,.311),.085,"EFFBFF")
        m.b((s*.047,-.269,.524),(.084,.041,.217),_lin,.013,_q(s*.091,(0,1,0)))
    m.b((.335,-.196,.343),(.237,.066,.358),_miel,.014,_q(-.18,(0,1,0)))
    m.b((.33,-.234,.384),(.178,.019,.106),_lin)
    m.e((0,0,.811),.24,"F3FCFF")
    for s in (-1,1):
        m.e((.055+s*.083,-.207,.86),.026,_fer)
    m.t((.052,-.207,.797),(.177,-.395,.805),.055,"FA772E",.009)
    for i in range(-2,3):
        m.e((.049+.04*i,-.212+.01*i,.721+.006*i*i),.012,_fer)
    m.z(0,0,.973,1.067,.191,_fer,.208)
    m.o((0,0,1.014),.2,.015,_rouge)
    for i in range(4):
        r=.043+.014*i
        m.e((.291-.172*i,-.356+.052*sin(i),r),(r,r,r),"DDEDFB")
    for x in (-.145,.145):
        m.e((x,-.234,.567),.021,_or)
    return m.root


def _coque(m,z,c):
    # Couples ouverts, bordés doublés et fond intérieur.
    verts=[]
    profile=[(-.99,1),(-.91,.54),(-.61,0),(.61,0),(.91,.54),(.99,1),
             (.81,1),(.72,.58),(.51,.28),(-.51,.28),(-.72,.58),(-.81,1)]
    for i in range(17):
        u=(i-8)/8
        w=.222*(1-.916*u*u)
        for k,h in profile:
            verts.append((.465*u,w*k,z+.192*h+.079*u*u))
    faces=[]
    for i in range(16):
        for j in range(12):
            a=12*i+j
            b=12*i+(j+1)%12
            faces.append((a,b,b+12,a+12))
    faces.extend([tuple(reversed(range(12))),tuple(range(192,204))])
    m.mesh("Bordés",verts,faces,_material(c),True)
    for s in (-1,1):
        m.fil([(.465*u,s*.216*(1-.916*u*u),z+.192+.079*u*u)
               for u in [(i-5)/5 for i in range(11)]],.013,_lin)
        m.b((.171*s,0,z+.155),(.102,.354,.047),_miel)


def barque():
    m=_Decor("Retour de pêche",82)
    _coque(m,0,"218B9C")
    for s in (-1,1):
        m.t((-.378,-.113*s,.245),(.324,.269*s,.297),.017,_bois)
        m.e((.35,.281*s,.299),(.115,.046,.017),_miel,_q(.49*s))
    for i in range(6):
        x=-.249+i*.053
        m.fil([(x,-.081,.202),(x,-.229,.234),(x,-.349,.014)],.008,_vert)
        m.t((-.258,-.231-.021*i,.23-.038*i),(.029,-.231-.021*i,.23-.038*i),.009,_vert)
    for x in (-.242,-.119,.012):
        m.e((x,-.337,.04),.038,"FC6F39")
    return m.root


def palmier():
    m=_Decor("Vent du large",83)
    for i in range(7):
        def p(u):
            return (-.213+.331*u-.075*u*u,.015,.744*u)
        m.t(p(i/7),p((i+1.08)/7),.099-.006*i,_miel,.069-.004*i)
    for i,a in enumerate(_tour(9)):
        verts=[]
        length=.393+.051*(i%2)
        for j in range(11):
            u=j/10
            for k in (-1,0,1):
                d=k*(.005+.093*sin(pi*u)**.74)
                h=.774+(.194+.058*(i%2))*sin(pi*u)-.179*u-.034*abs(k)
                verts.append((.043+length*u*cos(a)-d*sin(a),.015+length*u*sin(a)+d*cos(a),h))
        m.mesh("Palme",verts,[(j,j+3,j+4,j+1) for j in range(30) if j%3!=2],
               _material((_vert,"58AA4F",_clair)[i%3]),True)
    for a in (-2.15,-.93,.27):
        m.e((.043+.119*cos(a),.015+.119*sin(a),.701),(.083,.084,.103),_bois)
    m.e((.278,-.199,.091),(.103,.108,.091),_bois)
    for i in range(4):
        m.e((-.301+.138*i,-.212+.048*sin(i*2),.029),(.067,.043,.029),[_lin,_pierre][i%2],_q(i))
    return m.root


def parasol():
    m=_Decor("Citron pressé",84)
    x,y=-.111,.098
    m.z(x,y,0,.949,.023,_miel)
    for i,a in enumerate(_tour(10)):
        verts=[(x,y,.923)]
        for r,z in ((.196,.871),(.371,.731),(.371,.683)):
            for j in range(5):
                t=a+j*pi/20
                verts.append((x+r*cos(t),y+r*sin(t),z-(.032*sin(pi*j/4) if z<.7 else 0)))
        faces=[(0,j,j+1) for j in range(1,5)]
        faces += [(j,j+5,j+6,j+1) for j in (*range(1,5),*range(6,10))]
        m.mesh("Festons",verts,faces,_material((_rouge,_lin)[i%2]),True)
    m.e((x,y,.933),.042,_or)
    for x in (.064,.341):
        m.t((x,-.383,.012),(x,.219,.434),.022,_miel)
        m.t((x,-.333,.178),(x,.138,.011),.023,_bois)
    for i in range(5):
        x=.089+i*.056
        c=(_bleu,_lin)[i%2]
        for a,b in (((x,-.349,.164),(x,-.142,.139)),((x,-.142,.139),(x,.214,.431))):
            m.beam("Toile",a,b,.055,.022,_material(c),.004,normal=(0,-.4,1))
    m.z(-.254,-.287,0,.193,.068,"FFB933",.089)
    m.o((-.254,-.287,.193),.084,.011,_lin)
    m.t((-.264,-.287,.172),(-.218,-.287,.312),.011,_rouge)
    m.t((-.319,-.349,.193),(-.319,-.327,.193),.057,"FFF568")
    return m.root


def dirigeable():
    m=_Decor("Clément-Bayard",85)
    for a in _tour(12):
        x,y=.377*cos(a),.377*sin(a)
        m.z(x,y,0,.244,.017,_fer)
        m.z(x,y,.237,.342,.038,_fer,.002)
    for z in (.068,.192):
        m.o((0,0,z),.377,.014,_fer)
    for s in (-1,1):
        m.t((s*.377,0,.214),(s*.222,0,.657),.01,_bois)
        m.t((s*.094,0,.497),(s*.141,0,.676),.018,_bois)
    m.b((0,0,.491),(.239,.164,.114),_miel,.031)
    for x in (-.059,.059):
        m.e((x,-.084,.502),.026,_fer)
    for i,a in enumerate(_tour(10)):
        verts=[]
        for j in range(19):
            u=pi*(.001+.998*j/18)
            for k in range(5):
                t=a+k*pi/20
                verts.append((.455*cos(u),.246*sin(u)*cos(t),.824+.246*sin(u)*sin(t)))
        faces=[(j,j+5,j+6,j+1) for j in range(90) if j%5!=4]
        m.mesh("Fuseau",verts,faces,_material((_lin,"EB5842")[i%2]),True)
    m.f((0,0,.824),[(-.479,-.215),(-.254,-.084),(-.254,.084),(-.479,.215)],.046,_bleu)
    m.e((-.371,0,.824),(.109,.313,.031),_bleu)
    m.e((.451,0,.824),.032,_or)
    for a in _tour(4):
        m.z(.377*cos(a),.377*sin(a),0,.061,.061,_pierre)
    m.b((0,-.088,.533),(.214,.018,.021),_or)
    return m.root


def _ecume(m,rx,ry):
    ring=m.o((0,0,.006),1,.043,"EFFDFB")
    ring.scale=(rx,ry,.095)


def rocher():
    m=_Decor("Les moulières",86)
    _ecume(m,.451,.364)
    for x,y,r,h,c in ((-.143,.057,.259,.356,"586E83"),(.168,.057,.214,.218,"788B99"),(-.003,-.146,.157,.146,"97A5A8")):
        m.rock("Granit",(x,y,.36*h),(r,r*.921,h),_material(c))
    for i in range(7):
        m.e((-.221+.061*i,-.19-.11*sin(i*.49),.071+.026*(i%2)),
            (.039,.051,.081),"292E4B",_q(.61*cos(i),(0,1,0)))
    for i in range(4):
        m.e((.23+.039*i,-.127,.106+.036*sin(i)),(.036,.054,.157),
            (_vert,_clair)[i%2],_q(-.56+.346*i,(0,1,0)))
    return m.root


def bouee():
    m=_Decor("La cloche du chenal",87)
    _ecume(m,.391,.391)
    m.l((0,0,0),[(.23,-.111),(.327,-.006),(.332,.09),(.22,.226)],_rouge)
    m.z(0,0,.084,.162,.335,_lin,.293)
    m.z(0,0,.213,.269,.253,_rouge)
    for x in (-.182,.182):
        m.t((x,0,.247),(.61*x,0,.739),.033,_rouge)
    m.z(0,0,.693,.757,.192,_fer)
    m.z(0,0,.572,.71,.021,_fer)
    m.l((0,0,.383),[(.141,0),(.143,.039),(.099,.083),(.094,.166),(.053,.21),(0,.213)],_or)
    m.e((0,0,.372),.042,_bois)
    m.ball("Feu", (0,0,.837),(.111,.111,.139),_material("FFB32C",emission=2))
    m.z(0,0,.939,1.009,.143,_rouge,.034)
    return m.root


def voilier():
    m=_Decor("Le foc au vent",88)
    _ecume(m,.476,.259)
    _coque(m,-.087,_bleu)
    m.z(.041,0,.006,1.042,.022,_bois)
    m.t((-.37,0,.284),(.056,0,.284),.016,_miel)
    for x,w,h,c in ((.005,-.395,.677,_lin),(.076,.326,.527,"F95E43")):
        verts=[]
        for i in range(13):
            u=.999*i/12
            for j in range(9):
                v=j/8
                verts.append((x+w*v*(1-u),-.112*sin(pi*v)*(1-u),.309+h*u))
        faces=[(j,j+1,j+10,j+9) for j in range(108) if j%9!=8]
        m.mesh("Voile",verts,[f[::-1] if w<0 else f for f in faces],_material(c),True)
    m.f((.041,0,1.032),[(-.235,.009),(0,-.065),(0,.043)],.022,_rouge)
    for x in (-.205,-.1,.005,.11,.215):
        y=-.223*(1-.916*(x/.465)**2)
        m.e((x,y,.071),(.024,.014,.024),_or)
    return m.root

