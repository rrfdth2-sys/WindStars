"""Materialize checked source and a private four-file Web accessory. Never calls an Android build."""
from assemble import *
import zlib,base64,re
BRAND='WindStars-DryBank-Unified-A03'
def build_pc(r,stock,files,p1):
    # Encode against the unmodified 101 DryBank responses. The original P1 dictionary decoder is retained.
    assert r.manifest(stock)==r.WEB and len(files)==len(stock)==101
    def label(k):return re.sub(r'-[\w-]{8}(\.js|\.css)$',r'\1',k)if k.startswith('assets/')else k
    previous={label(k):k for k in stock}
    assert len(previous)==len(stock) and set(previous)==set(map(label,files))
    rows=[]
    for name,v in sorted(files.items()):
        src=previous[label(name)]
        if name==src and v==stock[src]:continue
        assert name.startswith('assets/')or name=='index.html'
        data=[]
        for i in range(0,len(v),24576):
            comp=zlib.compressobj(9,zdict=stock[src][max(0,i-1024):i+24576+1024])
            data.append(base64.b64encode(comp.compress(v[i:i+24576])+comp.flush()).decode('ascii'))
        rows.append([src,name,len(v),sha(v),data])
    payload=json.dumps(rows,separators=(',',':')).encode()
    assert len(payload)<2*1024*1024
    ref.verify_input('P1',p1)
    original=ref.supplemental(p1)
    launcher=original['Add/desktop.mjs']
    assert sha(launcher)=='1b491ff2ab205850bb186f3e58eb765b2c26ea8483d72d384d2a041686d2a123'
    launch=launcher.decode()
    def replace(x,y,n=1):
        nonlocal launch
        assert launch.count(x)==n,x
        launch=launch.replace(x,y)
    replace('export const root=dirname(fileURLToPath(import.meta.url));',
        "const extra=dirname(fileURLToPath(import.meta.url));\nexport const root=dirname(extra);")
    replace(ref.PWEB,r.manifest(files))
    replace("join(root,'desktop-update.json')","join(extra,'desktop-update.json')")
    replace("join(root,'desktop-save.mjs')","join(extra,'desktop-save.mjs')")
    replace("const require=createRequire(import.meta.url);","const require=createRequire(pathToFileURL(join(root,'play.mjs')));")
    replace("f122ecb24633e479064dd3dc2876cf8159dea3a72f9c67fae1db62bcf55a7d56",sha(payload))
    replace('assert.equal(rows.length,15);',f'assert.equal(rows.length,{len(rows)});')
    replace('R8-63-127K-DryBank-Desktop-P1-20270101','R8-DryBank-Unified-A03-20270101')
    replace("  const profile=test?join(test.directory,'Profile'):profileDir();",
        """  const profile=profileDir();
  if(test)assert.equal(resolve(test.directory),dirname(profile));
  for(const p of [dirname(dirname(profile)),dirname(profile),profile]){
    if(existsSync(p))assert(lstatSync(p).isDirectory(),'请勿链接或复用旧版本目录');
    else mkdirSync(p,{recursive:true,mode:0o700});
  }""")
    replace('DryBank Desktop P1','DryBank Unified A03',launch.count('DryBank Desktop P1'))
    assert "R8-63-127K-DryBank-Desktop-P1-20270101"not in launch
    return {'desktop.mjs':launch.encode(),'desktop-update.json':payload,
      'desktop-save.mjs':original['Add/desktop-save.mjs'],'Play-Unified.cmd':original['Add/Play-Desktop.cmd']}
def pack(path,items):
    with zipfile.ZipFile(path,'x')as z:
        for k,v in sorted(items.items()):
            m=zipfile.ZipInfo(safe(k),date_time=(2027,1,1,0,0,0));m.external_attr=0o600<<16
            z.writestr(m,v,compress_type=zipfile.ZIP_DEFLATED,compresslevel=9)
    with zipfile.ZipFile(path)as z:
        assert z.testzip()is None and len(z.namelist())==len(items) and {k:z.read(k)for k in z.namelist()}==items
    return dict(files=len(items),sha256=fingerprint(path),bytes=path.stat().st_size)
def test_addon(r,root,w,archive,target):
    app=root/'job/CloudBrook-Private'
    ref.new_output(w)
    w.mkdir()
    for f in (app).rglob('*'):
        if not f.is_file():continue
        dest=w/f.relative_to(app);dest.parent.mkdir(parents=True,exist_ok=True)
        assert f.is_file()and not f.is_symlink()
        os.link(f,dest)
    with zipfile.ZipFile(archive)as z:
        for k in z.namelist():put(w/safe(k),z.read(k))
    assert r.call(w,'node',w/BRAND/'desktop.mjs','--verify')=='OK 101 '+r.manifest(target)
    js="""import {desktopAssets,root} from './desktop.mjs';
import {readFileSync} from 'node:fs';
import {join} from 'node:path';
import {createHash} from 'node:crypto';
const {files,patched}=desktopAssets();
const out={};
for(const f of files){
 const b=patched.get(f.name)??readFileSync(join(root,'web',f.name));
 out[f.name]=createHash('sha256').update(b).digest('hex')
}
console.log(JSON.stringify(out))"""
    physical=json.loads(r.call(w/BRAND,'node','--input-type=module','-e',js))
    assert physical==r.hashes(target)
    assert r.manifest(r.by(w/'web'))==r.WEB and r.by(app/'web')==r.by(w/'web')
    return dict(verified=101,allResponsesExact=True,physicalOriginalPreserved=True,launcher='--verify',browser='NOT RUN')
def project_tree(r,proj,t,web,contract,canonical):
    VERSION,RECORDER,GAME,PREFIX,OLD_ID,OLD_VERSION,ET=VER,REC,canonical,'windstars.drybank876.trace3.',ref.OLD_ID,ref.OLD_VERSION,ref.ET
    assert len(web)==101
    fixed={k:v for k,v in web.items() if k!='index.html' and not k.startswith('assets/')}
    assert len(fixed)==70 and r.manifest(fixed)==r.FIXED
    host=r.by(t/'candidate/android')
    assert r.dig(host)==contract['after']
    module=swap(proj.MODULE,[(OLD_ID,ID),(OLD_VERSION,VERSION)])
    settings=swap(proj.SETUP,[('WindStarsDryBankTrace','WindStarsDryBankUnifiedTrace')])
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
    for v in ('windstars-frame-v1','windstars-export-v1',BUILD,RECORDER,GAME,PREFIX+'m02-unified-yard.park.v1','.drybank876-trace3','ws-frame-land'):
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

def ship(root,work,p1,drive,out):
    ref.new_output(out)
    r,proj=load(root)
    ref.verify_input('Driving',drive)
    delta=ref.supplemental(drive)[CSSKEY]
    source=r.read(work/'source.json')
    assert r.dig(r.by(work/'job/brook/coach'))==source['compiler']
    assert source['canonical']=='46a14108fc71fa76113cd802365041ea11fb8e5b4f4e8deeda7295b8f4148052'
    out.mkdir()
    def built(k):
        j=r.read(work/(k+'.json'))
        web=ref.with_css(r.by(work/k/'build/web')|r.by(root/'job/public'),delta)
        assert r.manifest(web)==j['manifest']==dict(pc='d4a54a45d83a69976ecb3bc9498e616fa076cf4a3572de2629fcb14ee05a0875',
            mobile='c90ce1d069eb49e0e493ca48014f5927d90746ded5a2dfd881bd1dd9d11605e0')[k]
        assert r.manifest(r.by(root/'job/public'))==j['art']==r.FIXED
        proof=r.read(work/(k+'-proof.json'))
        assert proof['entry']==j['entrySHA'] and proof['proof']['probe']==0 and proof['proof']['hit']
        assert proof['proof']['seal']==source['bodySHA'][k]
        return web
    normal=built('pc');mobile=built('mobile')
    android=android_project(r,proj,root,work,source,mobile,out)
    pc=build_pc(r,r.by(root/'job/CloudBrook-Private/web'),normal,p1)
    archive=out/(BRAND+'.zip')
    package=pack(archive,{BRAND+'/'+k:v for k,v in pc.items()})
    with tempfile.TemporaryDirectory(dir=root.parent,prefix='launcher-test-')as sandbox:
        verified=test_addon(r,root,Path(sandbox)/'standalone',archive,normal)
    result=dict(android=android,desktop=dict(package=package,files=r.hashes(pc),base=r.WEB,
        overlays=len(json.loads(pc['desktop-update.json'])),manifest=r.manifest(normal),verify=verified))
    emit(out/'delivery.json',result)
    print(json.dumps(result,indent=1))
if __name__=='__main__':ship(*(Path(p).resolve()for p in sys.argv[1:]))
