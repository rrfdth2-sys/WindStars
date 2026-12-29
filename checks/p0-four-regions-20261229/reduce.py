"""Public counts and timings only. Keep transforms, profiles and raw trace local."""
import json,sys,math
from pathlib import Path
from identity import BOOT,MANIFEST
from collections import defaultdict,Counter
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

def timings(root,anchor,frames,evidence):
    info=read(root/'trace-info.json');trace=read(root/'trace.json')
    assert info['lost'] is False
    marks=defaultdict(dict)
    for t in trace:
        if t[0].startswith('region.'):
            _,n,name=t[0].split('.',2)
            assert name not in marks[int(n)]
            marks[int(n)][name]=t
    start=marks[frames[0]['serial']]['mirror.start'];ids=[start[6],start[3]]
    assert ids in info['main']
    same=[t for t in trace if [t[6],t[3]]==ids and t[7]=='X' and t[5]is not None]
    cb=[t for t in same if t[0]=='FireAnimationFrame']
    waits=sorted([t for t in same if t[0]=='CommandBufferProxyImpl::WaitForGetOffset'],key=lambda t:t[1])
    assert all(a[1]+a[5]<=b[1]for a,b in zip(waits,waits[1:]))
    meter={r['serial']:r for r in read(root/'span.json')}
    out=[]
    for p in frames:
        n=p['serial'];f=meter[n+anchor]
        assert p['order']==['mirror','main','grade']and p['target']==[768,480] and p['grade']==[1,2]
        assert f['pins']and not f['fallback']and f['steps']==f['fixed']==f['solverCalls']and f['colliders']==19636
        assert sum(p[name][0]for name in p['order'])==f['draw']and sum(p[name][1]for name in p['order'])==f['tri']
        assert p['mirrorInfo']['shadow']==[0,0] and not p['mirrorInfo']['auto']and p['mainInfo']['auto']
        assert p['mainInfo']['map']==[1536,1536] and p['mainInfo']['shadow'][0]>0
        if p['sample']:continue
        m=marks[n];a=m['mirror.start'];b=m['grade.end']
        event,=[t for t in cb if t[1]<=a[1] and b[1]<=t[1]+t[5]]
        assert event[4]>0 and all([t[6],t[3]]==ids and t[2]>0 for t in m.values())
        def elapsed(first,last):
            a,b=m[first],m[last]
            return [b[1]-a[1],b[2]-a[2]]
        def duration(eye,phase):return elapsed(eye+'.'+phase,eye+'.'+phase+'End')
        def wait(first,last):
            return sum(t[5] for t in waits if m[first][1]<=t[1] and t[1]+t[5]<=m[last][1])
        row=dict(serial=f['serial'],x=round(-p['yaw']/.005,5),draw=f['draw'],tri=f['tri'],
            callback=[event[5],event[4]],render=elapsed('mirror.start','grade.end'),wait=wait('mirror.start','grade.end'))
        for eye in ('mirror','main'):
            row[eye]={k:duration(eye,k)for k in ('matrix','select','project','sort','shadow')}
            row[eye].update(view=elapsed(eye+'.start',eye+'.end'),wait=wait(eye+'.start',eye+'.end'),
                projectWait=wait(eye+'.project',eye+'.projectEnd'),shadowWait=wait(eye+'.shadow',eye+'.shadowEnd'))
        if 'side'in p:row['side']=p['side']
        out.append(row)
    return dict(unit='us',pair=['wall','CrRendererMain thread CPU'],lost=info['lost'],source=evidence,rows=out)

from frustum import planes,intersects
def branch(nodes):
    scene=next(iter(nodes));roots={scene:scene}
    for i,a in nodes.items():
        if i==scene:continue
        roots[i]=i if a[1]==scene else roots[a[1]]
    return roots
def census(q,category):
    nodes={a[0]:a for a in q['nodes']}
    assert len(nodes)==len(q['nodes'])
    root=branch(nodes);groups={i:category(a,nodes[root[i]]) for i,a in nodes.items()}
    count=defaultdict(Counter)
    for i,a in nodes.items():
        row=count[groups[i]]
        row.update(dict(nodes=1,leaf=int(not a[4]),cast=a[6],receive=a[7],auto=a[13],instances=a[9],
             changed=int(not a[15]),skinned=int(a[21]),morph=int(a[22]),displaced=a[20]))
    frame=q['frame'];f=q['state']['f'];check_state(q['state'])
    assert frame['sample'] and frame['order']==['mirror','main','grade'] and frame['grade']==[1,2]
    assert all(not q['mirrorShadow'][k]for k in ['layers','checks','pre','listed','updates','draw'])
    assert frame['mirrorInfo']['shadow']==[0,0] and frame['mainInfo']['map']==[1536,1536]
    assert frame['target']==[768,480]
    out={}
    for lane in ('mirror','main','mainShadow'):
        v=q[lane];rows=defaultdict(Counter);ps=list(planes(v['pv']))
        def add(i,**items):rows[groups.get(i,'outside')].update(items)
        for i in v['updates']:add(i,matrix=1)
        def signed(k):return abs(k)-1
        for k in v['layers']:add(signed(k),visits=1,layerMiss=int(k<0))
        for k in v['pre']:add(signed(k),pre=1,preCull=int(k<0))
        for k in v['checks']:
            i=signed(k);a=nodes[i];b=a[14]
            test=bool(a[3]!='Sprite' and b and all(x is not None and math.isfinite(x)for x in b))
            exact=test and (intersects(b,ps)==(k>0))
            add(i,checks=1,culled=int(k<0),cross=int(test),different=int(test and not exact))
        for i in v['listed']:add(i,listed=1)
        for i,n,t in v['draw']:add(i,calls=n,tri=t)
        totals=Counter()
        for r in rows.values():totals.update(r)
        actual=[totals['calls'],totals['tri']];shadow=frame['mainInfo']['shadow']
        exp={'mirror':frame['mirror'],'main':[n-x for n,x in zip(frame['main'],shadow)],'mainShadow':shadow}[lane]
        assert actual==exp,(lane,actual,exp)
        if lane!='mainShadow':
            assert totals['listed']<=sum(frame[lane+'Info']['list'])
        out[lane]=dict(total=dict(totals),groups={k:dict(v) for k,v in sorted(rows.items())})
    assert sum(out[k]['total']['calls']for k in out)+1==f['draw']
    assert sum(out[k]['total']['tri']for k in out)+2==f['tri']
    return dict(x=q['x'],serial=f['serial'],draw=f['draw'],tri=f['tri'],world=len(nodes),
        groups={k:dict(v)for k,v in sorted(count.items())},lanes=out)

def category(a,r):
    name=r[2]
    if name=='m02.forge.recovered.closed-survey':return 'forgePool' if a[2].startswith('p0-59/') else 'forgeSource'
    if name=='m02.return-heavy-sample':return 'returnSource'
    if name.startswith('p0-59/return/'):return 'returnPool'
    if name.startswith('cc0/'):return 'scenery'
    if name=='m02.lift-field.manual':return 'meadowLift'
    if name=='m02.ridge-tide':return 'tideLift'
    if name=='m02.return.foothill.s43.turnout':return 's43'
    if name.endswith('.physical-lab'):return 'transfer'
    if name.startswith('m02.'):return 'otherM02'
    if a[17]=='valley-floor' or name.startswith('forge-exterior:'):return 'ground'
    if r[3]=='LOD':return 'lod'
    if a[3]=='Sprite':return 'sprite'
    if a[3]=='InstancedMesh':return 'instances'
    if a[10]=='BoxGeometry':return 'box'
    if a[3] in ('Bone','SkinnedMesh'):return 'skeleton'
    if a[3] in ('Mesh','Points','Line','LineSegments'):return 'otherMesh'
    return 'otherNode'
def survey(root):
    e=environment(root,'survey');begin=read(root/'begin.json')
    assert e['web']==MANIFEST and e['launcher']==BOOT
    assert begin['sort'] and not begin['autoReset'] and not begin['xr'] and begin['shadow']==2
    assert e['input']==dict(down=1,move=3,up=1,key=0,release=0)
    base=None;records=[];frames=read(root/'frames.json')
    for j,x in enumerate([0,-75,115,288]):
        q=read(root/f'sample{x}.json');raw=q['frame'];s=q['state'];m=s['f']
        if base is None:base=m['serial']-raw['serial']
        assert base==m['serial']-raw['serial']and q['x']==x
        assert frames[raw['serial']-1]==raw and s['input']['move']==j and abs(raw['yaw']+.005*x)<1e-6
        records.append(census(q,category))
    assert sum(bool(a['sample'])for a in frames)==4
    cpu=timings(root,base,frames,'production survey, census frames excluded')
    return dict(environment=e,versions=begin,world=records,cpu=cpu,actual=span(root,base+1,base+len(frames)))
def bounds(views):
    # Screening only. No visibility changes. Restrict to matching IDs,
    # geometry, transforms, materials, counts, layer and sphere snapshots.
    boxes={i:box for i,*box in views[0]['boxes']}
    first={a[0]:a for a in views[0]['nodes']};roots=branch(first)
    def identity(a):return tuple(a[:5]+a[6:15]+a[16:])
    ids=set(boxes)
    for q in views[1:]:
        ids.intersection_update(a[0]for a in q['nodes']if a[0]in ids and a[15]and identity(a)==identity(first[a[0]]))
    def clearance(b,ps):
        return min(sum(c*(b[j+3]if c>=0 else b[j])for j,c in enumerate(p[:3]))+p[3]for p in ps)
    result=[]
    for q in views:
        lanes={}
        for lane in ['mirror','main','mainShadow']:
            v=q[lane];ps=list(planes(v['pv']));rows=defaultdict(Counter)
            tested={k-1 for k in v['checks']if k>0}
            for i,d,t in v['draw']:
                if i not in ids:continue
                a=first[i];k=category(a,first[roots[i]])
                direct=i in tested and clearance(boxes[i],ps)<-1.e-6
                rows[k].update(dict(draw=d,tri=t,outer=d*direct,outerTri=t*direct,
                                     outerCast=d*direct*bool(a[6])))
            lanes[lane]={k:dict(r)for k,r in sorted(rows.items())}
        result.append(dict(x=q['x'],lanes=lanes))
    return dict(initial=len(boxes),stable=len(ids),poses=result)
def potential(views,scale=32):
    # Upper bound only. Camera-specific decisions on current spheres.
    # Rejecting these nodes can never also be counted as saved draws.
    first=views[0];nodes={a[0]:a for a in first['nodes']};root=branch(nodes)
    def identify(a):return tuple(a[:5]+a[6:15]+a[16:])
    same={i for i,a in nodes.items()if not a[4] and a[8] and a[14] and a[3]in('Mesh','InstancedMesh')and not a[21]and not a[22]}
    for q in views[1:]:
        same.intersection_update(a[0]for a in q['nodes']if a[0]in same and a[15] and identify(a)==identify(nodes[a[0]]))
    bins=defaultdict(list)
    for i in sorted(same):
        a=nodes[i];key=category(a,nodes[root[i]])
        center=tuple(math.floor(k/scale)for k in a[14][:3])
        bins[key,center].append(i)
    groups=defaultdict(list)
    for (key,center),items in bins.items():
        if len(items)<4:continue
        spheres=[nodes[i][14]for i in items]
        lo=tuple(min(b[j]-b[3]for b in spheres)-.01 for j in range(3))
        hi=tuple(max(b[j]+b[3]for b in spheres)+.01 for j in range(3))
        groups[key].append((lo,hi,items))
    def outside(lo,hi,ps):
        return any(sum(c*(hi[k]if c>=0 else lo[k])for k,c in enumerate(p[:3]))+p[3]<0 for p in ps)
    result={}
    for key,buckets in groups.items():
        refs=sum(len(b[2])for b in buckets)
        counts=[]
        for q in views:
            row={}
            for lane in ['mirror','main','mainShadow']:
                rec=q[lane];neg={-x-1 for x in rec['checks']if x<0}
                seen={abs(x)-1 for x in rec['layers']if x}
                hit={x-1 for x in rec['checks']if x>0}
                actual={i for i,d,_ in rec['draw']if d};ps=list(planes(rec['pv']))
                off=[items for lo,hi,items in buckets if outside(lo,hi,ps)]
                skipped={i for items in off for i in items};assert not (skipped & (hit|actual)),(key,lane)
                row[lane]=[len(off),len(skipped),len(skipped & seen),len(skipped & neg)]
            counts.append(row)
        result[key]=dict(buckets=len(buckets),nodes=refs,byPose=counts)
    return result
def regions(views):
    initial=views[0];base={a[0]:a for a in initial['nodes']};rs={i:[]for i,a in base.items()if a[2]=='m02.return-heavy-sample'}
    for i,a in base.items():
        if a[1]in rs:rs[a[1]].append(i)
    allids={i for v in rs.values()for i in v};areas={};owners={}
    for r,ids in rs.items():
        assert base[r][3]=='Group'and base[r][4]==len(ids)
        for i in ids:
            a=base[i];assert a[3]=='Mesh'and a[4:11]==[0,1,0,1,1,0,'BufferGeometry'] and a[13] and a[14] and a[15]
            assert a[16]=='MeshLambertMaterial'and a[18:24]==[False,1,0,False,False,True]
            assert a[12]not in owners or owners[a[12]]==r
            owners[a[12]]=r
        spheres=[base[i][14]for i in ids]
        areas[r]=[min(s[j]-s[3]for s in spheres)-.05 for j in range(3)]+[max(s[j]+s[3]for s in spheres)+.05 for j in range(3)]
    rows=[]
    for q in views:
        now={a[0]:a for a in q['nodes']};assert all(base[i]==now[i]for i in set(rs)|allids)
        pose=dict(x=q['x'])
        sh={abs(i)-1 for i in q['mainShadow']['layers']}
        for k in ['main','mirror']:
            v=q[k];ps=list(planes(v['pv']))
            ignore={r for r,b in areas.items()if any(sum(c*(b[j+3]if c>=0 else b[j])for j,c in enumerate(p[:3]))+p[3]<0 for p in ps)}
            skipped={i for r in ignore for i in rs[r]}
            vis={abs(i)-1 for i in v['layers']};tested={abs(i)-1 for i in v['checks']}
            kept={i-1 for i in v['checks']if i>0};drawn={i for i,n,t in v['draw']if n};pre={i-1 for i in v['pre']if i>0}
            assert not skipped.intersection(kept|drawn|pre)
            pose[k]=[len(ignore),len(skipped),len(skipped&vis),len(skipped&tested),len(skipped&sh)if k=='main'else 0,
                len(allids&tested),len(allids&drawn),len(allids&pre),len(allids&vis)]
        rows.append(pose)
    return dict(roots=len(rs),sizes=[len(i)for i in rs.values()],leaves=len(allids),materials=len(owners),
        fields=['outsideRoots','outsideLeaves','priorVisits','priorFrustum','shadowVisits','rootTests','drawnLeaves','preIncluded','rootVisits'],poses=rows)
def distill(root):
    q=survey(root);views=[read(root/f'sample{x}.json')for x in [0,-75,115,288]]
    b=bounds(views);tiles=potential(views)
    table=['nodes','leaf','cast','receive','auto','instances','changed','skinned','morph','displaced']
    lane=['matrix','visits','layerMiss','pre','preCull','checks','culled','cross','different','listed','calls','tri']
    upper=['draw','tri','outer','outerTri','outerCast']
    def arr(row,fields):return [row.get(f,0)for f in fields]
    def narrow(m,fields):return {k:arr(d,fields)for k,d in sorted(m.items())}
    def compressed(t):
        return dict(total=arr(t['total'],lane),groups=narrow(t['groups'],lane))
    for frame in q['world']:
        frame['groups']=narrow(frame['groups'],table)
        frame['lanes']={k:compressed(t)for k,t in frame['lanes'].items()}
    for frame in b['poses']:
        frame['lanes']={k:narrow(t,upper)for k,t in frame['lanes'].items()}
    return dict(census=dict(nodeFields=table,viewFields=lane,environment=q['environment'],
        renderer=q['versions'],records=q['world'],advance=q['actual']),
        margins=dict(boxFields=upper,box=b,spatialFields=['outsideCells','outsideMembers','previousVisits','previousRejects'],
                     spatial32=tiles,region=regions(views)),baseline=q['cpu'])
if __name__=='__main__':
    root=Path(sys.argv[1]);out=Path(sys.argv[2])
    res=distill(root)
    for key,data in res.items():dump(out/(key+'.json'),data)
