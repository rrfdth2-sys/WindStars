"""Build and remove the pinned station change on a copy of R8-108. No archive or download."""
from integrate import *
import integrate
root=Path(__file__).resolve().parent
BASE='7e69463e4a0c7ab71e27ba3a51b743bebb2dbf6c3589ef5ef1ba20689d10aa3c'
WEB='74ce97c5740d7641d5bda2ae892602940b5b1a0dea4cf8eccfed16569f2ae3aa'
DONOR='24a964938d5ee3a245c5aa5acc2e199bf3498e3583909513a220fd9fb7f4c37a'
PATCH='0c76c33e1ff7bc6e8652f50e0827d06cf0b9ade9f97c05fc60beb809ad6c4ccf'
JADE='src/cartography/m02-jade-mirror-entry.ts'
FILES=sorted([RIDE,JADE,'src/cartography/m02-dual-entry.ts','src/physics.ts'])
def swap(b,x,y):
    assert b.count(x)==1
    return b.replace(x,y)
def check_refs(b,s,hist,u,y):
    which={x.name:x for x in (hist,u,y)}
    for t in j(root/'upstream.json'):
        p=Path(t['path'])
        f=which[p.parent.name]/p.name if p.parent.name in which else (s if t['ref'].startswith('65a9') else b)/p
        raw=f.read_bytes()
        assert sha1(b'blob '+str(len(raw)).encode()+b'\0'+raw).hexdigest()==t['blob'],f
    assert h(Path(integrate.__file__))=='a1afa23e020d5d9aea8b8c6601c7763e6396c99ed25417316caaa2743f028acc'
def apply(code,delta,reverse):
    cmd=['git','apply','--no-index','--whitespace=error-all']
    def run(back,test):
        return subprocess.run(cmd+['--reverse']*back+['--check']*test+['-'],cwd=code,env=env(code),
            input=delta,stdout=subprocess.PIPE,stderr=subprocess.PIPE)
    assert run(not reverse,True).returncode
    for test in (True,False):run(reverse,test).check_returncode()
    assert run(reverse,True).returncode and not run(not reverse,True).returncode
def runtime(g):
    r=g/'runner'
    return {'web/'+k:v for k,v in inventory(r/'web').items()}|{'runtime/'+k:v for k,v in inventory(r/'runtime').items()}|{
        'play.mjs':(r/'play.mjs').read_bytes(),'web.manifest.json':(g/'manifest.json').read_bytes()}
def build(phase,b,s,hist,u,y,w,f,a,out):
    assert phase in ('candidate','reverse') and not (out/phase).exists()
    reverse=phase=='reverse'
    check_refs(b,s,hist,u,y)
    base=b/'private/candidate'; code0=base/'coach'; runner0=base/'runner'
    i=b/'checks/unified-103-stop57-20261227'; d=s/'checks/m02-59-call'
    meta=j(i/'build.json'); other=j(d/'build.json')
    tree0=inventory(code0); web0=inventory(runner0/'web'); rt=inventory(runner0/'runtime'); all0=runtime(base)
    assert j(base/'result.json')==meta and len(tree0)==854 and tree(tree0)==BASE==meta['source']
    assert len(all0)==120 and len(web0)==101 and webhash(web0)==WEB==meta['web']==h(base/'manifest.json')
    assert len(rt)==17 and webhash(rt)==RUNTIME
    boot=pin(runner0/'play.mjs',meta['launcher'])
    css=pin(y/'walk.css',meta['uiCSS']);tag=b'    <style>'+css+b'</style>\n'
    assert len(css)==435 and web0['index.html'].count(tag)==1
    raw0=web0|{'index.html':swap(web0['index.html'],tag,b'')}
    assert webhash(raw0)==meta['rawWeb']
    game103=a/'private/merge/candidate'
    assert tree(inventory(game103/'coach'))==meta['baseSource'] and webhash(inventory(game103/'runner/web'))==meta['baseWeb']
    fixed={k:v for k,v in web0.items() if k!='index.html' and not k.startswith('assets/')}
    assert len(fixed)==70 and sha(fixed['liora.glb'])==MODEL and inventory(a/'private/merge/public')==fixed
    prior=inventory(f/'local/on/coach'); donor=inventory(s/'local/on/coach')
    assert tree(prior)==other['prior57'] and tree(donor)==DONOR==other['source']
    assert len(donor)==len(prior)==850 and changed(prior,donor)==FILES
    station=pin(root/'station.patch',PATCH)
    assert pin(d/'station.patch',PATCH)==station and PATCH==other['patch']
    assert re.findall(rb'^--- a/(.*)$',station,re.M)==[k.encode() for k in FILES]
    assert all(tree0[k]==prior[k] and sha(donor[k])==other['changedSource'][k] for k in FILES)
    lock=tree0[LOCK]; _,proofs=proof(tree0); flags=proofs['flags']
    assert flags==meta['observed']['flags']==j(base/'flags.json') and len(flags)==38
    assert len(proofs['files'])==73 and all(sha(tree0[k])==v for k,v in proofs['files'].items())
    locked=sorted(set(FILES)&proofs['files'].keys());assert locked==[k for k in FILES if k!=JADE]
    for k in locked:
        val=sha(donor[k]); lock=swap(lock,proofs['files'][k].encode(),val.encode()); proofs['files'][k]=val
    newer=tree0|{k:donor[k] for k in FILES}|{LOCK:lock}
    assert proof(newer)[1]==proofs and all(sha(newer[k])==d for k,d in proofs['files'].items())
    assert changed(tree0,newer)==sorted(FILES+[LOCK])
    stable=j(i/'scope.json')['sameSource']
    assert all(sha(tree0[k])==v and (k in FILES or sha(newer[k])==v) for k,v in stable.items())
    ld=patch({LOCK:tree0[LOCK]},{LOCK:lock}); delta=station+ld
    dist=out/phase;code=dist/'coach';r=dist/'runner'
    ref=newer if reverse else tree0
    if reverse:
        assert inventory(out/'candidate/coach')==ref and (out/'lock.patch').read_bytes()==ld
    else:put(out/'lock.patch',ld)
    for k,v in ref.items():put(code/k,v)
    deps=code/'node_modules';deps.mkdir()
    for p in (code0/'node_modules').iterdir():
        if not p.name.startswith('.'):(deps/p.name).symlink_to(p.resolve(),target_is_directory=True)
    apply(code,delta,reverse)
    result=inventory(code)
    assert result==(tree0 if reverse else newer)
    print('source',tree(result),'delta',sha(delta),'locks',locked,flush=True)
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
    launcher=swap(boot,WEB.encode(),digest.encode());put(r/'play.mjs',launcher)
    status=subprocess.check_output(['node',r/'play.mjs','--verify'],text=True,env=common).strip()
    assert status=='OK 101 '+digest
    oldweb=normalize(web0); newweb=normalize(data); diff=changed(oldweb,newweb)
    all1=runtime(dist)
    assert len(all1)==120 and oldweb.keys()==newweb.keys() and all(k.endswith('.js') for k in diff)
    print('normalized',diff,flush=True)
    if reverse:assert raw==raw0 and all1==all0 and not diff
    else:
        assert 'assets/m02-dual-entry.js' in diff
        for token in ('目标车速','制动停车','m02SpeedPanel','跨栏下车','通道受阻','跨栏上车','请减速','建议制动','检查左侧干地','此处暂不可下车','召唤矿车','联锁制动','请留在站台'):
            assert token.encode() in newweb['assets/m02-dual-entry.js'],token
    assert inventory(code)==result and inventory(code0)==tree0 and runtime(base)==all0
    audit=dict(status='PASS',reference=WEB,baseSource=BASE,prior57=other['prior57'],donor=DONOR,source=tree(result),sourceFiles=len(result),
        web=digest,rawWeb=webhash(raw),files=len(data),patch=PATCH,locked=locked,lockPatch=sha(ld),delta=sha(delta),
        sourceDiff=summary(tree0,result),unmodified=len(result)-len(changed(tree0,result)),privateGround=True,
        contentDiff=summary(oldweb,newweb),unchangedByPath=sum(web0.get(k)==v for k,v in data.items()),
        flags=len(flags),effective=len(obs['effective']),observed=obs,lockEntries=73,exactReverse=reverse,tsc=True,wrongDirectionsRefused=2,
        static=70,model=MODEL,runtime=17,runtimeSha256=RUNTIME,launcher=sha(launcher),verified=status,
        uiCSS=sha(css),uiBytes=len(css),versions=cfg['versions'],baseline120=tree(all0),current120=tree(all1),sameRuntime=sum(all0.get(k)==v for k,v in all1.items()))
    save(dist/'result.json',audit)
    print(status,'same',audit['sameRuntime'],flush=True)
if __name__=='__main__':build(sys.argv[1],*(Path(s).resolve() for s in sys.argv[2:]))

