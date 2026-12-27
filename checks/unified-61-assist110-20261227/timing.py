"""Recompute the serial common-step observations. No elapsed or CPU measurement is a device benchmark."""
from pathlib import Path
import csv,hashlib,json,math,statistics,sys
if not __debug__:raise RuntimeError('run with assertions')
root=Path(__file__).resolve().parent
def sha(b):return hashlib.sha256(b).hexdigest()
def j(f):return json.loads(f.read_bytes())
def save(path,obj):
    with path.open('x') as f:json.dump(obj,f,ensure_ascii=False,indent=2);f.write('\n')
versions=['108','61','join']
order=['108-a','61-a','join-a','join-b','61-b','108-b']
names=['center','walkOut','outside','walkBack','return']
bounds=[6,246,347,467,569,689]
fields=['n','indexes','offer','active','wall','cpu','agentWall','agentCpu','worldWall','worldCpu','heroWall','heroCpu','uiWall','uiCpu','checkWall','checkCpu']
def export(p):
    from audit import guard
    from join import orig,base
    cand=p/"candidate"
    ids={key:j(d/'result.json')['source'] for key,d in zip(versions,[orig,base,cand],strict=True)}
    def run(name):
        path=p/name
        x=j(path/'result.json');g=guard(path)
        assert g['source']==ids[name.split('-')[1]]
        assert g['ticks']==g['solves']==689 and g['legacy']==6 and g['windows']=={'9':689} and g['remote']==0
        assert not g['guard']['fallbacks'] and not g['revoked83'] and not g['failed85']
        assert x['trace']==sha((path/'path.local.json').read_bytes())
        assert [q['name'] for q in x['periods']]==names
        return x,{k:g[k] for k in 'ticks solves legacy windows peakActive minActive indexes rawResult rawGuard'.split()}
    info=dict(drivers=j(p/'probe-drivers.json'),sources=ids,counts={},serial=order,timing={},units='microsecond integer samples, milliseconds in summary',performance='HOLD')
    for key in versions:
        x,g=run('idle-'+key)
        assert x['instrument']
        span=[]
        for q in x['periods']:
            infoUI=q['inUI']
            assert infoUI['updateUI']['calls']==q['steps'] and infoUI['updateUI']['rebuilds']==0
            ui={k:infoUI.get(k,{}).get('calls',0) for k in ['canStand','intersectionsWithShape','intersectionWithShape','castRay','castRayAndGetNormal','castShape']}
            span.append({k:q[k] for k in 'name from to steps offers indexes explicit stepsBuilt demand why all'.split()}|{'ui':ui})
        info['counts'][key]=dict(guard=g,path=x['trace'],byStep=x['byStep'],spans=span)
    for name in order:
        key=name.split('-')[0]
        x,g=run('time-'+name)
        raw=p/('time-'+name)/'times.local.json'
        samples=j(raw)
        assert len(samples)==683 and x['byStep']==info['counts'][key]['byStep'] and x['trace']==info['counts'][key]['path'] and not x['instrument']
        dst=root/('serial-'+name+'.tsv')
        with dst.open('x') as f:
            f.write('\t'.join(fields)+'\n')
            for row in samples:
                assert len(row)==17 and all(math.isfinite(i) and i>=0 for i in row)
                assert abs(sum(row[6:16:2])-row[4])<1e-7 and abs(sum(row[7:16:2])-row[5])<1e-7
                f.write('\t'.join(map(str,row[:4]+[round(t*1000) for t in row[4:16]]))+'\n')
        scheduling={q['name']:q['scheduler']|dict(threadMs=q['ms']['threadCpu']) for q in x['periods']}
        info['timing'][name]=dict(guard=g,raw=sha(raw.read_bytes()),table=sha(dst.read_bytes()),scheduling=scheduling)
    save(root/'counters.json',info)
def stat(rows):
    med=lambda t:sorted(t)[math.ceil(.5*len(t))-1]
    p95=lambda t:sorted(t)[math.ceil(.95*len(t))-1]
    result=[]
    # Controller/player includes the Rapier step. World and character drawing are independent marks.
    for key in ['wall','cpu','uiWall','uiCpu','simCpu','heroCpu','checkCpu','agentCpu','worldCpu','simWall']:
        values=[r[key] for r in rows]
        result.append(round(med(values)/1000,3))
    result.extend(round(p95([r[key] for r in rows])/1000,3) for key in ['wall','cpu','uiCpu'])
    result.extend(round(statistics.mean([r[key] for r in rows])/1000,3) for key in ['wall','cpu','uiCpu','simCpu'])
    return result
def review(src):
    assert src['performance']=='HOLD' and src['serial']==order
    assert len(set(src['sources'].values()))==3 and src['sources']['join']==j(root/'build.json')['source']
    assert src['sources']['61']==j(root/'build.json')['baseSource']
    assert len(set(x['path'] for x in src['counts'].values()))==1
    assert src['counts']['join']['byStep']==src['counts']['61']['byStep']
    for key in ['indexes','active']:
        assert len(set(x['byStep'][key] for x in src['counts'].values()))==1
    for i,k in enumerate(names):
        for key in versions:
            q=src['counts'][key]['spans'][i]
            assert q['name']==k and q['from']==bounds[i] and q['to']==bounds[i+1] and q['steps']==q['to']-q['from']
            assert q['indexes']==[4,7,2,7,2][i]==q['explicit']+q['stepsBuilt']
            assert q['offers']==(0 if key=='108' else [240,45,0,59,120][i])
            assert q['ui']=={'canStand':0,'intersectionsWithShape':0,'intersectionWithShape':0,'castRay':42*q['steps'],'castRayAndGetNormal':2*q['steps'],'castShape':0}
            assert q['all']==src['counts']['108']['spans'][i]['all']
    report=dict(status='HOLD',units='ms',fields='wall50 cpu50 uiWall50 uiCpu50 simCpu50 heroCpu50 checkCpu50 gameCpu50 worldCpu50 simWall50 wall95 cpu95 uiCpu95 wallMean cpuMean uiCpuMean simCpuMean'.split(),
        order=order,windows={},paired={},cpu=[],waitMs=[],stealTicks=[])
    data={}
    for name in order:
        key=name.split('-')[0]
        q=src['timing'][name];path=root/('serial-'+name+'.tsv')
        assert q['table']==sha(path.read_bytes())
        rows=[{k:int(v) for k,v in z.items()} for z in csv.DictReader(path.read_text().splitlines(),delimiter='\t')]
        assert len(rows)==683
        for i,row in enumerate(rows,7):
            assert list(row)==fields and row['n']==i and min(row.values())>=0
            assert abs(sum(row[k] for k in fields[6::2])-row['wall'])<=3
            assert abs(sum(row[k] for k in fields[7::2])-row['cpu'])<=3
            row['simCpu']=row['agentCpu']+row['worldCpu']
            row['simWall']=row['agentWall']+row['worldWall']
        for field,label in [('indexes','indexes'),('offer','offers'),('active','active')]:
            digest=sha(json.dumps([q[field] for q in rows],separators=(',',':')).encode())
            assert digest==src['counts'][key]['byStep'][label]
        for i,z in enumerate(names):
            sched=q['scheduling'][z]
            report['cpu'].append(sched['cpu']);report['waitMs'].append(round(sched['waitMs'],2));report['stealTicks'].append(sched['steal'])
            assert 0<=sched['steal']<=sched['ticks'] and sched['waitMs']>=0 and sched['slices']>=0
            part=rows[bounds[i]-6:bounds[i+1]-6]
            assert abs(sched['runningMs']-sched['threadMs'])<max(12,sched['threadMs']*.02)
            assert sum(t['cpu'] for t in part)/1000<sched['threadMs']+1
        data[name]=rows
    assert len(set(report['cpu']))==1
    report['cpu']=report['cpu'][0]
    for part,start,stop in [*zip(names,bounds,bounds[1:]),('all',6,689),('centerAfter60',66,246)]:
        take={name:rows[start-6:stop-6] for name,rows in data.items()}
        report['windows'][part]={name:stat(rows) for name,rows in take.items()}
        # Always pair samples by run and physical step, never by sorted rank.
        pair={}
        for trial in ['a','b']:
            for a,b in [('61','108'),('join','108'),('join','61')]:
                x,y=take[a+'-'+trial],take[b+'-'+trial]
                vals=[]
                for col in ['wall','cpu','uiCpu','simCpu','heroCpu','checkCpu']:
                    delta=[i[col]-k[col] for i,k in zip(x,y,strict=True)]
                    vals.append(round(statistics.median(delta)/1000,3))
                pair[a+'-'+b+'-'+trial]=vals
        report['paired'][part]=pair
    # UI thread accounting often lands on scheduler quanta. Prefer totals over
    # individual thread samples for such short phases. Report every host window.
    report['accounting']={}
    for name,rows in data.items():
        times=src['timing'][name]['scheduling']
        ledger={}
        for part,start,stop in [*zip(names,bounds,bounds[1:]),('all',6,689)]:
            sub=rows[start-6:stop-6]
            selected=[times[part]] if part!='all' else list(times.values())
            slices=sum(s['ticks'] for s in selected)
            waits=sum(s['waitMs'] for s in selected)
            steal=sum(s['steal'] for s in selected)
            assert slices>0
            ledger[part]=dict(n=len(sub),waitMs=round(waits,2),stealPercent=round(100*steal/slices,2),
                uiZero=sum(r['uiCpu']==0 for r in sub),
                meanMs=[round(statistics.mean(r[k] for r in sub)/1000,4) for k in ('wall','cpu','simWall','simCpu','heroWall','heroCpu','uiWall','uiCpu','checkWall','checkCpu')])
        report['accounting'][name]=ledger
    report['meanFields']='wall cpu simWall simCpu heroWall heroCpu uiWall uiCpu checkWall checkCpu'.split()
    report['pairedFields']=['wall','cpu','uiCpu','simCpu','heroCpu','checkCpu']
    return report
if __name__=='__main__':
    if len(sys.argv)>1:export(Path(sys.argv[1]))
    report=review(j(root/'counters.json'))
    if len(sys.argv)>1:save(root/'timing.json',report)
    else:assert report==j(root/'timing.json')
    for k in ('center','outside','return','all'):print(k,report['windows'][k],report['paired'][k])
