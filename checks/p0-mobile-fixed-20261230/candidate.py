"""Volatile module overlay. Build the source-only diff without touching the reference."""
from pathlib import Path
import sys,json,hashlib,difflib
here=Path(__file__).resolve().parent
pins={'src/world/p0-owner53.ts':'614fa9200eac1ff20fc188c63bd803672563548c047377bc88e773bec3e95f81',
'studio/forge/p0-playable-guarded.ts':'e1ec48e3ac1f2f34811368d5a5fc350fedc4fb02d0e678f1328e93a57ddf1a1e'}
def once(s,a,b):
 assert s.count(a)==1,a[:72]
 return s.replace(a,b)
def modules(root,enabled):
 data={}
 for f,h in pins.items():
  raw=(root/f).read_bytes()
  assert hashlib.sha256(raw).hexdigest()==h
  data[f]=raw.decode()
 if enabled:
  for f,a,b in json.loads((here/'changes.json').read_text()):data[f]=once(data[f],a,b)
 return data
def install(root,host,enabled):
 data=modules(root,enabled)
 if enabled:host=once(host,'const flags={','const flags={"VITE_WS_PRIVATE_P0_MOTION_ADDRESSES":"1",')
 for k,v in data.items():
  if k.startswith('studio/'):
   v=once(v,' const keys:string[]=[];for(let i=lo[0];', ' globalThis.p0Metric.newKeys(n);const keys:string[]=[];for(let i=lo[0];')
   if enabled:
    v=once(v,'return old.keys;', '{globalThis.p0Metric.reuseKeys(old.keys.length);return old.keys;}')
   v=once(v,'if(!ks)return false;for(const k of ks)','if(!ks)return false;globalThis.p0Metric.checked(ks.length);for(const k of ks)')
  else:
   v=once(v,'    const plan=planner.planFrame({complete:!fault,expected,actors:rows,geometryEpoch:epochByWorld.get(w)});', '''    const frame={complete:!fault,expected,actors:rows,geometryEpoch:epochByWorld.get(w)};
    const t0=performance.now();
    const plan=planner.planFrame(frame);
    globalThis.p0Metric.plan(performance.now()-t0,frame,plan,bounded,registry,owned,solverDomain53);''')
  data[k]=v
 plug='const staged='+json.dumps(data)+';\nconst observe={name:"profile",enforce:"pre",transform(code,id){const key=id.split("/coach/").at(-1);if(Object.hasOwn(staged,key))return {code:staged[key],map:null}}};\n'
 host=once(host,'const flags={',plug+'const flags={')
 return once(host,'plugins:[{name:"m04-a-read-only-host"','plugins:[observe,{name:"m04-a-read-only-host"')
if __name__=='__main__':
 root=Path(sys.argv[1]);a,b=modules(root,False),modules(root,True)
 for k in a:sys.stdout.writelines(difflib.unified_diff(a[k].splitlines(True),b[k].splitlines(True),'a/'+k,'b/'+k))
