"""Generate allowlisted public timing and geometry records from isolated private diagnostics."""
import csv,hashlib,json,math,sys
from pathlib import Path
assert __debug__ and len(sys.argv)==4,'export.py geometry|native|web|boarding SCRATCH OUT'
mode=sys.argv[1]
w,out=map(Path,sys.argv[2:])
p=Path(__file__).parent
read=lambda f:json.loads(f.read_bytes())
def write(name,obj):
    with (out/name).open('x') as f:json.dump(obj,f,indent=1,ensure_ascii=False,allow_nan=False);f.write('\n')
def save(name,fields,rows):
    path=out/'raw'/name
    path.parent.mkdir(exist_ok=True)
    with path.open('x',newline='') as f:
        wr=csv.writer(f,lineterminator='\n');wr.writerow(fields.split());wr.writerows(rows)
    return hashlib.sha256(path.read_bytes()).hexdigest()
def h(obj):return hashlib.sha256(json.dumps(obj,sort_keys=True,separators=(',',':'),allow_nan=False).encode()).hexdigest()
def build(arm):return read(p/('on.json' if arm=='B' else 'off.json'))
def run(path,arm):
    a=read(path/'private.json')
    proof=build(arm)
    assert proof['buildSource']==a['source'] and proof['manifest']['sha256']==a['inputs']['manifest']
    assert a['arm74']==arm and a['samples'] and a['settlement'] and not a.get('firstFallback')
    assert len(a['samples'])==a['path']['worldSteps']==a['solver']['steps']==a['solver']['restored']==a['ticks']
    assert a['path']['noRescueWarp'] and not a['solver']['bypass']
    assert a['bootstrap']['forgeCount']==7784 and all(a['bootstrap']['buffers'])
    assert a['guards']['guard']['dynamics']==18 and a['guards']['guard']['bodies']==1414
    assert all(not x['fallback'] and not x['extra70'] and not x['bypass'] and not x['reject70'] and x['solves']==x['outers']==1 and x['health']==100 for x in a['samples'])
    return a
def geometry():
    g={}
    for arm in 'AB':
        a=run(w/('d'+arm)/'run',arm)
        b=run(w/('r'+arm)/'run',arm)
        short=run(w/('w'+arm)/'run',arm)
        assert all(a['probe'][k]==b['probe'][k]==short['probe'][k] for k in ['sample','faces','seams'])
        assert b['motion']['events'][:len(short['motion']['events'])]==short['motion']['events']
        assert len(short['samples'])==132 and not short['motion']['grounded'] and not short['motion']['restored']
        info=g[arm]={k:a['probe'][k] for k in ['faces','seams']}
        samples=a['probe']['sample']
        info['scan']=save('route-'+arm+'.csv','id wheel_ok wheel_count wheel_err_nm obstruction floor_left_nm floor_centre_nm floor_right_nm side_left_nm side_right_nm drop_nm',
             ([j,*x[:2],round(x[2]*1e9),x[3],*[None if y is None else round(y*1e9) for y in x[4:]]] for j,x in enumerate(samples)))
        for key,data in [('deck',a),('wall',b)]:
            q=data['motion'];assert q['legacy']==8 and q['grounded'] and q['restored'] and q['health']==100
            assert data['ticks']==(253 if key=='deck' else 288)
            samples=data['samples']
            start=samples[0]['position'];pos=lambda x:[round((k-z)*1e6) for k,z in zip(x['position'],start)]
            diag={v[0]:v for v in q['events']}
            def movement():
                for r in samples:
                    event=diag.get(r['tick'])
                    yield [r['tick'],*pos(r),int(r['ground']),int(r['climb']),r['animation'],r['active'],r['solves'],
                        *([round(event[3]*1e6),round(event[4]*1e6),round(event[5]*1e6),event[6],event[7],int(event[8])] if event else [None]*6)]
            info[key]={'start':data['probe']['start'],'total':data['initialCount'],'driver':data['test'],
                'wall':data['probe'].get('wall'),'noFallback':True,'noRescueWarp':True,'short132':None if key=='deck' else
                {'ground':False,'restored':False,'samePrefix':True,'prefixDriver':short['test']},
                'file':save(key+'-'+arm+'.csv','tick dx_um dy_um dz_um ground climb animation active solves elevation_um lateral_um forward_um role members wall',movement()),
                **{k:v for k,v in q.items() if k!='events'}}
    write('geometry.json',g)
def native():
    states={};meta=[];order=['A1','B1','B2','A2']
    timing='sim cpu solve inner rail index controller'.split()
    public='reads active masked scans full reused solves'.split()
    for r in range(1,4):
        for lane in ['grass','lower']:
            for item in order:
                arm=item[0];name=f'{r}-{lane}-{item}'
                a=run(w/'rounds'/name,arm)
                s=a['samples'];assert a['ticks']==(300 if lane=='grass' else 192)
                assert all(abs(x['clock70']-x['tick']/60)<1e-8 for x in s)
                same='tick position action ground health speed animation air fly climb swim covered fallback hot reused revoked props70 save70 clock70 layer yard pose reads solves trees outers active bypass full scans'.split()
                x=h([[t[k] for k in same] for t in s]);assert states.setdefault(lane,x)==x
                digest=save(name+'.csv','tick '+' '.join(k+'_us' for k in timing)+' '+' '.join(public),
                    ([t['tick'],*[round(t[k]*1000) for k in timing],*[t[k] for k in public]] for t in s))
                meta.append(dict(id=name,driver=a['test'],match=x,file=digest,world=a['initialCount'],ticks=a['ticks'],
                  gameSeconds=round(s[-1]['clock70'],5),motion=a['motion'],simCode=a['fixed'],solverBypass=a['solver']['bypass'],
                  realSteps=a['path']['worldSteps'],bodies=a['guards']['guard']['bodies'],dynamic=a['guards']['guard']['dynamics'],
                  lifts=a['guards']['guard']['lifts'],vehicles=a['guards']['guard']['vehicles'],activeStart=a['bootstrap']['active'],
                  pins=len(a['bootstrap']['buffers']),totalForge=a['bootstrap']['forgeCount']))
    write('native.json',meta)
def web():
    for item in ['A1','B1','B2','A2']:
        a=read(w/('entry-'+item)/'entry.json')
        assert a['web']==build(item[0])['manifest']['sha256']
        assert a['item']==item and len(a['rows'])==20 and not a['errors'] and not a['queue']
        assert a['offline'] and a['legacyAbsent'] and a['quality']==2 and a['closed'] and a['terrain'] and a['pins']==2
        assert all(x['steps']==x['solves']==6 and x['bodies']==1414 and x['coach'] for x in a['rows'])
        write('entry-'+item+'.json',a)
def boarding():
    import os
    ref=Path(os.environ.get('CHECKS69',p.parent/'69-r8'))/'station.json'
    assert hashlib.sha256(ref.read_bytes()).hexdigest()=='379ac549417a09135e58078197d4fb3cfe4ccb0033af940f51917599fefda38d'
    a=read(ref)
    b=read(w/'boarding/check/station.json')
    for arm,d in zip('AB',[a,b]):
        assert d['web']==build(arm)['manifest']['sha256'] and d['protectedKeys']==8 and d['fresh'] and d['start']['offline'] and not d['errors']
        assert d['checks']['active']==[106] and d['checks']['allPinned'] and d['checks']['blocked']==2 and d['checks']['colliderDelta']==15
        assert d['timing']['trusted'] and d['timing']['clickTrusted'] and d['arrive']['brake']=='brake'
    write('station74.json',b)
{'geometry':geometry,'native':native,'web':web,'boarding':boarding}[mode]()
