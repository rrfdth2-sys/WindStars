"""Emit only asset basenames and frame-level statistics, never raw scene data."""
from pathlib import Path
from collections import Counter,defaultdict
from statistics import median
import sys,json,math,re
assert __debug__
loc=Path(sys.argv[1])
def read(k):return json.loads((loc/(k+'.json')).read_text())
data=read('owners')
sites=data['values']
life=dict(data['life'])
def stack(i):
    if i<0:return []
    a=sites[i];assert all(re.fullmatch(r'[-_A-Za-z0-9.]+\.js:\d+:\d+',s) for s in a)
    return a
def owner(e):
    if e['owner']==-1:return 'unlinked'
    m=sites[e['owner']]
    top=m['path'][0] if m['path'] else ''
    trail=m['path'][-1] if m['path'] else ''
    site=stack(m['site'])
    start=site[0] if site else ''
    if trail.startswith('p0-59/m02.forge.visual.'):return 'Forge'
    if trail.startswith('p0-59/return/'):return 'return'
    if m['material']=='valley-floor':return 'terrain'
    if start.endswith(':782:2700'):return 'batch'
    if start.endswith(':307:1275'):return 'meadow'
    if start.endswith(':782:1595'):return 'undergrowth'
    if start.endswith(':1005:1829'):return 'effects'
    if start.endswith(':714:396'):return 'spray'
    if start.endswith(':355:254'):return 'drift'
    if top.startswith('cc0/'):return 'cc0'
    if top=='wildflowers':return 'wildflowers'
    if top.startswith('m02.'):return 'M02-other'
    if top.startswith(('dev.lot.','cw-','creekwind/','facade:')):return 'settlement'
    return 'other'
frames=[];stacks={};byOwner=defaultdict(Counter);ids=defaultdict(set);seen=set();sourceSeen=set()
sizes=Counter();byAttr=defaultdict(Counter)
for i in range(11):
    d=read('row-'+str(i));s=d['state'];f=s['f']
    assert s['safe'] and f['pins'] and not f['fallback'] and f['steps']==f['solverCalls']
    assert d['draws']==f['draw'] and d['order']==['mirror','main','grade']
    assert not i or d['trusted']
    alloc=Counter();sub=Counter();calls=Counter();byView=defaultdict(Counter);copy=Counter();same=0;again=0
    for e in d['events']:
        a=owner(e);k=e['kind'];n=e['n'];view=e['pass'];idx=e['id'];l=life[idx]
        assert e['allocations']==1 and l['n']==1 and e['size']>=n+e['offset']
        if k=='new':
            assert idx not in seen and n==l['size']
            if a=='unlinked':sizes[n]+=1
        if k=='sub':
            assert a in ('return','Forge','spray','drift','effects') and e['writer']!=-1
            if a in ('return','Forge'):
                assert e['offset']==e['src'] and e['region']==[[e['offset']//4,n//4]]
                assert e['usage']==35048 and e['target']==(34962 if a=='Forge' else 34963)
                assert e['pass'] in ('main','mirror')
        seen.add(idx)
        name=a+'-'+k;calls[k]+=1;byView[view][name]+=n
        ids[name].add(idx);byOwner[name]['bytes']+=n;byOwner[name]['calls']+=1
        if l['dead']:byOwner[name]['releasedBytes']+=n
        if l['first']<0:byOwner[name]['allocatedBeforeWindowBytesOfTraffic']+=n
        if k=='new':alloc[a]+=n
        else:sub[a]+=n
        m=sites[e['owner']] if e['owner']!=-1 else {'attr':'?','site':-1}
        byAttr[name][m['attr']]+=n
        key=name+('/'+m['attr'] if k=='sub' else '')
        if key not in stacks or stacks[key]['largest']<n:
            stacks[key]=dict(largest=n,allocOrUpload=stack(e['stack']),write=stack(e['writer']),attached=stack(m['site'])[:4])
    for view,dst,src,offset,n,identical,key in d['copies']:
        assert n%64==0 and offset%64==0 and identical%64==0
        copy[view]+=n;same+=identical
        if src in sourceSeen:again+=n
        sourceSeen.add(src)
        stacks['Float32Array.set']=stack(key)
    assert sum(copy.values())==sub['Forge']
    for v in ('main','mirror'):assert copy[v]==byView[v]['Forge-sub']
    row=dict(i=i,x=d['x'],serial=f['serial'],steps=f['steps'],draw=f['draw'],tri=f['tri'],
             alloc=alloc,sub=sub,totalNew=sum(alloc.values()),totalSub=sum(sub.values()),
             calls=calls,views=byView,forgeCopy=sum(copy.values()),sameDestination=same,
             sourceAlreadyCopiedInWindow=again,deletesSoFar=d['deletes'])
    frames.append(row)
for k,count in byOwner.items():
    count['uniqueBuffers']=len(ids[k]);count['released']=sum(life[i]['dead'] for i in ids[k])
    count['distinctCapacity']=sum(life[i]['size'] for i in ids[k])
    count['allocatedBeforeWindow']=sum(life[i]['first']<0 for i in ids[k])
    count['attributes']=byAttr[k]
intervals=[r for r in read('span') if frames[0]['serial']<r[0]<=frames[-1]['serial']]
assert len(intervals)==frames[-1]['serial']-frames[0]['serial'] and all(row[1]==row[3] for row in intervals)
turns=frames[1:]
summary={key:dict(total=sum(r[key] for r in turns),median=median(r[key] for r in turns),max=max(r[key] for r in turns))
         for key in ('totalNew','totalSub','forgeCopy','sameDestination','sourceAlreadyCopiedInWindow')}
result=dict(web=read('init')['web'],size=read('init')['size'],startup=read('ready'),
            endCheck=(loc/'end.json').exists(),intervals=len(intervals),steps=sum(x[1] for x in intervals),
            wallMs=round(sum(x[2] for x in intervals),3),frames=frames,ownersIncludingIdle=byOwner,turns=summary,
            unknownNewSizes=sizes,uniqueSourceRowsCopied=len(sourceSeen),deletes=data['deletes'],stacks=stacks)
print(json.dumps(result,ensure_ascii=False,indent=1,sort_keys=True))

