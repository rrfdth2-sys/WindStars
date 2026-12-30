"""Prepare the one-shot local test. Reuse the last audited browser flags, disk checks and launcher."""
from pathlib import Path
import sys, os, json, hashlib, subprocess, gzip
if not __debug__:raise RuntimeError('assertions required')
T=Path(__file__).resolve().parent
P=T.parents[1]
OLD=T.parent/'c03-mirror-pair'
os.umask(0o077)
def sha(b):return hashlib.sha256(b).hexdigest()
def sub(s,a,b):
    assert s.count(a)==1,a[:90]
    return s.replace(a,b)
def files():
    s=(OLD/'touch.mjs').read_text()
    assert sha(s.encode())=='1c870693a0d44e23ee7248e9d9fa33e8bcb872fff46557fe3e003f25790a80ff'
    manifest='6f843ecf337f23f2cb94f981a8c52b6d293d2b709325671ada2786306df202cc'
    launcher='22b874ad98ebc77521ed03f3c2d3ee1c4c7466f450abbf243a95db6736647425'
    s=sub(s.split('function observe(){',1)[0],'d4dcadb10893b27b8d4a3a6c9ea29f1d9cf371773f6df2e8087ba6c7640521c7',manifest)
    s=sub(s,'8043d952d7e8f9cc781fc7dd9b6d1f5be2808c005354d3cf2b5096fd4d4e46e3',launcher)
    s+=(T/'observe.mjs').read_text()
    r=(OLD/'once.sh').read_text()
    assert sha(r.encode())=='354f03203aa1c7f57be7cc069fd94576f220fd59efd3ae5c6de466adda252189'
    r=sub(r,'9</tmp/windstars-render-serial.lock','9>>/tmp/windstars-render-serial.lock')
    r=sub(r,'"$M/isolated/web1/runner"','"$M/web1/runner"')
    r=sub(r,'  nice -n 17','  timeout -k 20s 480s nice -n 17')
    r=sub(r,'> "$M/browser.log" 2>&1','''> "$M/browser.log" 2>&1 || {
    code=$?
    echo "HOLD one-shot browser exited $code. No relaunch."
    exit "$code"
  }''')
    return r,s,manifest,launcher
def setup(work,exe):
    meta=json.loads((P/'checks/c03-mirror-joint-20261230/lineage.json').read_bytes())
    assert sha((P/'forge/c03-mirror-joint/joint.patch').read_bytes())==meta['patch']
    assert meta['patch']=='eb325f700a478515ede10929d83bae1818ae3b74da041b9d83434ee2303aa39d'
    old=json.loads(gzip.decompress((P/'checks/c03-mirror-facing-20261230/web.json.gz').read_bytes()))
    assert sha(exe.read_bytes())==old['engine']=='78af8b346e62fd075f14f898754c867a217302095cac0efb5560f9307aff3121'
    r,s,manifest,launcher=files()
    proof=json.loads((work/'web1/proof.json').read_bytes())
    assert proof['source']==meta['source']=='8354f1e8f747af016adcd8c65d4dffc983b5fa04811f6dc31db964d99054a2d8'
    assert proof['sourceFiles']==861 and proof['pins']==87 and proof['effective']==57 and proof['identicalAssets']==70
    assert proof['manifest']==manifest and proof['launcher']==launcher and proof['verified'][-1]=='OK 101 '+manifest
    assert sha((work/'web1/runner/play.mjs').read_bytes())==launcher
    assert sha((work/'web1/runner/web/liora.glb').read_bytes())=='cc2b0e4f5699d6973fbde738722dda8aba452e8c2ccc44f9082b25e010363826'
    dest=work/'observer'
    dest.mkdir()
    (dest/'once.sh').write_text(r)
    (dest/'touch.mjs').write_text(s)
    subprocess.run(['bash','-n',dest/'once.sh'],check=True)
    subprocess.run(['node','--check',dest/'touch.mjs'],check=True)
    print('ready',sha(s.encode()),flush=True)
if __name__=='__main__':
    work,exe=(Path(x).resolve() for x in sys.argv[1:3])
    setup(work,exe)
