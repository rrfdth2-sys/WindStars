"""Reduce private launcher runs. Output contains no positions, profiles, saves, screenshots or raw traces."""
from pathlib import Path
from datetime import datetime,timezone
import sys,math,statistics,hashlib,json,re
assert __debug__
here=Path(__file__).resolve().parent
def load(p):return json.loads(p.read_bytes())
def sha(p):return hashlib.sha256(p.read_bytes()).hexdigest()
def rnd(v):return round(v,3)
def stats(values):
    v=sorted(values)
    return [len(v),rnd(statistics.median(v)),rnd(v[math.ceil(.95*len(v))-1])]
def environment(folder,mode):
    e=load(folder/'end.json');i=e['init'];proof=load(here/'on.json')
    assert e['web']==proof['web'] and e['launcher']==proof['launcher'] and e['mode']==mode
    assert 'SwiftShader' in i['gpu'] and i['depth']==24 and i['sample']==4 and i['dpr']==1
    assert i['fresh'] and i['offline'] and not i['debug'] and i['bodies']==1414 and i['colliders']==21798
    assert i['buffers']==[True,True] and i['lifts']==2 and i['vehicles']==5 and i['bone']==65 and i['clips']==28
    assert i['prevented'] and not i['routable'] and i['switches']>=2 and not e['errors'] and not e['end']['lost'] and e['end']['error']==0
    def state(s):
        f=s['f']
        assert s['size']==e['size']==[956,474] and s['settings']==[2,True,True,9.1,0,True,False]
        assert s['safe'] and f['steps']==f['solverCalls']==f['fixed'] and f['colliders']==21798 and f['pins'] and not f['fallback']
    state(i['state']);state(e['end']['state'])
    log=folder.with_suffix('.log').read_text()
    def moment(label):return datetime.strptime(re.search(r'(?m)^(\d\d:\d\d:\d\d) '+label+' ',log)[1],'%H:%M:%S')
    start,end=moment('start'),moment('end 0')
    # The pinned serial driver logs UTC times without a date. Read the
    # original init time in UTC and handle a run spanning midnight.
    init=datetime.fromtimestamp((folder/'init.json').stat().st_mtime,timezone.utc)
    from datetime import timedelta
    day=init.date()-timedelta(days=int(start.time()>init.time()))
    seconds=int((end-start).total_seconds())%86400
    return dict(web=e['web'],launcher=e['launcher'],browser=e['browser'],gpu='SwiftShader',screen=e['size'],settings=i['state']['settings'],
      DPR=1,MSAA=4,depth=24,guarded=True,errors=0,inputs=e['end']['state']['input'],dayUTC=day.isoformat(),
      startUTC=start.strftime('%H:%M:%S'),endUTC=end.strftime('%H:%M:%S'),runSeconds=seconds),state
def aggregate(samples,intervals):
    keys='draw tri renderCpu callbackCpu mirrorSort mainSort sortCpu preCpu postSortCpu renderWall frameWall nextRaf'.split()
    result={}
    for phase in ['still','turn']:
        by={}
        for path in ['A','B']:
            ss=[s for s in samples if s['arm']==path and s['phase']==phase]
            by[path]={k:stats([r[k] for r in ss]) for k in keys}
        if phase=='turn':
            a,b=({s['offset']:s for s in samples if s['arm']==path and s['phase']==phase} for path in ['A','B'])
            assert len(a)==len(b)==6 and a.keys()==b.keys()
            by['wins']={k:sum(b[x][k]<a[x][k] for x in a) for k in keys}
            by['deltaRender']=[rnd(b[x]['renderCpu']-a[x]['renderCpu']) for x in sorted(a)]
        result[phase]=by
    n=len(intervals);t=round(sum(d[1]for d in intervals)/1000,6);steps=sum(d[2]for d in intervals)
    result['continuous']=dict(intervals=n,steps=steps,simSeconds=round(steps/60,6),wallSeconds=t,
       simPerWall=round(steps/60/t,8),rafMs=stats([d[1]for d in intervals]),softwareRafPerSecond=round(n/t,6))
    return result
def timing(folder):
    env,state=environment(folder,'clock')
    protocol=load(folder/'protocol.json')
    assert protocol['verbosity']=='profile' and protocol['poses']=='still,sweep'
    assert protocol['schedule'] in ('ABBABA','BAABAB') and protocol['web']==env['web']
    warm=load(folder/'warm.json')
    assert warm['warm']=='complete' and warm['available']
    events=load(folder/'trace.json')
    stamps={n:t for n,_,t,*_ in events if n.startswith('ws129.')}
    raw=load(folder/'timed.json');assert len(raw)==18
    frames={s['serial']:s for s in load(folder/'span.json')}
    schedule=protocol['schedule']
    assert ''.join(x['path']for x in raw)==schedule*2+schedule[::-1].translate(str.maketrans('AB','BA'))
    assert [x['phase']for x in raw]==['still']*6+['right']*6+['left']*6
    samples=[];poses={}
    for i,a in enumerate(raw):
        state(a['state']);f=a['state']['f'];num=f['serial'];us=a['us']
        assert a['index']==i and a['order']==['mirror','main','grade'] and a['grade'][:2]==[1,2]
        assert sum(a[k][0]for k in a['order'])==f['draw'] and sum(a[k][1]for k in a['order'])==f['tri']
        assert frames[num]['draw']==f['draw'] and frames[num+1]['raf']==a['nextRaf']
        mark=lambda k:stamps['ws129.'+str(i)+'.'+k]
        diff=lambda k,l:(mark(l)-mark(k))/1000
        assert diff('in','out')==(us[6]-us[3])/1000
        assert any(n=='FireAnimationFrame' and d==us[7] and t+us[3]==mark('in') and t+us[6]==mark('out') for n,_,t,_,d,_ in events)
        phase=a['phase'];off=0
        if phase!='still':
            assert phase in ['right','left'] and a['trusted'] and a['buttons']==2
            off=a['x']-round(env['screen'][0]*.47)
            assert abs(a['yaw']+.005*off)<1e-12
            poses.setdefault(off,[]).append((a['path'],a['yaw'],a['pitch']))
        d=dict(serial=num,arm=a['path'],phase='still'if phase=='still'else'turn',direction=phase,offset=off,steps=f['steps'],
           ownerSteps=f['ownerSteps'],draw=f['draw'],tri=f['tri'],programs=f['programs'],
           renderCpu=diff('in','out'),callbackCpu=us[7]/1000,renderWall=rnd(f['render']),frameWall=rnd(f['frame']),nextRaf=rnd(a['nextRaf']))
        for eye in ['mirror','main']:
            dt=lambda k,l:diff(eye+'-'+k,eye+'-'+l)
            d[eye+'Sort']=dt('sort','sorted')
            d[eye+'Pre']=dt('pre','prepared')
            d[eye+'Post']=dt('sorted','shadow')
            d[eye+'Draw']=a[eye][0]
            d[eye+'Groups']=[a['batches'][int(eye=='main')][k]for k in ('packed','batches')] if a['path']=='B' else [0,0]
        for k,suffix in [('sortCpu','Sort'),('preCpu','Pre'),('postSortCpu','Post')]:
            d[k]=rnd(d['mirror'+suffix]+d['main'+suffix])
        if 'gl'in a:
            gl=a['gl']
            assert gl['draw']==f['draw'] and gl['tri']==f['tri']
            assert gl['uniformBytes']==36*gl['uniformMatrix3fv']+64*gl['uniformMatrix4fv']
            assert gl['static']['subBytes']==gl['static']['writeBytes']==0
            d['gl']=gl
        samples.append(d)
    assert all(len(z)==2 and z[0][0]!=z[1][0] and abs(z[0][2]-z[1][2])<1e-12 for z in poses.values())
    yawError=max(abs(z[0][1]-z[1][1])for z in poses.values())
    assert yawError<1e-12 and sorted(poses)==[49,98,147,196,245,294]
    first,last=samples[0]['serial'],samples[-1]['serial']
    intervals=[]
    for n in range(first,last+1):
        row=frames[n+1]
        assert row['pins'] and not row['fallback'] and row['steps']==row['solverCalls'] and row['colliders']==21798
        intervals.append([n,rnd(row['raf']),row['steps'],row['solverCalls']])
    assert sum(x[2]for x in intervals[:-1])==samples[-1]['ownerSteps']-samples[0]['ownerSteps']
    return dict(environment=env,source={k:sha(folder/(k+'.json'))for k in ['trace','timed','span']},
       inventory={k:warm[k]for k in ['tagged','totals','bins']},warm=warm['warm'],maxYawError=yawError,maxPitchError=max(abs(z[0][2]-z[1][2])for z in poses.values()),
       units='ms, Chromium thread time except Wall and Raf. Groups=[members,batches]. mainDraw includes shadow.',
       samples=samples,intervalColumns=['startSerial','outgoingMs','nextSteps','nextSolves'],intervals=intervals,
       order=['n','median','nearestRankP95'],summary=aggregate(samples,intervals))
def pixels(folder):
    env,state=environment(folder,'pixels')
    raw=load(folder/'paired.json');stream=load(folder/'stream.json')
    assert [x['label'] for x in raw]==['spawn','yaw','east','walk']
    assert env['inputs']==dict(down=1,move=3,up=1,key=1,release=1)
    lanes=['mirror','main','shadow','grade']
    rows=[]
    for row in raw:
        for k in ['before','after']:state(row[k])
        before,after=row['before'],row['after']
        assert before['f']['serial']+1==after['f']['serial']
        assert row['graph']['other']==0 and row['graph']['changed']==row['graph']['sky']
        assert row['mainOrder']==row['mirrorOrder']==[0,1,2]
        sides=row['sides']
        assert [x['path']for x in sides]==list('ABA')
        assert sides[0]['calls']==sides[2]['calls'] and len(set(x['tri'] for x in sides))==1
        for i,s in enumerate(sides):
            assert s['main']['water']==1 and s['mirror']['water']==s['shadow']['proxy']==0
            assert s['grade']['calls']==1 and s['grade']['tri']==2
            assert s['calls']==sum(s[k]['calls']for k in lanes) and s['tri']==sum(s[k]['tri']for k in lanes)
            for k,n in zip(lanes,[768*480,956*474,1536*1536,956*474]):
                lane=s[k]
                assert lane['pixels']==n and sum(lane['gl'])==lane['calls']
                assert len(lane['hash'])==64 and lane['tri']==sides[0][k]['tri']
                if k in ('mirror','main','grade'):
                    assert lane['static']['writeBytes']==lane['static']['subBytes']==0
                if k in ('mirror','main')and i:
                    d=lane['audit']
                    assert d['crossings']==0 and d['components']==16*d['packed']
                    assert d['packed']==lane.get('stats',{}).get('packed',0)
                    assert lane['proxy']==lane.get('stats',{}).get('batches',0)
            s['glTotals']={k:sum(s[l].get(k,0) for l in lanes)for k in
                'uniformMatrix3fv uniformMatrix4fv uniformBytes bufferData bufferSubData newBytes updatedBytes'.split()}
        dist=math.dist(after['at'],raw[0]['after']['at'])
        rows.append(dict(label=row['label'],serial=after['f']['serial'],steps=after['f']['steps'],motionM=round(dist,5),
            inputs=after['input'],sides=sides,diff=row['results'],drift=row['drift'],buffers=after['buffers']))
    assert rows[-1]['motionM']>.1
    for s in stream:
        assert s['placed']==s['identity']==s['rows']==1311 and s['batches']==79
        assert s['writeBytes']==2*1311*64 and s['sub']==s['subBytes']==0
        assert s['alloc']<=79 and s['allocBytes']<=1311*64
    assert all(a['serial']+1==b['serial'] and a['allocBytes']<=b['allocBytes'] for a,b in zip(stream,stream[1:]))
    history=[[s['serial'],s['placed']-p['placed'],s['writeBytes']-p['writeBytes'],s['allocBytes']-p['allocBytes'],s['subBytes']-p['subBytes']]
      for p,s in zip(stream,stream[1:])]
    return dict(environment=env,source={k:sha(folder/(k+'.json'))for k in ['paired','stream']},
       first=stream[0],last=stream[-1],perFrameColumns=['serial','placed','writeBytes','firstUseBytes','subBytes'],
       perFrame=history,rows=rows,summary=dict(calls=[sum(x['sides'][i]['calls'] for x in rows) for i in range(3)],
       triangles=[sum(x['sides'][i]['tri'] for x in rows)for i in range(3)],
       changed={k:[sum(x['diff'][k]['A0B1']['count']for x in rows),max(x['diff'][k]['A0B1']['max'] for x in rows)]for k in lanes}))

def uploads(folder):
    doc=timing(folder)
    assert all('gl'in s for s in doc['samples'])
    assert load(folder/'protocol.json')['schedule']=='BAABAB'
    seq=load(folder/'stream.json')
    assert len(seq)>1 and all(row['identity']==row['placed']==row['rows']==1311 and row['batches']==79 and
       row['writeBytes']==167808 and row['sub']==row['subBytes']==0 for row in seq)
    assert all(a['serial']+1==b['serial'] and a['allocBytes']<=b['allocBytes'] for a,b in zip(seq,seq[1:]))
    doc['source']['stream']=sha(folder/'stream.json')
    doc['first']=seq[0];doc['last']=seq[-1]
    doc['perFrameColumns']=['serial','placed','writeBytes','firstUseBytes','subBytes']
    doc['perFrame']=[[s['serial'],s['placed']-p['placed'],s['writeBytes']-p['writeBytes'],s['allocBytes']-p['allocBytes'],s['subBytes']-p['subBytes']]for p,s in zip(seq,seq[1:])]
    for phase in ['still','turn']:
        for arm in ['A','B']:
            gl=[row['gl'] for row in doc['samples'] if row['phase']==phase and row['arm']==arm]
            doc['summary'][phase][arm]['gl']={k:stats([a[k]for a in gl]) for k in gl[0] if k!='static'}
    return doc
def publish(doc,p):
    with p.open('x')as f:json.dump(doc,f,separators=(',',':'));f.write('\n')
if __name__=='__main__':
    kind,source,dest=sys.argv[1:]
    assert kind in ('timing','pixels','uploads')
    doc=globals()[kind](Path(source))
    publish(doc,Path(dest))
    print(json.dumps(doc.get('summary',{}),ensure_ascii=False))
