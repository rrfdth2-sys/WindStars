"""Check the primary receipts locally. No machine-specific paths or private inputs."""
from original import *
from copy import deepcopy
import runpy
def test():
 baseline=unpack('initial')
 original(baseline)
 h=rows(baseline,'begin')[0]
 seq=rows(baseline,'frame')
 assert h['root']==12718 and h['shaft']==12764 and h['dynamic']==dict(deck=48,rear=5,front=5,weight=4,fixtures=18,sheaves=2,arcs=2,cables=4)
 assert [x['tag'] for x in seq if x['pose']]==['high-ridge-cut','high-ridge-down','high-ridge-up']
 assert {m[1]for m in h['materials']}=={'58686a','4a514b','688087','48565c','789092'}
 assert all(m[2][-1]==[]for m in h['materials'])
 assert all(x['actor'][-1]=='L0'and x['settings'][0]==(2 if x['tag'].startswith('high')else 1) for x in seq)
 assert len({x['geometry']for x in seq})==1
 assert all(x[k]['state']['fixed']==seq[0]['main']['state']['fixed'] for x in seq for k in ['main','mirror'] if x[k]['draw'])
 assert all(x[k]['state']['materials']==seq[0]['main']['state']['materials'] for x in seq for k in ['main','mirror'] if x[k]['draw'])
 assert seq[0]['trace']['draw']==4519 and seq[0]['trace']['tri']==5598671
 assert seq[0]['main']['shared']==seq[0]['mirror']['shared']==14
 assert all(len(seq[j][k]['runs'])==0 for j in [2,3]for k in ['main','mirror'])
 assert [len(x['main']['runs'])for x in seq[-3:]]==[245,158,238]
 guard=parse((here/'initial.guard.jsonl').read_bytes(),True)
 assert guard[-1]['stopped'] and guard[-2]['markers']==2 and guard[-1]['code']==1
 assert all(g['markers']==0 for g in guard if g['phase']=='launch')
 continuation=parse((here/'resume.guard.jsonl').read_bytes(),True)
 assert continuation[-1]['phase']=='HOLD'and not any(g['phase']=='launch'for g in continuation)
 stages=read('readbacks.json')
 assert len(stages)==5 and stages[0]['parent']==read('inputs.json')['commit']
 for i,stage in enumerate(stages):
  assert stage['gitStatus']=='identical' and stage['compare']=='ahead'
  assert stage['changed']==len(stage['objects']) and all(o['id'] and o['body']for o in stage['objects'])
  if i:assert stage['parent']==stages[i-1]['ref']
 for z in ['tri','draw','steps','active','solverCalls','pins','fallback','counts','material','band','ordinals','matrix','target']:
  q=deepcopy(baseline);v=rows(q,'frame')[0];lane=v['main']
  if z in ['tri','draw','steps','active','solverCalls']:v['trace'][z]+=1
  elif z=='pins':v['trace'][z]=False
  elif z=='fallback':v['trace'][z]='bad'
  elif z=='counts':lane['fixedTri']-=12
  elif z=='material':lane['runs'][0][2]=-1
  elif z=='band':lane['runs'][0][3]=-12
  elif z=='ordinals':lane['runs'][0][0]+=1
  elif z=='matrix':lane['gl'][5]=1
  elif z=='target':lane['target'][2]=360
  try:original(q)
  except AssertionError:continue
  raise AssertionError('missed '+z)
 print('initial A verified; 13 mutations rejected')
if __name__=='__main__':
 check();test()
 runpy.run_path(str(here/'raster-check.py'),run_name='__main__')
 if (here/'candidate.raw.json').exists():runpy.run_path(str(here/'quick-check.py'),run_name='__main__')
