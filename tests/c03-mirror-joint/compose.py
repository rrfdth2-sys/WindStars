"""Compose one reversible Mirror K patch from the three pinned evidence commits."""
from pathlib import Path
import difflib, json, os, subprocess, sys
if not __debug__: raise RuntimeError("assertions required")
os.umask(0o077)
T=Path(__file__).resolve().parent
ROOT=T.parents[1]
sys.path.insert(0,str(T.parent/'c03-mirror-nudge'))
from replay import source, tree, digest, sha, sub, span, MOBILE
assert sha((T.parent/'c03-mirror-nudge/replay.py').read_bytes())=='e63b6592927d577c9fdcd7e6dcd3dddfe124495f9781a1ccb44e4c6d48f8594b'
base,out=(Path(x).resolve() for x in sys.argv[1:3])
source(base,out)
coach=out/'coach'
main,game,pin='src/main.ts','src/game.ts','tools/m04-69.mjs'
refs={
    'pair':('e417e2e298539c78d870186a54143f01e964be64','pair/pair.patch',
            '5d2ec0f0fe9ce2d70cb9da776d47e72bdf7ceee1a20917a5bf25ba7de16f9915',
            '50897dcd62dc144f2762177c7328c0abec6b6f3885b46f9d9226c77717e34749'),
    'face':('ba728a654a172a0c2c15115c61b28642613644b4','facing/facing.patch',
            'f4a54615d987c47dabcb1fa9cbe7d8bcd8115e587dab93d758c2b2f68e4a3d09',
            '8b7396bb30e449b3fdefc0d3b15ec060dfff3b54a83808c0c7313fdd9ae982b5'),
    'q':('62e1ebdea6c5658a0cf27707de6947680fc47e37','q/q.patch',
         '4822c1c5a8797ab358451f0933872e7914cd0e85ff37a5386779c39779f132bd',
         '86ae3cff35b6c26a4f16b5cb49ae979581ffa5125e37f29e6c56f4ada0594ec1')}
patches={k:ROOT/('forge/c03-mirror-'+v[1]) for k,v in refs.items()}
for k,f in patches.items(): assert sha(f.read_bytes())==refs[k][2]
def apply(f,*args,ok=True):
    cmd=['git','apply','--no-index','--whitespace=error',*args,f]
    r=subprocess.run(cmd,cwd=coach,capture_output=True)
    assert (r.returncode==0)==ok,r.stderr[:160]
    if not ok: assert b'patch does not apply' in r.stderr
def proof(d):
    pins=json.loads(d[pin].split(b'const proof=')[1].split(b'\nfunction attachRidge')[0])['files']
    assert len(d)==861 and len(pins)==87 and all(sha(d[k])==h for k,h in pins.items())
    return pins
def snapshot(k):
    d=tree(coach)
    assert digest(d)==(MOBILE if k=='base' else refs[k][3])
    proof(d)
    return d
a=snapshot('base')
apply(patches['q'])
q=snapshot('q')
apply(patches['pair'],'--check',ok=False)
apply(patches['q'],'--reverse')
assert snapshot('base')==a
apply(patches['pair'])
pair=snapshot('pair')
apply(patches['q'],'--check',ok=False)
apply(patches['face'])
face=snapshot('face')
apply(patches['q'],'--check',ok=False)
apply(patches['face'],'--reverse')
apply(patches['pair'],'--reverse')
assert snapshot('base')==a

def combine(pre,visual):
    # The two button predicates are inherited verbatim. Use one typed slot and
    # test the request at the head of the queue before splitting look and aim.
    s=pre[main].decode()
    drive=q[main].decode()
    declare=span(s,'  // A new ground dodge','  // Visual only.' if visual else '  const held: Partial')
    s=sub(s,declare,'''  // A released gesture can supply one queued action for one fixed step.
  type ActionTap={request:Adventure["queue"][number];button:number;x:number;y:number} &
    ({kind:"dodge";angle:number}|{kind:"drive";aim:T.Vector3});
  let actionTap:ActionTap|undefined;
''')
    s=s.replace('dodgeTap','actionTap')
    s=sub(s,'actionTap={request,button:e.pointerId,angle:', 'actionTap={kind:"dodge",request,button:e.pointerId,angle:')
    branch=span(drive,'      else if(code==="Q" && e.pointerType', '      }else game.press(code);')
    branch=sub(branch,'driveTap={request,button:e.pointerId,x,z,aim};',
                        'actionTap={kind:"drive",request,button:e.pointerId,x,y:z,aim};')
    s=sub(s,'      }else game.press(code);','      }'+branch.lstrip()+'      }else game.press(code);')
    cancel=span(drive,'    if(code==="Q")b.onpointerup=', '    if (code === "attack") {')
    cancel=cancel.replace('driveTap','actionTap')
    cancel=sub(cancel,'if(actionTap?.button!==e.pointerId)', 'if(actionTap?.kind!=="drive" || actionTap.button!==e.pointerId)')
    s=sub(s,'    if(code==="dodge")b.onpointercancel=',cancel+'    if(code==="dodge")b.onpointercancel=')
    s=sub(s,'if(actionTap?.button===e.pointerId)', 'if(actionTap?.kind==="dodge" && actionTap.button===e.pointerId)')
    s=sub(s,'// A queued dodge owns this gesture, even if it falls back to live input.',
            '// A queued action owns this gesture, even if it falls back to live input.')
    start='    // Supply only the fallback look for this request.'
    end='    if(transported || directed' if visual else '    world.tick(p);'
    s=sub(s,span(s,start,end),'''    const released=tap && stickId<0 && !directed && tap.request===game.queue[0] ? tap : undefined;
    if(!transported)game.tick(dir, run, up || pad.up || !!key("Space"),
      released?.kind==="dodge" ? released.angle : heading,
      released?.kind==="drive" ? released : undefined);
''')
    if visual:
        s=sub(s,'else if(released && Math.abs(released.x)', 'else if(released?.kind==="dodge" && Math.abs(released.x)')
    assert 'dodgeTap' not in s and 'driveTap' not in s and s.count('const tap=actionTap;')==1
    assert s.count('game.tick(dir,')==1
    assert span(s,'  function plainGround()', '  let stick = el("stick")')==span(pre[main].decode(),'  function plainGround()', '  let stick = el("stick")')
    out=pre.copy()
    out[main]=s.encode()
    out[game]=q[game]
    for k in (main,game):
        out[pin]=sub(out[pin].decode(),sha(pre[k]),sha(out[k])).encode()
    assert {k for k in a if out[k]!=a[k]}=={main,game,pin}
    prior=proof(a)
    assert {k for k,h in proof(out).items() if h!=prior[k]}=={main,game}
    return out

bare=combine(pair,False)
joint=combine(face,True)
def delta(label,old,new):
    f=out/(label+'.patch')
    f.write_text(''.join(''.join(difflib.unified_diff(old[k].decode().splitlines(True),
        new[k].decode().splitlines(True),fromfile='a/'+k,tofile='b/'+k,n=2))
        for k in (main,game,pin) if old[k]!=new[k]))
    return f

one=delta('joint',a,joint)
if len(sys.argv)>3: assert Path(sys.argv[3]).read_bytes()==one.read_bytes()
apply(one,'--check')
apply(one)
assert tree(coach)==joint
apply(one,'--check',ok=False)
back={}
# These removal diffs stay in the private workspace. Only joint.patch is shipped.
for label,dest in [('drop-q',face),('drop-facing',bare),('drop-pair-and-facing',q),('keep-pair',pair)]:
    f=delta(label,joint,dest)
    apply(f,'--check')
    apply(f)
    actual=tree(coach)
    assert actual==dest
    proof(actual)
    back[label]=dict(patch=sha(f.read_bytes()),tree=digest(actual))
    apply(f,'--reverse')
    assert tree(coach)==joint
apply(one,'--reverse')
assert snapshot('base')==tree(base/'coach')==a
apply(one)
assert tree(coach)==joint
report=dict(shipping='437291b92faa19561ae6b32c5e95fe442f11acd1',base=MOBILE,refs=refs,
    rejectedDirect=['pair on q','q on pair','q on face'],source=digest(joint),files=len(joint),pins=len(proof(joint)),
    changed={k:[sha(a[k]),sha(joint[k])] for k in (main,game,pin)},patch=sha(one.read_bytes()),
    sameGameAsQ=joint[game]==q[game],duplicateRejected=True,restore=MOBILE,verifiedRemovalAndReturn=back)
(out/'lineage.json').write_text(json.dumps(report,indent=2)+'\n')
print(report['source'],report['patch'])
