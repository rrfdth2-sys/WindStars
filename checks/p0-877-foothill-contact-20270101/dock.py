"""Bind the unchanged guarded tangent request to the pinned S43 intertie selected by 877."""
from pathlib import Path
import difflib,hashlib,json,shutil,sys,os,subprocess
if not __debug__:raise SystemExit('assertions required')
def sha(b):return hashlib.sha256(b).hexdigest()
def digest(d):
 g=hashlib.sha256()
 for k,b in sorted(d.items()):g.update(k.encode()+b'\0'+b+b'\0')
 return g.hexdigest()
def tree(p):return {f.relative_to(p).as_posix():f.read_bytes()for k in p.iterdir()if k.name!='node_modules'for f in ([k]if k.is_file()else k.rglob('*'))if f.is_file()}
def pins(d):return json.loads(d['tools/m04-69.mjs'].split(b'const proof=')[1].split(b'\nfunction attachRidge')[0])['files']
def once(s,a,b):
 assert s.count(a)==1,a
 return s.replace(a,b)
def save(f,b):
 if f.exists():assert f.read_bytes()==b
 else:
  with f.open('xb')as stream:stream.write(b)
os.umask(0o077)
here=Path(__file__).resolve().parent
base,dest,out=[Path(x).resolve()for x in sys.argv[1:]]
assert not dest.exists() and not dest.is_relative_to(base)
src=base/'source/coach'
A=tree(src);B=A.copy();P=pins(A)
assert len(A)==877 and digest(A)=='94a55e144e25a955e7b8ee03349955dfe90514923c164a205b6e9fb9b6b83735'
assert len(P)==103 and all(sha(A[k])==v for k,v in P.items())
g='src/game.ts';p='src/physics.ts';m='src/cartography/m02-s43-install.ts';f='src/world/rail-footing.ts';key='tools/m04-69.mjs'
assert f not in A and m not in P
B[f]=(here/'live-footing.ts').read_bytes()
B[g]=once(A[g].decode(),'const moved = this.phys.move(p, v, this.time, command?.displacement);','''const walking = foot && !sprint && !special && !drive && !aerial && !water && !command &&
      !this.queue.length && this.hold < 0 && this.left <= 0 && stride > 0;
    const moved = this.phys.move(p, v, this.time, command?.displacement, walking);''').encode()
physics='import { railWalkRequest } from "./world/rail-footing";\n'+A[p].decode()
physics=once(physics,'traversalDelta?: { x: number; y: number; z: number },','''traversalDelta?: { x: number; y: number; z: number },
    walking = false,''')
physics=once(physics,'    let d = k.computedMovement();','''    let d = k.computedMovement();
    if (walking && !traversalDelta && !ferry && this.grounded && !this.support &&
        Math.hypot(d.x,d.y,d.z)<k.offset()) {
      const request=railWalkRequest(this.world,this.capsule,k,vel,step,d);
      if (request) {
        k.computeColliderMovement(this.capsule,request);
        d=k.computedMovement();
      }
    }''')
B[p]=physics.encode()
mount='import { bindRunningFaces } from "../world/rail-footing";\n'+A[m].decode()
mount=once(mount,' const stockHeads:R.Collider[]=[];', ' const stockHeads:R.Collider[]=[], walkingFaces:R.Collider[]=[];')
mount=once(mount,'     if(name==="west"&&p.y>.16', '''     if (p===railSteels[2] && ((name==="main" && side===1) || (name==="west" && side===-1)))
       walkingFaces.push(own);
     if(name==="west"&&p.y>.16''')
mount=once(mount,'   bind(p:RailProbe){probe=p;},','''   bind(p:RailProbe){probe=p;},
   bindWalking(read:()=>Driver|undefined){
     bindRunningFaces(walkingFaces,()=>{
       if(activePilot || pilotRevoked || native.stage!=="dock" || !storedStop.c.isValid() ||
          !storedStop.c.isEnabled() || storedStop.c.isSensor() || world.getCollider(endBuffer)!==storedStop.c)return;
       const v=read();
       if(!v || !v.body.isValid() || world.colliders.get(v.body.handle)!==v.body ||
          !v.body.isEnabled() || v.body.isSensor() || v.body.parent())return;
       return {turnout:observe(),cartM:v.s,v:v.v,arm:v.arm,occupied:native.carInSwitch(v.body)};
     });
   },''')
r='src/cartography/m02-world-ride.ts'
a='src/cartography/m02-s43-carrier.ts'
B[a]=once(A[a].decode(),'return {observe,nativeThrow,update,rows,pin:pinMesh.c,','return {observe,nativeThrow,update,rows,carInSwitch:occup,pin:pinMesh.c,').encode()
B[r]=once(A[r].decode(),'  let hostTick=0;', '''  let hostTick=0;
  // Read-only. An off-board turnout has no driver tick to consult yet.
  o.pinnedWalking?.bindWalking(()=>{
    if (busy() || turning || recall || scanning || stopping || fault || trial ||
        trip!=="off" || intent.sign() || intent.conflict() || !obstacle.isValid()) return;
    const v=vehicle.view();
    if (v.s!==v.prev || v.v!==0 || v.arm!=="brake" || v.blockedBy || v.reason==="QUERY_FAULT") return;
    const f=railFrame(vehicle.at(1)),rot=obstacle.rotation();
    if (!(f.p.clone().addScaledVector(f.u,.63).distanceTo(new V().copy(obstacle.translation()))<=.004 &&
          Math.abs(f.q.dot(new Q(rot.x,rot.y,rot.z,rot.w)))>.99999))return;
    return {s:v.s,v:v.v,arm:v.arm,body:obstacle};
  });''').encode()
B[r]=once(B[r].decode(),'turnout?:InstalledS43;liftRide?:LiftRide;', 'turnout?:InstalledS43;pinnedWalking?:Pick<InstalledS43,"bindWalking">;liftRide?:LiftRide;').encode()
j='src/cartography/m02-jade-mirror-entry.ts'
l='src/cartography/m02-loaded-field-preview.ts'
assert j not in P and l not in P
mirror=once(A[j].decode(),' s43Held:()=>boolean};',' pinnedWalking:NonNullable<Parameters<typeof mountWorldRail>[0]["pinnedWalking"]>;s43Held:()=>boolean};')
B[j]=once(mirror,'{...host,spec,pointDrive:drive,combined:true,','{...host,spec,pointDrive:drive,combined:true,pinnedWalking:p.pinnedWalking,').encode()
B[l]=once(A[l].decode(),'       const runtime=await intertie({closed:closedAsset,','       const runtime=await intertie({pinnedWalking:{bindWalking:turnout.bindWalking},closed:closedAsset,').encode()
B[m]=mount.encode()
cfg=A[key].decode()
for name in (g,p,a,r):cfg=once(cfg,P[name],sha(B[name]))
marker='    "src/physics.ts": "'
cfg=once(cfg,marker,''.join('    "' + name + '": "'+sha(B[name])+'",\n' for name in (f,m))+marker)
B[key]=cfg.encode()
assert len(B)==878 and len(pins(B))==105 and all(sha(B[k])==v for k,v in pins(B).items())
changes=sorted(k for k in B if A.get(k)!=B[k])
assert changes==sorted([g,p,m,a,r,f,key,j,l])
diff=''
for name in changes:
 diff+=''.join(difflib.unified_diff(A.get(name,b'').decode().splitlines(True),B[name].decode().splitlines(True),fromfile='a/'+name if name in A else '/dev/null',tofile='b/'+name))
out.mkdir(exist_ok=True)
save(out/'dock.patch',diff.encode())
dest.mkdir();shutil.copytree(base/'source',dest/'source',symlinks=True)
target=dest/'source/coach'
assert tree(target)==A and (target/'node_modules').resolve()==(src/'node_modules').resolve()
def apply(*args,repeat=False):
 q=subprocess.run(['git','apply','--no-index','--whitespace=error',*args,str(out/'dock.patch')],capture_output=True,cwd=target)
 assert (q.returncode==0)!=repeat,q.stderr
apply('--check');apply();assert tree(target)==B
apply('--check',repeat=True)
apply('--reverse','--check');apply('--reverse');assert tree(target)==A
apply();assert tree(target)==B and tree(src)==A
s=dict(stock=digest(A),candidate=digest(B),files=[len(A),len(B)],locked=[len(P),len(pins(B))],
       changed={k:[sha(A[k])if k in A else None,sha(B[k])] for k in changes},patch=sha(diff.encode()),
       reversed=digest(A),duplicateRejected=True,unchanged=len(A)-8)
save(out/'dock-source.json',(json.dumps(s,indent=1)+'\n').encode())
print('delta',s['candidate'],s['patch'])
