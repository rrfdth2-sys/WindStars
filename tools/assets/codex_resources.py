"""Read-only, explicit resource retrieval. Run from repo root; no merge or extraction."""
import argparse, hashlib, json, os, pathlib, subprocess, sys, tempfile, urllib.request, urllib.parse, zipfile
REF='refs/remotes/origin/handoff/ai-resources'
def git(*args):
    return subprocess.check_output(['git',*args])
def main():
    p=argparse.ArgumentParser()
    p.add_argument('id',nargs='?',default='list')
    p.add_argument('--out',type=pathlib.Path)
    a=p.parse_args()
    cfg=json.loads(git('show',REF+':assets/CODEX_RESOURCE_INDEX.json'))
    items={x['id']:x for x in cfg['assets']}
    if a.id=='list':
        for x in items.values(): print(x['id'],x['kind'],x['status'],sep='\t')
        return
    x=items.get(a.id)
    if x is None: p.error('unknown resource')
    if x['kind'] in ('commit','blocked','review'):
        print(json.dumps(x,indent=2));return
    if a.out is None: p.error('--out is required for file retrieval')
    root=pathlib.Path(git('rev-parse','--show-toplevel').decode().strip()).resolve()
    out=a.out.resolve()
    if out==root or root in out.parents: p.error('use a temporary directory outside the working tree')
    out.mkdir(parents=True,exist_ok=True)
    if x['kind']=='directory':
        # Git archive retains paths; do not unpack automatically.
        name=x['id']+'.tar'
    else: name=x.get('filename',pathlib.PurePosixPath(x.get('path','')).name)
    dest=out/name
    if dest.exists(): raise SystemExit('destination exists; not overwritten')
    fd,tmp=tempfile.mkstemp(dir=out,prefix='.partial-')
    os.close(fd);tmp=pathlib.Path(tmp)
    try:
        if x['kind']=='directory':
            with tmp.open('wb') as f: subprocess.run(['git','archive',REF,x['path']],stdout=f,check=True)
        elif x['kind']=='git-file':
            with tmp.open('wb') as f: subprocess.run(['git','show',REF+':'+x['path']],stdout=f,check=True)
        elif x['kind']=='release':
            url=x['url']
            if not url.startswith('https://github.com/rrfdth2-sys/WindStars/releases/download/'): raise ValueError('unexpected URL')
            with urllib.request.urlopen(url,timeout=60) as r,tmp.open('wb') as f:
                n=0
                while chunk:=r.read(1024*1024):
                    n+=len(chunk)
                    if n>x['size']: raise ValueError('size limit')
                    f.write(chunk)
        else: raise ValueError('unknown kind')
        if 'sha256' in x:
            if tmp.stat().st_size!=x['size']: raise ValueError('size mismatch')
            with tmp.open('rb') as f: digest=hashlib.file_digest(f,'sha256').hexdigest()
            if digest!=x['sha256']: raise ValueError('SHA256 mismatch')
            with zipfile.ZipFile(tmp) as z:
                if z.testzip() is not None: raise ValueError('ZIP CRC mismatch')
        os.link(tmp,dest)
        print(dest)
    finally: tmp.unlink(missing_ok=True)
if __name__=='__main__':main()
