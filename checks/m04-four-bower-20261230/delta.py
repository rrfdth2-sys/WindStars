"""Build or check only the optional two-line delta. Never touch the supplied source or Web tree."""
from pathlib import Path
import difflib,hashlib,json,os,subprocess,sys,tempfile
if not __debug__: raise RuntimeError('assertions required')
os.umask(0o077)
src,scratch=map(lambda x:Path(x).resolve(),sys.argv[1:3])
assert not scratch.is_relative_to(src) and scratch.is_dir()
here=Path(__file__).resolve().parent
a='src/preview/m04-tour/bower-art.ts'
t='tools/m04-69.mjs'
sha=lambda x:hashlib.sha256(x).hexdigest()
read=lambda k:(src/k).read_bytes()
before={k:read(k) for k in (a,t)}
key=lambda d:{k:sha(v) for k,v in d.items()}
assert key(before)=={a:'bb90af595e73ace2e735b745299925fa8a3b7e8c54a74e19b54a5db72580b2a7',t:'03675f104f64e2abf866de36da48bdff2fd89f388fd73fb79a94f5d26aea681a'}
def single(data,p,q):
 assert data.count(p)==1
 return data.replace(p,q)
after={a:single(before[a],b'arc*(1.27+.21*sin(turn*t*2))',b'arc*(.22+(1.05+.21*sin(turn*t*2))*((1-q)**3+q*(1-arc)**3))')}
after[t]=single(before[t],sha(before[a]).encode(),sha(after[a]).encode())
def pins(overlay):
 rows=json.loads(overlay[t].split(b'const proof=')[1].split(b'\nfunction attachRidge')[0])['files']
 assert len(rows)==99 and all(sha(overlay[k] if k in overlay else read(k))==v for k,v in rows.items())
 return rows
old,new=pins(before),pins(after)
assert set(new)==set(old) and [k for k in new if old[k]!=new[k]]==[a]
parts=[]
for k in (a,t):
 parts.append(f'diff --git a/{k} b/{k}\n')
 parts.extend(difflib.unified_diff(before[k].decode().splitlines(True),after[k].decode().splitlines(True),'a/'+k,'b/'+k,n=3))
delta=''.join(parts).encode()
patch=here/'arc.patch'
if sys.argv[3:]==['--emit']:
 with patch.open('xb') as f:f.write(delta)
else:assert len(sys.argv)==3 or sys.argv[3]=='--poses'
assert patch.read_bytes()==delta
with tempfile.TemporaryDirectory(prefix='flight-',dir=scratch) as tmp:
 d=Path(tmp)
 for k in before:
  (d/k).parent.mkdir(parents=True,exist_ok=True)
  (d/k).write_bytes(before[k])
 for k in ['node_modules','src/preview/m04-tour/bower-forge.json','src/preview/m04-d']:
  (d/k).symlink_to(src/k)
 def call(*cmd,check=True):
  return subprocess.run(cmd,cwd=d,stdout=subprocess.PIPE,stderr=subprocess.PIPE,check=check)
 def apply(*args,check=True):
  return call('git','-c','apply.whitespace=error','apply','--no-index',*args,str(patch),check=check)
 def bundle(label):
  # Isolated art-only modules. No game launcher or package build.
  script="""const b=require('esbuild');b.buildSync({stdin:{contents:'export {dressBower} from "./src/preview/m04-tour/bower-art";export {installTrail} from "./src/preview/m04-d/visual";export * as T from "three"',resolveDir:process.cwd(),loader:"ts"},bundle:true,external:["three"],format:"cjs",platform:"node",outfile:process.argv[1]})"""
  call('node','-e',script,label+'.cjs')
 poses=sys.argv[3:4]==['--poses']
 if poses:bundle('before')
 apply('--check')
 apply()
 assert all((d/k).read_bytes()==after[k] for k in before)
 assert apply('--check',check=False).returncode!=0
 call('node','--check',t)
 cmd=['node','node_modules/typescript/bin/tsc','--noEmit','--target','ES2022','--module','ESNext','--moduleResolution','Bundler','--strict','--skipLibCheck','--resolveJsonModule',a]
 r=call(*cmd,check=False)
 if r.returncode:raise RuntimeError(r.stdout.decode()[:600])
 if poses:
  bundle('after')
  record=subprocess.check_output(['node',str(here/'arc.cjs'),*sys.argv[4:],str(d)])
  assert json.loads(record)['patch']==sha(delta)
 apply('-R','--check')
 apply('-R')
 assert all((d/k).read_bytes()==before[k] and read(k)==before[k] for k in before)
 if poses:
  sys.stdout.buffer.write(record)
  raise SystemExit(0)
 print(json.dumps(dict(base='e37e8827227d66160aa8c371456c0f81b2f62a51',scope='Optional isolated motion-height change only. The Web visit did not contain this proposal.',
  before=key(before),after=key(after),patch=sha(delta),pins=[len(old),len(new)],tsc=cmd,tscExit=r.returncode,
  summarySyntax=0,repeatRejected=True,reverseExact=True,unchangedInput=True),indent=1))
