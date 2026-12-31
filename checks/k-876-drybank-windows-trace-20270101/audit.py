"""Check one received private archive in a fresh disposable directory, never an existing profile."""
from pathlib import Path
import hashlib, json, subprocess, sys, tempfile, zipfile
if not __debug__: raise SystemExit("assertions required")
def digest(data):return hashlib.sha256(data).hexdigest()
here=Path(__file__).resolve().parent
pins=json.loads((here/'build.json').read_bytes())
src=Path(sys.argv[1])
assert digest(src.read_bytes())==pins['package']['sha256'] and src.stat().st_size==pins['package']['bytes']
def check(*a,**kwargs):
    p=subprocess.run(a,check=True,stdout=subprocess.PIPE,timeout=65,**kwargs)
    return p.stdout.decode().strip()
with tempfile.TemporaryDirectory(prefix='db876-w01-') as tmp:
    parent=Path(tmp)
    with zipfile.ZipFile(src) as z:
        assert z.testzip() is None and len(z.namelist())==len(set(z.namelist()))==pins["fileCount"]
        tag=Path(pins['package']['name']).stem
        assert all(n.startswith(tag+'/') and '..' not in n and '\\' not in n for n in z.namelist())
        z.extractall(parent)
    home=parent/tag
    app=home/'app'
    manifest=(home/'SHA256SUMS').read_bytes()
    assert digest(manifest)==pins['package']['manifest']
    declared={l[66:]:l[:64] for l in manifest.decode().splitlines()}
    actual={p.relative_to(home).as_posix():digest(p.read_bytes())for p in home.rglob('*')if p.is_file()and p.name!='SHA256SUMS'}
    assert declared==actual and len(actual)+1==pins['fileCount']
    assert all(actual[k]==v for k,v in pins['launch'].items())
    checks={}
    for mode,cmd,sha in [('Clean','control.mjs',pins['raw']),('Trace','trace.mjs',pins['trace'])]:
        line=(home/('Play-'+mode+'.cmd')).read_text().splitlines()
        assert line==['@echo off','cd /d "%~dp0app" || exit /b 1','node '+cmd+' --high','if errorlevel 1 pause']
        msg=check('node',cmd,'--verify',cwd=app)
        assert msg=='OK 101 '+sha
        checks[mode]=msg
    for filename in pins['changed']:
        check('node','--input-type=module','--check',input=(app/'trace'/filename).read_bytes())
    def hashes(root):return {p.relative_to(root).as_posix():p.read_bytes()for p in root.rglob('*')if p.is_file()}
    clean=hashes(app/'web')
    art={n:b for n,b in clean.items() if not n.startswith('assets/') and n!='index.html'}
    diag=art|hashes(app/'trace')
    def manifest_for(d):
        return digest(json.dumps([{'name':k,'bytes':len(v),'sha256':digest(v)}for k,v in sorted(d.items())],ensure_ascii=False,separators=(',',':')).encode())
    assert len(art)==70 and len(diag)==101 and manifest_for(art)==pins['originalArt']
    assert manifest_for(diag)==pins['trace'] and manifest_for(clean)==pins['raw']
    evidence=dict(package=pins['package'],filesVerified=len(actual),uniqueArt=len(art),syntaxChecked=list(pins['changed']),
        launchers=checks,runtime=check("node","--version"),cleanWeb=manifest_for(clean),traceWeb=manifest_for(diag),
        cmd='CRLF template and exact CLI checked. No Windows process.',playerData=False)
    if len(sys.argv)>2:
        evidence['probe']=json.loads(check('node',str(here/'probe.mjs'),str(home),str(Path(sys.argv[2]).resolve())))
    print(json.dumps(evidence,ensure_ascii=False,indent=1,sort_keys=True))
