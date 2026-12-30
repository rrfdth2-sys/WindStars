"""Offline-only. Use local signed-off original inputs. No browser, game edits or package."""
import hashlib,json,os,re,subprocess,sys
from pathlib import Path
assert __debug__
os.umask(0o077)
here=Path(__file__).resolve().parent
mobile,native,inputs,bower,out=map(lambda x:Path(x).resolve(),sys.argv[1:6])
assert sys.argv[6:] in ([],['--release'])
release=bool(sys.argv[6:])
src=mobile/'coach'; web=mobile/'web1/runner/web'; tree=native/'tree'
assert not out.exists() and not any(out.is_relative_to(k) for k in (mobile,native,inputs,bower))
def files(base):
 return {p.relative_to(base).as_posix():p for top in base.iterdir() if top.name!='node_modules'
    for p in (top.rglob('*') if top.is_dir() else [top]) if p.is_file()}
def digest(base):
 h=hashlib.sha256()
 for k,p in sorted(files(base).items()):
  assert not p.is_symlink()
  h.update(k.encode()+b'\0'+p.read_bytes()+b'\0')
 return [len(files(base)),h.hexdigest()]
sha=lambda b:hashlib.sha256(b).hexdigest()
pin=lambda p:sha(p.read_bytes())
read=lambda p:json.loads(p.read_bytes())
mobileID=digest(src); joinedID=digest(tree)
assert mobileID==[861,'5e555ce4340155d08b940ce6112091f95efc8b890721011e19605da052fc4d49']
assert joinedID==[873,'ec905e4bd494b73227e3715ccc31a2b69407de22d7adc099795fbf03ed393bd8']
delta=sorted(k for k,v in files(tree).items() if not (src/k).exists() or pin(src/k)!=pin(v))
assert all(k.startswith('src/preview/m04-tour/') or k in ('tools/m04-69.mjs','src/preview/m04-d/ridge.ts') for k in delta)
assert files(src).keys()<=files(tree).keys()
manifest=[dict(name=k,bytes=p.stat().st_size,sha256=pin(p))for k,p in sorted(files(web).items())]
wid=sha(json.dumps(manifest,separators=(',',':'),ensure_ascii=False).encode())
assert len(manifest)==101 and wid=='9c8b28240bb5d6fd607b879f7bce1aa63c57dcf2f8ad8165c42999d607e255ff'
assert pin(native/'mounted.private.ts')=='3bf9b2fea0f7726e023cb3e655aa5e2608c98f45ee6e4c8f4a18016c57158aac'
assert pin(native/'bindings.ts')=='da70377bceddcfe4fc5887456fabac050d895e3ed7959696b4a67a9c3ad630f5'
assert pin(bower/'web.json')=='d75ae3c82d9b9f61ede31bb043cba29fc6da40769ba884f5a254c7c4346ba7fa'
assert read(bower/'gate.json')['atEnd']==dict(calls=4460,triangles=6192380)
maps=[inputs/'field-habitat-v1/districts.json',inputs/'flora.json']
assert list(map(pin,maps))==['5f8dda3f718691496ee73b17378a9d4e8ba35e2ba39e227682b01fe52da21fd4','6dfcb5e33583a30bc7e730e3010c4a9a2188f3e94e620caf76ce272f26685b5c']
r=src/'node_modules/three/src/renderers'
pinned={p:pin(r/p) for p in ['WebGLRenderer.js','webgl/WebGLRenderLists.js','webgl/WebGLInfo.js','webgl/WebGLShadowMap.js']}
assert list(pinned.values())==['35cea4871231c3fddc3517dcd03fc876bdb8f9e73f1a77042b35e3de0498c4cd','60355cfaded59c50e2a846eb30702b80bf1b84ae201300685a0889411b032f73','e6c56a02eaed28924ce31b76a67d7cebc717818f1ab5b87bc07320f975debddd','7c157a05d05d1f3f4d1090dbb923a6f14f0f03e799d64680d278d2a55f915041']
host=re.sub(r'const base=\{".+?\},\{web,disk','const base=INPUTS,{web,disk',(native/'host.mjs').read_text())
assert sha(host.encode())=='e252da42cf804504965f64afc698f4107e1f362c1390a8036c31b51205db5553'
assert 'const flags='+json.dumps(read(mobile/'web1/observed.json')['effective'])+';' in host
host=host.replace('const base=INPUTS','const base='+json.dumps(dict(disk=str(maps[0]),flora=str(maps[1]),web=str(web))))
lines=host.splitlines()
def section(a,b):return '\n'.join(lines[a-1:b])+'\n'
stage={84:'assets',85:'sky',86:'terrain',87:'peaks',88:'eco',89:'monuments',90:'banks',96:'valley',100:'world',101:'wayfinding',102:'court',103:'scenery',104:'bloom',105:'falls',106:'optics',107:'expedition',108:'reef',110:'batch',112:'paint',116:'lamina',117:'habitat',119:'game',121:'hero',125:'rail',128:'ridge',132:'tour',139:'settlement',150:'runtime'}
for n,s in stage.items():
 lines[n-1]='phase("'+s+'");'+lines[n-1]
for n,var in [(87,'range'),(89,'landmarks'),(102,'court'),(105,'cascades'),(106,'optics'),(117,'meadow04')]:
 head,tail=lines[n-1].split(';',1)
 lines[n-1]=head+';const '+var+'='+tail.lstrip(' ;')
lines[117]='const details=detailsAtBoot(scene);'
lines[137]+='\nconst extras=await addExtras(scene,mod,land,book);'
fields='range,landmarks,court,cascades,optics,meadow04,details,extras,sky,school,'
lines[155]=lines[155].replace('...context,','...context,'+fields.replace('school,',''))
lines[196]=lines[196].replace('{mod,','{'+fields+'mod,')
s=section(1,213)+section(225,244)+section(259,265)+section(370,418)+section(421,421)
s=s.replace('width:844,height:390','width:800,height:450').replace('innerWidth=844;globalThis.innerHeight=390','innerWidth=800;globalThis.innerHeight=450')
s+='importedBodyPlaceholder\n}\n'
s=s.replace('importedBodyPlaceholder',(here/'walk.mjs.in').read_text())+(here/'lists.mjs.in').read_text()+'\n'+(here/'pair.mjs.in').read_text()+'\nawait withHost(null,null,run,"tour")\n'
out.mkdir(parents=True)
(out/'node_modules').symlink_to(src/'node_modules',target_is_directory=True)
(out/'bindings.ts').symlink_to(native/'bindings.ts')
if release:
 assert pin(native/'extract.mjs')=='de69053f4bb2a5af0c5e727e0df5c7cccdd1723a302a360fcc74a6d9841e2ad4'
 subprocess.run(['node',native/'extract.mjs',src,inputs,web,out/'mounted'],check=True,timeout=40)
 assert pin(out/'mounted.private.ts')==pin(native/'mounted.private.ts')
 # Identical generated boot code, different preview modules. The original has no flower menu.
 sel='if(n===48)choice(openGuide(),"m04Bower","沿花坡寻蓝蝶","bower")'
 assert s.count(sel)==1
 s=s.replace(sel,'if(n===48)assert(!m04tour.active())')
 # Longer timing blocks only, to reduce CPU clock quantization.
 s=s.replace('q<8;q++','q<96;q++').replace('block:8,us:raw','block:96,us:raw')
else:(out/'mounted.private.ts').symlink_to(native/'mounted.private.ts')
(out/'host.mjs').write_text(s)
(out/'tree.ts').write_bytes((here/'tree.ts').read_bytes())
subprocess.run(['node','node_modules/typescript/bin/tsc','--strict','--target','es2022','--module','esnext','--moduleResolution','bundler','--skipLibCheck','tree.ts'],cwd=out,check=True)
(out/'tree.js').rename(out/'tree.mjs')
(out/'refs.json').write_text(json.dumps({a['steps']:dict(p=a['p'],**a['renderer']) for a in read(bower/'web.json')['path']}))
(out/'identity.json').write_text(json.dumps(dict(release=mobileID,four=joinedID,delta=delta,web=wid,r180=pinned),indent=1)+'\n')
subprocess.run(['node','--check',out/'host.mjs'],check=True)
subprocess.run(['node','--max-old-space-size=4096',out/'host.mjs',out],cwd=src if release else tree,env=dict(os.environ,GOMAXPROCS='1'),check=True,timeout=165)
assert digest(src)==mobileID and digest(tree)==joinedID
