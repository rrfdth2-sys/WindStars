"""Recompute CPU, wall, visibility and control evidence. No browser or private inputs required."""
from pathlib import Path
import base64,csv,gzip,hashlib,json,math,statistics,sys
assert __debug__
root=Path(__file__).resolve().parent
sha=lambda b:hashlib.sha256(b).hexdigest()
read=lambda k:json.loads((root/k).read_text(encoding='utf8'))
canon=lambda x:json.dumps(x,sort_keys=True,separators=(',',':'),ensure_ascii=False).encode()
pins=read('inputs.json')
assert pins['checked']==119 and pins['web']==101 and pins['runtime']==17
assert pins['zipSha256']=='45ecc5a4fc16d823e3a4f71c67a9f10356fd06cd56e97d6656484553a489b7ef'
assert pins['tableSHA256']=='b07ef20039335b6ed27a81b039ad507a779ad406532a5fc3d8be8418845b2790'
assert sha((root/'axis.mjs').read_bytes())=='a6d13980f75a395a162fa4b7579d7dff1b298b185eff8c9ee7429ef172ee0c5b'
names=['initial','A1','B2','A3']
data={}
entries=read('raw.json')
assert list(entries)==names+['paired']
for k,v in entries.items():
    raw=gzip.decompress(base64.b64decode(b''.join((root/(k+'.gz.b64')).read_bytes().split()),validate=True))
    assert len(raw)==v['bytes'] and sha(raw)==v['sha256']
    d=data[k]=json.loads(raw)
    assert len(d['frames'])==v['frames'] and d['files']==63 and d['node']=='v24.24.0'
    assert d['manifest']=='574e2a40605c3647f4a923c9104b78c85f83a2d3c0a764126ae6c4fca6fe28ee'
    assert d['release']=='0bfea5e22adc5f3ae0429e7d987c87ab01e35a744fb36b76ba938ec8852dc639'
    for f in d['frames']:
        assert f['quality']==2 and f['resolution']==1 and f['bodies']==627 and f['sealed']==7784
        assert f['buffers']==[True,True] and f['lifts']==2 and f['vehicles']==5
        assert f['bones']==65 and f['clips']==28 and f['steps']==f['restored']
        assert [sum(x)for x in zip(*f['passes'].values())]==[f['renderer']['calls'],f['renderer']['triangles']]
        assert ('mirror' in f['passes'])==(f['layer']=='L0')
        assert {'main','grade','shadow'}<=f['passes'].keys()
g=read('guards.json')
assert g['defaultOff'] and g['restored'] and len(g['cases'])==29
assert g['pairs']==sum(c['objects']for c in g['cases'])==1928
assert g['source']=='95998ba931b5eeeb8eb393d47f3ed414cd408f21d78d30cf77d6551aaeeb94aa'
assert len(set(v['name']for v in g['cases']))==29
assert g['cases'][0]['fast']==64 and g['cases'][-1]['fast']==0
base=data['A1'];scopes={'groups':35,'total':6947,'matches':6944,'origin':6944}
ignored={'ms','cpu','profile','sample','counts','commands'}
def state(d):
    return [{k:x for k,x in f.items() if k not in ignored}for f in d['frames']]
obs=state(base)
labels=['birth']+['surface-warm']*4+['surface-idle']*8+['surface-walk']*8+['surface-stop']*6+['travel']+['cave-warm']*4+['cave-idle']*8+['cave-walk']*8+['cave-stop']*6
assert [f['label']for f in obs]==labels
assert [obs[i]['queries']for i in (0,26,53)]==[782,11988,23657]
assert [obs[i]['colliders']for i in (0,1,28)]==[19630,19636,19662]
assert all(f['layer']==('L0' if i<=26 else 'L-1')for i,f in enumerate(obs))
assert [v['total']for v in base['scene']]==[14786,14786]
assert [f['steps']for f in obs]==list(range(6,85,3))+list(range(88,167,3))
assert [i for i,f in enumerate(obs) if not f['grounded']]==[27]
assert [(v['anim'],v['steps'])for i,v in enumerate(obs)if not i or v['anim']!=obs[i-1]['anim']]==[
 ('idle',6),('start',45),('run',54),('brake',69),('idle',81),('air',88),('idle',91),('start',127),('run',136),('brake',151),('idle',163)]
assert base['inputs']==[['settings',6],['close',6],['KeyW',True,42],['KeyW',False,66],['map',84],
 ['layer','L-1'],['windstars.base.strata.crystal',84],['KeyW',True,124],['KeyW',False,148]]
for k in names:
    d=data[k]
    assert d['mode']==('profile'if k=='initial'else k[0])
    assert d['observer']==base['observer'] and d['lists']==base['lists']
    assert d['inputs']==base['inputs'] and state(d)==obs and d['scene']==base['scene']
    for f in d['frames'][1:]:
        p=f['profile']
        assert len(set(i for i,_,_ in p))==len(p)
        assert abs(sum(s[1]for s in p)-f['cpu'])<0.001 and abs(sum(s[2] for s in p)-f['ms'])<0.03
    if k=='initial':continue
    assert d['runner']==base['runner']=='89992099c86b07e6a43dc95a53a972e1b7e93d52803b7ea2db7656d3d8f429d8' and d['install']=={'scope':scopes,'enabled':k=='B2'}
    assert d['withdraw']==d['frames'][-1]['sample']
    views=0
    for i,f in enumerate(d['frames']):
        if i and k=='B2':views+=1+int('mirror'in f['passes'])
        assert f['counts']=={'groups':35,'calls':35*views,'fast':6944*views,'slow':3*views,'parentSlow':0}
        assert len(f['commands'])==64
        if 'sample' in f:
            assert f['sample']['eligible']==scopes and f['sample']['selected']==base['frames'][i]['sample']['selected']
    assert d['applied']==d['frames'][-1]['counts']
    assert sum('sample'in f for f in d['frames'])==10
def cross(a,b):
    pairs=list(zip(data[a]['frames'],data[b]['frames']))
    return {'frames':len(pairs),'stateMatches':sum(x==y for x,y in zip(state(data[a]),state(data[b]))),
            'commandsEqual':sum(x['commands']==y['commands']for x,y in pairs),
            'beforeInstallEqual':pairs[0][0]['commands']==pairs[0][1]['commands'],
            **{k+'MatrixSnapshotsEqual':sum(x['sample'][k]==y['sample'][k]for x,y in pairs if 'sample'in x)
              for k in ('all','selected')}}
def f3(x):return round(x,3)
def stats(seq):
    x=list(seq)
    return dict(sum=f3(sum(x)),mean=f3(statistics.mean(x)),p50=f3(statistics.median(x)),p95=f3(sorted(x)[math.ceil(len(x)*.95)-1]),max=f3(max(x)))
def regular(f):return f['label'].split('-')[-1] in ('idle','walk','stop')
def measure(f):
    cpu={i:c for i,c,w in f['profile']}
    elapsed={i:w for i,c,w in f['profile']}
    def part(table,*ids):return f3(sum(table.get(k,0)for k in ids))
    return {'cpu':f['cpu'],'wall':f['ms'],'fixed':cpu['fixed'],'matrix':part(cpu,'main-matrix','mirror-matrix'),
       'matrixWall':part(elapsed,'main-matrix','mirror-matrix'),'projection':part(cpu,'main-project','mirror-project'),
       'shadow':part(cpu,'main-shadow','mirror-shadow'),'sort':part(cpu,'main-sort','mirror-sort'),
       'grass':cpu['grass'],'radar':cpu['radar'],'railView':cpu['rail-view'],'avatar':cpu['avatar'],
       'hud':part(cpu,'way-hud','hud'),'remaining':f3(f['cpu']-cpu['fixed']-cpu['grass']-part(cpu,'main-matrix','mirror-matrix'))}
def sample(k,zone):
    return [f for f in data[k]['frames'] if regular(f) and (zone=='both' or f['label'].startswith(zone))]
def summary(k,zone):
    s=sample(k,zone);entries=[measure(f)for f in s]
    assert len(s)==(44 if zone=='both' else 22)
    return {t:stats(row[t]for row in entries)for t in entries[0]}
def bounds(x):return [min(x),max(x)]
def visual(zone):
    s=sample('A1',zone);p={}
    for layer in s[0]['passes']:
        p[layer]=[bounds(y)for y in zip(*[f['passes'][layer]for f in s])]
    return dict(draws=bounds([f['renderer']['calls']for f in s]),triangles=bounds([f['renderer']['triangles']for f in s]),
                passes=p,active=bounds([f['active'] for f in s]),registered=bounds([f['colliders']for f in s]),
                meters=f3(math.dist(s[7]['position'],s[-1]['position'])),
                horizontalMeters=f3(math.dist(s[7]['position'][::2],s[-1]['position'][::2])))
def windows(k):
    left=data[k]['frames'][1:]
    return {name:{field:stats(f[field]for f in cut)for field in ('cpu','ms')}for name,cut in [
       ('warm',[f for f in left if 'warm' in f['label']]),('travel',[f for f in left if f['label']=='travel']),('all',left)]}
def compare(zone):
    a,b,c=[list(map(measure,sample(k,zone)))for k in names[1:]]
    out={}
    for field in ['cpu','wall','matrix','matrixWall','fixed','grass','remaining']:
        x,y,z=[[v[field]for v in values]for values in (a,b,c)]
        avg=[(i+j)/2 for i,j in zip(x,z)]
        pct=lambda ref:f3(100*(sum(y)/sum(ref)-1))if sum(ref)>0 else None
        out[field]={'vsAmeanPct':pct(avg),'vsA1Pct':pct(x),
           'vsA3Pct':pct(z),'fasterThanBoth':sum(j<min(i,k)for i,j,k in zip(x,y,z)),
           'fasterThanMean':sum(j<i for j,i in zip(y,avg)),'slowerThanBoth':sum(j>max(i,k)for i,j,k in zip(x,y,z))}
    return out
def pairs():
    e=data['paired']['pairs'];assert [x['steps']for x in data['paired']['frames']]==[6,9,12,15,18,22,25,28,31,34]
    assert e['selection']==scopes and e['checkedObjects']==7138
    n=e['repetitions'];assert n==12 and len(e['views'])==6
    result=[]
    for i,v in enumerate(e['views']):
        b=v['blocks']
        assert ''.join(x['arm']for x in b)==('BAAB' if i%2 else 'ABBA')
        for x in b:
            assert x['state']==v['baseline'] and x['order']==v['order']
            assert x['fast']==(6944*n if x['arm']=='B'else 0)
            assert x['slow']==(3*n if x['arm']=='B'else 0)
        record={k:v[k]for k in ('label','which')}
        for u in ('opaque','transparent','transmissive'):
            record[u]=[v['order'][u]['n'],v['order'][u]['hits']]
        for field,scale in [('cpuUs',1e3),('wallNs',1e6)]:
            record[{'cpuUs':'cpuMs','wallNs':'wallMs'}[field]]=[f3(statistics.mean(x[field]for x in b if x['arm']==k)/n/scale)for k in 'AB']
        result.append(record)
    out={'views':result,'sameWorldBlocks':sum(len(v['blocks'])for v in e['views']),'entriesCompared':sum(4*sum(v[k][0]for k in ('opaque','transparent','transmissive'))for v in result)}
    for field,scale in [('cpuUs',1e3),('wallNs',1e6)]:
        a,b=[[x[field]/n/scale for v in e['views']for x in v['blocks']if x['arm']==k]for k in 'AB']
        fkey={'cpuUs':'cpuMs','wallNs':'wallMs'}[field]
        out[fkey]={'perTraversalMsA':stats(a),'perTraversalMsB':stats(b),'sumDeltaPct':f3(100*(sum(b)/sum(a)-1)),
                    'fasterViews':sum(x[fkey][1]<x[fkey][0] for x in result)}
    return out
zones=['surface','cave','both']
result=dict(stateSHA256=sha(canon(obs)),guardCases=len(g['cases']),guardObjects=g['pairs'],
    counters=data['B2']['applied'],scope=scopes,scene=base['scene'],
    visual={k:visual(k)for k in zones[:2]},
    observations={k:{p:data[k][p]for p in ('peakKiB','memory','loadReady','loadDone')}for k in names},
    equality={a+'-'+b:cross(a,b)for a,b in [('A1','B2'),('A3','B2'),('A1','A3')]},
    regular={z:{k:summary(k,z) for k in names} for z in zones},diff={z:compare(z)for z in zones},
    otherWindows={k:windows(k)for k in names},paired=pairs())
assert result['equality']['A1-A3']['commandsEqual']==0
assert result['equality']['A1-A3']['allMatrixSnapshotsEqual']==0
assert result['paired']['entriesCompared']==45392
assert result['stateSHA256']=='1d478cd35a8b0d8d4012fc8459cb57c64b88f970836e220ab148e712cfa9eb2d'
def attribution(zone):
    a,b,c=[result['regular'][zone][k]for k in names[1:]]
    delta=lambda key:(a[key]['sum']+c[key]['sum'])/2-b[key]['sum']
    pct=lambda key:f3(100*(b[key]['p95']/c[key]['p95']-1))
    return {'meanAMinusB_ms':{k:f3(delta(k))for k in ['cpu','fixed','grass','matrix','remaining']},
      'matrixFractionOfObservedDeltaPct':f3(100*delta('matrix')/delta('cpu')),
      'cpuP95VsLastAPct':pct('cpu'),'wallP95VsLastAPct':pct('wall')}
result['attribution']={z:attribution(z)for z in zones}
assert result['attribution']['cave']['cpuP95VsLastAPct']>0 and result['attribution']['cave']['wallP95VsLastAPct']>0
if '--csv' in sys.argv:
    out=csv.writer(sys.stdout,lineterminator='\n')
    out.writerow(['arm','frame','label','regular','steps',*measure(base['frames'][1]),'draws','triangles',
                  'registered','active','queries','layer','action','grounded'])
    for k in names:
        for i,f in enumerate(data[k]['frames'][1:],1):
            out.writerow([k,i,f['label'],int(regular(f)),f['steps'],*measure(f).values(),f['renderer']['calls'],f['renderer']['triangles'],
                *[f[t]for t in ('colliders','active','queries','layer','anim','grounded')]])
else:
    print(json.dumps(result,ensure_ascii=False,indent=1))
