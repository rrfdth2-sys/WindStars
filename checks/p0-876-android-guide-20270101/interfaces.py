"""Re-bind the checked A02 fixture to the new minified build. No Android tools or profile access."""
from bind import *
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
    adapt('prepare.py',identity+[('trace2','trace4'),(old['version'],VER)])
    adapt('validate.py',[index[0],('D876-A02',REC),("save['protectedKeys']==24","save['protectedKeys']==36")])
    checker=swap((root/'qa/trace/kit/check-report.mjs').read_bytes(),[('D876-A01',REC),('DryBank-876',BUILD),(ref.BASE,stamp)])
    assert sha(checker)=='faa6341f86870890006c4d09c579216dc224a3c030de929bcebb65bb63e78163'
    adapt('read-trace.mjs',[('925ce8cbd9c62c7b84109ee29b9570547e637c93b1eac763d809307cbc3874da',sha(checker)),('A02','A04')])
    adapt('metric-tests.mjs',[])
    adapt('compiled.mjs',index+identity+[('A02','A04'),('function Xf()','function Qf()'),
        ('723640','724007'),('737949','738316'),('726241','726608'),('726255','726622'),('const j2=Xf();','const j2=Qf();'),
        ('j2 as androidTrace876,Qf','j2 as androidTrace876,Kf')])
    adapt('save-menu.mjs',index+[('A02','A04'),('trace2','trace4'),('const Fp={ox:','const Tp={ox:'),
      ('const rw="windstars.m02-through.','const cw="windstars.m02-through.'),('const Jn=new km','const Jn=new Mm'),
      ('const ay="https:','const ry="https:'),('dw(L6(localStorage,','hw(L6(localStorage,'),
      ('manage:iy,decode:jp,slot:hn,back:M3,old:k3,prefix:cw,android:Y2','manage:ay,decode:Fp,slot:hn,back:M3,old:k3,prefix:dw,android:Y2'),
      ("const names=['windstars.drybank876.trace1.'","const names=['windstars.drybank876.trace3.','windstars.drybank876.trace2.','windstars.drybank876.trace1.'")])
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
        assert r.read(logs/'save-menu.json')['protectedKeys']==36
        assert r.read(logs/'metrics.json')['excludedSynthetic']
        assert len(r.read(logs/'callbacks.json')['checks'])==19
        assert len(r.read(logs/'identity-test.json')['prior'])==2
        assert r.read(logs/'wire.json')['results'][0]['javaByteEqual']
        assert (tests/'check-report.mjs').read_bytes()==(work/'run/temporary/checks/check-report.mjs').read_bytes()
        shutil.copytree(logs,dest/'proof')
        for k in ['check-report.mjs','read-trace.mjs']:put(dest/'reader'/k,(tests/k).read_bytes())
        print('A04 menus and traces, bridge, callbacks, metric exclusions, 36 old sentinels OK')
if __name__=='__main__':check(*(Path(p).resolve()for p in sys.argv[1:]))
