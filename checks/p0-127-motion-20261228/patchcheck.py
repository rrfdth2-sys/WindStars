"""Apply and reverse the isolated private-source diffs in a temporary
directory containing just their edited files. Report complete source hashes.
No writes to the supplied tree. The original R8-63 input root is pinned."""
from pathlib import Path
import argparse,re,json,subprocess,tempfile,os
from run import inventory,sha,rootsha
assert __debug__
S63='c904e5237d2bdf7475369a4d2f63e4f299c8aaa3604ed359727206854fd96513'
def targets(patch):
 new=[]
 lines=patch.decode().splitlines()
 for i,line in enumerate(lines):
  if line.startswith('+++ b/'):
   name=line[6:]
   assert re.fullmatch(r'(src/|studio/forge/|tools/)[a-zA-Z0-9_./-]+',name),name
   assert '..'not in name and not Path(name).is_absolute()and name not in new
   assert i and lines[i-1]in ('--- /dev/null','--- a/'+name)
   new.append(name)
 assert new
 return set(new)
def verify(src,patches):
 base=inventory(src)
 assert rootsha(base)==S63 and len(base)==854
 files=[p.read_bytes()for p in patches]
 touched=set.union(*(targets(f)for f in files))
 other={k:v for k,v in base.items()if k not in touched}
 trail=[dict(files=len(base),source=rootsha(base))]
 with tempfile.TemporaryDirectory(prefix='motion127-source-')as d:
  d=Path(d)
  for name in touched:
   if name not in base:continue
   (d/name).parent.mkdir(parents=True,exist_ok=True)
   (d/name).write_bytes(base[name])
  def step(index,reverse):
   for opts in (['--check'],[]):
    cmd=['git','apply','--no-index','--whitespace=error-all']
    if reverse:cmd.append('--reverse')
    subprocess.run(cmd+opts+['-'],input=files[index],cwd=d,check=True)
   small=inventory(d)
   assert set(small)<=touched
   full=other|small
   return dict(files=len(full),source=rootsha(full))
  for i,f in enumerate(patches):
   trail.append(step(i,False)|dict(patch=f.name,sha256=sha(files[i])))
  for i in reversed(range(len(patches))):
   result=step(i,True)
   assert result.items()<=trail[i].items()
  assert result['source']==S63 and rootsha(inventory(src))==S63
 return dict(chain=trail,reverse=result['source'],edited=sorted(touched))
if __name__=='__main__':
 parser=argparse.ArgumentParser(description=__doc__)
 parser.add_argument('source',type=Path)
 parser.add_argument('diff',nargs='+',type=Path)
 parser.add_argument('--expected')
 opts=parser.parse_args()
 check=verify(opts.source,opts.diff)
 if opts.expected:assert check['chain'][-1]['source']==opts.expected
 print(json.dumps(check,indent=1))
