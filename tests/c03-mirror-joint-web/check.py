"""Offline verification of the Chromium event journal, including unsampled or expired gestures."""
from pathlib import Path
import sys,json,gzip,math
from prepare import files,sha, P
C=P/'checks/c03-mirror-joint-web-20261230'
JOINT=P/'checks/c03-mirror-joint-20261230'
if not __debug__:raise RuntimeError('assertions required')
def read(f):return json.loads(f.read_bytes())
def rounded(x):return round(x,5)
def vector(a,b):return [y-x for x,y in zip(a['p'],b['p'])]
def norm(v):return math.hypot(v[0],v[2])
def feedback(rows):return list(dict.fromkeys(r['feedback'] for r in rows if r['feedback']))
def measure(rows,ev,name,axis,button):
    # Entry marks are on the driver clock. Position deltas start at the actual browser edge.
    stick=[e for e in ev if e['key']=='stick']
    down=next(e for e in stick if e['type']=='pointerdown')
    move=next(e for e in stick if e['type']=='pointermove')
    up=next(e for e in stick if e['type']=='pointerup')
    anchor=next(e for e in ev if e['key']==button and e['type']=='pointerdown') if button else move
    assert all(e['trusted'] and e['source']=='touch' for e in ev)
    assert len(set(e['id'] for e in stick))==1 and down['primary'] and up['captured']
    assert all(e['at']>=down['at'] for e in ev) and up['at']>=move['at']
    active=[r for r in rows if r['n']>anchor['after']]
    after=[r for r in rows if r['n']>up['after']]
    assert active and after and after[-1]['anim']=='idle' and after[-1]['grounded'] and not after[-1]['stick']
    delta=vector(down,after[-1])
    dx,dz={'right':(1,0),'left':(-1,0),'front':(0,-1)}[axis]
    intended=delta[0]*dx+delta[2]*dz
    cross=delta[0]*dz-delta[2]*dx
    report=dict(name=name,axis=axis,gestureMs=rounded(up['at']-down['at']),
      upListenerDelayMs=rounded(up['received']-up['at']),
      firstObservedAfterUpMs=rounded(after[0]['observed']-up['at']),
      firstStep=down['step'],actionEdge=anchor['step'],lastUpStep=up['step'],
      upOrder=[e['key'] for e in ev if e['type']=='pointerup'],
      edgeSteps=[e['step'] for e in ev if e['type']!='lostpointercapture'],
      actionEdgeToFirstSampleSteps=active[0]['step']-anchor['step'],
      actionEdgeToFirstSampleMs=rounded(active[0]['observed']-anchor['received']),
      verifiedIdleStep=after[-1]['step'],axisDelta=rounded(intended),crossAxisDelta=rounded(cross),
      horizontalMetres=rounded(norm(delta)),deltaXYZ=list(map(rounded,delta)),idleReleased=all(not r['stick'] for r in after),
      anim=list(dict.fromkeys(r['anim'] for r in active)),hud=feedback(active))
    if button:
        skill=[e for e in ev if e['key']==button]
        assert len(set(e['id'] for e in skill))==1 and anchor['id']!=down['id'] and not anchor['primary']
        assert [e['type'] for e in skill if e['type']!='lostpointercapture']==['pointerdown','pointerup']
        assert sum(e['type']=='pointerdown' for e in ev)==2
        expected='dodge' if button=='dodge' else 'lunge'
        clips=[r for r in active if r['anim']==expected]
        report.update(expected=expected,firstObservedStep=None,observedStarts=[],releasedBeforeUpdate=all(e['step']==anchor['step'] for e in ev))
        if clips:
            starts=[]
            for r in clips:
                ticks=round(r['age']*60)
                assert abs(ticks/60-r['age'])<1e-8
                starts.append(r['step']-ticks)
            first=clips[0]
            relative=first['step']-anchor['step']
            # motion.observe resets age on the first simulated frame of a new action.
            report.update(firstObservedStep=first['step'],edgeToVisibleSteps=relative,
              observedStarts=sorted(set(starts)),estimatedOnsetSteps=starts[0]-anchor['step'],
              firstAge=rounded(first['age']),controlDeg=rounded(math.degrees(first['controlYaw'])),
              displayDeg=rounded(math.degrees(first['modelYaw'])),lastDisplayDeg=rounded(math.degrees(after[-1]['modelYaw'])),
              lastControlDeg=rounded(math.degrees(after[-1]['controlYaw'])),
              firstObservedIdleAfterCast=next((r['step'] for r in active if r['step']>clips[-1]['step'] and r['anim']=='idle'),None))
    else:
        expired=up['received']-up['at']>8000/60
        report.update(alreadyExpiredAtDOM=expired,firstSampleInsideWindow=after[0]['observed']-up['at']<=8000/60,
          visibleStartSteps=[r['step'] for r in active if r['anim']=='start'])
    return report
def compare_native(d,summary):
    buf=(JOINT/'native.jsonl.gz').read_bytes()
    assert sha(buf)=='dab9915056462ccbd065177f4a331b21a7beb6f2eb3df841d35e831e229a1438'
    hand=next(x for x in map(json.loads,gzip.decompress(buf).splitlines()) if x['config']['scenario']=='hand')
    assert hand['config']['source']==read(JOINT/'lineage.json')['source']
    matches={}
    for item in summary['actions']:
        case={'dodge-right':'side','dodge-left':'mirror','q-right':'repeatQ'}.get(item['name'])
        if not case:continue
        start=next(k['from'] for k in hand['cases'] if k['name']==case)
        same,angle,dx,dz=[],[],[],[]
        a=hand['rows'][start-1]
        press=next(e for e in d['events'] if e['step']==item['actionEdge'] and e['type']=='pointerdown' and e['key']!='stick')
        for row in d['rows']:
            offset=row['step']-press['step']
            if offset<=0 or row['step']>item['verifiedIdleStep']:continue
            ref=hand['rows'][start+offset-1]
            assert ref['phase']==case
            same.append(ref['anim']==row['anim'] and abs(ref['age']-row['age'])<1e-7)
            angle.append(abs(ref['body'][0]-row['modelYaw']))
            dx.append(abs(vector(a,ref)[0]-vector(press,row)[0]))
            dz.append(abs(vector(a,ref)[2]-vector(press,row)[2]))
        matches[case]=dict(displaySamples=len(same),animationAndAgeMatches=sum(same),
                           largestDisplayAngleErrorDeg=rounded(math.degrees(max(angle))))
        if case!='repeatQ':
            matches[case].update(maximumRelativeXError=rounded(max(dx)),maximumRelativeZError=rounded(max(dz)))
    return matches

def summarize():
    meta=read(C/'lineage.json')
    j=read(JOINT/'lineage.json')
    assert meta['shipping']==j['shipping'] and meta['base']==j['base'] and meta['patch']==j['patch']
    assert meta['proof']['source']==j['source'] and meta['changed']==list(j['changed'])
    assert meta['patch']==sha((P/'forge/c03-mirror-joint/joint.patch').read_bytes())
    r,s,manifest,launcher=files()
    proof=meta['proof']
    assert proof['verified'][-1]=='OK 101 '+manifest and proof['launcher']==launcher
    assert proof['sourceFiles']==861 and proof['effective']==57 and proof['pins']==87 and proof['typecheck']
    assert proof['entries']==101 and proof['identicalAssets']==70 and proof['storage']==30 and proof['rejected']==6
    assert meta['driver']==sha(s.encode()) and meta['guard']==sha(r.encode()) and r.count('--nonblock')==1
    assert meta['sameLauncherExceptManifest'] and not proof['flagsAdded']
    status=(C/'render-status.log').read_text()
    assert status.count('Opening one fresh Mirror Web entry.')<=1
    raw=gzip.decompress((C/'web.json.gz').read_bytes())
    assert sha(raw)==meta['trace']
    d=json.loads(raw)
    summary=dict(status='HOLD',capture=meta['record'],attempts=status.count('Opening one fresh Mirror Web entry.'),
        browserClosed='Closed the test browser.' in status,actions=[],
        notRun=['Android hardware','human feel','phone FPS','enemy lock / hit','rail journey'])
    if meta['record']!='complete':
        summary['reason']=d.get('failure') or 'No complete trace. Check render status and available journal.'
        return summary
    assert summary['browserClosed'] and summary['attempts']==1 and all(meta['journalMatches'].values())
    assert d['fresh'] and d['entry']=='https://appassets.androidplatform.net/index.html'
    assert d['manifest']==manifest and d['driver']==meta['driver'] and not d['errors'] and not d['failure']
    assert d['engine']=='78af8b346e62fd075f14f898754c867a217302095cac0efb5560f9307aff3121'
    a=d['initial']
    assert a['screen']==[844,390] and a['dpr']==1 and a['courtSkills'] and a['bones']==65 and a['clips']==28
    assert a['services']==3 and math.hypot(a['p'][0],a['p'][2]-115)<.1
    assert all(p['visible'] for p in a['points'].values())
    rows,events=d['rows'],d['events']
    summary.update(loaded=d['loaded'],rows=len(rows),events=len(events),trustedTouch=sum(
        e['trusted'] and e['source']=='touch' for e in events),start=a['step'],last=rows[-1]['step'],
        browserErrors=len(d['errors']))
    last=a['step']
    for n,x in enumerate(rows,1):
        assert x['n']==n and 0<=x['step']-last<=6 and x['guarded'] and x['buffers']==[True,True]
        assert x['quality']==2 and not x['adaptive'] and x['renderer']['calls']>0 and x['renderer']['triangles']>0
        last=x['step']
    assert summary['trustedTouch']==len(events) and len(d['marks'])==3*len(d['phases'])
    offset=0
    for i,(name,axis,button,minSteps) in enumerate(d['phases']):
        begin,cmd,end=d['marks'][3*i:3*i+3]
        assert begin['name']==cmd['name']==end['name']==name and begin['begin']==offset
        ev=events[offset:end['end']]
        offset=end['end']
        assert end['step']-ev[-1]['step']>=minSteps and begin['step']<=ev[0]['step']
        assert [k[0] for k in cmd['schedule']]==(['touchStart','touchMove']+(['touchStart'] if button else [])+['touchEnd'])
        assert ev[0]['key']=='stick' and ev[0]['type']=='pointerdown'
        for e in ev:
            assert e['step']==rows[e['after']-1]['step']
            if e['type'] in ('pointerdown','pointermove'):
                k='center' if e['key']=='stick' and e['type']=='pointerdown' else axis if e['key']=='stick' else e['key']
                point=a['points'][k]
                assert (point['x'],point['y'])==(e['x'],e['y'])
        current=[x for x in rows if begin['step']<x['step']<=end['step']]
        summary['actions'].append(measure(current,ev,name,axis,button))
    assert offset==len(events)
    summary["comparedWithJoint"]=compare_native(d,summary)
    return summary

if __name__=='__main__':
    got=summarize()
    if sys.argv[1:]==['--save']:
        (C/'result.json').write_text(json.dumps(got,ensure_ascii=False,indent=2)+'\n')
    elif len(sys.argv)!=1:raise SystemExit("check.py [--save]")
    assert got==read(C/'result.json')
    print(got['capture'],len(got['actions']),'touch sequences. HOLD.')
