"""Reconcile sanitized receipts. Optional argument points only to the included synthetic raw samples."""
import json,sys,subprocess
from pathlib import Path
from prepare import sha
assert __debug__
root=Path(__file__).resolve().parent
def get(n):return json.loads((root/(n+'.json')).read_bytes())
restore,comp,overlay,build,native,assets,route,wire,ui,cb=map(get,['restore','android-check','overlay','web','native-build','assets','route','wire','ui','callbacks'])
assert restore['candidate']==comp['host'] and comp['permissions']==[] and not comp['apk'] and not assets['apk']
assert restore['reverseBoth'] and restore['reapplyBoth'] and restore['duplicateRejected']
assert overlay['reverseExact'] and overlay['reapplyExact'] and overlay['duplicateRejected']
for k,v in {'recorder.patch':overlay['patch'],'android.patch':restore['delta'],'android-port.mjs':overlay['modified']['android-port.mjs']}.items():
 assert sha((root/k).read_bytes())==v
assert build['observed']==assets['manifest']!=native['observed']==route['manifest']
assert build['source']==route['source']==native['source'] and build['proof']==native['proof']==assets['settings']
assert build['raw']==assets['original']==native['raw'] and assets['publicUnchanged']==70 and assets['compiled']==31
assert route['untouched']==4 and route['storage']['oldAccess']==0 and route['initial']==dict(quality=2,scale=1,adaptive=False)
assert len(route['samples'])==len(wire['results'])==2
counts=[]
for i,(sample,transfer)in enumerate(zip(route['samples'],wire['results'])):
 name=sample['kind']
 check=get('check-'+name)
 assert transfer['name']==name and transfer['sha']==sample['sha'] and transfer['bytes']==sample['bytes'] and transfer['javaByteEqual']
 assert transfer['replies']==['next']*((sample['bytes']+24575)//24576)+['picker','written']
 assert check['completeWindow'] and not check['review'] and check['elapsedMs']==sample['elapsed']>=10000
 assert len(sample['aligned'])==check['callbacks']==sample['frames'] and sample['fixed']==check['fixed']
 assert len(set(sample['counters']))==15 and check['simulatedSeconds']==sample['simulated']==sample['fixed']/60
 assert sample['landings']==i and sample['firstAfterTravel']==(0 if i else None)
 before,after=[route[k]for k in (('start','before'),('warp','end'))[i]]
 assert before[-3:]==after[-3:]==[1,0,0] and after[0]-before[0]==sample['fixed']
 assert all(idx==j and serial==sample['aligned'][0][1]+j and steps==before[0]+6*(j+1)for j,(idx,serial,steps)in enumerate(sample['aligned']))
 if len(sys.argv)>1:
  p=Path(sys.argv[1])/(name+'.json')
  data=p.read_bytes();j=json.loads(data)
  assert len(data)==sample['bytes'] and sha(data)==sample['sha'] and j['recorder']=='C876-A01'
  assert subprocess.check_output(['node',root/'check-report.mjs',p])==(root/('check-'+name+'.json')).read_bytes()
  for f,(_,_,steps)in zip(j['frames'],sample['aligned']):
   assert f['ownerSteps']==steps and f['quality']==2 and f['resolutionScale']==1 and not f['adaptive']
   assert f['railCalls']==f['planCalls']==f['fixed']==6 and f['buffersOk'] and not f['guardFallback'] and f['meterComplete']
 counts.append(sample['frames'])
assert route['warp'][0]==route['before'][0]+1
assert len(ui['tests'])==28 and len(cb['checks'])==19
print(json.dumps(dict(status='OFF / DEVICE HOLD',frames=sum(counts),fixed=sum(s['fixed']for s in route['samples']),
 alignedFields=15,rawVerified=len(sys.argv)>1,simulatedUI=len(ui['tests']),mockCallbacks=len(cb['checks']),
 javaTransfers=2,documentsOnDevice=0,apk=False),indent=1))
