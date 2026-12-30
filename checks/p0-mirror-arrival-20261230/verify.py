"""Offline verification of the public, position-free evidence. Python standard library only."""
import csv,hashlib,json,re
from pathlib import Path
assert __debug__
here=Path(__file__).resolve().parent
def text(name):return (here/name).read_text()
def data(name):return json.loads(text(name+'.json'))
def sha(path):return hashlib.sha256(path.read_bytes()).hexdigest()
files=set()
for line in text('SHA256SUMS').splitlines():
    d,name=line.split('  ')
    assert name not in files and re.fullmatch('[A-Za-z0-9_.-]+',name)and sha(here/name)==d
    files.add(name)
assert files==set('README.zh-CN.md REPLAY.zh-CN.md arrival.csv arrival.patch arrival.py decision.json evidence.json logic.mjs native.py native.ts.in overlay.json overlay.py reduce.py synthetic.json types.json types.mjs verify.py web.mjs'.split())
dec,s,ov,syn,ts=[data(k)for k in ('decision','evidence','overlay','synthetic','types')]
n=s['native'];g=s['input'];reports=s['reports'];a=reports['complete'];c=a['confirm'];m=a['first'];st=a['settled']
assert dec['source']==g['sourceRevision'] and dec['release']==g['deliveryRevision']
assert g['assetDigests']==101 and g['pins']==87 and g['sourceFiles']==861 and g['v2'] and g['v3']
assert g['apkSHA256']==syn['apk'] and g['tree']==n['source']
assert sha(here/'arrival.patch')==ov['patch']
assert ov['inverseExact'] and ov['reapplyExact'] and ov['duplicateRejected'] and ov['newRAF']==0
assert ov['patched']['src/cartography/m02-full-world-perf.local.ts']==syn['meter']==n['meter']
assert ts['strict'] and ts['noEmit'] and ts['candidate']==ts['base']==dict(files=1075,diagnostics=0)
assert dec['state']=='ISOLATED_OFF' and dec['releaseDecision']=='HOLD' and not dec['performanceClaim']
assert not any(dec[k]for k in ('packageCreated','signed','deployed'))and not any(dec['changes'].values())
assert dec['defaults']['qaHistory']=='original' and not dec['defaults']['armed']
diff=text('arrival.patch');add='\n'.join(line[1:]for line in diff.splitlines()if line.startswith('+')and not line.startswith('+++'))
assert set(re.findall(r'^\+\+\+ b/(.*)$',diff,re.M))==set(ov['patched']) and len(ov['patched'])==2
assert not any(k in add for k in ('requestAnimationFrame(','setInterval(','setTimeout(','game.warp(','preventDefault(','stopPropagation(','__WS_QA_HISTORY55','setPixelRatio(','setSize('))
assert add.count(' = record("')==5 and 'if(trip&&onArrivalRow(' in add
assert s['web']['flockExit']==73 and s['web']['nonblockingAttempts']==1 and not s['web']['launched'] and not s['web']['waited']
assert n['pinsAtEveryBoundary'] and n['noFallback'] and n['twiceNoExtra'] and n['step']==1/60 and n['copy'] and n['restored']
assert n['mode']=='native-cpu' and not n['drawOrTriangles'] and n['hardware']=='unknown'
assert a['quality']==[2,2] and a['finalCanvas']==[844,390] and a['finalScale']==a['finalDPR']==1
assert a['status']=='complete' and a['durationMs']>=10000 and a['reason']=='window-complete'
assert c['kind']=='marker' and c['outcome']=='accepted' and 0<c['ms']<=n['confirmOuterMs']
assert n['after']-n['before']==c['ownerDelta']==c['steps']==c['solverCalls']==1
assert len(a['priorWorkMs'])==4 and len(a['pausedGapsMs'])==5 and a['unpaired']==0
assert n['historyAfter']-n['priorHistory']==a['n'] and n['afterTwo']-n['historyAfter']==2
assert reports['ordinary']['mode']=='legacy' and reports['ordinary']['status']=='interrupted' and reports['ordinary']['n']==3
assert reports['cancel']['reason']=='map-closed' and reports['hidden']['reason']=='hidden'
assert reports['reopened']['n']==9 and reports['reopened']['reason']=='map-reopened' and reports['reopened']['confirm']['kind']=='site'
assert all(v['gpu']=='unknown' and 0<v['bytes']<=2097152 for v in reports.values())
rows=[{k:int(v) if v else None for k,v in row.items()}for row in csv.DictReader(text('arrival.csv').splitlines())]
assert len(rows)==a['n']==154
def close(x,y,tol=2):assert abs(x-y)<=tol
stamp=-1000*a['anchorToStartMs'];step=n['after'];previous=None;run=None;first=None
for i,f in enumerate(rows):
    assert f['i']==i and f['step0']==step
    assert f['fixed']==f['steps']==f['solverCalls']==f['outerFixed']==f['step1']-step
    assert f['previousFrameUs']==previous
    close(f['stampUs']-stamp,f['rafUs'])
    close(f['dtUs'],min(100000,f['rafUs']))
    assert f['enteredUs']<=f['startUs']<=f['renderAtUs'] and f['outerWallUs']>=f['frameUs']>0
    assert f['renderAtUs']+f['renderUs']<=f['startUs']+f['frameUs']+2
    assert 0<=f['active']<=f['registered'] and f['draw']==f['tri']==0
    if not f['standing']:run=None
    elif f['steps']:
        finish=f['startUs']+f['frameUs']
        if not run:run=[i,finish,0]
        run[2]+=1
        if not first and run[2]>=3 and finish-run[1]>=250000:first=(run[0],i,finish-run[1],finish)
    stamp=f['stampUs'];step=f['step1'];previous=f['frameUs']
assert step-n['after']==a['steps']==a['fixed']==a['solverCalls']==n['externalSteps']==518
assert n['queryCount']==sum(f['queries']for f in rows)
assert first[:2]==(st['from'],st['through'])
close(first[2],st['observedSpanMs']*1000);close(first[3],st['sinceConfirmStartMs']*1000)
close(m['meterAfterConfirmMs']*1000,rows[0]['enteredUs']-c['ms']*1000)
close(m['finishSinceConfirmStartMs']*1000,rows[0]['startUs']+rows[0]['frameUs'])
close(m['workMs']*1000,rows[0]['frameUs']);close(a['nextRafMs']*1000,rows[1]['rafUs'])
assert rows[0]['frameUs']==max(f['frameUs']for f in rows) and rows[1]['rafUs']==max(f['rafUs']for f in rows)
assert syn['legacy']['byteEqual'] and syn['legacy']['idle']['locate']==0 and syn['legacy']['idle']['render']==528
assert syn['legacy']['reports']==[syn['hashes'][k]for k in ('oldComplete','oldCancelled','oldMap','oldHidden')]
tests=syn['results'];assert len(tests)==len(syn['hashes'])==52 and s['readers']['oldAndNew']==len(tests)+len(reports)
assert len(set(s['readers']['negative']))==16
for k in ('pin','site','point','marker','court'):assert tests[k+'-twice'][3:]==[1,1]
for k in ('seated','busy','busy-yard','carrier','pending','disabled','unloaded','wet','aboard','supported'):
    assert tests[k]==['interrupted','rejected',0,1,0]
for k in ('blur','hidden','pagehide'):
    assert tests['armed-'+k]==['interrupted',k,0,0,0] and tests['post-'+k]==['interrupted',k,1,1,1]
assert tests['delayedClose']==['cancelled','map-closed',0,0,0] and tests['wrongTwice'][-1]==1
assert tests['rowsBound'][2]==2400 and tests['noPositiveInterval'][1]=='missing-interval'
assert tests['slowFirst'][1:3]==['settling-not-observed',1] and tests['slowConfirm'][1]=='window-complete'
assert tests['noStanding'][1]=='settling-not-observed' and tests['metaBound'][2]==64
assert all(0<syn[k]<2097152 for k in ('capExportBytes','arrivalExportBytes','legacyExportBytes'))
print('OK',len(files),'digests;',len(tests),'+',len(reports),'reports;',len(rows),'rows;',n['externalSteps'],'in-window solves +',c['steps'],'in confirmation')
print('Confirmation %.3f ms, first work %.3f ms, next interval %.3f ms, standing criterion marked %.3f ms after confirmation started.'%(c['ms'],m['workMs'],a['nextRafMs'],st['sinceConfirmStartMs']))
print('Isolated CPU adapter only. Web lock busy. No phone, GPU, APK or release claim.')
