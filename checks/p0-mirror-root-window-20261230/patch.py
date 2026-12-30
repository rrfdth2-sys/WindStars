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
window=json.loads((work/'window.json').read_bytes())
assert sha((work/'area/window.wsrc').read_bytes())==window['pin'] and window['profile']==profile['epoch']
addition=(here/'window.ts').read_text()
assert all(window[k]in addition for k in ('epoch','profile','pin'))
assert all(s not in addition for s in ('node:','readSync(','XMLHttpRequest','require(','fetchSync('))
def once(s,x,y):
 assert s.count(x)==1,x
 return s.replace(x,y)
n,m='src/nature.ts','src/main.ts'
orig={k:read(base/k,profile['inputs'][k])for k in (n,m)}
assert sha((base/'src/scatter-trial.ts').read_bytes())==profile['inputs']['src/scatter-trial.ts']
s=orig[n]
origTile=s[s.index('  function tile('):s.index('  const crag =')]
start=origTile.index('        z = (b + rand()) * 10,')
end=origTile.index('      if((import.meta.env.DEV || __WS_PRIVATE_CREEK__))groups?.root',start)
old=origTile[start:end]
logic="""        z = (b + rand()) * 10;
      const branch=(data14.flags[i>>2] >> ((i&3)*2))&3;
      if(branch===0)continue;
      rand(); // threshold
      if(branch===1)continue;
      const y=data14.y[ordinal14++];
"""
signature='  function tile(a: number, b: number) {'
replacement='  function compact14(a:number,b:number,data14:{flags:Uint8Array,y:Float64Array}){\n    let ordinal14=0;'
alt=once(once(origTile,old,logic),signature,replacement)
assert alt.replace(logic,old).replace(replacement,signature)==origTile and alt.endswith(origTile[end:])
proof={k:sha(v.encode())for k,v in dict(tile=origTile,replace=old,compact=alt,vertexAndMeshSuffix=origTile[end:]).items()}
assert all(window['proof'][k]==v for k,v in proof.items())
selector="""  const bank15=archiveFor(scene);
  function make15(a:number,b:number,key:string,t?:Trip15){
    const data=t?.take(key);
    return data?compact14(a,b,data):tile(a,b);
  }
"""
s=once(s,'  const crag =',alt+selector+'  const crag =')
s=once(s,'tiles.set(key, tile(a, b))','tiles.set(key, trip15?make15(a,b,key,trip15):tile(a,b))')
s=once(s,'    crag?.(x,z,q,y,zoom);','    const trip15=bank15?.enter(x,z,q);\n    try{\n    crag?.(x,z,q,y,zoom);')
s=once(s,'        tiles.delete(k);\n      }','        tiles.delete(k);\n      }\n    }finally{if(trip15)bank15!.finish(trip15);}')
assert origTile in s and s.count('trialScatter(scene,"meadow",10,tiles,tile)')==1
g0=s.index('        g.setDrawRange(');g1=s.index('trial!.adjust(g);',g0)+len('trial!.adjust(g);')
proof['prefixRange']=sha(s[g0:g1].encode())
assert proof['prefixRange']==window['proof']['prefixRange']
s+='\n'+addition
t=once(orig[m],'import { meadow, blockers }','import { meadow, blockers, archiveFor }')
t=once(t,'  const grass = meadow(scene),','  const archive15=archiveFor(scene);\n  const grass = meadow(scene),')
t=once(t,'  function jump(spot:',"""  if(archive15){
    dialog.addEventListener("close",()=>{if(!dialog.open)archive15.close();});
    document.addEventListener("visibilitychange",()=>{if(document.hidden)archive15.cancel();});
    window.addEventListener("pagehide",()=>archive15.cancel());
  }
  function jump(spot:""")
t=once(t,'    function draw(layer: Layer) {','    function draw(layer: Layer) {\n      if(archive15?.current?.selected)archive15.cancel("reopened");\n      if(mode!=="travel"||layer!=="L-1"||quality!==2)archive15?.cancel();')
target='        b.onclick = () => jump({name:marker.title,x:marker.at.x,y:marker.at.y,z:marker.at.z,layer});'
t=once(t,target,target+"""
        if(archive15 && mode==="travel" && layer==="L-1" && quality===2 && marker.id==="windstars.base.strata.crystal"){
          archive15.begin();
          const trip=archive15.current;
          const original=b.onclick;
          b.onclick=function(e){
            if(trip && trip===archive15.current)trip.select();
            let committed=false;
            try{original.call(this,e);committed=!dialog.open;}
            finally{if(!committed && trip===archive15.current)archive15.cancel("rejected");}
          };
        }""")
t=once(t,'    quality = select("quality").selectedIndex;','    archive15?.cancel();\n    quality = select("quality").selectedIndex;')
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
          reversible=True,duplicateRejected=True,patch=sha(patch.read_bytes()),epoch=window['epoch'],profile=profile['epoch'],proof=proof,pin=window['pin'])
(work/'patch.json').write_text(json.dumps(meta,indent=2)+'\n')
print('Private apply, duplicate rejection, reverse, reapply passed',meta['candidate'])
