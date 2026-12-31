"""Check two private copies against the release, the shipped receipts and a relocated Node entry.
python3 -B handoff.py LOCAL_ZIP DOWNLOADED_ZIP
Never starts Chromium or reads storage. Only reports digests and counts.
"""
import os,sys,hashlib,json,zipfile,lzma,re,subprocess,tempfile,stat,shutil
from pathlib import Path
from rebuild import read,source,web,base,oldweb,h,sha,prior,current,originalZip,title,checkzip,put,enc
assert __debug__
os.umask(0o077)
here=Path(__file__).resolve().parent
a,b=[Path(p).resolve(strict=True)for p in sys.argv[1:]]
pin=read(here/'archive.json')
expected='45ecc5a4fc16d823e3a4f71c67a9f10356fd06cd56e97d6656484553a489b7ef'
assert pin['sha256']==expected and pin['bytes']==104604866
assert a.is_file() and b.is_file() and not a.samefile(b)
assert a.stat().st_size==b.stat().st_size==pin['bytes']
assert h(a)==h(b)==expected
with a.open('rb') as p,b.open('rb') as q:
 while True:
  buf=p.read(2**20)
  assert q.read(2**20)==buf
  if not buf:break
pre=read(here/'preflight.json')
post=read(here/'readback-rebuild.json')
assert pre.pop('elapsedS')>0 and post.pop('elapsedS')>0 and pre==post
assert post['exactArchive']==expected and post['source']==source and post['manifest']==web
assert all(post[k] for k in ('actualVerifier','changedEntryRejected','originalRestored','full','byteForBytePlayer','independentRebuildDirectory'))
res=post['reconstruction']
assert res['original']==base and res['originalWeb']==oldweb and res['samePlayerFiles']==res['rollbackReconstructed']==120
assert res['changed']==['src/perf-travel.ts']and res['publicUnchanged']==70 and res['runtimeUnchanged']==17
lease=read(here/'touch/lease.json')
assert lease['archive']==expected and lease['attempts']==1 and not lease['started'] and lease['exit']==73
q=read(here/'all44.json')
assert q['source']==source and q['web']==web
assert len({i['id']for i in q['markers']})==len(q['markers'])==44 and all(i['status']=='PASS' and i['landed']and i['walked']and i['returned']for i in q['markers'])
scope=read(here.parent/prior/'scope.json')
assert scope['isolated']==source and scope['original']==base
assert scope['samePublic']==70 and scope['sameRuntime']==17 and scope['unchangedSources']==875
assert {t['id']for t in q['browserC']['spots']}==set(scope['undergroundWaterButtons'])
with tempfile.TemporaryDirectory(prefix='ws-portable-') as d:
 w=Path(d)
 assert shutil.disk_usage(w).free>180*1024**2
 test=w/'风与群星 试玩 (独立)'/title
 test.mkdir(parents=True)
 with zipfile.ZipFile(b)as z:
  sizes=sum(rec.file_size for rec in z.infolist())
  names=z.namelist()
  checkzip(z,names)
  assert len(names)==len({n.casefold()for n in names})==129
  longest=max(len(k.encode('utf-16-le'))//2 for k in names)
  for k in names:
   assert k.startswith(title+'/') and not re.search(r'[\x00-\x1f\\:*?"<>|]',k)
   for part in k.split('/'):
    assert not part.endswith((' ','.')) and not re.fullmatch(r'(CON|NUL|PRN|AUX|COM[1-9¹²³]|LPT[1-9¹²³])',part.split('.')[0],re.I)
   put(test,k[len(title)+1:],z.read(k))
 assert longest<180 and not any(p.name=='Profile'for p in test.rglob('*'))
 inv=read(test/'Recovery/inventory.json')
 assert inv['original']==originalZip and inv['proof']==pin['evidence']
 with zipfile.ZipFile(test/'Recovery/DryBank-Inputs.zip')as z:
  for s in ('all44.json','run/streams.json','CASESUMS'):
   assert z.read('checks/'+current+'/'+s)==(here/s).read_bytes()
  path='checks/'+prior+'/dive-touch/receipt.json.xz'
  raw=lzma.decompress(z.read(path))
  assert sha(raw)==q['browserC']['sha256']
  receipt=json.loads(raw)
  assert receipt['source']==source and receipt['web']==web and receipt['outcome']=='COMPLETE'
  assert receipt['boot']==inv['player']['play.mjs']==lease['launcher']
  assert all(z.read('checks/'+prior+'/'+k)==(here.parent/prior/k).read_bytes()for k in ('dive.patch','SHA256SUMS','scope.json'))
 env=dict(PATH=os.environ['PATH'],HOME=str(w),LANG='C.UTF-8',TMPDIR=d)
 def run(*cmd,cwd=w):
  return subprocess.check_output(cmd,cwd=cwd,env=env,text=True).strip()
 assert not run('sha256sum','--check','--quiet','SHA256SUMS',cwd=test)
 cli=run('node',str(test/'play.mjs'),'--verify')
 assert cli=='OK 101 '+web
 js="""const path=require('node:path'),assert=require('node:assert/strict');
 const p=process.argv[1],rt=require(path.join(p,'runtime','index.js'));
 assert.equal(typeof rt.chromium.launchPersistentContext,'function');
 console.log('runtime loaded');"""
 assert run('node','-e',js,str(test))=='runtime loaded'
 assert not any(p.name=='Profile'for p in w.rglob('*'))
 assert set(inv['player'])=={k[len(title)+1:]for k in names if k[len(title)+1:].startswith(('web/','runtime/'))or k in (title+'/play.mjs',title+'/Play-High.cmd')}
 assert all(h(test/k)==digest for k,digest in inv['player'].items())
 proof=dict(archive=expected,zipBytes=b.stat().st_size,unpackedBytes=sizes,unpackedFiles=len(names),maxRelativeUTF16=longest,
   distinctFiles=True,byteMatched=True,windowsNameChecks=True,linuxUnicodePathWithSpaces=True,cliFromDifferentWorkingDir=cli,
   runtimeModuleLoaded=True,profileCreated=False,checksums=128,playerFiles=120,original=base,source=source,web=web,
   shippedEvidence=inv['proof'],shippedBrowserReceipt=sha(raw),cpu=q['totals'],newBrowser=lease['result'],priorBrowserSpots=[t['name']for t in q['browserC']['spots']],
   rebuiltBothIndependently=True,summaryMatchExceptTime=True,notRun=['Windows execution','new Chromium session','Android','device FPS','occupied rail transfer on this candidate'])
 print(json.dumps(proof,indent=2,ensure_ascii=False))
