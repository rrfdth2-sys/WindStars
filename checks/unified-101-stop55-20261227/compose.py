"""Use the original M02-55 hunks against 101. All writes target fresh private directories."""
from integrate import *
import sys,shutil
here=Path(__file__).resolve().parent
BASE='265dac881320994b94d4ee63484d23b1f5891347cb941bd4da7ba024052cb0a8'
WEB='f9a8542d362e46d64a28b9d1697fc024514d508d6a348353eda0964a1748e525'
FLAG='WS_M02_PRIVATE_DRY_GROUND'
MAIN='src/main.ts'
CONFIG='vite.m02-world.config.ts'
DRY='src/cartography/m02-dry-step.ts'
FILES=[MAIN,CONFIG,RIDE]
def build(phase,a,m52,m53,b,c,up,z,work):
    t=a/'checks/unified-96-speed53-20261227';f=a/'private/merge/candidate';u=b/'checks/m02-55-69';v=c/'checks/m02-56-69'
    base=m52/'base';src=f/'coach';candidate=work/'candidate';reverse=work/'reverse'
    for rec in j(here/'upstream.json'):
        d,k=rec['path'].rsplit('/',1) if '/' in rec['path'] else ('','DEVELOPMENT_PROGRESS.md')
        folder={'':a,t.name:t,u.name:u,v.name:v,up.name:up}[d.split('/')[-1]]
        blob=(folder/k).read_bytes()
        assert sha1(b'blob '+str(len(blob)).encode()+b'\0'+blob).hexdigest()==rec['blob'],k
    ref=inventory(src);meta=j(t/'build.json');web=inventory(f/'runner/web');runtime=inventory(f/'runner/runtime')
    assert meta==j(f/'result.json') and tree(ref)==meta['source']==BASE and len(ref)==853
    assert len(web)==101 and webhash(web)==h(f/'manifest.json')==meta['web']==WEB
    boot=pin(f/'runner/play.mjs',meta['launcher'])
    assert h(z)==ZIP96 and webhash(runtime)==RUNTIME and len(runtime)==17
    fixed={k:v for k,v in web.items() if k!='index.html' and not k.startswith('assets/')}
    assert len(fixed)==70 and sha(fixed['liora.glb'])==MODEL and inventory(a/'private/merge/public')==fixed
    r53=inventory(m53/'coach');r55=inventory(b/'local/on2/coach');m55=j(u/'build.json')['on']
    assert tree(r53)==m55['baseSource'] and tree(r55)==m55['source']
    assert sorted(FILES+[DRY])==changed(r53,r55) and all(sha(r55[k])==v for k,v in m55['changedSource'].items())
    assert not set(changed(r53,ref)).intersection(changed(r53,r55))
    assert ref[CSS]==r53[CSS] and ref[CHOICE]==r53[CHOICE] and ref[TOOL]==r53[TOOL]
    assert all(ref[k]==r53[k] for k in FILES) and DRY not in ref
    overlay=(u/'overlay.patch').read_bytes()
    assert re.findall(rb'^--- a/(.*)$',overlay,re.M)==[k.encode() for k in FILES]
    assert overlay.count(b'\n@@ ')==11
    old,proofs=proof(ref)
    assert len(proofs['files'])==71 and proofs['flags']==meta['observed']['flags']==j(f/'flags.json')
    assert all(sha(ref[k])==v for k,v in proofs['files'].items())
    assert sorted(set(proofs['files'])&set(FILES))==sorted([MAIN,RIDE])
    assert FLAG not in proofs['flags'] and proofs['flags'][KEY]=='1'
    proofs['flags'][FLAG]='1'
    for k in [MAIN,RIDE,CONFIG,DRY]:proofs['files'][k]=sha(r55[k])
    new=json.dumps(proofs,indent=2,ensure_ascii=False)
    expected={**ref,**{k:r55[k] for k in FILES+[DRY]},LOCK:ref[LOCK].replace(old.encode(),new.encode())}
    assert proof(expected)==(new,proofs) and all(sha(expected[k])==v for k,v in proofs['files'].items())
    delta=changed(ref,expected)
    assert delta==sorted(FILES+[DRY,LOCK]) and len(expected)==854
    cfg=json.loads(pin(base/'recipe.json','ddb196216162d709f2f1c582aaf5440b42f73c7e8ad45ac09856a6d355d5d519'))
    assert subprocess.check_output(['node','-v']).strip()==b'v24.24.0'
    for k,val in cfg['versions'].items():assert j(src/'node_modules'/k/'package.json')['version']==val
    for k,val in cfg['pinnedThree'].items():assert h(src/'node_modules/three'/k)==val
    def clone(root,origin,table):
        root.mkdir(parents=True)
        for k,val in table.items():
            if k in delta:put(root/k,val)
            else:link(origin/k,root/k)
        deps=root/'node_modules';deps.mkdir()
        for p in (src/'node_modules').iterdir():
            if not p.name.startswith('.'):(deps/p.name).symlink_to(p.resolve(),target_is_directory=True)
        assert inventory(root)==table
    def apply(root,diff,rev=False):
        for check in (True,False):
            subprocess.run(['git','apply','--no-index','--whitespace=error-all',*(['-R'] if rev else []),*(['--check'] if check else []),'-'],
                  cwd=root,input=diff,env=env(work),check=True)
    code=candidate/'coach';rc=reverse/'coach'
    lockdiff=patch({LOCK:ref[LOCK]},{LOCK:expected[LOCK]})
    add=b''.join(difflib.diff_bytes(difflib.unified_diff,[],pin(u/'m02-dry-step.ts',sha(r55[DRY])).splitlines(True),fromfile=b'/dev/null',tofile=('b/'+DRY).encode()))
    diff=overlay+add+lockdiff
    if phase=='compose':
        assert not work.exists()
        clone(code,src,ref)
        apply(code,diff)
        assert inventory(code)==expected
        put(work/'delta.local.patch',diff)
        clone(rc,code,expected)
        apply(rc,diff,True)
        save(work/'source.json',dict(status='PASS',baseSource=BASE,baseWeb=WEB,source=tree(expected),sourceFiles=len(expected),modified=summary(ref,expected),
             previousCommon=summary(r53,r55),overlapWith101vs53=[],patchHunks=11,overlay=sha(overlay),lockDelta=sha(lockdiff),delta=sha(diff),
             sharedWithSpeed=[RIDE],unchanged=849,unchangedCSS=sha(ref[CSS]),unchangedSpeed=sha(ref[CHOICE]),flags=len(proofs['flags']),
             lockEntries=len(proofs['files']),updatedPins=[MAIN,RIDE],newPins=[CONFIG,DRY],newFlag=FLAG,
             base55=tree(r55),base53=tree(r53),reverse=tree(inventory(rc)),archive96=h(z),versions=cfg['versions'],upstream=len(j(here/'upstream.json'))))
        for k in fixed:link(f/'runner/web'/k,work/'public'/k)
    assert inventory(rc)==inventory(src)==ref and inventory(code)==expected and inventory(work/'public')==fixed
    assert (work/'delta.local.patch').read_bytes()==diff
    print('COMPOSED',tree(expected),'REVERSED',tree(ref),flush=True)
    if phase=='compose':return
    assert phase in ('candidate','reverse')
    active=phase=='candidate';out=work/phase;root=out/'coach';runner=out/'runner';runner.mkdir()
    flags=proof(inventory(root))[1]['flags']
    assert flags==meta['observed']['flags']|({FLAG:'1'} if active else {})
    save(out/'flags.json',flags)
    pub=work/'public'; disk=base/'inputs/field-habitat-v1/districts.json';flora=base/'inputs/flora.json'
    assert h(disk)=='5f8dda3f718691496ee73b17378a9d4e8ba35e2ba39e227682b01fe52da21fd4'
    assert h(flora)=='6dfcb5e33583a30bc7e730e3010c4a9a2188f3e94e620caf76ce272f26685b5c'
    common=env(out)
    venv={**common,**flags,'WS_M04_69':'1','NODE_ENV':'production','WS_M02_DISTRICTS':str(disk),
          'WS_M02_DISTRICT_SHA256':h(disk),'WS_M02_PUBLIC':str(pub),'WS_PRIVATE_C03_MODEL':str(pub/'liora.glb'),
          'WS_U01_FLORA_INSTANCES':str(flora),'WS_U01_FLORA_SHA256':h(flora),
          'WS_U01_RETURN_COLD':h(pub/'v01f/return-closed.json'),'WS_M02_SHAFT_PIN':h(pub/'v01f/ridge-tide-site.json'),
          'WS_U01_RETURN_MOUTH_PILOT':'lap'}
    for k in 'M02_UNIFIED M02_DUAL M02_THROUGH U01_JOINT U01_G U01_REGIONAL U01_NORTH U01_SIGHT U01_V2_COPY U01_G_MANUAL_LIFT U01_G_S43'.split():venv['WS_'+k]='1'
    assert not any(root.glob('.env*'))
    subprocess.run(['node','node_modules/typescript/bin/tsc','--noEmit','--pretty','false'],cwd=root,env=common,check=True)
    subprocess.run(['node',up/'observe.mjs',runner,out/'flags.json','B'],cwd=root,env=venv,check=True)
    obs=j(runner/'observed.json')
    values=meta['observed']['effective']|({'VITE_'+FLAG:'1'} if active else {})
    assert obs==meta['observed']|dict(flags=flags,effective=values,config=h(root/CONFIG),transformedMain=obs['transformedMain'])
    assert (obs['transformedMain']!=meta['observed']['transformedMain'])==active
    assert len(values)==54+int(active) and len(flags)==37+int(active)
    for k in fixed:link(pub/k,runner/'web'/k)
    for k in runtime:link(f/'runner/runtime'/k,runner/'runtime'/k)
    files=inventory(runner/'web');digest=webhash(files)
    assert len(files)==101 and inventory(runner/'runtime')==runtime and all(files[k]==data for k,data in fixed.items())
    assert (digest!=WEB)==active
    put(out/'manifest.json',compact(manifest(files)))
    launcher=boot
    if active:
        for before,after in [(WEB,digest),('R8-96-Speed53-Isolated','R8-101-Stop55-Isolated'),('R8-96 Speed53','R8-101 Stop55')]:
            assert before.encode() in launcher
            launcher=launcher.replace(before.encode(),after.encode())
    put(runner/'play.mjs',launcher)
    status=subprocess.check_output(['node',runner/'play.mjs','--verify'],text=True,env=common).strip()
    assert status=='OK 101 '+digest
    orig,fresh=normalize(web),normalize(files)
    content=changed(orig,fresh);same=sum(web.get(k)==val for k,val in files.items())
    assert orig.keys()==fresh.keys() and all(k.endswith('.js') for k in content)
    assert orig['assets/index.css']==fresh['assets/index.css']
    if active:
        body=fresh['assets/m02-dual-entry.js']
        for token in ('目标车速','制动停车','m02SpeedPanel','跨栏下车','通道受阻','跨栏上车'):assert token.encode() in body,token
    else:assert files==web and launcher==boot and same==101 and obs==meta['observed']
    assert inventory(root)==(expected if active else ref)
    audit=dict(status='PASS',reference=WEB,baseSource=BASE,source=tree(inventory(root)),web=digest,webBytes=sum(map(len,files.values())),delta=sha(diff),
          changedSource={k:sha(expected[k]) for k in delta} if active else {},privateGround=active,
          contentChanges=content,contentDiff=summary(orig,fresh),unchangedByPath=same,referencesOnly=101-same-len(content),
          flags=len(flags),effective=len(values),observed=obs,exactReverse=not active,tsc=True,files=101,model=MODEL,static=70,
          runtime=17,runtimeSha256=RUNTIME,launcher=sha(launcher),verified=status,selector='WS_M04_69=1')
    save(out/'result.json',audit)
    assert inventory(src)==inventory(rc)==ref and inventory(code)==expected and h(z)==ZIP96 and inventory(f/'runner/web')==web
    print(status,content,flush=True)
if __name__=='__main__':build(sys.argv[1],*(Path(x).resolve() for x in sys.argv[2:]))
