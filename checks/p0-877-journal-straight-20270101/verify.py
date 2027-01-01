"""Offline audit of the committed evidence. No game data or browser required."""
from pathlib import Path
import hashlib,json,math,sys
if not __debug__:raise SystemExit('assertions required')
base=Path(__file__).resolve().parent
def load(n):return json.loads((base/n).read_bytes())
def seq(n):return list(map(json.loads,(base/n).read_bytes().splitlines()))
def h(n):return hashlib.sha256((base/n).read_bytes()).hexdigest()
meta,app,source,checked=[load(t+'.json')for t in ('build','launcher','source','compare')]
assert source['source']==meta['source']==app['source']==checked['source']=='c0fb5bfd4628709bbc3461ce0abe12157bc0927561c21bfab7c96801d4a0831d'
assert meta['manifest']==app['web']==checked['web']=='b571493a29fe120239530cf64058295e7b2cf7554e58e7fbf815bd73e974c9e1'
assert meta['sourceFiles']==877 and meta['pins']==103 and meta['effective']==57 and meta['flagsAdded']==[]
assert meta['typecheck']and meta['identicalAssets']==70 and meta['storage']==30 and meta['rejected']==6
assert meta['chunks']==meta['reachable']==29 and meta['entries']==101 and meta['direct']
assert source['journalRuntimeCrossChecked'] and source['unchangedAgainstJournal']==875 and source['pinnedDependencies']==3234
assert source['reverseStack']==[source['source'],source['journalSource'],source['oldSource']]
assert source['straightSHA']==h('straight.patch')=='ebb935bf88055a1d6987224e0088406ccd77caf3351f5c064080ae16636ea552'
assert source['patchSHA']==h('journal.patch')=='bb553a1b8b72df2b56738a35c25fa83c9e6315090a3a40aec79c0ebc87073184'
assert set(source['straight'])=={'src/cartography/m02-transfer-native-fixture.ts','tools/m04-69.mjs'}
assert set(source['journalChanges'])|set(source['straight'])==set(source['changed'])
for k,v in source['journalChanges'].items():
 if k not in source['straight']:assert source['changed'][k]==v
apply,undo=seq('rollback.jsonl')
assert apply['input']==undo['output']==source['journalSource'] and apply['output']==undo['input']==source['source']
assert apply['mode']=='apply' and undo['mode']=='reverse'
for k,v in source['straight'].items():
 assert apply['changes'][k]==[v['old'],v['new']]==undo['changes'][k][::-1]
assert all(x['otherIdentical']==875 and x['files']==877 and x['duplicateRefused']for x in [apply,undo])
for k,label in [('journalDelta','assets/m02-unified-yard.local.js'),('straightDelta','assets/index.js')]:
 delta=checked[k]
 assert delta['allCompared']==101 and delta['rawEqual']==86 and len(delta['onlyBuiltReferences'])==14
 assert delta['otherDifferences']==[label]
assert checked['journalDelta']['originalWeb']==source['journalWeb']
wiring=load('wiring.json')
assert wiring['newSource']==source['source']and wiring['newMain']==meta['indexSHA'] and wiring['identicalStyle']==meta['cssSHA']
assert wiring['sameStepAndObservationExceptCompletion']and set(wiring['menus'])=={'windward','cascade','roost','aerie','brook'}
assets=load('files.json');assert h('files.json')==checked['filesSHA']==wiring['launcherTable']
assert len(assets)==app['directFiles']==121 and assets['play.mjs']==app['launcher']
assert assets['desktop-save.mjs']==app['port']and assets['Play-High.cmd']==app['cmd']
assert assets['web/'+app['index']]==meta['indexSHA']and assets['web/'+app['css']]==meta['cssSHA']
assert sum(k.startswith('runtime/')for k in assets)==17 and sum(k.startswith('web/')for k in assets)==101
manifest=load('manifest.json')
assert {k[4:]:v for k,v in assets.items()if k.startswith('web/')}=={r['name']:r['sha256']for r in manifest}
assert hashlib.sha256(json.dumps(manifest,ensure_ascii=False,separators=(',',':')).encode()).hexdigest()==meta['manifest']
assert sum(f['bytes']for f in manifest)==28329216 and checked['directBytes']==36168082
route,station=load('route.json'),load('station.json')
assert all(x['pin']['observed']==meta['manifest']and x['pin']['main']==meta['indexSHA']for x in (route,station))
assert [x[0]for x in route['solves']]==list(range(1,111))
assert len(route['steps'])==108 and len(route['callbacks'])==len(route['frames'])==checked['sameRouteSamples']==18
assert checked['sameSolverSequence']==110 and sum(2*s[2]for s in route['solves'])==1351088
byname={f['stage']:f for f in route['frames']}
for f in byname.values():
 assert f['vehicles']==5 and f['lifts']==2 and f['buffers']==[True,True] and f['steps']==f['restored']
 assert f['quality']==2 and f['resolution']==1 and f['size']==[1280,720] and f['bones']==65 and f['clips']==28
 assert f['rail']==[False,True,True,True,False,False] and f['grounded'] and f['bodies']==627
 assert f['colliders']-f['sealed']+f['active']-5-f['masked']==f['solver']
 assert sum(k[0]for k in f['passes'].values())==f['renderer']['calls']
 assert sum(k[1]for k in f['passes'].values())==f['renderer']['triangles']
assert [byname[t]['solver']for t in ('meadow-idle','cave-idle','cave-walk-5','return-idle')]==[5548,5603,5672,5646]
assert [byname[t]['layer']for t in ('birth','cave-idle','return-idle')]==['L0','L-1','L0']
assert all(m[3]>1.9 for m in route['actions']if m[0]=='KeyW')
p=route['evidence']
assert p['count']==p['registered']==19374 and p['others']==19360 and p['noWrites']and p['semantics']
assert p['meshes']==82 and p['instances']==2313 and p['edges']==7 and p['unchangedCurved']==90 and p['altered']==14
assert p['otherHash']=='0be6bbd20c09c46ab5b596d5aaf802a67bf74938835eef60d039986ccf341a9f'
assert p['renderHash']=='3f00ade053543f1acc0618131e2a26975a5af095f5ae4d96eb6a48ad4f2155e6'
edge=route['boundaries'];w=edge['origin'];alt=w['alternate']
assert edge['actorUnmoved']and edge['centerRestored']and len(edge['station'])==3 and all(t['stand']and t['restorable']for t in edge['station'])
assert edge['blocked']==[True,True,True,False]and edge['deny']==[['outside',True],['lake',True],['invalid',True]]
assert w['probe']['index']==69 and w['probe']['inside']and not w['clear'] and w['recovery'] is None
assert alt['accepted']and alt['offset']>2.5 and math.isclose(alt['offset'],math.dist(alt['p'],w['probe']['foot']))
s=station
assert s['final']['steps']==s['end']==s['final']['restored']==1221 and s['start']==s['final']['bypass']==0
assert s['guards']==[5,2,[True,True]]and s['high'] and s['missing']==[]and s['probes']==1
assert s['beforeCopy']==s['afterCopy']=={'v':2,'notes':0} and s['saveUnchanged']and s['inputs']==118
assert s['inputSha']=='abe66fb916a2561a1f01a54b4f412e68a7bbcebb0906d8e94407758024d812d8'
assert len(s['steps'])==len(s['calls'])==s['frames']==checked['sameStationSamples']==260
assert s['frameSha']=='2e3bfe4cc4229cf614dfc723e0536dce6234527b30642417e31ae79603778040'
assert len(s['recovery'])==15 and all(hit[1] and hit[2]=='deck'and hit[3]>=.96 for hit in s['recovery'])
events={e[0]:e for e in s['events']}
assert list(events)==['passenger','deploy','plate','aisle','bench','sit','seated','stand','exit','platform','retract','off']
assert events['deploy'][9:12]==[0,'brake',False]and events['deploy'][-1]>18
assert events['plate'][11]and events['aisle'][13]and events['bench'][13]
assert events['seated'][3:6]==[True,True,False]and events['seated'][8]=='seated'
assert events['platform'][3:6]==[True,False,True]and events['platform'][12]
assert events['off'][9:13]==[0,'brake',False,True]
assert all(x[9]==0 and x[10]=='brake'for x in s['steps']if x[11])
assert all(x[4]==1 and x[5]==1 for x in s['steps']if x[8]=='walk'and x[7]=='calling')
assert all(x[11]==False and x[7]=='calling'for x in s['steps']if x[9]and x[9]>0)
assert s['steps'][-1][15:]==[163609,91]
assert all(x[4]==1 and x[5]==1 for x in s['steps']if x[8]=='walk')
assert len([x for x in s['steps'] if x[9] and x[9]>0])==114
resume=load('resume.json')
assert resume['priorWeb']==source['journalWeb'] and resume['web']==meta['manifest']
assert resume['privateSlotMatched']and resume['originalDatabaseUnchanged']and resume['otherProgressAndMirrorUnchanged']
assert resume['initial']==resume['exit']==['windward','aerie','cascade','roost','brook']
assert len(resume['samples'])==4 and resume['gapM']<.18 and resume['panel']['heading']=='已收录 · 芦汀见鹿'
assert any('重访芦汀'in v for v in resume['panel']['buttons'])
assert all(f['ground']and f['q']==2 and not f['adaptive']and f['vehicles']==5 and f['lifts']==2 and f['buffers']==[True,True]and f['locked']and f['n']==f['restored']for f in resume['samples'])
assert math.isclose(math.dist(resume['samples'][-1]['p'],resume['sourcePose']),resume['gapM'])
print('PASS exact journal + straight sources, reverse, compiled files, five retained field notes, 110 solves, 1221 station steps and legal landing guards.')
