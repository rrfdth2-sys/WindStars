"""Reduce the two independent launcher runs and the same-frame ABA capture."""
import json,sys,math,statistics as stats,hashlib
from pathlib import Path
assert __debug__
here=Path(__file__).resolve().parent
def read(p,k):return json.loads((p/(k+'.json')).read_text())
def summary(values):
    s=sorted(values)
    return dict(n=len(s),median=round(stats.median(s),6),p95=s[math.ceil(len(s)*.95)-1],total=round(sum(s),6))
def state(s):
    f=s['f']
    assert s['safe'] and f['pins'] and not f['fallback'] and f['steps']==f['solverCalls']
    assert s['size']==[478,237] and s['settings'][:5]==[2,True,True,9.1,0]
    return f
def verify(p,candidate):
    end=read(p,'end')
    assert end['web']==read(here,'on' if candidate else 'identity')['web'] and not end['errors']
    assert not end['end']['lost'] and not end['end']['error']
    i=end['init']
    assert i['sample']==4 and i['depth']==24 and 'SwiftShader' in i['gpu'] and i['fresh'] and i['offline']
    assert i['buffers']==[True,True] and not i['routable'] and i['prevented'] and i['total']==7784
    state(i['state']);state(end['end']['state'])
    return dict(web=end['web'],launcher=end['launcher'],browser=end['browser'],size=end['size'],msaa=i['sample'],
                gpu=i['gpu'],depth=i['depth'],origin=read(p,'origin'),settings=i['state']['settings'],
                sealed=i['total'],buffers=i['buffers'],capped=i['prevented'],routable=i['routable'],errors=end['errors'],
                glError=end['end']['error'],lost=end['end']['lost'],seen=end['seen'])
def reduce(p,side):
    b=side=='B'
    info=verify(p,b);warm=read(p,'warm');data=read(p,'measure');rows=read(p,'timed');events=read(p,'trace')
    assert warm['warm']['state']=='complete'
    meter=data['meter'];offset=0
    for start,n in meter['history']:
        assert start==offset and n>0 and start//2048==(start+n-1)//2048
        offset+=n
    assert meter['table']==offset*16
    if b:
        c=meter['control']
        assert c['count']*64==c['prepared']==meter['table']
        assert c['active'] and c['rows']<=c['totalRows']==438 and c['count']<=52211
    else:assert not offset
    def summarize_meter(a):
        return {k:v for k,v in a.items() if k not in ('history','late')}|dict(lateMeadow=[x[1] for x in a['late']])
    lines=[];spans=data['span']
    for i,row in enumerate(rows):
        assert row['index']==i and row['order']==['mirror','main','grade']
        assert not i or row['trusted']
        f=state(row['state']);t=row['us']
        assert f['draw']==sum(row[k][0] for k in row['order']) and f['tri']==sum(row[k][1] for k in row['order'])
        assert abs(row['yaw']+.005*row['x'])<1e-6
        def event(a):return next(e for e in events if e[0]=='ws134.'+str(i)+'.'+a)
        start,stop=event('in'),event('grade')
        cb=next(e for e in events if e[0]=='FireAnimationFrame' and e[3]==start[3] and e[1]<=start[1] and e[1]+e[5]>=stop[1])
        assert t['render']==stop[2]-start[2] and t['callback']==cb[4] and t['wall']==cb[5]
        assert t['render']>=t['mirror']+t['main']>0 and t['callback']>=t['render']
        a,z=row['before'],row['after']
        delta={k:z[k]-a[k] for k in ('new','newCalls','sub','subCalls','table','tableCalls','forge','slots','returnIndex')}
        if b:
            delta.update(ready=z['control']['count'],readyRows=z['control']['rows'],prewarm=z['control']['warmBytes']-a['control']['warmBytes'],
                         slotWrites=z['control']['writeBytes']-a['control']['writeBytes'])
            assert delta['slotWrites']==delta['slots'] and delta['forge']==0
        else:assert not delta['slots'] and not delta['table']
        lines.append(dict(x=row['x'],serial=f['serial'],yaw=round(row['yaw'],9),pitch=round(row['pitch'],9),
                 steps=f['steps'],draw=f['draw'],tri=f['tri'],passes={k:row[k] for k in row['order']},
                 ms={k:v/1000 for k,v in t.items()},bytes=delta))
    assert len(lines)==9
    span=[row for row in spans if lines[0]['serial']<row[0]<=lines[-1]['serial']]
    assert [r[0] for r in span]==list(range(lines[0]['serial']+1,lines[-1]['serial']+1))
    assert all(r[1]==r[3] for r in span)
    advance=sum(r[1] for r in span)/60
    wall=sum(r[2] for r in span)/1000
    sim=dict(intervals=len(span),steps=sum(r[1] for r in span),simSeconds=round(advance,6),wallSeconds=round(wall,6),
             simulatedPerWallSecond=round(advance/wall,7),rafMs=summary([round(r[2],3) for r in span]))
    moves=lines[1:]
    sums={k:summary([r['ms'][k] for r in moves]) for k in ['render','callback','mirror','main','wall']}
    sums.update({k:summary([r['bytes'][k] for r in moves]) for k in ['new','sub','table','forge','slots','returnIndex']})
    sums.update({k:summary([r[k] for r in moves]) for k in ['draw','tri']})
    sums['allBufferPlusForgeTexture']=summary([sum(r['bytes'][k] for k in ('new','sub','table')) for r in moves])
    return dict(info=info,warm=summarize_meter(warm['data']),end=summarize_meter(meter),intervals=sim,turns=sums,frames=lines)
def compare(left,right):
    a=reduce(left,'A');b=reduce(right,'B')
    x=a['frames'];y=b['frames']
    assert a['info']['origin']==b['info']['origin']
    for i,j in zip(x,y,strict=True):
        assert (i['x'],i['yaw'],i['pitch'])==(j['x'],j['yaw'],j['pitch'])
        assert i['bytes']['forge']==32*j['bytes']['slots']
        assert i['bytes']['returnIndex']==j['bytes']['returnIndex']
    diffs=[{k:round(j['ms'][k]-i['ms'][k],3) for k in ('callback','render')} for i,j in zip(x[1:],y[1:])]
    # Compare the real pointer origin locally without publishing any coordinates.
    del a['info']['origin'],b['info']['origin']
    return dict(A=a,B=b,deltas=diffs,faster={k:sum(d[k]<0 for d in diffs) for k in diffs[0]})
def images(p):
    info=verify(p,True);del info['origin'];pairs=read(p,'paired')
    out=[]
    for row in pairs:
        f=state(row['after']);prev=state(row['before'])
        assert f['serial']==prev['serial']+1 and not row['graph']['other']
        # Recover the camera direction from the measured world-to-view matrix.
        view=row['view']
        camera=[round(math.atan2(view[2],view[10]),9),round(-math.asin(view[6]),9)]
        graph={k:row['graph'][k] for k in ('nodes','visibility','changed','sky','other')}
        sides=row['sides']
        assert row['mainOrder']==row['mirrorOrder']==[0,1,2]
        assert row['after']['f']['steps']==row['after']['f']['fixed']
        assert row['after']['f']['ownerSteps']-row['before']['f']['ownerSteps']==row['after']['f']['steps']
        assert row['graph']['visibility']==1 and row['graph']['sky']==row['graph']['changed']==1
        assert all(s['main']['water']==1 and not s['mirror']['water'] and not s['shadow']['proxy'] for s in sides)
        for k in ('mirror','main','shadow','grade'):
            for s in sides:
                assert s[k]['calls']==sum(s[k]['gl'])
        assert sides[1]['main']['stats']['active'] and sides[1]['mirror']['stats']['active']
        assert ''.join(s['path'] for s in sides)=='ABA'
        for k in ('calls','tri'):assert sum(s[k] for s in sides)==f['draw' if k=='calls' else 'tri']
        streams={k:sides[1][k]['audit'] for k in ['main','mirror']}
        for k,stream in streams.items():
            assert stream==sides[2][k]['audit'] and stream['draws']==sides[1][k]['proxy']
        assert sum(v['count'] for v in streams.values())>0
        channels={}
        for k in ['mirror','main','shadow','grade']:
            a=[s[k] for s in sides]
            assert len(set(d['calls'] for d in a))==1 and len(set(d['tri'] for d in a))==1
            assert all(len(d['hash'])==64 for d in a)
            channels[k]=dict(draw=a[0]['calls'],tri=a[0]['tri'],pixels=a[0]['pixels'],hashes=[d['hash'] for d in a],
                comparisons=row['results'][k],envelope=row['drift'][k])
        pngs=[hashlib.sha256((p/(row['label']+'-'+s+'.png')).read_bytes()).hexdigest() for s in 'AB']
        out.append(dict(label=row['label'],serial=f['serial'],steps=f['steps'],draw=sides[0]['calls'],tri=sides[0]['tri'],
                        streams=streams,channels=channels,privatePNG=pngs,camera=camera,graph=graph))
    return dict(info=info,views=out)
if __name__=='__main__':
    command,*args=sys.argv[1:]
    result={'pixels':images,'clock':compare}[command](*map(Path,args))
    print(json.dumps(result,indent=1,ensure_ascii=False))

