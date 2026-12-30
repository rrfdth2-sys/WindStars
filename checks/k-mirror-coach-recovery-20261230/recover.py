"""Offline recovery. No writes to a source, APK, save, profile or installed application."""
import argparse, hashlib, json, os, re, subprocess, tempfile, zipfile
from pathlib import Path, PurePosixPath

ROOT=Path(__file__).resolve().parent
PLAN='61e72c3621fa74eeaedc53d9098e9b22746ee41e8388e1f52143a96496b05aa5'
os.umask(0o077)
def need(ok,msg):
    if not ok: raise ValueError(msg)
def sha(b): return hashlib.sha256(b).hexdigest()
def stamp(data): return sha(json.dumps(data,ensure_ascii=False,separators=(',',':')).encode())
def digest(files):
    h=hashlib.sha256()
    for k,b in sorted(files.items()): h.update(k.encode()+b'\0'+b+b'\0')
    return h.hexdigest()
def catalog(files):
    return [dict(name=k,bytes=len(v),sha256=sha(v)) for k,v in sorted(files.items())]
def safe(k):
    p=PurePosixPath(k)
    need(k and k==p.as_posix() and not p.is_absolute() and '..' not in p.parts and ':' not in k and '\\' not in k,'unsafe relative path')
    return k

def config():
    b=(ROOT/'plan.json').read_bytes()
    need(sha(b)==PLAN,'plan hash mismatch')
    m=json.loads(b);art=json.loads((ROOT/'assets.json').read_bytes())
    need(len(art)==70 and stamp(art)==m['web']['assetsHash'],'asset list mismatch')
    for item in art: safe(item['name'])
    for s in m['stages'][1:]:
        data=patch(s).read_bytes()
        need(sha(data)==s['sha256'],'patch mismatch '+s['patch'])
        names=[safe(x.decode())for x in re.findall(rb'^\+\+\+ b/([^\r\n\t]+)',data,re.M)]
        need(sorted(names)==sorted(s['changes']),'unexpected patch targets')
    return m,art

def patch(s):
    p=ROOT/s['patch']
    if p.exists(): return p
    return ROOT.parent.parent/s['origin']   # Existing Git branch, exact bytes checked above.

def inventory(root,source=False):
    need(root.is_dir() and not root.is_symlink(),'expected a directory, not an APK or ZIP')
    out={}
    def read(d):
        for p in d.iterdir():
            if source and d==root and p.name in ('node_modules','.git'): continue
            if source: need(p.name.lower() not in ('profile','profiles','userdata','saves','.env','.git','.ssh'),'keep private data outside coach')
            need(not p.is_symlink(),'unexpected symlink outside dependencies')
            if p.is_dir(): read(p)
            else:
                need(p.is_file(),'unexpected file type')
                out[safe(p.relative_to(root).as_posix())]=p.read_bytes()
    read(root)
    return out

def inspect_source(root,m):
    need((root/'tools/m04-69.mjs').is_file() and (root/'src/game.ts').is_file(),'need the original coach source root')
    xs=inventory(root,True);key=digest(xs)
    ids=[i for i,s in enumerate(m['stages'])if key==s['tree'] and len(xs)==s['files']]
    need(len(ids)==1,'unrecognized complete source tree, refusing to apply')
    i=ids[0]
    part=xs['tools/m04-69.mjs'].split(b'const proof=',1)[1].split(b'\nfunction attachRidge',1)[0]
    pins=json.loads(part)['files']
    need(len(pins)==m['stages'][i]['pins'] and all(sha(xs[k])==v for k,v in pins.items()),'source pins mismatch')
    return i,xs

def write_new(root,files):
    for k,v in files.items():
        dst=root/safe(k);dst.parent.mkdir(parents=True,exist_ok=True)
        with dst.open('xb')as f:f.write(v)

def output(src,dst):
    need(not dst.is_symlink() and not dst.exists(),'destination exists, choose a fresh path')
    dst=dst.resolve()
    need(dst.parent.is_dir() and not dst.is_relative_to(src.resolve()),'use an existing parent outside the input tree')
    return dst

def apply_patch(tree,p,reverse=False,only=(),reject=False):
    args=['git','apply','--no-index','--whitespace=error']
    if reverse: args+=['-R']
    args+=['--include='+safe(n)for n in only]
    trial=subprocess.run(args+['--check',str(p)],cwd=tree,capture_output=True)
    if reject:
        need(trial.returncode==1,'expected rejection');return
    need(trial.returncode==0,'git apply --check rejected '+p.name)
    subprocess.run(args+[str(p)],cwd=tree,check=True)

def transition(tree,m,i,j):
    step=1 if i<j else -1
    for a in range(i,j,step):
        b=a+step;s=m['stages'][max(a,b)]
        apply_patch(tree,patch(s),step<0)
        need(inspect_source(tree,m)[0]==b,'stage digest mismatch')
        print('checked',m['stages'][b]['id'][:7],m['stages'][b]['tree'])

def restore(src,dst,m,target):
    dst=output(src,dst)
    i,xs=inspect_source(src,m)
    j=next(k for k,s in enumerate(m['stages']) if s['id'].startswith(target))
    need(i!=j,'already at this stage, nothing written')
    with tempfile.TemporaryDirectory(dir=dst.parent)as scratch:
        tree=Path(scratch)/'coach';tree.mkdir();write_new(tree,xs)
        transition(tree,m,i,j)
        transition(tree,m,j,i)
        need(inventory(tree,True)==xs,'rollback failed')
        transition(tree,m,i,j)
        need(inventory(src,True)==xs,'source changed while reading')
        dst.mkdir()
        write_new(dst,inventory(tree,True))
        need(inspect_source(dst,m)[0]==j,'new destination verification failed')
    print('SOURCE ONLY / reverse and reapply verified, no runtime or APK created')

def read_apk(path,m,art):
    a=m['apk']
    need(path.is_file() and path.stat().st_size==a['bytes'] and sha(path.read_bytes())==a['sha256'],'not the pinned original APK')
    with zipfile.ZipFile(path)as z:
        keys=[k for k in z.namelist() if k.startswith('assets/')and not k.endswith('/')]
        need(len(set(keys))==len(keys)==101,'APK entries')
        files={safe(k[len('assets/'):]):z.read(k) for k in keys}
    need(stamp(catalog(files))==m['stages'][0]['web'],'original Web catalog')
    html=files['index.html']
    need(sha(html)==a['index'],'original entry')
    refs=re.findall(r'(?:src|href)="\./([^"]+\.(?:js|css))"',html.decode())
    need(refs and all(k in files for k in refs) and any(k.endswith('.js')for k in refs),'original entry dependencies')
    assets={t['name']:files[t['name']] for t in art}
    need(catalog(assets)==art,'asset mismatch')
    print('ORIGINAL APK / 101 files, entry references',refs,'/ 70 exact static assets. Not the target build.')
    return assets

def web(root,m,art):
    w=m['web'];run=root/'runner' if (root/'runner').is_dir()else root
    data=inventory(run/'web')
    need(len(data)==101 and stamp(catalog(data))==w['manifest'] and sha(data['index.html'])==w['entry'],'wrong Web build, do not launch')
    need(catalog({k['name']:data[k['name']]for k in art})==art,'wrong assets')
    need(sha((run/'play.mjs').read_bytes())==w['launcher'] and sha((run/'Play-High.cmd').read_bytes())==w['cmd'],'launcher mismatch')
    need(stamp(catalog(inventory(run/'runtime')))==w['runtime'],'runtime mismatch')
    print('TARGET WEB BYTES ONLY / OK 101',w['manifest'])

def main():
    p=argparse.ArgumentParser(description=__doc__)
    sub=p.add_subparsers(dest='op',required=True)
    sub.add_parser('audit')
    for op in ['apk','assets','source','apply','web']:
        q=sub.add_parser(op);q.add_argument('input',type=Path)
        if op in ['assets','apply']:q.add_argument('new',type=Path)
        if op=='apply':q.add_argument('--to',choices=['437291b','3771d1c','e9b6591','454818c'],default='454818c')
    a=p.parse_args();m,art=config()
    if a.op=='audit':
        print('OK / 3 pinned patches, 70 asset hashes. No runnable game included.')
    elif a.op=='web':web(a.input,m,art)
    elif a.op=='source':print('SOURCE',m['stages'][inspect_source(a.input,m)[0]]['id'])
    elif a.op=='apply':restore(a.input,a.new,m,a.to)
    else:
        files=read_apk(a.input,m,art)
        if a.op=='assets':
            dst=output(a.input,a.new);dst.mkdir();write_new(dst,files)
            need(catalog(inventory(dst))==art,'readback mismatch')
            print('STATIC ONLY / 70 files read back. No game entry.')
if __name__=='__main__':
    try: main()
    except (ValueError,KeyError,IndexError,OSError,subprocess.CalledProcessError,zipfile.BadZipFile) as e:
        raise SystemExit('STOP / '+str(e))
