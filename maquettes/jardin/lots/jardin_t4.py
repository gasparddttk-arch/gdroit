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


DIR=("x+","y+","x-","y-")
BORD=57  # on dépasse de la case, l'image est découpée à 50 au rendu
G,L,F,Y="7FB84A","CDEB9A","418B52","FFD052"
B,D,S,T="C97B42","854835","D6B186","F2D5A2"
A,W="46BDCE","EDFFEC"

def _p(i,x,y,z=0):
    return (*((x,y),(-y,x),(-x,-y),(y,-x))[i%4],z)

def _start(name,c,seed):
    arms=[i for i,d in enumerate(DIR) if d in c]
    m=_Tile(name,seed*100+sum(1<<i for i in arms))
    for j in range(10):
        i=j%4
        d=49.5 if j<4 else m.rng.uniform(32,42)
        t=m.rng.uniform(23,42)*(-1 if (j//4+i)%2 else 1)
        if seed==6:
            t=max(31,abs(t))*(1 if t>0 else -1)
        x,y,_=_p(i,d,t)
        k=m.rng.randrange(5)
        if k<2:
            m.tuft(x,y,m.rng.uniform(7,11),(G,L)[k])
        elif k==2:
            for u,v in _circle(3):
                m.o((x+3*u,y+3*v,2.7),(2.3,2.3,2.7),Y if u>0 else W)
        else:
            m.o((x,y,1.7),(5,3,2.1),S if k==3 else L,(0,0,i*74+j))
    return m,arms

def _outline(arms,w,z):
    # Tour antihoraire. Les quatre rayons locaux sont tangents aux bras.
    if not arms:
        return [(w*1.22*u,w*v,z) for u,v in _circle(24)]
    pts=[]
    for j,i in enumerate(arms):
        gap=(arms[(j+1)%len(arms)]-i)%4 or 4
        pts.extend([_p(i,BORD,-w,z),_p(i,BORD,w,z)])
        if gap==2:
            continue
        if gap==1:
            cx=cy=24
            r,t,span=24-w,-pi/2,-pi/2
        elif gap==3:
            cx,cy=24,-24
            r,t,span=24+w,pi/2,pi/2
        else:
            cx,cy=-5,0
            r,t,span=w,pi/2,pi
        for k in range(13):
            a=t+span*k/12
            pts.append(_p(i,cx+r*cos(a),cy+r*sin(a),z))
    return pts

def _strip(m,arms,profile,c):
    rings=[_outline(arms,w,z) for w,z in profile]
    n=len(rings[0])
    faces=[]
    # Section ouverte aux deux extrémités, sans doublon avec la case voisine.
    for j in range(len(rings)-1):
        for k,(x,y,_) in enumerate(rings[j]):
            h=(k+1)%n
            X,Y,_=rings[j][h]
            if (abs(x)==BORD and x==X) or (abs(y)==BORD and y==Y):
                continue
            a=j*n
            faces.append((a+k,a+h,a+h+n,a+k+n))
    a=(len(rings)-1)*n
    faces.append(tuple(range(a,a+n)))
    obj=m.mesh("Raccord",[_v(p) for ring in rings for p in ring],faces,_material(c))
    for f in obj.data.polygons:
        f.use_smooth=len(f.vertices)==4

def _line(arms):
    # Axe du coude commun aux pierres, fleurs et berges.
    if len(arms)==2:
        for i in arms:
            if (i+1)%4 in arms:
                for j in range(3):
                    a=-pi/2-pi*(j+.5)/6
                    x,y,_=_p(i,24+24*cos(a),24+24*sin(a))
                    yield x,y,i*90-30*(j+.5)
                return
    yield 0,0,0

def haie(c):
    m,arms=_start("Haie",c,1)
    _strip(m,arms,[(9,0),(10,4),(10,21),(9.3,24),(7.7,25.5),(5,26)],F)
    places=[_p(i,31,0) for i in arms]+list(_line(arms))
    for x,y,a in places:
        m.o((x,y,25),(8,6,2.6),G,(0,0,a))
        if m.rng.random()<.7 or (x,y)==places[0][:2]:
            for u,v in _circle(4):
                m.o((x+2*u,y+2*v,28),1.9,W)
            m.o((x,y,29),1.6,Y)

def _rail(m,i,z):
    # Profil octogonal continu, sans bouchon au bord.
    section=[(-2,-2.5),(-1.5,-3),(1.5,-3),(2,-2.5),(2,2.5),(1.5,3),(-1.5,3),(-2,2.5)]
    vs=[_v(_p(i,d,y,z+h)) for d in (3,BORD) for y,h in section]
    m.mesh("Lisse",vs,[(j,(j+1)%8,8+(j+1)%8,8+j) for j in range(8)],_material(B))

def cloture(c):
    m,arms=_start("Clôture",c,2)
    m.b((0,0,16),(10,10,32),D,1.3)
    m.b((0,0,32),(12,12,4),B,1.5)
    for i in arms:
        for z in (10,23):
            _rail(m,i,z)
    m.tuft(-7,-8,14,G)
    m.o((1,-5,24),1.5,Y)

def muret(c):
    m,arms=_start("Pierres sèches",c,3)
    for j in range(2):
        z=j*10
        _strip(m,arms,[(8,z),(9,z+1),(9,z+8),(8,z+9.5)],"A78970" if j==0 else S)
        for i in arms:
            for d in (13+j*5,35+j*3):
                for s in (-1,1):
                    if d<24 and (i+s)%4 in arms:
                        continue
                    m.b(_p(i,d,s*8.6,z+5),(18,3,9),T if (j+i)%2 else S,1.4,(0,0,i*90))
    for i in arms:
        m.b(_p(i,34,0,18.3),(21,17,3.4),T,1.8,(0,0,i*90))
        x,y,_=_p(i,33,12)
        m.tuft(x,y,12,G)
    for x,y,a in _line(arms):
        m.o((x,y,19),(7,6,1),F,(0,0,a))

def _water(m,arms,bridge=False):
    _strip(m,arms,[(16,0),(16,1.2)],A)
    for i in arms:
        for s in (-1,1):
            for d in (21,33,44):
                if (d==21 and (i+s)%4 in arms) or (bridge and d==21):
                    continue
                if m.rng.random()<.42:
                    continue
                g=m.rng.uniform(.8,1.45)
                m.o(_p(i,d+m.rng.uniform(-3,3),(18+m.rng.uniform(-.5,1.5))*s,2),(5*g,4*g,m.rng.uniform(3,5)*g),m.rng.choice((T,S,"87A3A1")),(0,0,i*90+m.rng.uniform(-20,20)))
        if not bridge or i<2:
            x,y,_=_p(i,37,-21)
            m.tuft(x,y,18,G)
            m.l((x,y,0),(x+2,y,22),1,F)
            m.o((x+2,y,21),(2,2,5),D)
    if not bridge:
        for x,y,a in _line(arms):
            for s in (-1,1):
                u=x-17*s*sin(a*pi/180)
                v=y+17*s*cos(a*pi/180)
                if all(_p(-i,u,v)[0]<0 or abs(_p(-i,u,v)[1])>15 for i in arms):
                    m.o((u,v,2),(5,4,4),S)
        if not arms:
            m.tuft(-14,12,16,G)
    for j,i in enumerate(arms[:2] or [0]):
        m.o(_p(i,35 if arms else 0,4-8*j,1.85),(9,1.2,.52),W,(0,0,i*90+8))

def ruisseau(c):
    m,arms=_start("Ruisseau",c,4)
    _water(m,arms)

def _paving(m,arms):
    _strip(m,arms,[(17,0),(17,1.4),(16.4,2)],S)
    for i in arms:
        for d,y,w in [(30,0,31),(42,-6,19),(42,10,11)]:
            e=m.rng.uniform(-1.3,1.3)
            m.b(_p(i,d+e*.5,y+e*.4,2.1+e*.12),((10 if d==30 else 11.5)+e*.6,w-abs(e),3.8),m.rng.choice((T,T,"EAC693","F7DFB4")),1.8,(0,0,i*90+e*2.4))
        x,y,_=_p(i,35,11)
        m.tuft(x,y,6,G)
    for x,y,a in _line(arms):
        if len(arms)==2 and (arms[1]-arms[0])%2:
            # Dalles en éventail autour du centre du virage.
            t=a*pi/180
            vs=[]
            for z in (.3,4+.22*((a/30)%3-1)):
                for u,v in [(-2.3,-10.5),(2.3,-10.5),(7.4,12),(-7.4,12)]:
                    vs.append(_v((x+u*cos(t)-v*sin(t),y+u*sin(t)+v*cos(t),z)))
            faces=[(3,2,1,0),(4,5,6,7)]+[(j,(j+1)%4,4+(j+1)%4,4+j) for j in range(4)]
            m.bevel(m.mesh("Claveau",vs,faces,_material(T)),.006)
        else:
            for s in (-1,1):
                m.b((s*7,0,2.1),(13,26,3.8),T,1.8)

def allee(c):
    m,arms=_start("Allée",c,5)
    _paving(m,arms)

def pont(sens):
    i={"x":0,"y":1}[sens]
    m,arms=_start("Passerelle",{DIR[i],DIR[i+2]},6)
    _water(m,[1-i,3-i],True)
    # Les deux seuils reprennent le profil de l'allée, sans dalle sous l'eau.
    for k in arms:
        vs=[_v(_p(k,d,y,z)) for d in (32,BORD) for y,z in
            [(-17,0),(17,0),(17,1.4),(16.4,2),(-16.4,2),(-17,1.4)]]
        m.mesh("Seuil",vs,[(j,(j+1)%6,6+(j+1)%6,j+6) for j in range(1,6)],_material(S))
        for y,w in [(-6,19),(10,11)]:
            m.b(_p(k,42,y,2.1),(12,w,3.8),T if y<0 else "EAC693",1.8,(0,0,k*90))
    def height(x):
        return 12-9*(x/36)**2
    for j in range(-4,5):
        x=j*8
        m.b(_p(i,x,0,height(x)),(7.7,38,4),B if j%2 else "E39F58",.9,
            (0,atan2(x,72)*180/pi,i*90))
    for s in (-1,1):
        for x in (-32,0,32):
            z=height(x)
            m.l(_p(i,x,s*18,z-3),_p(i,x,s*18,z+21),2.7,D)
            m.o(_p(i,x,s*18,z+21),3,Y)
        for x in range(-32,32,8):
            m.l(_p(i,x,s*18,height(x)+17),_p(i,x+8,s*18,height(x+8)+17),1.8,B)

