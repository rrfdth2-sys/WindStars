"""Recompute the per-file inventories. Do not copy assets or full source into this folder."""
import hashlib,json,re,sys
from pathlib import Path
assert __debug__ and len(sys.argv)==4,'python3 inventory.py WORK65 WORK71 OUT'
a,b,target=map(Path,sys.argv[1:])
def sha(x):return hashlib.sha256(x).hexdigest()
def inventory(d,expected):
    web=d/'web-coach'
    data={p.relative_to(web).as_posix():p.read_bytes() for p in web.rglob('*') if p.is_file()}
    rows=[{'name':k,'bytes':len(data[k]),'sha256':sha(data[k])} for k in sorted(data)]
    manifest=json.dumps(rows,separators=(',',':'),ensure_ascii=False).encode()
    assert (d/'web.manifest.json').read_bytes()==manifest and sha(manifest)==expected
    meta=json.loads((d/'web-coach.json').read_bytes())
    assert meta['manifest']['sha256']==expected and meta['manifest']['files']==len(data)
    assert meta['receipt']==sha((d/'web-coach.receipt.json').read_bytes())
    names={k:re.sub(r'-[\w-]{8}\.js$','.js',k) for k in data if k.startswith('assets/') and k.endswith('.js')}
    assert len(set(names.values()))==len(names)==meta['graph']+int(d==b)
    out={}
    for k in [*names,'index.html']:
        text=data[k]
        for name,bare in names.items():
            text=text.replace(Path(name).name.encode(),Path(bare).name.encode())
        out[names.get(k,k)]=(data[k],text,k)
    return data,out,json.loads((d/'web-coach.receipt.json').read_bytes())['source']
raw,x,world=inventory(a,'d310977ee054925ca7608f2a5bbb91c2ad0ceac30c3ae60be991dc331221b406')
new,y,source=inventory(b,'d221ee78ed3483e9cba980346d959f4461156b84961cd6ee19b84c8335daceec')
assert source==world and set(y)-set(x)=={'assets/grid71.worker.js'} and set(x)<=set(y)
fixed=lambda data:{k:v for k,v in data.items() if not k.startswith('assets/') and k!='index.html'}
assert fixed(raw)==fixed(new) and len(fixed(raw))==70
assert {k:v for k,v in raw.items() if k.endswith('.css')}=={k:v for k,v in new.items() if k.endswith('.css')}
modified=[k for k in sorted(x) if x[k][1]!=y[k][1]]
assert modified==['assets/p0-owner53.js','assets/sealed-cells.js']
def tree(root):
 m=json.loads((root/'source.manifest.json').read_bytes())
 digest=hashlib.sha256()
 for k,h in sorted(m.items()):
    value=(root/'coach'/k).read_bytes()
    assert sha(value)==h
    digest.update(k.encode()+b'\0'+value+b'\0')
 return m,digest.hexdigest()
m0,t0=tree(a)
m1,t1=tree(b)
assert t0=='e7e760101cc69290c3f646a91bc1e2a87b6508b70a48a72b2c2396f2835f9e3d'
assert t1=='47df79c25f425658053f3ead3c4a69aac9dbc2b1fa4a3073314c726875bf5f85'
assert len(m0)==848 and set(m0)<set(m1) and len(m1)==850
changed=[k for k in sorted(m1) if m0.get(k)!=m1[k]]
assert changed==["src/world/p0-owner53.ts", "src/world/sealed-cells.ts", "studio/forge/grid71.ts", "studio/forge/grid71.worker.ts", "studio/forge/p0-playable-guarded.ts"]
assert all((a/'coach'/k).samefile(b/'coach'/k)==(k not in changed) for k in m0)
assert b'new Worker' in y['assets/p0-owner53.js'][0]
assert b'grid71.worker' in y['assets/p0-owner53.js'][0]
result={'readOnlyLinks':len(m0)-3,'worker':sha(y['assets/grid71.worker.js'][0]),'inputCount':len(m0),'tree65':t0,'tree71':t1,'changed':changed,'sameWorldReceiptSource':True,
 'staticByteIdentical':len(fixed(raw)),'cssIdentical':True,'rawFilesIdentical':sum(new.get(k)==v for k,v in raw.items()),
 'normalization':'Only exact emitted JavaScript basenames replaced with matching module basenames.',
 'identicalAfterFileNameMap':len(x)-len(modified),'differentAfterFileNameMap':modified,
 'sameSources':{k:m0[k] for k in ['src/main.ts','src/physics.ts','src/game.ts','src/character.ts','src/controls.ts','src/cartography/m02-s43-carrier.ts','src/cartography/m02-transfer-travel.ts']},
 'commonModules':[{'name':k,'identicalBytes':x[k][0]==y[k][0],'mapped65':sha(x[k][1]),'mapped71':sha(y[k][1])} for k in sorted(x)]}
with target.open('x') as f:json.dump(result,f,indent=2); f.write('\n')
print({k:v for k,v in result.items() if k not in ('commonModules','sameSources')})
