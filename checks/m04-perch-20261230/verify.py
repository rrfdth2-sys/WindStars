"""Read back only the published evidence. No installation or profile required."""
from pathlib import Path
import json,hashlib,sys,math
if not __debug__:raise RuntimeError("Assertions required")
here=Path(__file__).resolve().parent
previous=Path(sys.argv[1]).resolve() if len(sys.argv)==2 else here.parent/'m04-ecology-mirror-20261230'
pin=lambda f:hashlib.sha256(f.read_bytes()).hexdigest()
get=lambda f:json.loads(f.read_bytes())
for line in (here/'SHA256SUMS').read_text().splitlines():
 h,n=line.split('  ')
 assert Path(n).name==n and pin(here/n)==h,n
assert {p.name for p in here.iterdir() if p.is_file()}=={'SHA256SUMS'}|{l.split('  ')[1] for l in (here/'SHA256SUMS').read_text().splitlines()}
a,g,d,s,u=[get(here/(k+'.json')) for k in ('audit','geometry','delta','sight','contracts')]
a0,g0,u0=[get(previous/(k+'.json')) for k in ('audit','geometry','contracts')]
assert d['parent']=='c29dc7d1d8ef84c679fb2dc1af0d307aa476d8b3'
assert d['originalPatch']==a0['patchSHA256']==pin(previous/'bower.patch')
assert d['delta']==pin(here/'perch.patch')=='01fec6cb0aaee40a45a1c31ffdc95d0ae354218e4573fb7536109655e3c23731'
assert d['composedPatch']==a['patchSHA256']
changed={k for k,v in d['before'].items() if d['after'][k]!=v}
assert changed=={'src/preview/m04-tour/bower-art.ts','src/preview/m04-tour/bower-forge.json','tools/m04-69.mjs'}
assert changed=={l[6:] for l in (here/'perch.patch').read_text().splitlines() if l.startswith('+++ b/')}
for item in a,d:assert all(item[k] for k in ('reverseExact','reapplyExact','duplicateRejected'))
assert a['sourceSHA256']=='7a52bc4f467979098a864d05783785f736779d06c5b6c3e8a840d8287f9cb2f7'
assert a['verify']==['OK 101 '+a[k] for k in ('baseWeb','manifest')]
assert a['fixedAssets']==70 and a['tsc']==0 and a['reachable']==29 and a['isolatedProfile']
assert a['deltaWebBytes']-a0['deltaWebBytes']==116
assert a['guards']==[87,90] and a['storageTests']==30 and a['rejectedBeforeRead']==6
assert {k for k,v in a.items() if a0[k]!=v}=={'manifest','sourceSHA256','patchSHA256','launcher','verify','deltaWebBytes'}
assert u==u0 and u['count']==len(set(u['cases']))==27
for k in ('source','spine','roots','triangles','addedBufferBytes','movingBufferBytesPerPose','visibility','idleWrites','flightDuration','staticPlantMinAbsX'):
 assert g[k]==g0[k],k
assert g['poses'][0]==g0['poses'][0] and g['tips'][0]==g0['tips'][0]
assert g['boundsChecks']==101 and g['sharedFernPreserved']
assert g['triangles']==5564 and g['addedBufferBytes']==495260 and g['idleWrites']==0
assert s['originalBudget']==s['candidateBudget']
assert s['candidateBudget']['byMesh']==[x['triangles'] for x in g['objects']]==[3738,1440,386]
assert s['candidateBudget']['batches']==3 and s['sameBuffersOutsideGoldStem']
assert s['changedFlowerVertexRange']==[624,1248] and s['fieldCount']==11214
assert s['photoSHA256']==pin(previous/'after-landed.jpg')
assert pin(previous/'after.json')=='e9b548456d06221b0fa7afeecfdafbeb8684e1ad450f0e759f480b43ec83a2f4'
old=get(previous/'after.json')
landed=next(x for x in old['states'] if x['label']=='landed')
assert s['foot']==landed['p'] and s['frame']==landed['frame']
assert s['phaseCount']==48 and s['pitch']==.363
for name,geo in [('before',g0),('candidate',g)]:
 r=s[name]
 assert len(r['fractions'])==48 and min(r['fractions'])==r['min']
 assert abs(sum(r['fractions'])/48-r['mean'])<.001
 assert math.dist(geo['poses'][-1],r['xyz'])<.001
 assert math.dist(geo['tips'][-1],r['contact']['flower'])<.001
 assert all(a<=u<v<a+b for (u,v),a,b in zip(r['bounds'],s['region'][:2],s['region'][2:]))
assert s['candidate']['contact']['tipGapMM']<5 and s['candidate']['clearCentre']==s['candidate']['contact']['tailPhases']==48
assert s['candidate']['min']>.9 and s['before']['min']<.1
assert len(s['nearby'])==5 and all(r['candidate']['mean']>r['before']['mean'] for r in s['nearby'])
assert min(r['candidate']['min'] for r in s['nearby'])==.687
assert min(r['candidate']['centre'] for r in s['nearby'])==34
print('Verified c29dc7d delta, bounded scene change, 27 contracts, 101 entries and 48 projected wind phases.')
live=get(here/'web.json')
status=get(here/'status.json')
assert live['manifest']==a['manifest'] and live['launcher']==a['launcher']
assert live['engine']==old['engine'] and live['entry']==old['entry']
assert live['viewport']==old['viewport']==dict(width=992,height=600)
assert live['driver']==pin(here/'walk.mjs') and live['fresh'] and live['mode']=='after'
assert status['sessions']==1 and status['limitSeconds']==690 and status['hardware']=='NOT RUN'
assert status['sourceRecordSHA256']==pin(here/'web.json')
states={q['label']:q for q in live['states']}
spawn=states['spawn']
assert {k for k in spawn if spawn[k]!=old['states'][0][k]}=={'time'}
assert spawn['frame']==42 and spawn['renderer']==dict(calls=4598,triangles=6233546)
for q in live['states']:
 assert q['frame']==q['restored'] and not (q['fallback'] or q['bypass'] or q['lost'] or q['busy'])
 assert q['offline'] and q['locked'] and q['buffers']==[1,1]
 assert q['quality']==2 and q['canvas']==[992,600] and q['weather']==0
 if q['label']!='spawn':assert not q['flow'] and not q['auto']
assert all(not e['trusted'] for e in live['events'][:3])
assert all(e['trusted'] for e in live['events'][3:])
if 'tilt' in states:
 assert [[615,272,2],[615,334,2]]==[e.get('xy') for e in live['events'] if e.get('xy',[0,0,0])[2]==2]
old72=next(x for x in old['states'] if x['frame']==72)
assert {k for k in old72 if old72[k]!=states['tilt'][k]}=={'label','time'}
assert old72['renderer']==dict(calls=4311,triangles=5851795)
if 'choose' in states:
 assert '沿花坡寻蓝蝶' in live['menus'][0]
 assert any(e.get('key')=='KeyM' and e['type']=='keydown' for e in live['events'])
if 'depart-edge' in states:
 assert any(e.get('type')=='click' and '沿花坡寻蓝蝶' in e.get('label','') for e in live['events'])
if 'hint-蓝蝶落在金盏' in states:
 q=states['hint-蓝蝶落在金盏']
 assert '蓝蝶落在金盏' in q['route'] and q['grounded'] and q['hour']=='12:00'
 assert [e['type'] for e in live['events'] if e.get('key')=='KeyW'][:2]==['keydown','keyup']
 assert math.dist(q['p'],[0,14.12,107])<1.5
assert all(e.get('key')!='KeyS' for e in live['events'])
model=s['lastFootModel']
assert model['step']==live['path'][-1][0]==204 and model['foot']==live['path'][-1][1:4]
assert not live['images'] and status['comparison']=='HOLD' and live['closed'] and live['status']=='HOLD' and status['exitCode']==124
assert not status['observedTakeoff'] and not status['observedLanding']
assert len(model['candidate']['fractions'])==48 and model['candidate']['mean']>model['before']['mean']
assert [model[x]['clearCentre'] for x in ('before','candidate')]==[36,35]
assert [model[x]['mean'] for x in ('before','candidate')]==[.704,.845]
assert status['rawStatus']==live['status'] and status['lastState']==live['states'][-1]['label']
assert status['lastObservedXYZ']==live['path'][-1][1:4] and status['lastObservedStep']==live['path'][-1][0]
assert status['lastHint']==live['path'][-1][-1]
assert status['observedTakeoff']==any('蓝蝶起飞' in x[-1] for x in live['path'])
assert status['observedLanding']==any('蓝蝶落在金盏' in x[-1] for x in live['path'])
assert status['keyboardW']==[e['step'] for e in live['events'] if e.get('key')=='KeyW']
assert 'depart-edge' in states and status['mapSelected'] and status['keyboardW'][0]==78
path=[r for r in live['path'] if r[0]>=78]
toWatch=[x for x in path if x[0]<=186]
assert len(toWatch)==19 and toWatch[-1][0]==186 and status['keyboardW'][:2]==[78,186]
assert next(x[0] for x in path if '站稳看花' in x[-1])==174
assert round(sum(math.dist(a[1:4],b[1:4]) for a,b in zip(toWatch,toWatch[1:])),2)==9.07
assert all(a[0]<b[0] and math.dist(a[1:4],b[1:4])<.60 for a,b in zip(path,path[1:]))
print('Native path',len(path),'points',round(sum(math.dist(a[1:4],b[1:4]) for a,b in zip(path,path[1:])),3),'m')
if 'landed' in live['images']:
 img=here/'landed.jpg'
 assert img.is_file() and live['images']['landed']==dict(bytes=img.stat().st_size,sha256=pin(img))
 assert 'hint-蓝蝶落在金盏' in states
 if 'landed' in states:
  assert states['landed']['hour']==landed['hour'] and states['landed']['route'].find('蓝蝶落在金盏')>=0
  assert round(math.dist(states['landed']['p'],landed['p']),6)==status['footDeltaM']
else:
 assert not (here/'landed.jpg').exists() and status['comparison']=='HOLD'
if status['exitCode']==124:assert status['comparison']=='HOLD'
if status['comparison']!='HOLD':
 assert not live['errors'] and live['closed'] and live['status']=='CLOSED'
 assert status['exitCode']==0 and status['footDeltaM']<.1 and 'landed' in live['images']
print('Matched step 42',spawn['renderer'],'Last sample',list(states)[-1],'Image comparison',status['comparison'])
