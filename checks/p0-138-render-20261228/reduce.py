"""Turn the private launcher and browser trace capture into relative, allowlisted observations."""
import sys,math,hashlib,json,collections,statistics
from pathlib import Path
assert __debug__
def j(path):return json.loads(path.read_bytes())
def sha(path):return hashlib.sha256(path.read_bytes()).hexdigest()
def dump(x):return json.dumps(x,separators=(',',':'),ensure_ascii=False,allow_nan=False)
def select(o,names):return {k:o[k] for k in names.split()}
def us(x):return round(x*1000)
def total(r,keys):return [sum(r[k][i] for k in keys) for i in range(2)]
def packed(folder):
    rows=j(folder/'timed.json')
    raw=j(folder/'measure.json')
    trace=j(folder/'trace.json')
    info=j(folder/'trace-info.json')
    init=j(folder/'init.json')
    end=j(folder/'end.json')
    start=j(folder/'start.json')['initial']
    mode=start['side']
    native=(folder/'native-closed.json').exists()
    if native:
        assert j(folder/'native-closed.json')==dict(ok=True)
        assert init['size']==[1912,948] and mode=='phases'
        assert '7700S' in init['init']['gpu']and 'SwiftShader' not in init['init']['gpu']
    warm=j(folder/'warm.json')['warm']
    assert end['errors']==[] and not end['end']['lost'] and not end['end']['error']
    assert end['end']['state']['safe'] and rows[0]['state']['safe']
    assert init['init']['fresh'] and init['init']['offline'] and not init['init']['debug']
    assert all(x['trusted']for x in rows[1:])
    assert all(x['state']['size']==init['size']and x['state']['settings']==init['init']['state']['settings'] for x in rows)
    assert all(x['state']['safe'] and x['state']['f']['pins'] and not x['state']['f']['fallback'] for x in rows)
    assert [x['x']for x in rows]==[0,49,147,49,147,49,147,49,0]+[0]*7
    assert [x.get('walk')for x in rows[9:]]==list(range(1,8))
    base=rows[0]['state']['at']
    samples={s['seq']:(i,s) for i,s in enumerate(rows)}
    byserial={x['serial']:x for x in raw['span']}
    anchor=rows[0]['state']['f']['serial']-rows[0]['seq']
    marks=collections.defaultdict(dict)
    for e in trace:
        if not e[0].startswith('render138.'):continue
        tag,num,part=e[0].split('.',2)
        assert part not in marks[int(num)]
        marks[int(num)][part]=e
    first=rows[1]['seq'];last=rows[-1]['seq']
    firstMark=marks[first]['mirror.start']
    ids=firstMark[6],firstMark[3]
    same=[e for e in trace if (e[6],e[3])==ids and e[7]=='X' and e[5] is not None]
    callbacks=[e for e in same if e[0]=='FireAnimationFrame']
    def match(n):
        m=marks[n]
        if not all(k in m for k in ('mirror.start','grade.end')):return None
        xs=[e for e in callbacks if e[1]<=m['mirror.start'][1] and e[1]+e[5]>=m['grade.end'][1]]
        assert len(xs)<=1
        return xs[0] if xs else None
    baseline=match(first)[1]
    lastCb=match(last)
    endTime=lastCb[1]+lastCb[5]
    rowsOut=[]
    for t in raw['frames']:
        n=t['seq']
        if not first<=n<=last:continue
        idx,point=samples.get(n,(None,None))
        serial=anchor+n
        f=byserial[serial];nextF=byserial[serial+1]
        assert f['pins']and not f['fallback'] and t['sameWorld']and t['order']==['mirror','main','grade']
        assert total(t,t['order'])==[f['draw'],f['tri']]
        assert f['fixed']==f['steps']==f['solverCalls']
        cb=match(n);assert cb and cb[4]>0
        nxt=match(n+1)
        m=marks[n];positions={}
        for k,e in m.items():
            assert (e[6],e[3])==ids and e[2]
            positions[k]=[e[1]-cb[1],e[2]-cb[2]]
        if point:
            assert point['state']['f']['serial']==serial
            assert all(f[k]==v for k,v in point['state']['f'].items())
        row=dict(i=serial,point=idx,offset=point['x']if point else None,walk=point.get('walk')if point else None,
            distance=round(math.hypot(*(point['state']['at'][k]-base[k]for k in (0,2))),6)if point else None,
            start=cb[1]-baseline,callback=[cb[5],cb[4]],nextStart=nxt[1]-cb[1] if nxt else None,rafNext=us(nextF['raf']),
            clock=positions,game={k:us(f[k])for k in 'sim render frame rapier solver queryStep queryOther readMs'.split()},
            meter=select(f,'fixed steps solverCalls queryStepCalls queryOtherCalls reads draw tri active ownerSteps pins fallback programs cameraHeld cameraMoves colliders'),
            mirror=t['mirror'],main=t['main'],grade=t['grade'],target=t['target'],yaw=round(t['yaw'],7),pitch=round(t['pitch'],7))
        if mode!='control':
            row['mirrorData']=select(t['mirrorData'],'list flags work')
            row['mainData']=select(t['mainData'],'list flags work map lightMoved')
            if mode=='detail':row['detail']=detail(t,row)
        rowsOut.append(row)
    assert len(rowsOut)==last-first+1
    ev=events(folder,same,trace,ids,baseline,endTime)
    usage=None
    if not native:
        log=folder.with_suffix('.log').read_text().splitlines()
        usage,=[l.split()[2:]for l in log if ' usage ' in l]
        assert log[-1].split()[1:3]==['end','0'] and log[-1].endswith(' 0')
        assert 'SwiftShader' in init['init']['gpu']
    return dict(mode=mode,init=select(init,'browser web launcher size'),
        guard=select(init['init'],'offline fresh debug gpuTimer sample depth bone clips bodies colliders total buffers vehicles lifts prevented routable switches dpr renderer'),
        software='RX 7700S ANGLE D3D11' if native else 'ANGLE SwiftShader',settings=init['init']['state']['settings'],input=end['end']['state']['input'],
        warm=warm,observer=start,exit=None if native else 0,profiles=None if native else 0,usage=list(map(float,usage)) if usage else None,
        dataLoss=info['lost'],rawSHA256={k:sha(folder/(k+'.json'))for k in ['measure','trace','trace-info','timed','end']+([]if native else ['host'])},
        frames=rowsOut,**ev)
def detail(t,row):
    records=t['details'];epoch=t['mainData']['epoch']
    assert sum(s[2]for s in records)==t['shadow'][0] and sum(s[3]for s in records)==t['shadow'][1]
    classes={};spans=[];long=[];largest=0
    assert records and all(s[8] for s in records)
    for i,(obj,kind,calls,tri,a,b,moved,known,depth,group,repeat,posed,stamped) in enumerate(records):
        assert kind in ('color','box','indexed','instance','skinned','plain') and a<=b
        x=classes.setdefault(kind,[0]*10)
        dt=us(b-a)
        if dt>us(records[largest][5]-records[largest][4]):largest=i
        for col,v in enumerate((1,calls,tri,dt,moved,known,repeat,posed is True,posed is not None,group)):
            x[col]+=v
        if stamped:
            assert 'main.draw'+str(i) in row['clock'] and 'main.done'+str(i) in row['clock']
            spans.append([i,obj,kind,calls,tri])
        if dt>=1000:long.append([i,obj,kind,tri,us(a-epoch),dt])
    longest=records[largest]
    return dict(groups=classes,stamped=spans,long=long,
        max=[largest,longest[0],longest[1],longest[3],us(longest[4]-epoch),us(longest[5]-longest[4])],
        unique=len(set(x[0]for x in records)),order=hashlib.sha256(dump([x[:4]for x in records]).encode()).hexdigest()[:20])
def events(folder,same,trace,ids,base,end):
    # Keep only render-main leaf waits. Parents are labels, never additional costs.
    info=j(folder/'trace-info.json')
    gpu=[(pid,tid)for pid,tid,kind,name in info['meta']if kind=='thread_name' and name=='CrGpuMain']
    assert any((pid,tid)==ids and name=='CrRendererMain' for pid,tid,kind,name in info['meta'])
    def inside(e):return base<=e[1] and e[1]+e[5]<=end
    def contains(x,e):return x[1]<=e[1]and e[1]+e[5]<=x[1]+x[5]
    def cover(point,spans):return [k for k,v in spans.items()if any(contains(x,point)for x in v)]
    mapping={'CommandBufferHelper::WaitForAvailableEntries1':'space','ImplementationBase::WaitForCmd':'sync',
             'GLES2Implementation::GetShaderiv':'shader','GLES2Implementation::GetProgramiv':'program',
             'CommandBufferHelper::Finish':'finish'}
    groups={label:[x for x in same if x[0]==name]for name,label in mapping.items()}
    leafs=sorted([x for x in same if x[0]=='CommandBufferProxyImpl::WaitForGetOffset'and inside(x)],key=lambda q:q[1])
    waits=[];fl=[];service=[];direct=[]
    for e in leafs:
        parents=cover(e,groups)
        assert not ('space'in parents and 'sync'in parents)
        assert not waits or e[1]-base>=waits[-1][0]+waits[-1][1]
        k='space' if 'space'in parents else 'sync' if 'sync'in parents else 'other'
        q='program' if 'program'in parents else 'shader'if 'shader'in parents else None
        waits.append([e[1]-base,e[5],e[4],k,q,int('finish'in parents)])
    for e in same:
        if not inside(e):continue
        if e[0]=='CommandBufferHelper::Flush':fl.append([e[1],e[5],e[4]])
    for e in trace:
        if e[7]!='X' or (e[6],e[3])not in gpu or not e[5]:continue
        if e[1]+e[5]<=base or e[1]>=end:continue
        if e[0]in('GLContextEGL::MakeCurrent','Scheduler::RunTask','CommandBufferStub::OnAsyncFlush','SharedImageStub::OnDestroySharedImage') and e[5]>=50000:
            service.append([e[1]-base,e[5],e[4],e[0].split('::')[-1]])
    host=j(folder/'host.json') if (folder/'host.json').exists() else dict(series=[],hz=None)
    series=host['series'];hz=host['hz']
    assert not series or series[0][0]<base<end<series[-1][0]
    def cpu(pid):
        samples=[(ts-base,next((t for role,p,t in row if p==pid),None))for ts,row in series if base<=ts<=end]
        if not samples or any(t is None for ts,t in samples):return []
        return samples
    hostData={}
    if len(gpu)==1:
        for key,pid in [('renderer',ids[0]),('software',gpu[0][0])]:
            samples=cpu(pid)
            if not samples:continue
            assert all(b[1]>=a[1] for a,b in zip(samples,samples[1:]))
            assert all(role=='other' or key=='software'and role=='gpu-process'or key=='renderer'and role=='renderer'for ts,row in series for role,p,t in row if p==pid)
            hostData[key]=[samples[0][0],samples[-1][0],len(samples),samples[-1][1]-samples[0][1],max(b[0]-a[0]for a,b in zip(samples,samples[1:]))]
            for w in waits:
                if w[1]<1000000:continue
                chunk=[x for x in samples if w[0]<=x[0]<=w[0]+w[1]]
                if len(chunk)<2:continue
                direct.append([key,w[0],chunk[0][0],chunk[-1][0],chunk[-1][1]-chunk[0][1]])
    return dict(waits=waits,service=sorted(service),flush=[len(fl),sum(x[1]for x in fl),sum(x[2]for x in fl if x[2] is not None),max([x[1]for x in fl]or[0]),sum(x[2] is None for x in fl),sum(x[1]for x in fl if x[2] is None)],
        host=dict(hz=hz,spans=hostData,inside=direct))
if __name__=='__main__':
    print(dump(packed(Path(sys.argv[1]))))
