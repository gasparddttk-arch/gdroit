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


W,A,N,R,Y="FFFADE","49CFC9","245680","F85A42","FFBD45"
B,S,G="AB633D","EAAF62","328777"

def _foam(m,x,y,a,b,w=2):
    vs=[]
    for u,v in _circle(40):
        for d in (-w/2,w/2):
            vs.append(_v((x+(a+d)*u,y+(b+d)*v,.6)))
    m.mesh("Écume",vs,[(i,i+1,(i+3)%80,(i+2)%80) for i in range(0,80,2)],_material(W))

def _land(i):
    m=_Tile("Rivage" if i<9 else "Mer",200+i)
    return m

def rivage_1():
    m=_land(1)
    for x,y,h in [(-23,12,36),(-5,17,26),(25,12,19)]:
        m.tuft(x,y,h,G)
        for i in (-1,1):
            m.l((x,y,0),(x+8*i,y,h),1,S)
            m.o((x+8*i,y,h),(2.4,2.4,6),Y,(0,i*17,0))
    m.l((-31,-15,4.5),(12,-9,4.5),6.5,S,5)
    m.l((9,-9,4.5),(33,-20,2.8),5,S,3)
    m.l((-2,-11,5),(5,-16,13),3.4,S,2)
    _fringe(m,1)


def _star(m,x,y,s,c):
    for u,v in _circle(5):
        m.l((x,y,4*s),(x+19*u*s,y+19*v*s,2*s),6*s,c,1.5*s)
    m.o((x,y,5*s),(7*s,7*s,3*s),c)

def rivage_2():
    m=_land(2)
    for x,y,s in [(-21,-6,1),(14,10,.72)]:
        for i in range(-3,4):
            t=i*.32
            m.o((x+16*sin(t)*s,y+16*cos(t)*s,6*s),(5*s,16*s,6*s),
                W if i%2 else "FFAA8B",(9,0,-t*57.3))
        m.o((x,y,4*s),(9*s,5*s,4*s),S)
    _star(m,18,-20,1,R)
    _fringe(m,2)


def rivage_3():
    m=_land(3)
    m.b((-9,9,10),(47,35,20),S,4)
    for x,y,h in [(-29,0,24),(-8,20,33),(12,0,23)]:
        m.l((x,y,0),(x,y,h),13,S,10)
        for u,v in _circle(5):
            m.b((x+8*u,y+8*v,h+2),(6,6,6),S,1)
    m.o((-8,-9,6),(6,2,10),B)
    m.l((-8,20,32),(-8,20,44),1,B)
    m.b((0,20,41),(15,2,7),R,.8)
    m.l((27,-22,0),(27,-22,15),8,R,11)
    m.ring((27,-22,15),11,1.4,W)
    m.l((27,-22,11),(36,-22,30),1.6,A)
    m.b((37,-22,31),(8,3,10),A,1.4,(0,22,0))
    _fringe(m,3)


def rivage_4():
    m=_land(4)
    m.o((-4,4,0),(38,29,2),A)
    for x,y,r in [(-24,17,18),(1,25,11),(-30,-4,9)]:
        m.rock("Granit",_v((x,y,r*.45)),_v((r,r,r)),_material(N))
    m.o((10,-9,9),(15,11,8),R)
    for s in (-1,1):
        for j in range(3):
            m.l((10+s*11,-15+j*6,7),(10+s*(20+j),-18+j*8,2),2,R)
        x=10+s*19
        m.l((10+s*9,-13,8),(x,-22,16),2.6,R)
        for a in (-1,1):
            m.o((x+3*a,-22,19),(4,5,8),R,(0,a*22,0))
        m.o((10+s*6,-15,17),4,W)
        m.o((11+s*6,-18,18),2,N)
    _fringe(m,4)


def rivage_5():
    m=_land(5)
    m.b((-15,4,1),(39,75,2),A)
    for y in (-27,-21,29,35):
        m.b((-15,y,2.4),(38,3,.8),W,.35)
    m.o((-15,18,18),16,R)
    m.l((-15,18,12),(-15,18,24),16.4,W)
    m.o((-15,18,33),(6,6,2),Y)
    for x,y in [(15,-7),(30,-14)]:
        m.o((x,y,2),(6,13,2),Y)
        for s in (-1,1):
            m.l((x+s*5,y,3),(x,y+6,7),1.6,R)
    _fringe(m,5)


def rivage_6():
    m=_land(6)
    for x in (-34,-15,4,23):
        for j in range(8):
            a,b=j*pi/8,(j+1)*pi/8
            m.l((x,5+20*cos(a),21*sin(a)),(x,5+20*cos(b),21*sin(b)),1.6,B)
    for i in range(9):
        t=i*pi/8
        m.l((-35,5+20*cos(t),21*sin(t)),(24,5+20*cos(t),21*sin(t)),1.2,G)
    m.ring((24,5,10),8,2,B,(0,90,0))
    m.l((20,-13,5),(36,-21,5),1.3,B)
    for x,y in [(18,-17),(29,-22),(39,-16)]:
        m.o((x,y,6),6,R if x!=29 else W)
    _fringe(m,6)


def rivage_7():
    m=_land(7)
    for x in (-25,9):
        for s in (-1,1):
            m.o((x,5+s*19,5),(9,17,5),G,(0,0,s*(32 if x<0 else -35)))
    m.o((-8,5,12),(29,23,11),Y)
    m.o((-8,5,16),(28,22,18),G)
    for u,v in _circle(6):
        m.o((-8+17*u,5+13*v,26),(10,8,5),"86B854",(20*v,-23*u,0))
    m.o((-8,5,32),(12,10,5),Y)
    m.o((23,2,14),(14,12,12),"86B854")
    for s in (-1,1):
        m.o((28,2+s*10,17),3,N)
    m.o((35,-1,12),(3,6,2),G)
    _fringe(m,7)


def rivage_8():
    m=_land(8)
    # Le parchemin apparaît dans une large fenêtre entre les deux épaules.
    m.l((-33,6,13),(10,6,13),13,A)
    m.l((10,6,13),(20,6,13),13,A,6)
    m.l((19,6,13),(33,6,13),6,A)
    m.l((32,6,13),(39,6,13),4.6,B)
    m.ring((31,6,13),6,1.6,G,(0,90,0))
    m.l((-27,0,18),(5,0,18),8,W)
    m.l((-12,0,18),(-8,0,18),8.6,R)
    m.o((-10,-7,23),4,R)
    _star(m,17,-23,.62,Y)
    _fringe(m,8)


def mer_1():
    m=_land(9)
    for x,y,s in [(-11,12,1),(16,-20,.64)]:
        _foam(m,x,y,34*s,15*s)
        m.o((x,y,3*s),(31*s,12*s,17*s),A)
        for i in range(-2,3):
            h=(22-3*i*i)*s
            m.o((x+i*11*s,y-4*s,h),(9*s,8*s,6*s),W)
        m.o((x,y-11*s,13*s),(17*s,6*s,7*s),W)
    _fringe(m,9)


def mer_2():
    m=_land(10)
    _foam(m,-4,3,36,23)
    m.o((-5,4,0),(30,17,11),N)
    for x,y,h,c in [(-19,5,32,R),(4,9,38,Y),(16,-5,19,R)]:
        m.l((x,y,3),(x,y,h),4,c,3)
        m.o((x,y,h),3,c)
        for s in (-1,1):
            z=h*.53+s*3
            m.l((x,y,z-4),(x+s*9,y,z),3,c)
            m.l((x+s*9,y,z),(x+s*9,y,z+9),3,c)
            m.o((x+s*9,y,z+9),3,c)
    _fringe(m,10)


def mer_3():
    m=_land(11)
    for x,y,z,c in [(-19,15,25,Y),(10,-8,17,R),(20,26,13,W)]:
        _foam(m,x-9,y,15,8)
        m.o((x,y,z),(15,6,8),c,(0,-33,0))
        for s in (-1,1):
            m.o((x-14+s*3,y,z-10-s*4),(8,2.5,4),c,(0,-30+s*38,0))
        m.o((x+8,y-5,z+6),1.6,N)
        m.o((x-7,y,z+6),(5,2,5),A)
        m.o((x-21,y+3,6),2.3,W)
    _fringe(m,11)


def mer_4():
    m=_land(12)
    _foam(m,-7,5,32,25)
    m.o((-7,5,0),(29,22,20),N)
    for y in (1,9):
        m.l((-6,y,18),(-6,y,27),1.5,Y)
    m.o((-7,5,30),(16,9,8),W)
    m.o((-12,-1,30),(14,4,5),"8BA8C1",(0,-12,0))
    m.o((5,5,37),7,W)
    m.l((10,5,36),(21,5,35),3,Y,.8)
    m.o((8,-1,39),1.5,N)
    _fringe(m,12)


def mer_5():
    m=_land(13)
    for x,y,r in [(-19,12,19),(13,19,11),(10,-14,16)]:
        _foam(m,x,y,r+2,r*.81)
        m.o((x,y,0),(r,.7*r,2),G)
    for u,v in _circle(6):
        m.o((10+7*u,-14+7*v,6),(8,4,3),W,(0,-28,57.3*atan2(v,u)))
    m.o((10,-14,8),5,Y)
    for i in (-1,0,1):
        m.o((-21+8*i,14,11),(4,3,17),A,(0,27*i,0))
    _fringe(m,13)


def mer_6():
    m=_land(14)
    _foam(m,-20,10,22,21)
    m.lathe("Fût",(-.2,.1,0),[(.15,-.13),(.19,.04),(.16,.27)],_material(B))
    for z,r in [(6,19),(23,16.7)]:
        m.ring((-20,10,z),r,1.8,N)
    m.l((-20,10,27),(-20,10,28),14,S)
    _foam(m,19,-13,25,20)
    m.b((19,-13,3),(31,26,25),S,2)
    for i in (-1,1):
        m.b((19,-13,17+i*.6),(36,4,2),B,.8,(0,0,i*36))
        m.b((19+i*13,-27,6),(4,3,16),B)
    _fringe(m,14)


def _spray(m,x,y):
    for i in range(4):
        m.o((x+i*6,y-i*2,8+14*sin(i)),(2.5,2.5,5),W,(0,i*22,0))

def mer_7():
    m=_land(15)
    _foam(m,-7,5,30,19,3)
    m.lathe("Pédoncule",(-.07,.05,0),[(.23,-.08),(.175,.04),(.09,.26),(.13,.35)],_material(N),scale=(1,.72))
    for s in (-1,1):
        m.o((-7+18*s,5,38),(23,10,9),N,(0,-s*22,14))
        m.l((-7+31*s,5+7*s,43),(-7+43*s,6+10*s,55),6,N,1)
    _spray(m,14,-13)
    _spray(m,-32,-11)
    _fringe(m,15)


def mer_8():
    m=_land(16)
    _foam(m,-28,5,18,14)
    # Dos arqué, sections perpendiculaires à la trajectoire.
    path=[(-31,-6,5),(-29,5,6),(-25,17,8),(-17,28,11),(-6,35,13),
          (7,37,14),(19,34,12),(26,29,8),(28,26,4)]
    vs=[]
    for i,(x,z,r) in enumerate(path):
        a,b,_=path[max(0,i-1)]
        d,e,_=path[min(len(path)-1,i+1)]
        t=atan2(e-b,d-a)
        for u,v in _circle(20):
            vs.append(_v((x-r*v*sin(t),4+r*u,z+r*v*cos(t))))
    faces=[(i*20+j,i*20+(j+1)%20,i*20+20+(j+1)%20,i*20+20+j)
           for i in range(len(path)-1) for j in range(20)]
    faces.extend([tuple(reversed(range(20))),tuple(range(len(vs)-20,len(vs)))])
    m.mesh("Dauphin",vs,faces,_material("4087B5"),True)
    m.o((30,4,24),(12,6,4),"4087B5",(0,32,0))
    m.l((0,4,45),(-11,4,59),7,N,.7)
    for s in (-1,1):
        m.o((19,4+s*10,34),2,N)
        m.o((0,4+s*14,28),(6,4,13),N,(s*33,35,0))
    _spray(m,-41,-6)
    _fringe(m,16)

OFFSETS=((-9,9),(-10,10),(-10,10),(-9,10),(-9,10),(-10,11),(-9,11),(-10,10),
         (-9,11),(-8,11),(-10,10),(-9,10),(-9,10),(-10,11),(-7,11),(-9,10))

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
        if i>8:
            if k==1:
                _foam(m,x,y,4,2.6,1.3)
            elif k==2:
                for u,v in _circle(3):
                    m.o((x+3*u,y+3*v,.6),(1.6,1.6,1),W)
            else:
                m.o((x,y,.6),(5.5,1.7,.6),W if k else "ACF8EF",(0,0,15))
        elif k==0:
            m.tuft(x,y,h,"A9C664")
        elif k==1:
            _star(m,x,y,.27,R)
        else:
            m.o((x,y,1.6),(5,3,2.2),(S,W,"FFAC85")[k-2],(0,0,a))

