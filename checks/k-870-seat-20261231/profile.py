"""Make one isolated profile for the private desktop preview. Web and runtime stay identical."""
from pathlib import Path
import hashlib,sys,shutil,os,subprocess,json
if not __debug__:raise RuntimeError()
os.umask(0o077)
def sha(p):return hashlib.sha256(p.read_bytes()).hexdigest()
PROFILE="R8-63-127K-Mirror-Seat-20261231"
ref='6ba33205a212b6afc68db6c113081a1e4704b1f4d60364ad63afacd747f9b16b'
web='029368e6c0c4ef63d3b366165e71f172850523d2460c030b5e493103d23f4917'
def make(src,dst):
    assert not dst.exists() and not dst.is_relative_to(src)
    script=src/'play.mjs'
    assert sha(script)==ref and sha(src/'Play-High.cmd')=='b167ded1f322e20495853313f5f96ff5bcc02f341b4d65d6847e310fa33dcc62'
    raw=script.read_bytes()
    changes=[('R8-63-127K-Four-World-Private',PROFILE),('R8-63 127K Four World Private','Mirror K 454818c Private 20261231'),
             ('viewport:test?.viewport??null,deviceScaleFactor:test?1:undefined,',
              "viewport:test?.viewport??null,deviceScaleFactor:test?1:undefined,\n    ...(test?.touch?{hasTouch:true,isMobile:true,locale:'zh-CN'}:{}),")]
    for (a,b),count in zip(changes,[1,3,1]):
        assert raw.count(a.encode())==count and b.encode() not in raw
        raw=raw.replace(a.encode(),b.encode())
    dst.mkdir(parents=True)
    for k in ['web','runtime']:shutil.copytree(src/k,dst/k,copy_function=os.link)
    shutil.copyfile(src/'Play-High.cmd',dst/'Play-High.cmd')
    (dst/'play.mjs').write_bytes(raw)
    for a,b in reversed(changes):raw=raw.replace(b.encode(),a.encode())
    assert raw==script.read_bytes()
    assert PROFILE in (dst/'play.mjs').read_text() and b'node play.mjs --high' in (dst/'Play-High.cmd').read_bytes()
    for d in (src,dst):
        line=subprocess.check_output(['node','play.mjs','--verify'],cwd=d,text=True).strip()
        assert line=='OK 101 '+web
    return dict(profile=PROFILE,sourceLauncher=ref,privateLauncher=sha(dst/'play.mjs'),cmd=sha(dst/'Play-High.cmd'),
        allWebAndRuntimeIdentical=True,cmdIdentical=True,role='Distinct profile and title plus a host-only touch option for the isolated test context',manifest=web,verify=line)
if __name__=='__main__':
    a,b,c=map(Path,sys.argv[1:]);res=make(a.resolve(),b.resolve())
    with c.open('x') as f:json.dump(res,f,indent=2);f.write('\n')
    print(res)
