"""One fresh full-world Web launch of 15316b7. Reuse the joint Web observer and lock unchanged."""
from pathlib import Path
import json,sys,subprocess,os
if not __debug__:raise RuntimeError("assertions required")
T=Path(__file__).resolve().parent
P=T.parents[1]
D=T.parent/'c03-mirror-joint-web'
C=P/'checks/c03-front-web-20261230'
A=P/'checks/c03-mirror-joint-web-20261230'
sys.path.insert(0,str(D))
from prepare import files as prior,sha,sub
M='52a9a8023cb6d821204a11fa89b5409d900fc1248281534358e8e6472cc5614c'
LAUNCH='ba87afcccd1d65baecadbb34673b554f42dd32c540d0d2d2a8fb28d573487cda'
SOURCE='cd9cbb35ef281573b5029b846318b64d151e142a541be35d16cfea721cb7f51d'
HEAD='15316b79f072533ed663a62394598ef5378ff5a0'
ENGINE='78af8b346e62fd075f14f898754c867a217302095cac0efb5560f9307aff3121'
def read(p):return json.loads(p.read_bytes())
def pinned():
    old=read(A/'lineage.json')
    assert sha((A/'lineage.json').read_bytes())=='f8c37b7a56ac97ddcd33f9c9b6c49a22058695fcbcd9a51289200388ccd75f6c'
    assert sha((A/'turn.json').read_bytes())=='2fc3d68d060643c5f9a8f10e1fbee250d608d78f814eb8df386f9e5063680458'
    turn=read(A/'turn.json')
    assert turn['parent']==turn['restored']==old['proof']['source'] and turn['source']==SOURCE
    assert sha((P/'forge/c03-mirror-joint-web/front.patch').read_bytes())==turn['patch']
    assert sha((P/'forge/c03-mirror-joint/joint.patch').read_bytes())==old['patch']
    guard,s,m,l=prior()
    assert sha(s.encode())==old['driver'] and sha(guard.encode())==old['guard']
    assert guard.count('--nonblock')==1 and guard.count('flock')==1
    s=sub(sub(s,m,M),l,LAUNCH)
    # Keep the original times for Q and forward dodge, including both lifts in one touchEnd.
    s=sub(s,s[s.index('const phases=['):s.index('const journal=')],"""const phases=[
  ['q-right','right','Q',48],
  ['dodge-front','front','dodge',30]
]
const started=performance.now()
""")
    s=sub(s,"['left','stick',-42,0]","['attack','attack',0,0]")
    s=sub(s,"Object.values(start.points).every(p=>p.visible)",
        "Object.entries(start.points).every(([k,p])=>k==='attack'||p.visible)")
    # Optional one sword tap from neutral. Never delay primary gestures to obtain this sample.
    s=sub(s,"    send('touchStart','center')","""    if(name==='sword'){
      send('touchStart','attack')
      await at(65);send('touchEnd')
    }else{
    send('touchStart','center')""")
    s=sub(s,"    mark({name,schedule})","    }\n    mark({name,schedule})")
    s=sub(s,"    mark({name,end:state.count,step:state.row.step})","""    mark({name,end:state.count,step:state.row.step})
    if(name==='dodge-front' && start.points.attack.visible && performance.now()-started<300000)
      phases.push(['sword',null,'attack',30])""")
    return guard,s,old,turn
def setup(work,exe):
    guard,s,old,turn=pinned()
    assert sha(exe.read_bytes())==ENGINE
    root=work/'web1'
    meta=read(root/'proof.json')
    assert meta['source']==SOURCE and meta['manifest']==M and meta['launcher']==LAUNCH
    assert all(meta[k]==old['proof'][k] for k in ('sourceFiles','effective','pins','storage','rejected',
        'runtime','flagsAdded','entries','identicalAssets','typecheck'))
    assert meta['verified'][-1]=='OK 101 '+M
    assert sha((root/'runner/play.mjs').read_bytes())==LAUNCH
    assert sha((root/'runner/web/liora.glb').read_bytes())==old['model']
    out=work/'observer'
    out.mkdir()
    (out/'touch.mjs').write_text(s)
    (out/'once.sh').write_text(guard)
    subprocess.run(['bash','-n',out/'once.sh'],check=True)
    subprocess.run(['node','--check',out/'touch.mjs'],check=True)
    print('Driver',sha(s.encode()),'guard',sha(guard.encode()))
if __name__=='__main__':
    os.umask(0o077)
    setup(*[Path(x).resolve() for x in sys.argv[1:3]])
