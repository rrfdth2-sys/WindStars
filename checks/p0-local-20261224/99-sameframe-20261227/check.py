"""Offline proof checks on the actual measurements, plus single-fault negatives.
No asset tree, renderer, web runtime or network necessary."""
import copy,statistics as st,sys
from archive import *
from audit import assess,independent,archived
def stats(logs,foot,proof,angles,owners):
 pin=read('identity.json')
 r=assess(logs['same'],pin,foot)
 comparisons=independent(logs,pin)
 views={f['tag']:f for f in select(logs['same'],'frame')}
 for name in ['control','repeat']:
  assert all(x['paths']==['A'] for x in select(logs[name],'frame'))
 originals=[x for x in comparisons if x['from']=='control' and x['to']=='repeat']
 assert len(originals)==3 and all(x['main']['sameImage'] and x['shadow']['sameImage'] for x in originals)
 assert all(x['mirror']['unchangedStatistics'] for x in comparisons)
 assert all(x['mirror']['byStage'].get('pre')==x['mirror']['final']['pixels'] for x in comparisons if x['tag']!='right')
 assert all(x['mirror']['final']['peak']<=1 for x in comparisons)
 unmatched=[(x['from'],x['to'],x['tag']) for x in comparisons if not x['main']['sameImage']]
 assert sorted(unmatched)==[('same','control','right'),('same','repeat','right')]
 for x in comparisons:
  if x['tag']!='right':
   rect=foot[x['tag']]['extent']
   if x['mirror']['final']['bbox']:assert x['mirror']['final']['bbox'][2]<rect[0]
 # A2 vs B is tested on the complete image, not a crop. If its dirty box
 # misses the whole tower envelope then B equals A2 throughout that envelope.
 # A1 vs B differences inside it, if any, therefore also occur in A1 vs A2.
 for t in ['meadow','back','edge-in']:
  assert foot[t]['pairs'][2]['separate'] and foot[t]['exactCamera']
 assert angles['orientationMatch'] and angles['vertices']==6576 and angles['fixed']==274 and angles['maxForward']<0
 assert angles['signature']==foot['right']['actualId']
 assert all(x['camera']==angles['signature'] and x['fixed']==0 for x in views['right']['targets']['mirror']['samples'])
 assert all(x['fixed']==0 for x in views['right']['targets']['main']['samples'])
 assert len(owners['examples'])==5 and all(t['firstDifference']<t['firstBatch'] for t in owners['examples'])
 assert all({a['family'] for a in t['examples']}=={'Group','cc0'} for t in owners['examples'])
 assert owners['census']=='e3dae6baa8e8db32e8b4e2310d8d614402f26ad146d131851631c11d14db7a19'
 assert len(proof['cross'])==6 and all(x['fixed']==274 and x['components']==11234 and x['sameOrderedGroups'] for x in proof['cross'])
 index,oldA,oldB,_=archived()
 for x in proof['cross']:
  assert x['exactCamera']==(x['tag']=='meadow')
  assert x['currentGroups']==views[x['tag']]['targets'][x['lane']]['samples'][1]['packed']==x['priorGroups']
  if x['exactCamera']:
   assert x['signature98']==oldA[x['lane']]['components']==oldB[x['lane']]['components']
   assert x['priorSerial']==x['currentSerial']==1
 assert r['stats']['saved']==sum(y['saved'] for y in r['views'])
 # Conservative scope: an independent pass-level visual result only.
 # The critical main-camera comparison reused the final A's reflection.
 q=r['stats'];m=r['perChannel']['mirror']
 x=select(logs['same'],'timing')[1:]
 cpu={k:round(st.median(z['frame']-z['sim'] for z in x if z['path']==k),3) for k in 'AB'}
 return dict(visual='PASS within observed channel-level, game-quality scope',pixelExact=False,
  endToEndOwnReflection='UNVERIFIED',coldTurnPixelCount='UNKNOWN',hardwareFPS='UNKNOWN',integration='HOLD',release='HOLD',
  sameTickViews=len(r['views']),targets=q['targets'],expandedRows=q['expanded'],nonMirrorPixels=q['pixels']-m['pixels'],
  savedDraws=q['saved'],savedPercent=round(100*q['saved']/q['drawA'],4),mirrorPixels=m['pixels'],
  differences=[q[k] for k in ('ab','aa','ba')],peak=1,alphaChanges=0,overOne=0,
  independentOriginals=[dict(tag=x['tag'],changed=x['mirror']['final']['pixels'],beforeTower=x['mirror']['byStage'].get('pre'),
    changedOrderMain=x['main']['changedRows'],changedOrderMirror=x['mirror']['changedRows']) for x in originals],
  unmatchedColdMain=unmatched,medianFrameLessSimulationMs=cpu)
def main():
 logs={i['label'].split('-')[1]:decode(i) for i in read('raw.json')['sessions']}
 foot={x['tag']:x for x in read('footprint.json')['reports']}
 a=(logs,foot,read('assembly.json'),read('right-camera.json'),read('order-evidence.json'))
 result=stats(*a)
 rejected=[]
 def reject(title,fn):
  b=copy.deepcopy(a);f=select(b[0]['same'],'frame');fn(b,f)
  try:stats(*b)
  except (AssertionError,ValueError,KeyError,IndexError):rejected.append(title);return
  raise AssertionError(title)
 def edit(title,path,key,value):
  reject(title,lambda b,f:path(b,f).__setitem__(key,value))
 for field in ('order','node','geometry','material','matrices','animation','blend','look'):
  edit('semantic-'+field,lambda b,f:f[0]['targets']['main']['pairs'][0]['mismatch'],field,1)
 edit('buffer-byte',lambda b,f:f[0]['targets']['main']['pairs'][0]['buffers'],'mismatched',1)
 edit('missing-object',lambda b,f:f[0]['targets']['main']['samples'][1],'rows',2257)
 edit('transparent-count',lambda b,f:f[1]['targets']['main']['samples'][1],'transparent',0)
 edit('shadow-draw',lambda b,f:f[2]['targets']['shadow']['samples'][1],'draw',162)
 edit('mutable-lift',lambda b,f:f[0]['targets']['mirror']['samples'][1]['moving'],'ropes',0)
 edit('missing-normal-upload',lambda b,f:f[0]['targets']['main']['samples'][1]['gl'],3,0)
 edit('matrix-value',lambda b,f:f[0]['targets']['main']['samples'][1]['gl'],5,1)
 edit('wrong-band',lambda b,f:f[0]['targets']['main']['samples'][1]['runs'][0],2,999)
 edit('wrong-camera',lambda b,f:f[3]['targets']['main']['samples'][1],'camera','ff'*32)
 edit('wrong-camera-proof',lambda b,f:b[1]['back'],'mirrorId','ee'*32)
 edit('wrong-turn-depth',lambda b,f:b[3],'maxForward',2)
 edit('assembly-shift',lambda b,f:b[2]['cross'][0],'signature98','fc'*32)
 edit('draw-owner',lambda b,f:b[4]['examples'][0]['examples'][0],'family','tower')
 edit('reflection-alpha',lambda b,f:f[0]['targets']['mirror']['pairs'][0]['pixels'],'alpha',1)
 edit('reflection-2lsb',lambda b,f:f[0]['targets']['mirror']['pairs'][0]['pixels'],'peak',2)
 edit('changed-shadow-history',lambda b,f:f[1]['history']['retained'],'sha','00'*32)
 edit('shared-reflection-handle',lambda b,f:f[0]['history'],'texture',False)
 edit('tentative-footprint-overlap',lambda b,f:b[1]['edge-in']['pairs'][2],'separate',False)
 edit('grade-pixel',lambda b,f:f[4]['targets']['grade']['pairs'][0]['pixels'],'pixels',1)
 edit('display-pixel',lambda b,f:f[5]['targets']['main']['pairs'][0]['pixels'],'pixels',1)
 edit('mirror-missing',lambda b,f:f[5],'visited',['main'])
 edit('stale-animation',lambda b,f:f[1],'time',.2)
 edit('missing-solver-step',lambda b,f:f[2]['trace'],'solverCalls',5)
 edit('input-not-trusted',lambda b,f:f[1],'input',[])
 edit('missing-original-context',lambda b,f:b[0],'repeat',[])
 edit('missing-return',lambda b,f:f[0],'paths',['A','B'])
 edit('cold-input-drift',lambda b,f:select(b[0]['control'],'independent')[0],'setup',['time'])
 edit('suppress-cold-turn',lambda b,f:select(b[0]['control'],'independent')[1]['targets']['main'],'different',[])
 edit('premature-end',lambda b,f:select(b[0]['same'],'end')[0],'finished',False)
 edit('candidate-off',lambda b,f:select(b[0]['same'],'begin')[0],'expected',read('identity.json')['original'])
 result['negativeCount']=len(rejected);result['rejected']=rejected
 save('gate.json',result,'--check' in sys.argv)
 print(json.dumps({k:v for k,v in result.items() if k!='rejected'},ensure_ascii=False))
if __name__=='__main__':main()
