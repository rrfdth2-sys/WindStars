"""Regenerate a single stock-to-three patch. Read-only inputs, temporary sparse trees only."""
from pathlib import Path
import os,hashlib,sys,subprocess,json,difflib
if not __debug__:raise RuntimeError("assertions required")
os.umask(0o077)
base,old,r,w,u,out=map(lambda s:Path(s).resolve(),sys.argv[1:])
assert not out.exists() and not out.is_relative_to(base)
out.mkdir(parents=True)
sha=lambda b:hashlib.sha256(b).hexdigest()
pin=lambda f:sha(f.read_bytes())
get=lambda p:json.loads(p.read_bytes())
def files(d):
 return {q.relative_to(d).as_posix():q for q in d.rglob('*') if q.is_file() and 'node_modules' not in q.relative_to(d).parts}
def digest(mapping):
 h=hashlib.sha256()
 for k,p in sorted(mapping.items()):h.update(k.encode()+b'\0'+p.read_bytes()+b'\0')
 return h.hexdigest()
def check(mapping):
 m=json.loads(mapping[tool].read_bytes().split(b'const proof=')[1].split(b'\nfunction attachRidge')[0])
 assert all(pin(mapping[k])==v for k,v in m['files'].items())
 return m
def copies(target,source):
 for k,p in source.items():
  d=target/k;d.parent.mkdir(parents=True,exist_ok=True)
  with d.open('xb') as f:f.write(p.read_bytes())
def apply(d,p,*args,ok=True):
 r=subprocess.run(['git','apply','--no-index','--whitespace=error',*args,p],cwd=d,capture_output=True)
 assert (r.returncode==0)==ok,r.stderr[:500]
 return r.stderr.decode()
def once(s,a,b):
 assert s.count(a)==1,a
 return s.replace(a,b)
def hashes(d):return {k:pin(v) for k,v in sorted(files(d).items())}
folder='src/preview/m04-tour/'
tea=folder+'tea.ts';ridge='src/preview/m04-d/ridge.ts';tool='tools/m04-69.mjs'
scope=[tea,ridge,tool]
modules=lambda ids:[folder+n+ext for n in ids for ext in ['.ts','-art.ts','-forge.json']]
stock=files(base)
tree=digest(stock)
assert tree=='5e555ce4340155d08b940ce6112091f95efc8b890721011e19605da052fc4d49' and len(stock)==861
proof=check(stock)
assert len(proof['files'])==87
assert pin(old/'checked.json')=='2f745877ca82f1eaa081e81fb0d3adf844ef5a0074872c78f9447c8d23987f95'
prior=get(old/'checked.json')
assert prior['source']==tree
assert prior['candidate']['tree']=='ec905e4bd494b73227e3715ccc31a2b69407de22d7adc099795fbf03ed393bd8'
oldFiles=prior['outputs']
F=out/'sparse'
copies(F,{k:stock[k] for k in scope})
inputs={'roost':r,'windward':w,'cascade':u}
assert list(map(pin,inputs.values()))==[
 '8285cc4126e53eca02c0a0766a174d4a2ed5f48011e55c54a666a45b3f64f425',
 '32757a81dce8c216fc7eacf2ad596726e7ddd1f51ee6676699a47ae2ac13df87',
 '476f4b6bce0fa8fa40203432733d22a83c0a9cd0420265546cc42e4ae2093406']
oldType='type Prior=ReturnType<typeof import("./lake").makeLake>'
prev='lake'
donors={}
for name,patch in inputs.items():
 d=out/name
 copies(d,{k:stock[k] for k in scope})
 apply(d,patch,'--check');apply(d,patch)
 fresh=modules([name])
 assert set(files(d))==set(scope+fresh)
 check(stock|files(d))
 copies(F,{k:d/k for k in fresh})
 if name=='cascade':(F/ridge).write_bytes((d/ridge).read_bytes())
 spec=F/fresh[0]
 binding='type Prior=ReturnType<typeof import("./'+prev+'").make'+prev.capitalize()+'>'
 spec.write_text(once(spec.read_text(),oldType,binding))
 assert once(spec.read_text(),binding,oldType)==(d/fresh[0]).read_text()
 donors[name]=dict(patch=pin(patch),prior=prev,files={k:pin(d/k) for k in fresh})
 if name!='cascade':assert pin(d/ridge)==pin(stock[ridge])
 else:assert pin(d/ridge)==oldFiles[ridge]
 apply(d,patch,'-R','--check');apply(d,patch,'-R')
 assert digest(stock|files(d))==tree and set(files(d))==set(scope)
 prev=name
# The stock six walks, existing lake and tea wrap stay in the same order.
imports='import {makeLake} from "./lake"'
extras='\n'.join('import {make'+n.capitalize()+'} from "./'+n+'"' for n in inputs)
initial='  const original=makeLake(six(layer,view,d,toast),layer,toast,visual)'
chain="""  const lake=makeLake(six(layer,view,d,toast),layer,toast,visual)
  const forest=makeRoost(lake,layer,visual,collection)
  const original=makeCascade(makeWindward(forest,layer,visual,collection),layer,visual)"""
baseText=stock[tea].read_text()
s=once(once(baseText,imports,imports+'\n'+extras),initial,chain)
assert once(once(s,chain,initial),'\n'+extras,'')==baseText
(F/tea).write_text(s)
new=modules(inputs)
line=lambda k,p:'    "'+k+'": "'+pin(p)+'",'
s=stock[tool].read_text()
s=once(s,line(ridge,stock[ridge]),line(ridge,F/ridge))
s=once(s,line(tea,stock[tea]),'\n'.join(line(k,F/k) for k in sorted(new+[tea])))
(F/tool).write_text(s)
fm=stock|files(F)
assert len(fm)==870 and set(files(F))==set(new+scope)
m=check(fm)
assert len(m['files'])==96 and m==proof|dict(files=proof['files']|{k:pin(F/k)for k in [ridge,tea,*new]})
assert all(k not in stock for k in new) and all('bower' not in (F/k).read_text().lower()for k in new+scope)
same=[k for k in new+scope if pin(F/k)==oldFiles[k]]
wind=folder+'windward.ts'
assert set(same)==set(new+[ridge])-{wind}
assert sha(once((F/wind).read_text(),'typeof import("./roost").makeRoost','typeof import("./bower").makeBower').encode())==oldFiles[wind]
# Prove the only call-chain delta to the four-site version by restoring the optional step in memory.
s=once((F/tea).read_text(),'import {makeWindward}', 'import {makeBower} from "./bower"\nimport {makeWindward}')
s=once(s,'  const original=makeCascade(makeWindward(forest,','  const meadow=makeBower(forest,layer,visual,collection)\n  const original=makeCascade(makeWindward(meadow,')
assert sha(s.encode())==oldFiles[tea]
def diff(k):
 a=stock[k].read_text().splitlines(True) if k in stock else []
 b=(F/k).read_text().splitlines(True)
 return 'diff --git a/'+k+' b/'+k+'\n'+('' if a else 'new file mode 100644\n')+''.join(difflib.unified_diff(a,b,fromfile='a/'+k if a else '/dev/null',tofile='b/'+k,n=2))
delta=out/'journals.patch'
delta.write_text(''.join(map(diff,new+scope)))
assert not any(s in delta.read_text().lower()for s in ['bower','逐蜜','蓝蝶','requestanimationframe','new t.pointlight','localstorage','sessionstorage'])
fd=digest(fm)
expected=hashes(F)
apply(F,delta,'--check',ok=False)
apply(F,delta,'-R','--check');apply(F,delta,'-R')
assert set(files(F))==set(scope) and digest(stock|files(F))==tree
apply(F,delta,'--check');apply(F,delta)
assert expected==hashes(F) and digest(fm)==fd
receipt=dict(stock=tree,candidate=fd,base='437291b92faa19561ae6b32c5e95fe442f11acd1',four='e37e8827227d66160aa8c371456c0f81b2f62a51',
 patch=pin(delta),donors=donors,sameAsFour=same,onlyTypeAgainstFour=wind,
 commonTea=chain,removedFromFourOnly=modules(['bower']),pins=[87,96],fileCounts=[861,870],
 outputs=expected,duplicateRejected=True,reverseExact=True,reapplyExact=True)
(out/'compose.json').write_text(json.dumps(receipt,indent=1)+'\n')
print('Single patch',pin(delta),'private tree',fd)
