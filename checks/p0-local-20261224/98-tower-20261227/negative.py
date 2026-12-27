"""Mutation tests for the receipt verifier. Deliberately invalid changes stay in memory."""
from analyze import *
from copy import deepcopy
def test():
 data={k:unpack(k) for k in sides}
 result,_=run(data)
 tests=[]
 def reject(name,fn):
  # Isolate the target record so one mutation cannot poison later trials.
  q=deepcopy(data)
  try:
   fn(q)
   run(q)
  except AssertionError:tests.append(name);return
  raise RuntimeError(name)
 def frame(q,side='B',tag='meadow'):
  return next(i for i in rows(q[side],'frame') if i['tag']==tag)
 def setfield(name,key,value,sub='main',**kwargs):
  def edit(q):
   d=frame(q,**kwargs)
   if sub:d=d[sub]
   d[key]=value
  reject(name,edit)
 def packrow(q):return next(r for r in frame(q)['main']['runs'] if len(r[-1])>1)
 def switch(q):packrow(q)[-1].reverse()
 reject('within-batch order',switch)
 reject('non-static member',lambda q:packrow(q)[-1].__setitem__(0,frame(q)['main']['motion'][0][1]))
 reject('height band',lambda q:packrow(q).__setitem__(3,410))
 reject('replace material',lambda q:packrow(q).__setitem__(2,-1))
 reject('offset across another draw',lambda q:packrow(q).__setitem__(1,5000))
 reject('duplicate member',lambda q:packrow(q)[-1].append(packrow(q)[-1][0]))
 reject('missing original',lambda q:frame(q,'A2')['mirror']['runs'].pop())
 reject('motion omission',lambda q:frame(q)['mirror']['motion'].pop())
 reject('synthetic camera claimed game',lambda q:frame(q,tag='ridge-down').__setitem__('pose',None))
 reject('camera input',lambda q:frame(q,tag='back')['input'].clear())
 reject('missing shadow map',lambda q:frame(q)['images'].pop('shadow'))
 reject('incorrect reflection boundary',lambda q:frame(q,tag='edge-out')['pose']['eye'].__setitem__(2,162.99))
 reject('resolution',lambda q:frame(q)['images']['main'].__setitem__('width',640))
 reject('quality',lambda q:frame(q,tag='high')['settings'].__setitem__(0,1))
 reject('actor',lambda q:frame(q)['actor'].__setitem__(4,7784))
 reject('projection',lambda q:frame(q)['mirror']['camera'].__setitem__(33,-3))
 reject('world matrix',lambda q:frame(q)['main']['state'].__setitem__('fixed','x'))
 reject('mechanism matrix',lambda q:frame(q)['mirror']['state'].__setitem__('moving','x'))
 reject('material state',lambda q:frame(q)['main']['state'].__setitem__('materials','x'))
 for i,name in enumerate(['missing GL draw','model upload','view upload','normal upload','matrix component count','GL error']):
  reject(name,lambda q:frame(q)['main']['gl'].__setitem__(i,1))
 for key in ['tri','draw','fixedTri','order','components','target','shared','batches']:
  setfield('pass '+key,key,-1)
 for key in ['active','fallback','solverCalls','draw','tri']:
  setfield('trace '+key,key,-1,sub='trace')
 setfield('geometry digest','geometry','x',sub=None)
 setfield('twin order','order','x',side='A2')
 setfield('wrong shadow','order','x',sub='shadow')
 reject('wrong entry',lambda q:rows(q['A2'],'begin')[0].__setitem__('entry','invalid'))
 reject('wrong build',lambda q:rows(q['B'],'begin')[0].__setitem__('expected','invalid'))
 reject('wrong launcher',lambda q:rows(q['A2'],'begin')[0].__setitem__('launcherHash','x'))
 reject('missing diff',lambda q:q['A2'].remove(next(i for i in q['A2'] if i['key']=='pixels')))
 reject('fabricated max',lambda q:rows(q['A2'],'pixels')[0].__setitem__('max',256))
 def erase(q):
  row=next(x for x in rows(q['A2'],'pixels')+rows(q['B'],'pixels') if x['count'])
  row.update(count=0,channels=0,max=0,total=0,samples=[])
 if any(p['count'] for side in sides for p in rows(data[side],'pixels')):reject('hide a nonzero pixel difference',erase)
 if rows(data['B'],'timing'):
  reject('timing camera',lambda q:rows(q['B'],'timing')[1].__setitem__('camera','x'))
  reject('timing activation',lambda q:rows(q['B'],'timing')[1].__setitem__('active',7784))
 print('rejected',len(tests))
 return dict(rejected=len(tests),cases=tests)
if __name__=='__main__':jsonout('negative.json',test(),'--write' not in sys.argv)
