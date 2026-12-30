"""One no-output TypeScript check, using the existing project configuration."""
import json,sys,subprocess
from pathlib import Path
from compose import digest,inventory,read,sha,verify,treeCheck,edits,added
assert __debug__
src,out=map(lambda x:Path(x).resolve(),sys.argv[1:])
assert not out.exists()
treeCheck('joint',src)
v=inventory(src)
compileArgs=['node','node_modules/typescript/bin/tsc','--noEmit','--pretty','false','--listFiles']
result=subprocess.run(compileArgs,cwd=src,text=True,capture_output=True,timeout=120)
if result.returncode:
 print(result.stdout[:830],result.stderr[:240])
 result.check_returncode()
files={Path(s).resolve().relative_to(src).as_posix() for s in result.stdout.splitlines() if Path(s).is_absolute() and Path(s).resolve().is_relative_to(src)}
required={k for k in edits|added if k.endswith(('.ts','.json'))}|{'src/main.ts','src/map.ts','src/physics.ts','src/cartography/m02-world-ride.ts','src/preview/m04-tour/guide.ts','src/core/save.ts'}
assert required<=files,required-files
assert inventory(src)==v
r=dict(tree=digest(v),args=compileArgs,ts=read(src/'node_modules/typescript/package.json')['version'],tsconfig=sha(v['tsconfig.json']),sourceInputs=len(files),checked={k:sha(v[k])for k in sorted(required)},status=result.returncode,emit=False)
out.write_text(json.dumps(r,indent=2)+'\n')
print(r['ts'],r['sourceInputs'],len(required),'OK')
