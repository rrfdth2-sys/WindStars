"""Read back original builds and reconcile the driving, transfer and on-foot records."""
from pathlib import Path
from hashlib import sha256
from subprocess import run
import json,sys

if not __debug__:raise SystemExit('assertions required')
here=Path(__file__).resolve().parent
old,prior,private,root=map(lambda s:Path(s).resolve(),sys.argv[1:])
def read(p):return json.loads(p.read_bytes())
def digest(p):return sha256(p.read_bytes()).hexdigest()
def inventory(folder):
    files=sorted((p.relative_to(folder).as_posix() for p in folder.rglob('*') if p.is_file() and 'node_modules' not in p.parts),key=str.encode)
    hashes={}
    tree=sha256()
    for name in files:
        b=(folder/name).read_bytes()
        tree.update(name.encode()+b'\0'+b+b'\0')
        hashes[name]=sha256(b).hexdigest()
    return tree.hexdigest(),hashes

build=read(here/'build.json')
original=read(here.parent/'m02-55-69'/'build.json')
assert digest(here/'window.patch')==build['patch']
assert build['off']==original['off']
off=root/'off'
on=root/'on'
sources=[]
for folder,record in [(prior,build['off']),(private,original['on']),(off,build['off']),(on,build['on'])]:
    tree,files=inventory(folder/'coach')
    assert tree==record['source'] and len(files)==849+int(record['privateGround'])
    assert digest(folder/'runner/play.mjs')==record['launcher']
    assert digest(folder/'manifest.json')==record['web']
    assert len(read(folder/'manifest.json'))==record['files']==100
    assert all(files[name]==value for name,value in record['changedSource'].items())
    sources.append(files)
assert sources[0]==sources[2] and sources[1].keys()==sources[3].keys()
changes=sorted(k for k,h in sources[1].items() if h!=sources[3][k])
assert changes==['src/cartography/m02-dry-step.ts','src/cartography/m02-world-ride.ts']
assert digest(old/'release/off/manifest.json')==build['on']['off69']
for folder in [old/'release/off',prior,private,off,on]:
    run(['node',str(folder/'runner/play.mjs'),'--verify'],check=True,capture_output=True)
assert digest(root/'survey/result.json')==read(here/'survey.json')['rawSHA256']
assert digest(root/'drivers/planner.mjs')==digest(here/'planner.mjs')
assert digest(root/'drivers/survey.mjs')=='71e46678d2b1e9ca4f80077a76657415d9d7390950eebc54f2af9e5f640cd100'
# The 6 synthetic pre-existing keys are independent from the prefixed preview copy.
cp=old/'walk/checkpoint.local.json'
assert digest(cp)=='75f4e39cbb64866b81e22ff34154aeab76c15dbd0d30c55efa2662a8f6c3cbc8'
prefix='windstars.u01-g-m02-unified-copy-v2.'
prev={k:read(cp)[prefix+k] for k in ['windstars.save.2','wind-stars-v1']}
prev.update({'windstars.backup.pre2':'preserve-pre2','windstars.backup.import':'preserve-import',
             'windstars.u01-g-copy-v2.windstars.save.2':'preserve-u01','windstars.m02-through.windstars.save.2':'preserve-rail'})

def reconcile(name):
    folder=root/name
    small=read(here/(name+'.json'))
    assert digest(folder/'result.json')==small['raw']
    assert digest(root/'drivers'/(name+'.mjs'))==small['driver']
    assert digest(folder/'trace.local.json')==small['trace']
    copy=read(folder/'copy.local.json')
    assert {k:v for k,v in copy.items() if not k.startswith(prefix)}==prev
    r=read(folder/'result.json')
    trace=read(folder/'trace.local.json')
    assert r['stats']['source']==build['on']['source'] and r['steps']==small['steps']
    by_tick={t[0]:t for t in trace}
    assert len(by_tick)==len(trace) and trace[0][0]==7 and trace[-1][0]==r['steps']
    pauses=[]
    residual=0
    # Trace rows are written on normal rides. Transfers and walks have separate logs.
    for a,b in zip(trace,trace[1:]):
        n,s,v,error,rev,state,chunk=b
        assert n>a[0] and abs(v)<=3.1 and abs(s-a[1])<.052
        if state=='ride':assert error is not None and error<.00005
        else:assert state=='board' and n<44 and error is None
        residual=max(residual,abs(s-a[1]-v/60))
        if n>a[0]+1:
            assert a[1:3]==b[1:3] and v==0 and a[6]==chunk=='1,-3'
        if a[2]!=0 and v==0:pauses.append([n,round(s,9)])
    assert residual<1e-12
    e={q['name']:q for q in r['events']}
    stops=['north']+(['near56','lower'] if name=='legacy' else [])
    for label in stops:
        at=e['parked-'+label]
        assert [at['n']-12,round(at['s'],9)] in pauses
        for tick in range(at['n']-12,at['n']+1):
            q=by_tick[tick]
            assert q[1]==at['s'] and q[2]==q[3]==0 and q[5:] == ['ride','1,-3']
    actions=[q['n'] for q in r['frames']]
    walk=[q[0] for q in r['walking']]
    short=[q[0] for item in r.get('extra',[]) for q in item['rows']]
    assert sorted([*by_tick,*actions,*walk,*short])==list(range(7,r['steps']+1))
    return dict(solves=r['steps'],initial=6,ride=len(trace),transfer=len(actions),walk=len(walk),
                short=len(short),maxRideResidual=residual,rest=pauses,oldKeys=len(prev))
print(json.dumps(dict(launchers=5,changed=changes,cue=reconcile('cue'),legacy=reconcile('legacy')),indent=2))
