"""Optional phase breakdown, never mix with clock-only gates."""
import sys,json,statistics
from pathlib import Path
from identity import j,h
root=Path(sys.argv[1])
events=j(root/'trace.json')
f=j(root/'timed.json')
seen={name:t for name,_,t,*_ in events if name.startswith('ws129.')}
keys='world updated pre prepared sort sorted shadow shadowed'.split()
byarm={}
for s in f:
    a=byarm.setdefault(s['path'],{})
    def add(name,d):a.setdefault(name,[]).append(d)
    idx='ws129.'+str(s['index'])+'.'
    get=lambda v:seen[idx+v]
    for eye in ['mirror','main']:
        q=[get(eye+'-'+k) for k in keys]+[get(eye)]
        for i,name in enumerate('world gap preselect project sort compact shadow draw'.split()):
            add(eye+'.'+name,(q[i+1]-q[i])*.001)
    add('render',(get('out')-get('in'))*.001)
out={'trace':h(root/'trace.json'),'timed':h(root/'timed.json'),'labels':['median','max']}
for arm,a in byarm.items():out[arm]={k:[round(stat(v),3) for stat in [statistics.median,max]]for k,v in a.items()}
print(json.dumps(out,separators=(',',':')))
