"""Export only the authorized Web telemetry, UI input records and original PNGs. Never export Profile."""
from hashlib import sha256
from pathlib import Path
import gzip, json, sys, struct
if not __debug__: raise RuntimeError("Use python3 without -O")
source, target = map(Path,sys.argv[1:3])
limit = int(sys.argv[3]) if len(sys.argv)>3 else None
def h(data): return sha256(data).hexdigest()
def check(data):
    for k in [b'/workspace/',b'/home/',b'file://',b'localStorage',b'windstars.save.',b'windstars.backup.',b'Cookie:',b'Authorization:',b'-----BEGIN']:
        assert k not in data, k
def save(k,b):
    dest=target/k
    if dest.exists() and dest.read_bytes()==b: return
    if dest.exists() and k not in ('run.json','changes.jsonl','index.json'): raise ValueError('changed block '+k)
    dest.write_bytes(b)
def j(x): return json.dumps(x,ensure_ascii=False,indent=2).encode()+b'\n'
r=json.loads((source/'web.json').read_bytes())
assert r['lane'] in ('positive','estop','leave') and r['lane']==target.name
raw=(source/'frames.jsonl').read_bytes().splitlines(keepends=True)
if limit:
    assert len(raw)>=limit and r['observedFrames']>=limit
    raw=raw[:limit]
else:
    assert r['status']=='CAPTURED' and len(raw)==r['observedFrames']
assert all(line.endswith(b'\n') for line in raw)
rows=[json.loads(x) for x in raw]
if not limit: assert r['last']==rows[-1]
assert all(q['frame']==rows[0]['frame']+i for i,q in enumerate(rows))
target.mkdir(exist_ok=True)
last=rows[-1]['n']
r['images']={k:x for k,x in r['images'].items() if x['post']<=last}
r['touches']=[x for x in r['touches'] if x[0]<=last]
r['events']=[x for x in r['events'] if x['n']<=last]
r['boxes']={k:v for k,v in r['boxes'].items() if any(x[2]==k for x in r['touches'])}
if limit:
    r.update(observedFrames=len(rows),last=rows[-1],status='PREFIX')
    for k in ('end','progress','errorCount','unchanged','stop'):r.pop(k,None)
for k,x in r['images'].items():
    assert k in ('ready','depart','points','west','low','rising','upper','approach','high','seated','settled','hold','halt')
    b=(source/(k+'.png')).read_bytes()
    assert b[:8]==b'\x89PNG\r\n\x1a\n' and struct.unpack('>II',b[16:24])==(844,390)
    assert h(b)==x['sha256'] and len(b)==x['bytes']
    save(k+'.png',b)
check(j(r));save('run.json',j(r))
index=dict(rawSHA256=h(b''.join(raw)),bytes=sum(map(len,raw)),frames=len(rows),blocks=[])
for i in range(0,len(rows),180):
    chunk=b''.join(raw[i:i+180]);check(chunk)
    packed=gzip.compress(chunk,compresslevel=6,mtime=0)
    assert gzip.decompress(packed)==chunk
    name='frames-%03d.jsonl.gz'%(i//180+1)
    save(name,packed)
    index['blocks'].append(dict(name=name,sha256=h(packed),raw=h(chunk),count=len(raw[i:i+180]),first=rows[i]['n'],last=rows[min(i+179,len(rows)-1)]['n']))
state=None
witness=[]
for q,b in zip(rows,raw):
    l=q['lift'] or {}; z=q['switch']; c=q['tide']
    t=[q[x] for x in ('phase','call','board','exit','foot','capsule','busy','canBoard','station')]+[q['text'].split('，剩 ')[0]]+[c[x] for x in ('block','calling','fault')]+[z['selected'],z['stage'],z['real']]
    t+=[l.get(x)for x in ('phase','side','gate','pins','closed','clamped','free','custody','rider','permit','emptyGrant','boltsClear','deckFit')]
    if t!=state or q is rows[-1]: witness.append(b);state=t
save('changes.jsonl',b''.join(witness))
index.update(changes=len(witness),changesSHA256=h(b''.join(witness)),runSHA256=h(j(r)))
save('index.json',j(index))
print(r['lane'],r['status'],len(rows),last,index['rawSHA256'],len(witness))
