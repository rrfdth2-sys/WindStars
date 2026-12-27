# Read only the compiled R8-96 candidate. Insert identical observers plus a skip counter.
from prepare import *
import re
def prepare_after(base,local):
 fs=source(base)
 s=fs['tests/vertical-saves.mjs']
 assert sha(s)=='2b12b31b1ef8b77362a4a02845e93a0f2aabbbe3a62750cfb1a0165659bd70b6'
 xyz=s.decode().split('const placements = [')[1].split('];')[0]
 levels=[json.loads(a) for a in re.findall(r'\[([^\]]+)\]',xyz) for a in ['['+a+']']]
 assert len(levels)==6
 before=local/'on'
 target=local/'after'
 info=json.loads((before/'candidate.json').read_bytes());assert info['web']=='b252929618333940f5959359b52c120032d222bed532536868bef6b4a0bb58df'
 verify(before,info['web'])
 target.mkdir()
 for f in ['web','runtime']:shutil.copytree(before/f,target/f)
 probes=json.loads((H/'positions.json').read_bytes())
 names=['index-BAEQtID3.js','m02-unified-yard.local-CZMtE76a.js','sealed-cells-D7unyCtD.js']
 checks=['f7789e9aefad87884ca09f4aaa62cddca8cb8770997682a15600fa517ac6e933','3bbf3b9b6b7cdfcdbc6d2d24365555055267a0506020575361517283d4026756','c2248015646a12021e1a070e3b36cfde5b7e608d8797263931403501d29c5176']
 receipt=[]
 for k,(name,spec) in enumerate(zip(names,probes.values())):
  path=target/'web/assets'/name
  assert file(path)==checks[k]
  src=path.read_text();edits=[]
  for pos,t in spec['insertions']:
   if k==0:
    if pos>=1143817:pos+=28
    if t.startswith('const __g104'):
     assert t.count(',f1]')==1
     t=t.replace(',f1]',',a1]').replace(' on:false,',' reportLayers(){return '+json.dumps(levels)+'.map(([x,y,z,want])=>{const point=j.clone().set(x,y,z);return [want,A.layer(point),A.locate(point,0).layer]})},on:false,')
   if k==1 and pos==101132:
    # This build minifies the early return as condition || (write).
    assert src[101523:101525]==')}'
    edits.append([101523,',globalThis.__p104.cut("yardReadback")'])
    edits.append([101524,';if(globalThis.__p104.row&&!("yardReadback" in globalThis.__p104.row.ms))globalThis.__p104.cut("skipped");'])
   else:edits.append([pos,t])
  temp=src
  for pos,t in sorted(edits,reverse=True):temp=temp[:pos]+t+temp[pos:]
  path.write_text(temp)
  temp=path.read_text()
  for pos,t in sorted(edits):
   assert temp[pos:pos+len(t)]==t
   temp=temp[:pos]+temp[pos+len(t):]
  assert temp==src
  receipt.append(dict(name=name,insertions=len(edits),original=checks[k],reversed=True,observed=file(path)))
 digest=manifest(target/'web')
 put(target/'play.mjs',(before/'play.mjs').read_text().replace(info['web'],digest).encode())
 verify(target,digest)
 r=json.loads((local/'identity.json').read_bytes())
 r.update(after=digest,afterLauncher=file(target/'play.mjs'),afterProbes=receipt)
 save(local/'after-identity.json',r)
 print(digest)
if __name__=='__main__':prepare_after(*(Path(k).resolve() for k in sys.argv[1:]))
