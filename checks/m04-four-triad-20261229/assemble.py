"""Replay three pinned input diffs on an exact, private Four D tree, without an in-place mode."""
import hashlib,json,os,subprocess,sys
from pathlib import Path

if not __debug__: raise RuntimeError("Assertions required")
here=Path(__file__).resolve().parent
base_id="63de75b59f15aaf1cebbc80daa60313360e010ab"
pins={
 "A":("27f8b162a3f680c775b34cb618b6b55fc5cbbb8a","mirror.patch","c11c95703eed7687fbceca1e65ad419becf6af30b5e07640389e699551275cd3"),
 "B":("3f21849854d31a52ba3066e50abc96fc8e99fbe2","lake-notice.patch","af57954fb3b2b083ab7ece93a3a9894aa4513df96765e17ca816d80a7d35be2c"),
 "C":("8b673fd4662f97d06b3eaa0137c47b3ca45a8e85","coach-toast.patch","e4c2ce4fdfa7d4294484fafd4904a05dcea4c2e93d252359f412d38598c0aff9"),
 "H":(None,"bind-style.patch","f0a07217db3b387a8658d99208ddaba1eaf15ac71a6cd9ffa6472ed52181487d")
}
known={
 "D":"701134f53f37cf41fa780dfdae29f68c993b82c45a9e05a4eceec47e783717ae",
 "A":"705c445f257002fb47d632ab3b0a0ab7bd8dac81470d8a47cbe729ab0600b245",
 "AB":"a128b714718f5424092d0b5154f5e0bf121a5c9b289ca7964d78b80cc4d884bb"
}
style="src/style.css"
tool="tools/m04-69.mjs"
tour="src/preview/m04-tour/"
tea=tour+"tea.ts"
lake=tour+"lake.ts"
additions={lake,tour+"lake-forge.json",tour+"lake-art.ts"}
scope=additions|{tea,tool,style}

def H(b):return hashlib.sha256(b).hexdigest()
def pin(p):return H(p.read_bytes())
def put(p,data):p.write_text(json.dumps(data,ensure_ascii=False,indent=2)+"\n")
def inventory(p):
 return {f.relative_to(p).as_posix():f.read_bytes() for f in sorted(p.rglob("*")) if f.is_file() and "node_modules" not in f.parts}
def tree(d):
 return H(b"".join(k.encode()+b"\0"+d[k]+b"\0" for k in sorted(d)))
def proof(d):
 return json.loads(d[tool].split(b"const proof=")[1].split(b"\nfunction attachRidge")[0])
def wrong(d):
 return sorted(k for k,v in proof(d)["files"].items() if H(d[k])!=v)

def assemble(base,out):
 original=inventory(base/"coach")
 assert len(original)==857 and tree(original)==known["D"] and not wrong(original)
 old=proof(original)
 assert len(old["files"])==83 and tea in old["files"] and style not in old["files"]
 assert H(original[style])=="bda4e5ca25061d3bd4eb61836e372a832456a3dc7643aaf1a6e099e2bc502914"
 assert all(pin(here/file)==digest for _,file,digest in pins.values())
 assert not out.is_relative_to(base)
 out.mkdir(mode=0o700)
 code=out/"coach"
 for k in original:
  f=base/"coach"/k
  g=code/k
  assert f.is_file() and not f.is_symlink()
  g.parent.mkdir(exist_ok=True,parents=True)
  if k in scope:g.write_bytes(original[k])
  else:os.link(f,g)
 assert inventory(code)==original
 states={}
 trials=[]
 def apply(op,reverse=False,expect=True):
  patch=here/pins[op][1]
  cmd=["git","apply","--no-index","--whitespace=error"]+(["--reverse"] if reverse else [])
  q=subprocess.run(cmd+["--check",patch],cwd=code,stderr=subprocess.PIPE)
  assert (q.returncode==0)==expect,(op,reverse,q.stderr)
  if expect:subprocess.run(cmd+[patch],cwd=code,check=True)
 def inspect(active):
  name="".join(sorted(active)) or "D"
  d=inventory(code)
  hasA="A" in active
  assert ("B" not in active) or hasA
  changed=({tea,tool}|additions if hasA else set())|({style} if active&{"B","C"} else set())
  assert d.keys()==original.keys()|(additions if hasA else set())
  assert {k for k in d if d[k]!=original.get(k)}==changed
  guard=proof(d)
  assert {k:v for k,v in guard.items() if k!="files"}=={k:v for k,v in old.items() if k!="files"}
  guarded=changed-{tool}
  if "B" not in active:guarded.discard(style)
  assert guard["files"]=={**old["files"],**{k:H(d[k]) for k in guarded}}
  assert not wrong(d)
  assert d[style].count(b"#toast:has(> .m04-lake-note)")==3*("B" in active)
  assert d[style].count(b" [data-m02=stop-tide]) #ws-full-perf")==4*("C" in active)
  digest=tree(d)
  if name in known:assert digest==known[name]
  row=dict(sourceSHA256=digest,files=len(d),guards=len(guard["files"]),style=H(d[style]),builder=H(d[tool]))
  assert states.setdefault(name,row)==row
  return name
 assert inspect(set())=="D"
 # All topological orders. A is required by B. H is a binding of B and C, never an independent feature.
 orders=["ABC","ACB","CAB"]
 for start,finish in zip(orders,["BCA","BAC","CBA"]):
  active=set()
  path=["D"]
  for op in start:
   apply(op)
   active.add(op)
   if active==set("ABC"):
    stale=inventory(code)
    assert wrong(stale)==[style]
    apply("H")
    fixed=inventory(code)
    assert fixed[tool]==stale[tool].replace(states["AB"]["style"].encode(),H(stale[style]).encode())
    assert all(fixed[k]==stale[k] for k in stale if k!=tool)
    apply("C",expect=False)
    apply("A",reverse=True,expect=False)
   path.append(inspect(active))
  for op in finish:
   if active==set("ABC"):apply("H",reverse=True)
   apply(op,reverse=True)
   active.remove(op)
   path.append(inspect(active))
  assert inventory(code)==original
  trials.append(path)
 for op in "ABCH":apply(op)
 assert inspect(set("ABC"))=="ABC" and inventory(base/"coach")==original
 src=inventory(code)
 result=dict(base=base_id,inputs={k:dict(ref=v[0],file=v[1],sha256=v[2]) for k,v in pins.items()},
             states=states,ordersAndReversals=trials,staleBeforeBinding=[style],duplicateCRejected=True,
             removeAWithBRejected=True,exactRestores=3,changed=sorted(scope),identicalBaseFiles=len(original)-3,
             retainedGuardPaths=len(old["files"]),retainedGuardDigests=sum(proof(src)["files"][k]==v for k,v in old["files"].items()),
             changedGuardedOriginal=[k for k,v in old["files"].items() if H(src[k])!=v],
             newGuards=sorted(proof(src)["files"].keys()-old["files"].keys()))
 put(out/"reversal.json",result)
 return result

if __name__=="__main__":
 base,out=map(lambda s:Path(s).resolve(),sys.argv[1:])
 print(json.dumps(assemble(base,out),indent=2))
