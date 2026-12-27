"""Cross-check public receipts independently. Run native107.py to reproduce the actual play tests."""
from pathlib import Path
from copy import deepcopy
import json,math,hashlib
if not __debug__:raise SystemExit('use assertions')
H=Path(__file__).resolve().parent
def sha(p):return hashlib.sha256(p.read_bytes()).hexdigest()
def check(d):
 base='dca786730f968879a06f839a26b68c697d42f74e'
 on,off,rb=(d[k] for k in ['on','off','rollback'])
 assert d['source']['base']==base and d['source']['authorizedSource96']==on['base'] and d['source']['baselineWeb']==rb['web']
 assert all(q['base']==on['base'] and q['mode']==n and q['tsc'] and q['reverseVerified'] and q['files']==853 and q['fixed']==70 and q['webFiles']==101 and q['storage']==30 and q['rejected']==6 for n,q in zip(['on','off','rollback'],[on,off,rb]))
 assert on['base']==rb['candidate']=='df70ea270ad09bda48cb0c152b67d7cffeb610029268c16fbeee299f8c40ed7b'
 assert set(on['changed'])=={'src/cartography/m02-transfer-native-fixture.ts','tools/m04-69.mjs'}
 assert list(off['changed'])==['src/cartography/m02-transfer-native-fixture.ts'] and not rb['changed']
 assert rb['patch']==on['patch']==sha(H/'candidate.patch')=='9f8e38a204e6995788c4ec5279255cf9865ec283b2a1140aeaa3d806ea1996e8'
 assert on['flags']==37 and on['effective']==54 and rb['sameAsStock']==101 and rb['identicalOfflineEntry']
 assert rb['web']=='c16f9b67457dad59685f276dfc8d808086eacafcf01af9d2230f3d2b188ce83a'
 assert off['flags']==rb['flags']==36 and off['effective']==rb['effective']==53
 assert d['disabled']['run']['source']==off['candidate'] and d['disabled']['sameExceptTime'] and d['disabled']['sameReadyAndPlatform']
 assert d['disabled']['steps']==743 and d['disabled']['webIdenticalOff']==off['sameAsStock']
 assert d['rejected']['rejected']==d['prior-readback']['head'] and not d['rejected']['allowedThrough']
 assert d['prior-readback']['base']==d['prior2-readback']['base']==base
 c=d['census'];assert c['baseline']==base and len(c['changed'])==6 and c['untouchedEdges']==7
 assert sum(q['old'] for q in c['changed'])==1404 and all(q['new']==5 and q['edge'].split('.')[0] in ('platform','surface','passenger-store') for q in c['changed'])
 assert math.isclose(sum(q['length'] for q in c['changed']),c['segmentMetres']) and c['segmentMetres']==41.8
 assert c['activeReduction']==1374 and all(c['A']['world'][k]-c['B']['world'][k]==1374 for k in ('enabled','enabledStatic','noParent','total'))
 assert c['same']['regions']==dict(original=2313,batches=53,batched=2284,cellM=16) and c['same']['visualMeshes']==403
 assert c['same']['forge']==106 and sum(c['same']['loaded'].values())==1086
 assert all(c['A']['groups'][k]==c['B']['groups'][k] for k in c['A']['groups'] if k not in ('fixed.steel','fixed.tie','fixed.bed'))
 n=d['near'];assert n['grounded']==n['ticks']==743 and n['active']==106 and n['noGuardFallback'] and n['goodBuffers']==2 and n['oldKeys']==8
 assert n['control'][3]['cmd']=='brake-both' and n['control'][3]['blocked'] and not n['control'][4]['blocked']
 assert d['brake']['sameExceptTimesAndColliderCounts'] and all(d['far'][k] for k in ['inputsEqual','outputsEqual','interlocksEqual'])
 assert all(d['ride']['same'].values()) and all(d['repeat']['same'].values())
 w=d['web'];assert w['quality']==2 and not w['adaptive'] and w['images']['idle']['changedPixels']==0 and w['samePrefix']['steps']>=24
 for v,fixed,src in [('A',2549,on['base']),('B',1175,on['candidate'])]:
  g=c[v]['groups'];assert sum(q for k,q in g.items() if k.startswith('fixed.'))==fixed and g['fixed.support']==100 and g['attached.steel']==852
  for name in ['walk','ride','repeat','brake','far']:
   run=d[name][v]['run']
   assert run['source']==src and run['variant']==v and run['scene']==name and run['status']=='MEASURED' and run['entry']==rb['web']
  assert n['runs'][int(v=='B')]['source']==src
  b=d['brake'][v]
  assert b['speedBefore']>.65 and b['command']=='brake-both' and b['stopSteps']==1 and b['firstZeroTick']==b['intrusionTick']<b['clearTick']
  assert b['speedOnFirstBrake']==0 and b['restThroughEnd'] and b['bothBrakesConfirmedNextStep'] and b['cancelled'] and not b['guardFallback']
  foot=d['walk'][v];assert foot['checkCount']==foot['successful']==60 and foot['edges']==6 and foot['groundAfter'] and foot['health']==100
  for k in ('cross-joint','over-far-rail'):
   r=foot['sections'][k];assert r['steps']==r['grounded'] and not r['wall']
  for k in ('ride','repeat'):
   r=d[k][v];assert r['active']==[106] and r['high']==2 and r['guardFallback']==0 and r['run']['ticks']==5063
   assert r['metrics']['all']['readCount']==904124 and r['metrics']['occupied']['step']['n']==2194
  r=d['ride'][v]
  assert not r['drive']['lastFault'] and r['drive']['headChecks']==79224 and r['drive']['shapeChecks']==13204 and r['drive']['motion83']['surveyMiss']==0
  assert r['route']['same'] and r['route']['unchangedMine'] and r['route']['lockedTicks']==2194 and 37.47<r['route']['occupiedM']<37.49
  assert r['path']['noRescueWarp'] and r['milestones']['jump-landed']==5063 and not any(r['feet'].values())
  for k in ('motion','steady'):
   f=d['far'][v][k];assert f['step']['n']==216 and f['obstacleCount']==216*304
  for section in [d['repeat'][v]['metrics']['all'],d['repeat'][v]['metrics']['occupied'],d['far'][v]['motion'],d['far'][v]['steady']]:
   assert all(section[k]['n']==section['step']['n'] and 0<section[k]['p50']<=section[k]['p95']<=section['step']['p95'] for k in ['step','solver','query'])
  f=w[v];assert f['source']==d['web-identity']['test'+v] and d['web-identity']['proof'+v]['reversed']
  assert f['frames']==23 and f['groundTicks']==sum(f['counts'].values())==f['metrics']['total']['n']==f['metrics']['solver']['n']==f['metrics']['readMs']['n']
  assert f['active']==106 and f['colliders']==c[v]['world']['total'] and f['bodies']==1414 and f['buffers']==2 and f['guards'] and f['errors']==0
def main():
 d={p.stem:json.loads(p.read_bytes()) for p in H.glob('*.json')}
 check(d)
 mutations={'census.B.groups.fixed/steel':1098,'walk.B.successful':59,'walk.B.sections.cross-joint.grounded':0,
   'ride.B.drive.lastFault':'empty-motion','repeat.B.metrics.all.solver.n':0,'brake.B.restThroughEnd':False,
   'web.B.active':7784,'web.B.buffers':1,'near.oldKeys':7,'far.interlocksEqual':False,
   'disabled.sameReadyAndPlatform':False,'rollback.sameAsStock':86}
 for path,bad in mutations.items():
  test=deepcopy(d);target=test;*parts,key=path.split('.')
  for k in parts:target=target[k]
  key=key.replace('/','.')
  assert target[key]!=bad
  target[key]=bad
  try:check(test)
  except AssertionError:continue
  raise AssertionError('accepted '+path)
 print('OK',len(mutations),'inconsistent summaries rejected. Performance and release HOLD.')
if __name__=='__main__':main()
