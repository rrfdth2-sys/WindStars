"""Convert private runs to position-free, reproducible frame and buffer evidence."""
from pathlib import Path
from statistics import median
import json,sys,math,re,hashlib
assert __debug__
here=Path(__file__).resolve().parent
def load(folder,stem):
    return json.loads((folder/(stem+'.json')).read_text())
def digest(x):
    return hashlib.sha256(json.dumps(x,separators=(',',':'),sort_keys=True).encode()).hexdigest()
def at(a,b):
    return math.hypot(a[0]-b[0],a[2]-b[2])
def sub(a,b):
    assert a.keys()==b.keys()
    values={k:a[k]-b[k] for k in a}
    assert min(values.values())>=0
    return values
def quantile(v):
    assert v
    return dict(median=round(median(v),6),p95=round(sorted(v)[math.ceil(.95*len(v))-1],6),maximum=round(max(v),6),sum=round(sum(v),6))
def sample(rows):
    fields='callbackMs renderMs mirrorMs mainMs wallMs followingRafMs draw tri new sub baked elem forge returnIndex'.split()
    return {k:quantile([r[k] for r in rows]) for k in fields if all(r.get(k)!=None for r in rows)}
def progress(span):
    dt=[r[2] for r in span]
    steps=sum(r[1] for r in span)
    return dict(count=len(span),steps=steps,simulationSec=round(steps/60,6),rafSec=round(sum(dt)/1000,6),
                simulationPerWallSec=round(steps/60*1000/sum(dt),8),intervalMs=quantile(dt))
def session(folder):
    text=(folder.parent/(folder.name+'.log')).read_text()
    end=load(folder,'end')
    init=load(folder,'init')
    assert not end['errors'] and not end['end']['error'] and not end['end']['lost']
    assert init['size']==[478,237] and init['web']==end['web'] and init['launcher']==end['launcher']
    z=init['init']
    assert z['offline'] and z['fresh'] and not z['debug'] and z['dpr']==1 and z['depth']==24 and z['sample']==4
    assert z['buffers']==[True,True] and z['prevented'] and not z['routable'] and z['switches']>=2
    assert z['vehicles']==5 and z['lifts']==2 and z['clips']==28 and z['bone']==65
    for state in [z['state'],end['end']['state']]:
        assert state['safe'] and state['f']['pins'] and not state['f']['fallback']
        assert state['settings']==[2,True,True,9.1,0,True,False]
    inp=end['end']['state']['input']
    if init['mode']=='reference':
        assert all(inp[k]==0 for k in ['down','up','key','release','move'])
    else:
        assert inp['down']==inp['up']==1 and inp['key']==inp['release']==1
        assert inp['move']==(8 if init['mode']=='clock' else 2 if len(load(folder,'paired'))==3 else 3)
    line=lambda tag:next(l.split() for l in text.splitlines() if re.match(r'^\d\d:\d\d:\d\d '+tag+' ',l))
    a,b,u,c=map(line,['start','end','usage','cpus'])
    assert int(b[2])==0 and int(b[-1])==int(a[-1])==0 and int(u[6])==1
    assert int(c[2])<=int(c[4])*.7 and int(u[5])<=int(c[2])
    return dict(startUTC=a[0],endUTC=b[0],exit=int(b[2]),minAvailableMiB=int(b[3]),profilesRemaining=int(b[5]),
                durationSec=float(u[2]),samples=int(u[3]),peakBrowserProcesses=int(u[4]),observedBrowserCpuSet=int(u[5]),
                peakProfiles=int(u[6]),hostMeanBusyPercent=float(u[7]),hostPeakUsedPercent=float(u[8]),
                allowedCpus=int(c[2]),hostCpus=int(c[4]),inputs={k:inp[k]for k in ['down','move','up','key','release']},
                web=init['web'],launcher=init['launcher'],browser=init['browser'],gpu=z['gpu'],size=init['size'],
                settings=z['state']['settings'],samplesMSAA=z['sample'],depth=z['depth'],offline=z['offline'],fresh=z['fresh'],
                fixedSafety=True,errors=0,contextLost=False,bodyCount=z['bodies'],colliderCount=z['colliders'])
def timing(folder):
    meta=session(folder);started=load(folder,'warm');warm=started['data'];measure=load(folder,'measure')
    end=measure['meter'];rows=load(folder,'timed');trace=load(folder,'trace')
    assert started['warm']['state']=='complete'
    assert len(rows)==10 and [x['x'] for x in rows]==[0,49,147,245,294,245,147,49,0,0]
    first,last,walk=[rows[i]['state']['f']['serial'] for i in (0,8,9)]
    span=[[r[0],r[1],round(r[2],3),*r[3:]] for r in measure['span'] if first<r[0]<=walk+1]
    assert [r[0] for r in span]==list(range(first+1,span[-1][0]+1)) and span[-1][0]>=walk
    assert all(s==solver and ms>0 for _,s,ms,solver,*_ in span)
    initial=rows[0]['after'];printable=[]
    for i,r in enumerate(rows):
        orig=load(folder,'row-'+str(i))
        assert orig=={k:v for k,v in r.items() if k!='us'}
        state=r['state'];f=state['f'];us=r['us'];stats=sub(r['after'],r['before'])
        assert state['safe'] and not f['fallback'] and f['pins'] and f['steps']==f['solverCalls']==f['fixed']
        assert state['size']==meta['size'] and state['settings']==meta['settings']
        assert r['order']==['mirror','main','grade']
        assert i==0 or r['trusted']
        assert state['input']['move']==min(i,8) and state['input']['key']==(i==9)
        assert f['ownerSteps']-rows[0]['state']['f']['ownerSteps']==sum(y[1] for y in span if y[0]<=f['serial'])
        assert [sum(r[k][j] for k in r['order'])for j in [0,1]]==[f['draw'],f['tri']]
        assert abs(r['yaw']+.005*r['x'])<1e-5
        marks=[]
        for k in ['in']+r['order']:
            mark,=[x for x in trace if x[0]==f'ws136.{i}.{k}']
            marks.append(mark)
        ref,=[e for e in trace if e[0]=='FireAnimationFrame' and e[3]==marks[0][3] and e[1]<=marks[0][1]<=marks[-1][1]<=e[1]+e[5]]
        cpu=[e[2]-ref[2] for e in marks]+[ref[4]]
        wall=[e[1]-ref[1] for e in marks]+[ref[5]]
        assert us==dict(render=cpu[3]-cpu[0],mirror=cpu[1]-cpu[0],main=cpu[2]-cpu[1],callback=cpu[-1],wall=wall[-1])
        frame=dict(index=i,x=r['x'],serial=f['serial'],steps=f['steps'],ownerSteps=f['ownerSteps'],solverCalls=f['solverCalls'],
                   draw=f['draw'],tri=f['tri'],programs=f['programs'],passes=[r[k] for k in r['order']],
                   yaw=round(r['yaw'],7),pitch=round(r['pitch'],7),cpuUs=cpu,wallUs=wall,
                   followingRafMs=next((t[2] for t in span if t[0]==f['serial']+1),None),
                   **{k+'Ms':v/1000 for k,v in us.items()},**stats)
        printable.append(frame)
    delta=sub(rows[8]['after'],initial)
    unsampled=sub(delta,{k:sum(z[k]for z in printable[1:9]) for k in delta})
    turn=[z for z in span if z[0]<=last];move=[z for z in span if last<z[0]<=walk]
    x=rows[9]['state'];moved=at(x['at'],rows[8]['state']['at'])
    assert moved>.05 and x['input']['key']==1
    assert len(warm['cells'])==len(end['cells'])==len(load(folder,'hashes'))==42
    for x,y in zip(end['cells'],warm['cells'],strict=True):
        assert all(x[k]==y[k]for k in ('id','vertices','corners','index','bytes'))
    assert all(z['resident'] in [0,z['bytes']]for z in warm['cells']) and all(z['resident']==z['bytes']for z in end['cells'])
    return dict(session=meta,warm=warm['stats'],warmProgram=started['warm'],preTurn=initial,throughTurn=rows[8]['after'],
                throughWalk=rows[9]['after'],frames=printable,span=span,continuous=progress(turn),walkInterval=progress(move),
                movementMetres=round(moved,5),window=delta,unsampled=unsampled,cells=warm['cells'],uploads=end['log'],
                first=sample(printable[1:5]),hot=sample(printable[5:9]),turns=sample(printable[1:9]),
                clockHashesValid=all(x.get('bound')and x.get('position')and x.get('normal')and x.get('color') for x in load(folder,'hashes')))
def pair(root):
    a,b=[timing(root/('clock'+s)) for s in 'AB']
    assert a['session']['endUTC']<=b['session']['startUTC']
    assert a['session']['web']==load(here,'identity')['web'] and b['session']['web']==load(here,'on')['web']
    for x,y in zip(a['frames'],b['frames']):
        for k in ['yaw','pitch','x','steps','solverCalls','forge','returnIndex']:
            assert x[k]==y[k],(k,x[k],y[k])
    return dict(A=a,B=b)
def streams(root):
    ref=root/'reference'
    pic=root/'pictures'
    raws=[load(d,'hashes')for d in (ref,pic)]
    cells=[load(ref,'inventory')['cells'],load(pic,'warm')['cells']]
    checks=[]
    for side,fresh in zip('AB',cells,strict=True):
        original=load(root/('clock'+side),'warm')['data']['cells']
        assert len(fresh)==len(original)==42
        assert all(all(x[k]==y[k]for k in ('id','vertices','corners','index','bytes'))for x,y in zip(fresh,original))
    for x,y in zip(*raws,strict=True):
        assert x['id']==y['id']
        for row in [x,y]:
            assert all(re.fullmatch('[0-9a-f]{64}',row[k]) for k in ('position','normal','color','bound'))
        checks.append(dict(id=x['id'],**{k:x[k]==y[k] for k in ['position','normal','color','bound']}))
    return dict(reference=session(ref),originalSHA256=digest(raws[0]),candidateSHA256=digest(raws[1]),checks=checks)
def images(root):
    folder=root/'pictures'
    receipt=session(folder)
    rows=[]
    for r in load(folder,'paired'):
        before,after=r['before'],r['after'];f=after['f']
        assert f['serial']==before['f']['serial']+1 and f['steps']==f['solverCalls'] and f['pins'] and after['safe']
        assert [s['path']for s in r['sides']]==['A','B','A']
        for k in ('mirror','main','shadow','grade'):
            lanes=[s[k] for s in r['sides']]
            assert len({(z['calls'],z['tri'],z['pixels']) for z in lanes})==1
            assert all('auditError' not in z for z in lanes)
            if k!='grade':assert lanes[1]['audit']['ids']==lanes[2]['audit']['ids']
        assert len({(s['calls'],s['tri']) for s in r['sides']})==1
        rows.append(dict(label=r['label'],serial=f['serial'],steps=f['steps'],calls=r['sides'][0]['calls'],tri=r['sides'][0]['tri'],
                         passes={k:dict(calls=r['sides'][0][k]['calls'],tri=r['sides'][0][k]['tri'],pixels=r['sides'][0][k]['pixels'],
                                  hashes=[s[k]['hash']for s in r['sides']],audit=r['sides'][1][k].get('audit'),
                                  diffs=r['results'][k],envelope=r['drift'][k]) for k in ('mirror','main','shadow','grade')}))
    return dict(session=receipt,streams=streams(root),views=rows)
if __name__=='__main__':
    mode=sys.argv[1];root=Path(sys.argv[2])
    if mode in ('A','B'):out=timing(root/('clock'+mode))
    else:out={'pair':pair,'images':images}[mode](root)
    print(json.dumps(out,indent=1,ensure_ascii=False))
