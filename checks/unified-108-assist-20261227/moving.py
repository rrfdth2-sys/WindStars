"""Independent Rapier fixture for the unchanged moving-body predicate."""
from integrate import *
from prepare import once
s,p=map(lambda t:Path(t).resolve(),sys.argv[1:])
source='src/cartography/m02-dry-step.ts';candidate=p/'candidate';t=p/'moving'
script=pin(s/'local/moving/moving.mjs','b73996fe962411db8f86791429e8f5163c93515be0dc8e22717ab9e07b012246').decode()
arc=pin(s/'local/moving/arc.json','fbd3b8e6e6bfac32a1013bbf5ef7323f71f6a651bd03e2cce4246c880571f7c7')
base=json.loads(pin(s/'checks/m02-57-69/moving.json','f728a58d2cdc7c2e2028bc0d50267995e3601ee2f1466fa06d73459991a7c664'))
src=pin(candidate/'coach'/source,base['source'])
assert tree(inventory(candidate/'coach'))==j(candidate/'result.json')['source']
assert source not in j(candidate/'result.json')['changedSource']
script=once(script,"build.changedSource['src/cartography/m02-dry-step.ts']",repr(base['source']))
put(t/'moving.mjs',script.encode());put(t/'m02-dry-step.ts',src);put(t/'arc.json',arc)
result=json.loads(subprocess.check_output(['node',t/'moving.mjs',candidate],env=env(t)))
assert result==base and len(result['records'])==8
save(p/'moving.json',result)
print('motion predicate in isolated Rapier world',len(result['records']),'both ways',base['predicate'])
