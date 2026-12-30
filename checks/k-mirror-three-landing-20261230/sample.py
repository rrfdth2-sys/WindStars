"""Derive the read-only joint CPU entry from c064f338's tested adapter.
The committed M04 menu sequence runs first. A separate suffix then examines
map permissions in that one live session. No writes to game sources.
"""
from pathlib import Path
import sys,os,subprocess,re,json
from compose import inventory,digest,read,sha,treeCheck,base,m04
assert __debug__
os.umask(0o077)
here=Path(__file__).resolve().parent
w,menu,inputs,ea,tree,out=map(lambda p:Path(p).resolve(),sys.argv[1:])
assert not out.exists() and not out.is_relative_to(tree) and not out.is_relative_to(w)
treeCheck('joint',tree)
joint='b781b2a6ecd3a2f1db5b09544203d6b61aa6696642e02d270b4b4b7bb7c545d7'
assert digest(inventory(tree))==joint and digest(inventory(w/'coach'))==base
expected={
 'native.py':'1a176187206e1fb1a9bcf72c3af01b06825bb1593c22a39dca3eb44d0ccf3047',
 'entry.mjs':'b58da51aa6416a181e4da8ffe04bd7987c008c241ff0f6bb7092bbab4b988c7e',
 'session.mjs':'5fc1232c48a5222a3736cc203d3d5fb300eb184205621ffd58efc6cc900c7d63',
 'native.json':'d888344be8459da04792c012551a97c2adc8a69dbfc8f5fc4a98236cf9638fe6',
 'checked.json':'99164fbc40d24132fb8b2d8274b987148ecca377e628f02f126c9123f6055f9c'}
for name,h in expected.items():assert sha((ea/name).read_bytes())==h,name
flags=json.loads(re.search('^const flags=(.+);$',(w/'menu/host.mjs').read_text(),re.M).group(1))
assert len(flags)==57 and flags==read(w/'web1/observed.json')['effective']
out.mkdir()
for k in ['entry.mjs','checked.json','session.mjs']:(out/k).write_bytes((ea/k).read_bytes())
(out/'boundary.mjs').write_bytes((here/'boundary.mjs').read_bytes())
adapter=(ea/'native.py').read_text()
def change(key,value):
 global adapter
 assert adapter.count(key)==1,key
 adapter=adapter.replace(key,value,1)
change("way='candidate'","way='joint'")
change("tree=temp/'tree'","tree=verified")
i=adapter.index("overlay=files(")
j=adapter.index("for d in [temp,tree]:",i)
change(adapter[i:j]+"for d in [temp,tree]:","for d in [temp]:")
change("idx['treeDigest']=='"+m04+"'","idx['treeDigest']=='"+joint+"'")
assert adapter.count('verified/way')==4
adapter=adapter.replace('verified/way','verified')
change("(verified/'checked.json').read_bytes())[way]","(here/'checked.json').read_bytes())['candidate']")
change("receipt['tree']==idx['treeDigest']","receipt['tree']=='"+m04+"'\nassert json.loads((temp/'mounted').read_bytes())=={k:v for k,v in receipt.items() if k not in ('tree','files','tsc')}")
change("route=(here/'session.mjs').read_text()","route=(here/'session.mjs').read_text()+'\\n'+(here/'boundary.mjs').read_text()")
change("timeout=118","timeout=200")
assert "os.link(" not in adapter
(out/'driver.py').write_text(adapter)
runner=out/'cpu'
cmd=[sys.executable,'-B',out/'driver.py',w,menu,inputs,runner,tree]
result=subprocess.run(cmd)
assert digest(inventory(w/'coach'))==base and digest(inventory(tree))==joint
result.check_returncode()
first=read(runner/'passage.json')
prior=read(ea/'native.json')
assert first['treeDigest']==joint and first['phase']=='joint'
same={k for k in first if first[k]==prior.get(k)}
diff=sorted(set(first)-same)
record=dict(hostSha256=sha((out/'driver.py').read_bytes()),sourceTree=joint,transform=read(runner/'mounted'),baseline=expected,
 flags=len(flags),cpuExit=result.returncode,m04ComparedKeys=len(prior),m04DifferingKeys=diff,completed=read(runner/'boundary.json')['finished'])
(out/'adapter.json').write_text(json.dumps(record,indent=2)+'\n')
print('compared',len(prior),'different',diff)
