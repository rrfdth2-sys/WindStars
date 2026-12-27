"""Export a complete, monotone prefix of one native session. No saves, models or environment paths."""
from pathlib import Path
from hashlib import sha256
import gzip,json,sys,os,re
if not __debug__:raise SystemExit('assertions must be enabled')
os.umask(0o077)
here=Path(__file__).resolve().parent
src,out=map(Path,sys.argv[1:3])
pins=json.loads((here/'pins.json').read_bytes())
def digest(b):return sha256(b).hexdigest()
def encode(d):return json.dumps(d,separators=(',',':'),ensure_ascii=False,allow_nan=False).encode()+b'\n'
def pick(d,names):return {k:d[k]for k in names.split()if k in d}
def put(path,b):
    assert not any(k in b for k in [b'/workspace/',b'/home/',b'file://',b'node_modules/',b'windstars.u01-g-',b'-----BEGIN',b'ghp_',b'github_pat_'])
    with (out/path).open('xb')as f:f.write(b)
out.mkdir()
final=(src/'complete.local.json').is_file()
meta=json.loads((src/(('complete' if final else 'partial')+'.local.json')).read_bytes())
assert meta['source']==pins['source'] and meta['test']==pins['test'] and meta['inputs']['manifest']==pins['web']
assert meta['route65']=='same-session' and meta['legacyInput']=='aefb32a4f6eceb5d4a1c2602a654a16ec7e77aed68d774a9258c15e665ae70dc'
assert digest((src/'yard.mjs').read_bytes())==pins['yard65']
assert digest((src/'down65.mjs').read_bytes())==pins['down']
if 'downSHA'in meta:assert meta['downSHA']==pins['down']
N=meta['ticks']
if '--aligned' in sys.argv:
    assert not final and len(sys.argv)==4
    N=N//360*360
    # Take only closed 360-step ranges from the live prefix. Later controls
    # and remarks belong to the next evidence cut of the same process.
    meta['reads']['checked']=N
    meta['reads']['clicks']=[v for v in meta['reads']['clicks'] if v[0]<N]
    for k in ['operations','pauses']:
        if k in meta:meta[k]=[v for v in meta[k]if v['n']<N]
    if N<10370:
        for k in ('fixtures','downSHA','operations','pauses','fixtureError'):meta.pop(k,None)
post=src/'post.local.jsonl'
postHash=sha256();extra={}
if post.exists():
    for raw in post.open('rb'):
        if not raw.endswith(b'\n'):break
        d=json.loads(raw)
        if d['n']>N:break
        assert d['n'] not in extra
        extra[d['n']]=pick(d,'n segment held body rot seatError layer live exit status')
        postHash.update(raw)
rows=[];fileLedger=[];private=sha256();project=sha256();chunks=[]
def pack(first,lines):
    data=b''.join(lines)
    gz=gzip.compress(data,compresslevel=8,mtime=0)
    if len(gz)>41900:
        assert len(lines)>1
        half=len(lines)//2
        pack(first,lines[:half]);pack(first+half,lines[half:]);return
    assert not re.search(rb'(/workspace/|/home/|file://|https?://|ghp_|github_pat_|windstars[.]u01-g-|node_modules/|-----BEGIN)',data)
    name=f'steps-{first:05d}.jsonl.gz'
    put(name,gz);chunks.append([name,len(lines),len(gz),digest(gz),digest(data)])
def projectOne(q):
    a=q['tide'];e=q['extra'];n=q['n']
    assert n==a['n']==q['steps']==q['solves']==a['solves'] and a['p']==q['p']
    assert a['capsule']==q['enabled'] and a['busy']==q['busy'] and a['active']==q['active'] and a['keys']==q['legacyCount']
    assert a['ground']==q['ground'] and a['air']==q['air'] and not q['coach'] and not q['hits']
    assert not any(q['perf']['motion'].values()) and not q['perf']['cabin']['failure']
    assert q['input'][1]==[] or all(k[0]in ['rail','keyboard']for k in q['input'][1])
    base=pick(q,'n solves steps active fallback guard guardFallbacks buffers vehicles lifts fullIndexes legacyCount climb wall anim delta')
    base['inputs']=q['input'][1];base['guard83']=q['perf']['motion'];base['failure85']=q['perf']['cabin']['failure']
    base['t']=pick(a,'p ground air capsule calling busy mounted role train cart call l z foot phase canBoard station ui button query proof block hit window layer saves rig')
    base['x']=pick(e,'target mode reverse revision phys health gear receiver hardware')
    base['post']=extra.get(n)
    return encode(base)
count=0;first=1
for num,f in enumerate(sorted(src.glob('steps-*.local.jsonl')),1):
    if count>=N:break
    assert f.name==f'steps-{num:03d}.local.jsonl'
    raw=f.read_bytes();lines=raw.splitlines()
    assert 1<=len(lines)<=60 and raw.endswith(b'\n')
    for line in lines:
        q=json.loads(line);count+=1
        assert count==q['n']<=N
        value=projectOne(q);project.update(value);rows.append(value)
        if len(rows)==360:
            pack(first,rows);first=count+1;rows=[]
    private.update(raw);fileLedger.append([num,len(lines),len(raw),digest(raw)])
if rows:pack(first,rows)
assert count>0 and count<=N
if final and not meta.get('error'):
    assert N==count==meta['end']['steps'] and private.hexdigest()==meta['reads']['rawHash']
    assert len(fileLedger)==meta['reads']['parts']
metaOut=pick(meta,'scope state source test main inputs started startedAt end seedPosition legacyInput settlement bootstrap station other yardOther downSHA fixtures fixtureError operations pauses')
metaOut['station']['st']=pick(metaOut['station']['st'],'id site stop closedPort registered seams home signal reverseSignal center rise deck lowPort highPort noPublicRouting oldTideWestInService')
metaOut['bootstrap']=pick(metaOut['bootstrap'],'restored position owners authority vehicles lifts active buffers closedPort publicRoute')
metaOut.update(dict(captured=count,reported=N,completeFile=final,stepSeconds=1/60,session='single high seed, original game and Rapier, simulated DOM',
                    tally=pick(meta['reads'],'checked low high firstFallback fullTicks bufferFailures legacy clicks guardReasons changes'),
                    tread=meta['walk']['tread'],rawStepsSha256=private.hexdigest(),postSteps=len(extra),
                    rawPostSha256=postHash.hexdigest(),projectionSha256=project.hexdigest(),chunks=chunks))
if 'error'in meta:metaOut['error']=str(meta['error']).split('\n')[0][:140]
put('run.json',encode(metaOut))
put('ledger.json',encode(fileLedger))
events=[]
for event in meta['tape']:
    if event['n']>count:continue
    events.append(pick(event,'n k p ground air capsule calling busy mounted role train cart phase canBoard station ui button window layer saves feet exit messages'))
for event in meta.get('marks',[]):
    if event['n']>count:continue
    events.append(pick(event,'n label train p body phase station target stop status layer seated busy enabled ground keys held reverse block hit exit fullFoot'))
events.sort(key=lambda x:x['n'])
put('events.json',encode(events))
print('export',count,'fixed steps',len(extra),'post-draw',len(chunks),'chunks',sum(c[2]for c in chunks),'bytes',project.hexdigest())
