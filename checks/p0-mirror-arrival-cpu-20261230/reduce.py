"""Reduce two isolated CPU runs. No engine import. Publish scalar timings and equality checks only."""
import csv,json,sys,math,hashlib,itertools
from pathlib import Path
assert __debug__
work,root,prior,bounds,out=[Path(p).resolve() for p in sys.argv[1:6]]
def sha(p):return hashlib.sha256(p.read_bytes()).hexdigest()
def load(p):return json.loads(p.read_bytes())
def ns(us):return round(us*1000)
def dump(p,obj):p.write_text(json.dumps(obj,indent=2,allow_nan=False)+'\n')
def source_tree():
    files=sorted((f.relative_to(root).as_posix(),f)for item in root.iterdir()if item.name!='node_modules'
        for f in ([item]if item.is_file()else item.rglob('*'))if f.is_file())
    h=hashlib.sha256()
    for k,f in files:
        assert not f.is_symlink()
        h.update(k.encode()+b'\0'+f.read_bytes()+b'\0')
    return len(files),h.hexdigest()
def window(row,cell,radius):
    x,_,z=row['cam']
    return {(math.floor(x/cell)+a,math.floor(z/cell)+b)
      for a in range(-radius,radius+1)for b in range(-radius,radius+1)}
assert sha(prior/'arrival.csv')=='c50b4cc1be9a35f9e32a2be739cbe44cbbea8533c7fb1fcd75c19e294c4f50c7'
assert sha(prior/'evidence.json')=='678c39e6ae6aa0747a34210ef7fa731c6aa83f0c982d7ceb06075853bdc8f9f6'
assert sha(bounds/'boundaries.json')=='3d89c45b57b33a99fe3662d237a9f67dfbe4e253c66b83743c2a9bdb1168fca3'
old=load(prior/'evidence.json')
oldGap=load(bounds/'boundaries.json')['workRows'][0]['workPartsUs']['untimedBeforeSubmit']
assert oldGap==1109910
with (prior/'arrival.csv').open(newline='')as f:baseline=list(itertools.islice(csv.DictReader(f),2))
tree=source_tree()
assert tree==(861,old['input']['tree'])
extra={k:sha(root/k) for k in ['src/land.ts','src/scatter-trial.ts']}
assert 'if (!tiles.has(key)) tiles.set(key, tile(a, b))'in (root/'src/nature.ts').read_text()
assert 'if (!tiles.has(k)) tiles.set(k, tile(i, j))'in (root/'src/eco.ts').read_text()
assert 'i < 1560' in (root/'src/nature.ts').read_text() and 'k < 86'in (root/'src/eco.ts').read_text()
report=dict(source=old['input']['sourceRevision'],programTree=tree[1],sourceFiles=tree[0],priorGapUs=oldGap,
    noGameEdits=True,scope='CPU host with original map confirmation. Only outer boundaries added.',
    originalMeter=True,priorArrivalOverlayApplied=False,quality=2,adaptive=False,fixedHz=60,
    freshProcesses=2,transfersPerProcess=1,callbacksAfterTransfer=2,windowCounts='derived from camera and source, no constructor counter',
    gpu='unmeasured',device=False,apk=False,trackAddedM=0,release='HOLD',optimizationApplied=False,runs={})
out.mkdir(mode=0o700)
tracks={}
locations=['1215-1230','1231','1231','1232-1243','1244','host','1245-1248','1249-1250','1251','1252','1253','1254-1265','1266-1270','1271-1274','1275-1279','1280','1281','1282-1291','1296 and 1306-1308','1309','1310','1311','1312','1313','1314','1315','1316-1324','1325','1326','1327','1328','1329','1330','1331','1332','1465','1479']
with (out/'segments.csv').open('w',newline='')as f,(out/'frames.csv').open('w',newline='')as h,(out/'clock.csv').open('w',newline='')as m:
    seq,head,cal=(csv.writer(p,lineterminator='\n')for p in (f,h,m))
    seq.writerow(['layout','i','segment','mainLines','phase','wallNs','threadNs'])
    head.writerow('layout i gapUs dtUs fixed solves step0 step1 queries updates active registered pins fallback grounded actorTag simClockTag outerWallNs outerThreadNs snapshotNs outsideSimNs outsideSimCpuNs grassNs grassCpuNs ecoNs ecoCpuNs otherNs otherCpuNs grassNew ecoNew'.split())
    cal.writerow(['layout','i','wallNs','threadNs'])
    for key in ['wide','check']:
        p=work/key
        assert (p/'attempt').is_dir() and (p/'exit').read_text().strip()=='0'
        cfg=load(p/'config.json');obs=load(p/'raw.json');s=obs['summary'];rows=tracks[key]=obs['rows']
        assert all(sha(root/name)==digest for name,digest in cfg['pins'].items()) and cfg['strippedIdentical']
        assert cfg['preparedDriver']==sha(work/'fixture/driver.ts') and cfg['bindings']==sha(p/'bindings.ts')
        assert s['cfg']['mode']=='A'and s['cfg']['body']==old['native']['body'] and s['cfg']['source']==tree[1]
        assert s['cfg']['meter']==sha(root/'src/cartography/m02-full-world-perf.local.ts')==sha(p/'src/cartography/m02-full-world-perf.local.ts')
        assert s['grounded']and s['origin']and s['dest']and s['layer']and s['capsule'] and not s['mount'] and not s['saved']
        assert not s['adaptive']and s['quality']==2 and s['step']==1/60 and s['total']==7784
        assert s['paused']==9 and s['ordinary']=='interrupted' and s['interruptedRows']==3 and len(rows)==18
        assert s['initial']==14 and s['deltaHistory']==1 and s['traceTail'][0]['owner']==rows[-1]['step1']
        assert s['confirm']['steps']==1 and s['confirm']['queries']==32 and s['confirm']['startStep']==rows[15]['step1']and s['confirm']['finishStep']==rows[16]['step0']
        names=s['labels'];assert cfg['labels']==names
        lines=locations if key=='wide' else locations[:5]+['host + retained 1245-1330']+locations[-4:]
        assert len(names)==len(lines)+1 and len(s['cal'])==257
        for j,rec in enumerate(s['cal']):cal.writerow([key,j,ns(rec[0]),ns(rec[1])])
        def quant(col):
            a=sorted(ns(r[col]) for r in s['cal'])
            return dict(p50=a[128],p95=a[244],maximum=a[-1])
        info={k:s[k]for k in ['node','three','paused','initial','ordinary','interruptedRows','deltaHistory','traceTail','origin','dest','layer','mount','capsule','total','grounded','saved']}
        info.update(originalRender=cfg['originalRender'],timedRender=cfg['timedRender'],restored=cfg['strippedIdentical'],
            preparedDriver=cfg['preparedDriver'],bindings=cfg['bindings'],sourcePins={**cfg['pins'],**extra},
            privateDigest=sha(p/'raw.json'),shortSource=sha(p/'short.ts'),marks=len(names),
            order='wall then CPU' if key=='wide'else 'CPU then wall',confirm={k:round(v,3)for k,v in s['confirm'].items()},
            start=(p/'start').read_text().strip(),end=(p/'end').read_text().strip(),
            hostLoad1m=[float(r.split()[0]) for r in (p/'load').read_text().splitlines()],
            clockNs={'wall':quant(0),'thread':quant(1)},frames={})
        report['runs'][key]=info
        for i,r in enumerate(rows):
            assert r['pins']and not r['fallback'] and r['count']==r['solves']==r['step1']-r['step0']
            assert abs(r['dt']-min(.1,r['gap']/1000))<1e-9
            if i and i!=16:assert r['step0']==rows[i-1]['step1']
            if i>=16:
                oldRow=baseline[i-16]
                for col,orig in [('count','fixed'),('solves','steps'),('step0','step0'),('step1','step1'),('queries','queries'),('updates','updates'),('active','active'),('registered','registered')]:
                    assert r[col]==int(oldRow[orig])
            assert len(r['wall'])==len(r['thread'])==len(names)
            def parts(k):
                a=[ns(t)for t in r[k]]
                assert a==sorted(a)and a[0]>0
                return {name:a[j]-a[j-1] for j,name in enumerate(names)if j}
            w,c=parts('wall'),parts('thread')
            assert sum(w.values())<=ns(r['wallUs'])+2 and sum(c.values())<=ns(r['threadUs'])+2
            for j,name in enumerate(names[1:]):seq.writerow([key,i,j+1,lines[j],name,w[name],c[name]])
            def rest(t):return sum(t[k]for k in names[3:-2]if k!='simulation')
            wall,thread=rest(w),rest(c)
            missing=wall-w['eco']-w['grass'];otherCpu=thread-c['eco']-c['grass']
            new=[]
            for cell,radius in ((10,3),(16,2)):
                win=window(r,cell,radius)
                prev=window(rows[i-1],cell,radius) if i else set()
                new.append(len(win-prev))
            tag=lambda v:hashlib.sha256(json.dumps(v,separators=(',',':')).encode()).hexdigest()[:16]
            head.writerow([key,i,round(1000*r['gap']),round(1e6*r['dt']),r['count'],r['solves'],r['step0'],r['step1'],r['queries'],r['updates'],r['active'],r['registered'],1,0,int(r['grounded']),
                tag(r['actor']),tag(r['simTime']),ns(r['wallUs']),ns(r['threadUs']),ns(r['snapshotUs']),wall,thread,w['grass'],c['grass'],w['eco'],c['eco'],missing,otherCpu,*new])
            if i in (0,15,16,17):
                info['frames'][str(i)]=dict(outsideSimNs=wall,outsideSimCpuNs=thread,simulationNs=w['simulation'],
                   preSimBridgeNs=w['meter.simBegin'],postSimBridgeNs=w['meter.simEnd'],
                   strictlyPostSimNs=wall-w['meter.simBegin']-w['meter.simEnd'],
                   includingBothOuterMeterCallsNs=wall+w['meter.begin']+w['meter.renderBegin'],
                   grassNs=w['grass'],grassCpuNs=c['grass'],ecoNs=w['eco'],ecoCpuNs=c['eco'],
                   otherNs=missing,otherCpuNs=otherCpu,grassPct=round(100*w['grass']/wall,5),ecoPct=round(100*w['eco']/wall,5),
                   combinedPct=round(100*(wall-missing)/wall,5),combinedCpuPct=round(100*(thread-otherCpu)/thread,5),
                   projectedNewCells=new,projectedLoopIterations=[new[0]*1560,new[1]*86])
a,b=tracks.values()
fields=['count','solves','queries','updates','active','registered','step0','step1','actor','simTime','grounded','pins','fallback']
assert all(x[k]==y[k]for x,y in zip(a,b)for k in fields)
assert all(window(x,size,r)==window(y,size,r)for x,y in zip(a,b)for size,r in ((10,3),(16,2)))
delta=[math.dist(x['cam'],y['cam'])for x,y in zip(a,b)]
report['matching']=dict(equalFields=fields,all18WindowsEqual=True,priorFirstTwoCountsMatched=True,
   maximumCameraDeltaM=max(delta),firstLandingDeltaM=delta[16],secondLandingDeltaM=delta[17],
   firstAccumulatorMs=[1000*x[16]['acc'] for x in [a,b]])
dump(out/'evidence.json',report)
for key,r in report['runs'].items():
    print(key,r['frames']['16'],r['clockNs'])
