"""Check the output against the pinned AB build and single C overlay, offline."""
import re,json,sys
from pathlib import Path
from assemble import H,inventory,put,proof,wrong,tree,pin,style,base_id
out,entry,ab=map(lambda v:Path(v).resolve(),sys.argv[1:])
abc=out/'runner/web'
def inventory_id(folder):
 items=[dict(name=k,bytes=len(v),sha256=H(v)) for k,v in inventory(folder).items()]
 return H(json.dumps(items,ensure_ascii=False,separators=(',',':')).encode())
assert inventory_id(entry/'web')=='c1c06468ed700c272cf44f0e40394842025030c29c1a4ad5dbe8eb8e4fd59e06'
assert inventory_id(ab/'web')=='c54de172de908bce1be7aa7ba975bd047b6fdd474ea946486b9885726df58984'
assert inventory_id(abc)=='de588435c3fb7df6c1aba94cc5b4010307407f9082affb439e2bd97371fcbf76'
def logical(k):
 if k.startswith("assets/") and k.endswith((".js",".css")):
  return re.sub(r"-[a-zA-Z0-9_-]{8}(\.(?:css|js))$",r"\1",k)
 return k
a=inventory(ab/'web'); b=inventory(abc)
before={logical(k):k for k in a}
after={logical(k):k for k in b}
assert before.keys()==after.keys() and len(before)==len(a)==len(b)==101
renames={after[k][7:].encode():before[k][7:].encode() for k in before if before[k]!=after[k]}
assert len(renames)==15 and set(renames).isdisjoint(renames.values())
assert sum(k.endswith(b'.js') for k in renames)==14
references=0
for k in before:
 x,y=a[before[k]],b[after[k]]
 if k=='assets/index.css':continue
 if k=='index.html' or (k.startswith('assets/') and k.endswith('.js')):
  for new,old in renames.items():
   references+=y.count(new)
   y=y.replace(new,old)
 assert x==y,k
assert references and len([k for k in before if k.startswith('assets/') and k.endswith('.js')])==29
base=(entry/'web/assets/index-DK68jbE2.css').read_bytes()
old=a[before['assets/index.css']]
new=b[after['assets/index.css']]
bare=b':has(>#m02-rail-controls:not([hidden])>[data-m02-speed-panel]'
only=bare+b') #ws-full-perf'
coach=bare+b',>#m02-unified-yard-controls.m02-coach-panel:not([hidden]),>#m02-rail-controls:not([hidden]) [data-m02=stop-tide]) #ws-full-perf'
yard=coach.replace(b'.m02-coach-panel',b'')
def apply_c(css):
 assert css.count(only)==4
 changed=css.replace(only,coach).replace(coach+b'>button[hidden]',yard+b'>button[hidden]')
 assert changed.count(coach)==3 and changed.count(yard)==1
 assert changed.replace(coach,only).replace(yard,only)==css
 return changed
single=apply_c(base)
assert H(single)=='2731b0e22456b31d0a19474f7fcd7bd6598bddbaed4e976a30f72e6f43b2bcf8'
assert apply_c(old)==new and len(single)-len(base)==len(new)-len(old)==436
assert H(new[-13309:])==H(base[-13309:])=='92bd25efc35de9f964b1fb4331b85e7e40b28375e13fdb04c5f527c08592ab0d'
# The three Mirror-only blocks must be the entire difference from the verified C overlay.
i=next(n for n in range(len(single)) if single[n]!=new[n])
length=len(new)-len(single)
assert length==747 and new[:i]+new[i+length:]==single
assert new.count(b'#toast:has(>.m04-lake-note)')==3
assert new.count(b'[data-m02=stop-tide]) #ws-full-perf')==4
code=inventory(out/'coach')
assert not wrong(code) and tree(code)=='e2ba5f071004503e47025010d4596a477268214acf879bd7ed8dffb9a1e07e92'
assert sum(k.startswith('assets/') and k.endswith('.js') for k in before if before[k]==after[k] and b[after[k]]==a[before[k]])==15
main=code['src/main.ts'].decode()
for line in ['el("map").onclick = () => showMap();','el("clock").onclick = el("settings").onclick = settings;',
             'el("toast").textContent = s;','clearTimeout(timer);','timer = window.setTimeout(() => (el("toast").style.opacity = "0"), 2900);']:
 assert main.count(line)==1
report=dict(base=base_id,referenceAB=inventory_id(ab/'web'),candidate=inventory_id(abc),
            equalUnchangedNamesAndBytes=sum(k in a and a[k]==v for k,v in b.items()),jsChunks=29,
            sameJSNamesAndBytes=15,renamedJS=14,exactAfterReversingAssetNames=29,
            restoredAssetReferencesInJSAndHTML=references,htmlIdenticalAfterNameRestoration=True,
            cssSizes=dict(D=len(base),AB=len(old),C=len(single),ABC=len(new)),suffixBytesUnchanged=13309,
            cOnlyCSS=H(single),combinedCSS=H(new),exactABplusC=True,broaderHiddenSelector=1,narrowLayoutSelectors=3,
            lakeRules=3,oneShotTimerMs=2900,unchangedMapSettingsHandlers=True)
put(out/'comparison.json',report)
print(json.dumps(report))
