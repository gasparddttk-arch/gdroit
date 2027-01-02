import sys, json, time
import os; sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
sys.argv=['x']
import atelier as A, chatgpt as G, bpy
rep={}
for n in ('moulin','phare','cabane'):
    A.OBJETS['gpt_'+n]=(getattr(G,n),A.OBJETS[n][1]); t=time.time()
    try:
        rep['gpt_'+n]=A.rendre('gpt_'+n,40); nb=sum(len(o.data.polygons) for o in bpy.context.scene.objects if o.type=='MESH'); ob=sum(1 for o in bpy.context.scene.objects if o.type=='MESH')
    except Exception as e: print(n,'ERREUR',repr(e)); continue
    print('OK',n,rep['gpt_'+n],ob,'objets',nb,'faces',round(time.time()-t),'s',flush=True)
f=os.path.dirname(os.path.abspath(__file__)) + '/rendus/reperes.json'; r=json.load(open(f)); r.update(rep); json.dump(r,open(f,'w'))
