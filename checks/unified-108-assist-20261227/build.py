"""Small, isolated delta on verified R8-108. Paths refer to authorized local inputs."""
from integrate import *
import integrate
folder=Path(__file__).resolve().parent
B108='7e69463e4a0c7ab71e27ba3a51b743bebb2dbf6c3589ef5ef1ba20689d10aa3c'
W108='74ce97c5740d7641d5bda2ae892602940b5b1a0dea4cf8eccfed16569f2ae3aa'
def subst(b,x,y):
    assert b.count(x)==1
    return b.replace(x,y)
def apply(code,delta,reverse=False):
    for check in (True,False):
        subprocess.run(['git','apply','--no-index','--whitespace=error-all',*(['--reverse'] if reverse else []),
                        *(['--check'] if check else []),'-'],cwd=code,input=delta,env=env(code),check=True)
def build(phase,b,a,ui,w,u,out):
    assert phase in ('candidate','reverse')
    assert h(Path(integrate.__file__))=='a1afa23e020d5d9aea8b8c6601c7763e6396c99ed25417316caaa2743f028acc'
    assert h(u/'observe.mjs')=='ec261255cd8d724178e87f848675fe942e2f41f8bc2385918b13e09862ec041a'
    spec=b/'checks/unified-103-stop57-20261227'
    meta=json.loads(pin(spec/'build.json','d99bcb6cd3cd03ae9daa8d75c53a1d569118c55ec5354b581e9ebde277c30cf3'))
    game=b/'private/candidate';src=game/'coach';r=game/'runner'
    base=inventory(src);web=inventory(r/'web');runtime=inventory(r/'runtime')
    assert tree(base)==meta['source']==B108 and meta==j(game/'result.json') and len(base)==854
    assert len(web)==101 and webhash(web)==h(game/'manifest.json')==meta['web']==W108
    assert len(runtime)==17 and webhash(runtime)==RUNTIME
    boot=pin(r/'play.mjs',meta['launcher'])
    css=pin(ui/'checks/unified-103-entry-20261227/walk.css',meta['uiCSS'])
    archive=ui/'private/readback/WindStars-R8-103-Unified-D-Web-Private.zip'
    assert len(css)==435 and h(archive)==meta['uiZip']
    public=a/'private/merge/public';fixed=inventory(public)
    assert len(fixed)==70 and sha(fixed['liora.glb'])==MODEL and all(web[k]==v for k,v in fixed.items())
    _,lock=proof(base);flags=lock['flags']
    assert flags==meta['observed']['flags']==j(game/'flags.json') and len(flags)==38
    assert len(lock['files'])==73 and all(sha(base[k])==v for k,v in lock['files'].items())
    delta=(folder/'assist.patch').read_bytes()
    assert re.findall(rb'^--- a/(.*)$',delta,re.M)==[RIDE.encode()]
    reverse=phase=='reverse';dest=out/phase;code=dest/'coach';runner=dest/'runner'
    assert not dest.exists()
    start=out/'candidate/coach' if reverse else src
    ref=inventory(start)
    if reverse:
        assert tree(ref)==j(out/'candidate/result.json')['source'] and changed(base,ref)==[RIDE,LOCK]
    else:assert ref==base
    for k,body in ref.items():put(code/k,body)
    deps=code/'node_modules';deps.mkdir()
    for p in (src/'node_modules').iterdir():
        if not p.name.startswith('.'):(deps/p.name).symlink_to(p.resolve(),target_is_directory=True)
    apply(code,delta,reverse)
    ride=sha((code/RIDE).read_bytes())
    content=subst(ref[LOCK],sha(ref[RIDE]).encode(),ride.encode())
    (code/LOCK).write_bytes(content)
    result=inventory(code)
    lock['files'][RIDE]=ride
    assert proof(result)[1]==lock and all(sha(result[k])==v for k,v in lock['files'].items())
    assert changed(ref,result)==[RIDE,LOCK]
    if reverse:assert result==base
    check=a/'checks/unified-101-stop55-20261227/preserved.json'
    for k,v in j(check)['sourceUnchanged'].items():assert sha(result[k])==v,k
    cfg=json.loads(pin(w/'base/recipe.json','ddb196216162d709f2f1c582aaf5440b42f73c7e8ad45ac09856a6d355d5d519'))
    assert subprocess.check_output(['node','-v']).strip()==b'v24.24.0'
    for k,v in cfg['versions'].items():assert j(deps/k/'package.json')['version']==v
    for k,v in cfg['pinnedThree'].items():assert h(deps/'three'/k)==v
    runner.mkdir();save(dest/'flags.json',flags)
    disk=w/'base/inputs/field-habitat-v1/districts.json';flora=w/'base/inputs/flora.json'
    assert h(disk)=='5f8dda3f718691496ee73b17378a9d4e8ba35e2ba39e227682b01fe52da21fd4'
    assert h(flora)=='6dfcb5e33583a30bc7e730e3010c4a9a2188f3e94e620caf76ce272f26685b5c'
    common=env(dest)
    buildenv={**common,**flags,'WS_M04_69':'1','NODE_ENV':'production','WS_M02_DISTRICTS':str(disk),
          'WS_M02_DISTRICT_SHA256':h(disk),'WS_M02_PUBLIC':str(public),'WS_PRIVATE_C03_MODEL':str(public/'liora.glb'),
          'WS_U01_FLORA_INSTANCES':str(flora),'WS_U01_FLORA_SHA256':h(flora),
          'WS_U01_RETURN_COLD':h(public/'v01f/return-closed.json'),'WS_M02_SHAFT_PIN':h(public/'v01f/ridge-tide-site.json'),
          'WS_U01_RETURN_MOUTH_PILOT':'lap'}
    for k in 'M02_UNIFIED M02_DUAL M02_THROUGH U01_JOINT U01_G U01_REGIONAL U01_NORTH U01_SIGHT U01_V2_COPY U01_G_MANUAL_LIFT U01_G_S43'.split():buildenv['WS_'+k]='1'
    assert not any(code.glob('.env*'))
    print('verified',phase,tree(result),flush=True)
    if not reverse:subprocess.run(['node','node_modules/typescript/bin/tsc','--noEmit','--pretty','false'],cwd=code,env=common,check=True)
    subprocess.run(['node',u/'observe.mjs',runner,dest/'flags.json','B'],cwd=code,env=buildenv,check=True)
    obs=j(runner/'observed.json')
    assert obs==meta['observed'] and len(obs['effective'])==55
    for k in fixed:link(public/k,runner/'web'/k)
    for k in runtime:link(r/'runtime'/k,runner/'runtime'/k)
    raw=inventory(runner/'web');html=runner/'web/index.html'
    assert len(raw)==101 and inventory(runner/'runtime')==runtime and all(raw[k]==data for k,data in fixed.items())
    assert not html.is_symlink() and html.stat().st_nlink==1 and css not in raw['index.html']
    html.write_bytes(subst(raw['index.html'],b'  </head>',b'    <style>'+css+b'</style>\n  </head>'))
    data=inventory(runner/'web');digest=webhash(data)
    put(dest/'manifest.json',compact(manifest(data)))
    launcher=subst(boot,W108.encode(),digest.encode());put(runner/'play.mjs',launcher)
    status=subprocess.check_output(['node',runner/'play.mjs','--verify'],text=True,env=common).strip()
    assert status=='OK 101 '+digest
    old,new=normalize(web),normalize(data);diff=changed(old,new)
    if reverse:assert data==web and launcher==boot and not diff and digest==W108
    else:
        assert diff==['assets/m02-dual-entry.js'],diff
        for token in ('目标车速','制动停车','跨栏下车','建议制动','编辑巡航','辅助试停','取消试停','可下车探索','试停中止'):assert token.encode() in new[diff[0]],token
    assert inventory(code)==result and inventory(src)==base and inventory(r/'web')==web and h(archive)==meta['uiZip']
    record=dict(status='PASS',reference=W108,baseSource=B108,source=tree(result),sourceFiles=len(result),web=digest,rawWeb=webhash(raw),files=len(data),
        patch=sha(delta),changedSource={k:sha(result[k]) for k in changed(ref,result)},sourceDiff=summary(ref,result),unmodified=852,
        privateGround=True,contentDiff=summary(old,new),contentChanges=diff,unchangedByPath=sum(web.get(k)==v for k,v in data.items()),
        flags=len(flags),effective=len(obs['effective']),observed=obs,lockEntries=73,exactReverse=reverse,tsc=not reverse,static=70,model=MODEL,
        runtime=17,runtimeSha256=RUNTIME,launcher=sha(launcher),verified=status,uiCSS=sha(css),uiBytes=len(css),uiZip=meta['uiZip'],versions=cfg['versions'])
    save(dest/'result.json',record);print(status,diff,flush=True)
if __name__=='__main__':build(sys.argv[1],*(Path(v).resolve() for v in sys.argv[2:]))
