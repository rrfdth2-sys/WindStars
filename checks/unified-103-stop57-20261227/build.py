"""Build the exact 103 production tree plus only the two 57 edits. Keep delivered HUD overlay separate."""
from integrate import *
import integrate
root=Path(__file__).resolve().parent
SRC='ad821900819bd171a302fe0b07a2212e85cb8e04ee19531894bfab0506e6a42f'
WEB='8f4c748acd67bd7522f91d62f39583c7ceb607a872567e5d756787d5d4c99712'
UIWEB='dac745ba60d767271ebebbd9d26a68058debb3abbd2ac9853e1e74a474dcdebc'
UIZIP='8a7ea2d12f26b22020f24a2f8d650f67bee22293908389b6e2626aea0f47409d'
DRY='src/cartography/m02-dry-step.ts'
def replace(b,a,c):
    assert b.count(a)==1
    return b.replace(a,c)
def apply(p,b,reverse=False):
    for test in (True,False):
        subprocess.run(['git','apply','--no-index','--whitespace=error-all',*(['--reverse'] if reverse else []),
                        *(['--check'] if test else []),'-'],cwd=p,input=b,env=env(p),check=True)
def build(phase,a,b,c,hist,u,w,z,out):
    assert phase in ('candidate','reverse') and not (out/phase).exists()
    assert h(Path(integrate.__file__))=='a1afa23e020d5d9aea8b8c6601c7763e6396c99ed25417316caaa2743f028acc'
    i=a/'checks/unified-101-stop55-20261227';ui=b/'checks/unified-103-entry-20261227';f=c/'checks/m02-57-69'
    inputs=j(root/'upstream.json')
    for item in inputs:
        parts=item['path'].split('/')
        p={k.name:k for k in [i,ui,f,hist,u]}[parts[1]]/parts[-1] if len(parts)>1 else b/parts[0]
        raw=p.read_bytes()
        assert sha1(b'blob '+str(len(raw)).encode()+b'\0'+raw).hexdigest()==item['blob'],p.name
    game=a/'private/merge/candidate';src=game/'coach';r=game/'runner'
    meta=j(i/'build.json');base=inventory(src);web=inventory(r/'web');runtime=inventory(r/'runtime')
    assert len(base)==854 and tree(base)==meta['source']==SRC and meta==j(game/'result.json')
    assert len(web)==101 and webhash(web)==h(game/'manifest.json')==meta['web']==WEB
    assert len(runtime)==17 and webhash(runtime)==RUNTIME and h(z)==ZIP96
    boot=pin(r/'play.mjs',meta['launcher'])
    public=a/'private/merge/public';fixed=inventory(public)
    assert len(fixed)==70 and sha(fixed['liora.glb'])==MODEL and all(web[k]==v for k,v in fixed.items())
    css=pin(ui/'walk.css','b99270039b3c72021364d5f138268beae98242d75c7ad03ae82980d6c664cfcd')
    assert len(css)==435
    tag=b'    <style>'+css+b'</style>\n'
    def overlay(data):
        assert data.index(b'rel="stylesheet"')<data.index(b'  </head>') and css not in data
        return replace(data,b'  </head>',tag+b'  </head>')
    uiweb=web|{'index.html':overlay(web['index.html'])}
    assert webhash(uiweb)==UIWEB
    uch=j(ui/'zip.json');zipfile=b/'private/readback'/uch['archive']
    assert h(zipfile)==UIZIP==uch['sha256'] and j(ui/'readback.json')['sameBytes']
    uiboot=replace(boot,WEB.encode(),UIWEB.encode())
    with ZipFile(zipfile) as archive:
        assert len(archive.namelist())==123 and not archive.testzip()
        get=lambda k:archive.read(zipfile.stem+'/'+k)
        assert get('play.mjs')==uiboot and get('web.manifest.json')==compact(manifest(uiweb))
        for k,v in uiweb.items():assert get('web/'+k)==v
        for k,v in runtime.items():assert get('runtime/'+k)==v
    window=pin(f/'window.patch','bd6cea48ce09b4021b3dc22a9d43df6843c96b402e7802f9f80d2210aae78030')
    assert re.findall(rb'^--- a/(.*)$',window,re.M)==[DRY.encode(),RIDE.encode()]
    other=j(f/'build.json')['on'];otherSrc=inventory(c/'local/on/coach')
    assert tree(otherSrc)==other['source'] and len(otherSrc)==850
    for k,d in other['changedSource'].items():
        assert sha(otherSrc[k])==d
        if k not in [DRY,RIDE]:assert base[k]==otherSrc[k]
    old,proofs=proof(base);flags=proofs['flags']
    assert flags==meta['observed']['flags']==j(game/'flags.json') and len(flags)==38
    assert len(proofs['files'])==73 and all(sha(base[k])==d for k,d in proofs['files'].items())
    lock=base[LOCK]
    for k in [DRY,RIDE]:
        lock=replace(lock,proofs['files'][k].encode(),sha(otherSrc[k]).encode())
        proofs['files'][k]=sha(otherSrc[k])
    expect=base|{k:otherSrc[k] for k in [DRY,RIDE]}|{LOCK:lock}
    assert proof(expect)[1]==proofs and all(sha(expect[k])==d for k,d in proofs['files'].items())
    lockdiff=patch({LOCK:base[LOCK]},{LOCK:lock});delta=window+lockdiff
    changes=changed(base,expect)
    assert changes==sorted([DRY,RIDE,LOCK])
    dist=out/phase;code=dist/'coach';runner=dist/'runner'
    reverse=phase=='reverse'
    original=out/'candidate/coach' if reverse else src
    ref=expect if reverse else base
    assert inventory(original)==ref
    for k,data in ref.items():
        if k in changes:put(code/k,data)
        else:link(original/k,code/k)
    deps=code/'node_modules';deps.mkdir()
    for p in (src/'node_modules').iterdir():
        if not p.name.startswith('.'):(deps/p.name).symlink_to(p.resolve(),target_is_directory=True)
    apply(code,delta,reverse)
    result=inventory(code)
    assert result==(base if reverse else expect)
    if not reverse:put(out/'delta.local.patch',delta)
    else:assert (out/'delta.local.patch').read_bytes()==delta
    print(phase,'tree',tree(result),'103 + CSS readback exact',UIWEB,flush=True)
    cfg=json.loads(pin(w/'base/recipe.json','ddb196216162d709f2f1c582aaf5440b42f73c7e8ad45ac09856a6d355d5d519'))
    assert subprocess.check_output(['node','-v']).strip()==b'v24.24.0'
    for k,v in cfg['versions'].items():assert j(deps/k/'package.json')['version']==v
    for k,v in cfg['pinnedThree'].items():assert h(deps/'three'/k)==v
    for k,v in j(i/'preserved.json')['sourceUnchanged'].items():assert sha(result[k])==v
    runner.mkdir();save(dist/'flags.json',flags)
    disk=w/'base/inputs/field-habitat-v1/districts.json';flora=w/'base/inputs/flora.json'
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
    if not reverse:subprocess.run(['node','node_modules/typescript/bin/tsc','--noEmit','--pretty','false'],cwd=code,env=common,check=True)
    subprocess.run(['node',u/'observe.mjs',runner,dist/'flags.json','B'],cwd=code,env=venv,check=True)
    obs=j(runner/'observed.json')
    assert obs==meta['observed'] and len(obs['effective'])==55
    for k in fixed:link(public/k,runner/'web'/k)
    for k in runtime:link(r/'runtime'/k,runner/'runtime'/k)
    raw=inventory(runner/'web')
    assert len(raw)==101 and inventory(runner/'runtime')==runtime and all(raw[k]==data for k,data in fixed.items())
    html=runner/'web/index.html'
    assert not html.is_symlink() and html.stat().st_nlink==1
    html.write_bytes(overlay(raw['index.html']))
    data=inventory(runner/'web');digest=webhash(data)
    assert changed(raw,data)==['index.html'] and replace(data['index.html'],tag,b'')==raw['index.html']
    put(dist/'manifest.json',compact(manifest(data)))
    launcher=replace(boot,WEB.encode(),digest.encode())
    put(runner/'play.mjs',launcher)
    status=subprocess.check_output(['node',runner/'play.mjs','--verify'],text=True,env=common).strip()
    assert status=='OK 101 '+digest
    oldweb=normalize(uiweb);newweb=normalize(data)
    assert oldweb.keys()==newweb.keys()
    for k,v in j(i/'preserved.json')['normalizedWebUnchanged'].items():assert sha(newweb[k])==v,k
    diff=changed(oldweb,newweb)
    assert all(k.endswith('.js') for k in diff)
    if reverse:assert data==uiweb and raw==web and launcher==uiboot and not diff
    else:
        assert 'assets/m02-dual-entry.js' in diff
        body=newweb['assets/m02-dual-entry.js']
        for token in ('目标车速','制动停车','m02SpeedPanel','跨栏下车','通道受阻','跨栏上车','请减速','建议制动','检查左侧干地','此处暂不可下车'):assert token.encode() in body,token
    assert inventory(code)==result and inventory(src)==base and inventory(r/'web')==web and h(z)==ZIP96 and h(zipfile)==UIZIP
    audit=dict(status='PASS',reference=UIWEB,baseWeb=WEB,baseSource=SRC,source=tree(result),sourceFiles=len(result),
         web=digest,rawWeb=webhash(raw),webBytes=sum(map(len,data.values())),files=len(data),patch=sha(window),lockPatch=sha(lockdiff),delta=sha(delta),
         changedSource={k:sha(result[k]) for k in changed(base,result)},sourceDiff=summary(base,result),unmodified=len(base)-len(changed(base,result)),
         privateGround=True,contentDiff=summary(oldweb,newweb),contentChanges=diff,unchangedByPath=sum(uiweb.get(k)==v for k,v in data.items()),
         flags=len(flags),effective=len(obs['effective']),observed=obs,lockEntries=73,exactReverse=reverse,tsc=not reverse,
         static=70,model=MODEL,runtime=17,runtimeSha256=RUNTIME,launcher=sha(launcher),verified=status,
         uiCSS=sha(css),uiBytes=len(css),uiZip=UIZIP,unchanged96=h(z),versions=cfg['versions'],upstream=len(inputs))
    save(dist/'result.json',audit)
    print(status,diff,flush=True)
if __name__=='__main__':build(sys.argv[1],*(Path(v).resolve() for v in sys.argv[2:]))
