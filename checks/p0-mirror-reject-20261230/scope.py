"""Prepare only the original-query census. Keep input coordinates and host privately."""
from pathlib import Path
import json, re, sys, subprocess, shutil, math, hashlib, os
assert __debug__
os.umask(0o077)
mobile,fixture,arrival,old,work=map(lambda k:Path(k).resolve(),sys.argv[1:6])
src=mobile/'coach'
here=Path(__file__).resolve().parent
def sha(b): return hashlib.sha256(b).hexdigest()
def read(p,h):
 b=p.read_bytes();assert sha(b)==h,p.name
 return json.loads(b)
expected='5e555ce4340155d08b940ce6112091f95efc8b890721011e19605da052fc4d49'
files=sorted((p.relative_to(src).as_posix(),p)for sub in src.iterdir()if sub.name!='node_modules'for p in([sub]if sub.is_file()else sub.rglob('*'))if p.is_file())
h=hashlib.sha256()
for k,p in files:
 assert not p.is_symlink()
 h.update(k.encode()+b'\0'+p.read_bytes()+b'\0')
assert len(files)==861 and h.hexdigest()==expected
assert subprocess.check_output(['node','play.mjs','--verify'],cwd=mobile/'web1/runner',text=True).strip()=='OK 101 9c8b28240bb5d6fd607b879f7bce1aa63c57dcf2f8ad8165c42999d607e255ff'
prefix=(fixture/'prefix').read_text()
normalized=re.sub(r'const base=\{.*?\},\{web,disk,flora\}=base;','const base=!HERE!,{web,disk,flora}=base;',prefix)
assert sha(normalized.encode())=='fb2af988ed505df30c0c9c15e63c6d76b9691ea7e52f5441cb946c39d5b951a2'
base=json.loads(re.search(r'const base=(\{.*?\}),\{web,disk,flora\}=base;',prefix)[1])
assert Path(base['web'])==mobile/'web1/runner/web'
assert sha(Path(base['disk']).read_bytes())=='5f8dda3f718691496ee73b17378a9d4e8ba35e2ba39e227682b01fe52da21fd4'
assert sha(Path(base['flora']).read_bytes())=='6dfcb5e33583a30bc7e730e3010c4a9a2188f3e94e620caf76ce272f26685b5c'
assert sha((fixture/'bindings.ts').read_bytes())=='e0c75c4e2073d37857e3726fc6420da639f329f105ce23016ec4cfde49b44900'
assert sha((fixture/'driver.ts').read_bytes())=='dbccc3ebaee3a7e5abec07c6be5ebd96baa64f9a3f05b277e873e19ac0e00da5'
a=read(arrival/'wide/raw.json','24301828c25210ac73c0bfbc329283eecc5163a71abca94aecca51bff8eb6d66')
b=read(arrival/'check/raw.json','f3bfcbdc716a5cb1299c1d683b7ca10188297149d5b8a65a5b718976920e3734')
cams=read(old/'camera-private.json','e0f31be143a0b5cca6d75a3f597927f1dd3e3fc366bdaee44037d43e0cd2de9d')
trace=read(old/'raw.json','ffd3e7dc8e19f1beedb94c9adf93988d026d3769997451604fb6d75f60a5f5c4')
prior=list(read(old/'staged/index.json','5cfeb79a3e1c800e6af112e2025e539fcf5360afc3e34ca666eb6deedd205f0a')['cells'])
def window(cam,span=10,r=3):
 x,_,z=cam
 return [str(math.floor(x/span)+i)+','+str(math.floor(z/span)+j)for i in range(-r,r+1) for j in range(-r,r+1)]
assert len(prior)==70 and len(cams)==len(trace['frames'])==182
assert len(a['rows'])==len(b['rows'])==18
groups={'catalog':prior}
route=set();prev=set();under=set();poses=[]
for i,(c,f)in enumerate(zip(cams,trace['frames'])):
 w=window(c[0]);new=[k for k in w if k not in prev]
 u=set(window(c[0],16,2))
 assert len(new)==f['times']['g']['make']and len(u-under)==f['times']['u']['make']
 if new:
  label='cold' if i==0 else 'settle' if i==1 else ('swing' if f['name']=='swing'else 'walk')+str(i)
  groups[label]=new
 if new or u!=under:
  poses.append(dict(i=i,cam=c,g=f['times']['g']['make'],u=f['times']['u']['make'],geo=f['geo']))
 prev=set(w);under=u;route.update(w)
assert len(route)==72 and len(route&set(prior))==52
for i,(x,y)in enumerate(zip(a['rows'],b['rows'])):
 w=window(x['cam'])
 assert w==window(y['cam'])
 if i<16:assert w==window(cams[min(i,1)][0])
 if i==16:
  assert not set(w)&set(window(a['rows'][15]['cam']))
  groups['arrival']=w
 if i==17:assert w==groups['arrival']
for name in ['swing','walk']:groups[name]=sum([v for k,v in groups.items() if k.startswith(name)],[])
groups['hot']=groups['swing']+groups['walk']
keys=list(dict.fromkeys(k for v in groups.values() for k in v))
assert (len(keys),len(groups['hot']),len(poses))==(139,70,14)
work.mkdir(mode=0o700)
(work/'node_modules').symlink_to(src/'node_modules',target_is_directory=True)
shutil.copyfile(fixture/'bindings.ts',work/'bindings.ts')
(work/'private.json').write_text(json.dumps(dict(keys=keys,groups=groups,poses=poses)))
(work/'count.mjs').write_text(prefix+'\n'+(here/'count.mjs').read_text())
subprocess.run(['node','--check',work/'count.mjs'],check=True)
print('Pinned original 861 files and 101 assets. Unique keys',len(keys),'arrival',len(groups['arrival']),'crossings',len(groups['hot']))
