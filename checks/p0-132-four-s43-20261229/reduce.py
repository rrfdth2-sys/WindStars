"""Public counts and timings only. Keep transforms, profiles and raw trace local."""
import json,sys,hashlib,math,itertools,statistics,datetime
from pathlib import Path
from identity import BASE,BOOT,MANIFEST,sha,pack,digest
assert __debug__
here=Path(__file__).resolve().parent
def read(p):return json.loads(p.read_bytes())
def dump(p,r):
    with p.open('x') as f:json.dump(r,f,separators=(',',':'));f.write('\n')
def check_state(s):
    f=s['f']
    assert s['safe'] and s['size']==[478,237] and s['settings']==[2,True,True,9.1,0,True,False]
    assert f['fixed']==f['steps']==f['solverCalls'] and f['pins'] and not f['fallback'] and f['colliders']==19636
def environment(root,mode):
    end=read(root/'end.json');wall=read(root/'wall.json')
    m=end['init'];b=read(here/('identity.json'if mode=='survey'else 'on.json'))
    assert end['mode']==mode and end['web']==b['web'] and end['launcher']==b['launcher']
    assert end['warm']=='complete' and not end['errors'] and not end['end']['lost'] and end['end']['error']==0
    assert wall['code']==wall['foreignBrowsers']==0
    assert m['bodies']==627 and m['colliders']==19636
    assert m['fresh'] and m['offline'] and not m['debug'] and m['renderer'] and 'SwiftShader'in m['gpu']
    assert m['dpr']==1 and m['sample']==4 and m['depth']==24 and m['bone']==65 and m['clips']==28 and m['total']==7784
    assert m['buffers']==[True,True]and m['lifts']==2 and m['vehicles']==5 and m['prevented']and not m['routable']and m['switches']>=2
    for x in [m['state'],end['end']['state']]:check_state(x)
    return dict(mode=mode,web=end['web'],launcher=end['launcher'],size=end['size'],gpu='SwiftShader',browser=end['browser'],
        offline=True,fresh=True,warm=end['warm'],settings=m['state']['settings'],msaa=m['sample'],depth=m['depth'],dpr=m['dpr'],
        bodies=m['bodies'],colliders=m['colliders'],buffers=m['buffers'],blocked=True,errors=0,loaded=end['seen'],
        input=end['end']['state']['input'],process=wall)
def span(root,first,last):
    frames={a['serial']:a for a in read(root/'span.json')}
    rows=[]
    for j in range(first+1,last+1):
        a=frames[j]
        assert a['fixed']==a['steps']==a['solverCalls'] and a['pins']and not a['fallback']and a['colliders']==19636
        assert a['ownerSteps']-frames[j-1]['ownerSteps']==a['steps']
        rows.append([j-1,round(a['raf'],3),a['steps'],a['solverCalls']])
    t=sum(a[1]for a in rows)/1000;n=sum(a[2]for a in rows)
    return dict(columns=['start','nextRAFms','steps','solves'],intervals=rows,steps=n,advanceSec=round(n/60,6),wallSec=round(t,6),
        advancePerWallSec=round(n/60/t,8))
def survey(root):
    e=environment(root,'survey')
    assert e['input']==dict(down=1,move=4,up=1,key=0,release=0)
    assert e['web']==MANIFEST and e['launcher']==BOOT
    results=[];first=None;stock=None
    expected=[(c,n)for n in (49,42,40,32) for hand in (-1,1)for c in range(3)]
    for j,x in enumerate([0,147,196,245,294]):
        p=root/('sample'+str(x)+'.json');d=read(p)
        assert d['x']==x and d['order']==['mirror','main','grade']
        check_state(d['state']);f=d['state']['f']
        assert d['state']['input']['move']==j
        o=d['objects'];assert len(o)==993 and d['parent']==[int(i%5==0)for i in range(16)]
        seq=[(k,len(list(v)))for k,v in itertools.groupby(o[:978],lambda a:a['material'])]
        assert seq==expected and all(a['material']>2 for a in o[978:])
        assert all(a['geometry']==0 and a['ordinary'] and a['host']and a['front'] and a['depth'] and
            not a['caster']and not a['receiver']and a['visible']and a['layer']==1 and a['order']==0 and a['culled'] for a in o)
        for a in o[:786]:
            assert a['local']==a['world'] and all(map(math.isfinite,a['world']))
            assert tuple(round(math.hypot(*a['local'][n:n+3]),5)for n in (4,8))==[(.024,.105),(.062,.038),(.032,.077)][a['material']]
        if first is None:first=f['serial'];stock=o[:786]
        assert stock==o[:786]
        lanes={}
        for name,l in d['lanes'].items():
            rows=l['rows'];opaque=len(rows)>0;cross=0;g=l['groups']
            assert sum(v[0]for v in g.values())==l['calls'] and sum(v[1]for v in g.values())==l['tri']
            assert len(rows)==(993 if x>=196 and name in ('main','mirror')else 0)
            if opaque:
                assert sorted(y[0]for y in rows)==list(range(993))
                assert all(y[1]==o[y[0]]['material']and y[2]==0 and y[4:]==[1,12] for y in rows)
                m=l['pv']
                z=[sum(a['world'][k+12]*m[4*k+2]for k in range(4))for a in o]
                for t in range(3):
                    v=[y for y in rows if y[1]==t]
                    assert len(v)==326 and v[-1][3]-v[0][3]==325 and [z[y[0]]for y in v]==sorted(z[y[0]]for y in v)
                    dynamic=[z[y[0]]for y in v if y[0]>=786]
                    assert len(dynamic)==64
                    cross+=sum(min(dynamic)<=z[y[0]]<=max(dynamic)for y in v if y[0]<786)
            lanes[name]=dict(calls=l['calls'],tri=l['tri'],groups=g,shared=326*3 if opaque else 0,
                fixed=786 if opaque else 0,live=192 if opaque else 0,other=15 if opaque else 0,overlap=cross)
        assert f['draw']==sum(q['calls']for q in lanes.values())and f['tri']==sum(q['tri']for q in lanes.values())
        results.append(dict(x=x,serial=f['serial'],steps=f['steps'],active=f['active'],calls=f['draw'],tri=f['tri'],lanes=lanes,witness=digest(p)))
    return dict(environment=e,baseline=BASE,rootChildren=993,geometryCount=1,materialCounts=[326]*3+[5,4,4,1,1],
        profileLengths=expected,staticTransformDigest=sha(pack(stock)),projection=estimate(root),samples=results,duration=span(root,first,f['serial']))
def estimate(folder):
    from itertools import product
    rows=[]
    for x in (196,245,294):
        d=json.loads((folder/('sample%d.json'%x)).read_bytes())
        eyes={}
        for eye,(w,h)in [('mirror',(768,480)),('main',(478,237))]:
            pv=d['lanes'][eye]['pv']
            def apply(a,x,y,z,r=1):
                return [a[i]*x+a[4+i]*y+a[8+i]*z+a[12+i]*r for i in range(4)]
            def project(m):
                for corner in product([-.5,.5],repeat=3):
                    a,b,c,t=apply(pv,*apply(m,*corner))
                    assert t>0
                    yield (a/t+1)*w/2,(1-b/t)*h/2
            pixels=set();wid=[];hi=[];X=[];Y=[]
            for o in d['objects'][:786]:
                u,v=zip(*project(o['world']))
                left,right,bottom,top=min(u),max(u),min(v),max(v)
                X.extend((left,right));Y.extend((bottom,top))
                wid.append(right-left);hi.append(top-bottom)
                assert 0<left<right<w and 0<bottom<top<h
                pixels.update(product(range(max(0,int(left)),min(w,math.ceil(right))),range(max(0,int(bottom)),min(h,math.ceil(top)))))
            eyes[eye]=dict(width=round(max(X)-min(X),4),height=round(max(Y)-min(Y),4),union=len(pixels),
                maxWidth=round(max(wid),4),maxHeight=round(max(hi),4))
        rows.append(dict(x=x,eyes=eyes))
    return rows

def auxiliary(folder):
    aux=read(folder/'near.json')
    for s in ('start','end'):check_state(aux[s])
    shots=aux['shots']
    assert [(r['radius'],r['rise'],r['turn'])for r in shots]==[(9,6,7),(12,9,21),(4,2,7)]
    for q in shots:
        views=q['views'];a,b,c=views
        assert ''.join(v['side']for v in views)=='ABA' and a['calls']==c['calls'] and len(set(v['tri']for v in views))==1
        assert a['fixed']==b['fixed']==c['fixed']and a['submitted']==c['submitted']==0
        assert a['stats']['reason']==c['stats']['reason']=='off'
        assert b['stats']['batches']==b['submitted']==b['queries']
        assert 0<=b['passed']<=b['submitted'] and b.get('unresolved',0)<=b['submitted']
        assert a['calls']-b['calls']==b['stats']['packed']-b['submitted']
        if q['radius']>4:assert b['fixed']==786 and b['stats']['packed']>0
        else:assert 0<b['fixed']<786 and b['stats']['reason']=='edge'and not b['submitted']
        for k,(s,t) in zip(('A0B1','A0A2','B1A2'),((a,b),(a,c),(b,c))):
            assert (q['diff'][k]['count']==0)==(s['hash']==t['hash'])
    return dict(camera='independent offscreen perspective',size=[768,480],source=digest(folder/'near.json'),
        duration=span(folder,aux['start']['f']['serial'],aux['end']['f']['serial']),shots=shots)

def visual(folder):
    env=environment(folder,'visual')
    raw=read(folder/'paired.json');stream=read(folder/'stream.json')
    assert [x['label'] for x in raw]==['turn147','turn196','turn245','turn294','walk']
    assert env['input']==dict(down=1,move=5,up=1,key=1,release=1)
    lanes=['mirror','main','shadow','grade']
    rows=[]
    for row in raw:
        for k in ['before','after']:check_state(row[k])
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
            for k,n in zip(lanes,[768*480,478*237,1536*1536,478*237]):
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
        assert after['f']['draw']==sum(s['calls'] for s in sides) and after['f']['tri']==sum(s['tri']for s in sides)
        rows.append(dict(label=row['label'],x=row['x'],serial=after['f']['serial'],steps=after['f']['steps'],motionM=round(dist,5),
            inputs=after['input'],meter=[after['f']['draw'],after['f']['tri']],graph={k:row['graph'][k]for k in ('nodes','changed','sky','other')},
            sides=sides,diff=row['results'],drift=row['drift'],buffers=after['buffers']))
    assert rows[-1]['motionM']>.1 and [row['x'] for row in raw]==[147,196,245,294,0]
    for row in rows:
        seen=row['x']>=196
        for eye in ('mirror','main'):
            side=row['sides'][1][eye];audit=side['audit']
            assert side['stats']['reason']==('ok'if seen else 'edge')
            assert audit['packed']+audit['loose']==(786 if seen else 0)
            assert audit['groups'].get('rail',[0]*4)==([993,993-audit['packed']+side['proxy'],11916,11916] if seen else [0]*4)
            assert row['sides'][2][eye]['audit']['groups'].get('rail',[0]*4)==([993,993,11916,11916] if seen else [0]*4)
        assert row['sides'][0]['shadow']['calls']==row['sides'][1]['shadow']['calls']==row['sides'][2]['shadow']['calls']
        for lane in lanes:
            for key,(s,t) in zip(('A0B1','A0A2','B1A2'),((0,1),(0,2),(1,2))):
                delta=row['diff'][lane][key]
                assert (delta['count']==0)==(row['sides'][s][lane]['hash']==row['sides'][t][lane]['hash'])
                assert (delta['max']==0)==(delta['count']==0)
    assert stream[0]['alloc']==0 and stream[-1]['alloc']==18 and stream[-1]['allocBytes']==50304
    assert all(s['buffers']=={k:v for k,v in next(a for a in stream if a['serial']==s['serial']).items() if k!='serial'} for s in rows)
    for s in stream:
        assert s['placed']==s['identity']==s['rows']==786 and s['batches']==18
        assert s['writeBytes']==2*786*64 and s['sub']==s['subBytes']==0
        assert s['alloc']<=18 and s['allocBytes']<=786*64
    assert all(a['serial']+1==b['serial'] and a['allocBytes']<=b['allocBytes'] for a,b in zip(stream,stream[1:]))
    history=[[s['serial'],s['placed']-p['placed'],s['writeBytes']-p['writeBytes'],s['allocBytes']-p['allocBytes'],s['subBytes']-p['subBytes']]
      for p,s in zip(stream,stream[1:])]
    return dict(environment=env,baseline=BASE,duration=span(folder,rows[0]['serial'],rows[-1]['serial']),auxiliary=auxiliary(folder),source={k:digest(folder/(k+'.json'))for k in ['paired','stream','span','end','wall']},
       first=stream[0],last=stream[-1],perFrameColumns=['serial','placed','writeBytes','firstUseBytes','subBytes'],
       perFrame=history,rows=rows,summary=dict(calls=[sum(x['sides'][i]['calls'] for x in rows) for i in range(3)],
       triangles=[sum(x['sides'][i]['tri'] for x in rows)for i in range(3)],
       changed={k:[sum(x['diff'][k]['A0B1']['count']for x in rows),max(x['diff'][k]['A0B1']['max'] for x in rows)]for k in lanes}))

def quantiles(values):
    v=sorted(values)
    return [statistics.median(v),v[math.ceil(len(v)*.95)-1]]
def summary(samples):
    # Pair the first adjacent passes for each direction with the same prior x.
    assert len(samples)==16
    pairs=[]
    for offset in [0,8]:
        for i in range(4):
            a,b=samples[offset+i],samples[offset+i+4]
            assert a['x']==b['x'] and a['side']!=b['side']
            if b['side']=='A':a,b=b,a
            pairs.append((a,b))
    out={}
    for label,items in [('switch',[p for p in pairs if p[0]['x']>=196]),('control',[p for p in pairs if p[0]['x']==147])]:
        keys=['renderCPU','callbackCPU','selectCPU','projectCPU','sortCPU','shadowCPU','renderWall','waitWall','callbackWall','waitCPU','nextRAF']
        d=out[label]=dict(n=len(items),stats={},faster={})
        for side,i in [('A',0),('B',1)]:
            rows=[p[i]for p in items]
            stats=d['stats'][side]={k:quantiles([r[k]for r in rows])for k in keys}
            stats['calls']=sum(r['draw']for r in rows)
            stats['sorted']=sum(r['sorted']for r in rows)
            stats['shadowCalls']=sum(r['shadow'][0]for r in rows)
            stats['waitPct']=round(100*sum(r['waitWall']for r in rows)/sum(r['renderWall']for r in rows),4)
            stats['spaceWall']=sum(r['spaceWall']for r in rows)
            stats['syncWall']=sum(r['syncWall']for r in rows)
            stats['otherWall']=sum(r['otherWall']for r in rows)
        d['faster']={k:sum(b[k]<a[k] for a,b in items) for k in keys}
        d['pairs']=[[a['serial'],b['serial']]for a,b in items]
    return out
def tail(root):
    e=environment(root,'tail');plan=read(root/'plan.json')
    points=read(root/'timed.json');frames=read(root/'frames.json')
    info=read(root/'trace-info.json');trace=read(root/'trace.json')
    assert info['lost'] is False and plan['start']==dict(sort=True,xr=False,autoReset=False)
    assert e['input']==dict(down=1,move=18,up=1,key=0,release=0)
    assert len(plan['plan'])==len(points)==18
    assert [p['x']for p in points]==[294,147]+[196,245,294,147]*4
    assert ''.join(p['side']for p in points)=='BA'+'ABBA'+'BAAB'+'BAAB'+'ABBA'
    marks={}
    for t in trace:
        if t[0].startswith('four.'):
            _,n,name=t[0].split('.',2)
            m=marks.setdefault(int(n),{})
            assert name not in m
            m[name]=t
    start=marks[points[2]['seq']]['mirror.start'];ids=[start[6],start[3]]
    assert ids in info['main']
    same=[t for t in trace if [t[6],t[3]]==ids and t[7]=='X' and t[5]is not None]
    cb=[t for t in same if t[0]=='FireAnimationFrame']
    leaves=sorted([t for t in same if t[0]=='CommandBufferProxyImpl::WaitForGetOffset'],key=lambda t:t[1])
    entries=[t for t in same if t[0]=='CommandBufferHelper::WaitForAvailableEntries1']
    sync=[t for t in same if t[0]=='ImplementationBase::WaitForCmd']
    assert all(a[1]+a[5]<=b[1]for a,b in zip(leaves,leaves[1:]))
    def inside(a,b,t):return a<=t[1] and t[1]+t[5]<=b
    def parent(groups,t):return any(inside(x[1],x[1]+x[5],t)for x in groups)
    recorded={r['seq']:r for r in frames}
    meter={r['serial']:r for r in read(root/'span.json')}
    anchor=points[0]['state']['f']['serial']-points[0]['seq']
    rows=[];extra=[]
    for i,(p,q) in enumerate(zip(points,plan['plan'])):
        n=p['seq'];s=p['state'];check_state(s)
        f=meter[n+anchor]
        assert all(p[k]==v for k,v in recorded[n].items())and all(f[k]==v for k,v in s['f'].items())
        assert p['orderId']==i and p['x']==q['x']and p['side']==q['side']and p['trusted']and p['skip']==(i<2)
        assert s['input']['move']==i+1 and abs(p['yaw']+.005*p['x'])<1e-6
    def callbackAt(n):
        a,b=marks[n]['mirror.start'],marks[n]['grade.end']
        event,=[t for t in cb if t[1]<=a[1] and b[1]<=t[1]+t[5]]
        return event
    interventions={p['seq']:p for p in points[2:]}
    owner=None
    for n in range(points[2]['seq'],points[-1]['seq']+1):
        if n in interventions:owner=interventions[n]
        p={**recorded[n],'x':owner['x']};f=meter[n+anchor]
        assert p['side']==owner['side'] and abs(p['yaw']+.005*p['x'])<1e-6
        assert p['order']==['mirror','main','grade']and p['target']==[768,480] and p['sameWorld'] and p['grade']==[1,2]
        assert f['pins']and not f['fallback']and f['steps']==f['fixed']==f['solverCalls']and f['colliders']==19636
        assert sum(p[name][0]for name in p['order'])==f['draw']and sum(p[name][1]for name in p['order'])==f['tri']
        assert p['mirrorInfo']['shadow']==[0,0] and not p['mirrorInfo']['auto']and p['mainInfo']['auto']
        assert p['mainInfo']['map']==[1536,1536] and p['mainInfo']['shadow'][0]>0
        for eye in ['mirror','main']:
            st=p[eye+'Stats']
            reason='off' if p['side']=='A' else 'edge' if p['x']==147 else 'ok'
            assert st['reason']==reason and st['batches']==(18 if reason=='ok' else 0)
        m=marks[n];a=m['mirror.start'];b=m['grade.end']
        callback=callbackAt(n);later=callbackAt(n+1)
        cycle=later[1]-callback[1];gap=cycle-callback[5]
        assert gap>=0
        assert callback[4]>0 and all([t[6],t[3]]==ids and t[2]>0 for t in m.values())
        def elapsed(first,last):
            a,b=m[first],m[last]
            return [b[1]-a[1],b[2]-a[2]]
        def duration(eye,phase):return elapsed(eye+'.'+phase,eye+'.'+phase+'End')
        waits=dict(space=0,sync=0,other=0);cpu=count=0
        for leaf in leaves:
            if leaf[1]+leaf[5]<=a[1]or leaf[1]>=b[1]:continue
            assert inside(a[1],b[1],leaf)
            sp,sy=parent(entries,leaf),parent(sync,leaf)
            assert not(sp and sy)
            waits['space' if sp else 'sync' if sy else 'other']+=leaf[5]
            cpu+=leaf[4];count+=1
        render=elapsed('mirror.start','grade.end')
        fullWait=sum(t[5]for t in leaves if inside(callback[1],later[1],t))
        assert fullWait>=sum(waits.values())
        row=dict(serial=f['serial'],callbackSpan=cycle,afterCallback=gap,otherIntervalWait=fullWait-sum(waits.values()),x=p['x'],side=p['side'],steps=f['steps'],draw=f['draw'],tri=f['tri'],
            shadow=p['mainInfo']['shadow'],callbackWall=callback[5],callbackCPU=callback[4],
            renderWall=render[0],renderCPU=render[1],waitWall=sum(waits.values()),waitCPU=cpu,waitCount=count,
            spaceWall=waits['space'],syncWall=waits['sync'],otherWall=waits['other'],nextRAF=round(meter[n+anchor+1]['raf']*1000),
            sorted=0,lanes={})
        phases=('select','project','sort','shadow')
        for eye in ('mirror','main'):
            lane=row['lanes'][eye]=dict(draw=p[eye][0],tri=p[eye][1],stats=p[eye+'Stats'],lengths=p[eye+'Info']['list'],
                timing=elapsed(eye+'.start',eye+'.end'),**{k:duration(eye,k)for k in phases})
            row['sorted']+=sum(lane['lengths'])
        for phase in phases:
            row[phase+'CPU']=sum(l[phase][1]for l in row['lanes'].values())
        assert 0<row['renderCPU']<=row['callbackCPU']and 0<=row['waitWall']<=row['renderWall']<=row['callbackWall']
        (rows if n in interventions else extra).append(row)
    assert len(set(r['serial']for r in rows))==len(rows)==16
    assert len(rows)+len(extra)==rows[-1]['serial']-rows[0]['serial']+1
    assert sum(q['waitWall']+q['otherIntervalWait']for q in rows+extra)==sum(t[5]for t in leaves if inside(callbackAt(points[2]['seq'])[1],callbackAt(points[-1]['seq']+1)[1],t))
    accepted=points[2:]
    # Keep no absolute positions. Sample timings are matched by true input
    # direction, not by assuming the moving world was frozen across rounds.
    drift=[]
    for i in [0,8]:
        for j in range(4):
            a,b=accepted[i+j],accepted[i+j+4]
            assert a['x']==b['x'] and a['side']!=b['side']
            drift.append(round(1000*math.dist(a['state']['at'],b['state']['at']),6))
    checks=dict(trusted=sum(p['trusted']for p in accepted),pairedDisplacementMM=drift,
        maxYawErrorRad=max(abs(p['yaw']+.005*p['x'])for p in accepted),
        maxPitchDeltaRad=max(abs(p['pitch']-accepted[0]['pitch'])for p in accepted),
        active=sorted({p['state']['f']['active']for p in accepted}),
        programs=sorted({p['state']['f']['programs']for p in accepted}))
    assert checks['trusted']==16 and checks['maxPitchDeltaRad']<1e-6
    return dict(environment=e,baseline=BASE,unit='us',dataLoss=info['lost'],checks=checks,interstitial=extra,
        source={k:digest(root/(k+'.json'))for k in ('timed','frames','trace','trace-info','span','plan','end','wall')},
        duration=span(root,rows[0]['serial'],rows[-1]['serial']+1),samples=rows,
        summaryColumns=['median','nearestRankP95'],summary=summary(rows))

if __name__=='__main__':
    mode,raw,dest=sys.argv[1:]
    assert mode in ('survey','visual','tail')
    result=globals()[mode](Path(raw));dump(Path(dest),result)
    print(mode,result['duration']['steps'],result['duration']['advanceSec'],result['duration']['wallSec'])
