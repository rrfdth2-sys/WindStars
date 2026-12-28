"""Optional phase breakdown, never mix with clock-only gates."""
import sys,json,statistics
from pathlib import Path
from identity import j,h
root=Path(sys.argv[1])
events=j(root/'trace.json')
f=j(root/'timed.json')
seen={name:t for name,_,t,*_ in events if name.startswith('ws129.')}
keys='world updated pre prepared sort sorted shadow shadowed'.split()
byarm={};records=[]
for s in f:
    a=byarm.setdefault(s['path'],{})
    rec={'arm':s['path'],'phase':s['phase'],'draw':s['state']['f']['draw'],'tri':s['state']['f']['tri'],
         'pairs':sum(x.get('paired',0) for x in s.get('batches',[])),'reused':sum(x.get('reused',0)for x in s.get('batches',[]))}
    f=s['state']['f']
    assert f['steps']==f['fixed']==f['solverCalls'] and f['pins'] and not f['fallback']
    rec.update(seq=s['index'],serial=f['serial'],steps=f['steps'],ownerSteps=f['ownerSteps'],
               elapsedInMs=round(f['raf'],4),raf=round(s['nextRaf'],4),frameWall=round(f['frame'],3),
               renderWall=round(f['render'],3),callbackCpu=s['us'][7]/1000,programs=f['programs'],
               writes=sum(x.get('writes',0) for x in s.get('batches',[])),dirty=sum(x['dirty']for x in s.get('batches',[])))
    def add(name,d):
        assert d>=0
        a.setdefault(name,[]).append(d);rec[name]=round(d,3)
    idx='ws129.'+str(s['index'])+'.'
    get=lambda v:seen[idx+v]
    for eye in ['mirror','main']:
        q=[get(eye+'-'+k) for k in keys]+[get(eye)]
        for i,name in enumerate('world gap preselect project sort compact shadow draw'.split()):
            add(eye+'.'+name,(q[i+1]-q[i])*.001)
    add('render',(get('out')-get('in'))*.001)
    records.append(rec)
out={'trace':h(root/'trace.json'),'timed':h(root/'timed.json'),'labels':['median','max'],'web':j(root/'end.json')['web'],'rows':records}
for arm,a in byarm.items():out[arm]={k:[round(stat(v),3) for stat in [statistics.median,max]]for k,v in a.items()}
print(json.dumps(out,separators=(',',':')))
