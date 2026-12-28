"""Summarize opt-in private runs. No GL captures, trace dumps, input positions or save files are published."""
import csv,sys,json,statistics,math,random,itertools,re
from pathlib import Path
from identity import BASE,WEB,j,h
assert __debug__
rx=False
if __name__=='__main__':
    if sys.argv[1]=='--rx7700s':rx=True;sys.argv.pop(1)
    proof=j(Path(sys.argv[1]))
    assert proof['base']==BASE and proof['oldWeb']==WEB and proof['mode']=='on' and not proof['identicalWeb']
    dest=Path(sys.argv[2]);dest.mkdir()
size=[1912,948];config=[2,True,True,9.1,0,True,False]
def save(name,doc):
    with (dest/name).open('x') as fp:json.dump(doc,fp,ensure_ascii=False,separators=(',',':'));fp.write('\n')
def pct(v,p=50):return sorted(v)[max(0,math.ceil(p*.01*len(v))-1)]
def median(v):return statistics.median(v)
def rnd(a):return round(a,3)
def triple(a):return [rnd(pct(a,50)),rnd(pct(a,95)),rnd(max(a))]
def pairci(d):
    # Sampling unit is a within-session camera-angle pair or adjacent A/B pair.
    # Descriptive only. Autocorrelation and driver backlog limit inference.
    rng=random.Random(129)
    samples=[median(rng.choices(d,k=len(d))) for _ in range(2000)]
    return [rnd(pct(samples,2.5)),rnd(pct(samples,97.5))]
def input_state(state):
    assert state['settings']==config and state['size']==size and state['safe']
    f=state['f'];assert f['pins'] and not f['fallback'] and f['steps']==f['solverCalls'] and f['colliders']==21798
def initcheck(folder,expected=None):
    entry=j(folder/'end.json');init=entry['init']
    if expected is None:expected=proof
    assert entry['web']==expected['web'] and entry['launcher']==expected['launcher']
    assert entry['size']==size and init['sample']==4 and init['depth']==24 and init['dpr']==1
    assert init['offline'] and init['fresh'] and not init['debug']
    if rx:
        assert entry['mode']=='clock' and entry['device']=='RX7700S' and entry['platform']=='win32'
        assert entry['visible'] and entry['sandbox'] and entry['minimumAvailableMiB']>=4096
        assert re.search(r'RX\s*7700S',init['gpu'],re.I) and re.search(r'D3D11|Direct3D11',init['gpu'],re.I)
        assert not re.search(r'swiftshader|llvmpipe|software|warp',init['gpu'],re.I)
    else:assert 'SwiftShader'in init['gpu'] and 'device' not in entry
    assert init['bone']==65 and init['clips']==28 and init['bodies']==1414 and init['colliders']==21798
    assert init['total']==7784 and init['buffers']==[True,True] and init['vehicles']==5 and init['lifts']==2
    assert init['state']['ground'] and init['prevented'] and not init['routable']
    assert entry['end']['error']==0 and not entry['errors'] and not entry['end']['lost']
    for state in [init['state'],entry['end']['state']]:input_state(state)
    return {'web':entry['web'],'browser':entry['browser'],'gpu':init['gpu'],'launcher':entry['launcher'],
            'size':size,'sample':4,'depth':24,'dpr':1,'settings':config,'trusted':entry['end']['state']['input'],
            'offline':True,'verifiedGuards':True,'error':0,'mode':entry['mode'],'initialPrograms':init['state']['f']['programs'],
            **({'sandbox':True,'visible':True,'minimumAvailableMiB':entry['minimumAvailableMiB']} if rx else {})}
def pixcheck(folder,meta):
    rows=j(folder/'paired.json');out=[]
    for row in rows:
        for k in ['before','after']:input_state(row[k])
        assert row['before']['f']['serial']+1==row['after']['f']['serial']
        sides=row['sides'];paths=''.join(x['path'] for x in sides)
        assert paths.startswith('A') and paths.endswith('A') and 'B' in paths
        for i,s in enumerate(sides):
            lanes=['mirror','main','shadow','grade']
            if i:
                for name in ['mirror','main']:
                    lane=s[name];test=lane['audit']
                    assert test['rejected']==lane.get('stats',{}).get('cut',0)
                    assert test['components']==41*test['ordinary']+16*test['instances']
                    assert test['vertices']>=test['rejected'] and 'auditError' not in lane
                    if s['path']!='A':assert test['ordinary']>0
            assert s['main']['water']==1 and s['shadow']['proxy']==s['mirror']['water']==0
            for name,n in zip(lanes,[768*480,math.prod(size),1536**2,math.prod(size)]):
                p=s[name]
                assert p['pixels']==n and len(p['hash'])==64 and p['calls']==sum(p['gl'])
            assert s['grade']['calls']==1 and s['grade']['tri']==2
            if s['path']=='A':assert sum(s[l]['proxy']for l in lanes)==0
            else:
                for key in ['mirror','main']:
                    assert s[key]['proxy']==s[key]['stats']['batches']>0
        for k in ['tri','calls']:
            assert sides[0][k]==sides[-1][k]
            if 'C' in paths and k=='tri':assert sides[0][k]==sides[paths.index('C')][k]
        for name,values in row['results'].items():
            for key,d in values.items():
                _,i,_,m=key
                assert (d['count']==0)==(sides[int(i)][name]['hash']==sides[int(m)][name]['hash'])
                if name=='shadow':assert d['count']==0
        assert row['graph']['other']==0 and row['graph']['changed']==row['graph']['sky']
        if row['mainOrder'][0]==1:
            assert row['mirrorOrder'][-1]==1 and sides[1]['main']['stats']['paired']==1
            assert all(s[k]['audit']['identicalCopies']==0 for s in sides[1:]for k in ['main','mirror'])
        out.append({'label':row['label'],'sides':sides,'compare':row['results'],'drift':row.get('drift'),'input':row['after']['input'],
                    'graph':row['graph'],'mirrorOrder':row['mirrorOrder'],'mainOrder':row['mainOrder']})
    return {'environment':meta,'source':h(folder/'paired.json'),'rows':out}
def pairs(rows):
    # Every timed sweep angle occurs on the outward and return paths with
    # opposite arms. Other phases use consecutive, balanced A/B blocks.
    if rows[0]['phase']=='sweep':
        x={a['angle']:a for a in rows if a['direction']=='right'}
        y={a['angle']:a for a in rows if a['direction']=='left'}
        assert len(x)*2==len(rows) and x.keys()==y.keys()
        p=[(v,y[k]) for k,v in x.items()]
    else:
        assert len(rows)%2==0
        p=list(zip(rows[::2],rows[1::2]))
    for x,y in p:
        assert x['arm']!=y['arm']
        yield (x,y) if x['arm']=='A' else (y,x)
def aggregate(rows,paired):
    keys='draw tri renderCpu callbackCpu mirrorCpu mainCpu gradeCpu renderWall frameWall raf sim programs mirrorDraw mainDraw mirrorTri mainTri'.split()
    out={}
    for arm in ('A','B'):
        r=[s for s in rows if s['arm']==arm]
        assert len(r)==len(paired)
        if arm=='B':fields=keys+['packed','batches','cut','cells','dirty']+[k for k in ('writes','paired','reused') if k in r[0]]
        else:fields=keys
        out[arm]={'n':len(r),**{k:triple([a[k]for a in r]) for k in fields}}
        if rx:out[arm]['intervalFps']=rnd(1000*len(r)/sum(a['raf']for a in r))
    delta={}
    for k in ('renderCpu','callbackCpu','renderWall','frameWall','raf','draw','tri'):
        v=[b[k]-a[k] for a,b in paired]
        delta[k]={'bMinusA':rnd(median(v)),'bSmaller':sum(d<0 for d in v),'medianPct':rnd(100*(out['B'][k][0]/out['A'][k][0]-1)),
                  'p95Pct':rnd(100*(out['B'][k][1]/out['A'][k][1]-1))}
        if k in ('renderCpu','callbackCpu'):delta[k]['pairBootstrap']=pairci(v)
    return {**out,'paired':delta}
def records(timed,index):
    rows=[]
    extra=[k for k in ('writes','paired','reused') if any(k in b for t in timed for b in t.get('batches',[]))]
    for i,s in enumerate(timed):
        assert s['index']==i and s['order']==['mirror','main','grade'] and s['path'] in ('A','B')
        state=s['state'];input_state(state);f=state['f'];a=s['us']
        assert 0<=a[3]<=a[4]<=a[5]<=a[6]<=a[7]
        assert f['draw']==sum(s[k][0] for k in s['order']) and f['tri']==sum(s[k][1] for k in s['order'])
        assert s['grade'][:2]==[1,2]
        phase=s['phase'];motion=phase in ('right','left')
        if motion:assert s['trusted'] and s['buttons']==2 and state['input']['down'] and state['input']['move']
        if phase=='walk':assert state['input']['key'] and not state['input']['release']
        if s['path']=='B':
            batches=s['batches']
            assert len(batches)==2 and all(b['packed']>b['batches']>0 for b in batches)
        else:batches=[]
        metrics=['packed','batches','cut','cells','dirty']+extra
        if batches and 'paired' in extra:assert batches[0]['paired']==0 and batches[1]['paired']==1
        rows.append(dict(session=index,seq=i,phase='sweep' if motion else phase,arm=s['path'],
           direction=phase if motion else '',angle=int(s['x']-round(size[0]*.47))if motion else '',
           draw=f['draw'],tri=f['tri'],mirrorDraw=s['mirror'][0],mainDraw=s['main'][0],mirrorTri=s['mirror'][1],mainTri=s['main'][1],
           renderCpu=(a[6]-a[3])/1000,callbackCpu=a[7]/1000,mirrorCpu=(a[4]-a[3])/1000,
           mainCpu=(a[5]-a[4])/1000,gradeCpu=(a[6]-a[5])/1000,
           renderWall=rnd(f['render']),frameWall=rnd(f['frame']),raf=rnd(s['nextRaf']),sim=rnd(f['sim']),
           programs=f['programs'],steps=f['steps'],active=f['active'],**{k:sum(b[k] for b in batches) for k in metrics}))
    return rows
def clocks(folder,meta,index):
    if (folder/'protocol.json').exists():
        assert not j(folder/'protocol.json')['isolated']
    timed=j(folder/'timed.json')
    rows=records(timed,index)
    phases=list(dict.fromkeys(x['phase']for x in rows));details={}
    for phase in phases:
        rs=[r for r in rows if r['phase']==phase];p=list(pairs(rs))
        checks={}
        if phase=='sweep':
            yaw=[abs(timed[b['seq']]['yaw']-timed[a['seq']]['yaw'])for a,b in p]
            pitch=[abs(timed[b['seq']]['pitch']-timed[a['seq']]['pitch'])for a,b in p]
            span=[timed[r['seq']]['yaw']for r in rs]
            checks=dict(maxYawGap=max(yaw),maxPitchGap=max(pitch),yawSpan=max(span)-min(span))
            assert checks['yawSpan']>.5 and max(yaw)<.002 and max(pitch)<.002
        if phase=='walk':
            first,last=[timed[r['seq']]['state']['at'] for r in (rs[0],rs[-1])]
            checks['walkMetres']=rnd(math.dist(first,last));assert checks['walkMetres']>0
        details[phase]=dict(**checks,**aggregate(rs,p))
    return rows,{'env':meta,'rawSha':h(folder/'timed.json'),'traceSha':h(folder/'trace.json'),'phases':details}
if __name__=='__main__':
    allrows=[];sessions=[];pixels=[]
    for d in map(Path,sys.argv[3:]):
        meta=initcheck(d)
        if meta['mode']=='pixels':pixels.append(pixcheck(d,meta))
        elif meta['mode']=='clock':
            rows,report=clocks(d,meta,len(sessions)+1);sessions.append(report);allrows.extend(rows)
        else:raise ValueError(meta['mode'])
    if pixels:save('pixels.json',pixels)
    if sessions:
        prefix='rx-' if rx else ''
        phases=list(dict.fromkeys(x['phase']for x in allrows));agg={}
        for k in phases:
            rs=[r for r in allrows if r['phase']==k]
            p=[ab for _,g in itertools.groupby(rs,key=lambda r:r['session']) for ab in pairs(list(g))]
            agg[k]=aggregate(rs,p)
        with (dest/(prefix+'samples.csv')).open('x') as fp:
            w=csv.DictWriter(fp,fieldnames=list(allrows[0]),lineterminator='\n');w.writeheader();w.writerows(allrows)
        save(prefix+'score.json',{'base':BASE,'patch':proof['patch'],'softwareOnly':not rx,'triad':['P50 nearest rank','P95 nearest rank','maximum'],'raf':'next frame start minus this frame start',
             'timeUnit':'ms','angleUnit':'trusted pointer offset in pixels','sessions':sessions,'pooled':agg,'samplesSha':h(dest/(prefix+'samples.csv'))})
        for k,r in agg.items():
            print(k,r['A']['n'],*[str((x,r['A'][x][:2],r['B'][x][:2]))for x in ('draw','tri','renderCpu','callbackCpu','renderWall','raf')])
