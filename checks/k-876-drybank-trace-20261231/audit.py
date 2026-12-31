"""Validate the original public receipts and, optionally, the two private CPU records.
python3 -B audit.py [private_sample_directory]
This reads existing evidence. It is not a game, browser, Android or performance test.
"""
from rebase import *
from math import dist
def audit(samples=None):
 def load(f):return read(here/(f+'.json'))
 s,a,b,n=map(load,('source','assets','build','native'))
 r=load('route');c=r['storage'];meta=s['rebase']
 assert s['drybankZip']==DRY and s['traceZip']==TRACE and s['patchedFile']==a['travel']==BANK
 assert s['source']==b['source']==n['source']==r['source']==ROOT
 assert s['web']==a['original']==b['raw']==n['raw']==r['raw']==WEB
 assert b['observed']==a['manifest']=='cc236e9da085a8a5bcd39548bcda4fb121fad839e137cb1a6c6618355f1df717'
 assert n['observed']==r['native']=='d38aa694b07507aa382842a9935fc1c1e98b20632e58d101b7008814e8cfad76'
 assert s['files']==876 and s['locks']==102 and s['flags']==b['flags']==n['flags']==57
 assert s['noGameSourceChange'] and s['exactBackAndForth'] and not s['overlapWithProbe']
 assert a['assetFiles']==b['files']==101 and a['publicUnchanged']==b['fixed']==70
 assert a['fixedManifest']==FIXED and a['qaHooksAbsent'] and not a['apk']
 assert a['settings']==b['proof']==n['proof']==SETTINGS
 assert sorted(load('delta'))==meta['changed'] and meta['patch']==h(here/'drybank.patch')==PATCH
 assert all(meta[k] for k in ('reapplied','duplicateRefused','exactReverse','bridgeTransportUnchanged'))
 assert not r['errors'] and r['probes']==1 and r['syntheticClicksIgnored'] and not r['defaultCapture'] and not r['defaultGpu']
 assert r['settings']==dict(quality=2,scale=1,adaptive=False)
 assert c['sentinels']==c['untouched']==13 and c['oldAccess']==0
 assert c['dbOpen']==[['windstars.content.1.drybank876-trace1',1]]
 assert c['allUnderPrefix'] and c['primary'] and c['progressStable'] and c['legacyMirrorStable']
 assert all(ok for _,_,ok in c['access']) and len(c['access'])==c['reads']+c['writes']==28
 assert sum(q[0]=='getItem' for q in c['access'])==c['reads']==21
 actions=r['actions'];rows=r['rows'];assert len(actions)==8 and len(rows)==38
 assert [q['step']for q in actions]==[30,30,31,169,169,170,212,218]
 assert [q['record']for q in actions]==[False,False,True,False,False,True,False,False]
 assert actions[0]['name']=='spawn' and actions[-1]['name']=='done'
 first,last=[actions[i]['save'] for i in (0,-1)]
 assert first['level']=='L0' and last['level']=='L-2' and first['slot']!=last['slot']
 for key in ('backup','progress','prefs'):assert first[key] and first[key]==last[key]
 for q in actions+rows:
  assert q['step']==q['solver']==q['restored'] and q['vehicles']==5 and q['lifts']==2
  assert q['buffers']==[True,True] and q['cap'] and q['hp']==100 and q['ground'] and not q['air']
  assert q['gpuLabel']=='GPU 计时关' and q['total']==7784
 assert all(not q['record']for q in rows if q['label']in ('idle','map','stopped'))
 cases=[('night-recess','潮汐祭场',23),('east-channel','琉璃暗河',7)]
 wire=load('wire')['results'];negative=load('negative')
 assert len(r['diagnostics'])==len(wire)==2 and len(r['dataFields'])==15
 checks=0
 for i,(slug,region,count)in enumerate(cases):
  d=r['diagnostics'][i];w=wire[i];v=negative[slug]
  choose,at,stop=actions[1+3*i:4+3*i]
  assert d['slug']==slug==w['name'] and choose['marker']=='windstars.base.water.'+slug
  assert choose['dialog'] and choose['layers']==['L-2','L-1','L0','L+1','L+2']
  assert not at['dialog'] and at['step']==choose['step']+1
  assert d['level']==at['save']['level']==stop['save']['level']=='L-2'
  assert d['actual']==stop['p'] and dist(d['actual'],d['expected'])<.15
  assert d['reason']=='travel' and d['status']=='manual' and not d['complete']
  assert d['record']=='D876-A01' and d['firstAfterTravel']==0
  group=[q for q in rows if q['label']==slug]
  assert d['frames']==len(group)==len(d['matched'])==count and d['fixed']==count*6
  assert d['firstOwner']==at['step']+6 and d['lastOwner']==stop['step']
  assert d['bytes']==w['bytes'] and w['javaByteEqual'] and d['sha256']==w['sha']==v['body']
  assert v['current'] and all(v[k] is False for k in ('previousBuild','previousSource','previousRecorder','mismatchedRecord'))
  chunks=(w['bytes']+24575)//24576
  assert [x[0]for x in w['commands']]==['begin']+['chunk']*chunks and w['replies']==['next']*chunks+['picker','written']
  assert w['statuses'][-1]==load('ui')['notices']['written'] and w['streamFailuresChecked']==['null','write','flush','close']
  if samples:
   p=samples/(slug+'.json')
   assert h(p)==d['sha256'] and p.stat().st_size==d['bytes']
   j=read(p)
   assert j['source']==ROOT and j['build']=='DryBank-876' and j['recorder']==d['record']
   assert j['reason']=='travel' and j['status']=='manual' and j['schema']=='windstars.cloudbrook.frame.v1'
   assert len(j['frames'])==count and len(j['jumps'])==1 and j['jumps'][0]['ownerSteps']==at['step']
   assert not j['support']['gpuRequested'] and j['stats']['validGpuFrames']==0
  for index,(q,m) in enumerate(zip(group,d['matched'])):
   assert q['step']==m['owner']==at['step']+6*(index+1) and m['i']==index and q['record']
   assert len(m['values'])==15 and m['values'][0]==6 and m['values'][5]==q['colliders']
   if samples:
    f=j['frames'][index]
    assert f['ownerSteps']==m['owner'] and f['layer']=='L-2' and f['region']==region
    assert f['buffersOk'] and f['meterComplete'] and not f['guardFallback']
    assert f['quality']==2 and f['resolutionScale']==1 and not f['adaptive']
    assert f['gpuMs'] is None and f['afterTravel']==(None if index else 0)
    assert f['totalSealed']==q['total'] and f['active']==q['active'] and f['colliders']==q['colliders']
    for field,value in zip(r['dataFields'].values(),m['values']):
     assert abs(f[field]-value)<.002
     checks+=1
 java=load('java');compiled=load('compiled')
 assert java['package']==meta['package']==ID and java['version']==meta['version']==BUILD and java['versionCode']==1
 assert java['host']==meta['newHost'] and java['classes']==16 and not java['apk'] and java['permissions']==[]
 assert len(set(load('callbacks')['checks']))==19 and compiled['noticesEqual']
 assert len(set(load('ui')['tests']))==compiled['matchingCases']==28
 assert checks==(450 if samples else 0)
 return dict(originalReceipts=True,source=ROOT,observedWeb=b['observed'],privateSampleComparisons=checks,manualCallbacks=30,
  recordedSteps=180,steps=218,layersChosen=['L-2','L-2'],oldAccess=0,unchangedSentinels=13,documentSizes=[q['bytes'] for q in wire],
  compiledDOMCases=28,mockPlatformChecks=19,device='NOT RUN',hardwareFPS='NOT RUN',apk=False)
if __name__=='__main__':
 assert len(sys.argv)in (1,2)
 print(json.dumps(audit(Path(sys.argv[1]) if len(sys.argv)>1 else None),indent=1,sort_keys=True))
