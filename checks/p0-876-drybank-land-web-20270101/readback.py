"""Verify the separate small QA ZIP against the published byte inventory. No browser or builds."""
from pathlib import Path
import json,hashlib,sys,zipfile,subprocess,os
if not __debug__:raise RuntimeError('run with assertions')
os.umask(0o077)
here=Path(__file__).resolve().parent
app,archive,stage=[Path(s).resolve() for s in sys.argv[1:]]
assert not stage.exists()and not stage.is_relative_to(app)
bundle=json.loads((here/'private-bundle.json').read_bytes())
assert archive.name==bundle['name']
check=json.loads((here/'integrity.json').read_bytes())
sha=lambda b:hashlib.sha256(b).hexdigest()
assert sha(archive.read_bytes())==bundle['sha256'] and archive.stat().st_size==bundle['size']
stage.mkdir()
def run(*argv):
    return subprocess.check_output(['node',*argv],cwd=stage,text=True).strip()
before=run(app/'play.mjs','--verify')
assert before==check['before']
with zipfile.ZipFile(archive)as z:
    assert z.testzip() is None and len(z.namelist())==10
    assert sorted(z.namelist())==sorted(bundle['files'])
    for name,digest in bundle['files'].items():
        assert Path(name).name==name and z.getinfo(name).file_size<10000
        b=z.read(name)
        assert sha(b)==digest
        if name.endswith('.mjs'):assert (here/name).read_bytes()==b
        if name.endswith('.cmd'):assert b.count(b'\n')==b.count(b'\r\n') and b'node "%~dp0'in b
        with (stage/name).open('xb') as output:output.write(b)
for p in stage.glob('*.mjs'):run('--check',p)
assert (stage/'SHA256SUMS').read_text()==''.join(v+'  '+k+'\n'for k,v in sorted(bundle['files'].items())if k!='SHA256SUMS')
assert (stage/'README.zh-CN.txt').read_text(encoding='utf-8-sig')==(here/'DEVICE.zh-CN.txt').read_text()
assert (stage/'Terrain.delta.json').stat().st_size==4901
assert subprocess.check_output(['node',here/'check.mjs',app,stage/'Terrain.delta.json'],cwd=stage)==(here/'integrity.json').read_bytes()
# Test the exact unpacked module's internal response, no browser.
cli=run('--input-type=module','-e',"""import {prepare,pins} from './terrain.mjs'
import {readFileSync} from 'node:fs'
import {join} from 'node:path'
import {distinct,derive} from './meter.mjs'
import assert from 'node:assert/strict'
const app=process.argv[1]
distinct(app,process.cwd())
assert(Object.values(derive([])).every(x=>x===null))
const a=await prepare(app),b=await prepare(app,'Terrain.delta.json',true)
let count=0
for(const f of a.catalog){
 const data=readFileSync(join(app,'web',f.name)),p=a.serve(f,data),v=b.serve(f,data)
 assert(p.equals(data))
 if(!p.equals(v)){assert(f.name===pins.target);count++}
}
assert(count===1&&b.summary.servedEntries===1)
console.log(count)
""",app)
assert cli=='1'
results={}
for name,args in [('base',[]),('terrain',['--verify-terrain',stage/'Terrain.delta.json'])]:
    r=json.loads(run(stage/'terrain.mjs',app,*args))
    assert r==dict(check[name],servedEntries=0)
    results[name]=r['served']
assert run(app/'play.mjs','--verify')==before
print(json.dumps({'file':archive.name,'stageFresh':True,'sha256':bundle['sha256'],'size':bundle['size'],'membersChecked':10,'differentLocalResponses':int(cli),
    'matchesPublishedEntry':True,'node':run('-v'),'originalVerifiedBeforeAndAfter':before,'observedCLI':results,
    'windowsCmd':'NOT RUN','newBrowser':False,'deviceJSON':'NOT RUN'},indent=1))
