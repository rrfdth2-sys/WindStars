"""Optional G05 pass, independent of A04. Source plus guarded table, never a desktop or Android package build."""
from bind import *
import difflib
ID='art.windstars.drybank876.trace5'
VER='876.DryBank.P1.Trace.5'
REC='D876-A05'
BUILD='DryBank-876-P1-Guide'
KNOWN_POSES='2477d7756328827744b51067dba5359f5e5a9dbb85d2957e75dbd0fdb4934a8f'
def modify(r,root,src,table):
    original=r.by(src);assert len(original)==876 and r.dig(original)==LATEST
    d=a.fixed('directions.patch','3bf8ff5472f91fc1ddde569c5b22dbe6578084768aef13952ec8b0880d290b08')
    m=a.fixed('mounts.patch','f383f354d8b4d519f8590994fc2b696e25af0e18275f9d6d83d719b646af08bb')
    for patch in [d,m]:
        r.apply(src,patch,'--check');r.apply(src,patch);r.apply(src,patch,'--check',ok=False)
    after=r.by(src)
    assert [k for k in sorted(after) if original[k]!=after[k]]==[GUIDE,MAIN]
    for patch in [m,d]:r.apply(src,patch,'-R')
    assert r.by(src)==original
    for patch in [d,m]:r.apply(src,patch)
    assert r.by(src)==after
    pins=[(sha(original[k]),sha(after[k]))for k in (GUIDE,MAIN)]
    lock=swap(original[HOST],pins)
    (src/HOST).write_bytes(lock)
    def readPins(v):return json.loads(v.split(b'const proof=')[1].split(b'\nfunction attachRidge')[0])['files']
    previous=readPins(original[HOST]);now=readPins(lock)
    assert len(now)==len(previous)==102 and sorted(k for k in previous if now[k]!=previous[k])==[GUIDE,MAIN]
    assert all(sha(after[k])==v for k,v in now.items())
    helper=a.fixed('sha256.mjs','ae8a601995ef76b2a79ef1d24c24a464411d366055c5c098516b1d05ae7b768f')
    reader=a.fixed('reader.mjs','d5fdbc71947658c00dc96cb56d7b5bedd3856e3f532c96b4ba8a87e08ad41f52')
    template=a.fixed('use.mjs','e78fd9bb61ec4b7ac4dea2716ea5f230b9e009a9a70aae2c01185f055f503e8d')
    types=a.fixed('fixed-mounts.d.mts','1a0bd2038dcd8de2846492cfa767e719911675a57af08dfcb03a3160752ebf17')
    contract=r.dig({**r.by(src),'validator':helper+reader,'declarations':types,'template':template,
       'engine':b'Three-r180','compiler':r.SETTINGS.encode(),'deps':(root/'kit/bundle.json').read_bytes()})
    body=table if table is not None else 'PENDING_MOUNTS'
    if table is not None:
        obj=json.loads(table)
        assert obj['contract']==contract and len(obj['rows'])==6
        assert [i for i,v in obj['rows'] if v is None]==['mine-room'] and obj['bytes']==4316556
        assert sha(json.dumps(obj['rows'],separators=(',',':')).encode())==KNOWN_POSES
    seal=sha(body.encode())
    literal=template.decode().replace('@CONTRACT@',contract).replace('"@TABLE@"',json.dumps(body,ensure_ascii=False)).replace('@SEAL@',seal)
    module=(helper+reader.replace(b"import {sha256} from './sha256.mjs'\n",b'')).replace(b'export function ',b'function ')+literal.encode()
    assert b'import 'not in module and b'export function verifiedMounts('in module
    put(src/LIB,module);put(src/TYPES,types)
    final=r.by(src)
    changed={k:sha(final[k])for k in sorted(final)if original.get(k)!=final[k]}
    assert len(final)==878 and sorted(changed)==sorted([LIB,TYPES,GUIDE,MAIN,HOST])
    assert all(original[k]==final[k]for k in original if k not in (GUIDE,MAIN,HOST))
    return dict(canonical=r.dig(final),items=len(final),base=LATEST,changed=changed,
         bodySHA={'mobile':seal},closure=contract,pins=len(now),reverse=True)
def transfer(r,source,final,out):
    # Keep a small merge patch that reverses to the partner source. Reject double application.
    assert r.dig(source)==LATEST
    new={k:v for k,v in r.by(final).items()if source.get(k)!=v}
    assert sorted(new)==sorted([GUIDE,MAIN,HOST,LIB,TYPES])
    pool=[]
    for k,v in sorted(new.items()):
        before=source.get(k,b'').decode().splitlines(True)
        after=v.decode().splitlines(True)
        pool+=list(difflib.unified_diff(before,after,fromfile='a/'+k if before else '/dev/null',tofile='b/'+k,n=2))
    patch=''.join(pool).encode()
    with tempfile.TemporaryDirectory(dir=out.parent,prefix='apply-')as part:
        here=Path(part)
        subset={k:source[k] for k in new if k in source}
        for k,v in subset.items():put(here/k,v)
        r.apply(here,patch,'--check');r.apply(here,patch)
        assert r.by(here)==new and source|new==r.by(final)
        r.apply(here,patch,'--check',ok=False);r.apply(here,patch,'-R')
        assert r.by(here)==subset
    put(out,patch)
def port(r,root,dest,source):
    c=source['canonical']
    for group in ('android','overlay'):
        for k,b in r.by(root/'qa/trace/candidate'/group).items():
            if k=='AndroidManifest.xml':b=swap(b,[(ref.ID,ID),(ref.VERSION,VER),('地湖 P1 逐帧','地湖导览逐帧')])
            if k=='Game.java':b=swap(b,[(ref.VERSION,VER)])
            if k in ['FrameTransfer.java','frame-core.mjs']:b=swap(b,[(ref.BUILD,BUILD),(ref.RECORDER,REC),(ref.GAME,c)])
            if k=='overlay.mjs':
                assert b.count(b'trace2')==4
                b=b.replace(b'trace2',b'trace5')
                b=swap(b,[('e703aadceaf4cae5f5b46180b0dfe7c5c79038eeea714f23bbcb111ded304289',source['changed'][MAIN]),
                  ('088da9a4a59c26266481dfc5fb964b8b04bbdcc75f0289471c6126074fd0216d',source['changed'][GUIDE])])
            put(dest/'candidate'/group/k,b)
def compile_mobile(r,root,work,source,trace,job):
    src=job/'brook/coach'
    assert r.dig(r.by(src))==source['canonical']and source['base']==LATEST
    site=work/'mobile'
    site.mkdir()
    kit=root/'kit'
    plugin=trace/'candidate/overlay'
    raw=(plugin/'build.py').read_bytes()
    assert sha(raw)==A02['android']['overlayFiles']['build.py']
    adapter=swap(raw,[(ref.BASE,source['canonical']),('len(base)==876','len(base)==878')])
    old=b"assert load(out/'observed.json')==actual and"
    assert adapter.count(old)==1
    adapter=adapter.replace(old,b"""seen=load(out/'observed.json')
 assert seen.keys()==actual.keys() and [k for k in seen if seen[k]!=actual[k]]==['transformedMain']
 assert""")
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
    stock=r.read(job/'brook/web1/observed.json')
    assert observed.keys()==stock.keys()and [k for k in observed if observed[k]!=stock[k]]==['transformedMain']
    assert observed['transformedMain']=='d268dbc124ba438538e918c63009840a80b2f5da7dec7d7d993fedc860802c07' and fingerprint(loc/'observed.json')=='398b95e49903e664665e93afd8d038b63d576996df0e19ea3b6d763abbda7a35'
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
    VERSION,RECORDER,GAME,PREFIX,OLD_ID,OLD_VERSION,ET=VER,REC,canonical,'windstars.drybank876.trace5.',ref.OLD_ID,ref.OLD_VERSION,ref.ET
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
    for v in ('windstars-frame-v1','windstars-export-v1',BUILD,RECORDER,GAME,PREFIX+'m02-unified-yard.park.v1','.drybank876-trace5','ws-frame-land'):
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



def run(root,archive,work,calibration):
    r,proj=load(root)
    ref.new_output(work)
    job=a.link_job(root,work)
    src=job/'brook/coach'
    original=recover(r,root,archive,src)
    table=None if not calibration else calibration.read_text()
    if table is not None:assert sha(table.encode())=='972f9c434801c386e51e83a4ccc2865b0a53284cbb7377ff296c938ff43e6153'
    meta=modify(r,root,src,table)
    assert meta['closure']=='217ce6cebfd76fbfa965afcde005734100517eed234b61eaa16b3dd285f40fd4'
    emit(work/'source.json',meta)
    trace=work/'qa/trace'
    port(r,root,trace,meta)
    if table:
        cmd=['node',str(job/'node_modules/typescript/bin/tsc'),'--noEmit','--pretty','false']
        subprocess.run(cmd,cwd=src,env=r.env(work),timeout=110,check=True)
        transfer(r,original,src,work/'guide-mobile.patch')
    web=compile_mobile(r,root,work,meta,trace,job)
    info=r.read(work/'mobile.json')
    assert meta['closure'].encode()in web[info['entry']]and meta['bodySHA']['mobile'].encode()in web[info['entry']]
    path=calibration if calibration else work/'mobile.table'
    mode='verify'if table else'generate'
    print(r.call(work,'node','--v8-pool-size=1',PRE/'fixture.mjs',work,'mobile',root,mode,path,work/'proof.json'))
    proof=r.read(work/'proof.json')['proof']
    assert proof['poses']==KNOWN_POSES and proof['blank']=='mine-room'and proof['hit']==bool(table)
    assert proof['probe']==(0 if table else 268)
    if table:
        assert b'PENDING_MOUNTS'not in web[info['entry']]
        result=android_project(r,proj,root,work,meta,web,work/'handoff')
        assert not any(b'trace3.'in v or b'trace4.'in v or b'drybank876-trace3'in v or b'D876-A04'in v for v in web.values())
        print(json.dumps(result,indent=1))
if __name__=='__main__':
    if len(sys.argv)not in (4,5):raise SystemExit('guide.py PREPARED_ROOT INTEGRATED_ZIP NEW_OUTPUT [MEASURED_TABLE]')
    root,archive,work=map(lambda p:Path(p).absolute(),sys.argv[1:4])
    run(root,archive,work,Path(sys.argv[4]).absolute()if len(sys.argv)>4 else None)
