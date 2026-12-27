"""Tamper with copies only. Verify that a single changed record cannot be promoted."""
import copy,json
from verify import load,verify
d=load('evidence')
ref=verify(d)
assert ref['status']=='HOLD' and not ref['pixelsExact']
tests=[]
def bad(name,fn):
 z=copy.deepcopy(d);fn(z)
 try:verify(z)
 except (AssertionError,ValueError,KeyError,TypeError,IndexError):tests.append(name);return
 raise AssertionError(name+' accepted')
def edit(name,path,v):
 def change(z):
  a=z
  for k in path[:-1]:a=a[k]
  a[path[-1]]=v
 bad(name,change)
for k,v in [('old',7),('quality',1),('adaptive',True),('offline',False),('clips',27),('bones',0),('vehicles',4),('lifts',1),('buffers',[True,False]),('routable',True)]:
 edit('init-'+k,['init',k],v)
for k,v in [('fixed',5),('solverCalls',5),('active',7784),('pins',False),('safe',False),('q',1),('old',0),('ground',False),('tri',1),('draw',5),('path','B')]:
 edit('timing-'+k,['timing',0,k],v)
for name,path,v in [
 ('stale render',['end','serial'],-1),('step change',['step'],-1),('unstable shadow',['history','pixels'],1),
 ('bad branch',['plan','state'],'full'),('crop shrink',['plan','row'],400),('overlap',['channelGap'],0),
 ('sample risk',['lowerGap'],0),('box risk',['maxTop'],181),('old camera',['sides',1,'main','viewHash'],'0'*64),
 ('order',['sides',1,'main','rowHash'],'1'*64),('false exact',['sides',1,'reflection','sampleHash'],d['trips'][0]['sides'][0]['reflection']['sampleHash']),
 ('pixel disappearance',['compares','reflection','sampled','A1B','pixels'],0),
 ('outside reassignment',['compares','reflection','outside','A1B','pixels'],123),
 ('wrong size',['compares','shadow','height'],512),('bad mip',['compares','reflection','width'],512),
 ('wrong range',['compares','reflection','sampled','texels'],0),
 ('post mismatch',['compares','grade','full','A1B','pixels'],1),
 ('made-up count',['sides',1,'reflection','calls'],0),
 ('water missing',['sides',1,'main','water'],0),
 ('different pass',['visits'],['reflection','main'])]:
 edit(name,['trips',0,*path],v)
edit('fake CPU',['timing',2,'trace','callbackCPU'],1)
edit('retimed marks',['timing',5,'microseconds',4],0)
edit('unstated draw',['trips',2,'plan','skipped'],651)
edit('hidden warning',['trips',2,'issues'],[])
edit('below horizon',['trips',2,'emptyGap'],0)
edit('skip while channel visible',['trips',3,'plan','row'],1)
edit('wrong baseline',['digest'],'0'*64)
edit('wrong order',['paths'],['B','A','B'])
edit('missing timing',['timing'],d['timing'][:-1])
print(json.dumps(dict(rejected=len(tests),cases=tests),indent=2))
