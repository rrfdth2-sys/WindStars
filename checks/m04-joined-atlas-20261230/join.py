"""Combine three independently verified, reversible previews on the clean mobile tree."""
from pathlib import Path
import os,sys,hashlib,subprocess,difflib,json,tempfile
if not __debug__:raise RuntimeError('assertions required')
os.umask(0o077)
base,r,b,p,h,out=map(lambda k:Path(k).resolve(),sys.argv[1:])
hsh=lambda s:hashlib.sha256(s).hexdigest()
pin=lambda f:hsh(f.read_bytes())
assert [pin(q) for q in (r,b,p,h)]==[
 '8285cc4126e53eca02c0a0766a174d4a2ed5f48011e55c54a666a45b3f64f425',
 'fdea4f43f1c0d40f805cf1110b16f81f8acb92e1ec2bde99131dcaabbc06e4e3',
 '01fec6cb0aaee40a45a1c31ffdc95d0ae354218e4573fb7536109655e3c23731',
 '32757a81dce8c216fc7eacf2ad596726e7ddd1f51ee6676699a47ae2ac13df87']
prefix='src/preview/m04-tour/'
tea=prefix+'tea.ts'
index='tools/m04-69.mjs'
before={k:(base/k).read_text() for k in (tea,index)}
assert hsh(before[tea].encode())=='299985936b0ab853012c90f54d3d254c111d0c3241b1ab5b1b0934ad3964828e'
proof=lambda s:json.loads(s.split('const proof=')[1].split('\nfunction attachRidge')[0])
old=proof(before[index])
assert len(old['files'])==87 and all(pin(base/k)==v for k,v in old['files'].items())
assert not out.exists()
out.mkdir()
files={};receipt={}
prev='lake'
for name,patches in [('roost',[r]),('bower',[b,p]),('windward',[h])]:
 with tempfile.TemporaryDirectory(dir=out) as w:
  work=Path(w)
  for k,v in before.items():
   q=work/k;q.parent.mkdir(parents=True,exist_ok=True);q.write_text(v)
  def apply(patch,*args,ok=True):
   a=subprocess.run(['git','apply','--no-index','--whitespace=error',*args,patch],cwd=work,capture_output=True)
   assert (a.returncode==0)==ok,a.stderr[:180]
   return a.stderr.decode()
  for patch in patches:apply(patch,'--check');apply(patch)
  new=[prefix+name+ext for ext in ['.ts','-art.ts','-forge.json']]
  assert {k.relative_to(work).as_posix() for k in work.rglob('*') if k.is_file()}==set(new)|set(before)
  stamps=proof((work/index).read_text())
  assert stamps==old|{'files':old['files']|{k:pin(work/k) for k in new+[tea]}}
  for conflict in (r,b,h):
   if conflict in patches:continue
   err=apply(conflict,'--check',ok=False)
   assert all(k in err for k in before)
  for k in new:files[k]=(work/k).read_text()
  # Preserve every runtime statement in the nine original files. Only the
  # TypeScript prior of the next two wrappers follows its actual predecessor.
  spec=new[0]
  original='type Prior=ReturnType<typeof import("./lake").makeLake>'
  assert files[spec].count(original)==1
  link='type Prior=ReturnType<typeof import("./'+prev+'").make'+prev.capitalize()+'>'
  files[spec]=files[spec].replace(original,link)
  assert files[spec].replace(link,original)==(work/spec).read_text()
  receipt[name]=dict(inputHashes=[pin(t) for t in patches],original={k:pin(work/k) for k in new},
    predecessor=prev,onlyTypeChange=prev!='lake',runtimePreserved=True)
  prev=name
  for patch in patches[::-1]:apply(patch,'-R','--check');apply(patch,'-R')
  assert all((work/k).read_text()==v for k,v in before.items()) and not any((work/q).exists() for q in new)
  receipt[name]['reverseExact']=True
imports='import {makeLake} from "./lake"'
original='  const original=makeLake(six(layer,view,d,toast),layer,toast,visual)'
chain="""  const lake=makeLake(six(layer,view,d,toast),layer,toast,visual)
  const forest=makeRoost(lake,layer,visual,collection)
  const meadow=makeBower(forest,layer,visual,collection)
  const original=makeWindward(meadow,layer,visual,collection)"""
extra='\n'.join('import {make'+n.capitalize()+'} from "./'+n+'"' for n in receipt)
assert before[tea].count(original)==1 and before[tea].count(imports)==1
files[tea]=before[tea].replace(imports,imports+'\n'+extra).replace(original,chain)
assert files[tea].replace(chain,original).replace('\n'+extra,'')==before[tea]
line=lambda k,v:'    "' + k + '": "' + hsh(v.encode()) + '",'
files[index]=before[index].replace(line(tea,before[tea]),'\n'.join(line(k,v) for k,v in sorted(files.items())))
assert proof(files[index])==old|{'files':old['files']|{k:hsh(v.encode()) for k,v in files.items() if k!=index}}
patch=''
for k,v in files.items():
 patch+='diff --git a/'+k+' b/'+k+'\n'+('' if k in before else 'new file mode 100644\n')
 patch+=''.join(difflib.unified_diff(before.get(k,'').splitlines(True),v.splitlines(True),'a/'+k if k in before else '/dev/null','b/'+k,n=2))
(out/'joined.patch').write_text(patch)
(out/'joins.json').write_text(json.dumps(dict(patch=hsh(patch.encode()),previews=receipt,sites=sorted(before),
  routeFactory=chain,guardFiles=[87,96],sharedOutputs=sorted(files)),indent=1)+'\n')
print('Delta',len(files),hsh(patch.encode()))
