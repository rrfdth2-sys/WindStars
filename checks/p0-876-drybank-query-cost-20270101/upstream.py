"""Verify upstream already captured P1 Web counters and source identity. Never consumes a profile."""
import hashlib as H,sys,json,lzma,io,zipfile,subprocess
from pathlib import Path
if not __debug__:raise RuntimeError('assertions required')
folder=Path(__file__).resolve().parent
db,stock,helpers,up=map(Path,sys.argv[1:5])
# up is a checkout of just the public evidence from the pinned upstream commit.
refs=[["checks/k-876-drybank-p1-rail-20270101/identity.json","9bc3d4159bdd20e367e32a1500ced2551ebe541d"],["checks/k-876-drybank-p1-berth-label-20270101/source.json","77410f3bc1026df65a75e7d12e2cc374e474b81e"],["checks/k-876-drybank-p1-driving-qa-20270101/match.json","f26ca4f2586e2fcd71a9162ea219268e00fbbbbf"],["checks/k-876-p1-wing-20270101/lineage.json","78fbc7201bf8278fa3d1e7b883ad91d3f0a9977f"],["checks/k-876-p1-wing-20270101/stream.json","4a2d6bdac3e06a63d9eecfe2c1f4a45bd92b5f22"]]
def read(p):
    local=up/p
    if not local.is_file():local=up/p.split('/')[1]/p
    return local.read_bytes()
def sha(b):return H.sha256(b).hexdigest()
def blob(b):return H.sha1(b'blob '+str(len(b)).encode()+b'\0'+b).hexdigest()
def pin(p,b):
    raw=read(p)
    assert blob(raw)==b
    return json.loads(raw)
identity,css,match,lineage,receipt=(pin(p,h)for p,h in refs)
locked=folder.parent/'p0-876-drybank-frame-cpu-20270101'
raw=subprocess.check_output([sys.executable,'-B',str(locked/'inputs.py'),str(db),str(stock),str(helpers)])
assert raw==(locked/'inputs.json').read_bytes()
retained=json.loads(raw)
assert identity['app']['archive']==retained['zipSha256']
assert identity['stockChanges']==['src/perf-travel.ts'] and identity['p1Changes']==['src/core/manage.ts']
assert css['before']==identity['desktop'] and css['onlyChanged']=='src/style.css' and css['unchanged']==875
assert match['stockWeb']==identity['app']['verify']['play.mjs'].split()[-1]
assert match['p1Web']==identity['app']['web'] and match['unchangedGameJS']==30 and match['changed']==['assets/index-7VF0IE2q.css']
assert match['candidate']==lineage['web'] and lineage['matchingHunks']==15
with zipfile.ZipFile(db)as z:
    inner=z.read('WindStars-K876-DryBank-Private-20261231/Recovery/DryBank-Inputs.zip')
with zipfile.ZipFile(io.BytesIO(inner))as z:
    prefix='candidate/coach/'
    keys=sorted(k[len(prefix):] for k in z.namelist()if k.startswith(prefix))
    assert len(keys)==len(set(keys))==876
    h=H.sha256()
    for k in keys:h.update(k.encode()+b'\0'+z.read(prefix+k)+b'\0')
    assert h.hexdigest()==identity['stock']==lineage['drySource']
    paths=['src/'+p+'.ts'for p in ('physics','main','game','world/p0-owner53','world/sealed-cells','world/local-index','world/solver-regions','world/p0-query56',
        'cartography/m02-s43-carrier','cartography/m02-s43-scoped-route','cartography/m02-shaft-host','cartography/m02-shaft-turnout',
        'cartography/m02-shaft-entry','cartography/m02-world-ride','cartography/m02-transfer-desk','cartography/m02-transfer-native-fixture',
        'cartography/m02-unified-yard.local','cartography/m02-jade-mirror-entry','cartography/m02-intertie-switch','cartography/m02-loaded-lift-device')]
    paths=sorted(set(paths)|set(lineage['uniquePostimages'])|{'src/'+k for k in identity['sameModules']})
    files={p:sha(z.read(prefix+p))for p in paths}
    assert all(files['src/'+k]==v for k,v in identity['sameModules'].items())
    assert all(files[k]==v['sha256']for k,v in lineage['uniquePostimages'].items())
assert sha((stock/'web'/lineage['chunk']).read_bytes())==lineage['chunkSHA']
trace=read('checks/k-876-p1-wing-20270101/wing.jsonl.xz')
assert sha(trace)==receipt['compressedSHA256']=='8e4921517c27357711acf467fd41ccc0df2a3f9cbcd2df9cc55145dde3e6de9f'
plain=lzma.decompress(trace)
assert sha(plain)==receipt['sha256']
events=[json.loads(l)for l in plain.splitlines()]
assert events[0]['web']==match['candidate'] and events[0]['source']==css['after']
assert sum(row['tag']=='touch'and row['trusted'] for row in events)==12
frames=[r for r in events if r['tag']=='frame']
assert [r['n']for r in frames]==list(range(36,391,6))
out=[]
for r in frames:
    g,s,l,z,q=(r[k]for k in ('guard','sealed','local','solver','query56'))
    assert r['quality']==2 and not r['adaptive'] and r['size']==[800,400]
    assert r['level'].startswith('L+1')and r['colliders']==19659 and r['bodies']==627
    assert s['steps']==z['steps']==z['restored']==s['controllers']==r['n']==l['steps']==l['stepBuilds']+l['deferred']
    assert not any([z['bypass'],g['fallbacks'],g['reason'],s['fallback'],s['wokenHandles'],s['retiredHandles'],s['changes']])
    assert s['active']==106 and s['total']==7784 and all(s['buffers']) and all(r['closed'])
    assert l['demand']==q['refused']==q['declined'].get('player/castRayAndGetNormal',0)
    out.append([r['n'],s['queries'],l['reads'],s['controllers'],s['fullIndexes'],l['demand'],l['explicit'],l['stepBuilds'],
       l['deferred'],l['why'].get('periodic',0),g['plans'],g['covered'],z['masked'],s['scans'],z['scans'],r['anim'],r['ground']])
print(json.dumps(dict(commit='8616b24596c7259ce79ee9f453144b86dcb2e37c',webTrace=receipt['sha256'],compressed=sha(trace),refs=refs,
 archive=retained['zipSha256'],stockSource=identity['stock'],verified=retained['checked'],stockWeb=match['stockWeb'],desktopSource=identity['desktop'],
 wingSource=css['after'],wingWeb=match['candidate'],modules=files,
 differentFilesInTwoStages=['src/core/manage.ts','src/style.css'],columns='n queries localReads controllers fullIndexes demand explicit stepBuilds deferred periodic plans covered masked scans solverScans anim grounded'.split(),frames=out),ensure_ascii=False,indent=1))
