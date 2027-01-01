"""Independent unified QA source and Web. No Gradle, Android build, install or player data."""
from pathlib import Path
import os,sys,subprocess,json,hashlib,zipfile,shutil,tempfile,platform
if not __debug__:raise RuntimeError('assertions required')
os.umask(0o077)
HERE=Path(__file__).resolve().parent
sys.path.insert(0,str(HERE.parent/'p0-876-android-p1-trace-20270101'))
import prepare as ref
from prepare import put,emit,fingerprint,sha,safe,swap
A02=ref.contract()
GUIDE='src/exploration/wayfinding.ts'
MAIN='src/main.ts'
LAND='src/land.ts'
HOST='tools/m04-69.mjs'
LIB='src/exploration/fixed-mounts.mjs'
TYPES='src/exploration/fixed-mounts.d.mts'
ID='art.windstars.drybank876.trace3'
VER='876.DryBank.P1.Trace.3'
REC='D876-A03'
BUILD='DryBank-876-P1-Integrated'
CSSKEY='P1-Driving-QA/p1-driving.css'
RISE='6df1295e1ff6791666c9e81ceae8b2b90c10658d0a8a0771607d77da90b75a9b'
def fixed(name,pin):
    b=(HERE/name).read_bytes()
    assert sha(b)==pin,name
    return b
def init(root,inputs):
    dry,android,p1,drive=inputs
    for k,v in zip(ref.LOCK,inputs):ref.verify_input(k,v)
    root.mkdir()
    old=root/'original'
    with zipfile.ZipFile(android)as z:
        assert len(z.namelist())==len(set(z.namelist()))==43
        for k in z.namelist():
            assert k.startswith(ref.A01)
            put(old/safe(k[len(ref.A01):]),z.read(k))
    sys.path.insert(0,str(old))
    import rebase as r,project as proj
    assert r.here==proj.here==old and r.ROOT==ref.BASE
    assert r.call(root,'node','-v')=='v24.24.0'
    t,proof=ref.original(r,proj,root,old,root/'qa')
    kit,job,info=r.drybank(root,dry)
    assert info==A02['sourceLocks']
    delta=ref.supplemental(drive)[CSSKEY]
    derived=ref.p1_reference(r,r.by(job/'CloudBrook-Private/web'),ref.supplemental(p1))
    assert r.manifest(ref.with_css(derived,delta))==ref.GWEB
    assert ref.patch_game(r,job,delta)==A02['source']
    assert ref.make_a02(r,t)==A02['android']
    for k,v in zip(ref.LOCK,inputs):ref.verify_input(k,v)
    print('Pinned A02 inputs recovered',flush=True)
def load(root):
    old=root/'original'
    sys.path.insert(0,str(old))
    import rebase as r,project as proj
    assert r.here==proj.here==old and r.ROOT==ref.BASE and r.inventory(old,'CONTENTS.sha256')==42
    assert r.dig(r.by(root/'job/brook/coach'))==ref.P1
    assert r.hashes(r.by(root/'qa/trace/candidate/overlay'))==A02['android']['overlayFiles']
    assert r.hashes(r.by(root/'qa/trace/candidate/android'))==A02['android']['hostFiles']
    return r,proj
def derive(r,root,src,rise,delta,table):
    # Every edit is reversible in the isolated source tree. Materialize new files after the reverse checks.
    initial=r.by(root/'job/brook/coach')
    assert r.dig(initial)==ref.P1 and len(initial)==876
    for k,b in initial.items():put(src/safe(k),b)
    if isinstance(rise,bytes):wet=rise
    else:
        assert fingerprint(rise)==RISE and rise.stat().st_size==14502 and not rise.is_symlink()
        with zipfile.ZipFile(rise)as z:
            assert len(z.namelist())==len(set(z.namelist()))==10
            wet=z.read('rise.patch')
    assert sha(wet)=='e19223730ce5b10f2b515ea543ba067944334642dd8649f32588028903ab6eee'
    changes=[wet,fixed('directions.patch','3bf8ff5472f91fc1ddde569c5b22dbe6578084768aef13952ec8b0880d290b08'),
        fixed('terrain.patch','3f3b740afd9561caf2b0cf2cc936ef905a7c6d7c8bc945aa7804fae831afc5a3'),fixed('mounts.patch','f383f354d8b4d519f8590994fc2b696e25af0e18275f9d6d83d719b646af08bb')]
    for j,b in enumerate(changes):
        r.apply(src,b,'--check');r.apply(src,b)
        if j==0:assert fingerprint(src/MAIN)=='b919021bd04bcb22ada3a72ddd716d40c4b0c2fecc86eedc991a07551d7bb844'
        r.apply(src,b,'--check',ok=False)
    x=r.by(src)
    assert sorted(k for k in x if x[k]!=initial[k])==sorted([GUIDE,MAIN,LAND])
    for b in reversed(changes):r.apply(src,b,'-R')
    assert initial==r.by(src)
    for b in changes:r.apply(src,b)
    assert x==r.by(src)
    raw=initial[HOST]
    assert sha(raw)=='952ea3d4e7b51bc8d5c15eeac6eb281214e4459343a798c75902e4ca6e91d8af'
    pins=[(sha(initial[k]),sha(x[k]))for k in [GUIDE,MAIN,LAND]]
    tuned=swap(raw,pins)
    (src/HOST).write_bytes(tuned)
    helper=fixed('sha256.mjs','ae8a601995ef76b2a79ef1d24c24a464411d366055c5c098516b1d05ae7b768f')
    reader=fixed('reader.mjs','d5fdbc71947658c00dc96cb56d7b5bedd3856e3f532c96b4ba8a87e08ad41f52')
    template=fixed('use.mjs','e78fd9bb61ec4b7ac4dea2716ea5f230b9e009a9a70aae2c01185f055f503e8d')
    declarations=fixed('fixed-mounts.d.mts','1a0bd2038dcd8de2846492cfa767e719911675a57af08dfcb03a3160752ebf17')
    scope={**r.by(src),ref.STYLE:x[ref.STYLE]+b'\n'+delta,'validator':helper+reader,'declarations':declarations,
        'template':template,'engine':b'Three-r180','compiler':r.SETTINGS.encode(),'deps':(root/'kit/bundle.json').read_bytes()}
    contract=r.dig(scope)
    body=table if table is not None else 'PENDING_MOUNTS'
    if table is not None:
        assert sorted(table)==['mobile','pc']
        tab=json.loads(table['pc']); other=json.loads(table['mobile'])
        assert [k for k in tab if tab[k]!=other[k]]==['key'] and tab.keys()==other.keys()
        assert tab['contract']==contract and len(tab['rows'])==6 and [k for k,t in tab['rows']if t is None]==['mine-room']
    if table is None:literal=template.decode().replace('@CONTRACT@',contract).replace('"@TABLE@"',json.dumps(body,ensure_ascii=False)).replace('@SEAL@',sha(body.encode()))
    if table is not None:
        sigs={k:sha(v.encode())for k,v in table.items()}
        literal=template.decode().replace('@CONTRACT@',contract).replace('"@TABLE@"',json.dumps(table['pc'],ensure_ascii=False)).replace('@SEAL@',sigs['pc'])
        assert '@TABLE@'not in literal
    else:sigs={k:sha(body.encode())for k in ['pc','mobile']}
    module=(helper+reader.replace(b"import {sha256} from './sha256.mjs'\n",b'')).replace(b'export function ',b'function ')+literal.encode()
    assert b'import 'not in module and b'export function verifiedMounts('in module
    put(src/LIB,module);put(src/TYPES,declarations)
    final=r.by(src)
    assert len(final)==878 and r.dig({k:initial[k] for k in final if k in initial})==ref.P1
    assert all(final[k]==initial[k]for k in initial if k not in (HOST,MAIN,GUIDE,LAND))
    canonical=final|{ref.STYLE:scope[ref.STYLE]}
    assert sha(scope[ref.STYLE])==A02['releaseReference']['normalizedStyle']
    return dict(closure=contract,bodySHA=sigs,items=len(final),compiler=r.dig(final),canonical=r.dig(canonical),
       patchHashes=[sha(b)for b in changes],pinsUpdated=[list(p)for p in pins],reverseToP1=True,additions=[LIB,TYPES],
       changed={k:sha(canonical[k])for k in [HOST,ref.MANAGE,ref.STYLE,MAIN,GUIDE,LAND,LIB,TYPES]})

def link_job(root,work):
    w=work/'job'
    (w/'brook').mkdir(parents=True)
    for rel in ['brook/flags.json','brook/web1','CloudBrook-Private','node_modules','public']:
        p=root/'job'/rel
        assert p.exists()
        (w/rel).symlink_to(p,target_is_directory=p.is_dir())
    return w
def host(r,root,work,source,table):
    changes=source['changed']
    substitutions=[(ref.BUILD,BUILD),(ref.RECORDER,REC),(ref.GAME,source['canonical'])]
    dest=work/'qa/trace'
    for group in ('android','overlay'):
        for k,b in r.by(root/'qa/trace/candidate'/group).items():
            if k=='AndroidManifest.xml':b=swap(b,[(ref.ID,ID),(ref.VERSION,VER),('地湖 P1 逐帧','地湖合流逐帧')])
            if k=='Game.java':b=swap(b,[(ref.VERSION,VER)])
            if k in ['FrameTransfer.java','frame-core.mjs']:b=swap(b,substitutions)
            if k=='overlay.mjs':
                assert b.count(b'trace2')==4
                b=swap(b,[('e703aadceaf4cae5f5b46180b0dfe7c5c79038eeea714f23bbcb111ded304289',changes[MAIN]),
                    ('088da9a4a59c26266481dfc5fb964b8b04bbdcc75f0289471c6126074fd0216d',changes[GUIDE])])
                b=b.replace(b'trace2',b'trace3')
                if source['bodySHA']['pc']!=source['bodySHA']['mobile']:
                    key=' const file=Object.keys(original)'
                    assert b.count(key.encode())==1
                    adapter=""" if(id===resolve('src/exploration/fixed-mounts.mjs')){
  assert.equal(createHash('sha256').update(read(id)).digest('hex'),'%s')
  for(const [prior,current]of %s){
   assert.equal(s.split(prior).length,2)
   s=s.replace(prior,()=>current)
  }
  return s
 }
"""%(changes[LIB],json.dumps([[json.loads(table['pc'])['key'],json.loads(table['mobile'])['key']],[source['bodySHA']['pc'],source['bodySHA']['mobile']]]))
                    b=b.replace(key.encode(),adapter.encode()+key.encode())
            put(dest/'candidate'/group/k,b)
    return dest
def build(r,root,work,source,trace,job,android,delta,expected):
    site=work/('mobile'if android else'pc')
    site.mkdir()
    kit=root/'kit'
    plugin=trace/'candidate/overlay'
    raw=(plugin/'build.py').read_bytes()
    assert sha(raw)==A02['android']['overlayFiles']['build.py']
    code=swap(raw,[(ref.BASE,source['compiler']),('len(base)==876','len(base)==878')]).decode()
    if not android:
        adjust,=[k for k in code.splitlines()if k.startswith(' adjusted=')]
        code=code.replace(adjust,' adjusted=hook.encode()')
    # The source HUD alters only the transformed main stamp. Pin its expected value in every release.
    old='assert load(out/\'observed.json\')==actual and'
    assert code.count(old)==1
    intro="""seen=load(out/'observed.json')
 assert seen.keys()==actual.keys() and [k for k in seen if seen[k]!=actual[k]]==['transformedMain']
 assert len(seen['transformedMain'])==64
"""
    if expected:intro+=" assert seen['transformedMain']=="+repr(expected)+"\n"
    code=code.replace(old,intro+' assert')
    tool=site/'observer'
    for k,v in r.by(plugin).items():put(tool/k,code.encode()if k=='build.py'else v)
    try:r.call(work,sys.executable,'-B',tool/'build.py',kit,job,site,'build')
    except Exception:
        log=site/'build/compile.log'
        if log.exists():print(log.read_text()[-1600:],file=sys.stderr)
        raise
    loc=site/'build'
    observed=r.read(loc/'observed.json')
    note=r.read(loc/'trace-build.json')
    assert observed['effective']==r.read(job/'brook/web1/observed.json')['effective'] and len(observed['effective'])==57
    assert note['flags']==57 and note['source']==source['compiler'] and note['raw']==r.WEB and note['proof']==r.SETTINGS
    web=r.by(loc/'web')|r.by(job/'public')
    assert len(web)==101 and note['observed']==r.manifest(web)
    assert r.manifest(r.by(job/'public'))==r.FIXED
    web=ref.with_css(web,delta)
    entry,=[k for k in web if k.startswith('assets/index-')and k.endswith('.js')]
    js=web[entry]
    assert entry.encode()in web['index.html'] and source['closure'].encode()in js and source['bodySHA'][site.name].encode()in js
    if source['bodySHA']['pc']!=source['bodySHA']['mobile']:
        assert source['bodySHA']['pc'if android else'mobile'].encode()not in js and b'PENDING_MOUNTS'not in js
    assert (REC.encode()in js)==android and all(x not in js for x in (b'CPUOnly',b'__snap=',b'armLanding:',b'__boot=',b'D876-A02',b'D876-A01',b'drybank876.trace2'))
    assert len([k for k in web if k.startswith('assets/')])==30
    info=dict(manifest=r.manifest(web),entry=entry,entrySHA=sha(js),art=r.FIXED,bytes=sum(map(len,web.values())),
        observed=fingerprint(loc/'observed.json'),transformedMain=observed['transformedMain'],baseSettings=r.SETTINGS,flags=57,
        unstyled=r.manifest(r.by(loc/'web')|r.by(job/'public')),css=sha(web[ref.CSS]))
    print(site.name,entry,info['entrySHA'],info['transformedMain'],flush=True)
    return web,info
def run(root,work,rise,drive,table=None,expected=None):
    r,proj=load(root)
    ref.verify_input('Driving',drive)
    delta=ref.supplemental(drive)[CSSKEY]
    assert sha(delta)==A02['releaseReference']['css']
    ref.new_output(work)
    job=link_job(root,work)
    src=job/'brook/coach'
    source=derive(r,root,src,rise,delta,table)
    print('Applied and reversed inputs, derived',source['canonical'],source['closure'],flush=True)
    if expected:assert source==expected['source']
    trace=host(r,root,work,source,table)
    if table is not None:
        cmd=['node',str(job/'node_modules/typescript/bin/tsc'),'--noEmit','--pretty','false']
        out=subprocess.run(cmd,cwd=src,env=r.env(work),text=True,capture_output=True,timeout=100)
        if out.returncode:print((out.stdout+out.stderr)[:1200])
        assert out.returncode==0 and not out.stdout
        print('TypeScript strict project OK',flush=True)
    stamped=expected['web']['transformedMain']if expected else None
    clean,pc=build(r,root,work,source,trace,job,False,delta,stamped)
    r.emit(work/'pc.json',pc)
    mobile,apkSource=build(r,root,work,source,trace,job,True,delta,pc['transformedMain'])
    assert pc['observed']==apkSource['observed']
    assert pc['css']==apkSource['css']==A02['releaseReference']['cssAfter']
    assert r.dig(r.by(src))==source['compiler']
    r.emit(work/'mobile.json',apkSource)
    r.emit(work/'source.json',source)
    return r,proj,trace,source,clean,mobile,pc,apkSource

if __name__=='__main__':
    if len(sys.argv)!=6 or sys.argv[1]!='--calibrate':raise SystemExit('Run replay.py or see REPLAY.zh-CN.md')
    root,work,rise,drive=map(lambda x:Path(x).resolve(),sys.argv[2:6])
    run(root,work,rise,drive)
