"""Build and reverse the Q-only delta against a clean 437291b private Mirror K tree."""
from pathlib import Path
import os, sys, json, subprocess, difflib
if not __debug__: raise RuntimeError("assertions required")
os.umask(0o077)
T = Path(__file__).resolve().parent
sys.path.insert(0, str(T.parent/'c03-mirror-nudge'))
from replay import sha, sub, MOBILE, source, check, tree, digest
assert sha((T.parent/'c03-mirror-nudge/replay.py').read_bytes()) == 'e63b6592927d577c9fdcd7e6dcd3dddfe124495f9781a1ccb44e4c6d48f8594b'
src, out = (Path(p).resolve() for p in sys.argv[1:3])
source(src, out)
coach = out/'coach'
a = check(coach)
b = a.copy()
main, game, pins = 'src/main.ts', 'src/game.ts', 'tools/m04-69.mjs'
s = a[main].decode()
s = sub(s, '  let stickId=-1,heading=0,directed=false;', '''  let stickId=-1,heading=0,directed=false;
  // Only a fresh ground Q can carry a released touch direction into the next step.
  let driveTap:{request:Adventure["queue"][number];button:number;x:number;z:number;aim:T.Vector3}|undefined;''')
s = sub(s,'  function releaseControls(){\n    keys.clear();','  function releaseControls(){\n    keys.clear();\n    driveTap=undefined;')
s = sub(s,'''      if(code==="attack")attackEdge(e.pointerId,"down");
      else game.press(code);
    };''','''      if(code==="attack")attackEdge(e.pointerId,"down");
      else if(code==="Q" && e.pointerType==="touch" && stickId>=0 && !game.queue.length &&
          game.courtSkills && !game.airButton && !game.canThrust && game.hold<0 &&
          phys.grounded && !phys.support && !game.fly && !game.glide && !game.swim && !game.climb &&
          (game.left<=0 || /^(start|turn|brake)$/.test(game.action)) && stickX*stickX+stickY*stickY>.03){
        game.press(code);
        const request=game.queue[0];
        if(request?.code==="drive"){
          const h=directed?followHeading(heading,yaw,step):yaw;
          const x=stickX,z=stickY;
          const aim=new V(x*cos(h)+z*sin(h),0,x*sin(h)-z*cos(h)).clampLength(0,1);
          driveTap={request,button:e.pointerId,x,z,aim};
        }
      }else game.press(code);
    };
    if(code==="Q")b.onpointerup=b.onpointercancel=b.onlostpointercapture=e=>{
      if(driveTap?.button!==e.pointerId)return;
      if(e.type==="pointerup")driveTap.button=-1;
      else driveTap=undefined;
    };''')
s = sub(s,'    stickId=e.pointerId;', '    driveTap=undefined;\n    stickId=e.pointerId;')
s = sub(s,'    stickX=x*k;stickY=-y*k;','''    stickX=x*k;stickY=-y*k;
    if(driveTap && (stickX*stickX+stickY*stickY<=.03 || stickX*driveTap.x+stickY*driveTap.z<=0))driveTap=undefined;''')
s = sub(s,'    if(e.pointerId===stickId)centerStick();','''    if(e.pointerId!==stickId)return;
    if(e.type!=="pointerup" || e.pointerType!=="touch")driveTap=undefined;
    centerStick();''')
s = sub(s,'  function simulate(dt: number) {','''  function simulate(dt: number) {
    const tap=driveTap;
    driveTap=undefined;''')
s = sub(s,'    if(!transported)game.tick(dir, run, up || pad.up || !!key("Space"), heading);','''    if(!transported)game.tick(dir, run, up || pad.up || !!key("Space"), heading,
      tap && stickId<0 && !directed ? tap : undefined);''')
b[main] = s.encode()
g = sub(a[game].decode(), '  tick(dir: T.Vector3, run: boolean, up: boolean, yaw: number) {',
        '''  tick(dir: T.Vector3, run: boolean, up: boolean, yaw: number,
       releasedDrive?: {request:Adventure["queue"][number];aim:T.Vector3}) {''')
g = sub(g,'    const request = this.queue[0];','''    const request = this.queue[0];
    // Check identity after hit processing. Never feed this fallback to locomotion or later requests.
    const actionDir=request?.code==="drive" && releasedDrive?.request===request ? releasedDrive.aim : dir;''')
b[game] = sub(g,'this.handle(request.code,dir,request.level)','this.handle(request.code,actionDir,request.level)').encode()
for k in (main, game):
    b[pins] = sub(b[pins].decode(), sha(a[k]), sha(b[k])).encode()
keys = (main, game, pins)
assert {k for k in a if a[k]!=b[k]} == set(keys)
patch = out/'q.patch'
patch.write_text(''.join(''.join(difflib.unified_diff(a[k].decode().splitlines(True),b[k].decode().splitlines(True),
                 fromfile='a/'+k,tofile='b/'+k,n=2)) for k in keys))
if len(sys.argv)>3: assert patch.read_bytes()==Path(sys.argv[3]).read_bytes()
def apply(*args,ok=True):
    done = subprocess.run(['git','apply','--no-index','--whitespace=error',*args,patch],cwd=coach,capture_output=True)
    assert (done.returncode==0)==ok,done.stderr[:100]
def validate():
    files = tree(coach)
    proof = json.loads(files[pins].split(b'const proof=')[1].split(b'\nfunction attachRidge')[0])['files']
    assert files==b and len(files)==861 and len(proof)==87 and all(sha(files[k])==h for k,h in proof.items())
apply('--check')
apply()
validate()
apply('--check',ok=False)
apply('--reverse')
assert check(coach)==check(src/'coach')==a and digest(a)==MOBILE
apply()
validate()
info = dict(shipping='437291b92faa19561ae6b32c5e95fe442f11acd1',receipt='b1a71eb3829d8d108a887ed167ce4623c5388de8',
            source=digest(a), candidate=digest(b), files=len(a), checkedPins=87, patch=sha(patch.read_bytes()),
            steps=['check','apply','reject duplicate','reverse to all original bytes','reapply and verify'],
            changed={k:[sha(a[k]),sha(b[k])] for k in keys},
            unchanged={k:sha(a[k]) for k in ['src/physics.ts','src/controls.ts','src/animation/swordAssist.ts','src/animation/beats.ts']})
(out/'lineage.json').write_text(json.dumps(info,indent=2)+'\n')
print(info['candidate'], info['changed'][game][1])
