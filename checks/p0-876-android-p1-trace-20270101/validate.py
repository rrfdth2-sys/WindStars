"""Apply A02 identity pins to the prior isolated QA rig. No Android build or device."""
import json, os, subprocess, sys
from pathlib import Path
from prepare import HERE, sha, fingerprint, put, swap, emit, BASE, OLD_VERSION, VERSION, OLD_ID, ID, BUILD, RECORDER, GAME, TOKEN
if not __debug__:raise RuntimeError('assertions required')

def verify_source(j):
    assert j['project']['app']==ID and j['project']['recorder']==RECORDER and j['project']['source']==GAME
    assert j['project']['entrySHA']=='cb70365d12a2bb8c5e959596f1511f0a4d9a8f391d3660bcacded28e8cbdc2e5'

def analyzer(t):
    old=(t/'kit/check-report.mjs').read_bytes()
    assert sha(old)=='4eb8453117f973d0a682e5f658be3272c7e500c8d9c6cdac2ddef179a906e67b'
    return swap(old,TOKEN)

def checks(work,web,platform,ecj,contract,out):
    verify_source(contract)
    assert fingerprint(platform)=='4566663c3876e022b4fa4ced8c8697c4ab1688267f090114fd92d027b32e619b'
    assert fingerprint(ecj)=='01f5a92ac19bb2b3bf85e295a68f2c73c264369109158b566ce9b490af982948'
    old=work/'original'
    t=work/'qa/trace'
    src=t/'kit'
    host=t/'candidate'
    game=host/'android/Game.java'
    assert fingerprint(game)==contract['android']['hostFiles']['Game.java']
    w=out/'temporary'
    logs=out/'proof'
    tests=w/'checks';classes=w/'classes';rig=w/'rig';samples=w/'samples'
    for d in [tests,logs,rig,samples]:d.mkdir(parents=True,exist_ok=False)
    def call(*args):
        env=dict(PATH=os.environ['PATH'],TMPDIR=str(w),HOME=str(w),LANG='C.UTF-8',PYTHONDONTWRITEBYTECODE='1')
        result=subprocess.run(args,cwd=w,env=env,text=True,capture_output=True,timeout=65)
        if result.returncode:
            print(result.stderr[-900:],file=sys.stderr)
            raise RuntimeError(f'QA failure in {Path(args[0]).name} / {Path(args[1]).name}')
        return result.stdout.strip()
    def py(name,*args):return json.loads(call(sys.executable,'-B',tests/name,*args))
    def install(name,body):
        put(tests/name,body)
    def original(name):return (src/name).read_bytes()
    for name in ['prepare.py','PortRig.java','android-port.mjs','ui.json']:
        install(name,original(name))
    assert original('android-port.mjs')==(host/'overlay/android-port.mjs').read_bytes()
    install('ui.mjs',swap(original('ui.mjs'),[('D876-A01',RECORDER)]))
    install('check-report.mjs',analyzer(t))
    oldWire=original('wire.mjs')
    case="assert(j.reason==='travel'&&j.status==='manual'&&!audit.review.length&&j.recorder==='D876-A01')"
    revised="""assert(!audit.review.length&&j.recorder==='D876-A02'&&j.frames.every(r=>r.region==='SYNTHETIC_FIXTURE'))
 if(name==='synthetic-manual')assert(j.reason==='manual'&&j.status==='complete'&&audit.completeWindow&&j.frames.length===100)
 else assert(j.reason==='travel'&&j.status==='manual'&&!audit.completeWindow&&j.frames.length===4&&audit.landing.length===1)"""
    install('wire.mjs',swap(oldWire,[("['night-recess','east-channel']","['synthetic-manual','synthetic-landing']"),(case,revised)]))
    compile_src=original('compile-check.py')
    assert compile_src.count(OLD_VERSION.encode())==3 and compile_src.count(OLD_ID.encode())==1
    install('compile-check.py',compile_src.replace(OLD_VERSION.encode(),VERSION.encode()).replace(OLD_ID.encode(),ID.encode()))
    once=original('callbacks.py')
    install('callbacks.py',swap(once,[(fingerprint(old/'candidate/android/Game.java'),fingerprint(game))]))
    # Exercise the A01 rejection harness, including both unmodified A01 fixture documents.
    source=(old/'RejectPrior.java').read_text()
    prev='9040000a2119be6af4e44487781c897398890d60aab8d9d20800bdeac1a523b3'
    for a,b in TOKEN:source=source.replace(a,b)
    source=source.replace(prev,BASE).replace('CloudBrook-876','DryBank-876').replace('C876-A01','D876-A01')
    label='        String id=args[1];'
    assert source.count(label)==1
    source=source.replace(label,label+'''
        if(args.length==3 && args[2].equals("reject")){
            feed(s,id,false);
            System.out.println("rejected original A01");
            return;
        }''')
    install('RejectPrior.java',source.encode())
    save=json.loads(call('node',HERE/'save-menu.mjs',web))
    assert save['entry']==contract['project']['entrySHA'] and save['protectedKeys']==24
    emit(logs/'save-menu.json',save)
    call('node',tests/'ui.mjs',host/'overlay',logs/'ui.json')
    ui=json.loads((logs/'ui.json').read_bytes())
    assert ui==json.loads(original('ui.json')) and len(ui['tests'])==28
    present=json.loads(call('node',HERE/'compiled.mjs',web,tests,samples))
    assert present['matchingCases']==28 and present['noticesEqual'] and present['input']==contract['project']['entrySHA']
    emit(logs/'compiled.json',present)
    metric=json.loads(call('node',HERE/'metric-tests.mjs',tests,samples,old/'samples'))
    assert metric['excludedSynthetic'] and len(metric['invalid'])==9 and len(metric['held'])==11
    emit(logs/'metrics.json',metric)
    java=py('compile-check.py',host,platform,ecj,classes)
    assert java['package']==ID and java['version']==VERSION and java['classes']==16 and not java['apk']
    assert java['host']==contract['android']['after']
    emit(logs/'java.json',java)
    call('java','-Xmx192m','-jar',ecj,'-1.8','-proc:none','-encoding','UTF-8','-classpath',classes,'-d',rig,tests/'PortRig.java',tests/'RejectPrior.java')
    cp=os.pathsep.join(map(str,[rig,classes]))
    def port(name,*args):return call('java','-Xmx96m','-cp',cp,'art.windstars.realm.'+name,*args)
    assert port('PortRig')=='contract-ok'
    accepted=[];rejected=[]
    for x in present['samples']:
        p=samples/(x['kind']+'.json')
        assert fingerprint(p)==x['sha256']
        receipt=port('RejectPrior',p,json.loads(p.read_bytes())['id'])
        assert receipt=='accepted current, rejected previous source, build, recorder, and wrong record id'
        accepted.append(dict(kind=x['kind'],result=receipt))
    for slug in ['east-channel','night-recess']:
        p=old/'samples'/(slug+'.json')
        j=json.loads(p.read_bytes())
        assert j['recorder']=='D876-A01'and j['source']==BASE
        assert port('RejectPrior',p,j['id'],'reject')=='rejected original A01'
        rejected.append(dict(prior=slug,sha256=fingerprint(p),accepted=False))
    emit(logs/'identity-test.json',dict(synthetic=accepted,prior=rejected,portContract=True))
    call('node',tests/'wire.mjs',cp,samples,logs/'wire.json')
    wire=json.loads((logs/'wire.json').read_bytes())
    assert len(wire['results'])==2
    for x,j in zip(present['samples'],wire['results']):
        assert x['kind']==j['name'] and x['sha256']==j['sha'] and x['bytes']==j['bytes']
        assert j['javaByteEqual'] and j['replies'][-2:]==['picker','written']
        assert len(j['commands'])==1+(j['bytes']+24575)//24576
    cb=py('callbacks.py',game,classes,ecj,w/'mocks')
    assert cb==json.loads(original('callbacks.json')) and len(cb['checks'])==19
    emit(logs/'callbacks.json',cb)
    assert not any(f.suffix in ('.apk','.aab','.dex') for f in w.rglob('*'))
    print('Compiled menus, A02 DOM, JVM classes, simulated system and 1 / multiple block wire tests OK.',flush=True)

def refusals(work,inputs,tree):
    from prepare import check_tree,new_output,verify_input,with_css,CSS,supplemental,LOCK
    check_tree(tree)
    results=[]
    def reject(label,fn):
        try:fn()
        except AssertionError:
            results.append(label)
            return
        raise RuntimeError('negative check was accepted: '+label)
    cssPath='app/src/main/assets/'+CSS
    delta=supplemental(inputs[3])['P1-Driving-QA/p1-driving.css']
    reject('duplicate-driving-css',lambda:with_css({CSS:tree[cssPath]},delta))
    reject('original-name-as-output',lambda:new_output(work/'original'))
    reject('occupied-directory',lambda:new_output(work))
    reject('wrong-input-order',lambda:verify_input('P1',inputs[3]))
    forged=work/'wrong-hash.sample'
    put(forged,b'X'*LOCK['Driving'][0])
    reject('correct-size-wrong-sha',lambda:verify_input('Driving',forged))
    reject('untracked-host-file',lambda:check_tree(tree|{'app/unknown':b'x'}))
    reject('missing-css',lambda:check_tree({k:v for k,v in tree.items()if k!=cssPath}))
    reject('wrong-application-id',lambda:check_tree(tree|{'app/build.gradle':tree['app/build.gradle'].replace(ID.encode(),OLD_ID.encode())}))
    for suffix in ('FrameTransfer.java','Game.java',cssPath, 'AndroidManifest.xml'):
        key,=[k for k in tree if k.endswith(suffix)]
        reject('changed-'+key.split('/')[-1],lambda:check_tree(tree|{key:tree[key]+b'x'}))
    check_tree(tree)
    return {'reject':results,'verifiedUnmodified':True}
