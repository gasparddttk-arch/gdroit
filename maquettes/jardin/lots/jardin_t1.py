from outils import _material, _Miniature, _grass, _pine
from math import sin, cos, pi, atan2, sqrt
from mathutils import Euler

# Cotes en centièmes de case.
def _v(p):
    return tuple(x/100 for x in p)

def _q(a):
    return Euler(tuple(t*pi/180 for t in a)).to_quaternion()

def _circle(n):
    for i in range(n):
        yield cos(2*pi*i/n), sin(2*pi*i/n)

class _Tile(_Miniature):
    def o(self,p,r,c,a=(0,0,0)):
        if isinstance(r,(int,float)):
            r=(r,r,r)
        return self.ball("Volume",_v(p),_v(r),_material(c),_q(a),16,10)

    def b(self,p,s,c,d=1,a=(0,0,0)):
        return self.box("Pièce",_v(p),_v(s),_material(c),d/100,_q(a))

    def l(self,p,q,r,c,t=None):
        return self.cyl("Tige",_v(p),_v(q),r/100,_material(c),min(r*.003,.009),16,
                        radius_top=(r if t is None else t)/100)

    def ring(self,p,r,w,c,a=(0,0,0)):
        return self.torus("Cercle",_v(p),r/100,w/100,_material(c),rot=_q(a))

    def tuft(self,x,y,h,c,z=0):
        for i in (-1,0,1):
            self.o((x+i*h*.28,y+i*h*.12,z+h*.45),
                   (h*.15,h*.105,h*(.45 if i else .55)),c,(0,i*38,24))

    def basket(self,x,y,c,d):
        self.l((x,y,0),(x,y,14),12,c,15)
        self.ring((x,y,14),14,1.6,d)
        self.ring((x,y,14),13,1.6,d,(90,0,0))


G,L,R,Y,W="39875B","91C94E","F14937","FFBB32","FFF3CF"
D,B,F,V="422D34","955339","226354","6550AD"

def _land(i):
    m=_Tile(("Prairie " if i<9 else "Sous-bois ")+str(i),i)
    return m

def _flower(m,x,y,h,c,z=0,s=1):
    m.l((x-2,y,z),(x,y,h),1.2*s,G)
    m.o((x-4*s,y,h*.6+z*.4),(5*s,2*s,2*s),L,(0,25,0))
    for u,v in _circle(5):
        m.o((x+5*u*s,y+5*v*s,h+v*2*s),(5*s,4*s,2.7*s),c,(18,0,atan2(v,u)*57.3))
    m.o((x,y-1,h+2*s),3.6*s,Y if c==W else D)

def prairie_1():
    m=_land(1)
    for x,y,h,c in [(-27,10,26,W),(-9,21,38,R),(10,12,30,W),(-8,-6,25,R),(22,-12,15,R),(-25,-26,12,W)]:
        _flower(m,x,y,h,c)
        m.tuft(x,y,h*.48,"7FB84A")
    _fringe(m,1)


def prairie_2():
    m=_land(2)
    m.l((-12,-15,19),(-12,29,19),19,Y)
    for y in (-7,21):
        m.l((-12,y,19),(-12,y+3,19),19.6,B)
    for r in (6,13):
        m.ring((-12,-15,19),r,1.3,W,(90,0,0))
    m.l((24,-12,10),(12,-4,43),1.8,B)
    m.l((17,-12,11),(31,-12,11),1.5,D)
    for x in (17,24,31):
        m.l((x,-12,11),(x+3,-15,0),1.1,D)
    for i in range(3):
        m.b((-9+i*9,-28,1+i*.7),(17,2,1.6),Y,.7,(0,0,i*31))
    _fringe(m,2)


def prairie_3():
    m=_land(3)
    m.b((-5,5,3),(68,64,6),B,2)
    for x in (-38,28):
        m.b((x,5,5),(5,66,10),Y,1)
    for y in (-25,35):
        m.b((-5,y,4.5),(60,5,9),Y)
    for x,y in [(-21,21),(-21,-6),(4,21)]:
        for u,v in _circle(5):
            m.o((x+6*u,y+6*v,12),(6,5,7),G,(0,36,57.3*atan2(v,u)))
        m.o((x,y,16),7,L)
    for x,y,z,r in [(8,-7,6,14),(33,-28,0,9)]:
        for u,v in _circle(7):
            m.o((x+r*.54*u,y+r*.54*v,z+.68*r),(.56*r,.56*r,.7*r),"FF8128")
        m.l((x,y,z+r),(x+3,y,z+1.65*r),2,G)
    _fringe(m,3)


def prairie_4():
    m=_land(4)
    m.o((-4,4,0),(41,32,3),"47BCCD",(0,0,24))
    for x,y in [(-33,13),(-24,29),(28,19)]:
        m.tuft(x,y,21,"7FB84A")
        m.l((x,y,0),(x,y,28),1,L)
        m.o((x,y,26),(2.6,2.6,6),B)
    m.o((-6,1,11),(17,12,10),Y)
    m.o((-8,-8,12),(11,5,6),W,(0,15,0))
    m.o((6,0,23),10,Y)
    m.o((16,-2,21),(7,6,3),R)
    m.o((10,-8,26),2,D)
    for i in range(2):
        m.o((8+i*7,-17-i*5,2.6),(8-i*3,1.2,.7),W)
    _fringe(m,4)


def prairie_5():
    m=_land(5)
    for x,y,h in [(-23,9,37),(11,18,31)]:
        m.l((x,y,0),(x,y,6),16,B)
        for i in range(4):
            m.l((x,y,5+i*h*.19),(x,y,5+(i+1)*h*.19),15-i*i*.64,Y,14-i*i*.64)
        m.o((x,y,5+.75*h),(9,9,6),Y)
        m.o((x+5,y-13,12),(5,2,5),D)
        m.b((x+5,y-16,8),(13,8,2),B)
    for x,y in [(27,-12),(-6,-26),(37,1)]:
        _flower(m,x,y,15,W if x>30 else R,s=.75)
    _fringe(m,5)


def prairie_6():
    m=_land(6)
    m.l((24,-12,11),(24,1,11),11,D)
    m.l((24,-13,11),(24,2,11),6,Y)
    for y in (-12,10):
        m.l((26,y,11),(-45,y,29),2.3,B)
        m.l((-17,y,20),(-20,y,0),2,D)
    m.b((-4,0,21),(42,32,16),"408F93",5,(0,8,0))
    for i,(x,y) in enumerate([(-17,-6),(-6,6),(7,-5),(15,6)]):
        m.tuft(x,y,11,L,25)
        _flower(m,x,y,36+i%2*4,[R,Y,W,R][i],25,.76)
    _fringe(m,6)


def prairie_7():
    m=_land(7)
    for x in (-22,5):
        for y in (-6,14):
            m.l((x,y,0),(x,y,22),4,D)
    m.o((-9,4,29),(26,20,19),W)
    for u,v in _circle(9):
        m.o((-9+19*u,4+13*v,27+2*u),10.5,W)
    m.o((-9,3,38),(17,14,8),W)
    # La tête regarde la caméra, un brin d'herbe au coin de la bouche.
    m.o((15,-17,21),(10.5,10.5,13),D,(0,-12,-40))
    m.o((12,-13,33),(12,11,7),W)
    for a,b in ((-1,1),(1,-1)):
        m.o((15+a*12,-17+b*9,27),(7,4.5,3.6),B,(0,a*14,-38))
    for a,b in ((-3.6,-9.6),(6.6,-3.6)):
        m.o((15+a+3,-17+b-.5,24),(2.3,2.3,3),W)
        m.o((15+a+4,-17+b-1.6,24),(1.2,1.2,1.8),"1D1A22")
    m.o((21,-24,15),(4.6,4.6,3),"6B4A48")
    m.tuft(30,-15,10,L)
    _fringe(m,7)


def prairie_8():
    m=_land(8)
    m.b((-4,1,1),(76,66,2),R)
    for i in range(6):
        for j in range(5):
            if (i+j)%2:
                m.b((-34+i*12,-23+j*12,2.35),(12,12,.7),W,.3)
    m.basket(-21,13,Y,B)
    for x in (-27,-16):
        m.o((x,10,17),6,R)
    for s in (-1,1):
        m.b((10+s*9,-11,5),(18,24,2),F,.8,(0,s*12,0))
        m.b((10+s*9,-11,8),(17,22,4),W,1,(0,s*12,0))
    m.b((10,-18,10),(2,19,1),Y)
    m.o((32,17,7),6,R)
    _fringe(m,8)


def _cap(m,x,y,z,h):
    m.l((x,y,z),(x,y,z+h*.77),h*.2,W,h*.14)
    m.o((x,y,z+h*.75),(.55*h,.55*h,.29*h),R)
    for u,v in _circle(3):
        m.o((x+.31*h*u,y+.31*h*v,z+.98*h),(.09*h,.09*h,.05*h),W)

def sousbois_1():
    m=_land(9)
    for u,v in _circle(5):
        m.l((-9+27*u,7+27*v,4),(-9+13*u,7+13*v,19),6,B,8)
    m.l((-9,7,0),(-9,7,31),21,B,17)
    m.l((-9,7,31),(-9,7,32),14,"F4B979")
    m.ring((-9,7,32),8,1,B)
    for i in range(3):
        m.o((-20+i*7,18,31),(7,7,4),G)
    for x,y in [(22,6),(-23,-24)]:
        for s in (-1,1):
            m.l((x,y,0),(x+s*13,y,22),1,F)
            for i in range(1,5):
                m.o((x+s*i*3,y,i*5),(3,10-i,2),L,(15,0,12))
    _fringe(m,9)


def sousbois_2():
    m=_land(10)
    m.l((-39,4,14),(24,4,14),14,B)
    m.l((24,4,14),(25,4,14),11,"F4B979")
    m.ring((25,4,14),6,1,B,(0,90,0))
    m.l((-21,4,19),(-29,13,34),6,B,4)
    for x,h in [(-10,16),(4,10),(14,13)]:
        _cap(m,x,3,27,h)
    _cap(m,25,-20,0,17)
    _fringe(m,10)


def sousbois_3():
    m=_land(11)
    for i,(u,v) in enumerate(_circle(8)):
        _cap(m,-4+31*u,3+29*v,0,[21,17,31,20,14,23,12,16][i])
    m.tuft(-9,2,14,L)
    _fringe(m,11)


def sousbois_4():
    m=_land(12)
    for x,y,r in [(-19,12,22),(10,15,14),(-6,-9,12)]:
        m.rock("Grès",_v((x,y,r*.58)),_v((r,r*.83,r*.84)),_material("788697"))
        m.o((x,y,r*1.25),(r*.8,r*.64,r*.26),G)
    for x,y,h in [(25,-9,28),(15,-20,20),(31,5,22)]:
        m.tuft(x,y,16,F)
        m.l((x,y,0),(x-4,y,h),1,G)
        m.l((x-4,y,h),(x+3,y,h-3),1,G)
        m.l((x+3,y,h-2),(x+5,y,h-12),3,V,7)
    _fringe(m,12)


def sousbois_5():
    m=_land(13)
    for x,y,r in [(-24,2,17),(-10,16,22),(9,16,15),(-4,-2,14)]:
        m.o((x,y,r),(r,r,r),F if r>15 else G)
        for u,v in _circle(3):
            m.o((x+r*.55+3*u,y-r*.65+3*v,r*1.53),4,V)
    m.basket(23,-17,Y,B)
    for u,v in _circle(6):
        m.o((23+8*u,-17+8*v,15),5,V)
    _fringe(m,13)


def sousbois_6():
    m=_land(14)
    _pine(m,-.15,.12,.44,.21,_material(B),[_material(c) for c in (F,G,F,G)])
    for i in range(12):
        t=i*2.4
        r=20-i*1.5
        m.o((13+r*cos(t),-12+r*sin(t)*.67,2+i*.8),(9,5,2.4),[Y,B,"EE7836"][i%3],(0,8,i*137))
    _fringe(m,14)


def sousbois_7():
    m=_land(15)
    c="EB6528"
    m.o((-9,8,17),(30,24,17),c)
    for x in (4,25):
        m.l((x,0,28),(x+(x-14)*.3,1,47),9,c,1)
        m.l((x,-5,31),(x+(x-14)*.2,-4,41),4,D,.8)
    m.o((15,-6,22),(18,16,15),c)
    for x in (7,24):
        m.o((x,-17,18),(10,6,7),W)
        m.o((x,-20,24),(4,1.4,1.2),D,(0,0,(15-x)*2))
    m.o((17,-23,18),3,D)
    m.o((-23,-12,12),(13,23,12),c,(0,0,35))
    m.o((-6,-26,10),(20,10,10),c)
    m.o((12,-27,10),(12,8,8),W,(0,0,8))
    _fringe(m,15)


def sousbois_8():
    m=_land(16)
    for s in (-1,1):
        m.b((-9+s*15,6,23),(56,60,4),Y,1.8,(0,s*57,0))
        m.l((-9,-25,48),(-9+30*s,-25,1),2,B)
    m.mesh("Ouverture",[_v(p) for p in [(-38,-22,0),(20,-22,0),(-9,-22,46)]],[(0,1,2)],_material(D))
    m.l((-9,-28,47),(-9,40,47),2,B)
    for z in (2,18):
        m.l((32,-12,z-2),(32,-12,z+2),9,F)
    m.ball("Veilleuse",(.32,-.12,.10),(.071,.071,.085),_material("FFB433",emission=2))
    m.ring((32,-12,23),5,1.3,D,(90,0,0))
    _fringe(m,16)

OFFSETS=((-10,9),(-8,12),(-11,9),(-10,10),(-7,12),(-8,12),(-11,10),(-10,11),
         (-8,10),(-10,10),(-10,9),(-7,11),(-11,8),(-6,10),(-9,12),(-9,10))

def _fringe(m,i):
    # Le motif et ses accessoires restent solidaires, racine à l'origine.
    dx,dy=OFFSETS[i-1]
    for obj in m.collection.objects:
        if obj != m.root:
            obj.location.x=obj.location.x*.89+dx/100
            obj.location.y=obj.location.y*.89+dy/100
            rotation=obj.rotation_quaternion
            for vertex in obj.data.vertices:
                p=rotation @ vertex.co
                p.x*=.89
                p.y*=.89
                vertex.co=rotation.inverted() @ p
            obj.data.update()
    rng=m.rng
    for j in range(10+i%3):
        side=j%4
        d=49.5 if j<4 else rng.uniform(31,41)
        t=rng.uniform(-35,35) if j<4 else rng.uniform(-30,4)+30*(j>=8)
        x,y=((d,t),(t,-d),(-d,-t),(-t,d))[side]
        if j>=4 and (x-dx)**2+(y-dy)**2<32**2:
            x,y=-x,-y
        k=(j+i+rng.randrange(3))%5
        h=rng.uniform(7,11)
        a=rng.randrange(180)
        colors=("7FB84A","CDEB9A") if i<9 else ("418958","94C85E")
        if k<2:
            m.tuft(x,y,h,colors[k])
        elif k==2:
            m.o((x,y,2),(5,3.8,2.8),"D5CE9B" if i<9 else "95978B")
        elif k==3 and i>8:
            _cap(m,x,y,0,h)
        elif k==3:
            for u,v in _circle(3):
                m.o((x+3*u,y+3*v,3),(2.6,2.6,3),W if u<0 else Y)
        else:
            m.o((x,y,1),(5,2.6,1.3),colors[1] if i<9 else Y,(0,0,a))

