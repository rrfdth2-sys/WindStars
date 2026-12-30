"""Allowlist only the test input, simulation samples and checked digests."""
from pathlib import Path
from replay import sha, tree, check, digest, MOBILE, MODEL, WEB, MAIN, GAME
import gzip, json, os, re, subprocess, sys

if not __debug__: raise RuntimeError('Run without -O')
os.umask(0o077)
T=Path(__file__).resolve().parent
ROOT=T.parents[1]
M,SRC,F,DEST=map(lambda x:Path(x).resolve(),sys.argv[1:])
C=M/'isolated'
DEST.mkdir(parents=True,exist_ok=True)
def load(f): return json.loads(f.read_bytes())
def safe(b):
    assert not re.search(rb'/workspace/|/home/|/tmp/|file://|PRIVATE KEY|Bearer |@',b)
def write(name,b):
    with (DEST/name).open('xb') as out: out.write(b)
def emit(name,v):
    b=(json.dumps(v,indent=2,ensure_ascii=False)+'\n').encode()
    safe(b)
    write(name,b)
prior=ROOT/'checks/c03-mirror-touch-20261230/lineage.json'
assert sha(prior.read_bytes())=='8f1ddf78d7af6342ad99335aa60f997b11599da3cfc169e491c4a15c959036f9'
receipt=load(prior)
a,b=check(SRC/'coach'),check(C/'coach')
assert a==check(M/'shipping/coach') and digest(a)==MOBILE==receipt['source']['MirrorK']['source']
assert sha(a['src/main.ts'])==MAIN and a['src/game.ts']==b['src/game.ts']
assert sorted(k for k in a if a[k]!=b[k])==['src/main.ts','tools/m04-69.mjs']
delta=load(C/'delta.json')
assert a['tools/m04-69.mjs'].replace(MAIN.encode(),sha(b['src/main.ts']).encode())==b['tools/m04-69.mjs']
assert delta['candidate']==digest(b) and delta['parent']==MOBILE
assert sha((ROOT/'forge/c03-mirror-nudge/nudge.patch').read_bytes())==delta['patch']
assert b'dodgeTap' not in b['src/main.ts']
assert digest(tree(F/'Four/coach'))==receipt['source']['FourD']['source']
assert (F/'Four/coach/src/main.ts').read_bytes().split(b'  const commands:')[1]==a['src/main.ts'].split(b'  const commands:')[1]
assert sha(a['src/character.ts'])==receipt['source']['MirrorK']['character']
assert digest(tree(C/'coach/src/animation'))==receipt['source']['MirrorK']['animation']
E=load(C/'web1/proof.json')
assert load(SRC/'web1/proof.json')['source']==MOBILE and load(SRC/'web1/proof.json')['manifest']==WEB
assert E['source']==digest(b) and not E['flagsAdded']
assert E['sourceDelta']==load(SRC/'web1/proof.json')['sourceDelta']
assert load(C/'web1/observed.json')['effective']==load(SRC/'web1/observed.json')['effective']
assert (SRC/'flags.json').read_bytes()==(C/'flags.json').read_bytes()
for k,manifest in ((SRC,WEB),(C,E['manifest'])):
    runner=k/'web1/runner'
    assert subprocess.check_output(['node','play.mjs','--verify'],cwd=runner,text=True).strip()=='OK 101 '+manifest
old=tree(SRC/'web1/runner/web')
new=tree(C/'web1/runner/web')
static=tree(F/'public')
assert len(new)==len(old)==101 and len(static)==70
assert static.items()<=old.items() and static.items()<=new.items()
assert digest(static)==receipt['assetsDigest'] and sha(new['liora.glb'])==MODEL
assert E['launcher']==sha((C/'web1/runner/play.mjs').read_bytes())
assert E['runtime']==receipt['runtime']
emit('lineage.json',dict(receiptCommit='cdbf71862b871d317a930a8564447bc178daccb5',
     priorLineageSHA256=sha(prior.read_bytes()),shipping=receipt['shippingCommit'],
     delivery=receipt['deliveryCommit'],baseWeb=WEB,patch=delta,controlledFiles=len(a),
     model=MODEL,bones=receipt['bones'],clips=receipt['clips'],triangles=receipt['faces'],
     animation=receipt['source']['MirrorK']['animation'],controls=sha(a['src/controls.ts']),
     baseCommandsToEndEqualFourD=True,game=GAME,assetsSHA256=digest(static),
     bytesDelta=sum(map(len,new.values()))-sum(map(len,old.values())),
     unchangedWeb=sum(new.get(k)==v for k,v in old.items()),
     build={k:E[k] for k in ('entries','source','sourceFiles','manifest','typecheck','effective','pins',
                             'storage','rejected','identicalAssets','launcher','runtime','verified')}))
hashes={}
for variant,base in [('shipping',M/'shipping'),('candidate',C)]:
    seq=[]
    for case in ('split','fine','gap','edges','reject','live','hit','detail'):
        raw=(base/case/'sample.json').read_bytes()
        safe(raw)
        r=json.loads(raw)
        assert set(r)=={'config','beforeArm','events','frames','rows','cases'} and case==r['config']['scenario']
        assert r['config']['source']==(MOBILE if variant=='shipping' else delta['candidate'])
        hashes[variant+'-'+case]=sha(raw)
        seq.append(raw)
    write(variant+'.jsonl.gz',gzip.compress(b''.join(seq),compresslevel=9,mtime=0))
status=(M/'render-status.log').read_bytes()
safe(status)
write('render-status.log',status)
if (M/'web-touch/record.json').exists():
    raw=(M/'web-touch/record.json').read_bytes()
    safe(raw)
    record=json.loads(raw)
    assert record['manifest']==E['manifest'] and record['driver']==sha((T/'touch.mjs').read_bytes())
    hashes['web']=sha(raw)
    write('web.json.gz',gzip.compress(raw,compresslevel=9,mtime=0))
emit('hashes.json',hashes)
