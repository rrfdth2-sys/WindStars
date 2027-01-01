"""Derive the A02 QA source tree from four immutable inputs. No Gradle, package, device or profile."""
import base64, hashlib, importlib.util, io, json, os, platform, re, shutil, subprocess, sys, tempfile, zipfile, zlib
from pathlib import Path, PurePosixPath
from xml.etree import ElementTree as ET
if not __debug__: raise RuntimeError('assertions required')
os.umask(0o077)
HERE=Path(__file__).resolve().parent
LOCK={
    'DryBank':(104604866,'45ecc5a4fc16d823e3a4f71c67a9f10356fd06cd56e97d6656484553a489b7ef'),
    'Trace1':(226920,'e501ddf15b647c86055567bd56bb24957b9be76aeb1b41c4a56fd9879d9a7170'),
    'P1':(29287,'64a998b097fcea18b7340221f4352bee14a9c948b0d2e07b6f16200e2754b475'),
    'Driving':(9148,'6bdf95e59194e58b904df7e1d4355356fa6d8f6b3cadf911c34e581199a955af')}
A01='WindStars-K876-DryBank-Android-Trace-Source-HOLD-20261231/'
BASE='34267cc88a3c14bd32276e876be7d350b503556814c215638df50d0540e6d145'
P1='c8a619c21827407fa3c4d51792795da5fc941d608651bffab60b87bb9d20f83b'
GAME='906370fc1e32ea02dfb4cc3952fe2e159cd37da4e4099956779bed46de560c95'
PWEB='bc7f199266391203cc86571ac11913f7cdd2c73a2b9fce0e4076f295886365a9'
GWEB='61871e5a08240f0b2014306e0e886a54e9c8dc8874f5b91cf5b6464734653d3e'
ORIGINAL='ef45d275c070f5664989a77ab46bea5090596f837c84bb0543fefb0e45cae064'
MANAGE='src/core/manage.ts'
STYLE='src/style.css'
CSS='assets/index-7VF0IE2q.css'
OLD_ID='art.windstars.drybank876.trace1'
ID='art.windstars.drybank876.trace2'
OLD_VERSION='876.DryBank.Trace.1'
VERSION='876.DryBank.P1.Trace.2'
RECORDER='D876-A02'
BUILD='DryBank-876-P1-Driving'
PREFIX='windstars.drybank876.trace2.'
STORE='windstars.content.1.drybank876-trace2'
TOKEN=[('DryBank-876',BUILD),('D876-A01',RECORDER),(BASE,GAME)]
sha=lambda b:hashlib.sha256(b).hexdigest()
def fingerprint(f):
    with f.open('rb')as s:return hashlib.file_digest(s,'sha256').hexdigest()
def safe(k):
    assert str(PurePosixPath(k))==k and not k.startswith('/') and '..' not in k.split('/')
    assert not any(c in k for c in ['\\',':','\x00']) and not re.search(r'(?i)\.(apk|dex|aab|keystore|jks|pem|p12|key|pfx)$',k)
    return k
def put(f,b):
    f.parent.mkdir(exist_ok=True,parents=True)
    with f.open('xb')as g:g.write(b)
def emit(f,obj):put(f,(json.dumps(obj,sort_keys=True,ensure_ascii=False,indent=1)+'\n').encode())
def verify_input(k,f):
    size,digest=LOCK[k]
    assert f.is_file() and not f.is_symlink() and f.stat().st_size==size and fingerprint(f)==digest,k
def swap(data,pairs):
    s=data.decode()
    for a,b in pairs:
        assert s.count(a)==1 and a!=b,(a,s.count(a))
        s=s.replace(a,b)
    # Reverse in the opposite order and require the exact original.
    rev=s
    for a,b in reversed(pairs):
        assert rev.count(b)==1,(b,rev.count(b))
        rev=rev.replace(b,a)
    assert rev.encode()==data
    return s.encode()
def supplemental(archive):
    with zipfile.ZipFile(archive)as z:
        names=z.namelist()
        assert len(names)==len(set(names))
        top,=[n[:-10] for n in names if n.endswith('/SHA256SUMS')]
        assets={safe(n[len(top):]):z.read(n) for n in names if n.startswith(top)}
        assert len(assets)==len(names)
        for row in assets['SHA256SUMS'].decode().splitlines():
            digest,rel=row.split('  ',1)
            assert sha(assets[rel])==digest
        return assets
def p1_reference(r,stock,files):
    assert sorted(k for k in files if k.startswith('Add/'))==['Add/'+n for n in ('Play-Desktop.cmd','desktop-save.mjs','desktop-update.json','desktop.mjs')]
    payload=files['Add/desktop-update.json']
    assert sha(payload)=='f122ecb24633e479064dd3dc2876cf8159dea3a72f9c67fae1db62bcf55a7d56'
    assert sha(files['Add/desktop-save.mjs'])=='c2e2060d3b51c515646df989dd33cdfabebb79e1b985f8553903de08ce81305e'
    # The launcher and its desktop save helper are inputs to identity checks only.
    table=json.loads(payload)
    assert len(table)==15 and len(stock)==101 and r.manifest(stock)==r.WEB
    final=dict(stock); changed=set()
    for old,new,size,digest,blocks in table:
        assert old in stock and old in final and new not in changed
        prior=final.pop(old)
        assert new not in final and len(blocks)==(size+24575)//24576
        buffers=[]
        for i,part in enumerate(blocks):
            start=24576*i
            dec=zlib.decompressobj(zdict=prior[max(0,start-1024):start+24576+1024])
            buf=dec.decompress(base64.b64decode(part,validate=True),24577)
            assert dec.eof and not dec.unconsumed_tail and not dec.unused_data and len(buf)==min(size-start,24576)
            buffers.append(buf)
        final[safe(new)]=b''.join(buffers)
        assert sha(final[new])==digest
        changed.add(new)
    assert len(final)==101 and r.manifest(final)==PWEB
    return final
def with_css(web,delta):
    assert sha(delta)=='42966cf0280665831c68cdbcff17983f2ffbcc98d1153c78da5ace4981f4107b' and len(delta)==674
    assert sha(web[CSS])=='cd8d22e1112e04d76d96251841c5d5623cd6d237a3df7e091b1bda49df532f72' and delta not in web[CSS]
    edited=web[CSS]+b'\n'+delta
    assert sha(edited)=='997a13a8a9c72a551c9af25dafc4361b89f6dd7dcbd18e4c447998b8e8b86afa'
    return web|{CSS:edited}
def patch_game(r,job,delta):
    base=job/'brook/coach';a=r.by(base)
    assert r.dig(a)==BASE and len(a)==876
    patch=(HERE/'preview.patch').read_bytes()
    assert sha(patch)=='2d7f789049a30340bd2286cf82bb060e66d40bd9952e8a9b8087acf823f7dab7'
    r.apply(base,patch,'--check');r.apply(base,patch)
    b=r.by(base)
    assert b.keys()==a.keys() and [k for k in b if b[k]!=a[k]]==[MANAGE] and r.dig(b)==P1
    r.apply(base,patch,'--check',ok=False)
    r.apply(base,patch,'-R');assert r.by(base)==a
    r.apply(base,patch);assert r.by(base)==b
    # Driving QA appends CSS at serving time. Check its equivalent canonical source as well.
    c=b|{STYLE:b[STYLE]+b'\n'+delta}
    assert r.dig(c)==GAME and len(c)==876 and sha(c[STYLE])=='9210c56eb142e7df424c70e00fe6a5c2b0a7b6dc992db0bf0afb6a23a5457865'
    assert c[STYLE][:-len(delta)-1]==a[STYLE] and c[MANAGE]==b[MANAGE]
    assert sorted(k for k in c if c[k]!=a[k])==[MANAGE,STYLE]
    keep={k:sha(c[k])for k in ('src/core/files.ts','src/core/save.ts','src/core/m02-save-scope.ts','src/core/u01-v2-copy.ts','src/perf-travel.ts','src/physics.ts','src/main.ts')}
    assert all(sha(a[k])==v for k,v in keep.items())
    return dict(canonical=r.dig(c),prior=r.dig(a),compilerInput=r.dig(b),patch=sha(patch),reversed=True,duplicateRejected=True,
        changes={k:[sha(a[k]),sha(c[k])]for k in (MANAGE,STYLE)},retained=keep)
def original(r,proj,w,a01,root):
    trace=a01/'inputs/TraceSource.zip'
    assert r.inventory(a01,'CONTENTS.sha256')==42 and r.h(trace)==r.TRACE
    t,proof=r.original(w,trace,root)
    oldHost=r.by(t/'candidate/android')
    proj.check_android(oldHost)
    assert r.read(a01/'project.json')['sha256Tree']==ORIGINAL
    assert r.read(a01/'source.json')['rebase']==proof
    for folder in ['android','overlay']:
        assert r.by(a01/'candidate'/folder)==r.by(t/'candidate'/folder)
    return t,proof
def make_a02(r,t):
    root=t/'candidate'
    before=r.by(root/'android')
    patches={'AndroidManifest.xml':[(OLD_ID,ID),(OLD_VERSION,VERSION),('风与群星 · 地湖逐帧','风与群星 · 地湖 P1 逐帧')],
        'Game.java':[(OLD_VERSION,VERSION)],'FrameTransfer.java':TOKEN}
    for name,pairs in patches.items():(root/'android'/name).write_bytes(swap(before[name],pairs))
    after=r.by(root/'android')
    assert len(after)==4 and after['res/drawable/star.xml']==before['res/drawable/star.xml']
    assert b'addJavascriptInterface' not in after['Game.java'] and b'uses-permission' not in after['AndroidManifest.xml']
    for token in ('"windstars-frame-v1"','"windstars-export-v1"','Intent.ACTION_OPEN_DOCUMENT','game.loadUrl(ROOT+"index.html")'):
        assert token.encode() in after['Game.java']
    mark=root/'overlay'
    original_overlay=r.by(mark)
    ob=original_overlay['overlay.mjs']
    assert ob.count(b'windstars.drybank876.trace1.')==3 and ob.count(b'.drybank876-trace1')==1
    updated=ob.replace(b'windstars.drybank876.trace1.',PREFIX.encode()).replace(b'.drybank876-trace1',b'.drybank876-trace2')
    assert updated.replace(b'trace2',b'trace1')==ob
    (mark/'overlay.mjs').write_bytes(updated)
    (mark/'frame-core.mjs').write_bytes(swap(original_overlay['frame-core.mjs'],TOKEN))
    assert r.h(mark/'android-port.mjs')==r.h(t/'kit/android-port.mjs')
    witness=r.read(root/'restore.json')
    assert witness['candidate']==r.dig(before)
    (root/'restore.json').write_text(json.dumps(witness|dict(candidate=r.dig(after),old=r.dig(before),patch=None)))
    return dict(before=r.dig(before),after=r.dig(after),hostFiles=r.hashes(after),originalOverlay=r.hashes(original_overlay),
        overlayFiles=r.hashes(r.by(mark)),transportUnchanged=True,reversible=True)
def build_web(r,w,t,kit,job,clean):
    # Reuse the exact locked Vite builder. The base player verification remains DryBank.
    stage=w/('plain' if clean else 'instrumented')
    stage.mkdir()
    plugin=t/'candidate/overlay'
    raw=(plugin/'build.py').read_bytes()
    assert sha(raw)=='8ef55b00863a93aa72e468e08d6b4c5cd972468270fe78d7411b069a956b131e'
    text=swap(raw,[(BASE,P1)]).decode()
    if clean:
        line,=[k for k in text.splitlines() if k.startswith(' adjusted=')]
        text=text.replace(line,' adjusted=hook.encode()')
    tool=stage/'observer'
    for k,v in r.by(plugin).items():put(tool/k,text.encode() if k=='build.py' else v)
    try:r.call(w,sys.executable,'-B',tool/'build.py',kit,job,stage,'build')
    except Exception:
        log=stage/'build/compile.log'
        if log.exists():print(log.read_text()[-1250:],file=sys.stderr)
        raise
    loc=stage/'build'
    note=r.read(loc/'trace-build.json')
    files=r.by(loc/'web')|r.by(job/'public')
    assert len(files)==101 and note['fixed']==70 and note['source']==P1 and note['raw']==r.WEB
    assert r.manifest(files)==note['observed'] and note['proof']==r.h(loc/'observed.json')==r.SETTINGS
    assert r.dig(r.by(job/'brook/coach'))==P1
    flags=r.read(loc/'observed.json')['effective']
    assert len(flags)==57 and all(flags[k]=='1'for k in ('VITE_WS_PRIVATE_FULL_PERF','VITE_WS_PRIVATE_P0_BENCH55','VITE_WS_U01_V2_COPY','VITE_WS_M02_UNIFIED'))
    return files,note,sha(text.encode()),loc
def project_tree(r,proj,t,web,contract):
    assert len(web)==101
    fixed={k:v for k,v in web.items() if k!='index.html' and not k.startswith('assets/')}
    assert len(fixed)==70 and r.manifest(fixed)==r.FIXED
    host=r.by(t/'candidate/android')
    assert r.dig(host)==contract['after']
    module=swap(proj.MODULE,[(OLD_ID,ID),(OLD_VERSION,VERSION)])
    settings=swap(proj.SETUP,[('WindStarsDryBankTrace','WindStarsDryBankP1Trace')])
    assert b"namespace 'art.windstars.realm'" in module and b'versionCode 1' in module and b'compileSdk 35' in module
    xml=host['AndroidManifest.xml']
    token=(' package="'+ID+'"').encode()
    assert xml.count(token)==1
    host['AndroidManifest.xml']=xml.replace(token,b'',1)
    assert host['AndroidManifest.xml'].replace(b' android:versionCode=',token+b' android:versionCode=',1)==xml
    assert 'package' not in ET.fromstring(host['AndroidManifest.xml']).attrib
    tree={'settings.gradle':settings,'app/build.gradle':module}
    tree.update({proj.path(k):v for k,v in host.items()})
    tree.update({proj.FILES+k:v for k,v in web.items()})
    assert len(tree)==107 and not any(k.endswith(('.mjs','.cmd','.exe','.class')) for k in tree)
    scripts=b'\n'.join(v for k,v in web.items()if k.endswith('.js'))
    for v in ('windstars-frame-v1','windstars-export-v1',BUILD,RECORDER,GAME,PREFIX+'m02-unified-yard.park.v1','.drybank876-trace2','ws-frame-land'):
        assert v.encode() in scripts,v
    for v in ('CPUOnly','__snap=','__boot=','armLanding:','windstars.drybank876.trace1.','.drybank876-trace1',
              'windstars.mirror-perf.127k.','.mirror-perf-127k','D876-A01','C876-A01',BASE,
              'desktop-save.mjs','desktop-update.json','driving.mjs','ws-frame-receipt','__wsScenario'):
        assert v.encode() not in scripts,v
    assert scripts.count(b'windstars-frame-v1')==scripts.count(b'windstars-export-v1')==1
    name,=[k for k in web if k.startswith('assets/index-')and k.endswith('.js')]
    assert name.encode()in web['index.html']
    return tree,dict(files=107,sha256Tree=r.dig(tree),sha256Manifest=r.manifest(tree),assets=101,
       assetBytes=sum(map(len,web.values())),web=r.manifest(web),entry=name,entrySHA=sha(web[name]),art=r.FIXED,
       app=ID,version=VERSION,code=1,recorder=RECORDER,build=BUILD,source=GAME,packageBuilt=False,device='NOT RUN')
def recover(w,args):
    dry,android,p1,drive=args
    for k,v in zip(LOCK,args):verify_input(k,v)
    assert shutil.disk_usage(w).free>950*1024**2 and not os.statvfs(w).f_flag&os.ST_NOEXEC
    assert platform.system()=='Linux' and platform.machine()=='x86_64'
    a01=w/'original'
    with zipfile.ZipFile(android) as z:
        assert len(z.namelist())==len(set(z.namelist()))==43
        for k in z.namelist():
            assert k.startswith(A01)
            put(a01/safe(k[len(A01):]),z.read(k))
    sys.path.insert(0,str(a01))
    import rebase as r,project as proj
    assert r.here==proj.here==a01 and r.ROOT==BASE
    assert r.call(w,'node','-v')=='v24.24.0'
    stage=w/'qa';stage.mkdir()
    t,proof=original(r,proj,w,a01,stage)
    kit,job,info=r.drybank(w,dry)
    delta=supplemental(drive)['P1-Driving-QA/p1-driving.css']
    expected=p1_reference(r,r.by(job/'CloudBrook-Private/web'),supplemental(p1))
    delivered=with_css(expected,delta)
    assert r.manifest(delivered)==GWEB
    src=patch_game(r,job,delta)
    assert len([k for k in r.by(job/'brook/coach')if k.startswith('src/')])>50
    print('Input hashes, original A01, locked 876 files, P1 rollback and independently decoded Driving Web OK',flush=True)
    clean,cleanNote,plainHash,plain=build_web(r,w,t,kit,job,True)
    assert clean==expected and with_css(clean,delta)==delivered
    print('Clean P1 Web and all 101 Driving assets exact',flush=True)
    changes=make_a02(r,t)
    diag,diagNote,traceHash,raw=build_web(r,w,t,kit,job,False)
    candidate=with_css(diag,delta)
    fixed=dict((k,v)for k,v in delivered.items()if not k.startswith('assets/') and k!='index.html')
    assert len(fixed)==70 and fixed.items()<=candidate.items()
    assert candidate[CSS]==delivered[CSS]
    tree,result=project_tree(r,proj,t,candidate,changes)
    assert r.dig(r.by(job/'brook/coach'))==P1
    assert r.manifest(r.by(job/'CloudBrook-Private/web'))==r.WEB
    for k,v in zip(LOCK,args):verify_input(k,v)
    data=dict(inputs=LOCK,source=src,sourceLocks=info,releaseReference=dict(p1=PWEB,driving=GWEB,allByteMatched=len(clean),
       css=sha(delta),cssAfter=sha(delivered[CSS]),normalizedStyle=src['changes'][STYLE][1],untouchedArt=len(fixed),
       noDesktopHost=True,cleanBuilder=plainHash,traceBuilder=traceHash,traceBeforeCSS=diagNote['observed']),
       originalProject=ORIGINAL,android=changes,project=result)
    return r,t,job,kit,a01,tree,data
def measure(tree):
    treeHash=hashlib.sha256()
    objects=[]
    for k,b in sorted(tree.items()):
        treeHash.update(safe(k).encode()+b'\0'+b+b'\0')
        objects.append(dict(name=k,bytes=len(b),sha256=sha(b)))
    return treeHash.hexdigest(),sha(json.dumps(objects,separators=(',',':'),ensure_ascii=False).encode())
def check_tree(tree):
    assert len(tree)==107 and all(not k.startswith('.') for k in tree)
    ref=contract()['project']
    assert measure(tree)==(ref['sha256Tree'],ref['sha256Manifest'])
    web={k[20:]:v for k,v in tree.items() if k.startswith('app/src/main/assets/')}
    assert len(web)==101 and measure(web)[1]==ref['web'] and sha(web[ref['entry']])==ref['entrySHA']
    assert sum(map(len,web.values()))==ref['assetBytes']
    assert measure({k:v for k,v in web.items()if k!='index.html' and not k.startswith('assets/')})[1]==ref['art']
    return ref
def validate_installed_tree(path):
    assert path.is_dir() and not path.is_symlink()
    files={}
    for item in path.rglob('*'):
        assert not item.is_symlink()
        if item.is_dir():continue
        assert item.is_file() and item.stat().st_size<=30*1024*1024
        files[safe(item.relative_to(path).as_posix())]=item.read_bytes()
    return check_tree(files)
def contract():
    f=HERE/'contract.json'
    assert fingerprint(f)=='309d9974ec998bbbda77a6da16653ecad1a3d1d7385d292cfd5d7924c474616a'
    return json.loads(f.read_bytes())
def new_output(path):
    assert not path.exists() and not path.is_symlink() and path.parent.is_dir() and not path.parent.is_symlink()
def rollback(r,job,t,kit,old,w):
    # Replay rollback only on ephemeral copies after A02 has been verified.
    import project as previous
    root=t/'candidate'
    for group in ('android','overlay'):
        for rel,orig in r.by(old/'candidate'/group).items():
            p=root/group/rel
            if p.read_bytes()==orig:continue
            if rel=='AndroidManifest.xml':
                after=swap(p.read_bytes(),[(ID,OLD_ID),(VERSION,OLD_VERSION),('风与群星 · 地湖 P1 逐帧','风与群星 · 地湖逐帧')])
            elif rel=='Game.java':after=swap(p.read_bytes(),[(VERSION,OLD_VERSION)])
            elif rel in ('FrameTransfer.java','frame-core.mjs'):
                after=swap(p.read_bytes(),[(b,a)for a,b in reversed(TOKEN)])
            elif rel=='overlay.mjs':after=p.read_bytes().replace(b'trace2',b'trace1')
            else:raise AssertionError('unrecognized overlay edit')
            assert after==orig
            p.write_bytes(after)
        assert r.by(root/group)==r.by(old/'candidate'/group)
    r.apply(job/'brook/coach',(HERE/'preview.patch').read_bytes(),'-R')
    assert r.dig(r.by(job/'brook/coach'))==BASE
    stage=t.parent
    r.put(stage/'source.json',(old/'source.json').read_bytes())
    restored=r.stage(w,kit,job,stage,'build')
    assert restored==r.read(old/'build.json')
    proof=previous.export(stage,w/'restored-android-source')
    assert proof==r.read(old/'project.json') and proof['sha256Tree']==ORIGINAL
    return dict(game=BASE,web=proof['web'],package=proof['package'],project=proof['sha256Tree'],
       sameProjectAsA01=True,files=proof['files'],reversedInTemporaryTree=True,noInstalledApplicationTouched=True)
def prepare(inputs,out,jars):
    from validate import analyzer,checks,refusals
    new_output(out)
    expected=contract()
    with tempfile.TemporaryDirectory(dir=out.parent,prefix='a02-work-')as td:
        work=Path(td)
        r,t,job,kit,old,tree,data=recover(work,inputs)
        assert json.loads(json.dumps(data))==expected
        check_tree(tree)
        candidate=work/'validated'
        project=candidate/'AndroidProject'
        for k,v in tree.items():put(project/safe(k),v)
        assert validate_installed_tree(project)==expected['project']
        emit(candidate/'receipt.json',data)
        assert fingerprint(candidate/'receipt.json')==fingerprint(HERE/'contract.json')
        put(candidate/'reader/check-report.mjs',analyzer(t))
        put(candidate/'reader/read-trace.mjs',(HERE/'read-trace.mjs').read_bytes())
        if jars:
            run=work/'tests'
            checks(work,project/'app/src/main/assets',*jars,data,run)
            emit(run/'proof/refusals.json',refusals(work,inputs,tree))
            emit(run/'proof/rollback.json',rollback(r,job,t,kit,old,work))
            shutil.copytree(run/'proof',candidate/'proof')
            assert validate_installed_tree(project)==expected['project']
        for k,v in zip(LOCK,inputs):verify_input(k,v)
        new_output(out)
        shutil.copytree(candidate,out)
        assert validate_installed_tree(out/'AndroidProject')==expected['project']
        assert r.by(out)==r.by(candidate)
    print('A02 source verified',expected['project']['sha256Tree'])
    print('Android build, signing, installation, WebView/device FPS: NOT RUN')
if __name__=='__main__':
    if len(sys.argv)==3 and sys.argv[1]=='--verify':
        print(json.dumps(validate_installed_tree(Path(sys.argv[2]).absolute()),indent=1))
    else:
        if len(sys.argv)!=6 and not(len(sys.argv)==9 and sys.argv[6]=='--class-tests'):
            raise SystemExit('python3 -B prepare.py DRYBANK_ZIP A01_ZIP P1_ZIP DRIVING_ZIP NEW_DIRECTORY [--class-tests PLATFORM_JAR ECJ_JAR]')
        args=[Path(p).absolute() for p in sys.argv[1:6]]
        jars=[Path(p).absolute()for p in sys.argv[7:]]
        if jars:assert len(jars)==2
        prepare(args[:4],args[-1],jars)
