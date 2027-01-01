"""Verify both independent outputs, archives and the exact scope of changes. No browser or profile operations."""
from pathlib import Path
import hashlib,sys,os,json,re,subprocess
if not __debug__:raise SystemExit('assertions must be enabled')
here=Path(__file__).resolve().parent
a,b,prev,archive,old,oldDev=[Path(i).resolve() for i in sys.argv[1:]]
name='WindStars-DryBank-Complete-Terrain-20270101'
def sha(v):return hashlib.sha256(v).hexdigest()
def h(p):
 with p.open('rb')as fp:return hashlib.file_digest(fp,'sha256').hexdigest()
def j(p):return json.loads(p.read_bytes())
def catalog(root,src=False):
 d={}
 for p in root.iterdir():
  if src and p.name=='node_modules':continue
  for f in ([p] if p.is_file()else p.rglob('*')):
   if f.is_file():
    assert not f.is_symlink() and f.resolve().is_relative_to(root)
    d[f.relative_to(root).as_posix()]=h(f)
 return d
def tree(root):
 z=hashlib.sha256()
 for k in sorted(catalog(root,True)):z.update(k.encode()+b'\0'+(root/k).read_bytes()+b'\0')
 return z.hexdigest()
s=j(here/'source.json');m=j(here/'build.json');l=j(here/'launcher.json')
assert h(archive)==s['archive'] and h(oldDev)==s['archive']and h(old)=='95108436f9d9389510c1401f8334a5f660fd284c2a588d6474e9d004b59674aa'
assert m['source']==s['source']==l['source'] and l['web']==m['manifest']
assert all(h(here/k)==v for k,v in s['patches'].items())
assert not a.samefile(b) and not (a/'source/coach').samefile(b/'source/coach')
assert not (a/'node_modules').samefile(b/'node_modules')
for k in ['source.json','build.json','launcher.json','files.json','production/manifest.json','production/observed.json','source/flags.json']:
 assert h(a/k)==h(b/k)
 if (here/k).is_file():assert h(a/k)==h(here/k)
for path in (a,b):
 assert tree(path/'source/coach')==m['source'] and h(path/'source/flags.json')==s['flags']
 assert h(path/'production/observed.json')==m['observer']
 run=path/name
 assert catalog(run)==j(path/'files.json')and len(catalog(run))==121
 assert h(run/'play.mjs')==l['launcher'] and not l['memoryOverlay']
 assert h(run/'desktop-save.mjs')==l['port'] and h(run/'Play-High.cmd')==l['cmd']
 assert subprocess.check_output(['node','play.mjs','--verify'],cwd=run,text=True,env={'HOME':str(path),'PATH':os.environ['PATH']}).strip()=='OK 101 '+l['web']
 assert not any((path/'.local/share/WindStars').glob('*'))
 assert len(catalog(run/'runtime'))==17
 for member in j(path/'production/manifest.json'):assert h(run/'web'/member['name'])==member['sha256']
 assert (run/'web'/m['index']).read_text().count('new Float64Array(3249)')==1
 assert (run/'web'/m['index']).read_text().count('const s=Xr(e,u*52,o*52)')==1
 assert (run/'web'/m['index']).read_text().count('const L=ws(v,b,k,void 0,s)')==1
assert h(a/'source/flags.json')==h(prev/'source/flags.json')
prevRun=prev/'WindStars-DryBank-Complete-P1-20270101'
assert subprocess.check_output(['node','play.mjs','--verify'],cwd=prevRun,text=True,env={'HOME':str(b),'PATH':os.environ['PATH']}).strip()=='OK 101 '+s['p1web']
assert tree(prev/'source/coach')==s['p1']
oldFiles=catalog(prev/'source/coach',True)
now=catalog(a/'source/coach',True)
assert now.keys()==oldFiles.keys() and len(now)==876
assert {k for k,v in oldFiles.items()if v!=now[k]}==set(s['changes'])=={'src/land.ts','tools/m04-69.mjs'}
specific=['src/main.ts','src/game.ts','src/character.ts','src/physics.ts','src/map.ts','src/perf-travel.ts','src/core/save.ts','src/core/m02-save-scope.ts','src/core/files.ts','src/core/manage.ts','src/style.css']
specific+=['src/cartography/'+n+'.ts'for n in ['m02-coach-service.local','m02-dual-entry','m02-shaft-turnout','m02-loaded-lift-device','m02-lift-through','m02-unified-yard.local','m02-return-unified-closed']]
assert all(oldFiles[n]==now[n]for n in specific)
assert not any('/P1-Driving-QA/'in f for f in catalog(a/name))
runtime=catalog(prevRun/'runtime');assert runtime==catalog(a/name/'runtime')
assert all(h(prevRun/f)==h(a/name/f)for f in ['Play-High.cmd','desktop-save.mjs'])
def normalize(p,manifest):
 q=p.read_text();fp=re.search("const fingerprint='([a-f0-9]{64})';",q)[1]
 assert sha(q.replace(fp,'0'*64).encode())==fp
 return re.sub(r'const profileName="[^"]+";', 'const profileName="REFERENCE";',q.replace(fp,'0'*64).replace(manifest,'WEB'))
assert normalize(prevRun/'play.mjs',s['p1web'])==normalize(a/name/'play.mjs',l['web'])
assert l['profile']in(a/name/'play.mjs').read_text() and l['profile']not in(prevRun/'play.mjs').read_text()
assets=catalog(a/name/'web');previous=catalog(prevRun/'web')
assert len(assets)==len(previous)==101
art={k:v for k,v in assets.items()if not k.startswith('assets/') and k!='index.html'}
assert len(art)==70 and all(previous[k]==v for k,v in art.items())
assert assets[m['css']]==previous[m['css']]==m['cssSHA']
matching=sum(previous.get(k)==v for k,v in assets.items())
assert matching==86
assert sha((prevRun/'web/index.html').read_bytes().replace(b'index-D3Ryl_qo.js',Path(m['index']).name.encode()))==assets['index.html']
assert all((a/name/k).read_bytes()==(b/name/k).read_bytes()for k in j(a/'files.json'))
receipt=dict(p1ArchivesUnchanged=True,oldPlayer=h(old),developer=h(archive),oldSource=s['p1'],oldManifest=s['p1web'],newSource=m['source'],newManifest=l['web'],verifiedFromIndependentPrivateArchive=True,candidateFiles=121,playerFileList=h(a/'files.json'),allFilesByteMatched=True,sourceCount=len(now),identicalSourceFiles=874,retained={k:now[k]for k in specific},samePathAndBytes=matching,assetCount=len(art),actor=art['liora.glb'],indexChangesOnlyMainScriptName=True,retainedCSS=m['cssSHA'],isolation=l['profile'],launcherDifference=['web seal','new profile name','self seal'],samePort=l['port'],runtimeCount=len(runtime),errors=0,newPlayerZip=False,newArchive=False)
print(json.dumps(receipt,ensure_ascii=False,indent=1))
