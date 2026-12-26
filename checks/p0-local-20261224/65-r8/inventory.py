"""Recompute the per-file inventories. Do not copy assets or full source into this folder."""
import hashlib,json,re,sys
from pathlib import Path
assert __debug__ and len(sys.argv)==5,'python3 inventory.py WORK62 WORK61R WORK65 OUT'
a,b,c,target=map(Path,sys.argv[1:])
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
    assert len(set(names.values()))==len(names)==meta['graph']
    out={}
    for k in [*names,'index.html']:
        text=data[k]
        for name,bare in names.items():
            text=text.replace(Path(name).name.encode(),Path(bare).name.encode())
        out[names.get(k,k)]=(data[k],text,k)
    return data,out,json.loads((d/'web-coach.receipt.json').read_bytes())['source']
raw,x,world=inventory(a,'6f2223615d19f01edcb743856b0f5e839c0a575d4c82ff1b991b9e7346570707')
_,y,_=inventory(b,'e80cf126f4fd41af935e9f488ead40f6c829f030dd77b74e895079ce259c251c')
new,z,source=inventory(c,'d310977ee054925ca7608f2a5bbb91c2ad0ceac30c3ae60be991dc331221b406')
assert source==world
fixed=lambda data:{k:v for k,v in data.items() if not k.startswith('assets/') and k!='index.html'}
assert fixed(raw)==fixed(new) and len(fixed(raw))==70
assert {k:v for k,v in raw.items() if k.endswith('.css')}=={k:v for k,v in new.items() if k.endswith('.css')}
assert set(z)-set(x)=={'assets/p0-warm59.js'} and not set(x)-set(z)
assert z['assets/p0-warm59.js'][0]==y['assets/p0-warm59.js'][0]
assert z['assets/dock-sweep.js'][0]==x['assets/dock-sweep.js'][0]
modified=[k for k in sorted(x) if x[k][1]!=z[k][1]]
assert modified==['assets/index.js']
assert len(z['assets/index.js'][0])-len(x['assets/index.js'][0])==350
assert z['assets/index.js'][1].count(b'.queueSurface59(')==1
assert b'.queueSurface59(' not in x['assets/index.js'][1]
m=json.loads((c/'source.manifest.json').read_bytes())
digest=hashlib.sha256()
for k,h in sorted(m.items()):
    value=(c/'coach'/k).read_bytes()
    assert sha(value)==h
    digest.update(k.encode()+b'\0'+value+b'\0')
assert digest.hexdigest()=='e7e760101cc69290c3f646a91bc1e2a87b6508b70a48a72b2c2396f2835f9e3d' and len(m)==848
result={'inputCount':len(m),'sourceSHA':digest.hexdigest(),'web62':len(raw),'web65':len(new),
 'sameWorldReceiptSource':True,'staticByteIdentical':len(fixed(raw)),'rawFilesIdentical':sum(new.get(k)==v for k,v in raw.items()),
 'normalization':'Replace only exact emitted JS basenames with their module basenames. Exclude the new module.',
 'identicalAfterFileNameMap':len(x)-len(modified),'differentAfterFileNameMap':modified,
 'entryGrowthBytes':350,'readinessBytes':len(z['assets/p0-warm59.js'][0]),
 'commonModules':[{'name':k,'identicalBytes':x[k][0]==z[k][0],'mapped62':sha(x[k][1]),'mapped65':sha(z[k][1])} for k in sorted(x)]}
with target.open('x') as f:json.dump(result,f,indent=2); f.write('\n')
print({k:v for k,v in result.items() if k!='commonModules'})
