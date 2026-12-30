"""Create an isolated, reversible overlay. Never writes a deployable source or Web asset."""
from pathlib import Path
import os,sys,json,hashlib,difflib,subprocess
assert __debug__
os.umask(0o077)
base,work=map(lambda x:Path(x).resolve(),sys.argv[1:])
here=Path(__file__).resolve().parent
assert base!=work and base not in work.parents
sha=lambda x:hashlib.sha256(x).hexdigest()
def read(p,pin):
 b=p.read_bytes();assert sha(b)==pin,p.name
 return b.decode()
profile=json.loads(read(work/'profile.json','32c19dcd610f7b61062e780717db3e3b0b08b5803878c880a294e9c946aa028b'))
window=json.loads(read(work/'window.json','38a2e71ad963eb2f87b0a140dc6edf1c139e4c74af7687f0681365986ede790f'))
assert sha((work/'area/index.json').read_bytes())==window['pin'] and window['epoch']==profile['epoch']
addition=(here/'archive.ts').read_text()
assert window['pin'] in addition and window['epoch'] in addition
def once(s,x,y):
 assert s.count(x)==1,x
 return s.replace(x,y)
n,m='src/nature.ts','src/main.ts'
orig={k:read(base/k,profile['inputs'][k])for k in (n,m)}
assert sha((base/'src/scatter-trial.ts').read_bytes())==profile['inputs']['src/scatter-trial.ts']
s=orig[n]
# Keep the original tile function registered for all runtime refresh/rollback.
selector="""  const bank13=archiveFor(scene);
  function make13(a:number,b:number,key:string,q:number){
    const d=q===2&&trial?bank13?.current?.take(key):undefined;
    return d&&trial?restore13(a,b,scene,material,trial,d):tile(a,b);
  }
"""
s=once(s,'  const crag =',selector+'  const crag =')
s=once(s,'tiles.set(key, tile(a, b))','tiles.set(key, make13(a,b,key,q))')
s=once(s,'    crag?.(x,z,q,y,zoom);','    try{\n    crag?.(x,z,q,y,zoom);')
s=once(s,'        tiles.delete(k);\n      }','        tiles.delete(k);\n      }\n    }finally{bank13?.finish();}')
assert orig[n].split('  function tile(')[1].split('  const crag =')[0]==s.split('  function tile(')[1].split('  const bank13=')[0]
s+='\n'+addition
t=once(orig[m],'import { meadow, blockers }','import { meadow, blockers, archiveFor }')
t=once(t,'  const grass = meadow(scene),','  const archive13=archiveFor(scene);\n  const grass = meadow(scene),')
t=once(t,'  function jump(spot:',"""  if(archive13){
    dialog.addEventListener("close",()=>archive13.close());
    document.addEventListener("visibilitychange",()=>{if(document.hidden)archive13.cancel();});
    window.addEventListener("pagehide",()=>archive13.cancel());
  }
  function jump(spot:""")
t=once(t,'    function draw(layer: Layer) {','    function draw(layer: Layer) {\n      if(mode!=="travel"||layer!=="L-1"||quality!==2)archive13?.cancel();')
target='        b.onclick = () => jump({name:marker.title,x:marker.at.x,y:marker.at.y,z:marker.at.z,layer});'
t=once(t,target,target+"""
        if(archive13 && mode==="travel" && layer==="L-1" && quality===2 && marker.id==="windstars.base.strata.crystal"){
          archive13.begin();
          const original=b.onclick;
          b.onclick=function(e){
            archive13.current?.select();
            let committed=false;
            try{original.call(this,e);committed=!dialog.open;}
            finally{if(!committed)archive13.cancel();}
          };
        }""")
t=once(t,'    quality = select("quality").selectedIndex;','    archive13?.cancel();\n    quality = select("quality").selectedIndex;')
assert orig[m].split('  function jump(spot:')[1].split('  function travel(')[0]==t.split('  function jump(spot:')[1].split('  function travel(')[0]
assert orig[m].split('  function render(now: number)')[1]==t.split('  function render(now: number)')[1]
changed={n:s,m:t}
(work/'src').mkdir(exist_ok=True)
patch=work/'local.patch'
delta=[]
for k in orig:
 f=work/k
 assert not f.is_symlink()
 f.write_text(orig[k])
 delta.extend(difflib.unified_diff(orig[k].splitlines(True),changed[k].splitlines(True),'a/'+k,'b/'+k,n=1))
patch.write_text(''.join(delta))
def apply(*args):
 return subprocess.run(['git','apply','--no-index',*args,str(patch)],cwd=work,capture_output=True).returncode
assert apply('--check')==apply()==0 and apply('--check')!=0
assert all((work/k).read_text()==changed[k]for k in orig)
assert apply('--reverse')==0 and all((work/k).read_text()==orig[k]for k in orig)
assert apply()==0 and all((work/k).read_text()==changed[k]for k in orig)
meta=dict(original={k:sha(v.encode()) for k,v in orig.items()},candidate={k:sha(v.encode())for k,v in changed.items()},
          reversible=True,duplicateRejected=True,patch=sha(patch.read_bytes()),epoch=profile['epoch'],pin=window['pin'])
(work/'patch.json').write_text(json.dumps(meta,indent=2)+'\n')
print('Private apply, duplicate rejection, reverse, reapply passed',meta['candidate'])
