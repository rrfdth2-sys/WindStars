"""Offline proof of the exact ZIP. With --test-stage, use a caller-supplied, already verified local directory only."""
import os,sys,json,subprocess,zipfile,stat,re,hashlib
from pathlib import Path,PurePosixPath
assert __debug__ and len(sys.argv) in (2,5),'python3 verify-package.py ZIP [--test-stage VERIFIED_STAGE NEW_SCRATCH]'
here=Path(__file__).resolve().parent
meta=json.loads((here/'package-proof.json').read_bytes())
web=json.loads((here/'web-coach.json').read_bytes())
path=Path(sys.argv[1]).resolve()
def sha(b):return hashlib.sha256(b).hexdigest()
def encoded(d):return json.dumps(d,separators=(',',':'),ensure_ascii=False).encode()
assert path.stat().st_size==meta['bytes'] and sha(path.read_bytes())==meta['sha256']
assert web['manifest']['sha256']==meta['build'] and web['receipt']==meta['webReceipt']
prefix='WindStars-R8-65/'
with zipfile.ZipFile(path) as z:
    names=z.namelist()
    assert len(names)==len({k.casefold() for k in names})==meta['files']==129
    assert z.testzip() is None
    for k in names:
        assert k.startswith(prefix) and not re.search(r'[:\\]|//|(?:^|/)\.\.?/',k)
        assert stat.S_ISREG(z.getinfo(k).external_attr>>16)
        assert not set(PurePosixPath(k).parts).intersection({'.git','.env','node_modules','Profile','profile','seed.json','save.json'})
    def entry(k):return z.read(prefix+k)
    def inventory(tag):
        start=prefix+tag+'/'
        return [dict(name=k[len(start):],bytes=z.getinfo(k).file_size,sha256=sha(z.read(k))) for k in sorted(names) if k.startswith(start)]
    items,runtime=inventory('web'),inventory('runtime')
    assert len(items)==meta['web']==100 and len(runtime)==meta['runtime']==17
    assert sha(encoded(items))==meta['build'] and sha(encoded(runtime))==meta['runtimeSHA']
    assert sum(f['bytes'] for f in items)==web['manifest']['bytes']
    assert entry('web.manifest.json')==encoded(items) and sha(entry('web.receipt.json'))==meta['webReceipt']
    assert json.loads(entry('web.json'))==web and json.loads(entry('web.receipt.json'))['result']==web['manifest']
    assert sha(entry('play.mjs'))==meta['launcherSHA']
    assert set(meta['tools'])=={'Start-WindStars.cmd','START-HERE.txt','Check-First-Turn.cmd','retest.mjs','probe.mjs','report.mjs','Check-Q2.cmd','dash.mjs'}
    for k,h in meta['tools'].items():assert sha(entry(k))==h
    assert entry('dash.mjs')==(here/'dash.mjs').read_bytes()
    assert entry('Check-Q2.cmd')==(here/'Check-Q2.cmd').read_bytes().replace(b'\r\n',b'\n').replace(b'\n',b'\r\n')
    assert {'LICENSE','NOTICE','ThirdPartyNotices.txt'}.issubset({f['name'] for f in runtime})
    assert "join(parent,'WindStars','R8-65','Profile')" in entry('play.mjs').decode()
    for cmd,s in [('Start-WindStars.cmd','play.mjs" --high'),('Check-First-Turn.cmd','retest.mjs" 1 detail'),('Check-Q2.cmd','dash.mjs"')]:
        b=entry(cmd);assert b'\r\n' in b and b'\n' not in b.replace(b'\r\n',b'')
        assert ('node.exe "%~dp0'+s).encode() in b
    if len(sys.argv)==5:
        assert sys.argv[2]=='--test-stage'
        src,tmp=map(lambda x:Path(x).resolve(),sys.argv[3:])
        tmp.mkdir(mode=0o700)
        assert {prefix+p.relative_to(src).as_posix() for p in src.rglob('*') if p.is_file()}==set(names)
        omit={'web/index.html','runtime/index.js'}
        for k in names:
            key=k[len(prefix):];orig=src/key
            assert not orig.is_symlink() and orig.read_bytes()==z.read(k)
            if key not in omit:
                p=tmp/key;p.parent.mkdir(parents=True,exist_ok=True);os.link(orig,p)
        def run(args,error):
            q=subprocess.run(['node',*args],cwd=tmp,stdout=subprocess.PIPE,stderr=subprocess.PIPE,timeout=25)
            assert q.returncode!=0 and error in q.stderr.decode(),q.returncode
        run(['play.mjs','--verify'],'请先完整解压游戏目录')
        os.link(src/'web/index.html',tmp/'web/index.html')
        run(['play.mjs','--verify'],'本地浏览器启动组件校验失败')
        os.link(src/'runtime/index.js',tmp/'runtime/index.js')
        raw=subprocess.check_output(['node',tmp/'play.mjs','--verify'],cwd=tmp,timeout=25).decode().strip()
        assert raw=='OK 100 '+meta['build']
        for tool in ['play.mjs','retest.mjs','report.mjs','probe.mjs','dash.mjs']:
            subprocess.run(['node','--check',tool],cwd=tmp,check=True)
        run(['retest.mjs','1','prefix',str(src)],'请指向完整解压后的对应版本根目录')
        run(['dash.mjs',str(src)],'请指向完整解压的对应版本文件夹')
        print('PASS absent index, absent runtime, restored launcher, script parse and both wrong-control refusals')
print('PASS ZIP',meta['files'],meta['bytes'],meta['sha256'])
