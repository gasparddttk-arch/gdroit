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


W,I,N,R,Y="FFFCF4","A2DDF4","234568","E84045","FFB934"
G,L,B,V,S="44815E","9CAC50","B85E39","8655BB","E5B471"

def _land(i):
    m=_Tile("Neige" if i<9 else "Garrigue",100+i)
    return m

def neige_1():
    m=_land(1)
    for x,y,r in [(-24,17,22),(2,26,15),(-31,-5,12),(30,-22,13)]:
        m.o((x,y,0),(r,r*.75,r*.87),W)
    for i in range(7):
        x=-23+i*10+(-1)**i*4
        y=-40+12*i-(-1)**i*3
        m.o((x,y,.6),(4,6,1),I,(0,0,-36))
        m.o((x-5,y-6,.5),(3,2,1),I,(0,0,-36))
    _fringe(m,1)


def neige_2():
    m=_land(2)
    # Un buisson de houx : boule de feuilles piquantes, baies en bouquets, calotte de neige.
    m.o((-8,8,15),(20,18,16),G)
    for n,(u,v) in enumerate(_circle(9)):
        for z,k in ((9,1),(20,.86)):
            a=atan2(v,u)*57.3+(20 if k<1 else 0)
            x,y=-8+19*k*cos(a*pi/180),8+17*k*sin(a*pi/180)
            m.o((x,y,z),(8,4.6,5.4),("39875B","2F7350","4B9A63")[n%3],(0,-28,a))
    for x,y,z in [(8,-4,15),(-3,-10,20),(-18,-7,12),(10,8,22)]:
        for u,v in _circle(3):
            m.o((x+3.1*u,y+3.1*v,z),3.4,R)
    m.o((-8,9,29),(17,15,6),W)
    m.o((-15,3,26),(8,7,4),W)
    m.o((2,4,26),(8,7,4),W)
    _fringe(m,2)


def neige_3():
    m=_land(3)
    m.ring((14,-15,2),18,4,I)
    m.l((14,-15,0),(14,-15,2),17,N)
    for u,v in _circle(3):
        m.l((-21+14*u,12+14*v,0),(-21+9*u,12+9*v,20),2.5,B)
    m.l((-21,12,19),(-21,12,24),15,R)
    m.l((-33,15,25),(13,-14,41),1.8,B,.8)
    m.l((13,-14,41),(13,-14,2),.6,N)
    m.o((13,-14,5),4,R)
    m.o((13,-14,8),(3,3,2),W)
    _fringe(m,3)


def neige_4():
    m=_land(4)
    for x,y,r,h in [(-19,12,21,32),(13,14,15,23),(-3,-13,15,13),(27,-16,8,7)]:
        m.b((x,y,h/2),(2*r,1.7*r,h),N,6,(0,0,17))
        m.o((x,y,h),(1.13*r,.97*r,r*.46),W,(0,0,17))
        m.o((x+4,y-r*.72,h-3),(r*.4,5,7),W)
    _fringe(m,4)


def neige_5():
    m=_land(5)
    for y in (-10,18):
        m.b((-7,y,2),(66,4,4),N,1.9)
        m.l((25,y,2),(34,y,11),2,N)
        m.l((34,y,11),(33,y,17),2,N)
        for x in (-26,15):
            m.b((x,y,9),(5,4,13),B)
    for y in (-8,4,16):
        m.b((-5,y,17),(58,11,4),B,1.7)
    m.b((-12,2,22),(13,39,5),R,2)
    m.b((-12,-17,13),(13,5,20),R,2)
    m.b((-12,-28,3),(13,24,5),R,2)
    for y in (-36,-30,14):
        m.b((-12,y,6 if y<0 else 25),(12,3,1),W,.4)
    _fringe(m,5)


def neige_6():
    m=_land(6)
    for i in range(8):
        t=.4+i*.48
        a=(0,0,t*57.3)
        for j in range(2+(i%2)):
            m.b((-4+31*cos(t),1+31*sin(t),6+j*12),(15,14,11.6),W if j!=1 else I,2.6,a)
    for x,y,z in [(12,-23,8),(24,-14,8),(9,-8,8),(15,-15,20),(31,3,7)]:
        m.o((x,y,z),8,W)
    _fringe(m,6)


def neige_7():
    m=_land(7)
    for s in (-1,1):
        m.o((-2+s*10,-10,4),(8,13,4),Y,(0,0,15*s))
        m.o((-6+s*19,3,26),(6,7,17),N,(15,-s*28,0))
    m.o((-6,4,24),(20,17,23),N)
    m.o((-3,-7,24),(15,9,18),W)
    m.o((-5,1,43),(17,16,16),N)
    for s in (-1,1):
        m.o((-1+s*7,-10,44),(8,5,9),W)
        m.o((s*7,-15,45),2.4,N)
    m.o((0,-16,39),(6,7,3),Y)
    m.ring((-5,1,33),16,3,R)
    m.b((-10,-16,26),(7,4,16),R,1.8,(0,20,0))
    _fringe(m,7)


def neige_8():
    m=_land(8)
    for z in (4,39):
        m.b((-9,8,z),(38,36,8),I,3)
    for x in (-24,6):
        for y in (-6,22):
            m.b((x,y,23),(6,6,32),N,2)
    m.ball("Flamme",(-.09,.08,.23),(.123,.12,.16),_material("FFB728",emission=2))
    m.ring((-9,8,49),8,2,N,(90,0,0))
    for x,y,h in [(25,-11,25),(35,-4,15),(-19,-24,14)]:
        m.lathe("Quartz",_v((x,y,0)),[(.065,0),(.07,h*.007),(0,h*.01)],_material(I),6)
    _fringe(m,8)


def garrigue_1():
    m=_land(9)
    for x,y,h in [(-24,6,29),(-2,22,34),(13,0,23)]:
        m.tuft(x,y,20,G)
        for i in (-1,0,1):
            p=(x+10*i,y+4*i,h-5*abs(i))
            m.l((x,y,0),p,1,G)
            m.o(p,(4,4,10),V,(0,18*i,18))
    for x,y in [(29,-15),(-10,-23),(30,24)]:
        m.o((x,y,6),(12,9,7),L)
        m.o((x+3,y,13),(5,4,3),"FFBD9E")
    _fringe(m,9)


def garrigue_2():
    m=_land(10)
    for j in range(3):
        for i in range(4-j):
            m.b((-34+i*22+j*6,10,5+j*10),(21,21,9.8),S if i%2 else "D09159",2.5)
    for x,y in [(34,-9),(13,-23),(-28,-19)]:
        m.b((x,y,5),(21,14,10),S,3,(0,0,x*2))
    m.o((-10,7,34),(13,5,5),G)
    m.o((4,7,35),(7,6,5),L)
    m.o((7,2,37),1.5,N)
    m.l((-19,7,34),(-36,15,31),4,G,.7)
    for x in (-17,-4):
        for s in (-1,1):
            m.l((x,7,34),(x-4,7+10*s,31),1.7,L)
    _fringe(m,10)


def garrigue_3():
    m=_land(11)
    m.lathe("Terre cuite",(-.09,.06,0),[(.09,0),(.18,.09),(.22,.2),(.18,.28),(.15,.26),(.13,.21),(0,.2)],_material(B))
    m.ring((-9,6,14),19,2,Y)
    m.ring((-28,6,21),8,2.4,B,(90,0,0))
    for u,v in _circle(6):
        m.o((-9+10*u,6+10*v,32),(15,5,5),G if u>0 else L,(0,-33,atan2(v,u)*57.3))
    m.ring((24,-18,3),10,3,B)
    m.b((9,-29,2),(12,9,4),B,1,(0,0,28))
    _fringe(m,11)


def garrigue_4():
    m=_land(12)
    m.l((-39,9,29),(39,9,29),1.6,B)
    for x in (-22,17):
        m.l((x-6,9,0),(x,9,37),3,B)
        for i in (-1,0,1):
            m.o((x+11*i,9,34+i*2),(11,10,6),G if i else L)
        for j in range(3):
            for i in range(3-j):
                m.o((x+8*(i-1+j*.5),-2,26-j*7),4.8,V)
    _fringe(m,12)


def garrigue_5():
    m=_land(13)
    for x,y,z,a in [(-8,4,13,-12),(6,4,26,42),(-21,4,27,-32),(23,3,29,16),(21,-15,11,20)]:
        m.o((x,y,z),(9,6,14),G if x<0 else L,(0,a,0))
    for x,z in [(-27,40),(11,37),(29,40),(26,24)]:
        m.o((x,-15 if z==24 else 2,z),(5,5,4),R)
    _fringe(m,13)


def garrigue_6():
    m=_land(14)
    m.basket(-16,7,S,B)
    m.o((-16,7,15),(13,13,6),G)
    for i,(u,v) in enumerate(_circle(7)):
        m.o((-16+9*u,7+9*v,18),(4,3,4),N if i%2 else L)
    m.b((19,-9,4),(35,28,8),S,3.8,(0,0,20))
    m.l((6,-15,9),(32,-4,9),1,B)
    for i in range(4):
        m.o((12+5*i,-12+i*2+4*(-1)**i,11),(6,3,2),G,(0,0,45*(-1)**i))
    m.o((12,-19,12),4,N)
    _fringe(m,14)


def garrigue_7():
    m=_land(15)
    m.b((-6,4,8),(53,38,16),S,7)
    for x in (-20,7):
        for y in (-5,12):
            m.l((x,y,16),(x,y,32),3.3,B)
    m.o((-8,4,34),(23,14,12),W)
    m.o((-28,4,40),(5,5,9),W,(0,-30,0))
    m.o((10,1,40),(9,10,13),W,(0,24,0))
    m.o((19,-2,44),(12,10,10),W)
    m.o((28,-4,41),(6,8,5),B)
    m.l((24,-5,39),(22,-5,29),4,W,.8)
    for s in (-1,1):
        m.l((16,-2+s*5,50),(10,-2+s*7,59),3,B,.7)
        m.o((13,-2+s*11,46),(7,5,3),B)
        m.o((23,-2+s*9,46),1.8,N)
    _fringe(m,15)


def garrigue_8():
    m=_land(16)
    m.l((-32,6,20),(26,6,20),15,S)
    for u,v in _circle(10):
        m.l((-31,6+14*u,20+14*v),(25,6+14*u,20+14*v),2.5,"FFE2AB")
    m.b((-35,6,20),(9,40,40),S,2)
    for x in (-27,22):
        m.l((x,6,20),(x+5,6,20),18,"FFE2AB")
    m.b((33,-18,8),(19,24,16),S,3,(0,0,30))
    for x,y in [(-21,-17),(11,-13),(32,13)]:
        m.tuft(x,y,22,L)
    _fringe(m,16)

OFFSETS=((-9,10),(-9,11),(-10,10),(-10,11),(-10,11),(-10,10),(-10,11),(-9,9),
         (-8,11),(-10,9),(-9,11),(-10,10),(-11,10),(-9,11),(-10,11),(-9,10))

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
        if i<9:
            if k==1:
                m.l((x,y,0),(x,y,h),3,I,.6)
            elif k==2:
                m.o((x,y,2),(5,4,3),N)
                m.o((x,y,4),(5,4,2),W)
            else:
                m.o((x,y,1),(5.5,4,h*.44),W if k else I,(0,0,a))
        elif k<2:
            m.tuft(x,y,h,L if k else G)
        elif k==2:
            for u,v in _circle(3):
                m.o((x+3*u,y+3*v,3),(2,2,3),V)
        else:
            m.o((x,y,2),(5,3,h*.26),S if k==3 else "FCE6AB",(0,0,a))

