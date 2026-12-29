"""Match independent ordered-handle F against Four A. No motion or geometry changes."""
from score import *
import runpy
rootdir=Path(__file__).resolve().parent
loops=runpy.run_path(str(rootdir/'check-switch-time.py'))['check']
def verify(root,partial):
 def built(k):
  v=json.loads((root/('web'+k)/'proof.json').read_bytes())
  assert v['storage']==30 and v['rejected']==6 and v['entries']==101 and v['identicalAssets']==70 and v['typecheck']
  assert v['verified'][1]=='OK 101 '+v['manifest']
  return {x:v[x]for x in ('source','flagsAdded','sourceDelta','storage','rejected','entries','identicalAssets','typecheck','launcher','manifest','runtime','verified')}
 a,f=built('A'),built('F')
 source=json.loads((rootdir/'handles-source.json').read_bytes())
 assert a['runtime']==f['runtime'] and a['source']==source['sourceBefore'] and f['source']==source['sourceAfter']
 assert f['flagsAdded']==[source['flag']] and f['sourceDelta']==sorted(source['edits']) and filehash(rootdir/'handles.patch')==source['patch']
 result=dict(base='63de75b59f15aaf1cebbc80daa60313360e010ab',builds=dict(A=a,F=f),courses={})
 def summary(x):
  return dict(**rsum(x),phases={k:rowsummary([row for row in x['measurements']if row[1]==k]) for k in sorted(set(i[1]for i in x['measurements'])-{'settle'})})
 for mode in (('tide',) if partial else modes):
  x=load(root,'A',mode,8);y=load(root,'F',mode,1)
  assert public(x)==public(y) and len(x['marks'])==len(y['marks'])
  assert all(i[:2]==j[:2] and i[10:]==j[10:]for i,j in zip(x['measurements'],y['measurements']))
  for i,j in zip(x['marks'],y['marks']):
   assert {k:v for k,v in i.items()if k!='resident'}=={k:v for k,v in j.items()if k!='resident'}
  result['courses'][mode]=dict(shared=public(x),counts=counts(x),A=summary(x),F=summary(y))
 if not partial:
  old=runpy.run_path(str(rootdir/'check-faults.py'))['audit'](root)['A']
  current=json.loads((root/'faultsF/negative.json').read_bytes())
  assert current==old
  result['isolatedFaultsEqualToA']=current
  result['timedDiagnosticOnly']={k:loops(root,k,n)for k,n in [('A','nA-tide8'),('F','nF-tide1')]}
 result['method']='One uninstrumented pair per route, wall pairs are median and nearest-rank P95. Excludes 48 settle ticks for phase timings. Elapsed covers all game ticks and marks. No rendered FPS. Timers around enable/disable loops are separate diagnostic processes only.'
 return result
if __name__=='__main__':print(json.dumps(verify(Path(sys.argv[1]),'--tide' in sys.argv),indent=2))
