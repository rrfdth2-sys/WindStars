"""Read-only production identity and original interlock checks. No checkout or build."""
import json, sys, hashlib
from pathlib import Path
if not __debug__: raise SystemExit("enable assertions")
def sha(b):return hashlib.sha256(b).hexdigest()
def git(b):return hashlib.sha1(b"blob "+str(len(b)).encode()+b"\0"+b).hexdigest()
def get(d):return json.loads(d.read_bytes())
def tree(items):
    h=hashlib.sha256()
    for k,v in sorted(items.items()):h.update(k.encode()+b'\0'+v+b'\0')
    return h.hexdigest()
def inventory(root):
    out={}
    for item in root.iterdir():
        if item.name=='node_modules':continue
        assert not item.is_symlink()
        for p in [item] if item.is_file() else item.rglob('*'):
            assert not p.is_symlink()
            if p.is_file():out[p.relative_to(root).as_posix()]=p.read_bytes()
    return out
def webhash(obj):
    man=[dict(name=k,bytes=len(v),sha256=sha(v)) for k,v in sorted(obj.items())]
    return sha(json.dumps(man,ensure_ascii=False,separators=(',',':')).encode())
def run(u,folder,parents):
    old=u/'checks/unified-61-assist110-20261227'
    sources={'build.json':'dc5adb4fac57b9dd79038876c561b21d35f9aeeb','reversal.json':'1ff11589142fec7040d7301f3eb8c6543bf10496',
             'physics.py':'d3015e3044163475f59e354d131b24efbf6ca127','bridge.mjs':'5ef09322363bfb9e130e14ded4039fc660a211cd',
             'bridge.json':'136c734d313a8568fd6cbd0048e099ccaa9bcb2f','SHA256SUMS':'679cd6fec8620cc59d27abcec6d005acfffc6baa'}
    for f,obj in sources.items():assert git((old/f).read_bytes())==obj,f
    pins={k:v for v,k in (line.split('  ') for line in (old/'SHA256SUMS').read_text().splitlines())}
    for name in ['bridge-1.tsv','bridge-2.tsv',*list(sources)[:-1]]:
        assert sha((old/name).read_bytes())==pins[name]
    build=get(old/'build.json');ref=get(old/'reversal.json')
    evidence={}
    for key,d in [*zip(['103','108','61','110'],parents,strict=True),('join',u/'private/candidate')]:
        runner=d/'runner';src=inventory(d/'coach');web=inventory(runner/'web');rt=inventory(runner/'runtime')
        full={'web/'+k:v for k,v in web.items()}|{'runtime/'+k:v for k,v in rt.items()}|{'play.mjs':(runner/'play.mjs').read_bytes(),'web.manifest.json':(d/'manifest.json').read_bytes()}
        stats={'source':tree(src),'web':webhash(web),'all120':tree(full)}
        assert (len(src),len(web),len(rt),len(full))==(854,101,17,120)
        assert stats==ref['verified'][key]
        assert sha(full['web.manifest.json'])==stats['web'] and webhash(rt)==build['runtimeSha256']
        assert sha(web['liora.glb'])==build['model']==ref['preservedModel']
        assert sha(full['play.mjs'])==get(d/'result.json')['launcher']
        evidence['113' if key=='join' else key]=stats
    assert get(d/'result.json')==build and sha(full['play.mjs'])==build['launcher']
    assert sha(src['src/cartography/m02-dry-step.ts'])==ref['unchangedDryStep']
    for name,pin in ref['tourSources'].items():assert sha(src[name])==pin
    css=(folder/'walk.css').read_bytes()
    assert len(css)==435 and sha(css)==build['uiCSS']==ref['style105']
    assert web['index.html'].count(b'<style>'+css+b'</style>')==1
    assert sha(src['src/style.css'])==ref['style53']
    assert len(build['observed']['flags'])==38 and len(build['observed']['effective'])==55
    ride=src['src/cartography/m02-world-ride.ts'].decode()
    stock=src['src/cartography/m02-jade-mirror-entry.ts'].decode()
    ground=src['src/cartography/m02-dry-step.ts'].decode()
    assert sha(ride.encode())==build['sourceDiff']['src/cartography/m02-world-ride.ts'][1]
    # Test required conditions against the exact source pinned by the build, not hidden instrumentation.
    def require(s,*items):
        for k in items:assert k in s,k
    require(ride,'mounted()&&!calling()&&!scanning','e.isTrusted||b.hidden||b.disabled||!mounted()',
       '!!north&&!trial&&!calling()&&!scanning','if(!readyToCall())','if(!routeClear(vehicle.view().s,north.sM)||!readyToCall()',
       'if(!waiting()||!stockSafe()||!request||request.mode!=="AUTO"||request.station!==recall)stopping=true',
       'if(!stopping&&q.prev!==q.s)return','if(calling()||receivingHold||phase!=="walk"','showTrial(v,visible&&!suppress&&mounted()&&!waitingHere)',
       'if(trial&&key("exit").hidden)return','ground.plan(vehicle.view().s,seat(),false)','if(!foot||foot.distanceTo(to)>.045)',
       'dryDeckBelow(north)&&phys.canStand(game.p)','if(!busy()){if(recall)tickEmpty(dt);return false;}')
    require(stock,'services.length===3&&share.closed?.()===true','services.slice(1).every','!s.busy()&&v.v===0&&v.arm==="brake"',
       'board:()=>!lake.calling()&&!occupied()','tick:(dt:number)=>lake.calling()?lake.tick(dt):occupied()?.tick(dt)??false')
    require(ground,'export const prep=16, flight=36, settle=10, total=prep+flight+settle','if(!q.returning&&(!weather()||!safeTo(goal)))q.returning=true')
    keys=['src/cartography/'+p+'.ts' for p in ['m02-world-ride','m02-jade-mirror-entry','m02-dry-step','rail-cart','rail-hold','m02-through-service','m02-speed-choice']]
    return dict(base='c839ce7573c7f95a285bddc040c40ddb97ad263b',upstream=sources,versions=evidence,
        interlockSource={k:sha(src[k]) for k in keys},tour=ref['tourSources'],model=build['model'],style105=sha(css),style53=ref['style53'],
        sourceFiles=len(src),runtimeFiles=len(full),webFiles=len(web),runtimeLibraries=len(rt),launcher=build['launcher'],
        flags=build['flags'],effective=build['effective'],runtime=build['runtimeSha256'],tools=build['versions'])
if __name__=='__main__':
    u,folder,*parents=map(Path,sys.argv[1:])
    print(json.dumps(run(u,folder,parents),ensure_ascii=False,indent=2))

