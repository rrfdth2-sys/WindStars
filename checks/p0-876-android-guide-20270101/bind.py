"""A04. Compile only Android diagnostic Web resources from the exact P1 + partner terrain source."""
import sys,os,json,re,zipfile,hashlib,shutil,tempfile,subprocess
from pathlib import Path
if not __debug__:raise RuntimeError('assertions required')
os.umask(0o077)
HERE=Path(__file__).resolve().parent
PRE=HERE.parent/'p0-876-unified-source-20270101'
sys.path.insert(0,str(PRE))
import assemble as a
from assemble import ref,put,emit,swap,sha,safe,fingerprint,load,A02,MAIN,GUIDE,LAND,HOST,LIB,TYPES
ID='art.windstars.drybank876.trace4'
VER='876.DryBank.P1.Trace.4'
REC='D876-A04'
BUILD='DryBank-876-P1-Terrain'
BASE='0d63fb280655f4cac9121263348ceba125bb8c8e6b4596a9f05242f5ed1a525a'
LATEST='e1974c08bdba785d4a2599d4f8e4ab5016b7f95a7024aced96cec6887e9bc947'
DESKTOP='0422212c037701cba183826049e1f759498144af41b561bfd7d8882b89f4dd56'
JZIP='7392383b14f97f596851025e10989291d3e9bab9e5b5e704ae6e58f4f658f04b'
CSS='0782fd90af0540c52cea0f08b3309765547532dba2b5c204b80bdf10b810f514'
def pinned(r,root,zpath):
    assert not zpath.is_symlink() and zpath.stat().st_size==88349438 and fingerprint(zpath)==JZIP
    top='WindStars-DryBank-Integrated-Offline-20270101/'
    with zipfile.ZipFile(zpath)as z:
        assert len(set(z.namelist()))==len(z.namelist())==5110
        assert sha(z.read(top+'SHA256SUMS'))=='32da9a8a3c165830942ed0890b7beaca89894ec4060f6914d32a7b5ef55176f1'
        build=json.loads(z.read(top+'build.json'))
        assert build['source']==BASE and build['manifest']=='56ad4787075031ca8a31047f2cab6220ed1aef0fef4189e48b5647e9421d96b0'
        folder=top+'candidate/coach/'
        raw={safe(k[len(folder):]):z.read(k)for k in z.namelist()if k.startswith(folder)}
    assert r.dig(raw)==BASE and len(raw)==876
    initial=r.by(root/'job/brook/coach')
    assert sorted(k for k,v in raw.items()if initial[k]!=v)==[ref.STYLE,HOST]
    assert sha(raw[ref.STYLE])==A02['releaseReference']['normalizedStyle']
    assert raw[HOST]==swap(initial[HOST],[(sha(initial[ref.STYLE]),sha(raw[ref.STYLE]))])
    return raw
def recover(r,root,archive,src):
    raw=pinned(r,root,archive)
    for k,v in raw.items():put(src/safe(k),v)
    # Consume the exact partner patch. No desktop build, no second height algorithm.
    b=a.fixed('terrain.patch','3f3b740afd9561caf2b0cf2cc936ef905a7c6d7c8bc945aa7804fae831afc5a3')
    r.apply(src,b,'--check');r.apply(src,b)
    (src/HOST).write_bytes(swap(raw[HOST],[(sha(raw[LAND]),fingerprint(src/LAND))]))
    now=r.by(src)
    assert len(now)==876 and r.dig(now)==LATEST
    assert sorted(k for k,v in now.items()if raw[k]!=v)==[LAND,HOST]
    assert fingerprint(src/HOST)=='183296902995fdb250f0e43968f9e029d94f308d984b043c1733b344ac0aec09'
    return now
def port(r,root,dest,source):
    c=source['canonical']
    for group in ('android','overlay'):
        for k,b in r.by(root/'qa/trace/candidate'/group).items():
            if k=='AndroidManifest.xml':b=swap(b,[(ref.ID,ID),(ref.VERSION,VER),('地湖 P1 逐帧','地湖地形逐帧')])
            if k=='Game.java':b=swap(b,[(ref.VERSION,VER)])
            if k in ['FrameTransfer.java','frame-core.mjs']:b=swap(b,[(ref.BUILD,BUILD),(ref.RECORDER,REC),(ref.GAME,c)])
            if k=='overlay.mjs':
                assert b.count(b'trace2')==4
                b=b.replace(b'trace2',b'trace4')
            put(dest/'candidate'/group/k,b)
def compile_mobile(r,root,work,source,trace,job):
    src=job/'brook/coach'
    assert r.dig(r.by(src))==source['canonical']==LATEST
    site=work/'mobile'
    site.mkdir()
    kit=root/'kit'
    plugin=trace/'candidate/overlay'
    raw=(plugin/'build.py').read_bytes()
    assert sha(raw)==A02['android']['overlayFiles']['build.py']
    adapter=swap(raw,[(ref.BASE,source['canonical'])])
    tool=site/'observer'
    for k,v in r.by(plugin).items():put(tool/k,adapter if k=='build.py'else v)
    try:r.call(work,sys.executable,'-B',tool/'build.py',kit,job,site,'build')
    except Exception:
        log=site/'build/compile.log'
        if log.exists():print(log.read_text()[-1200:],file=sys.stderr)
        raise
    loc=site/'build'
    observed=r.read(loc/'observed.json')
    note=r.read(loc/'trace-build.json')
    assert note['flags']==57 and note['source']==source['canonical'] and note['raw']==r.WEB and note['proof']==r.SETTINGS
    assert observed==r.read(job/'brook/web1/observed.json')
    web=r.by(loc/'web')|r.by(job/'public')
    assert len(web)==101 and note['observed']==r.manifest(web)
    assert r.manifest(r.by(job/'public'))==r.FIXED
    entry,=[k for k in web if k.startswith('assets/index-')and k.endswith('.js')]
    css,=[k for k in web if k.startswith('assets/')and k.endswith('.css')]
    assert css=='assets/index-DEWQLl1Z.css'and sha(web[css])==CSS and css.encode()in web['index.html']
    assert entry.encode()in web['index.html']and REC.encode()in web[entry]
    assert r.dig(r.by(src))==source['canonical']
    info=dict(manifest=r.manifest(web),entry=entry,entrySHA=sha(web[entry]),art=r.FIXED,bytes=sum(map(len,web.values())),
        observed=fingerprint(loc/'observed.json'),transformedMain=observed['transformedMain'],baseSettings=r.SETTINGS,flags=57,css=sha(web[css]))
    emit(work/'mobile.json',info)
    return web
def project_tree(r,proj,t,web,contract,canonical):
    VERSION,RECORDER,GAME,PREFIX,OLD_ID,OLD_VERSION,ET=VER,REC,canonical,'windstars.drybank876.trace4.',ref.OLD_ID,ref.OLD_VERSION,ref.ET
    assert len(web)==101
    fixed={k:v for k,v in web.items() if k!='index.html' and not k.startswith('assets/')}
    assert len(fixed)==70 and r.manifest(fixed)==r.FIXED
    host=r.by(t/'candidate/android')
    assert r.dig(host)==contract['after']
    module=swap(proj.MODULE,[(OLD_ID,ID),(OLD_VERSION,VERSION)])
    settings=swap(proj.SETUP,[('WindStarsDryBankTrace','WindStarsDryBankTerrainTrace')])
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
    for v in ('windstars-frame-v1','windstars-export-v1',BUILD,RECORDER,GAME,PREFIX+'m02-unified-yard.park.v1','.drybank876-trace4','ws-frame-land'):
        assert v.encode() in scripts,v
    for v in ('CPUOnly','__snap=','__boot=','armLanding:','windstars.drybank876.trace1.','.drybank876-trace1',
              'windstars.mirror-perf.127k.','.mirror-perf-127k','D876-A01','C876-A01',ref.BASE,
              'desktop-save.mjs','desktop-update.json','driving.mjs','ws-frame-receipt','__wsScenario'):
        assert v.encode() not in scripts,v
    assert scripts.count(b'windstars-frame-v1')==scripts.count(b'windstars-export-v1')==1
    name,=[k for k in web if k.startswith('assets/index-')and k.endswith('.js')]
    assert name.encode()in web['index.html']
    return tree,dict(files=107,sha256Tree=r.dig(tree),sha256Manifest=r.manifest(tree),assets=101,
       assetBytes=sum(map(len,web.values())),web=r.manifest(web),entry=name,entrySHA=sha(web[name]),art=r.FIXED,
       app=ID,version=VERSION,code=1,recorder=RECORDER,build=BUILD,source=GAME,packageBuilt=False,device='NOT RUN')
def android_project(r,proj,root,work,source,mobile,out):
    trace=work/'qa/trace'
    host=r.by(trace/'candidate/android')
    tree,report=project_tree(r,proj,trace,mobile,dict(after=r.dig(host)),source['canonical'])
    assert len(tree)==107 and report['app']==ID and report['version']==VER and report['recorder']==REC
    assert not any(b'.drybank876-trace2'in v or b'windstars.drybank876.trace2.'in v or b'D876-A02'in v for v in tree.values())
    for k,v in tree.items():put(out/'AndroidProject'/safe(k),v)
    assert r.by(out/'AndroidProject')==tree
    emit(out/'android.json',report)
    return report


def run(root,archive,work):
    r,proj=load(root)
    ref.new_output(work)
    job=a.link_job(root,work)
    source=recover(r,root,archive,job/'brook/coach')
    meta=dict(p1=BASE,canonical=r.dig(source),items=len(source),desktopReference=DESKTOP,sourceArchive=JZIP,
       host=r.hashes({k:source[k]for k in [MAIN,GUIDE,LAND,ref.STYLE,HOST,ref.MANAGE]}))
    emit(work/'source.json',meta)
    trace=work/'qa/trace'
    port(r,root,trace,meta)
    web=compile_mobile(r,root,work,meta,trace,job)
    result=android_project(r,proj,root,work,meta,web,work/'handoff')
    assert not any(b'trace3.'in v or b'drybank876-trace3'in v or b'D876-A03'in v for v in web.values())
    print(json.dumps(result,indent=1))
if __name__=='__main__':
    if len(sys.argv)!=4:raise SystemExit('python3 -Bu bind.py PREPARED_ROOT INTEGRATED_ZIP NEW_OUTPUT')
    run(*(Path(p).absolute()for p in sys.argv[1:]))
