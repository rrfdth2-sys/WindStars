"""Verify the public digest set and cross-file arithmetic with Python's standard library."""
from pathlib import Path
import hashlib, json, math
if not __debug__:raise SystemExit('requires Python assertions')
here=Path(__file__).resolve().parent
def digest(path):return hashlib.sha256((here/path).read_bytes()).hexdigest()
def data(k):return json.loads((here/(k+'.json')).read_bytes())
def eq(x,y):assert math.isclose(x,y,abs_tol=.0001),(x,y)
names=set()
for line in (here/'SHA256SUMS').read_text().splitlines():
 sha,path=line.split('  ')
 assert Path(path).name==path and not path.startswith('.') and path not in names
 assert digest(path)==sha and not (here/path).is_symlink()
 names.add(path)
assert names=={p.name for p in here.iterdir() if p.is_file() and p.name!='SHA256SUMS'}
base=data('identity');p=data('profile');b=data('after');stock=data('control')
c=data('comparison');v=data('verdict');q=data('candidate');off=data('off');r=data('rollback')
last=data('prior-readback')
assert last[0]['parent']==base['baseline']==data('base')['ref'] and last[1]['parent']==last[0]['sha']
assert [len(k['files']) for k in last]==[8,15]
assert r['web']==base['web']==stock['web'] and p['web']==base['timed'] and b['web']==data('after-identity')['after']
assert q['patch']==r['patch']==digest('candidate.patch') and q['base']==off['base']==r['candidate']==base['source']
assert r['sameAsStock']==101 and r['identicalOfflineEntry'] and r['launcher']==base['stockLauncher']
assert [q['flags'],off['flags'],r['flags']]==[37,36,36]
assert all(m['tsc'] and m['storage']==30 and m['rejected']==6 for m in [q,r,off])
assert all(m['fixed']==m['solves']==216 and m['oldHash']==p['oldHash'] for m in [p,b,stock])
assert all(p[k]==b[k] for k in ['input','trajectory','stepPositions','matrices','framePath','collisionHistory','stepTimes'])
assert not c['failed'] and all(c['checks'].values()) and c['pairedStart']==84 and c['unpairedOriginalStart']==72
assert v['matricesCompared']==4*p['frames']==144 and v['checks']['alignedState']
assert v['differingPixels']==sum(s['changed'] for s in c['shots'].values())==1
assert v['totalPixelsCompared']==sum(s['total'] for s in c['shots'].values())==576000
for phase,s in c['shots'].items():
 assert s['fileIdentical']==(p['images'][phase]==b['images'][phase])==(phase!='turn')
assert c['shots']['turn']['maxAbs']==[1,0,0,0]
for stage,(u,w) in c['pairs'].items():
 for z,m in [(u,p),(w,b)]:
  f=m['fixedTiming'][stage];blocks=f['segments']
  assert z['fixed']==f['total'] and z['steps']==z['publications']+z['skips']==z['n']*6
  eq(z['yardInclusive'],blocks['yardReadback']['sum']+blocks.get('skipped',{}).get('sum',0))
  eq(z['interlockSafetyNative'],sum(blocks[k]['sum'] for k in ['interlock','safety','native']))
  for k,val in z['timing'].items():eq(val['median'],m['observedFrames'][stage][k])
  if stage=='whole':eq(sum(t['sum'] for t in blocks.values()),z['fixed']['sum'])
u,w=c['pairs']['whole']
assert (u['publications'],w['publications'],w['skips'])==(216,36,180)
delta=v['pairedDeltaCandidateMinusOriginal']
for k,t in delta.items():
 assert t['lower']+t['higher']+t['same']==36
 if k=='raf':continue
 def cost(z):return z['yardInclusive'] if k=='yard' else z['fixed']['sum'] if k=='fixed' else z['timing'][k]['sum']
 eq(cost(w)-cost(u),t['totalDelta'])
 eq(100*(cost(w)-cost(u))/cost(u),t['totalPercent'])
assert delta['fixed']['leaveOnePairOutTotalRange'][0]>0 and delta['frame']['lower']==delta['frame']['higher']==18
assert v['verdict']=='HOLD' and v['failed']==[k for k,ok in v['checks'].items() if not ok]
assert data('negative')['detected']==23 and data('idle')['faultCases']==8 and data('fallback')['fallbackCount']==24
print('Verified',len(names),'files. HOLD. No private inputs or device measurements used for this check.')
