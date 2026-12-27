"""Mutations act on in-memory copies of the aggregate, never on the game."""
import copy,json
from verify import read,verify
original=read('evidence')
assert read('result')==verify(original)
cases={
 'switch absent':('chain/2/0','other'),
 'changed web':('digest','wrong'),
 'lost context':('alive',False),
 'graphics error':('pixelError',1282),
 'missing grade':('visits/2','main'),
 'changed history':('previous/pixels',1),
 'quality':('init/quality',1),
 'adaptive':('timing/3/adaptive',True),
 'old key':('timing/9/old',7),
 'receiver':('timing/2/safe',False),
 'cap':('init/prevented',False),
 'barrier':('init/buffers/0',False),
 'missing solver step':('after/solverCalls',5),
 'owner mismatch':('after/ownerSteps',90),
 'shadow draw':('sides/1/shadow/draw',177),
 'removed triangles':('sides/1/main/tri',0),
 'different view':('sides/1/reflection/viewHash','0'*64),
 'order or transform':('sides/1/main/rowHash','f'*64),
 'material guard':('sides/1/reflection/errors',['material']),
 'missing uniform':('sides/1/reflection/gl/2',45),
 'wrong GL count':('sides/1/main/gl/0',45),
 'missing matrix':('sides/1/main/checked',0),
 'missing water':('sides/1/main/water',0),
 'reflection alpha':('compares/reflection/A1B/alpha',1),
 'reflection larger':('compares/reflection/BA2/peak',2),
 'shadow pixel':('compares/shadow/A1A2/pixels',1),
 'grade pixel':('compares/grade/A1B/pixels',1),
 'wrong sample order':('timing/7/path','A'),
 'changed submit':('timing/5/submit',0),
 'missing frame':('timing/6/serial',33),
}
ok=[]
for tag,(path,value) in cases.items():
 d=copy.deepcopy(original);v=d
 keys=[int(k) if k.isdigit() else k for k in path.split('/')]
 for k in keys[:-1]:v=v[k]
 assert v[keys[-1]]!=value
 v[keys[-1]]=value
 try:verify(d)
 except AssertionError:ok.append(tag)
 else:raise SystemExit('accepted mutation '+tag)
print(json.dumps(dict(rejected=ok,passed=len(ok),realDataReproduced=True),indent=2))
