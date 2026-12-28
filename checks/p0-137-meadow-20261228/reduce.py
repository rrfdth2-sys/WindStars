"""Reduce a private measurement to relative cells, aggregate timings and reference lineage."""
from pathlib import Path
from math import floor,hypot,ceil
from statistics import median
import hashlib,json,sys
assert __debug__
def j(p):return json.loads(p.read_text())
def digest(v):return hashlib.sha256(json.dumps(v,ensure_ascii=False,separators=(',',':'),sort_keys=True).encode()).hexdigest()
def rel(s,k):return round(s-k,6)
def sample(values):
    a=sorted(values)
    return {'n':len(a),'p50':round(median(a),6),'p95':a[ceil(.95*len(a))-1],'max':a[-1],'sum':round(sum(a),6)}
def pack(parent,side):
    folder=parent/('track'+side)
    data=j(folder/'measure.json');rows=j(folder/'timed.json');events=j(folder/'trace.json')
    end=j(folder/'end.json');warm=j(folder/'warm.json')
    assert not end['end']['lost'] and not end['end']['error'] and end['errors']==[] and all(end['init'][k] for k in ['offline','fresh','renderer'])
    assert end['init']['state']['settings'][:5]==[2,True,True,9.1,0] and end['init']['depth']==24 and end['init']['sample']==4
    assert warm['warm']['state']=='complete' and warm['grass']==49 and warm['eco']==25
    assert [p['x']for p in rows]==[0,49,147,49,147,49,147,49,0]+[0]*7
    assert all(p['trusted']for p in rows[1:])
    initial=rows[0];origin=initial['cam'];player=initial['state']['at']
    anchor=[floor(origin[k]/10)for k in (0,2)]
    def norm(k):return ','.join(str(int(v)-a)for v,a in zip(k.split(','),anchor))
    def ref(x):return [norm(x['key']),x['id'],x['attr'],x['n'],x['pass']]
    def sky(cam,scale,r):return {str(floor(cam[0]/scale)+i)+','+str(floor(cam[2]/scale)+z) for i in range(-r,r+1) for z in range(-r,r+1)}
    table={s[0]:s for s in data['span']};seen={r['seq']:(i,r)for i,r in enumerate(rows)}
    marks={e[0]:e for e in events if e[0].startswith('meadow137.')}
    result=[];last=None
    for t in data['frames']:
        n=t['seq']
        if n<initial['seq'] or n>rows[-1]['seq']:continue
        serial=initial['state']['f']['serial']+n-initial['seq']
        _,steps,prev,solves,draw,tri,wframe,wsim,wrender=table[serial]
        assert steps==solves==6 and t['order']==['mirror','main','grade']
        assert [sum(t[k][p]for k in t['order'])for p in (0,1)]==[draw,tri]
        tick=lambda label:marks['meadow137.'+str(n)+'.'+label]
        start,render,done=map(tick,['begin','render','grade'])
        callbacks=[x for x in events if x[0]=='FireAnimationFrame' and x[3]==start[3] and x[1]<=start[1] and x[1]+x[5]>=done[1]]
        # Startup anchor only. No unmatched callback is allowed in the measured interval.
        if not callbacks:assert n==initial['seq']
        else:assert len(callbacks)==1 and callbacks[0][4]>0
        frame=callbacks[0] if callbacks else None
        assert start[2] and done[2]
        def cost(a,b):
            x,y=tick(a),tick(b)
            assert y[3]==x[3]==start[3] and x[2]<=y[2] and x[1]<=y[1]
            return [y[2]-x[2],y[1]-x[1]]
        def items(a,b,arr):return [cost(a+str(i),b+str(i))for i in range(len(arr))]
        make=items('make','made',t['add']);drop=items('drop','gone',t['drop'])
        assert t['missing']==[x['key'] for x in t['add']]
        keys=set(t['keys']);cam=t['cam']
        assert keys==set(t['asked'])==sky(cam,10,3) and len(t['asked'])==49
        assert set(t['eco'])==sky(cam,16,2) and len(t['eco'])==25
        if last is not None:
            assert keys-last==set(t['missing']) and last-keys=={x['key']for x in t['drop']}
        last=keys
        relCam=[rel(cam[0],anchor[0]*10),rel(cam[1],origin[1]),rel(cam[2],anchor[1]*10)]
        i,r=seen.get(n,(None,None))
        if r:
            assert r['seq']==n and r['state']['f']['serial']==serial and r['state']['safe'] and r['state']['f']['pins'] and not r['state']['f']['fallback']
            assert r['state']['f']['draw']==draw and r['state']['f']['tri']==tri
        diff={k:t['after'][k]-v for k,v in t['before'].items()}
        assert diff['meadow']==sum(u['n']for u in t['uploads']) and diff['removed']==sum(u['n']for u in t['del'])
        spare=[]
        for k,ident,vertices,attached in t.get('spare',[]):
            assert k not in keys and not attached
            xx,zz=map(int,k.split(','))
            assert max(abs(xx-floor(cam[0]/10)),abs(zz-floor(cam[2]/10)))==4
            spare.append([norm(k),ident,vertices*28])
        assert len(spare)<=14
        stage=t.get('staged')
        prep=cost('prepare','prepared') if stage else [0,0]
        assert not stage or any(x[1]==stage[1]and x[0]==norm(stage[0])for x in spare)
        assert not set(x['id']for x in t['uploads']) & set(x[1]for x in spare)
        ranges=sorted([norm(k),limit,count]for k,limit,count,_ in t['ranges'])
        result.append(dict(serial=serial,point=i,px=r['x'] if r else None,walk=r.get('walk')if r else None,
            camera=relCam,yaw=round(t['yaw'],7),pitch=round(t['pitch'],7),window=digest(ranges),active=len(keys),
            ecoSame=set(t['eco'])==set(initial['eco']),positionM=round(hypot(r['state']['at'][0]-player[0],r['state']['at'][2]-player[2]),6) if r else None,
            stage=[norm(stage[0]),stage[1]] if stage else None,prepUs=prep,spare=spare,
            draw=draw,tri=tri,steps=steps,solve=solves,rafNext=round(table[serial+1][2],4),
            residual=round(wframe-wsim-wrender,4),simWall=round(wsim,4),renderWall=round(wrender,4),
            beforeWindowCPU=(start[2]-frame[2])/1000 if frame else None,
            cbCPU=frame[4]/1000 if frame else None,cbWall=frame[5]/1000 if frame else None,renderCPU=cost('render','grade')[0]/1000,
            grassToRender=cost('begin','render'),makeUs=make,dropUs=drop,
            mirrorUs=cost('render','mirror'),mainUs=cost('mirror','main'),gradeUs=cost('main','grade'),
            enter=[[norm(x['key']),x['id'],x['hit'],x['count']]for x in t['add']],
            leave=[[norm(x['key']),x['id']]for x in t['drop']],
            disposed=[[norm(x['key']),x['id']]for x in t['disposed']],
            uploaded=[ref(x)for x in t['uploads']],deleted=[ref(x)for x in t['del']],gl=diff,
            acquireCPU=sum(x[0] for x in make)/1000,acquireWall=sum(x[1]for x in make)/1000,
            dropCPU=sum(x[0] for x in drop)/1000,dropWall=sum(x[1]for x in drop)/1000))
    assert len(result)==rows[-1]['seq']-initial['seq']+1
    log=(parent/('track'+side+'.log')).read_text().splitlines()
    usage,=[l.split()[2:]for l in log if ' usage ' in l]
    assert log[-1].split()[1:3]==['end','0'] and log[-1].endswith(' 0') and int(usage[3])==6 and int(usage[4])==1
    assert 'SwiftShader' in end['init']['gpu']
    integrity={k:end['init'][k]for k in ('offline','sample','depth','dpr','bodies','colliders','bone','clips','total','buffers','vehicles','lifts','prevented','routable','switches')}
    assert end['end']['state']['safe']
    return dict(side=side,integrity=integrity,software='SwiftShader',web=end['web'],launcher=end['launcher'],browser=end['browser'],size=end['size'],
                settings=end['init']['state']['settings'],warm=warm['warm'],errors=end['errors'],fresh=end['init']['fresh'],
                exit=0,profiles=0,usage=list(map(float,usage)),frames=result)
if __name__=='__main__':
    print(json.dumps(pack(Path(sys.argv[1]),sys.argv[2]),ensure_ascii=False,separators=(',',':')))
