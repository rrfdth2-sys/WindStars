"""Verify the separate small QA ZIP against the published byte inventory. No browser or builds."""
from pathlib import Path
import json,hashlib,sys,zipfile,subprocess,os
if not __debug__:raise RuntimeError('run with assertions')
os.umask(0o077)
here=Path(__file__).resolve().parent
app,archive,stage=[Path(s).resolve() for s in sys.argv[1:]]
assert not stage.exists()and not stage.is_relative_to(app)
bundle=json.loads((here/'private-bundle.json').read_bytes())
check=json.loads((here/'integrity.json').read_bytes())
sha=lambda b:hashlib.sha256(b).hexdigest()
assert sha(archive.read_bytes())==bundle['sha256'] and archive.stat().st_size==bundle['size']
stage.mkdir()
def run(*argv):
    return subprocess.check_output(['node',*argv],cwd=stage,text=True).strip()
before=run(app/'play.mjs','--verify')
assert before==check['before']
with zipfile.ZipFile(archive)as z:
    assert z.testzip() is None and len(z.namelist())==8
    assert sorted(z.namelist())==sorted(bundle['files'])
    for name,digest in bundle['files'].items():
        assert Path(name).name==name and z.getinfo(name).file_size<10000
        b=z.read(name)
        assert sha(b)==digest
        if name.endswith('.mjs'):assert (here/name).read_bytes()==b
        if name.endswith('.cmd'):assert b.count(b'\n')==b.count(b'\r\n') and b'node "%~dp0'in b
        with (stage/name).open('xb') as output:output.write(b)
for p in stage.glob('*.mjs'):run('--check',p)
results={}
for name,args in [('base',[]),('boards',['--verify-boards',stage/'DryBank-876.private-delta.json'])]:
    r=json.loads(run(stage/'board.mjs',app,*args))
    assert r==dict(check[name],servedEntries=0)
    results[name]=r['served']
assert run(app/'play.mjs','--verify')==before
print(json.dumps({'file':archive.name,'stageFresh':True,'sha256':bundle['sha256'],'size':bundle['size'],'membersChecked':8,
    'matchesPublishedEntry':True,'node':run('-v'),'originalVerifiedBeforeAndAfter':before,'observedCLI':results,
    'windowsCmd':'NOT RUN','newBrowser':False},indent=1))
