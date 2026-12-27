"""Identity and limited reuse of pre-existing 103 / 57 evidence. No new simulation or rendering."""
from build import *
def scope(a,b,c,p):
    i=a/'checks/unified-101-stop55-20261227';f=c/'checks/m02-57-69'
    meta=j(root/'build.json');ref=a/'private/merge/candidate';new=p/'candidate'
    assert meta==j(new/'result.json')
    src=inventory(ref/'coach');game=inventory(new/'coach')
    assert tree(src)==SRC and tree(game)==meta['source']
    assert changed(src,game)==sorted([DRY,RIDE,LOCK]) and summary(src,game)==meta['sourceDiff']
    assert len(game)==854 and len(proof(game)[1]['files'])==73
    old=normalize(inventory(ref/'runner/web'));current=normalize(inventory(new/'runner/web'))
    assert changed(old,current)==['assets/m02-dual-entry.js','index.html']
    assert replace(current['index.html'],b'    <style>'+pin((b/'checks/unified-103-entry-20261227/walk.css'),meta['uiCSS'])+b'</style>\n',b'')==old['index.html']
    prior=j(i/'preserved.json')
    for k,v in prior['sourceUnchanged'].items():assert sha(game[k])==v
    for k,v in prior['normalizedWebUnchanged'].items():assert sha(current[k])==v
    tour=prior['tour'];buf=current['assets/index.js'][tour['offset']:tour['endExclusive']]
    assert sha(buf)==tour['sha256'] and all(k.encode() in buf for k in tour['labels'])
    names=list(prior['sourceUnchanged'])+['src/main.ts','src/world/p0-motion83.ts','src/world/p0-coach67.ts','src/world/p0-dock55.ts',
        'src/cartography/m02-coach-service.local.ts','src/cartography/m02-silver-ridge-entry.ts','src/cartography/rail-volume.ts',
        'src/cartography/rail-fixed-track.ts','src/cartography/rail-lift.ts','src/cartography/m02-unified-yard.local.ts','vite.m02-world.config.ts']
    assert len(names)==len(set(names)) and all(game[k]==src[k] for k in names)
    # Account for every line in the shared vehicle source. All line numbers below are 1-based, inclusive.
    o=src[RIDE].splitlines(True);n=game[RIDE].splitlines(True)
    assert len(o)==1139 and len(n)==1156
    assert replace(o[0],b'total,type Step55',b'total,inPatch,parkingCue,type Step55')==n[0]
    parts=[]
    for start,end,shift in [(2,753,0),(754,1078,3),(1079,1139,17)]:
        part=b''.join(o[start-1:end])
        assert part==b''.join(n[start-1+shift:end+shift])
        parts.append(dict(start103=start,end103=end,shift=shift,sha256=sha(part)))
    denied=b''.join(n[753:756]);cue=b''.join(n[1081:1095])
    assert all(x in denied for x in (b'inPatch(',b'!stationAt()',b'trip==="off"',b'!stopControl.view()',b'driver.park()'))
    assert all(x in cue for x in (b'v.edge==="m02.north-ring.feeder.4"',b'trip==="off"&&!request',b'!chooseOpen',b'o.dryRail?.()===true',b'parkingCue('))
    assert all(x not in cue for x in (b'driver.park(',b'ground.plan(',b'intent.clear(',b'beginStep(',b'driver.tick('))
    expected=j(f/'build.json')['on']
    for k in [DRY,RIDE]:
        assert sha(game[k])==expected['changedSource'][k]==h(c/'local/on/coach'/k)
    def between(data,a,b):return data[data.index(a):data.index(b,data.index(a))]
    sameSafety={}
    for label,x,y in [('motion',b' function motionSafe(',b' function clear('),('sweep',b' function clear(',b' function plan('),
                    ('streamAndWeather',b' const stream=',b' function ground(')]:
        before=between(src[DRY],x,y)
        after=between(game[DRY],x,b' function standing(' if label=='streamAndWeather' else y)
        assert before==after
        sameSafety[label]=sha(before)
    common=between(src[RIDE],b'  const ground=import.meta.env.',b'  function beginStep(')
    assert common in game[RIDE] and b'!v.blockedBy&&!v.occupied' in common and b'!stationAt()' in common and b'v.prev===s' in common
    sameSafety['ready']=sha(common)
    d=game[DRY]
    for t in [b'if(!board&&!walkOut(anchor,g.f))',b'q.index===total-1&&!walkOut',b'blocked(a,hit.foot)||blocked(hit.foot,a)',
              b'!weather()||!safeTo(goal)',b'!clear(a,b,g)||!clear(b,a,g)',b'q.waiting=q.returning&&!safeTo(dest)',
              b'!dry(p.addScaledVector',b'!waters.sample(p,game.time)',b'game.p.distanceTo(anchor)>.18',b'phys.chunks.size!==9']:
        assert t in d,t
    movement=json.loads(pin(f/'moving.json','f728a58d2cdc7c2e2028bc0d50267995e3601ee2f1466fa06d73459991a7c664'))
    assert movement['source']==sha(d) and len(movement['records'])==8
    assert all(row['allowed']==row['reversed'] for row in movement['records'])
    legacy=j(f/'legacy.json');native=j(f/'cue.json')
    assert legacy['stats']['source']==native['stats']['source']==expected['source']
    assert native['stats']['ticks']==native['stats']['solves']==2876 and all(native['guards'])
    assert legacy['stats']['ticks']==legacy['stats']['solves']==3394 and all(legacy['guards'])
    assert legacy['plannerHash']==h(f/'planner.json')
    plans=j(f/'planner.json');assert len(plans)==3
    for entry in plans:
        tests=entry['tests'];baseline=tests[0]
        assert len(tests)==20 and baseline==dict(name='baseline',planned=True,rays=578,car=2,foot=32,flight=72)
        assert all(t['planned'] is False for t in tests[1:18])
        assert tests[-2]['changedAt']==62 and tests[-2]['returned']
        assert tests[-1]['changedAt']==25 and tests[-1]['wait'] and tests[-1]['next']==24 and tests[-1]['returned']
    wide=j(i/'wide.json');silver=j(i/'silver.json');cold=j(i/'cold.json')
    assert wide['source']==silver['source']==cold['stats']['source']==SRC
    assert wide['metrics']['web']==silver['web']==cold['stats']['web']==WEB
    assert wide['status']=='PASS' and wide['returnByTouch'][0]['autoFrames']==101
    assert [v['target'] for v in wide['metrics']['levels']]==[.5,1.8,3.1]
    assert silver['steps']==silver['solves']==silver['integrity']['bothBuffers']==5063
    assert silver['allOtherFieldsSame'] and silver['support']['ramp-out']['probes']==10 and silver['finalGround']
    assert cold['stockAt']==3.6 and not cold['active']
    return dict(scope='Static identity and prior receipts only. No rerun of previous routes or injected conditions.',
       sameSource={k:sha(game[k]) for k in names},normalizedStable=len(current)-1,onlyChangedAfterHUD='assets/m02-dual-entry.js',
       tour=tour,sameRideBlocks=parts,oldRideLines=1139,newRideLines=1156,offStationDenial=sha(denied),hint=sha(cue),
       unchangedSafety=sameSafety,previous103=dict(silverSteps=silver['steps'],automaticReturn=wide['returnByTouch'][0]['autoFrames'],
           parkedAfterColdReloadM=cold['stockAt'],oldWeb=WEB),
       previous57=dict(source=expected['source'],dryStep=sha(d),ride=sha(game[RIDE]),plannerStopsM=[v['s'] for v in plans],
           casesPerStop=20,movingCases=8,planner=legacy['plannerHash'],motion=h(f/'moving.json'),motionBlob='ba495800b9cfb8db317a83380da014a94e11dd31'))
if __name__=='__main__':
    a,b,c,p=map(lambda x:Path(x).resolve(),sys.argv[1:5])
    rec=scope(a,b,c,p)
    if len(sys.argv)==6:save(Path(sys.argv[5]),rec)
    else:assert rec==j(root/'scope.json')
    print(len(rec['sameSource']),'explicit source checks and',rec['normalizedStable'],'stable normalized Web entries including HUD')

