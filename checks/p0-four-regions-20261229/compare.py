"""Separate production RAF trace and later same-frame WebGL pixel comparisons."""
import math,sys,statistics
from pathlib import Path
from reduce import read,dump,environment,check_state,span,timings,here
assert __debug__
eyes=('mirror','main')
passes=(*eyes,'shadow','grade')
def shape(s,active,reference):
    assert s['fallback']==0
    assert s['hidden']==reference[0]*active and s['skipped']==reference[1]*active
    assert s['tested']==44*active and s['checked']==s['skipped']
bounds={row['x']:row for row in read(here/'margins.json')['region']['poses']}
def summary(rows):
    out={}
    for side in 'AB':
        picked=[r for r in rows if r['side']==side]
        assert len(picked)==8
        vals={}
        for key in ['renderCPU','callbackCPU','matrix','select','project','sort','shadow','gate','restore','cost',
                    'renderWall','callbackWall','waitWall','nextRAF','calls','tri','skipped','checked']:
            v=[r[key]for r in picked]
            vals[key]=[statistics.median(v),sorted(v)[math.ceil(.95*len(v))-1],sum(v)]
        out[side]=vals
    return out
def paired(rows):
    pairs=[]
    for offset in (0,8):
        for j in range(4):
            p,q=rows[offset+j],rows[offset+j+4]
            a,b=(p,q)if p['side']=='A'else(q,p)
            assert a['x']==b['x']and a['side']=='A'and b['side']=='B'
            pairs.append(dict(x=a['x'],a=a['serial'],b=b['serial'],**{k:b[k]-a[k]for k in
                ['project','gate','cost','renderCPU','callbackCPU','waitWall','nextRAF','calls','tri']}))
    return pairs
def timing(root):
    start=read(root/'plan.json');plan=start['plan'];init=start['start']
    assert init['sort'] and not init['xr']and not init['autoReset']
    assert init['roots']==44 and init['leaves']==6495
    points=read(root/'timed.json');frames=read(root/'frames.json')
    assert [p['x']for p in plan]==[288,-75]+[0,115,288,-75]*4
    assert ''.join(p['side']for p in plan)=='BA'+'ABBA'+'BAAB'+'BAAB'+'ABBA'
    assert len(points)==len(plan)
    base=points[0]['state']['f']['serial']-points[0]['serial']
    meter={r['serial']:r for r in read(root/'timing-span.json')}
    assert all(r==meter[r['serial']]for r in read(root/'span.json')if r['serial']in meter)
    trace=read(root/'trace.json')
    marks={}
    for t in trace:
        if t[0].startswith('region.'):
            _,n,key=t[0].split('.',2)
            marks.setdefault(int(n),{})[key]=t
    def duration(n,eye,stage):
        name=eye+'.'+stage
        a=marks[n][name];b=marks[n][name+'End']
        assert a[2]is not None and a[2]<=b[2]
        return b[2]-a[2]
    full=timings(root,base,frames,'production timed RAF before any paired redraw')
    cpu={v['serial']:v for v in full['rows']}
    rows=[]
    for i,(p,spec)in enumerate(zip(points,plan)):
        n=p['serial'];s=p['state'];f=s['f'];check_state(s)
        assert p['orderId']==i and p['x']==spec['x']and p['side']==spec['side']and p['skip']==(i<2)
        assert p['trusted']and p['sameWorld'] and s['input']['move']==i+1
        assert abs(p['yaw']+.005*p['x'])<1e-6 and f['serial']==base+n
        assert all(f[k]==meter[n+base][k]for k in f)
        assert all(p[k]==v for k,v in frames[n-1].items())
        a=cpu[base+n];assert a['x']==p['x'] and a['side']==p['side']
        totals={k:sum(a[eye][k][1]for eye in eyes)for k in ['matrix','select','project','sort','shadow']}
        for eye in eyes:shape(p[eye+'Stats'],p['side']=='B',bounds[p['x']][eye])
        if i<2:continue
        gate=sum(duration(n,eye,'region')for eye in eyes);restore=sum(duration(n,eye,'restore')for eye in eyes)
        assert totals['select']>=gate
        row=dict(x=p['x'],side=p['side'],serial=f['serial'],steps=f['steps'],calls=f['draw'],tri=f['tri'],
            nextRAF=round(meter[base+n+1]['raf']*1000),renderWall=a['render'][0],renderCPU=a['render'][1],
            callbackWall=a['callback'][0],callbackCPU=a['callback'][1],waitWall=a['wait'],gate=gate,restore=restore,**totals)
        row['views']={}
        for eye in eyes:
            l={key:a[eye][key][1]for key in totals}
            l.update(gate=duration(n,eye,'region'),restore=duration(n,eye,'restore'),
                     cpu=a[eye]['view'][1],wait=a[eye]['wait'],projectWait=a[eye]['projectWait'],
                     shadowWait=a[eye]['shadowWait'],stats=p[eye+'Stats'])
            assert l['gate']<=l['select']
            row['views'][eye]=l
        sh=p['mainInfo']['shadow']
        row['passes']={k:p[k]for k in ('mirror','grade')}
        row['passes'].update(shadow=sh,main=[x-y for x,y in zip(p['main'],sh)])
        row['cost']=totals['project']+totals['shadow']+gate+restore
        row['skipped']=2*p['mainStats']['skipped']+p['mirrorStats']['skipped']
        row['checked']=sum(p[eye+'Stats']['checked']for eye in eyes)
        rows.append(row)
    first=rows[0]['serial'];last=rows[-1]['serial']
    assert last+1 in meter
    return dict(start=init,units='trace us, buildMs and nextRAFms in ms, advance and process in seconds, draws and tests as counts',fields=['median','nearest-rank P95','sum'],summary=summary(rows),
        rows=rows,pairsBminusA=paired(rows),traceDataLoss=full['lost'],advance=span(root,first,last+1))
def pixels(root):
    d=read(root/'paired.json')
    assert [q['x']for q in d]==[0,115,288]
    out=[]
    for n,q in enumerate(d):
        x=q['x'];s=q['sides'];a,b,c=s
        for state in [q['before'],q['after']]:
            check_state(state)
            assert state['input']==dict(down=1,move=19+n,up=0,key=0,release=0)
        assert abs(q['yaw']+.005*x)<1e-6 and q['after']['f']['serial']==q['before']['f']['serial']+1
        assert q['mainOrder']==q['mirrorOrder']==[0,1,2]and [p['path']for p in s]==list('ABA')
        assert q['graph']['other']==0 and q['graph']['nodes']==14764
        for k,j in [('calls','draw'),('tri','tri')]:
            assert a[k]==b[k]==c[k]
            assert q['after']['f'][j]==sum(p[k]for p in s)
        lanes={}
        for key in passes:
            aa,bb,cc=[p[key]for p in s]
            assert [aa['gl'],aa['calls'],aa['tri']]==[bb['gl'],bb['calls'],bb['tri']]==[cc['gl'],cc['calls'],cc['tri']]
            assert sum(aa['gl'])==aa['calls']
            assert bb['audit']==cc['audit'] and bb['audit']['same']==bb['calls']
            assert aa['pixels']==bb['pixels']==cc['pixels']==dict(main=478*237,mirror=768*480,shadow=1536**2,grade=478*237)[key]
            if key in eyes:shape(bb['stats'],True,bounds[x][key])
            drop=0 if key=='grade' else bounds[x]['main'if key=='shadow'else key][1]
            roots=0 if key=='grade' else bounds[x]['main'if key=='shadow'else key][0]
            assert aa['allLayers']==cc['allLayers']==bb['allLayers']+drop+roots
            assert aa['leaves']==cc['leaves']==bb['leaves']+drop
            if key in eyes:assert aa['checks']==cc['checks']==bb['checks']+drop and aa['reject']==cc['reject']==bb['reject']+drop
            else:assert aa['checks']==cc['checks']==bb['checks']==0
            def triple(field):return [item.get(field,0)for item in [aa,bb,cc]]
            gl={k:triple(k)for k in ['bufferData','bufferSubData','newBytes','updatedBytes','uniformMatrix3fv','uniformMatrix4fv','uniformBytes']}
            direct=q['results'][key]
            for i,j,tag in [(0,1,'A0B1'),(1,2,'B1A2'),(0,2,'A0A2')]:
                assert (direct[tag]['count']==0)==(s[i][key]['hash']==s[j][key]['hash'])
            lanes[key]=dict(calls=aa['calls'],tri=aa['tri'],glMethods=aa['gl'],order=bb['audit'],hash=triple('hash'),
                pixels=aa['pixels'],delta=direct,beyondRepeat=q['drift'][key],leaves=triple('leaves'),frustum=triple('checks'),
                rejected=triple('reject'),layerTests=triple('allLayers'),stats=bb.get('stats'),uploads=gl)
        out.append(dict(x=x,serial=q['after']['f']['serial'],steps=q['after']['f']['steps'],nodes=q['graph']['nodes'],
            changed=q['graph']['changed'],sky=q['graph']['sky'],visibility=q['graph']['visibility'],calls=a['calls'],tri=a['tri'],passes=lanes))
    return dict(order=['A','B','A'],drawMethods=['elements','arrays','elementsInstanced','arraysInstanced'],poses=out)
def report(root):
    e=environment(root,'tail')
    assert e['input']==dict(down=1,move=21,up=1,key=0,release=0)
    t=timing(root);t['environment']=e
    return dict(timing=t,pixels=pixels(root))
if __name__=='__main__':
    root,out=[Path(s)for s in sys.argv[1:]]
    for name,obj in report(root).items():dump(out/(name+'.json'),obj)
