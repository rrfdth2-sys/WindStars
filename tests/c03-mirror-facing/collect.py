"""Check the authorized private build, export only test records, and match the unedited Web frames."""
from pathlib import Path
import json, gzip, sys, os, subprocess, re
if not __debug__:raise RuntimeError('Run without -O')
os.umask(0o077)
T=Path(__file__).resolve().parent
ROOT=T.parents[1]
sys.path.insert(0,str(T.parent/'c03-mirror-nudge'))
from replay import sha, digest, check, tree, span, MODEL, MOBILE, GAME
M,SRC,PAIR,F,C=[Path(x).resolve() for x in sys.argv[1:]]
os.environ['M']=str(M)
import web
C.mkdir(parents=True,exist_ok=True)
def read(path):return json.loads(path.read_bytes())
def guard(data):
    assert not re.search(rb'(/workspace/|/home/|/tmp/|file://|@|PRIVATE KEY|Bearer )',data)
def put(k,b):
    with (C/k).open('xb') as f:f.write(b)
def emit(k,d):
    raw=(json.dumps(d,indent=2)+'\n').encode()
    guard(raw)
    put(k,raw)
A=M/'base'
B=M/'isolated'
a,b=check(A/'coach'),check(B/'coach')
assert digest(check(SRC/'coach'))==MOBILE and check(PAIR/'coach')==a
info=read(B/'delta.json')
assert digest(a)==info['parent'] and digest(b)==info['source']
assert sorted(k for k in a if a[k]!=b[k])==info['changed']==['src/main.ts','tools/m04-69.mjs']
assert sha((ROOT/'forge/c03-mirror-facing/facing.patch').read_bytes())==info['patch']
assert a['tools/m04-69.mjs'].replace(info['before'].encode(),info['after'].encode())==b['tools/m04-69.mjs']
def part(files,start,end):
    return span(files['src/main.ts'].decode(),start,end)
for start,end in [('    let dt = clamp((now - last)','    let region = area(p.x'),('  function follow(', '  function render(')]:
    assert part(a,start,end)==part(b,start,end)
assert sha(b['src/game.ts'])==GAME
before,after=read(PAIR/'web1/proof.json'),read(B/'web1/proof.json')
assert before['source']==info['parent'] and after['source']==info['source']
assert before['sourceDelta']==after['sourceDelta'] and not after['flagsAdded']
assert read(PAIR/'web1/observed.json')['effective']==read(B/'web1/observed.json')['effective']
assert (A/'flags.json').read_bytes()==(B/'flags.json').read_bytes()==(SRC/'flags.json').read_bytes()
for root,ref in [(PAIR,before),(B,after)]:
    out=subprocess.check_output(['node','play.mjs','--verify'],cwd=root/'web1/runner',text=True)
    assert out.strip()=='OK 101 '+ref['manifest']
x,y,assets=tree(PAIR/'web1/runner/web'),tree(B/'web1/runner/web'),tree(F/'public')
assert len(x)==len(y)==101 and len(assets)==70 and assets.items()<=x.items() and assets.items()<=y.items()
assert sha(y['liora.glb'])==MODEL
rawModel=subprocess.check_output(['node',T/'model.mjs',B/'coach',B/'web1/runner/web/liora.glb'])
assert rawModel==(ROOT/'checks/c03-mirror-facing-20261230/model.json').read_bytes()
prior=read(ROOT/'checks/c03-mirror-pair-20261230/lineage.json')
assert prior['assets']==digest(assets) and prior['sameAnimation']==digest(tree(B/'coach/src/animation'))
assert prior['model']==MODEL and prior['physics']==sha(b['src/physics.ts'])
assert prior['build']['manifest']==before['manifest']
emit('lineage.json',dict(patch=info,originalCommit=prior['shipping'],originalReceipt=prior['delivery'],
    model=MODEL,faces=prior['faces'],animation=prior['sameAnimation'],assets=prior['assets'],
    physics=prior['physics'],character=sha(b['src/character.ts']),game=GAME,controller=sha(b['src/controls.ts']),
    rig=sha(b['tools/rig.mjs']),fixedAndFollowUnchanged=True,baselineWeb=before['manifest'],
    sameWeb=sum(x.get(k)==v for k,v in y.items()),bytesDelta=sum(map(len,y.values()))-sum(map(len,x.values())),
    built={k:after[k] for k in ('source','effective','pins','typecheck','storage','rejected','identicalAssets',
             'manifest','runtime','launcher','entries','verified')}))
hashes={}
for label,path in [('pair',A/'foot/sample.json'),('facing',B/'foot/sample.json'),('station',B/'station/sample.json')]:
    raw=path.read_bytes()
    guard(raw)
    hashes[label]=sha(raw)
    put(label+'.json.gz',gzip.compress(raw,mtime=0))
log=(M/'render-status.log').read_bytes()
guard(log)
hashes['render']=sha(log)
put('render-status.log',log)
if b'Closed the test browser.' in log:
    path=M/'web-touch'
    raw=(path/'record.json').read_bytes()
    guard(raw)
    record=json.loads(raw)
    assert sha(web.prepare()[1])==record['driver'] and record['manifest']==after['manifest']
    hashes['web']=sha(raw)
    put('web.json.gz',gzip.compress(raw,mtime=0))
    for k,data in record.get('pictures',{}).items():
        assert k in ('dodge','idle')
        blob=(path/(k+'.png')).read_bytes()
        assert sha(blob)==data['sha256'] and blob[:8]==b'\x89PNG\r\n\x1a\n'
        hashes[k]=sha(blob)
        put(k+'.png',blob)
else:
    assert b'HOLD' in log
emit('hashes.json',hashes)
print('Verified original and two 101-file entries. Exported',list(hashes))
