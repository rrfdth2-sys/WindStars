"""Offline v2 + arrival reader. No names, positions, untrusted free text or file paths in the output."""
from pathlib import Path
import hashlib,json,runpy,sys

def need(ok):
    if not ok:raise ValueError('inconsistent report')

def legacy(path=None):
    p=Path(path) if path else Path(__file__).resolve().parent.parent/'p0-mirror-webview-20261230'/'pairs.py'
    need(hashlib.sha256(p.read_bytes()).hexdigest()=='cc93861d763191adb982ac74c4d1cdda944c5c2f02e61ceec87789f37beb4c68')
    return runpy.run_path(str(p))

def sized(path):
    with Path(path).open('rb') as stream:raw=stream.read(2097153)
    need(0<len(raw)<=2097152)
    return raw

def analyze(raw,pairs):
    need(0<len(raw)<=2097152)
    r=json.loads(raw)
    rows=pairs['checked'](r)
    number,near=pairs['number'],pairs['near']
    if 'arrival' not in r and 'mode' not in r:
        return dict(mode='legacy',**pairs['analyze'](raw))
    a=r['arrival']
    need(r['mode']=='arrival' and a['schema']=='windstars.arrival.v1')
    def count(n):return type(n)is int and n>=0
    def valid(t):return number(t) and t>=0
    def xyz(v):need(type(v)is list and len(v)==3 and all(number(x)for x in v))
    def place(p):
        xyz(p['xyz'])
        need(type(p['region'])is str and type(p['layer'])is str)
        need(type(p['quality'])is int and p['quality']in range(4) and type(p['adaptive'])is bool)
    def view(v):
        need(len(v['resolution'])==2 and all(count(x) and x>0 for x in v['resolution']))
        need(all(number(v[k]) and v[k]>0 for k in ('dpr','renderScale')))
    place(a['origin']);place(r['last']);view(a['view'])
    need(a['origin']==r['first'] and valid(a['armedAt']) and valid(a['endedAt']) and a['armedAt']<=a['endedAt'])
    reason=a['reason'];status=r['status']
    allowed={'complete':('window-complete','settling-not-observed'),
      'cancelled':('stopped','map-closed','left-travel','disarmed'),
      'interrupted':('hidden','blur','pagehide','map-reopened','wrong-layer','handler-error','rejected','metadata-cap','missing-interval')}
    need(reason in allowed[status])
    pre,pause,changes,loose=a['priorWorld'],a['paused'],a['changes'],a.get('unpaired',[])
    need(all(type(q)is list and len(q)<=n for q,n in [(pre,4),(pause,6),(changes,64),(loose,4)]))
    for i,f in enumerate(pre):
        need(count(f['serial']) and (not i or f['serial']==pre[i-1]['serial']+1))
        need(valid(f['frame']) and valid(f['raf']) and f['raf']>0)
    last=a['armedAt']
    for f in pause:
        need(valid(f['rafAt']) and valid(f['observedAt']) and last<=f['observedAt']<=a['endedAt'])
        last=f['observedAt']
    before=r['first'];change={}
    for e in changes:
        i=e['index'];need(count(i) and i<len(rows) and i>max(change,default=-1))
        view(e['view']);place(e['place']);change[i]=e['place'];need(e['place']['xyz']==rows[i]['xyz'])
    c=a.get('confirm');m=a.get('firstRAF');s=a.get('settled');p=a.get('accepted')
    out=dict(mode='arrival',status=status,reason=reason,n=len(rows),unpaired=len(loose),
      priorWorkMs=[f['frame']for f in pre],pausedGapsMs=[b['rafAt']-a0['rafAt']for a0,b in zip(pause,pause[1:])],
      durationMs=r['stats']['elapsedMs'],gpu='unknown',viewChangeRows=list(change),finalScale=r['renderScale'],
      finalDPR=r['dpr'],finalCanvas=r['resolution'],quality=[r[k]['quality']for k in ('first','last')],
      steps=sum(f['steps']for f in rows),fixed=sum(f['fixed']for f in rows),solverCalls=sum(f['solverCalls']for f in rows))
    if not c:
        need(not (rows or loose or m or s or p) and reason in ('hidden','pagehide','blur','map-closed','left-travel','disarmed'))
        return out
    need(c['kind']in ('pin','site','marker','point','court') and c['outcome']in ('error','rejected','accepted'))
    need(valid(a['anchorRaf']) and valid(c['start']) and valid(c['end']) and last<=c['start']<=c['end']<=a['endedAt'])
    need(near(c['ms'],c['end']-c['start']))
    fields=('ms','steps','rapier','solver','solverCalls','queryStep','queryStepCalls','queryOther','queryOtherCalls')
    need(all(valid(c[k]) for k in fields))
    need(all(count(c[k]) for k in ('steps','solverCalls','queryStepCalls','queryOtherCalls')))
    out['confirm']={k:c[k]for k in ('kind','outcome')+fields}
    for k in ('ownerDelta','queryDelta'):
        if k in c:need(number(c[k]));out['confirm'][k]=c[k]
    if reason=='rejected':need(c['outcome']=='rejected')
    if reason=='handler-error':need(c['outcome']=='error')
    if p:place(p);need(c['outcome']=='accepted')
    if c['outcome']!='accepted':need(reason in ('rejected','handler-error','hidden','blur','pagehide') and not p)
    if not (rows or loose):
        need(not m and not s and status!='complete')
        if reason=='wrong-layer':need(p and p['layer']!=c['layer'])
        return out
    need(p and m and p['layer']==c['layer'])
    place(m['place'])
    need(near(m['enteredAt']-c['end'],m['afterConfirmMs']) and m['afterConfirmMs']>=0)
    events=[]
    for i,f in enumerate(rows):
        xyz(f['xyz']);need(type(f['standing'])is bool)
        events.append((f['enteredAt'],i,f['rafAt'],f['frameAt'],f['renderAt'],f))
    for e in loose:
        mark=e['mark'];f=e['row'];place(e['place'])
        need(f['raf']is None and mark['index']is None and near(mark['frameStart']+f['frame'],mark['workEnd']))
        need(all(valid(f[k])for k in ('sim','frame','render','solver','queryStep','queryOther','rapier')))
        need(all(count(f[k])for k in ('fixed','steps','solverCalls','draw','tri')))
        events.append((mark['enteredAt'],None,mark['rafAt'],mark['frameStart'],mark['renderStart'],f))
    events.sort(key=lambda v:v[0])
    stamp=a['anchorRaf'];done=c['end'];nextIndex=0;stable=None;run=None;previous=None;intervals=[]
    for j,(entry,i,ts,start,render,f) in enumerate(events):
        end=start+f['frame']
        need(all(valid(x) for x in (entry,ts,start,render,end)))
        need(done<=entry+1e-6 and entry<=start<=render<=end+1e-6 and end<=a['endedAt']+1e-6)
        need(render+f['render']<=end+1e-6)
        if j==0:
            need(m['index']==i and all(near(x,m[k]) for x,k in [(entry,'enteredAt'),(ts,'rafAt'),(start,'frameStart'),(render,'renderStart'),(end,'workEnd')]))
            out['first']={'index':i,'meterAfterConfirmMs':m['afterConfirmMs'],'workMs':f['frame'],
              'finishSinceConfirmStartMs':end-c['start'],'intervalMs':f['raf'],'renderSubmitMs':f['render']}
        if i is None:
            need(not stamp or ts<=stamp);run=None
        else:
            need(i==nextIndex and stamp>0 and near(ts-stamp,f['raf']));nextIndex+=1
            before=change.get(i,before)
            if before['layer']!=c['layer']:need(i==len(rows)-1 and reason in ('wrong-layer','metadata-cap'))
            if not f['standing']:run=None
            elif f['steps'] and before['layer']==c['layer'] and not (reason=='metadata-cap' and i==len(rows)-1):
                if run is None:run=[i,end,0]
                run[2]+=1
                if stable is None and run[2]>=3 and end-run[1]>=250:stable=(run[0],i,run[1],end)
            pair=pairs['pair'](rows,i)
            if previous is None or previous[1] is None:
                pair['preceding']=None;pair['signedDifferenceMs']=None
                pair['predecessor']='unpaired' if previous else 'anchor'
            else:pair['predecessor']='frame'
            intervals.append(pair)
        previous=events[j];stamp=ts;done=end
    need(bool(stable)==bool(s))
    if s:
        place(s['place'])
        need(near(stable[2],s['fromAt']) and near(stable[3],s['observedAt']))
        need(stable[:2]==(s['from'],s['through']) and s['place']['layer']==c['layer'] and s['place']['xyz']==rows[s['through']]['xyz'])
        out['settled']={'from':s['from'],'through':s['through'],'observedSpanMs':s['observedAt']-s['fromAt'],
          'sinceConfirmStartMs':s['observedAt']-c['start']}
    if status=='complete':need(bool(s)==(reason=='window-complete'))
    out['openingIntervals']=intervals[:2]
    out['largestIntervals']=sorted(intervals,key=lambda e:-e['intervalMs'])[:3]
    return out

if __name__=='__main__':
    try:
        need(len(sys.argv) in (2,3))
        result=analyze(sized(sys.argv[1]),legacy(sys.argv[2] if len(sys.argv)==3 else None))
        print(json.dumps(result,indent=2,allow_nan=False))
    except (KeyError,ValueError,TypeError,IndexError,OverflowError,RecursionError,OSError):
        raise SystemExit('Expected an intact <=2 MiB v2 report and its pinned pairs.py reader.')
