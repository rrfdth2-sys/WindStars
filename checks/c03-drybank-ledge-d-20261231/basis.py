"""Recheck prior on-disk evidence and the D-only diff. No player, renderer or gameplay."""
from pathlib import Path
import sys,hashlib,json,math,gzip,base64,collections
assert __debug__
prior,fresh,stock,trial,cloud=[Path(x).resolve()for x in sys.argv[1:]]
def sha(b):return hashlib.sha256(b).hexdigest()
def pack(p):return gzip.decompress(base64.b64decode(p.read_bytes().strip(),validate=True))
def load(p):return json.loads(p.read_bytes())
def digest(v):
 h=hashlib.sha256()
 for k,b in sorted(v.items()):h.update(k.encode()+b'\0'+b+b'\0')
 return h.hexdigest()
def inventory(p):
 return {f.relative_to(p).as_posix():f.read_bytes() for k in p.iterdir()if k.name!='node_modules'for f in ([k]if k.is_file()else k.rglob('*'))if f.is_file()}
def manifest(v):
 return sha(json.dumps([dict(name=k,bytes=len(b),sha256=sha(b))for k,b in sorted(v.items())],separators=(',',':'),ensure_ascii=False).encode())
def movement(rows,i,j):
 f={r[1]:r for r in rows if r[0]=='frame'}
 assert all(r[7] and r[2]==r[3]=='idle'for r in [f[t]for t in range(i,j+1)])
 return [i,j,round(math.dist(f[i][8:11:2],f[j][8:11:2]),6),round(f[j][9]-f[i][9],6),
         round(max(f[t-1][9]-f[t][9]for t in range(i+1,j+1)),6)]
pin=prior/'SHA256SUMS'
assert sha(pin.read_bytes())=='60956e7ca9dd8b1d4222c6fc9be4ebf22d40fe54ee9489ed52c3eac285b5091a'
for line in pin.read_text().splitlines():
 sig,name=line.split('  ',1)
 assert sha((prior/name).read_bytes())==sig
assert len(pin.read_text().splitlines())==31
src=inventory(stock/'coach');test=inventory(trial/'coach');parent=inventory(cloud/'brook/coach')
build=load(fresh/'build.json')
assert src.keys()==test.keys()==parent.keys() and len(src)==876
assert digest(parent)==build['cloud'] and digest(src)==build['base'] and digest(test)==build['source']
assert [k for k in src if src[k]!=test[k]]==['src/cartography/props.ts']
assert [k for k in src if src[k]!=parent[k]]==['src/perf-travel.ts']
assert test['src/perf-travel.ts']==src['src/perf-travel.ts']
pinned=json.loads(src['tools/m04-69.mjs'].split(b'const proof=')[1].split(b'\nfunction attachRidge')[0])['files']
assert len(pinned)==102 and all(sha(test[k])==v for k,v in pinned.items())
locks=['src/game.ts','src/character.ts','src/physics.ts']
assert all(k in pinned for k in locks)
keys=locks+['src/main.ts','src/controls.ts','src/animation/ground.ts','src/animation/motion.ts','src/cartography/world.json','src/perf-travel.ts','package-lock.json']
assert all(src[k]==test[k]for k in keys)
app=stock/'CloudBrook-Private';d=trial/'CloudBrook-Private';assets=inventory(cloud/'public')
assert len(assets)==70 and manifest(assets)==build['assetDigest']
for k,folder in [('A',app),('D',d)]:
 web=inventory(folder/'web')
 assert len(web)==101 and manifest(web)==build['web'+k]and assets.items()<=web.items()
 assert sha((folder/'play.mjs').read_bytes())==build['launcher'+k]
 assert manifest(inventory(folder/'runtime'))==build['runtime']
assert inventory(app/'runtime')==inventory(d/'runtime')
assert (stock/'flags.json').read_bytes()==(trial/'flags.json').read_bytes()
report=dict(prior='d68acd7b9765813b485b30948a6749c22c82d9a3',priorVerified=31,stock=digest(src),D=digest(test),DOnly=build['DOnly'],
 identical=875,pins=102,frozen={k:sha(src[k])for k in keys},assets=len(assets),runtime=len(inventory(app/'runtime')),runs={})
allEvents=[]
for name,path,ix in [('A',prior/'native-A.jsonl.gz.b64',(84,164)),('C',prior/'native-C.jsonl.gz.b64',(127,164)),
 ('C_no_input',prior/'neutral.jsonl.gz.b64',(127,300)),('D',fresh/'early.jsonl.gz.b64',(127,300))]:
 raw=pack(path);rows=list(map(json.loads,raw.splitlines()))
 ev=[v[1:7] for v in rows if v[0]=='event']
 allEvents.append(ev[:9])
 assert all(r[0]<=30 or r[0]>=ix[1]for r in ev)
 f={v[1]:v for v in rows if v[0]=='frame'}
 report['runs'][name]=dict(hash=sha(raw),rows=len(f),common=movement(rows,127,164),window=movement(rows,*ix),
  jumpAt30=f[30][2:4],next=f[31][2:4],land=next(v for v in f if v>30 and f[v][2]=='land'))
assert all(x==allEvents[0]for x in allEvents)
report['inputs']=allEvents[0]
print(json.dumps(report,ensure_ascii=False,indent=1))
