"""Audit R8-63's unchanged 1/60 simulation and actual frame intervals. Software only."""
from pathlib import Path
from datetime import datetime
import sys,json,csv,re,math,statistics
from identity import j,h
from score import triple
assert __debug__
def seconds(x):return round(x*.001,6)
def measure(rows):
    n=len(rows)
    steps=sum(x['steps']for x in rows)
    # Each simulation advances by the preceding interval capped at .1 s.
    # The interval starting at this frame reflects its work plus any queue.
    incoming=sum(x['elapsedInMs'] for x in rows)
    outgoing=sum(x['raf'] for x in rows)
    assert rows and incoming>0 and outgoing>0
    return {'frames':n,'steps':steps,'stepsEach':sorted(set(x['steps']for x in rows)),
            'simSeconds':round(steps/60,6),'incomingSeconds':seconds(incoming),'outgoingSeconds':seconds(outgoing),
            'simPerWall':round((steps/60)*1000/incoming,7),'intervalFps':round(1000*n/outgoing,5),
            'rafMs':triple([x['raf'] for x in rows]),'frameWallMs':triple([x['frameWall']for x in rows]),
            'renderWallMs':triple([x['renderWall']for x in rows])}
def sampled(rows):
    def split(a):return {arm:measure([r for r in a if r['arm']==arm]) for arm in 'AB'}
    return {'still':split([r for r in rows if r['phase']=='still']),
            'sweep':split([r for r in rows if r['phase']in ('right','left')]),'both':split(rows)}
def summary(rows,span):
    begin,end=rows[0]['serial'],rows[-1]['serial']
    assert [r['serial']for r in span]==list(range(begin,end+1))
    assert all(r['steps']==r['solverCalls'] and r['pins'] and not r['fallback'] and r['colliders']==21798 for r in span)
    assert all(abs(a['raf']-b['elapsedInMs'])<.001 for a,b in zip(span,span[1:]))
    for r in rows:
        f=span[r['serial']-begin]
        assert all(f[k]==r[k] for k in ['draw','tri','steps','renderWall','frameWall','elapsedInMs','raf','programs','arm','phase'])
    assert sum(r['steps']for r in span)==rows[-1]['ownerSteps']-rows[0]['ownerSteps']+rows[0]['steps']
    assert all(r['nextSteps']==r['nextSolverCalls']for r in span)
    assert all(a['nextSteps']==b['steps']for a,b in zip(span,span[1:]))
    intervals={}
    for name,seq in [('all',span),('A',[s for s in span if s['arm']=='A']),('B',[s for s in span if s['arm']=='B'])]:
        elapsed=sum(r['raf']for r in seq)/1000
        count=sum(r['nextSteps']for r in seq)
        intervals[name]=dict(frames=len(seq),fromNextSteps=count,advancedSeconds=round(count/60,6),
                  actualSeconds=round(elapsed,6),simPerWall=round(count/(60*elapsed),7),
                  fps=round(len(seq)/elapsed,5),p95ms=triple([r['raf']for r in seq])[1])
    return {**measure(span),'firstSerial':begin,'lastSerial':end,'sampled':len(rows),'startToStart':intervals}
def clocktimes(path):
    s=path.read_text()
    def moment(label):return datetime.strptime(re.search(r'(?m)^(\d\d:\d\d:\d\d) '+label+' ',s)[1],'%H:%M:%S')
    start,end=moment('start'),moment('end 0')
    return {'startUTC':start.strftime('%H:%M:%S'),'endUTC':end.strftime('%H:%M:%S'),
            'runSeconds':(end-start).seconds}
def window(root,dest):
    # Input is a completed private profile run. No game objects or coordinates exported.
    frames={f['serial']:f for f in j(root/'span.json')};profile=j(dest/'profile.json')
    assert profile['timed']==h(root/'timed.json') and profile['trace']==h(root/'trace.json')
    rows=profile['rows'];samples={r['serial']:r for r in rows}
    assert j(root/'protocol.json')['verbosity']=='profile'
    selected=[]
    for n in range(min(samples),max(samples)+1):
        s=frames[n];p=samples.get(n,{})
        assert s['pins'] and not s['fallback'] and s['steps']==s['solverCalls']
        selected.append(dict(serial=n,phase=p.get('phase','between'),arm=p.get('arm',''),steps=s['steps'],
             solverCalls=s['solverCalls'],nextSteps=frames[n+1]['steps'],nextSolverCalls=frames[n+1]['solverCalls'],
             colliders=s['colliders'],pins=int(s['pins']),fallback=int(bool(s['fallback'])),
             active=s['active'],programs=s['programs'],draw=s['draw'],tri=s['tri'],elapsedInMs=round(s['raf'],4),
             raf=round(frames[n+1]['raf'],4),frameWall=round(s['frame'],3),renderWall=round(s['render'],3)))
    span=summary(rows,selected)
    out=dest/'window.csv'
    with out.open('x')as f:
        w=csv.DictWriter(f,fieldnames=list(selected[0]),lineterminator='\n');w.writeheader();w.writerows(selected)
    doc={'softwareOnly':True,'web':profile['web'],'profile':h(dest/'profile.json'),'window':h(out),
         'dayUTC':'2026-12-28','launch':clocktimes(root.with_suffix('.log')),'fixedSeconds':'1/60','dtLimitSeconds':.1,
         'sampled':sampled(rows),'continuousMixed':span,
         'definition':'startToStart pairs the outgoing interval with steps observed at the next callback. Other simPerWall divides by incoming intervals. intervalFps uses outgoing intervals. P50 / P95 / max are nearest rank.',
         'historical':{k:sampled(j(dest/('diagnostic-'+k+'.json'))['rows']) for k in ['first','shared']}}
    (dest/'elapsed.json').write_text(json.dumps(doc,separators=(',',':'))+'\n')
    return doc
if __name__=='__main__':
    d=window(Path(sys.argv[1]),Path(sys.argv[2]))
    print(d['launch'],d['continuousMixed'])
    print('timed A/B windows',d['sampled']['both'])
