"""Export only synthetic controller observations and replay without a game installation."""
import csv,json,sys
from pathlib import Path
from hashlib import sha256
from collections import defaultdict
from physics import approach,TARGET
if not __debug__:raise RuntimeError('assertions required')
root=Path(__file__).resolve().parent
def h(f):return sha256(f.read_bytes()).hexdigest()
def j(f):return json.loads(f.read_bytes())
def save(f,x):
    with f.open('x') as o:json.dump(x,o,ensure_ascii=False,indent=2);o.write('\n')
def export(p,out):
    r=p/'native';g=j(r/'result.json')
    assert g['records']==list(map(json.loads,(r/'events.local.jsonl').read_bytes().splitlines()))
    assert g['stats']['source']==j(p/'candidate/result.json')['source'] and all(h(p/'drivers'/k)==v for k,v in j(p/'rider-drivers.json').items())
    src=j(r/'trace.local.json')
    assert len(src)==g['steps']
    fields='n s v chosen arm command reason phase rev exit trial notice station block mode target grounded capsule'.split()
    data={k:g[k] for k in ['status','stats','mark','err','seatErr','steps','autoTicks','home']}
    data['stats'].pop('origin')
    data['sampleFields']=fields
    data['events']={o['name']:[o.get(k) for k in fields] for o in g['records']}
    assert len(data['events'])==len(g['records'])
    data['raw']={name:h(r/name) for name in ['result.json','events.local.jsonl','trace.local.json']}
    data['adapter']=h(p/'drivers/host.mjs')
    data['trace']={}
    for n in range(0,len(src),510):
        path=out/f'native-{1+n//510}.tsv'
        with path.open('x') as f:
            f.write('run\tn\ts\tv\tarm\tcommand\texit\tactive\n')
            for name,t,s,v,arm,command,exit,active in src[n:n+510]:
                f.write(f'{name}\t{t}\t{s:.9f}\t{v:.9f}\t{arm}\t{command}\t{exit}\t{active}\n')
        data['trace'][path.name]=h(path)
    data['drivers']=j(p/'rider-drivers.json')
    walk=j(r/'walk.json')
    assert g['walk']==walk
    data['walk']=walk
    points=j(r/'explore.local.json')
    anchor=next(row[-3:] for row in points if row[0]==walk['landed'])
    with (out/'explore.tsv').open('x') as f:
        f.write('n\ts\tv\tphase\trev\tcapsule\tgrounded\tbusy\tmounted\tboard\tdx\tdy\tdz\n')
        for row in points:
            f.write('\t'.join(map(str,row[:-3]))+'\t'+'\t'.join(f'{x-y:.9f}' for x,y in zip(row[-3:],anchor))+'\n')
    data['walkTable']=h(out/'explore.tsv')
    save(out/'native.json',data)
def audit(out,source=None):
    data=j(out/'native.json') if source is None else source
    build=j(out/'build.json');g=data['stats'];a=g['guard']
    assert data['status']=='PASS' and g['source']==build['source'] and g['web']==build['web'] and data['mark']==TARGET
    assert g['files']==854 and g['effective']==55 and g['flags']==38 and not g['original']
    assert data['err']<1e-9 and data['seatErr']<.00005
    assert g['ticks']==g['solves']==sum(g['activeSteps'].values()) and max(map(int,g['activeSteps']))<7784
    assert g['legacy']==6 and g['legacyChecks']==6*g['ticks'] and g['ownKeys']<=2 and g['bodies']==1414
    assert a['bufferCount']==2 and a['vehicles']==5 and a['lifts']==2 and not a['fallbacks']
    ticks=defaultdict(list)
    for filename,digest in data['trace'].items():
        path=out/filename;assert h(path)==digest
        for row in csv.DictReader(path.read_text().splitlines(),delimiter='\t'):
            ticks[row['run']].append(row)
    events={k:dict(zip(data['sampleFields'],v,strict=True)) for k,v in data['events'].items()}
    runs=['fast','reverse','middle','slow']
    negatives=['cancel','brake','blur','weather','obstacle']
    assert list(ticks)==runs+negatives+['takeover']
    assert sum(map(len,ticks.values()))==data['steps']
    results=[];stops=[]
    for name,table in ticks.items():
        enter=events[name+'-click'];n=enter['n'];s,v=enter['s'],enter['v']
        assert enter['trial']=='辅助试停' and enter['phase']=='ride' and enter['rev']==(1 if name=='fast' else 3) and not enter['capsule']
        assert not enter['station'] and not enter['target'] and not enter['block'] and not enter['mode']
        assert events[name+'-offer']['n']<=n
        before=s
        for i,row in enumerate(table,1):
            speed=float(row['v']);position=float(row['s'])
            assert int(row['n'])==n+i and abs(position-before-speed/60)<1.1e-9
            if speed:assert row['exit']=='0'
            before=position
        if name in runs:
            expected=list(approach(s,v,enter['chosen']))
            assert len(table)==len(expected)+5
            assert events[name+'-rest']['n']==n+len(expected)
            maximum=0;brake=None
            for i,row in enumerate(table):
                x,y,park=expected[min(i,len(expected)-1)]
                maximum=max(maximum,abs(x-float(row['s'])),abs(y-float(row['v'])))
                assert row['arm']==('brake' if park else 'power') and row['command']==('PARK' if park else 'DRIVE')
                assert row['active']==('0' if park else '1')
                if park and brake is None:brake=i
            assert maximum<1e-8 and brake and 0<abs(expected[brake-1][1])<=.51
            end=events[name+'-park']
            assert end['v']==0 and end['arm']=='brake' and end['command']=='PARK' and end['reason']=='BRAKE'
            assert end['exit'] and end['notice']=='已停稳 · 可下车探索' and end['chosen']==enter['chosen']
            assert end['rev']==enter['rev'] and end['phase']=='ride' and not end['capsule'] and not end['station'] and not end['target']
            assert abs(end['s']-expected[-1][0])<1e-8 and abs(end['s']-TARGET)<.02 and table[-1]['exit']=='1'
            results.append(dict(case=name,step=n,chosen=enter['chosen'],speed=v,clickM=s,leadM=abs(TARGET-s),brakeCommandAfter=n+brake,
                brakeSpeed=expected[brake-1][1],brakeM=expected[brake-1][0],rest=n+len(expected),actualM=end['s'],differenceM=end['s']-TARGET,
                maxReplayResidual=maximum,observed=len(table)))
        elif name in negatives:
            start,nxt,end,rejected=[events[name+'-'+k] for k in ['request','next','stop','refuse']]
            assert start['trial']=='取消试停' and not nxt['trial'] and nxt['n']==start['n']+1
            if name=='obstacle':assert nxt['block']=='m02.visible.obstruction' and nxt['v']<start['v'] and end['block']==nxt['block']
            else:assert nxt['command']=='PARK' and nxt['arm']=='brake'
            assert start['s']<end['s']<78.32 and end['s']==rejected['s'] and end['v']==rejected['v']==0
            assert end['arm']=='brake' and end['command']=='PARK' and not end['exit'] and not end['trial']
            assert rejected['rev']==3 and not rejected['capsule'] and not rejected['exit'] and rejected['n']-end['n']>=30
            stops.append(dict(kind=name,request=start['n'],next=nxt['n'],stoppedBy=end['n'],s=end['s'],nextBlock=nxt['block']))
    for k in ['blocked-landing','late-weather']:
        q=events[k];assert q['s']==results[0]['actualM'] and q['phase']=='ride' and not q['exit'] and q['v']==0 and q['rev']==1
    zero=events['reverse-zero'];rev=events['reverse-moving']
    assert zero['v']==0 and rev['v']<0 and rev['n']-zero['n']>=9 and rev['s']<zero['s']
    past=events['manual-past'];late=events['manual-too-late']
    assert events['manual-offer']['trial']=='辅助试停' and not late['trial'] and late['v']>0 and past['s']>81.04
    assert events['manual-refuse']['rev']==3 and events['manual-refuse']['s']==past['s']
    auto=events['auto-start'];home=events['auto-home'];exit=events['platform-exit']
    assert auto['mode']=='AUTO' and auto['target']==home['station']=='m02.silver-foothills.foot' and home['v']==0 and not home['mode']
    assert abs(home['s']-data['home'])<=.04 and exit['phase']=='walk' and exit['capsule'] and exit['grounded']
    from math import dist
    assert h(out/'explore.tsv')==data['walkTable']
    walk=data['walk']
    table=list(csv.DictReader((out/'explore.tsv').read_text().splitlines(),delimiter='\t'))
    assert len(table)==walk['end']-walk['from']==walk['observations']
    assert walk['rail']==results[0]['actualM'] and walk['from']>results[0]['rest'] and walk['leave']-walk['from']==12
    assert walk['landed']-walk['leave']==walk['seated']-walk['back']==62
    assert walk['farDenied'] and walk['stationary'] and walk['layer']=='L0' and walk['region']=='windstars.base.site.mirror'
    assert walk['walking']==walk['back']-walk['landed']+1 and walk['landed']<walk['far']<walk['back']
    xyz={}
    for i,row in enumerate(table,walk['from']+1):
        assert int(row['n'])==i and float(row['s'])==walk['rail'] and float(row['v'])==0
        point=tuple(float(row[k]) for k in ['dx','dy','dz'])
        if i-1 in xyz:assert dist(xyz[i-1],point)<.14
        xyz[i]=point
        foot=walk['landed']<=i<=walk['back']
        seat=i<=walk['leave'] or i>=walk['seated']
        assert [int(row[k]) for k in ['capsule','busy','mounted']]==[foot,not foot,seat]
        if foot:assert row['phase']=='walk' and row['grounded']=='1'
        elif seat:assert row['phase']=='ride' and int(row['rev'])==(1 if i<=walk['leave'] else 3)
        else:assert row['phase']==('exit' if i<walk['landed'] else 'board')
        if i in (walk['landed'],walk['back']):assert row['board']=='1'
        if i==walk['far']:assert row['board']=='0'
    assert xyz[walk['landed']]==(0,0,0)
    assert abs(dist(xyz[walk['far']][::2],(0,0))-walk['horizontal'])<1e-8 and walk['horizontal']>=2.95
    assert abs(dist(xyz[walk['back']],(0,0,0))-walk['miss'])<1e-8 and walk['miss']<.18
    assert events['reverse-click']['n']>walk['seated']
    return dict(status='PASS',walk=walk,steps=g['ticks'],solves=g['solves'],runs=results,aborts=stops,lateGuards=['blocked-landing','late-weather'],
         reverseWait=rev['n']-zero['n'],manualPast=past['s'],autoHome=home['s'],autoError=home['s']-data['home'],atPlatformOnFoot=True,
         legacyChecks=g['legacyChecks'],peaks=[min(map(int,g['activeSteps'])),max(map(int,g['activeSteps']))])
if __name__=='__main__':
    if len(sys.argv)>1:export(Path(sys.argv[1]),root)
    v=audit(root)
    if len(sys.argv)>1:save(root/'native-audit.json',v)
    else:assert v==j(root/'native-audit.json')
    print(json.dumps(v,ensure_ascii=False,indent=1))
