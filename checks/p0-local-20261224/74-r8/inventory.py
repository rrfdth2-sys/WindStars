"""Read the two private creation surveys, never copy a vertex or world asset."""
import sys,json,hashlib,re,collections
from pathlib import Path
assert __debug__ and len(sys.argv)==5, 'inventory.py BASE69 FINAL74 SCAN_A SCAN_B'
base,on,scan_a,scan_b=map(Path,sys.argv[1:])
def digest(x):return hashlib.sha256(x).hexdigest()
def read(p):return json.loads(p.read_bytes())
def sha(seq):return digest(json.dumps(seq,sort_keys=True,separators=(',',':')).encode())
def tree(d):
    m=read(d/'source.manifest.json')
    h=hashlib.sha256()
    for k in sorted(m):
        b=(d/'coach'/k).read_bytes()
        assert digest(b)==m[k]
        h.update(k.encode()+b'\0'+b+b'\0')
    assert h.hexdigest()==read(d/'web-coach.json')['source'] and len(m)==849
    return m
a,b=tree(base),tree(on)
changed=[k for k in sorted(a) if a[k]!=b[k]]
assert changed==['src/cartography/m02-return-shared-mesh.ts','src/cartography/m02-return-unified-closed.ts']
def web(d):
    files=read(d/'web.manifest.json')
    assert digest((d/'web.manifest.json').read_bytes())==read(d/'web-coach.json')['manifest']['sha256']
    data={r['name']:(d/'web-coach'/r['name']).read_bytes() for r in files}
    assert all(digest(data[r['name']])==r['sha256'] for r in files) and len(data)==100
    fixed={k:digest(v) for k,v in data.items() if not k.startswith('assets/') and k!='index.html' or k.endswith('.css')}
    names={k:re.sub(r'-[\w-]{8}\.js$','.js',k) for k in data if k.startswith('assets/') and k.endswith('.js')}
    assert len(names)==len(set(names.values()))==28
    code={}
    for k in [*names,'index.html']:
        v=data[k]
        for orig,new in names.items():v=v.replace(Path(orig).name.encode(),Path(new).name.encode())
        code[names.get(k,k)]=digest(v)
    return fixed,code
fixed,x=web(base);same,y=web(on)
assert fixed==same and set(x)==set(y)
def owner(r):
    stack=r['owner']
    s=stack[1] if len(stack)>1 else stack[0] if stack else 'unknown'
    if '/studio/' in s:s='studio/'+s.split('/studio/')[-1]
    s=s.split(':')[0];assert not re.search(r'/tmp/|/workspace|^/',s)
    return s
def category(r):
    if r['body']!='standalone':return r['body']
    k=owner(r)
    if 'm02-return-unified-closed' in k:return 'return'
    if 'physics.ts' in r['owner'][0] and (r['kind']=='HeightField' or 'physics.ts:133:' in r['owner'][0]):return 'streamed terrain and blockers'
    if any(t in k for t in ['scenery','rustic','rural','caverns','valley','water/','timber']):return 'scenery and structures'
    if any(t in k for t in ['lift','s43','transfer','loaded','cartography','rail']):return 'rail and infrastructure'
    return 'other static'
def rows(c):return sorted([list(k)+[n] for k,n in c.items()])
def profile(d):
    r=read(d/'private.json');g=r['geometry'];assert r['state']=='PASS_DASH'
    other=[x for x in g if not x['forge']]
    assert len(g)==r['initialCount']==len(other)+7784
    assert r['bootstrap']['active']==106 and r['guards']['guard']['vehicles']==5
    def hist(f):return rows(collections.Counter(f(c) for c in other))
    distinct=[]
    for c in g:
        if c['forge'] or category(c)!='return':
            distinct.append(sha({k:v for k,v in c.items() if k!='owner'}))
    road=[x for x in other if category(x)=='return']
    assert all(c['kind']=='TriMesh' and c['body']=='standalone' and c['enabled'] and not c['sensor'] and c['bounds'] for c in road)
    return dict(total=len(g),nonForge=len(other),forge=7784,active=r['bootstrap']['active'],bodies=r['guards']['guard']['bodies'],
        categories=hist(lambda x:(category(x),)),shapes=hist(lambda x:(x['body'],x['kind'])),
        byCaller=hist(lambda x:(owner(x),x['body'],x['kind'])),indexed=r['solver']['indexed'],maskedFirst=r['solver']['masked'],
        nativeReturn=len(road),returnTri=sum(x['tri'] for x in road),nonForgeTri=sum(x.get('tri',0) for x in other),
        returnBoundsDigest=sha(sorted(x['bounds'] for x in road)),unrelatedDescriptorDigest=sha(sorted(distinct)))
u,v=profile(scan_a),profile(scan_b)
assert u['unrelatedDescriptorDigest']==v['unrelatedDescriptorDigest']
assert u['total']-v['total']==u['nativeReturn']-v['nativeReturn']==2840
assert u['returnTri']==v['returnTri']==79908 and u['nonForgeTri']==v['nonForgeTri']
print(json.dumps(dict(base='f9ce431b961a466cb44cfa655973a391966fcc55',changed=changed,identicalSources=847,
    identicalFixedAndCSS=len(fixed),identicalFixedAndCSSDigest=sha(fixed),
    normalizedScriptChanges=[k for k in sorted(x) if x[k]!=y[k]],A=u,B=v),indent=1))
