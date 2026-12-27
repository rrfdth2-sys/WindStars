"""Isolate M02-60. Build the two-file delta or undo it on a fresh copy.
Use the 60 check directory and its integrate.py dependency on PYTHONPATH.
"""
from build import *
receipt=Path(__file__).resolve().parent
B,S,H,U,Y,T,F,G,O,P=map(lambda n:Path(os.environ[n]).resolve(),'B S H U Y T F G O P'.split())
base=B/'private/candidate'
orig=O/'private/candidate'
K=B/'checks/unified-108-call59-20261227'
D=S/'checks/m02-59-call'
meta=j(K/'build.json')
assert meta['source']=='99f6851d1dd8039ec1195d38cc0aa0ee2d74e915ee5400ea1a0ac55aa6d1d78f'
assert meta['web']=='e27ab71f785b38cbc138fef3fb4e3d03bd46a0d6e141a94e6346b6e77aae41db'
def check():
    refs=j(receipt/'upstream.json')
    assert refs['ref']=='41cd483f1dfd057b5a0c113bfb854352b62e1703' and len(refs['gitBlobs'])==20
    for path,d in refs['gitBlobs'].items():
        raw=(B/path).read_bytes()
        assert sha1(b'blob '+str(len(raw)).encode()+b'\0'+raw).hexdigest()==d,path
    check_refs(O,S,H,U,Y)
    old=j(O/'checks/unified-103-stop57-20261227/build.json')
    assert j(base/'result.json')==meta and meta['baseSource']==old['source'] and meta['reference']==old['web']
    for x,src,web in [(G/'private/merge/candidate',old['baseSource'],old['baseWeb']),(orig,BASE,WEB),(base,meta['source'],meta['web'])]:
        src0=inventory(x/'coach');web0=inventory(x/'runner/web')
        assert len(src0)==854 and tree(src0)==src and len(web0)==101 and webhash(web0)==web==h(x/'manifest.json')
    assert tree(runtime(base))==meta['current120'] and tree(runtime(orig))==meta['baseline120']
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
    delta=pin(receipt/'hint.patch','f241b72ddcb81ceed4c660e96ddaf594305859a87e974893219bb16b61c4189d')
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
    # Route, interlocks, dispatch after the first gate and driving remain byte-for-byte.
    restored=swap(final[RIDE],b'  function localStockReady(){',b'  function stockSafe(){')
    restored=swap(restored,b'v.reason!=="QUERY_FAULT";\n  }\n  function stockSafe(){\n    return localStockReady()&&o.northStock?.closed()===true;',b'v.reason!=="QUERY_FAULT"&&\n      o.northStock?.closed()===true;')
    for x,y in [('function onPlatform(', 'function transferClear('),('function stockSafe()', '// A request prompt only.'),
                ('function routeClear(', 'const callButton='),('if(!routeClear(', 'function board()')]:
        def part(b,stop):return b.decode().split(x,1)[1].split(stop,1)[0].rstrip()
        assert part(tree0[RIDE],'function callPanel()' if y.startswith('//') else y)==part(restored,y)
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
        assert 'assets/m02-dual-entry.js' in diff
        for token in ('目标车速','制动停车','m02SpeedPanel','跨栏下车','通道受阻','跨栏上车','请减速','建议制动','检查左侧干地','此处暂不可下车','召唤矿车','联锁制动','请留在站台','点按请求召车 · 将核验站位与线路'):
            assert token.encode() in newweb['assets/m02-dual-entry.js'],token
    assert inventory(code)==result and inventory(code0)==tree0 and runtime(base)==all0
    check()
    resultMeta=dict(status='PASS',baseSource=meta['source'],reference=meta['web'],source=tree(result),web=digest,
        rawWeb=webhash(raw),sourceFiles=len(result),files=len(data),sourceDiff=summary(tree0,result),contentDiff=summary(oldweb,newweb),
        unmodified=len(result)-len(changed(tree0,result)),unchangedByPath=sum(web0.get(k)==v for k,v in data.items()),
        privateGround=True,prior57=meta['prior57'],stationPatch=meta['patch'],patch=sha(delta),locked=[RIDE],lockEntries=73,
        tsc=True,wrongDirectionsRefused=2,exactReverse=reverse,flags=len(flags),effective=len(obs['effective']),observed=obs,
        static=70,model=MODEL,runtime=17,runtimeSha256=RUNTIME,launcher=sha(launcher),verified=status,uiCSS=sha(css),uiBytes=len(css),
        versions=cfg['versions'],baseline120=tree(all0),current120=tree(all1),sameRuntime=sum(all0.get(k)==v for k,v in all1.items()))
    save(dist/'result.json',resultMeta)
    print(status,'same',resultMeta['sameRuntime'],flush=True)
if __name__=='__main__':make(sys.argv[1])

