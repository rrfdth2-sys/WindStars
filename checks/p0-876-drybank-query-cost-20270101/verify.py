"""Reconcile the historical Web counters and native, nested CPU observations offline."""
from pathlib import Path
import base64,csv,gzip,hashlib,io,json,math,statistics,sys
from collections import defaultdict
if not __debug__:raise RuntimeError('assertions required')
here=Path(__file__).resolve().parent
def read(name):return json.loads((here/(name+'.json')).read_bytes())
def ms(n):return round(n/1e6,3)
def pct(n,d):return round(100*n/d,3)
def quant(a):return [ms(sorted(a)[math.ceil(len(a)*q)-1]) for q in (.5,.95,1)]
raw=read('raw')
parts=[(here/name).read_bytes() for name in raw['parts']]
assert [len(b)for b in parts]==list(raw['parts'].values())
data=gzip.decompress(base64.b64decode(b''.join(parts)))
assert hashlib.sha256(data).hexdigest()==raw['sha256'] and len(data)==raw['bytes']
d=json.loads(data)
fs=d['frames']
u=read('upstream')
assert d['release']=='0bfea5e22adc5f3ae0429e7d987c87ab01e35a744fb36b76ba938ec8852dc639'
assert d['manifest']==u['stockWeb']
assert d['inputs']==[['settings',6],['close',6],['Space',True,66],['Space',False,66],['KeyR',True,192],['KeyR',False,192],
        ['KeyR',True,240],['KeyR',False,240],['KeyW',True,336],['KeyW',False,372]]
assert d['mode']=='cost' and len(d['sites'])==84 and set(d['loaded'])==set(d['table'])
assert [f['steps'] for f in fs]==list(range(6,391,6))
w={r[0]:dict(zip(u['columns'],r))for r in u['frames']}
f={r['steps']:r for r in fs}
assert list(w)==list(range(36,391,6))
for x in fs:
    assert x['bars']==[True,True,False] and x['buffers']==[True,True]
    assert x['counts'][0]==x['steps']==x['restored'] and x['counts'][13:16]==[0]*3
    assert x['counts'][3]==x['counts'][19]==x['counts'][20]
    assert [x[k]for k in 'layer quality resolution sealed active vehicles lifts bodies bones clips'.split()]==['L0',2,1,7784,106,5,2,627,65,28]
    assert x['colliders'] in (19630,19636)
    assert list(map(sum,zip(*x['passes'].values())))==[x['renderer']['calls'],x['renderer']['triangles']]
assert f[66]['grounded'] and f[72]['anim']=='jump' and f[150]['grounded']
assert f[240]['fly'] and f[246]['glide'] and f[306]['grounded']
assert f[372]['anim']=='run' and f[390]['grounded'] and f[390]['anim']=='idle'
def counts(a,b):
    def wc(k):return w[b][k]-w[a][k]
    def nc(k):return f[b]['counts'][k]-f[a]['counts'][k]
    assert wc('controllers')==nc(0)==b-a
    assert wc('fullIndexes')==wc('periodic')+wc('explicit')
    assert nc(1)==nc(7)+nc(4)
    assert nc(5)==nc(7)==wc('periodic')==wc('stepBuilds')
    assert nc(6)+nc(5)==b-a and wc('deferred')+wc('stepBuilds')==b-a
    return ([wc(k)for k in ('queries','localReads','periodic','demand')]+[wc('explicit')-wc('demand'),wc('fullIndexes')],
            [f[b]['queries']-f[a]['queries'],nc(2),nc(7),nc(3),nc(4)-nc(3),nc(1)])
def sites(rows):
    s=defaultdict(lambda:[0]*13)
    for n,t,b,events in rows:
        assert n==sum(b)+sum(sum(e[9:])for e in events)
        assert min(b)>=0 and all(len(e)==13 and min(e)>=0 and e[2]==e[3]+e[4] for e in events)
        for e in events:
            k=s[e[0]]
            k[1]|=e[1]
            for j in range(2,len(e)):k[j]+=e[j]
    return s
def add(s,k):return sum(e[k]for e in s.values())
def net(s):return sum(sum(e[9:])for e in s.values())
def group(rows,ns):
    out={}
    for sid,e in sorted(sites(rows).items()):
        t=sum(e[9:])
        out[str(sid)]=e[1:7]+[ms(e[7]),e[8]]+list(map(ms,e[9:]))+[ms(t),pct(t,ns),round(t/e[2]/1000,2)]
    return out
head='start end action webQ webReads webPeriodic webDemand webOther webFull nativeQ nativeReads nativePeriodic nativeDemand nativeOther nativeFull fixedQ outsideQ ctrl fixedCpuMs fixedWallMs outsideCpuMs fixedCallsMs outsideCallsMs rawSolveMs guardMs fullPathMs fixed77Ms fixed59Ms fixed48Ms fixed82Ms'.split()
csvout=io.StringIO()
writer=csv.writer(csvout,lineterminator='\n')
writer.writerow(head)
rebuilds=[]
def subtotal(rows,k):return sum(r[2][k]for r in rows)
for end in range(42,391,6):
    x=f[end]
    ws,ns=counts(end-6,end)
    rows=x['tick']['rows']
    assert len(rows)==7 and sum(r[0] for r in rows)==x['tick']['ns']
    fixed=sites(rows[1:])
    outside=sites(rows[:1])
    s=sites(rows)
    assert [add(s,i)for i in (3,5,6,4)]==[ns[0],ns[1],ns[3],6]
    assert add(outside,4)==0 and not any(rows[0][2][10:15])
    assert set(fixed)<=set((4,48,59,77,81,82)) and set(outside)<=set((5,7,27,48))
    assert [fixed[i][2]for i in (4,48,59,77)]==[6,180,48,474]
    assert fixed[81][2]==4*fixed[82][2] and fixed[82][6]==ns[3]
    assert sum(bool(r[2][13])for r in rows)==ns[-1]
    for i,(n,t,b,events) in enumerate(rows[1:],1):
        perStep={e[0]:e for e in events}
        ordered=[4,48,59,77,81,82]
        calls=[perStep[k][2]if k in perStep else 0 for k in ordered]
        assert calls in ([1,30,8,79,4,1],[1,30,8,79,0,0])
        assert [perStep[k][8]if k in perStep else 0 for k in ordered]==[0,30,0,4,calls[4],0]
        if b[13]:
            k='demand' if b[10] else 'other' if b[11] else 'periodic'
            assert b[12] and b[14] and not (b[10] and b[11])
            if k=='demand':assert [e[0] for e in events if e[6]]==[82] and sum(e[7]for e in events)==sum(b[10:15])
            rebuilds.append([end-6+i,k,ms(sum(b[10:15])),ms(b[13]),ms(n)])
    writer.writerow([end-6,end,x['label'],*ws,*ns,add(fixed,3),add(outside,3),add(s,4),
        ms(sum(r[0]for r in rows[1:])),ms(sum(r[1]for r in rows[1:])),ms(rows[0][0]),ms(net(fixed)),ms(net(outside)),
        ms(subtotal(rows,8)),ms(subtotal(rows,6)),ms(sum(subtotal(rows,i)for i in range(10,15))),
        *(ms(sum(fixed[k][9:]))for k in (77,59,48,82))])
def window(a,b,details=False):
    batches=[f[n]['tick']['rows'] for n in range(a+6,b+1,6)]
    rows=[r for group in batches for r in group[1:]]
    out=[group[0]for group in batches]
    fixed,post=sites(rows),sites(out)
    cpu=sum(r[0]for r in rows)
    other=sum(r[0]for r in out)
    def share(t):return [ms(t),pct(t,cpu)]
    stages=[subtotal(rows,i)for i in range(len(d['stages']))]
    assert sum(stages)+net(fixed)==cpu
    ws,ns=counts(a,b)
    builds=[r for r in rebuilds if a<r[0]<=b]
    assert [sum(r[1]==k for r in builds)for k in ('periodic','demand','other')]==ns[2:5]
    res=dict(web=ws,native=ns,fixedScene=add(fixed,3),controller=add(fixed,4),outsideScene=add(post,3),
       fixedCpuMs=ms(cpu),fixedWallMs=ms(sum(r[1]for r in rows)),outsideCpuMs=ms(other),
       cpu=quant([r[0]for r in rows]),wall=quant([r[1]for r in rows]),
       fixedSites=share(net(fixed)),fullPath=share(sum(stages[10:15])),demandWithinFull=share(add(fixed,7)),
       outsideSitesMs=ms(net(post)),guardClosures=f[b]['counts'][11]-f[a]['counts'][11],
       guardPlans=f[b]['counts'][9]-f[a]['counts'][9],guardCovered=f[b]['counts'][10]-f[a]['counts'][10])
    if details:
        res.update(stages={name:share(n) for name,n in zip(d['stages'],stages)},fixed=group(rows,cpu),outside=group(out,other))
    return res
assert counts(192,306)[0]==[14349,14208,2,1,0,3]
assert counts(336,390)[0]==[7173,7075,0,8,0,8]
assert counts(36,390)==([45649,45219,4,10,0,14],[45641,45192,4,10,1,15])
ranges=[(36,390),(192,306),(336,390),(36,66),(66,150),(150,192),(192,240),(240,306),(306,336)]
windows={str(a)+'-'+str(b):window(a,b,i<3) for i,(a,b) in enumerate(ranges)}
# Distinct, untimed identity trial and independently timed owner trial.
p=read('paths')
s43={}
for label,prev in [('stationary','settle'),('firstPower','stationary')]:
    hits=[r for r in p['hits']if r[0]==label]
    assert sum(r[-1]for r in hits if r[1]!=4)==p['frames'][label]['queries']-p['frames'][prev]['queries']
    assert sum(r[-1]for r in hits if r[1]==4)==6
    live=[r for r in hits if r[1]==48]
    assert all(r[5:8]==['dock',True,True] for r in live)
    assert all(r[8:10]==[0,'brake'] for r in live if r[2]=='rail')
    split={r[2]+'.'+r[3].split('.')[-1]:r[-1]for r in live}
    assert [split['rail.west'],split['rail.east'],split['plan.switch']]==[36,36,108]
    s43[label]=split
o=read('owners')
assert len(o['frames'])==18 and len(o['rows'])==72
for x in o['frames']:
    a=f[x[0]]
    assert x==[a['steps'],a['layer'],a['anim'],a['grounded'],a['queries'],a['counts'][9],a['counts'][10],a['counts'][3],
       a['position'],a['active'],a['colliders'],a['renderer']]
for i,r in enumerate(o['rows'],37):
    assert r[::2]==[1,1,1,1,5,2,r[12],1,1,1,0,0,0,0,1,0,0,0,0,2] and r[12] in (0,1)
    assert r[1]>=r[3]>=sum(r[k]for k in (5,7,9,11,13))
    assert r[5]>=sum(r[k]for k in (15,17,19)) and r[9]>=r[29] and r[19]>=r[39]
def owner(rows,base):
    ns=sum(r[1]for r in rows)
    result={}
    for name,k in list(zip(o['groups'],range(0,20,2)))+[('nestedVehicleS43',28),('nestedService2S43',38)]:
        t=sum(r[k+1]for r in rows)
        result[name]=[sum(r[k]for r in rows),ms(t),pct(t,ns)]
    peak=max((r[13],i) for i,r in enumerate(rows,base+1))
    result['peakPlanMsAtStep']=[ms(peak[0]),peak[1]]
    return result
owners={name:owner(o['rows'][a-36:b-36],a) for name,a,b in [('all',36,108),('stationary',36,66),('jumpStart',66,108)]}
assert owners['all']['framePlan'][0]==f[108]['counts'][9]-f[36]['counts'][9]==21
assert owners['all']['nestedService2S43'][0]==144
assert owners['all']['nestedVehicleS43'][0]==72
different=[n for n in w if n>36 and counts(n-6,n)[0]!=counts(n-6,n)[1]]
anim=[n for n in w if w[n]['anim']!=f[n]['anim']]
ground=[n for n in w if w[n]['grounded']!=f[n]['grounded']]
assert different==[306,312,348,354,378] and anim==[324] and not ground
main=windows['36-390']
per=statistics.median(d['overheadNs'])
allCalls=main['fixedScene']+main['controller']
assert allCalls==42577
summary=dict(rawSHA256=raw['sha256'],stockWeb=d['manifest'],node=d['node'],peakKiB=d['peakKiB'],loadAvg=d['load'],
    boundaries='(start,end], six 1/60 steps per callback; Web is a different start, no historical CPU times',
    countFields='queries localReads periodic demand otherExplicit full'.split(),
    distribution='nearest rank P50 P95 max, ms per fixed step',share='[thread ms, percent of fixed step total], outside relative to outside total',
    sites='phase calls scene controller localReads demand demandInclusiveMs nonNull outerMs reachMs localMs rawMs netMs netPercent meanUs'.split(),
    differences=dict(counterEnd=different,animEnd=anim,groundEnd=ground),windows=windows,
    indexFields='step trigger fullPathMs rawUpdateMs stepCpuMs'.split(),fullUpdates=rebuilds,
    auxiliary=dict(identity=s43,ownerHeader='[calls,inclusive thread ms,percent of separate step total]',owner=owners),
    observer=dict(clock=read('clock'),emptyNs=d['overheadNs'],emptyMedianNs=round(per,3),
        fixedTraceScaleMs=ms(per*allCalls),comment='Not subtracted. Scale only. Excludes JIT and secondary effects.'))
# Tail composition is descriptive only. No assumptions about causality or Web/device times.
def tail(a,b):
    ranked=[]
    for end in range(a+6,b+1,6):
        for i,r in enumerate(f[end]['tick']['rows'][1:],1):
            ns,wall,t,e=r
            allSites=sites([r])
            split=[t[8],t[7],t[6],t[5],t[9],sum(t[10:15]),t[1],t[2],net(allSites)]
            split.append(ns-sum(split))
            assert min(split)>=0
            ranked.append((ns,wall,end-6+i,split))
    n=len(ranked)
    sample=sorted(ranked,reverse=True)[:math.ceil(n*.05)]
    def comp(rows):
        ns=sum(r[0]for r in rows)
        return [pct(sum(r[3][i]for r in rows),ns) for i in range(10)]
    def describe(r):
        return [r[2],ms(r[0]),ms(r[1])]+[ms(v)for v in r[3]]
    return dict(n=len(sample),topCPUsteps=[r[2]for r in sample],topPct=comp(sample),
        fullInTop=sum(r[3][5]>0 for r in sample),demandInTop=sum(r[3][5]>0 and any(x[0]==r[2] and x[1]=='demand'for x in rebuilds)for r in sample),
        allPct=comp(ranked),maxCPU=describe(sample[0]),maxWall=describe(max(ranked,key=lambda r:r[1])))
combined=sites([r for x in fs[6:]for r in x['tick']['rows'][1:]])
summary['fixedCostByScope']={k:ms(add(combined,i))for i,k in enumerate(('outer','sealed','local','raw'),9)}
summary['constantQueriesPerStep']={'48':30,'59':8,'77':79}
summary['conditionalSteps']={'81and82':combined[82][2],'neither':354-combined[82][2]}
summary['counterConsistency']={
    'measuredCallbacks':len(fs[6:]),'instrumentedExits':sum(x['tick']['eventCount']for x in fs[6:]),
    'localComponents':['fixedScene','outsideScene','controller','noGuardRead'],
    'stationaryAndMotion':{}}
for a,b in ranges[:3]:
    fixed=sites([r for j in range(a+6,b+1,6)for r in f[j]['tick']['rows'][1:]])
    outside=sites([f[j]['tick']['rows'][0] for j in range(a+6,b+1,6)])
    nr=counts(a,b)[1]
    components=[add(fixed,5)-fixed[4][5],add(outside,5),fixed[4][5],nr[0]+b-a-nr[1]]
    assert sum(components[:3])==nr[1]
    summary['counterConsistency']['stationaryAndMotion'][str(a)+'-'+str(b)]=components
summary['tail']=dict(categories='solve regionMask guard sweep advance full railOther actorOther callsNet other'.split(),peaks='step threadMs wallMs then category threadMs',
    sample='largest ceil(N*.05) steps by thread CPU, included in totals',windows={str(a)+'-'+str(b):tail(a,b)for a,b in ranges[:3]})
if sys.argv[1:]==['--csv']:sys.stdout.write(csvout.getvalue())
elif not sys.argv[1:]:print(json.dumps(summary,indent=1))
else:raise SystemExit('usage: python3 -B verify.py [--csv]')
