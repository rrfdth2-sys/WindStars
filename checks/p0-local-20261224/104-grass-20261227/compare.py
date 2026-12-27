"""Compare only the aligned instrumented pair. No raw images or positions are exported."""
from summary import *
from PIL import Image
import numpy as np
ROOT=Path(__file__).resolve().parent
MATS=['camera','hero','jewel','prop']
FRAME_FIELDS='serial ownerSteps pins active fixed steps solverCalls epoch retired woken fallback wakeRefresh wakeReuse draw tri programs colliders cameraHeld cameraMoves'.split()
def pixels(p,q):
 def load(k):
  with Image.open(k) as im:
   assert im.size==(480,300) and im.mode=='RGBA'
   a=np.asarray(im,dtype=np.int16)
   assert np.std(a[:,:,:3])>1
   return a
 a,b=load(p),load(q)
 d=np.abs(a-b)
 return dict(total=int(d.shape[0]*d.shape[1]),changed=int(np.any(d,axis=2).sum()),maxAbs=d.max(axis=(0,1)).tolist(),
  meanAbs=round(float(d.mean()),8),fileIdentical=sha(p.read_bytes())==sha(q.read_bytes()))
def checks(a,b):
 assert audit(a)==audit(b)==216
 j=read(ROOT/'after-identity.json')
 assert a['variant']=='timed' and b['variant']=='after' and a['digest']==j['timed'] and b['digest']==j['after']
 assert a['startSteps']==b['startSteps']==84 and a['startSerial']==b['startSerial']==12
 assert all(a[k]==b[k] for k in ['entry','browser','oldHash','viewport','p0','plan'])
 check={k:a[k]==b[k] for k in ['frames']}
 for field in ['in','out','label']:
  check[field]=len(a['steps'])==len(b['steps'])==216 and all(l[field]==r[field] for l,r in zip(a['steps'],b['steps']))
 for field in MATS+['elapsed','n','flag','fish','counts','lights']:
  check[field]=len(a['frames'])==len(b['frames'])==36 and all(l[field]==r[field] for l,r in zip(a['frames'],b['frames']))
 for k in MATS:
  assert all(len(f[k])==16 and all(map(math.isfinite,f[k])) for r in [a,b] for f in r['frames'])
 for k in ['camera','hero']:assert len({tuple(f[k]) for f in a['frames']})>8
 for field in FRAME_FIELDS:
  check[field]=all(l['frame'][field]==r['frame'][field] for l,r in zip(a['rows'],b['rows']))
 for field in ['pose','anim','guard','old','scale','receiver','quality','ground','yardHidden']:
  check[field]=all(l[field]==r[field] for l,r in zip(a['rows'],b['rows']))
 assert all('yardReadback' in x['ms'] and 'skipped' not in x['ms'] for x in a['steps'])
 check['lastPublished']=check['intermediateOmitted']=check['latestStatus']=check['latestPose']=True
 offset=0
 for z in b['rows']:
  n=z['frame']['steps'];assert n==6
  steps=b['steps'][offset:offset+n];offset+=n
  check['lastPublished'] &= 'yardReadback' in steps[-1]['ms'] and 'skipped' not in steps[-1]['ms']
  check['intermediateOmitted'] &= all('skipped' in x['ms'] and 'yardReadback' not in x['ms'] for x in steps[:-1])
  check['latestStatus'] &= z['readbackStatus']=='wait'
  check['latestPose'] &= z['readbackPose']==steps[-2]['out'][:3]
 return check
def extra(b):
 e=b['extras'];layers=e['layers'];z=e['poses'];a=[x['anim'] for x in z]
 assert len(layers)==6 and len(z)==8 and e['origin']==b['rows'][-1]['pose']
 return dict(placements=len(layers),layers=[l for l,_,_ in layers],layerMatch=sum(l==m==n for l,m,n in layers),
  slowInputFrames=len(z),animations=a,slowDistance=round(math.dist(e['origin'],z[-1]['p']),7),steps=sum(x['steps'] for x in z),solves=sum(x['solves'] for x in z),legacyIntact=e['old'],
  safe=all(x['pins'] and not x['fallback'] and x['quality']==2 and x['ground'] and x['steps']==x['solves'] and x['active']<7784 for x in z))
def totals(r,phase):
 rows=[z['frame'] for z in r['rows'] if phase=='whole' or z['label']==phase]
 steps=[s for s in r['steps'] if phase=='whole' or s['label']==phase]
 def span(names):return round(math.fsum(s['ms'].get(k,0) for k in names for s in steps),5)
 timing={key:stats([f[key] for f in rows]) for key in ['frame','sim','render','readMs','solver']}
 return dict(n=len(rows),steps=len(steps),fixed=stats([s['total'] for s in steps]),
  publications=sum('yardReadback' in s['ms'] for s in steps),skips=sum('skipped' in s['ms'] for s in steps),
  yardInclusive=span(['yardReadback','skipped']),postYardThroughNative=span(DEFS[DEFS.index('railTail'):DEFS.index('native')+1]),
  interlockSafetyNative=span(['interlock','safety','native']),reads=sum(z['reads'] for z in rows),
  indexAtEnd=rows[-1]['fullIndexes'],timing=timing)
def compare(root):
 p=root/'profile1';q=root/'candidate1'
 a=read(p/'record.json');b=read(q/'record.json')
 x,y=small(p),small(q);control=small(root/'control1')
 assert control['web']==read(ROOT/'identity.json')['web'] and control['oldHash']==a['oldHash']
 assert control['fixed']==control['solves']==216
 c=checks(a,b);e=extra(b)
 shots={k:pixels(p/(k+'.png'),q/(k+'.png')) for k in PHASES}
 observed={k:[totals(s,k) for s in [a,b]] for k in ['whole',*PHASES]}
 assert len({s for k,s in a['images']})==4
 return dict(order=['original + probes','candidate + probes'],software='SwiftShader',shots=shots,
  pairs=observed,checks=c,failed=[k for k,v in c.items() if not v],additionalCandidateOnly=e,
  stepInputs=[x['input'],y['input']],outcomes=[x['trajectory'],y['trajectory']],unpairedOriginalStart=control['startSteps'],
  pairedStart=x['startSteps'],newLayerTraversalTested=False,realDeviceFpsTested=False)
if __name__=='__main__':print(json.dumps(compare(Path(sys.argv[1])),ensure_ascii=False,indent=1))
