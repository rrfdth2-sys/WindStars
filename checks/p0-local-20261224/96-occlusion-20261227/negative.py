"""Mutate a single observation in memory, then require independent rejection."""
import sys
from records import read,unpack,write
from verify import LANES,split,profile,evidence,pairs,verify,census
def run():
 raw=unpack('census');arm=unpack('instrumented');control=unpack('control')
 m,frames=split(arm);a=frames[0];p=a['main'];b=a['mirror']
 controlframes=split(control)[1]
 checks=[]
 def fail(name,target,key,value,run):
  old=target[key];assert old!=value
  target[key]=value
  try:
   try:run()
   except AssertionError:checks.append(name)
   else:raise RuntimeError('accepted '+name)
  finally:target[key]=old
 validate=lambda:profile(*split(arm))
 compare=lambda:pairs(arm,control)
 sequence=lambda:evidence(m,frames,raw)
 survey=lambda:census(raw)
 fail('unresolved-as-zero',raw['main'][0],10,0,survey)
 fail('wrong-original-manifest',raw['entry'],'expected','000',survey)
 fail('census-total',raw['trace'],'tri',12,survey)
 fail('input-pose',frames[8]['pose']['eye'],0,-145,validate)
 fail('stale-camera',b['camera'],13,p['camera'][13],validate)
 fail('missing-mirror',b,'camera',None,validate)
 fail('world-draw-total',a['trace'],'draw',4518,validate)
 fail('unexpected-fallback',a['trace'],'fallback','full',validate)
 fail('moved-membership',p,'invalid',[47],validate)
 fail('sample-count',p['target'],5,0,validate)
 fail('wrong-size',p['target'],2,1279,validate)
 fail('depth-precision',p['target'],4,16,validate)
 fail('bad-positive-control',p['controls'],0,0,validate)
 fail('bad-negative-control',p['controls'],1,1,validate)
 fail('terrain-draw-missing',p,'terrain',p['terrain'][1:],validate)
 fail('terrain-triangle-count',p['terrain'][0],1,p['terrain'][0][1]+2,validate)
 fail('terrain-substitution',p['terrain'][0],0,-1,sequence)
 fail('claim-synchronous',a,'syncReady',1,validate)
 fail('missing-result',a,'missing',1,validate)
 fail('query-accounting',a,'queryCount',a['queryCount']+1,validate)
 tower=next(v for v in p['rows'] if v[1]=='shaft-steel' and v[2]==47)
 fail('hit-in-covered-shaft',tower,6,1,sequence)
 fail('untracked-member',tower,0,-1,validate)
 fail('changed-draw-order',tower,7,tower[7]+1,sequence)
 fail('unavailable-as-result',tower,6,None,validate)
 rect=next(v for v in p['boxes'] if v[0]==47)
 fail('missing-rectangle',p,'boxes',p['boxes'][1:],validate)
 fail('undersized-rectangle',rect[1],2,rect[1][2]-1,validate)
 fail('incorrect-bias',rect[1],4,rect[1][4]+1e-6,validate)
 fail('changed-group-extent',m['groups'][47]['box'],0,-145,validate)
 fail('relabel-aperture',m['groups'][47],'family','lower-track',validate)
 fail('invalid-material',m['groups'][47],'valid',False,validate)
 fail('game-solver-drift',controlframes[0]['trace'],'solverCalls',5,compare)
 fail('input-drift',controlframes[2],'input',[],compare)
 pix=next(x['value'] for x in control if x['key']=='pixels' and x['value']['count'])
 fail('pixel-count-concealed',pix,'count',0,compare)
 fail('inconsistent-byte-summary',pix,'channels',pix['count']-1,compare)
 fail('altered-frame-hash',controlframes[0]['images']['main'],'sha','af'*32,compare)
 assert verify()==read('result.json')
 return dict(rejected=len(checks),tests=checks,roundtrip=True,status='HOLD',runtimeChanges=0)
if __name__=='__main__':
 report=run()
 if '--write' in sys.argv:write('negative.json',report)
 assert report==read('negative.json')
 print('rejected',report['rejected'],'unchanged',report['roundtrip'])
