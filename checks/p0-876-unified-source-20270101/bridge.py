"""Re-bind the checked A02 fixture to the new minified build. No Android tools or profile access."""
from assemble import *
from tempfile import TemporaryDirectory
def tools(root,tree,out,work,r):
    receipt=r.read(out/'android.json')
    web=out/'AndroidProject/app/src/main/assets'
    assert r.manifest(r.by(web))==receipt['web']==r.read(tree/'mobile.json')['manifest']
    old=A02['project']
    oldSource=old['source']
    stamp=receipt['source']
    assert receipt['recorder']==REC and receipt['app']==ID and stamp==r.read(tree/'source.json')['canonical']
    src=ref.HERE
    dst=work/'tests'
    def adapt(name,replacements):
        s=(src/name).read_text()
        for a,b in replacements:
            assert a in s,(name,a)
            s=s.replace(a,b)
        put(dst/name,s.encode())
    identity=[('D876-A02',REC),('DryBank-876-P1-Driving',BUILD),(oldSource,stamp)]
    index=[(old['entrySHA'],receipt['entrySHA']),(old['entry'],receipt['entry'])]
    adapt('prepare.py',identity+[('trace2','trace3'),(old['version'],VER)])
    adapt('validate.py',[index[0],('D876-A02',REC),("save['protectedKeys']==24","save['protectedKeys']==30")])
    checker=swap((root/'qa/trace/kit/check-report.mjs').read_bytes(),[('D876-A01',REC),('DryBank-876',BUILD),(ref.BASE,stamp)])
    assert sha(checker)=='2033e20b16f316c7ed2cf1f768ac4b73971be147aa99f00d9ba44af66cd7cf82'
    adapt('read-trace.mjs',[('925ce8cbd9c62c7b84109ee29b9570547e637c93b1eac763d809307cbc3874da',sha(checker)),('A02','A03')])
    adapt('metric-tests.mjs',[])
    adapt('compiled.mjs',index+identity+[('A02','A03'),('function Xf()','function sp()'),('const y5=x0','const x5=z0'),
        ('723640','724016'),('737949','738328'),('726241','726617'),('726255','726631'),('const j2=Xf();','const B2=sp();'),
        ('j2 as androidTrace876,Qf','B2 as androidTrace876,ip')])
    adapt('save-menu.mjs',index+[('A02','A03'),('trace2','trace3'),
      ('M0="windstars"','C0="windstars"'),('function j3(','function R3('),
      ('const k3=','const S3='),('const Fp={ox:','const Jp={ox:'),
      ('const rw="windstars.m02-through.','const Aw="windstars.m02-through.'),('const Jn=new km','const n2=new Om'),
      ('const e5=new URL','const i5=new URL'),('function da(','function xa('),('const Y2=location','const Z2=location'),
      ('const ay="https:','const Cy="https:'),('dw(L6(localStorage,','Pw(P6(localStorage,'),(',t=l?.book??new ai(', ',t=l?.book??new wi('),
      ('manage:iy,decode:jp,slot:hn,back:M3,old:k3,prefix:cw,android:Y2','manage:Sy,decode:Zp,slot:pn,back:C3,old:S3,prefix:_w,android:Z2'),
      ('Jn.start(','n2.start('),("const names=['windstars.drybank876.trace1.'","const names=['windstars.drybank876.trace2.','windstars.drybank876.trace1.'")])
    put(dst/'check-report.mjs',checker)
    shutil.copytree(root/'original',work/'original')
    shutil.copytree(root/'qa/trace/kit',work/'qa/trace/kit')
    obs=work/'qa/trace/candidate'
    shutil.copytree(tree/'qa/trace/candidate',obs)
    host=r.by(obs/'android')
    emit(obs/'restore.json',dict(candidate=r.dig(host)))
    emit(work/'contract.json',dict(project=receipt,android=dict(after=r.dig(host),hostFiles=r.hashes(host))))
    return dst,web
def check(root,stage,out,dest,platform,ecj):
    r,proj=load(root)
    ref.new_output(dest)
    with TemporaryDirectory(dir=dest.parent,prefix='rig-')as w:
        work=Path(w)
        tests,web=tools(root,stage,out,work,r)
        put(tests/'run.py',b"""from validate import checks
from prepare import Path,json,sys
work,web,platform,ecj=map(Path,sys.argv[1:])
checks(work,web,platform,ecj,json.loads((work/'contract.json').read_bytes()),work/'run')
""")
        r.call(work,sys.executable,'-B',tests/'run.py',work,web,platform,ecj)
        logs=work/'run/proof'
        assert len(r.read(logs/'save-menu.json')['checks'])==22
        assert r.read(logs/'java.json')['classes']==16
        assert r.read(logs/'compiled.json')['matchingCases']==28
        assert r.read(logs/'save-menu.json')['priorValueReads']==0
        assert r.read(logs/'save-menu.json')['protectedKeys']==30
        assert r.read(logs/'metrics.json')['excludedSynthetic']
        assert len(r.read(logs/'callbacks.json')['checks'])==19
        assert len(r.read(logs/'identity-test.json')['prior'])==2
        assert r.read(logs/'wire.json')['results'][0]['javaByteEqual']
        assert (tests/'check-report.mjs').read_bytes()==(work/'run/temporary/checks/check-report.mjs').read_bytes()
        shutil.copytree(logs,dest/'proof')
        for k in ['check-report.mjs','read-trace.mjs']:put(dest/'reader'/k,(tests/k).read_bytes())
        print('A03 menus and traces, bridge, callbacks, metric exclusions, 30 old sentinels OK')
if __name__=='__main__':check(*(Path(p).resolve()for p in sys.argv[1:]))
