"""Save only scene measurements, controls, pose and walking observations, never a save or profile."""
from pathlib import Path
from hashlib import sha256
import json,sys,math
if not __debug__:raise SystemExit('assertions required')
root=Path(sys.argv[1])
label=sys.argv[2];assert label in ('cue','legacy')
here=Path(__file__).resolve().parent
def digest(f):return sha256(f.read_bytes()).hexdigest()
def load(f):return json.loads(f.read_bytes())
def clean(x):
    if isinstance(x,float):
        assert math.isfinite(x)
        return round(x,9)
    if isinstance(x,list):return [clean(v) for v in x]
    if isinstance(x,dict):return {k:clean(v) for k,v in x.items()}
    return x
def put(name,x):
    with (here/name).open('x') as h:h.write(x)
def table(name,head,rows):
    put(name,head.replace(' ','\t')+'\n'+''.join('\t'.join(str(int(v)) if type(v)==bool else str(round(v,8)) if type(v)==float else str(v) for v in row)+'\n' for row in rows))
    return digest(here/name)
def write(name,d):put(name,json.dumps(clean(d),ensure_ascii=False,indent=2)+'\n')
on=load(root/'on/result.json')
off=load(root/'off/result.json')
assert (root/'types.log').read_bytes()==b''
if label=='cue':
    write('build.json',dict(on=on,off=off,patch=digest(here/'window.patch'),tsc='node node_modules/typescript/bin/tsc --noEmit (exit 0)'))
r=load(root/label/'result.json')
assert r['stats']['source']==on['source'] and r['stats']['web']==on['web']
assert r['status']=='NATIVE_COMPLETED' and r['stats']['ticks']==r['steps']==r['stats']['solves']
assert r['stats']['legacy']==6 and all(r['guards']) and len(r['others'])==2
assert r['trace']==digest(root/label/'trace.local.json')
r['driver']=digest(root/'drivers'/(label+'.mjs'))
r['raw']=digest(root/label/'result.json')
poses=r.pop('frames')
walk=r.pop('walking')
r.pop('order')
assert len(poses)==172 and not any(a['count'] or a['touch'] for a in poses)
assert all(x[5:8]==[1,1,0] and x[9]==0 for x in walk)
r['tables']={}
r['tables'][label+'-poses.tsv']=table(label+'-poses.tsv','move tick index phase revision busy capsule grounded x y z delta rx ry rz gap rimHits sideHits',
   ([a['name'],a['n'],a['index'],a['phase'],a['serial'],a['busy'],a['capsule'],a['grounded'],*a['pos'],a['seat'],*a['root'],a['dist'],a['count'],a['touch']] for a in poses))
r['tables'][label+'-walk.tsv']=table(label+'-walk.tsv','tick x y z distance grounded capsule busy canBoard air',walk)
r['shoulder']={k:r['shoulder'][k] for k in ('s','lat','goal','center')}
r['adjacent']={k:r['adjacent'][k] for k in ('s','lat','goal','center','carFree')}
if 'extra' in r:
    for i,a in enumerate(r['extra']):
        name=label+'-'+a['name']+'.tsv'
        r['tables'][name]=table(name,'tick s v phase revision busy capsule ground x y z',a.pop('rows'))
        a['table']=name
    write('planner.json',r.pop('planner'))
    r['plannerHash']=digest(here/'planner.json')
write(label+'.json',r)
