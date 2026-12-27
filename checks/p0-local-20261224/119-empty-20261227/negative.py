"""Corrupt copies in memory only. No modification to source evidence."""
import json,copy
import verify as v
assert __debug__
tests=[]
def must(name,fn):
 try:fn()
 except (AssertionError,KeyError,IndexError,TypeError,ValueError):tests.append(name);return
 raise AssertionError('not rejected '+name)
def change(a,path,value):
 for p in path[:-1]:a=a[p]
 a[path[-1]]=value
read=v.read
v.baseline()
for k,path,value in [
 ('rollback',['web'],'x'),('off',['identicalWeb'],True),('on',['tsc'],False),('on',['patch'],'0'*64),
 ('on',['storage'],29),('on',['rejected'],5),('source',['files'],854),('source',['commit'],'x'),
 ('survey',['records',0,'casts'],2),('survey',['records',1,'readers'],[['other']]),('survey',['frames',3,'samples'],1),
 ('guards',['rows',4,1],1),('guards',['sweep','smallestLake'],.48),('guards',['sweep','smallestReach'],.48),
 ('guards',['snapshots',0,3],[1,1,1]),('guards',['snapshots',1,3],[1,0,1]),('guards',['contextLost'],False),('probe',['reversed'],False),('round2',['behind'],1)]:
 a=read(k);change(a,path,value);v.read=lambda x:a if x==k else read(x)
 try:must(k+' '+str(path),v.baseline)
 finally:v.read=read
for name,fn,items in [
 ('timing',v.timing,[(['timing',0,'old'],7),(['timing',0,'q'],1),(['timing',0,'adaptive'],True),(['timing',0,'active'],0),
  (['timing',0,'steps'],5),(['timing',0,'order'],['main','grade']),(['timing',0,'targets'],[]),(['timing',0,'draw'],0),
  (['timing',0,'tri'],0),(['timing',0,'trace','renderCPU'],0),(['timing',1,'path'],'A'),(['timing',1,'ok'],False)]),
 ('pixels',v.pixels,[(['trips',1,'sides',1,'mirror','world'],1),(['trips',1,'sides',1,'mirror','binds'],1),
  (['trips',1,'sides',1,'mirror','clears'],1),(['trips',1,'sides',1,'mirror','render'],1),(['trips',1,'sides',1,'main','samples'],1),
  (['trips',1,'sides',1,'main','gaps',0],.1),(['trips',1,'sides',1,'main','gaps',1],.1),(['trips',1,'retained','n'],1),
  (['trips',4,'sides',1,'mirror','render'],0),(['trips',4,'sides',1,'sunDrift','n'],1),(['trips',4,'stable'],False),
  (['trips',4,'sides',1,'vp'],'x'),(['trips',4,'sides',1,'main','samples'],0),(['trips',4,'priorMirror'],'0'*64)])]:
 if not (v.H/(name+'.json')).exists():continue
 d=read(name);fn(d)
 for path,value in items:
  a=copy.deepcopy(d);change(a,path,value);must(name+' '+str(path),lambda:fn(a))
print(json.dumps(dict(rejected=len(tests),tests=tests),indent=2))
