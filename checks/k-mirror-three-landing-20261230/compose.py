"""Prove both routes from pristine stock and materialise exactly one isolated source tree.
No original files, dependencies, Web bundles, profiles or APKs are written.
"""
from pathlib import Path
import hashlib,json,os,sys,subprocess,shutil
assert __debug__
os.umask(0o077)
here=Path(__file__).resolve().parent
base='5e555ce4340155d08b940ce6112091f95efc8b890721011e19605da052fc4d49'
m02='2922a1726a93b953ae36c0bb5405dcc22dc75a86f597f551da5016b95c39c4d2'
m04='cf1e56844e417cde01d3a2fd5c8a0c20c04d07c63681e8c188fbae345a613995'
sha=lambda b:hashlib.sha256(b).hexdigest()
read=lambda p:json.loads(p.read_bytes())
landing='src/perf-travel.ts'
tool='tools/m04-69.mjs'
added={'src/preview/m04-tour/'+k+ext for k in ('cascade','roost','windward')for ext in ('.ts','-art.ts','-forge.json')}
edits={landing,tool,'src/preview/m04-d/ridge.ts','src/preview/m04-tour/tea.ts'}
def inventory(root):
 data={}
 for d,dirs,names in os.walk(root):
  dirs[:]=[key for key in dirs if key not in ('.git','node_modules')]
  assert not any((Path(d)/k).is_symlink() for k in dirs+names)
  for n in names:
   p=Path(d)/n
   if p.name!='.git':data[p.relative_to(root).as_posix()]=p.read_bytes()
 return data
def digest(data):
 h=hashlib.sha256()
 for k,b in sorted(data.items()):h.update(k.encode()+b'\0'+b+b'\0')
 return h.hexdigest()
def verify(data):
 p=json.loads(data[tool].split(b'const proof=')[1].split(b'\nfunction attachRidge')[0])
 assert all(sha(data[k])==h for k,h in p['files'].items())
 return p
def treeCheck(kind,tree):
 m=read(here/'composition.json')
 assert m['hashes']['stock']==base and m['hashes']['landing']==m02 and m['hashes']['journals']==m04
 data=inventory(tree)
 assert digest(data)==m['hashes'][kind],('wrong tree',kind,digest(data))
 assert len(verify(data)['files'])==(87 if kind in ('stock','landing')else 96)
 assert sha((here/'joint.patch').read_bytes())==m['jointPatch']
 print(kind,len(data),digest(data))
def build():
 mobile,prior,journals,src02,src04,public,out=map(lambda p:Path(p).resolve(),sys.argv[1:])
 stock=mobile/'coach'
 assert not out.exists() and not out.is_relative_to(stock) and shutil.disk_usage(out.parent).free>250*1024**2
 assert sha((journals/'compose.json').read_bytes())=='9b7506cffd4787ff1067a0ef8039332855a346bf65f490c8fdaa13f2afa4a68d'
 a=prior/'landing.patch';b=journals/'journals.patch'
 aa=a.read_bytes();bb=b.read_bytes()
 assert sha(aa)=='ade820f5846aa2daa62121760c80c5c52fd513972a3e10a6470bb82e2b127920'
 assert sha(bb)=='4afb206555ff192539e406b44df3dee19e3807a0c8db4194d4d1deec2ab14cce'
 original=inventory(stock);one=inventory(src02);two=inventory(src04)
 assert [digest(q) for q in (original,one,two)]==[base,m02,m04]
 assert [len(q) for q in (original,one,two)]==[861,861,870]
 def changed(q):return {k for k in original.keys()|q.keys() if original.get(k)!=q.get(k)}
 assert changed(one)=={landing} and changed(two)==(edits-{landing})|added
 assert changed(one).isdisjoint(changed(two)) and two.keys()-original.keys()==added
 assert {k:sha(two[k])for k in changed(two)}==read(journals/'compose.json')['outputs']
 assert one[landing].count(b'\n')==5+original[landing].count(b'\n')
 both=two|{landing:one[landing]}
 proof=verify(original);p=verify(both)
 assert verify(one)==proof and verify(two)==p
 assert len(proof['files'])==87 and len(p['files'])==96 and landing not in p['files']
 assert p==proof|{'files':proof['files']|{k:sha(both[k]) for k in changed(two)-{tool}}}
 assert not any('bower' in k for k in changed(both)) and changed(both)==edits|added
 assert not any(k.startswith(('src/world/','src/cartography/','src/core/','src/physics','studio/','src/render','src/controls')) for k in changed(both))
 combined=b'diff --git a/src/perf-travel.ts b/src/perf-travel.ts\n'+aa+bb
 patch=out/'joint.patch'
 out.mkdir()
 patch.write_bytes(combined)
 assert combined.count(b'diff --git ')==13
 if (here/'joint.patch').exists():assert combined==(here/'joint.patch').read_bytes()
 # Only the four modified originals are writable private copies. Unchanged inputs
 # are read exclusively. No public model or browser directory is copied.
 tree=out/'tree'
 for k,v in original.items():
  dest=tree/k;dest.parent.mkdir(exist_ok=True,parents=True)
  if k in edits:dest.write_bytes(v)
  else:os.link(stock/k,dest)
 hashes={k:digest(d)for k,d in [('stock',original),('landing',one),('journals',two),('joint',both)]}
 history=[]
 def apply(q,expected,*options,reject=False):
  args=['git','apply','--no-index','--whitespace=error',*options]
  check=subprocess.run(args+['--check',q],cwd=tree,capture_output=True)
  if reject:assert check.returncode==1
  else:
   assert not check.returncode,check.stderr[:200]
   subprocess.run(args+[q],cwd=tree,check=True)
  data=inventory(tree);assert digest(data)==hashes[expected]
  history.append(dict(patch=q.name,options=options,check=check.returncode,applied=not reject,tree=expected,pins=len(verify(data)['files']),files=len(data)))
 assert inventory(tree)==original
 apply(a,'landing');apply(b,'joint')
 apply(patch,'joint',reject=True)
 apply(a,'journals','-R');apply(b,'stock','-R')
 apply(b,'journals');apply(a,'joint')
 apply(b,'landing','-R');apply(a,'stock','-R')
 apply(patch,'joint')
 apply(patch,'journals','-R','--include=src/perf-travel.ts')
 apply(patch,'joint','--include=src/perf-travel.ts')
 apply(patch,'landing','-R','--exclude=src/perf-travel.ts')
 apply(patch,'joint','--exclude=src/perf-travel.ts')
 apply(patch,'stock','-R')
 apply(patch,'joint')
 assert inventory(tree)==both and inventory(stock)==original and inventory(src02)==one and inventory(src04)==two
 # Read-only baseline asset reference, not a joint Web build.
 receipt=read(mobile/'web1/proof.json');web=mobile/'web1/runner';assets=inventory(public)
 assert receipt['source']==base and receipt['manifest']=='9c8b28240bb5d6fd607b879f7bce1aa63c57dcf2f8ad8165c42999d607e255ff'
 assert len(assets)==70 and all((web/'web'/k).read_bytes()==v for k,v in assets.items())
 assert subprocess.check_output(['node','play.mjs','--verify'],cwd=web,text=True).strip()=='OK 101 '+receipt['manifest']
 assert sha((mobile/'web1/observed.json').read_bytes())=='2fd47e4c1c44ae7b571284a1d06189bfdba6d1ecc42419a2924857138be6fb01'
 old=read(mobile/'signed.json')
 assert sha((mobile/'delivery'/old['apk']).read_bytes())==old['sha256']=='6a990be8405edff03d64217997953863407b9178d3220b8c54fb6941e0e1f723'
 mods=tree/'node_modules';mods.mkdir()
 for f in (stock/'node_modules').iterdir():
  if not f.name.startswith('.'):(mods/f.name).symlink_to(f,target_is_directory=f.is_dir())
 report=dict(stockCommit='437291b92faa19561ae6b32c5e95fe442f11acd1',landingCommit='8f747ddfe7af4159ceeac52366982175184fffa7',journalsCommit='c064f338fa7ba96cd6de078b6e772d16e3fac2c5',
  hashes=hashes,sourceFiles=[861,870],preserved=861-len(edits),landingPatch=sha(aa),journalsPatch=sha(bb),jointPatch=sha(combined),
  bytes=len(combined),overlap=sorted(changed(one)&changed(two)),sourcePins=[87,96],history=history,
  changed={k:dict(before=sha(original[k]) if k in original else None,after=sha(both[k]))for k in sorted(edits|added)},
  baselineOnly=dict(web=receipt['manifest'],flags=receipt['effective'],manifestFiles=101,assets=len(assets),apkSha256=old['sha256']),
  jointWeb='NOT RUN',android='NOT RUN',addedTrackM=0)
 (out/'composition.json').write_text(json.dumps(report,indent=2)+'\n')
 print('OK',report['jointPatch'],hashes['joint'],len(history))
if __name__=='__main__':
 if len(sys.argv)==3:treeCheck(sys.argv[1],Path(sys.argv[2]).resolve())
 else:build()
