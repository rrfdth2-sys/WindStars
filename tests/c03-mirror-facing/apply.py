"""Build a removable C03 display adjustment on an independently verified e417e2e copy."""
import sys, json, os, subprocess, difflib
from pathlib import Path
if not __debug__:raise RuntimeError("Assertions required")
os.umask(0o077)
T=Path(__file__).resolve().parent
ROOT=T.parents[1]
sys.path.insert(0,str(T.parent/'c03-mirror-nudge'))
from replay import check, source, digest, sha, sub, MOBILE
pair='50897dcd62dc144f2762177c7328c0abec6b6f3885b46f9d9226c77717e34749'
first=ROOT/'forge/c03-mirror-pair/pair.patch'
assert sha(first.read_bytes())=='5d2ec0f0fe9ce2d70cb9da776d47e72bdf7ceee1a20917a5bf25ba7de16f9915'
base,out=map(lambda s:Path(s).resolve(),sys.argv[1:3])
source(base,out)
p=out/'coach'
def apply(f,*opts,ok=True):
    a=subprocess.run(['git','apply','--no-index','--whitespace=error',*opts,f],cwd=p,capture_output=True)
    assert (a.returncode==0)==ok,a.stderr[:120]
apply(first)
old=check(p)
assert digest(old)==pair
entry='src/main.ts'
pin='tools/m04-69.mjs'
s=old[entry].decode()
s=sub(s,'    p:game.p.toArray(),grounded:phys.grounded,age:game.motion.age,courtSkills:game.courtSkills,',
        '''    p:game.p.toArray(),grounded:phys.grounded,age:game.motion.age,courtSkills:game.courtSkills,
    modelYaw:hero.root.rotation.y,controlYaw:game.yaw,''')
s=sub(s,'  const held: Partial<Record<"jump" | "run", number>> = {};','''  // Visual only. Match up to three normal steering steps, then blend out in recovery.
  let dodgeTurn=0;
  function modelYaw(){
    if(!dodgeTurn || game.anim!=="dodge" || rail?.busy())return game.yaw;
    const turns=Math.min(3,1+game.motion.age/step);
    return game.yaw+dodgeTurn*(1-.79**turns)*T.MathUtils.smoothstep(game.left,0,.2);
  }
  const held: Partial<Record<"jump" | "run", number>> = {};''')
s=sub(s,'    keys.clear();\n    dodgeTap=undefined;', '    keys.clear();\n    dodgeTap=undefined;\n    dodgeTurn=0;')
s=sub(s,'''    const look=tap && stickId<0 && !directed && tap.request===game.queue[0] ? tap.angle : heading;
    if(!transported)game.tick(dir, run, up || pad.up || !!key("Space"), look);''',
'''    const released=tap && stickId<0 && !directed && tap.request===game.queue[0] ? tap : undefined;
    if(!transported)game.tick(dir, run, up || pad.up || !!key("Space"), released?.angle ?? heading);
    if(transported || directed || stickId>=0 || game.anim!=="dodge")dodgeTurn=0;
    else if(released && Math.abs(released.x)>Math.abs(released.y) && game.motion.age===0 &&
        phys.grounded && !phys.support && !game.climb && hypot(game.v.x,game.v.z)>.15){
      const a=Math.atan2(-game.v.x,-game.v.z)-game.yaw;
      dodgeTurn=clamp(Math.atan2(sin(a),cos(a)),-Math.PI/2,Math.PI/2);
    }''')
s=sub(s,'    hero.root.rotation.y = game.yaw;','    hero.root.rotation.y = modelYaw();')
new=old.copy()
new[entry]=s.encode()
new[pin]=old[pin].replace(sha(old[entry]).encode(),sha(new[entry]).encode())
assert sorted(k for k in new if old[k]!=new[k])==[entry,pin]
patch=out/'facing.patch'
patch.write_text(''.join(''.join(difflib.unified_diff(old[k].decode().splitlines(keepends=True),
    new[k].decode().splitlines(keepends=True),fromfile='a/'+k,tofile='b/'+k,n=2)) for k in (entry,pin)))
if len(sys.argv)==4:assert Path(sys.argv[3]).read_bytes()==patch.read_bytes()
apply(patch,'--check')
apply(patch)
assert check(p)==new
apply(patch,'--check',ok=False)
apply(patch,'--reverse')
assert check(p)==old
apply(first,'--reverse')
assert digest(check(p))==MOBILE and check(p)==check(base/'coach')
apply(first)
apply(patch)
assert check(p)==new
info=dict(pairCommit='e417e2e298539c78d870186a54143f01e964be64',shipping=MOBILE,parent=pair,source=digest(new),
  before=sha(old[entry]),after=sha(new[entry]),patch=sha(patch.read_bytes()),changed=[entry,pin],
  duplicateRejected=True,reversedAndReapplied=True,files=len(old),pins=87)
(out/'delta.json').write_text(json.dumps(info,indent=2)+'\n')
print(info)
