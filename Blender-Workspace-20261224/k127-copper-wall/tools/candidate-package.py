"""Build a small, private Studio review kit entirely from explicit allowlists."""
from hashlib import sha256
from pathlib import Path
import json
import os
import re
import sys
import zipfile

if not __debug__:
    raise RuntimeError('Python assertions are required')
os.umask(0o077)
here=Path(__file__).resolve().parent
job=Path(os.environ['WS_JOB'])
grass=Path(os.environ['WS_GRASS'])
kit=job/'Candidate'
for root in (grass,job,here):
    assert root.is_absolute() and root.resolve(strict=True)==root and root.is_dir()
assert grass!=job and grass not in job.parents
assert job not in here.parents and job!=here
for key in ('WS_FOUR','WS_STUDIO','WS_WEB','WS_E10'):
    if key in os.environ:
        src=Path(os.environ[key]).resolve(strict=True)
        assert job!=src and src not in job.parents
def digest(data):
    return sha256(data).hexdigest()
def read(f,expected=None):
    assert f.is_file() and f.resolve(strict=True)==f and 0<f.stat().st_size<4*1024*1024,f.name
    data=f.read_bytes()
    if expected:
        assert digest(data)==expected,f.name
    return data
def save(f,data):
    if f.exists():
        assert read(f)==data
    else:
        with f.open('xb') as h:
            h.write(data)
    assert read(f)==data
def dump(obj):
    return (json.dumps(obj,indent=2,ensure_ascii=False)+'\n').encode()
pins=json.loads(read(here/'candidate-pins.json'))
files={
   'From-E10B.glb':read(grass/'brook/from-e10b.glb',pins['review']['asset']),
   'registered.json':read(grass/'registered.json',pins['grass']['registered.json']),
   'review-sources.json':read(job/'review-sources.json',pins['review']['input']),
   'source.json':read(grass/'source.json','9faf8af459ca20c755b680632615fd89dc2b2c9db0eb59f2435f7362633ae055'),
   'License_Standard.txt':read(grass/'original/License_Standard.txt',
       '120710e542c3ebaf83856c4eb55b4a1e680593b39302eba7fdc5d942dfe78c58')
}
origin=json.loads(files['source.json'])
source=json.loads(files['review-sources.json'])
record=json.loads(files['registered.json'])
binding=source['binding']
assert origin['license']=='CC0-1.0' and origin['approved'] is False
assert origin['base']==source['base'] and origin['sourceFiles']['Grass.png']==binding['textureSHA256']
assert record['candidate']['fingerprint']==binding['fingerprint'] and not record['candidate']['reviewed']
assert record['runtimeNewApproved']==0 and record['candidate']['id']==binding['id']
assert digest(files['From-E10B.glb'])==binding['glbSHA256']
assert files['From-E10B.glb']==read(grass/'glade/from-e10b.glb')
kit.mkdir(exist_ok=True,mode=0o700)
assert kit.resolve(strict=True)==kit
for k,v in files.items():
    save(kit/k,v)
assert set(f.name for f in kit.iterdir())==set(files)
if sys.argv[1:]==['stage']:
    print('Verified read-only snapshot',len(files),binding['fingerprint'])
    sys.exit(0)
if sys.argv[1:] not in (['preflight'],['pack']):
    raise SystemExit('candidate-package.py stage | preflight | pack')
full=sys.argv[1:]==['pack']
report=None
if full:
    run=os.environ['WS_TEST_RUN']
    assert re.fullmatch(r'gui-\d\d',run)
    gui=job/run
    report=read(gui/'studio-receipt.json')
    receipt=json.loads(report)
    assert receipt['nativeV2'] and receipt['sharedLock'] and receipt['startupInert']
    assert receipt['temporaryContexts']==3 and receipt['binding']==binding
    assert receipt['blockedRoutes']>=10 and receipt['deniedMethods']==['POST','PUT']
    assert receipt['independentDraftKeys']==2 and receipt['defaultStorageUnchanged']
    assert receipt['invalidGLBRejected'] and receipt['runtimeNewApproved']==receipt['externalRequests']==receipt['errors']==0
    assert not receipt['productionExport'] and len(receipt['results'])==2
    assert receipt['route']=='/studio.html?v2=1&pending=1'
boundary=read(job/'boundary.json')
gate=json.loads(boundary)
assert gate['status']=='PASS' and gate['runtimeAdmissionBlocked'] and not gate['formalCatalogContainsCandidate']
blocked=[r for case in gate['reviewRejected'] for r in case['commands']]
assert len(blocked)==7 and all(r['exitCode']!=0 and not r['outputWritten'] for r in blocked)
contract=read(job/'contract.json')
assert json.loads(contract)['binding']==binding
if full:
    assert json.loads(contract)['inputs']==receipt['sourceSHA256']
snapshot=read(job/'snapshot-negative/result.json')
assert json.loads(snapshot)['rejected']==['glb','receipt','version']
entries={'Candidate/'+k:v for k,v in files.items()}
entries['Checks/snapshot.json']=snapshot
projection=read(job/'projection.json')
assert json.loads(projection)['binding']==binding
assert all(r['clipped']==0 for r in json.loads(projection)['outcomes'])
entries['Checks/projection.json']=projection
entries.update({'Checks/boundaries.json':boundary,'Checks/contract.json':contract})
if full:
    entries['Checks/studio.json']=report
for name in ('session.py','server.mjs','kernel.mjs','ui.mjs','pins.json','static.mjs'):
    base='candidate-'+name
    entries['Tools/'+base]=read(here/base)
entries['README.zh-CN.md']=read(here.parent/'CANDIDATE.md')
summaries=[]
if not full:
    # Do not substitute a CPU-built file for a download from a real browser.
    assert not list(job.glob('gui-*/studio-receipt.json')),'A browser receipt exists, validate with pack'
    note={'schema':'windstars.studio-pending.preflight.1','state':'HOLD',
          'scope':'Input templates and local Studio adapter only','browser':'NOT RUN',
          'savedDownloads':0,'coldReopens':0,'published':False}
    entries['Checks/HOLD.json']=dump(note)
    entries['README.zh-CN.md']=('# 预检交付 · 图形验收 HOLD\n\n本包含两个空白待审样板、一个登记快照、启动工具及独立数据检查。未验证浏览器保存和重开，未附满载工程或截图。以下为可复验步骤。\n\n'.encode()+entries['README.zh-CN.md'])
    for rec in source['cases']:
        key=rec['key']
        seed=rec['seed']
        start=read(job/'prep'/(key+'.start.review.json'))
        doc=json.loads(start)
        assert doc['host']==rec['project'] and doc['poses']==[] and doc['binding']==binding
        assert doc['scope']=='review-only' and not doc['runtimeApproved'] and doc['seed']==seed
        entries['Projects/'+str(seed)+'.start.review.json']=start
        summaries.append(dict(seed=seed,availableSlots=len(rec['poses']),savedDownload=False,reopened=False))
else:
    for rec,r,b in zip(source['cases'],receipt['results'],gate['reviewRejected'],strict=True):
        key=rec['key']
        seed=rec['seed']
        assert key==r['key'] and seed==r['seed']==b['seed'] and b['runtimeModelBlocked']
        raw=read(gui/(key+'.review.json'),r['reviewFileSHA256'])
        assert raw==read(job/'boundary'/(key+'.review.json'),b['sha256'])
        assert digest(raw)==r['repeatDownloadSHA256']
        assert r['saveEqualsDownload'] and r['restoredFromDraft'] and r['coldReopen']
        assert r['blockedJSON']>=5 and r['sourceLibraryUnchanged']
        start=read(job/'prep'/(key+'.start.review.json'))
        doc=json.loads(raw)
        assert dict(doc,poses=[])==json.loads(start)
        assert doc['host']==rec['project'] and doc['poses']==rec['poses'] and doc['binding']==binding
        assert len(doc['poses'])==r['instances'] and all(v['model']==binding['id'] and not v['solid'] for v in doc['poses'])
        assert doc['scope']=='review-only' and not doc['runtimeApproved']
        entries['Projects/'+str(seed)+'.start.review.json']=start
        entries['Projects/'+str(seed)+'.review.json']=raw
        image=read(gui/(key+'.studio.png'),r['capture']['fullImageSHA256'])
        assert r['capture']['changedPixels']>120 and image.startswith(b'\x89PNG\r\n\x1a\n')
        entries['Preview/'+str(seed)+'.studio.png']=image
        summaries.append(dict(seed=seed,instances=r['instances'],sameBytesAsBlockedCLI=True,
                           downloadSHA256=digest(raw),reopened=True))
for name,data in entries.items():
    if name.endswith(('.json','.mjs','.py','.md')):
        assert not re.search(rb'(/(?:workspace|home|Users|mnt)/|[A-Za-z]:\\(?:Users|Documents)\\|github_[a-z]+_|-----BEGIN [^-]*KEY|libfile[_-])',data)
entries['SHA256SUMS']=(''.join(digest(data)+'  '+name+'\n' for name,data in sorted(entries.items()))).encode()
name='WindStars-Studio-Review-Only.zip' if full else 'WindStars-Studio-Review-Preflight.zip'
dest=here.parent/'delivery'/name
assert dest.parent.is_dir() and dest.parent.resolve()==dest.parent and not dest.is_symlink()
with zipfile.ZipFile(dest,'x',compression=zipfile.ZIP_DEFLATED,compresslevel=6) as z:
    for name,data in sorted(entries.items()):
        z.writestr(name,data)
with zipfile.ZipFile(dest) as z:
    assert z.testzip() is None and z.namelist()==sorted(entries)
    for name,data in entries.items():
        assert z.read(name)==data
out={'schema':'windstars.studio-pending.private-archive.1','sha256':digest(read(dest)),
    'bytes':dest.stat().st_size,'filesVerified':len(entries),'candidateGLBs':1,'fullWebAssets':0,
    'runtimeNewApproved':0,'base':source['base'],'id':binding['id'],'fingerprint':binding['fingerprint'],
    'studies':summaries,'browserReceiptSHA256':digest(report) if full else None,'registrySnapshotSHA256':digest(files['registered.json']),
    'published':False,'formalGameplay':'NOT RUN','artReview':'HOLD','device':'NOT RUN'}
out['graphicStatus']='PASS' if full else 'HOLD'
save(job/('archive.json' if full else 'preflight-archive.json'),dump(out))
print('PASS',out['sha256'],out['bytes'],len(entries))
