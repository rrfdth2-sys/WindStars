"""Reduce locally generated records to numeric evidence. Never publish reports, saves or source trees."""
import csv,hashlib,json,sys,runpy
from pathlib import Path
assert __debug__
root,mobile,prior,out=[Path(x).resolve()for x in sys.argv[1:5]]
here=Path(__file__).resolve().parent
native=root/'host2';fixtures=root/'fixture4'
out.mkdir(mode=0o700)
def load(p):return json.loads(p.read_bytes())
def digest(p):return hashlib.sha256(p.read_bytes()).hexdigest()
def dump(name,data):(out/name).write_text(json.dumps(data,ensure_ascii=False,indent=2,allow_nan=False)+'\n')
def us(t):return round(1000*t)
reader=runpy.run_path(str(here/'arrival.py'))
old=reader['legacy'](prior/'pairs.py')
raw=reader['sized']
def analyze(data):return reader['analyze'](data,old)
beg=root/'start/delivery.json';end=root/'end/delivery.json'
assert digest(beg)==digest(end)==digest(prior/'delivery.json')=='4a28b5ed03c2803dcd9e641b59e88cc02d8fedf890343e8b1ace679e61c618a7'
s=load(beg);guard=load(native/'private.json');syn=load(fixtures/'synthetic.json')
overlay=load(root/'v3-overlay.json');types=load(root/'v3-types.json')
meter='src/cartography/m02-full-world-perf.local.ts'
assert all(digest(root/'v3'/p)==digest(native/p)==v for p,v in overlay['patched'].items())
assert all(digest(mobile/'coach'/p)==v for p,v in overlay['pins'].items())
assert digest(here/'arrival.patch')==overlay['patch']
assert guard['meter']==syn['meter']==overlay['patched'][meter]
assert syn['apk']==s['apkSHA256']
assert types['strict'] and types['noEmit'] and types['candidate']==types['base'] and types['base']['diagnostics']==0
assert guard['ok'] and guard['step']==1/60 and guard['quality']==2 and guard['mode']=='native-cpu'
assert all(guard[k]for k in ('ready','guards','twiceNoExtra','fold','copy','restored','cleanReturn','siteOnce','hidden','cancelNoStep'))
assert syn['legacy']['byteEqual'] and len(syn['results'])==len(syn['hashes'])==52
assert [syn['hashes'][k]for k in ['oldComplete','oldCancelled','oldMap','oldHidden']]==syn['legacy']['reports']
java=mobile/'android/Game.java'
assert digest(java)=='8dda3b71f9f9fa061600bbae986a1ee4be236a9cd0a14e0040ee337ccc3038ac'
assert all(x in java.read_text() for x in ['message.startsWith("perf:")','windstars.full-world-perf.v2','(perf?2:1)*1024*1024','"WindStars-perf-"+System.currentTimeMillis()'])
def check(file):
    data=raw(file);assert data.startswith(b'{"schema":"windstars.full-world-perf.v2"')
    report=json.loads(data);original=old['analyze'](data);ext=analyze(data)
    assert original['n']==ext['n']==len(report['frames'])
    assert original['status']==ext['status'] and original['gpu']==ext['gpu']=='unknown'
    safe=json.dumps(ext);assert not any(k in safe for k in ('"xyz"','"region"','"detail"','"layer"'))
    return report,ext
for k,sha in syn['hashes'].items():
    assert k.replace('-','').isalnum()
    path=fixtures/(k+'.json');assert digest(path)==sha
    report,ext=check(path)
    assert syn['results'][k][:3]==[ext['status'],ext.get('reason','legacy'),ext['n']]
summary={}
for k in ('ordinary','complete','reopened','cancel','hidden'):
    path=native/(k+'.json');r,a=check(path)
    b={i:a[i]for i in ('mode','status','n','durationMs','quality','finalDPR','finalCanvas','finalScale','gpu')}
    b.update(bytes=path.stat().st_size,sha256=digest(path))
    if a['mode']=='arrival':
        t=r['arrival'];c=t.get('confirm');m=t.get('firstRAF')
        b.update({i:a[i]for i in ('reason','priorWorkMs','pausedGapsMs','fixed','steps','solverCalls','unpaired','viewChangeRows','confirm','first','settled')if i in a})
        if c:
            b.update(armToStartMs=c['start']-t['armedAt'],anchorToStartMs=c['start']-t['anchorRaf'],
              lastPauseToStartMs=c['start']-t['paused'][-1]['observedAt'],endToArchiveMs=t['endedAt']-c['end'])
        if m:
            b['firstRelativeMs']={i:m[i]-c['start'] for i in ('rafAt','enteredAt','frameStart','renderStart','workEnd')}
            b['nextRafMs']=r['frames'][1]['raf']
    summary[k]=b
r=load(native/'complete.json');t=r['arrival'];c=t['confirm']
assert r['first']['region']=='风语草原' and r['last']['region']=='辉晶洞窟' and t['accepted']['layer']=='L-1'
assert c['steps']==c['ownerDelta']==guard['after']-guard['before']==1 and c['ms']<=guard['confirmOuterMs']
assert guard['historyAfter']-guard['priorHistory']==len(r['frames'])==len(guard['frames'])
assert guard['afterTwo']==guard['historyAfter']+2
assert all(f['pins'] and not f['fallback'] for f in t['priorWorld'])
assert len(t['paused'])==6 and len(t['priorWorld'])==4 and t['anchorRaf']==t['paused'][-1]['rafAt']
assert summary['reopened']['reason']=='map-reopened' and summary['reopened']['confirm']['kind']=='site'
assert summary['ordinary']['mode']=='legacy' and summary['ordinary']['status']=='interrupted'
assert summary['cancel']['reason']=='map-closed' and summary['hidden']['reason']=='hidden'
assert r['stats']['n']>=2
with (out/'arrival.csv').open('w',newline='') as stream:
    writer=csv.writer(stream,lineterminator='\n')
    writer.writerow('i stampUs enteredUs startUs renderAtUs rafUs previousFrameUs frameUs simUs rapierUs solverUs queryStepUs queryOtherUs renderUs fixed steps solverCalls queryStepCalls queryOtherCalls outerFixed step0 step1 dtUs active registered queries updates standing draw tri outerWallUs outerThreadUs'.split())
    step=guard['after'];prev='';last=t['anchorRaf']
    for i,(f,v) in enumerate(zip(r['frames'],guard['frames'])):
        assert v['stamp']==f['rafAt'] and f['raf']==v['stamp']-last
        assert abs(v['dt']-min(.1,f['raf']/1000))<=1e-9
        assert v['step0']==step and v['pins'] and not v['fallback']
        assert v['count']==f['fixed']==v['step1']-step==v['solves']==f['steps']==f['solverCalls']
        assert f['colliders']==v['registered'] and f['active']==v['active'] and f['tri']==f['draw']==0
        assert v['beginUs']<=f['enteredAt']*1000+.002 and v['wallUs']+.002>=1000*f['frame']
        writer.writerow([i]+[us(f[k]-c['start'])for k in ('rafAt','enteredAt','frameAt','renderAt')]+[us(f['raf']),prev]+
           [us(f[k])for k in ('frame','sim','rapier','solver','queryStep','queryOther','render')]+
           [f[k]for k in ('fixed','steps','solverCalls','queryStepCalls','queryOtherCalls')]+
           [v['count'],step,v['step1'],round(v['dt']*1e6),v['active'],v['registered'],v['queries'],v['updates'],int(f['standing']),f['draw'],f['tri'],round(v['wallUs']),round(v['threadUs'])])
        last=f['rafAt'];prev=us(f['frame']);step=v['step1']
assert step-guard['after']==summary['complete']['fixed']
# Test reader failures using private copies, without writing malformed user files.
def must_fail(payload):
    try:analyze(payload)
    except (KeyError,ValueError,TypeError,IndexError,OverflowError,RecursionError):return
    raise AssertionError('malformed record passed')
faults=[]
for name,fn in [
 ('mode',lambda x:x.update(mode='legacy')),('unknownVersion',lambda x:x['arrival'].update(schema='unsupported')),
 ('duration',lambda x:x['arrival']['confirm'].update(ms=-1)),('negativeOwnerWork',lambda x:x['arrival']['confirm'].update(solver=-1)),
 ('incorrectAnchor',lambda x:x['arrival'].update(anchorRaf=7)),('falseStart',lambda x:x['arrival']['firstRAF'].update(enteredAt=0)),
 ('wrongPredecessor',lambda x:x['frames'][1].update(rafAt=99)),('falseSettling',lambda x:x['arrival']['settled'].update(through=0)),
 ('lostStanding',lambda x:x['frames'][0].update(standing=False)),('missingXYZ',lambda x:x['frames'][0].pop('xyz')),
 ('missingMetadata',lambda x:x['arrival'].update(changes=[])),('inconsistentOutcome',lambda x:x['arrival']['confirm'].update(outcome='rejected')),
 ('wrongRows',lambda x:x['stats'].update(n=0)),('zeroRaf',lambda x:x['frames'][0].update(raf=0))]:
    obj=load(native/'complete.json');fn(obj);must_fail(json.dumps(obj).encode());faults.append(name)
must_fail(b'{');must_fail(b'x'*2097153);faults+=['truncated','oversized']
code=int((root/'web/exit').read_text().strip())
assert code==73 and not (root/'web/observed.json').exists() and not (root/'web/test.log').stat().st_size
stamp=(root/'web/preflight.log').read_text().strip().split()[-1]
assert stamp=='10f00bd371cb683ff0da80497de56a3b340d5ad918585893b5a8ff029f8b4b31'
web={'nonblockingAttempts':1,'flockExit':code,'launched':False,'waited':False,'status':'HOLD_BUSY',
    'checkOnly':True,'inMemoryEntrySHA256':stamp,'nativeWebView':False,'hardware':False}
audit={k:s[k]for k in ('sourceRevision','deliveryRevision','apkSHA256','entrySHA256','dexSHA256','v2','v3','assetDigests','sourceFiles','pins','tree')}
audit.update(beforeAndAfter=digest(beg),originalJava=digest(java),pairs=digest(prior/'pairs.py'))
g={k:v for k,v in guard.items() if k not in ('frames',)}
g.update(pinsAtEveryBoundary=True,noFallback=True,queryCount=sum(v['queries']for v in guard['frames']),
    externalSteps=step-guard['after'],drawOrTriangles=False,canvasAndRenderer='adapter',scheduler='host-monotonic',hardware='unknown')
dump('overlay.json',overlay);dump('types.json',types);dump('synthetic.json',syn)
dump('evidence.json',dict(input=audit,native=g,reports=summary,readers=dict(oldAndNew=len(syn['hashes'])+len(summary),
    negative=faults),web=web))
print('Validated both readers for',len(syn['hashes'])+len(summary),'reports, rejected',len(faults),'corrupt records, external solves',g['externalSteps'])
