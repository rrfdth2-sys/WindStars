"""Replay 61 + the isolated 110 change. Use 61's original offline build inputs."""
import rebuild as prior
from rebuild import *
Z,N=map(lambda k:Path(os.environ[k]).resolve(),['Z','N'])
receipt=Path(__file__).resolve().parent
base=Z/'private-final/candidate'
donor=N/'private/candidate'
assist=N/'checks/unified-108-assist-20261227'
meta=j(prior.receipt/'build.json')
other=j(assist/'build.json')
def check():
    prior.check()
    assert prior.receipt==Z/'checks/m02-60-hint-20261227'
    assert meta['source']=='1039fa1e1825adff7ad44ea817e3c03f993ff712fce70c8131929a51191792cc'
    assert other['baseSource']==BASE and other['reference']==WEB
    assert meta['baseSource']==prior.meta['source'] and meta['stationPatch']==prior.meta['patch']
    for item in j(receipt/'upstream.json'):
        root={'d4fa2609':Z,'c786080e':N,'7310308a':O}[item['ref'][:8]]
        if item['path'].startswith('checks/unified-108-call59-'):root=B
        raw=(root/item['path']).read_bytes()
        assert sha1(b'blob '+str(len(raw)).encode()+b'\0'+raw).hexdigest()==item['blob'],item['path']
    for p,m in [(base,meta),(donor,other)]:
        assert j(p/'result.json')==m and m['observed']==meta['observed']
        assert tree(inventory(p/'coach'))==m['source']
        assert webhash(inventory(p/'runner/web'))==m['web']==h(p/'manifest.json')
        assert h(p/'runner/play.mjs')==m['launcher']
    assert tree(runtime(base))==meta['current120']
    old=inventory(orig/'coach');add=inventory(donor/'coach')
    assert changed(old,add)==[RIDE,LOCK]
    assert swap(old[LOCK],sha(old[RIDE]).encode(),sha(add[RIDE]).encode())==add[LOCK]
    assert patch({RIDE:old[RIDE]},{RIDE:add[RIDE]})==pin(assist/'assist.patch',other['patch'])
    assert patch(inventory(prior.base/'coach'),inventory(base/'coach'))==pin(prior.receipt/'hint.patch',meta['patch'])
def resolve_delta():
    check()
    td=inventory(base/'coach')
    args=['git','merge-file','--diff3','-p','-L','61','-L','108','-L','110']
    r=subprocess.run([*args,*(p/'coach'/RIDE for p in (base,orig,donor))],capture_output=True,env=env(P))
    assert r.returncode==1 and not r.stderr
    src=r.stdout.decode()
    oldcount='      const d=Math.abs(v.s-before);\n      if(d){motionSteps++;maxObservedStepM=Math.max(maxObservedStepM,d);}\n'
    stop='      if(trial&&(v.blockedBy||v.reason==="QUERY_FAULT"))stopTrial("试停中止 · 前方受阻");\n'
    src=swap(src,'<<<<<<< 61\n||||||| 108\n'+oldcount+'=======\n'+stop+oldcount+'>>>>>>> 110\n',stop)
    # Explicitly make the two modes mutually exclusive even on a stale UI click.
    src=swap(src,'return !!ground&&mounted()&&o.uiAvailable()','return !!ground&&mounted()&&!calling()&&!scanning&&o.uiAvailable()')
    src=swap(src,'return !!north&&!calling()&&!scanning&&stationAt()', 'return !!north&&!trial&&!calling()&&!scanning&&stationAt()')
    src=swap(src,'    showTrial(v,visible&&!suppress);','    showTrial(v,visible&&!suppress&&mounted()&&!waitingHere);')
    assert src.count('recordMotion(')==3 and src.count('motionSteps++')==1
    src=src.encode()
    lock=swap(td[LOCK],sha(td[RIDE]).encode(),sha(src).encode())
    delta=patch(td,td|{RIDE:src,LOCK:lock})
    if not (receipt/'join.patch').exists():put(receipt/'join.patch',delta)
    assert (receipt/'join.patch').read_bytes()==delta
    assert all(t not in src for t in [b'<<<<<<< ',b'>>>>>>> '])
    return delta

def make(phase):
    assert phase in ('candidate','reverse') and not (P/phase).exists()
    check()
    w,a,u=T,G,U
    reverse=phase=='reverse'
    code0=base/'coach';runner0=base/'runner'
    tree0=inventory(code0);web0=inventory(runner0/'web');rt=inventory(runner0/'runtime');all0=runtime(base)
    assert len(all0)==120 and len(rt)==17 and webhash(rt)==RUNTIME
    boot=pin(runner0/'play.mjs',meta['launcher'])
    css=pin(Y/'walk.css',meta['uiCSS']);tag=b'    <style>'+css+b'</style>\n'
    assert len(css)==435 and web0['index.html'].count(tag)==1
    raw0=web0|{'index.html':swap(web0['index.html'],tag,b'')}
    assert webhash(raw0)==meta['rawWeb']
    fixed={k:v for k,v in web0.items() if k!='index.html' and not k.startswith('assets/')}
    assert len(fixed)==70 and sha(fixed['liora.glb'])==MODEL and inventory(a/'private/merge/public')==fixed
    _,proofs=proof(tree0);flags=proofs['flags']
    assert flags==meta['observed']['flags']==j(base/'flags.json') and len(flags)==38
    assert len(proofs['files'])==73 and all(sha(tree0[k])==v for k,v in proofs['files'].items())
    delta=resolve_delta()
    assert re.findall(rb'^--- a/(.*)$',delta,re.M)==[RIDE.encode(),LOCK.encode()]
    dist=P/phase;code=dist/'coach';r=dist/'runner'
    prior=inventory(P/'candidate/coach') if reverse else tree0
    for k,v in prior.items():put(code/k,v)
    deps=code/'node_modules';deps.mkdir()
    for p in (code0/'node_modules').iterdir():
        if not p.name.startswith('.'):(deps/p.name).symlink_to(p.resolve(),target_is_directory=True)
    apply(code,delta,reverse)
    result=inventory(code)
    final=prior if reverse else result
    assert not reverse or result==tree0
    assert changed(tree0,final)==[RIDE,LOCK] and patch(tree0,final)==delta
    newhash=sha(final[RIDE])
    assert final[LOCK]==swap(tree0[LOCK],proofs['files'][RIDE].encode(),newhash.encode())
    proofs['files'][RIDE]=newhash
    assert proof(final)[1]==proofs and all(sha(final[k])==v for k,v in proofs['files'].items())
    def same(start,end):
        old=tree0[RIDE]
        left=old.index(start)
        assert old[left:old.index(end,left)] in final[RIDE],start
    same(b'  function onPlatform(',b'  function parkedForCall(')
    same(b'  function readyToCall(',b'  function board(')
    same(b'  const ground=import.meta.env.',b'  function beginStep(')
    same(b'    if(ground&&!stationAt()&&trip===',b'  key("auto").onclick=')
    same(b'    }else if(crossing&&ground){',b'  function updateUI(')
    same(b'    // These hints never',b'    if(ground&&crossing)output.textContent=')
    print(phase,tree(result),'source delta',sha(delta),flush=True)
    cfg=json.loads(pin(w/'base/recipe.json','ddb196216162d709f2f1c582aaf5440b42f73c7e8ad45ac09856a6d355d5d519'))
    assert subprocess.check_output(['node','-v']).strip()==b'v24.24.0'
    for k,v in cfg['versions'].items():assert j(deps/k/'package.json')['version']==v
    for k,v in cfg['pinnedThree'].items():assert h(deps/'three'/k)==v
    r.mkdir();save(dist/'flags.json',flags)
    disk=w/'base/inputs/field-habitat-v1/districts.json';flora=w/'base/inputs/flora.json';public=a/'private/merge/public'
    assert h(disk)=='5f8dda3f718691496ee73b17378a9d4e8ba35e2ba39e227682b01fe52da21fd4'
    assert h(flora)=='6dfcb5e33583a30bc7e730e3010c4a9a2188f3e94e620caf76ce272f26685b5c'
    common=env(dist)
    venv={**common,**flags,'WS_M04_69':'1','NODE_ENV':'production','WS_M02_DISTRICTS':str(disk),
          'WS_M02_DISTRICT_SHA256':h(disk),'WS_M02_PUBLIC':str(public),'WS_PRIVATE_C03_MODEL':str(public/'liora.glb'),
          'WS_U01_FLORA_INSTANCES':str(flora),'WS_U01_FLORA_SHA256':h(flora),
          'WS_U01_RETURN_COLD':h(public/'v01f/return-closed.json'),'WS_M02_SHAFT_PIN':h(public/'v01f/ridge-tide-site.json'),
          'WS_U01_RETURN_MOUTH_PILOT':'lap'}
    for k in 'M02_UNIFIED M02_DUAL M02_THROUGH U01_JOINT U01_G U01_REGIONAL U01_NORTH U01_SIGHT U01_V2_COPY U01_G_MANUAL_LIFT U01_G_S43'.split():venv['WS_'+k]='1'
    assert not any(code.glob('.env*'))
    subprocess.run(['node','node_modules/typescript/bin/tsc','--noEmit','--pretty','false'],cwd=code,env=common,check=True)
    subprocess.run(['node',u/'observe.mjs',r,dist/'flags.json','B'],cwd=code,env=venv,check=True)
    obs=j(r/'observed.json')
    assert obs==meta['observed'] and len(obs['effective'])==55
    for k,v in fixed.items():put(r/'web'/k,v)
    for k,v in rt.items():put(r/'runtime'/k,v)
    raw=inventory(r/'web'); html=r/'web/index.html'
    assert len(raw)==101 and css not in raw['index.html']
    html.write_bytes(swap(raw['index.html'],b'  </head>',tag+b'  </head>'))
    data=inventory(r/'web'); digest=webhash(data)
    assert changed(raw,data)==['index.html'] and swap(data['index.html'],tag,b'')==raw['index.html']
    put(dist/'manifest.json',compact(manifest(data)))
    launcher=swap(boot,meta['web'].encode(),digest.encode());put(r/'play.mjs',launcher)
    status=subprocess.check_output(['node',r/'play.mjs','--verify'],text=True,env=common).strip()
    assert status=='OK 101 '+digest
    oldweb=normalize(web0); newweb=normalize(data); diff=changed(oldweb,newweb)
    all1=runtime(dist)
    assert len(all1)==120 and oldweb.keys()==newweb.keys() and all(k.endswith('.js') for k in diff)
    print('normalized',diff,flush=True)
    if reverse:assert raw==raw0 and all1==all0 and not diff
    else:
        assert diff==['assets/m02-dual-entry.js']
        for token in ('辅助试停','取消试停','已停稳 · 可下车探索','目标车速','制动停车','m02SpeedPanel','跨栏下车','通道受阻','跨栏上车','请减速','建议制动','检查左侧干地','此处暂不可下车','召唤矿车','联锁制动','请留在站台','点按请求召车 · 将核验站位与线路'):
            assert token.encode() in newweb['assets/m02-dual-entry.js'],token
    assert inventory(code)==result and inventory(code0)==tree0 and runtime(base)==all0
    check()
    resultMeta=dict(status='PASS',baseSource=meta['source'],reference=meta['web'],source=tree(result),web=digest,
        rawWeb=webhash(raw),sourceFiles=len(result),files=len(data),sourceDiff=summary(tree0,result),contentDiff=summary(oldweb,newweb),
        unmodified=len(result)-len(changed(tree0,result)),unchangedByPath=sum(web0.get(k)==v for k,v in data.items()),
        privateGround=True,prior57=meta['prior57'],stationPatch=meta['stationPatch'],hintPatch=meta['patch'],assistPatch=other['patch'],patch=sha(delta),locked=[RIDE],lockEntries=73,
        tsc=True,wrongDirectionsRefused=2,exactReverse=reverse,flags=len(flags),effective=len(obs['effective']),observed=obs,
        static=70,model=MODEL,runtime=17,runtimeSha256=RUNTIME,launcher=sha(launcher),verified=status,uiCSS=sha(css),uiBytes=len(css),
        versions=cfg['versions'],baseline120=tree(all0),current120=tree(all1),sameRuntime=sum(all0.get(k)==v for k,v in all1.items()))
    save(dist/'result.json',resultMeta)
    print(status,'same',resultMeta['sameRuntime'],flush=True)
if __name__=='__main__':make(sys.argv[1])

