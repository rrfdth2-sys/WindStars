"""Offline replay of the archived, non-raster control evidence. No project or engine required."""
import base64,csv,gzip,hashlib,json,math,statistics,sys
from pathlib import Path
if not __debug__:raise RuntimeError('assertions required')
here=Path(__file__).resolve().parent
def load(name):return json.loads((here/name).read_bytes())
def sha(b):return hashlib.sha256(b).hexdigest()
def digest(v):return sha(json.dumps(v,ensure_ascii=False,separators=(',',':')).encode())
def rd(x):return round(x,3)
def pct(n,d):return rd((n/d-1)*100)
def stats(items):
    a=sorted(items)
    return [len(a),rd(sum(a)),rd(a[math.ceil(.50*len(a))-1]),rd(a[math.ceil(.95*len(a))-1]),rd(max(a))]
def stage(f,name,c):
    return next(item[c]for item in f['profile'] if item[0]==name)
def field(f,k):
    if k in ('cpu','ms'):return f[k]
    name,col=k.split('.')
    return stage(f,name,1 if col=='cpu' else 2)
def mem(f):return [rd(b/1048576)for b in f['surface']['memory']]
def keyset(center):
    x,z=center
    return [f'{i},{j}'for i in range(x-3,x+4)for j in range(z-3,z+4)]
def prefix(key,n,center):
    i,j=map(int,key.split(','))
    return 3*math.floor(n/3*max(.22,min(1,1.6-math.hypot(i-center[0],j-center[1])*.48)))
def state(f):
    return {k:v for k,v in f.items()if k not in ['cpu','ms','profile','surface']}
def grass(f):
    s=f['surface']
    return {**{k:v for k,v in s.items()if k not in ['memory','totals']},
        'totals':{k:{tag:x for tag,x in q.items()if tag!='stream'}for k,q in s['totals'].items()}}
def compare(a,b):
    out={}
    for k in channels:
        pairs=[(f['surface']['totals'][k],g['surface']['totals'][k])for f,g in zip(a,b) if k in f['passes']]
        out[k]=dict(present=len(pairs),equalFullOrder=sum(x['stream']==y['stream']for x,y in pairs),
                    equalGrassOrder=sum(x['grass']==y['grass']for x,y in pairs))
    return out
pins=load('inputs.json')
assert pins['archive']=='45ecc5a4fc16d823e3a4f71c67a9f10356fd06cd56e97d6656484553a489b7ef'
assert pins['source']=='34267cc88a3c14bd32276e876be7d350b503556814c215638df50d0540e6d145'
assert pins['sourceFiles']==876 and pins['verifiedInputs']==119
g=load('guards.json')
assert g['selectors']==14 and g['equalExceptFastCounter'] and g['failures']==1
assert g['bytes']==150925068 and g['seen']==3018866 and g['test']['fast']==50861
assert g['rng']=='6bc0b3c85a96cff3d9db91592103c3f1d12a0f2d4f4b990a078efa13e825a061'
assert g['rows'][2]['receipt']==g['rows'][4]['receipt']
assert g['rows'][3]['hash']==g['rows'][5]['hash']==g['rows'][6]['hash']
assert g['stock']==pins['stock']=='0bfea5e22adc5f3ae0429e7d987c87ab01e35a744fb36b76ba938ec8852dc639'
assert g['candidate']=='dd54a82a34a9672e9b0f6d391a13308207dd77b748c593d74376f10f8a97655a'
assert sha((here/'candidate.mjs').read_bytes())=='4a1e2e23834a2922152cd4ac22f43ae9ef042d5ff405219d667d8ab9c883bfa0'
manifest=load('raw.json')
names=['A1','B2','A3']
assert list(manifest)==names
data={}
channels=['shadow','mirror','main','grade']
jump=[7,19,31,34,37,40,46]
for arm,receipt in manifest.items():
    enc=b''.join((here/f'{arm}.{i}.gz.b64').read_bytes()for i in (1,2))
    raw=gzip.decompress(base64.b64decode(b''.join(enc.split()),validate=True))
    assert len(raw)==receipt['bytes'] and sha(raw)==receipt['sha256']
    d=data[arm]=json.loads(raw)
    a=data['A1'];rows=d['frames']
    assert d['files']==63 and d['release']==g['stock'] and d['node']=='v24.24.0'
    assert d['candidate']==g['candidate' if arm=='B2'else 'stock'] and d['mode']==arm
    assert d['manifest']=='574e2a40605c3647f4a923c9104b78c85f83a2d3c0a764126ae6c4fca6fe28ee'
    assert d['runner']==a['runner']=='a8b52005a38505ea4f2b00ac6728ac68d254a534f172e91d26b355892a444f6e'
    assert d['inputs']==a['inputs'] and d['shader']==a['shader'] and d['lists']==a['lists']
    assert len(rows)==receipt['callbacks']+1==55 and len(d['tiles'])==receipt['tiles']==273
    assert d['tiles']==a['tiles'] and len({tuple(t[1:5]) for t in d['tiles']})==182
    assert len(d['travel'])==7 and [x[0]for x in d['travel']]==[rows[i]['label'][3:]for i in jump]
    assert [i for i,f in enumerate(rows)if f['label'].startswith('to-')]==jump
    assert rows[0]['steps']==6 and rows[-1]['steps']==175 and rows[-1]['queries']==24803
    assert sum(x[0]=='pointer'for x in d['inputs'])==9
    assert [x[1]for x in d['inputs']if x[0]=='KeyW']==[True,False]*4
    opportunities=[];resident={}
    for i,(f,b) in enumerate(zip(rows,a['frames'])):
        s=f['surface']
        assert state(f)==state(b)and grass(f)==grass(b)
        assert f['quality']==2 and f['resolution']==1 and f['sealed']==7784 and f['bodies']==627
        assert f['vehicles']==5 and f['lifts']==2 and f['bones']==65 and f['clips']==28
        assert f['buffers']==[True,True] and f['restored']==f['steps'] and 0<f['active']<=f['sealed']
        assert 19630<=f['colliders']<=19662 and s['complete']==49
        if i:
            assert f['steps']==rows[i-1]['steps']+(4 if i in jump else 3)
            assert f['ms']>0 and f['cpu']>0
            assert len(f['profile'])==6+int('mirror'in f['passes'])
            for col,k in [(1,'cpu'),(2,'ms')]:
                assert sum(t[col]for t in f['profile'])<=f[k]+.01
        if i not in jump:assert f['grounded']
        assert f['renderer']['calls']==sum(t[0]for t in f['passes'].values())
        assert f['renderer']['triangles']==sum(t[1]for t in f['passes'].values())
        c=[math.floor(s['camera'][j]/10)for j in (0,2)]
        assert c==s['center']
        window=keyset(c)
        if s['camera'][1]<0 and len(resident)==49 and window[24]not in resident:opportunities.append(i)
        newkeys=[k for k in window if k not in resident]
        assert newkeys==s['added']==[t[1]for t in d['tiles']if t[0]==i]
        for at,key,h,n,orig,sphere in d['tiles']:
            if at!=i:continue
            assert n==orig and n>0 and n%3==0 and len(h)==64 and len(sphere)==4 and sphere[3]>0
            resident[key]=[h,n]
        resident={k:v for k,v in resident.items()if k in window}
        assert len(resident)==49 and digest(list(resident))==s['window']
        assert sum(n*28 for h,n in resident.values())==s['bytes']
        assert set(s['active']).issubset(resident)
        totals=s['totals']
        for p in channels:
            m=totals[p]
            assert not m['other'] and m['calls']<=f['passes'].get(p,[0,0])[0]
            if p in ['shadow','grade']:assert m['calls']==m['triangles']==0
            assert len(m['grass'])==len(m['stream'])==64
        # The active array is the ordered union, with mirror keys first.
        # With no mirror it is exactly the main list. Check exact draw prefixes in those cases.
        for p in ['mirror','main']:
            if p=='main' and totals['mirror']['calls']:continue
            keys=s['active'][:totals['mirror']['calls']] if p=='mirror' else s['active']
            calls=[[k,0,prefix(k,resident[k][1],c),1,resident[k][0]] for k in keys]
            assert digest(calls)==totals[p]['grass']
            assert len(keys)==totals[p]['calls'] and sum(x[2]for x in calls)==3*totals[p]['triangles']
    assert opportunities==[7,19]
    assert rows[31]['surface']['digest']==rows[34]['surface']['digest']==rows[37]['surface']['digest']
    assert [len(rows[i]['surface']['active'])for i in [7,10,19,22]]==[7,20,0,20]
    assert [len(rows[i]['surface']['added'])for i in jump+[47]]==[49,42,42,0,0,35,49,7]
    assert rows[46]['surface']['camera'][0]==0 and -1e-12<rows[47]['surface']['camera'][0]<0
    assert '3,9'in rows[46]['surface']['active'] and '3,9'not in rows[47]['surface']['active']
assert data['A1']['observer']==data['A3']['observer']!=data['B2']['observer']
a=data['A1'];base=a['frames']
windows={
 'cold':[7,19], 'firstTwoAfterCold':[8,9,20,21],
 'coldAngles':[10,11,12,22,23,24], 'belowRegular':[i for i in range(7,31)if i not in jump],
 'reusedCrossing':[34,37], 'surfaceArrivals':[31,40,46], 'edge':[47],
 'surfaceRegular':[i for i in range(1,55)if i not in jump+[47]and base[i]['layer']=='L0'],
 'allCallbacks':list(range(1,55))}
# Distinguish a first visit from a rebuilt coordinate and a still-resident tile.
# This checks only the observed ordered history. It does not enable a cache.
def lineage(a):
    prior={}
    result=[]
    for i,f in enumerate(a['frames']):
        batch=[row for row in a['tiles'] if row[0]==i]
        if not batch and i not in jump:continue
        rebuilt=rebuiltBytes=addedBytes=0
        sources=set()
        for at,key,h,n,full,sphere in batch:
            if key in prior:
                was,old=prior[key]
                assert key not in keyset(a['frames'][i-1]['surface']['center'])
                assert old==(h,n,full,sphere)
                sources.add(was)
                rebuilt+=1
                rebuiltBytes+=28*n
            prior[key]=i,(h,n,full,sphere)
            addedBytes+=28*n
        result.append([i,49-len(batch),len(batch)-rebuilt,rebuilt,sorted(sources),addedBytes,rebuiltBytes])
    assert len(prior)==182 and sum(r[3]for r in result)==91
    assert [(r[0],r[3],r[4]) for r in result if r[3]]==[(31,42,[7]),(46,42,[0]),(47,7,[0])]
    assert sum(r[6] for r in result)==50720376
    assert all(row[3]==0 for row in result if row[0] in [7,19])
    return result
history=lineage(a)
assert all(f['position'][::2]==[-144,-90] for f in [base[i]for i in [7,31,34,37]])
assert all('mirror' not in base[i]['passes']for i in range(7,31))
assert [base[i]['surface']['totals']['mirror']['calls']for i in [40,44,45]]==[18,7,18]
assert all(not base[i]['grounded'] and base[i+1]['grounded']for i in (7,19))
def row(f):
    return [f['cpu'],f['ms'],stage(f,'grass',1),stage(f,'grass',2),
            stage(f,'fixed',1),stage(f,'fixed',2),stage(f,'eco',1),stage(f,'eco',2)]
def armStats(d):
    q=d['frames']
    def mstat(indices):
        return {k:stats(field(q[i],k) for i in indices)for k in ('cpu','ms','grass.cpu','grass.ms')}
    events={x[0]:x[1:] for x in d['travel']}
    def coldPlus(i):
        marker=q[i]['label'][3:]
        return [rd(events[marker][k]+q[i]['cpu' if k==0 else 'ms']+q[i+1]['cpu' if k==0 else 'ms']) for k in range(2)]
    return dict(load1m=[d['load'][0],d['loadReady'][0],d['loadDone'][0]],maxRssMiB=rd(d['peakKiB']/1024),
        sampledMaxMiB=[max(mem(f)[j]for f in q)for j in range(4)],lastSampleMiB=mem(q[-1]),
        arrival={q[i]['label']:row(q[i])for i in jump+[47]},
        sumClickFirstSettle={q[i]['label']:coldPlus(i)for i in [7,19]},
        windows={k:mstat(indices) for k,indices in windows.items()})
aggs={arm:armStats(d)for arm,d in data.items()}
def effect(metric):
    x,y,z=[aggs[n]['windows']['cold'][metric][1]for n in names]
    return [pct(y,x),pct(y,z),pct(y,(x+z)/2)]
def unionStats(i,j):
    frames=base[i:j]
    first=set(frames[0]['surface']['active'])
    full=set(key for f in frames for key in f['surface']['active'])
    return [i,j-1,len(first),len(full),len(full-first)]
compareStreams={k+'-'+l:compare(data[k]['frames'],data[l]['frames'])for k,l in [('A1','B2'),('A3','B2'),('A1','A3')]}
def sample(i):
    f=base[i];s=f['surface'];t=s['totals']
    return [f['label'],f['steps'],s['center'],len(s['added']),s['bytes'],t['main']['calls'],t['main']['triangles'],
            t['mirror']['calls'],t['mirror']['triangles'],f['renderer']['calls'],f['renderer']['triangles']]
def writeCsv():
    w=csv.writer(sys.stdout,lineterminator='\n')
    w.writerow('arm index action layer cumulativeSteps grounded newTiles grassMain grassMirror cpu wall grassCPU grassWall fixedCPU fixedWall ecoCPU ecoWall rssMiB heapMiB externalMiB arrayBuffersMiB'.split())
    for k in names:
        for i,f in enumerate(data[k]['frames'][1:],1):
            s=f['surface']
            w.writerow([k,i,f['label'],f['layer'],f['steps'],int(f['grounded']),len(s['added']),
                        s['totals']['main']['calls'],s['totals']['mirror']['calls'],*row(f),*mem(f)])
if sys.argv[1:]==['--csv']:
    writeCsv();sys.exit(0)
assert not sys.argv[1:]
report=dict(verdict='HOLD/OFF',scope='Node CPU fixture only, no WebGL, pixel, actual device or FPS result.',
 timing='ms. Array statistics use n, sum, nearest-rank p50, nearest-rank p95, max. Birth excluded.',
 arrival='callback CPU, wall, grass CPU, wall, fixed CPU, wall, eco CPU, wall',
 sumClickFirstSettle='sum of click handler, first callback and next callback only, CPU then wall, no idle gaps',
 memory='post-callback samples in MiB, RSS, heapUsed, external, arrayBuffers (subset of external). Process maxRSS separate.',
 countSteps=[base[0]['steps'],base[-1]['steps']],fixedCallbacks=54,stepsFromCallbacks=54*3,
 transferSteps=7,simulatedAdvanceSeconds=round((base[-1]['steps']-base[0]['steps'])/60,6),
 registered=[min(f['colliders']for f in base),max(f['colliders']for f in base)],
 active=[min(f['active']for f in base),max(f['active']for f in base)],lastQueryTotal=base[-1]['queries'],
 counters='Full = ordered dispatch properties only, independent of runtime IDs. Grass = ordered tile, range, instance count and geometry hash. Pairs include birth.',
 channels=compareStreams,exactFrames=55,equalBuilds=len(a['tiles']),uniqueTileKeys=len({r[1]for r in a['tiles']}),
 checkedGeneratedBytes=sum(r[3]*28 for r in a['tiles']),
 equalTilesDigest=digest(a['tiles']),equalStateDigest=digest([state(f)for f in base]),equalGroundDigest=digest([grass(f)for f in base]),
 columns='label, steps, center, new cells, resident bytes, main grass draws/tris, mirror grass draws/tris, all draws/tris',
 views={str(i):sample(i) for i in [0,7,10,11,12,19,22,23,24,31,34,37,40,43,44,45,46,47]},
 unions='first and last frame index, initial union, total distinct cells submitted, cells added to union',
 coverage=[unionStats(i,j)for i,j in [(7,19),(19,31),(31,40),(40,46),(46,55)]],
 residency='Frame, retained from last frame, new key, rebuilt historical key, former build frames, added bytes, rebuilt bytes. All three arms match.',
 lineage=history,
 coldEligibleBeforeMask=[7,19],
 returnBoundaryX=[base[i]['surface']['camera'][0] for i in [46,47]],arms=aggs,
 coldChangeOrder='B2 vs A1 %, B2 vs A3 %, B2 vs arithmetic mean of A1/A3 %. Higher is slower.',
 coldChange={k:effect(k)for k in ['cpu','ms','grass.cpu','grass.ms']})
assert all(min(v)>0 for v in report['coldChange'].values())
assert compareStreams['A1-A3']['main']['equalFullOrder']<55
print(json.dumps(report,indent=1))
