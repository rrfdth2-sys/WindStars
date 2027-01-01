"""Offline readback. Does not build, execute the launcher, touch saves or use network."""
import hashlib,json,sys
from pathlib import Path
if not __debug__:raise SystemExit("assertions required")
root=Path(__file__).resolve().parent
def j(name):return json.loads((root/(name+'.json')).read_bytes())
def h(b):return hashlib.sha256(b).hexdigest()
base='e1974c08bdba785d4a2599d4f8e4ab5016b7f95a7024aced96cec6887e9bc947'
final='b06fcf9bc53447fcaf01e2b109c134edaf46a5cea001865d553abab5fb2828e8'
web='e32b700037198003cfcbdd93078a0b149457bb42fcc4c488432261a9d7c3463a'
seed,build,app,origin=[j(k)for k in ('seed-build','build','launcher','provenance')]
search,cached=[j(k+'-proof')for k in ('seal','check')]
a,b=[j(k+'-target')for k in ('seal','check')]
assert a['base']==b['base']==base==origin['base']
assert a['actualSource']==a['seed']==b['seed']==seed['source']
assert b['actualSource']==a['expectedFinal']==b['expectedFinal']==origin['candidate']==app['source']==build['source']==final
assert b['web']==build['manifest']==app['web']==web
assert a['web']==seed['manifest']!=web
assert app['index']==build['index'] and app['art']==build['identicalAssets']==origin['visualAssetFiles']==70
assert origin['originalUnchanged']==873 and origin['otherSeedFilesIdentical']==877
assert origin['directPerApp']==app['directFiles']==121 and app['runtime']==origin['runtimeCount']==17
assert origin['sameFiles']['desktop-save.mjs']==app['port'] and app['profile']==origin['profile']
assert origin['sameFiles']['web/'+app['css']]==build['cssSHA']==seed['cssSHA']
assert set(origin['changed'])==build['changes'].keys()==seed['changes'].keys()
assert [p for p in build['changes']if seed['changes'][p]!=build['changes'][p]]==['src/exploration/fixed-mounts.mjs']
for f in seed,build:
    assert f['sourceFiles']==878 and f['flagsAdded']==[] and f['pins']==102 and f['effective']==57
    assert f['typecheck']and f['direct']and f['rollbackProof']and f['entries']==app['webFiles']==101
    assert f['storage']==30 and f['rejected']==6 and f['chunks']==f['reachable']==29
    assert f['verified'][-1]=='OK 101 '+f['manifest']
assert a['patch']==b['patch']==origin['patch']=='15052ff9ad58e314ca4fb6628d8ede21fae2fb8f6de307d38d541b7a9627fd8e'
assert a['table']==b['table']==origin['seal']=='3eb7f15b3daccda7187c7293a1b2129aa7be9e7d3fd8cf1d8bb035fe3ae763e3'
assert search['entry']==a['entry']==seed['indexSHA']
assert cached['entry']==b['entry']==build['indexSHA']
assert search['tests']==cached['tests']==['matrix','position','side','order','definition','missing','tamper','engine']
assert search['counts']==cached['counts']==[1,21] and search['sites']==cached['sites']
p,q=search['proof'],cached['proof']
assert (p['probe'],p['hit'],q['probe'],q['hit'])==(268,False,0,True)
assert {k for k in p if p[k]!=q[k]}=={'probe','hit','queryValidationMs'} and p.keys()==q.keys()
assert p['bytes']==4316556 and p['blank']=='mine-room' and len(p['boards'])==5 and p['seal']==a['table']
assert p['poses']=='2477d7756328827744b51067dba5359f5e5a9dbb85d2957e75dbd0fdb4934a8f'
x,y,z=[j(k)for k in ('control','guide','bad-seal')]
assert x['source']==base and x['entry']=='aa03347e807bd4dd7d4693b4d4e5ecfd74b9edc222cfdc4761737c16d09d550c'
assert y['source']==z['source']==final and y['entry']==z['entry']==build['indexSHA']
assert x['boards']==y['boards']==z['boards'] and len({m['pixels']for m in x['boards']})==5
assert [r['id']for r in x['boards']]==[r['id']for r in p['boards']]
assert [r['probes']for r in (x,y,z)]==[268,0,268]
assert all(r['pre']==r['post']==[1,21] for r in (x,y,z))
assert z['threadUs']==z['wallMs']==None
if len(sys.argv)>1:
    d=Path(sys.argv[1])
    assert h((d/'mounts.table').read_bytes())==a['table'] and h((d/'guide.patch').read_bytes())==a['patch']
    assert h((d/'guide-seed.patch').read_bytes())=='cd89b068e4d68874455d90ecfad138fa72623b01b307cc06ea71f44f74facc9c'
    data=json.loads((d/'mounts.table').read_bytes())
    assert data['key']==p['key'] and len(data['rows'])==6
    assert h(json.dumps(data['rows'],separators=(',',':')).encode())==p['poses']
    assert [i for i,t in data['rows'] if t is None]==['mine-room']
print(json.dumps(dict(status='PASS desktop source, isolated constructor and fallback only',
    target=final,web=web,seal=origin['seal'],patch=origin['patch'],sixMounts=p['poses'],
    sampledBytes=p['bytes'],blank=p['blank'],matchingRealCanvas2D=5,
    guardsRejected=cached['tests'],searches=[r['probes']for r in (x,y,z)],
    CPUmsOneEach=[sum(r['threadUs'].values())/1000 for r in (x,y)],
    wallMsOneEach=[r['wallMs'] for r in (x,y)],
    runtimeSearchInPresentedFrame='NOT INSTRUMENTED',device='NOT RUN'),indent=1))
