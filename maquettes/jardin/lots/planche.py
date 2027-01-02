# Une planche des modèles rendus, chacun sur une case de son biome : python3 planche.py sortie.png colonnes biome nom...
import sys, json, math
from PIL import Image, ImageDraw, ImageFont
import glob
D='/home/claude/jardin/lots/rendus/'; R=json.load(open(D+'reperes.json')); S=160; k=S/math.sqrt(2); ep=34
SOL={'prairie':('#B4DD84','#7FA650','#5F8540'),'sousbois':('#7DB36F','#5B8450','#42683C'),'neige':('#EDF2FC','#BFCBE0','#98A7C6'),'garrigue':('#F4D795','#B9A05E','#927B45'),'rivage':('#FCEBB6','#D3BA80','#AE9562'),'mer':('#79CDEB','#4AA3BC','#327F98')}
f=[p for p in glob.glob('/usr/share/fonts/**/*.ttf',recursive=True) if 'DejaVuSans.' in p or 'LiberationSans-Regular' in p][0]; F=ImageFont.truetype(f,17)
def vignette(nom,b):
    r=R[nom]; n=r.get('emprise',1); W,H=(330,250) if n==1 else (560,500); im=Image.new('RGBA',(W,H),'#121935'); d=ImageDraw.Draw(im); cx,cy=W/2,H*(.62 if n==1 else .66)
    E=lambda x,y:((x+y)*k+cx,(x-y)*k/2+cy); q=n/2; a,b1,c,e=E(-q,-q),E(q,-q),E(q,q),E(-q,q)
    d.polygon([a,b1,(b1[0],b1[1]+ep),(a[0],a[1]+ep)],fill=SOL[b][1]); d.polygon([b1,c,(c[0],c[1]+ep),(b1[0],b1[1]+ep)],fill=SOL[b][2]); d.polygon([a,b1,c,e],fill=SOL[b][0])
    s=Image.open(D+nom+'.png'); px,py=round(cx-r['ax']),round(cy-r['ay']); im.alpha_composite(s,(max(px,0),max(py,0)),(max(-px,0),max(-py,0))); d.text((10,8),nom,font=F,fill='#DDE3FF'); return im
if __name__=='__main__':
    out,cols=sys.argv[1],int(sys.argv[2]); b='prairie'; v=[]
    for a in sys.argv[3:]:
        if a in SOL: b=a
        elif a in R: v.append(vignette(a,b))
        else: print('absent',a)
    w=max(i.width for i in v); h=max(i.height for i in v); o=Image.new('RGB',(cols*w,-(-len(v)//cols)*h),'#121935')
    for i,im in enumerate(v): o.paste(im.convert('RGB'),((i%cols)*w,(i//cols)*h))
    o.save(out)
