"""Publish only small test inputs, filtered measurements and version receipts."""
from pathlib import Path
import sys, os, json, re, gzip, subprocess
if not __debug__:raise RuntimeError("Use assertions")
os.umask(0o077)
T=Path(__file__).resolve().parent
ROOT=T.parents[1]
D=ROOT/'forge/c03-mirror-pair'
sys.path.insert(0,str(T.parent/'c03-mirror-nudge'))
from replay import check, sha, digest, tree, MOBILE, MAIN, WEB, GAME, MODEL
M,SRC,F,station,OUT=[Path(k).resolve() for k in sys.argv[1:]]
P=M/'isolated'
OUT.mkdir(parents=True,exist_ok=True)
def read(f):return json.loads(f.read_bytes())
def guard(raw):
    assert not re.search(rb'/workspace/|/home/|/tmp/|file://|PRIVATE KEY|Bearer |@',raw)
def write(k,b):
    with (OUT/k).open('xb') as f:f.write(b)
def emit(k,v):
    b=(json.dumps(v,indent=2,ensure_ascii=False)+'\n').encode()
    guard(b)
    write(k,b)

a,b=check(SRC/'coach'),check(P/'coach')
assert digest(a)==MOBILE and sha(a['src/main.ts'])==MAIN
assert digest(b)=='50897dcd62dc144f2762177c7328c0abec6b6f3885b46f9d9226c77717e34749'
delta=read(P/'delta.json')
assert digest(b)==delta['source'] and delta['parent']==MOBILE
assert sorted(k for k in a if a[k]!=b[k])==delta['changed']==['src/main.ts','tools/m04-69.mjs']
assert a['tools/m04-69.mjs'].replace(MAIN.encode(),sha(b['src/main.ts']).encode())==b['tools/m04-69.mjs']
for name in ['pair','drop-nudge','drop-dodge']:
    assert (P/(name+'.patch')).read_bytes()==(D/(name+'.patch')).read_bytes()
flags=read(SRC/'web1/observed.json')['effective']
assert flags==read(P/'web1/observed.json')['effective'] and len(flags)==57
assert (P/'flags.json').read_bytes()==(SRC/'flags.json').read_bytes()
old=read(SRC/'web1/proof.json')
build=read(P/'web1/proof.json')
assert old['source']==MOBILE and old['manifest']==WEB and old['sourceDelta']==build['sourceDelta']
assert build['source']==digest(b) and not build['flagsAdded']
for path,identity in [(SRC,WEB),(P,build['manifest'])]:
    out=subprocess.check_output(['node','play.mjs','--verify'],cwd=path/'web1/runner',text=True)
    assert out.strip()=='OK 101 '+identity
assets=tree(F/'public')
left,right=[tree(k/'web1/runner/web') for k in (SRC,P)]
assert len(assets)==70 and len(left)==len(right)==101 and assets.items()<=left.items() and assets.items()<=right.items()
assert sha(right['liora.glb'])==MODEL and GAME==sha(b['src/game.ts'])
assert build['launcher']==sha((P/'web1/runner/play.mjs').read_bytes())
assert a['src/main.ts'].split(b'    let dt = clamp((now - last)')[1]==b['src/main.ts'].split(b'    let dt = clamp((now - last)')[1]
ref=read(ROOT/'checks/c03-mirror-nudge-20261230/lineage.json')
assert ref['delivery']=='b1a71eb3829d8d108a887ed167ce4623c5388de8' and ref['patch']['parent']==MOBILE
assert ref['assetsSHA256']==digest(assets) and ref['animation']==digest(tree(P/'coach/src/animation'))
emit('lineage.json',dict(shipping=ref['shipping'],delivery=ref['delivery'],baseWeb=WEB,resolution=delta,
    sameAnimation=ref['animation'],model=MODEL,bones=ref['bones'],clips=ref['clips'],faces=ref['triangles'],
    game=GAME,physics=sha(b['src/physics.ts']),assets=digest(assets),sameFixedLoop=True,
    sameWeb=sum(left.get(k)==v for k,v in right.items()),
    webBytesDelta=sum(map(len,right.values()))-sum(map(len,left.values())),
    build={k:build[k] for k in ('source','manifest','launcher','runtime','effective','pins','entries','typecheck',
         'storage','rejected','identicalAssets','verified')}))

raws={}
def take(key,f):
    data=f.read_bytes()
    guard(data)
    assert data.endswith(b'\n') and len(data.splitlines())==1
    raws[key]=sha(data)
    return data
def archive(name,data):
    guard(data)
    write(name,gzip.compress(data,compresslevel=9,mtime=0))
def project(rows,columns):
    out=[[r[k] for k in columns] for r in rows]
    return sha(json.dumps(out,separators=(',',':')).encode())

runs=('short','cross','rapid','split','gap','hit')
archive('native.jsonl.gz',b''.join(take(k,P/k/'sample.json') for k in runs))
seat=take('station',P/'station/sample.json')
archive('station.json.gz',seat)
q=json.loads(seat)
files={name:sha((station/name).read_bytes()) for name in ('stick.jsonl','steps.jsonl')}
assert files=={'stick.jsonl':'6fd36f557137e7eda302acf9e45b83e18d128a3013f814c9ab6a8947f4af9869',
    'steps.jsonl':'638c4b3cddb893a0b1155b430e515b450db91d91ed1cd5779de11fe8ed638bd4'}
axes=T/'station-axes.json'
import itertools
with (station/'stick.jsonl').open() as f:
    assert [x[:4] for x in itertools.islice(map(json.loads,f),168)]==read(axes)
with (station/'steps.jsonl').open() as f:
    old=list(itertools.islice(map(json.loads,f),741))
assert all(i==x['n'] for i,x in enumerate(old,1))
fields=['p','busy','cap','mounted','ground','anim','hp','air']
segments=[]
for start,end,first in ((1,351,1),(686,741,370)):
    ref=project(old[start-1:end],fields)
    assert ref==project(q['rows'][first-1:first+end-start],fields)
    segments.append(dict(prior=[start,end],pair=[first,first+end-start],digest=ref))
failed=(M/'station-first/station.log').read_text().splitlines()
assert '77 !== 76' in failed
emit('station-proof.json',dict(sourceSHA256=files,axes=sha(axes.read_bytes()),fields=fields,segments=segments,
     failedAdapter=[x for x in failed if x.startswith(('meadow ','tide ','AssertionError','77 !== 76'))],
     recovery='Integer animation callback timestamps in station.mjs. No scheduler or game changes.'))
web=take('web',M/'web-touch/record.json')
assert json.loads(web)['manifest']==build['manifest']
archive('web.json.gz',web)
log=(M/'render-status.log').read_bytes()
guard(log)
assert log.endswith(b'Closed the test browser.\n')
write('render-status.log',log)
raws['render']=sha(log)
emit('hashes.json',raws)
print('Verified both 101-item launchers. Archived',len(raws),'input traces and checks.')
