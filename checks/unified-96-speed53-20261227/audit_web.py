"""Verify two isolated production sessions. Publish only reduced measurements and file digests."""
from derive import *
from collections import Counter
from tempfile import TemporaryDirectory
HOME='m02.silver-foothills.foot'
DATA=['serial','step','fixed','solves','active','phase','s','v','value','limit','effective','command','enabled','mode','trip','target','collider','foot','revision','viewport','renderSize']
def table(rows):
    def cell(x):
        if isinstance(x,bool):return str(int(x))
        if isinstance(x,list):return 'x'.join(map(str,x))
        if isinstance(x,float):return f'{x:.8f}'.rstrip('0').rstrip('.')
        return '' if x is None else str(x)
    lines=['\t'.join(DATA)]
    for r in rows:
        fields=[cell(r.get(k)) for k in DATA]
        assert all('\t' not in t and '\n' not in t and '\r' not in t for t in fields)
        lines.append('\t'.join(fields))
    return ('\n'.join(lines)+'\n').encode()
def check(w,rows):
    assert w['web']==CANDIDATE and w['launcher']=='e6b758cef3089c5fb4513f2da797c4c3e6baa25e63c9c31cbb57c75a552dd0a8'
    assert w['status']=='PASS' and w['ridePass'] and not w['errors'] and w['fresh']
    assert w['entry']=='https://appassets.androidplatform.net/index.html' and w['assets']>=89
    env=w['environment']
    assert env['offline'] and 'SwiftShader' in env['render'] and env['motion83'] and env['cabin85']
    assert env['owners']==['m02.silver-foothills','m02.jade-mirror.intertie.passage','m02.ridge-tide']
    assert env['controls']==[['m02-rail-controls',1],['',0],['',0]] and env['noPublic'] and not env['routable']
    assert env['closed']=='m02.ridge-link.run.end' and env['sliderCount']==1
    assert w['before']==w['after'] and w['before']['preserved']==6 and w['before']['candidateKeys']==2
    assert w['version']=='158.0.8127.0' and len(rows)==w['frames']
    assert w['cold']==dict(quality=0,adaptive=True,flow=True)
    narrow=w['viewport']['width']==576
    size=[576,336] if narrow else [844,390]
    assert env['viewport']==size and env['adaptive']!=narrow
    assert w['finalSettings']==dict(quality=0,adaptive=not narrow,flow=not narrow)
    events={v['name']:v for v in w['events']}
    assert len(events)==len(w['events'])
    assert [v['step'] for v in events.values()]==sorted(v['step'] for v in events.values())
    assert events['on-foot']['viewport']==events['seated']['viewport']==size
    assert events['seated']['s']==events['low-set']['s']==3.6 and events['low-set']['v']==0
    for key,target in [('low-steady',.5),('short-manual',1.8),('high-steady',3.1)]:
        v=events[key];cap=min(v['limit'],target)
        assert v['value']==target and v['enabled'] and v['command']=='DRIVE' and cap-.028<=v['v']<=cap+.00001
        assert any(all(r.get(k)==v.get(k) for k in DATA) for r in rows)
    assert events['high-steady']['limit']==2.6 and events['high-steady']['v']>2.55
    assert events['exit-refused']['revision']==1 and events['exit-refused']['phase']=='ride'
    assert events['stopped']['s']==events['held']['s']==events['exit-refused']['s'] and events['stopped']['v']==0
    assert events['held']['step']-events['stopped']['step']>=24
    assert events['on-foot']['phase']=='walk' and events['on-foot']['board'] and events['on-foot']['collider']
    assert events['on-foot']['foot'] and not events['on-foot']['busy'] and events['on-foot']['revision']==2
    assert w['landing']['layer']=='L0' and w['landing']['sameRegion'] and w['landing']['savedError']<.09
    assert all(r['steps']==r['fixed']==r['solves'] and r['pins'] for r in rows)
    assert all(r['buffers']==[True,True] and r['lifts']==2 and r['vehicles']==5 and r['owned']==7784 for r in rows)
    assert all(not any(r[k] for k in ('block','fallback','full','lost','motion83Fault','cabin85Fault')) and 0<r['active']<7784 for r in rows)
    assert all(r['other']==rows[0]['other'] and len(r['other'])==2 for r in rows)
    assert all(r['diag']=='性能记录 10秒' and not r['collider'] and r['busy'] and r['seatError']<.00004 for r in rows if r['phase']=='ride')
    assert all(r['disabled'] and r['panelHidden'] and not r['enabled'] and not r['visible'] and r['value']==.5 for r in rows if r.get('mode')=='AUTO' or r['trip'] in ('pause','run'))
    assert all(abs(r['v'])<=r['effective']+.00001 for r in rows if r['enabled'] and r.get('command')=='DRIVE')
    def touches(k,kind):
        return [e for e in w['inputs'] if e[1]==kind and e[2]==k and e[3] and e[4]=='touch']
    assert len(touches('board','click'))==len(touches('brake','click'))==1
    assert len(touches('exit','click'))==2 and len(touches('forward','pointerdown'))==3
    assert [e[5] for e in w['inputs'] if e[1]=='change' and e[2]=='speed' and e[3]]==[.5,1.8,3.1,.5]
    assert len(touches('speed','pointerdown'))==4 and len(touches('speed','pointermove'))>=4
    assert len(touches(HOME,'click'))==len(touches(HOME,'pointerdown'))==1+int(narrow)
    assert not any(e[2]=='ws-full-perf-run' and e[0]<=events['on-foot']['step'] for e in w['inputs'])
    arrivals=[]
    for i,name in enumerate(('manual','cancel') if narrow else ('manual',)):
        layout=w['layouts'][name+'-picker']
        controls={k['id']:k for k in layout['list']}
        target=controls[HOME]
        press=touches(HOME,'pointerdown')[i];click=touches(HOME,'click')[i]
        assert target['count']==5 and target['centerHit'] and target['top']==HOME and not target['disabled']
        assert controls['label']['display']=='none' and controls['speed']['box'][2:]==[0,0]
        assert press[-2:]==click[-2:]==[round(x) for x in target['center']]
        assert layout['step']<=press[0]<=click[0]<=events[name+'-auto']['step']
        a=events[name+'-arrived'];assert a['enabled'] and a['v']==0 and a['station']==HOME and abs(a['s']-3.6)<=.04
        seq=[r for r in rows if click[0]<=r['step']<=a['step'] and r.get('mode')=='AUTO' and r.get('target')==HOME]
        assert len(seq)>3 and min(q['v'] for q in seq)<-.55 and all(-1.25001<=q['v']<=.00001 for q in seq)
        assert all(b['s']<=a0['s']+.00001 for a0,b in zip(seq,seq[1:]))
        arrivals.append(dict(viewport=layout['viewport'],hits=target['count'],point=click[-2:],press=press[0],click=click[0],
             startS=events[name+'-picker']['s'],minSpeed=min(q['v'] for q in seq),autoFrames=len(seq),arrival=a['step'],endS=a['s'],errorM=round(a['s']-3.6,6)))
    if narrow:
        assert w['layouts']['manual-picker']['previousCenter'][0]=='world'
        assert w['gearOpenedAndClosed'] and len(touches('ws-full-perf-run','click'))==1
        assert events['cruise-run']['v']>.72 and events['resumed']['v']>.72
        assert events['cancelled']['trip']=='off' and events['cancelled']['v']==0 and events['cancelled']['enabled']
        a=events['paused'];b=events['pause-holds']
        assert b['step']-a['step']>=24 and all(r['trip']=='pause' and r['v']==0 and r['s']==a['s'] for r in rows if a['step']<=r['step']<=b['step'])
    else:
        assert all(x[3] for x in w['inputs']) and all(r['viewport']==size for r in rows)
    return arrivals
def export(d,drivers,c53,out):
    assert d.name in ('narrow','wide')
    assert all(h(drivers/k)==sha0 for k,sha0 in j(here/'drivers.json').items())
    previous=json.loads(pin(c53/'before.json','e65e19336bd4a4a08aa9798ae75526cebb34a3855265e020cf1b00daef0a8d90'))
    bad=previous['layouts']['picker']['items'][HOME]
    assert bad['count']==1 and bad['top']=='ws-full-perf-run' and [round(x) for x in bad['center']]==[273,89]
    w=j(d/'web.json');rows=j(d/'samples.local.json')
    with TemporaryDirectory(dir=d.parent) as tmp:
        reduced=Path(tmp)/'reduced.json'
        subprocess.run([sys.executable,'-B',drivers/'verify.py',d,reduced],check=True,stdout=subprocess.DEVNULL)
        reduced=j(reduced)
    legacy=json.loads(subprocess.check_output([sys.executable,'-B',drivers/'legacy.py',d]))
    assert legacy['status']=='PASS' and legacy['unchanged']==w['before']['hashes']
    assert legacy['deletions']==legacy['legacyOverwrites']==0 and legacy['originals']==6 and legacy['candidateKeys']==2
    result=check(w,rows)
    assert len(rows)==reduced['metrics']['frames']
    events={e['name']:e for e in reduced['events']}
    mut=[]
    def reject(name,obj,key,val):
        old=obj[key];assert old!=val
        obj[key]=val
        try:check(w,rows)
        except AssertionError:mut.append(name)
        else:raise AssertionError(name+' accepted')
        finally:obj[key]=old
    reject('wrong manifest',w,'web',W96)
    reject('second slider',w['environment'],'sliderCount',2)
    reject('old key change',w['after']['hashes'],0,'changed')
    reject('missing closed receiver',w['environment'],'noPublic',False)
    reject('touched diagnostic overlay',next(e for e in w['inputs'] if e[1]=='click' and e[2]==HOME),2,'ws-full-perf-run')
    reject('untrusted station click',next(e for e in w['inputs'] if e[1]=='click' and e[2]==HOME),3,False)
    reject('station covered',next(b for b in w['layouts']['manual-picker']['list'] if b['id']==HOME),'count',1)
    reject('step without a solve',rows[2],'solves',-1)
    reject('missing buffer',rows[3]['buffers'],1,False)
    reject('full activation',rows[4],'active',7784)
    reject('cabin guard fault',rows[5],'cabin85Fault','fault')
    reject('motion revoked',rows[5],'motion83Fault',1)
    reject('manual override in AUTO',next(r for r in rows if r.get('mode')=='AUTO'),'enabled',True)
    reject('speed greater than request',next(r for r in rows if r.get('command')=='DRIVE' and r.get('enabled')),'v',4)
    reject('early dismount',next(r for r in w['events'] if r['name']=='exit-refused'),'phase','walk')
    reject('no ground after alighting',next(r for r in w['events'] if r['name']=='on-foot'),'foot',False)
    if d.name=='narrow':reject('creep while paused',next(r for r in rows if r['step']==events['paused']['step']),'v',.04)
    assert result==check(w,rows)
    timings=[dict(name=k,**{n:e[n] for n in ('step','s','v','value','limit','command','mode','trip','enabled','phase','revision','viewport') if n in e}) for k,e in events.items()]
    hits={label:{b['id']:b['count'] for b in view['list'] if b['id'] in ('settings','map','ws-full-perf-run','speed','brake',HOME,'取消巡航','确认巡航','编辑巡航','board','exit')} for label,view in w['layouts'].items()}
    keys=['web','launcher','version','environment','settingsAtStart','settingsAtEnd','fresh','assets','approach','restoreError',
          'frames','rides','auto','homeAuto','northAuto','paused','fixed','solves','gaps','byViewport','speed','homeV','northV','travel',
          'seatErrorMax','maxRailStep','active','objects','unchangedOtherServices','vehicles','lifts','retainedBuffers','blockers',
          'fullFallbacks','lost','landing','captures','rawWebSha256','rawRowsSha256','levels','driveSamples','oldCenterStack',
          'pageErrors','motion83OrCabin85Faults','settingsFreezeSerials']
    metrics={k:reduced['metrics'][k] for k in keys if k in reduced['metrics']}
    frames=table(rows)
    output=dict(status='PASS',scope='Offline production Web on software Chromium, synthetic six-key profile, short rides only.',
        source=SOURCE,metrics=metrics,closedProfile=legacy,returnByTouch=result,events=timings,
        priorMiss=dict(sha256=h(c53/'before.json'),center=[273,89],top=bad['top'],hits=bad['count']) if d.name=='narrow' else None,
        hitsOfFive=hits,inputFields=reduced['inputFields'],inputs=reduced['inputs'],activeHistogram=dict(sorted(Counter(r['active'] for r in rows).items())),
        framesSHA=sha(frames),negativeChecks=mut)
    put(out/(d.name+'.tsv'),frames)
    save(out/(d.name+'.json'),output)
    print(json.dumps(dict(run=d.name,frames=len(rows),fixed=metrics['fixed'],gaps=metrics['gaps'],levels=metrics['levels'],
            returns=result,keys=legacy['originals'],denied=len(mut)),ensure_ascii=False))
if __name__=='__main__':export(*(Path(s).resolve() for s in sys.argv[1:]))

