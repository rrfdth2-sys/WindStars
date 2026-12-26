"""Offline ABBA readback. Time columns in CSV are microseconds. Reports use milliseconds."""
import hashlib,csv,json,math,sys,statistics
from pathlib import Path
assert __debug__
p=Path(__file__).resolve().parent
obj=lambda name:json.loads((p/name).read_bytes())
sha=lambda path:hashlib.sha256(path.read_bytes()).hexdigest()
order=['A1','B1','B2','A2']
def q(v,f=.95):return sorted(v)[math.ceil(len(v)*f)-1]
def ms(u):return round(u/1000,3)
def metrics(batches):
    # Fixed groups of six consecutive samples, never across processes.
    r=[x for batch in batches for x in batch]
    out={'n':len(r)}
    for k in ['cpu','sim','solve','rail','index','controller']:
        col=k+'_us';vals=[t[col] for t in r]
        out[k]=[ms(f(vals)) for f in (statistics.mean,lambda a:q(a,.50),q,lambda a:q(a,.99),max)]
        if k in ['cpu','sim'] and all(len(batch)%6==0 for batch in batches):
            six=[sum(x[col] for x in batch[i:i+6]) for batch in batches for i in range(0,len(batch),6)]
            out[k+'6']=[ms(q(six)),ms(q(six,.99)),ms(max(six))]
    out['reads']=sum(x['reads'] for x in r)
    return out
def native():
    records=obj('native.json')
    assert [d['id'] for d in records]==[f'{r}-{k}-{i}' for r in range(1,4) for k in ['grass','lower'] for i in order]
    states={};drivers={};items={};counters={};rollups={};code=set()
    for m in records:
        name=m['id'];rd,lane,who=name.split('-');arm=who[0]
        path=p/'raw'/(name+'.csv');assert sha(path)==m['file']
        assert m['ticks']==m['realSteps']==(300 if lane=='grass' else 192)
        assert m['gameSeconds']==m['ticks']/60 and m['solverBypass']==0
        assert m['world']==(21792 if lane=='grass' else 21819)-(2840 if arm=='B' else 0)
        assert [m[k] for k in ['bodies','dynamic','lifts','vehicles','activeStart','pins','totalForge']]==[1414,18,2,5,106,2,7784]
        assert states.setdefault(lane,m['match'])==m['match'] and drivers.setdefault((lane,arm),m['driver'])==m['driver']
        code.add(m['simCode'])
        assert rollups.setdefault(lane,m['motion'])==m['motion']
        with path.open() as f:rows=[{k:int(v) for k,v in x.items()} for x in csv.DictReader(f)]
        assert len(rows)==m['ticks'] and all(x['tick']==i+1 and x['solves']==1 and 2<=x['active']<7784 and x['masked']>0 and
            x['sim_us']>=x['inner_us']>=x['solve_us']>0 and x['cpu_us']>0 and x['reads']>0 for i,x in enumerate(rows))
        compare=[[x[k] for k in ['reads','active','scans','full','reused','solves']] for x in rows]
        assert counters.setdefault(lane,compare)==compare
        if lane=='grass':
            assert rows[29]['active']==106 and rows[123]['active']==2119
            assert [x['tick'] for i,x in enumerate(rows) if i>=109 and i<156 and x['active']!=rows[i-1]['active']]==[120,122,123,124]
        items[(int(rd),lane,who)]=rows
    assert len(code)==1 and len(set(drivers.values()))==4
    assert rollups['lower']['restorable'] and rollups['lower']['legacy']==8 and rollups['grass']['dash']>2.8 and rollups['grass']['flight']>4
    spans={'grass':('grass',31,300),'Q':('grass',109,156),'expansion':('grass',120,124),
        'idle':('grass',31,108),'walk':('grass',223,252),'flight':('grass',271,300),
        'lower':('lower',31,192),'lowerWalk':('lower',91,180)}
    def summary(rounds,labels):
        return {label:{arm:metrics([items[(n,k,i)][lo-1:hi] for n in rounds for i in order if i[0]==arm])
           for arm in 'AB'} for label,(k,lo,hi) in spans.items() if label in labels}
    result={'single':['mean','P50','P95','P99','max'],'sum6':['P95','P99','max'],'unit':'ms','motion':rollups,
        'steps':sum(len(b) for b in items.values()),'measured':sum(len(b)-30 for b in items.values()),'runs':len(items),
        'all':summary([1,2,3],spans),'rounds':[summary([j],['grass','Q','lower','expansion']) for j in range(1,4)]}
    assert result['steps']==5904 and result['measured']==5184 and len(items)==24
    return result
def web():
    d=[obj('entry-'+item+'.json') for item in order]
    arm={'A':obj('off.json')['manifest']['sha256'],'B':obj('on.json')['manifest']['sha256']}
    for i,x in enumerate(d):
        assert x['item']==order[i] and x['web']==arm[x['item'][0]]
        assert x['version']==('69' if x['item'][0]=='A' else '74') and x['entry']=='https://appassets.androidplatform.net/index.html'
        assert not x['errors'] and not x['fallback'] and x['offline'] and x['legacyAbsent'] and x['assets']==88
        assert x['quality']==2 and x['size']==[480,300] and x['sun']==10.35 and x['dpr']==1
        assert x['forge']==52211 and x['clips']==28 and x['bones']==65 and x['pins']==2 and x['services']==3
        rows=x['rows'];assert len(rows)==20 and all(y['steps']==y['solves']==6 and y['bodies']==1414 and y['coach'] and y['parts']==(21798 if x['item'][0]=='A' else 18958) for y in rows)
        assert all(y['serial']==rows[0]['serial']+j and y['owner']==rows[0]['owner']+6*j and y['draw']>0 and y['tri']>0 for j,y in enumerate(rows))
        assert [y['active'] for y in rows[8:11]]==[106,1181,2119] and rows[8]['anim']=='lunge'
        assert rows[13]['metres']>2 and rows[18]['metres']>1 and rows[18]['ground']
        assert i==0 or x['start']>=d[i-1]['finish']
    result={'order':order,'steps':sum(y['steps'] for x in d for y in x['rows']),'runs':[]}
    for x in d:
        rows=x['rows']
        result['runs'].append(dict(item=x['item'],step0=rows[0]['owner'],totalRows=len(rows),world=rows[0]['parts'],
           simPerStep=round(sum(r['sim'] for r in rows)/120,3),elapsed=rows[-1]['elapsed'],Qfirst=rows[8]['responseMs'],
           Qmove=round(rows[8]['responseMs']+rows[9]['wall'],3),Wfirst=rows[14]['responseMs'],Qm=rows[13]['metres'],Wm=rows[18]['metres'],
           reads=sum(y['reads'] for y in rows),draws=sum(y['draw'] for y in rows),tri=sum(y['tri'] for y in rows)))
    bystep=[{r['owner']:r for r in x['rows']} for x in d];keys=sorted(set.intersection(*(set(x) for x in bystep)))
    result['overlapSteps']=[keys[0],keys[-1],len(keys)]
    result['alignedDifferences']={k:sum(len({x[t][k] for x in bystep})!=1 for t in keys) for k in ['tri','draw','programs','reads','full','scan','active','reused']}
    result['inputDifferences']={k:sum(len({x['rows'][i][k] for x in d})!=1 for i in range(20)) for k in ['action','anim','ground','metres','rise','active']}
    for label in ['all','first','walk']:
        result[label]={}
        for k in 'AB':
            rows=[r for x in d if x['item'][0]==k for r in x['rows'] if label=='all' or r['label']==label]
            def metric(col,div):return [round(f([r[col]/div for r in rows]),3) for f in (statistics.mean,lambda a:q(a,.50),q,max)]
            result[label][k]={'frames':len(rows),'simPerStepFrameMean':metric('sim',6),'solverPerStepFrameMean':metric('solver',6),
                'JSFrame':metric('cpu',1),'actualWall':metric('wall',1)}
    result['columns']=['mean','P50','P95','max']
    return result
if __name__=='__main__':
    assert len(sys.argv)==2
    print(json.dumps({'native':native,'web':web}[sys.argv[1]](),indent=1))
