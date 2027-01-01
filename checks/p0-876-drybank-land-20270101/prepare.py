"""Pinned, off-by-default source diff. No product files are written."""
from pathlib import Path
import sys,hashlib,difflib,json,io,zipfile,os
if not __debug__:raise RuntimeError("assertions required")
here=Path(__file__).resolve().parent
stock=json.loads((here.parent/'p0-876-drybank-board-hud-20270101/stock.json').read_bytes())
sha=lambda b:hashlib.sha256(b).hexdigest()
def load(archive):
    with archive.open('rb')as r:assert hashlib.file_digest(r,'sha256').hexdigest()==stock['stockZip']
    z=zipfile.ZipFile(archive)
    top='WindStars-K876-DryBank-Private-20261231/'
    source=zipfile.ZipFile(io.BytesIO(z.read(top+'Recovery/DryBank-Inputs.zip')))
    keys=sorted(k[16:]for k in source.namelist()if k.startswith('candidate/coach/'))
    assert len(keys)==len(set(keys))==876
    src=lambda p:source.read('candidate/coach/'+p)
    def tree(seq):
        h=hashlib.sha256()
        for k in keys:h.update(k.encode()+b'\0'+(seq if k=='src/land.ts' else src(k))+b'\0')
        return h.hexdigest()
    a=src('src/land.ts')
    assert sha(a)=='f8a98615b28009610fc03a70e105aae80eb41cbf70577022dd59fc798ade3914'
    assert tree(a)==stock['source']
    return z,top,keys,src,tree
def build(a):
    s=a.decode()
    helper=(here/'window.ts').read_text()
    assert helper.endswith('\n') and 'tileHeight' not in s
    def one(old,new):
        nonlocal s
        assert s.count(old)==1 and new not in s,old
        s=s.replace(old,new)
    p=s.index('function baked(')
    q=s.index('// Same metre vertices',p)
    original=s[p:q]
    assert original.count('height(')==6
    changed=original.replace('noise?:number)', 'noise?:number, sample=height)').replace('height(', 'sample(')
    one(original,changed)
    head='export function terrain(scene: T.Scene, withRock=true) {\n  const tiles: T.LOD[] = [];'
    one(head,helper+'\n'+head+'\n  const bank = new Float64Array(57 * 57);')
    one('      const g = new T.PlaneGeometry(52, 52, 52, 52)','      const sample = tileHeight(bank, i * 52, j * 52);\n      const g = new T.PlaneGeometry(52, 52, 52, 52)')
    one('          y = height(x, z);','          y = sample(x, z);')
    one('        const c = baked(x,z,y);','        const c = baked(x,z,y,undefined,sample);')
    b=s.encode()
    diff=''.join(difflib.unified_diff(a.decode().splitlines(True),s.splitlines(True),'a/src/land.ts','b/src/land.ts',n=1)).encode()
    return b,diff
def inspect(archive):
    z,top,keys,src,tree=load(archive)
    a=src('src/land.ts')
    b,delta=build(a)
    result=dict(archive=stock['stockZip'],source=stock['source'],web=stock['web'],count=len(keys),target='src/land.ts',
        before=sha(a),candidate=sha(b),after=tree(b),window=sha((here/'window.ts').read_bytes()),patch=sha(delta),
        patchBytes=len(delta),enabledByDefault=False,deliveryWritten=False)
    return delta,result
if __name__=='__main__':
    os.umask(0o077)
    patch=here/'terrain.patch'
    data,record=inspect(Path(sys.argv[1]))
    if sys.argv[2:]==['--emit']:
        with patch.open('xb')as f:f.write(data)
    else:assert not sys.argv[2:]
    assert patch.read_bytes()==data
    print(json.dumps(record,indent=1))
