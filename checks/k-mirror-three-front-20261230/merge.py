"""Build a reversible source-only delta from the two signed-off C03 inputs.
Never modify the stock, the journals or either C03 source directory.
"""
from pathlib import Path
import hashlib,difflib,sys,os,json,subprocess,shutil
assert __debug__
os.umask(0o077)
here=Path(__file__).resolve().parent
refs={i['path']:i for i in json.loads((here/'inputs.json').read_bytes())}
def checked(k,p):
 assert hashlib.sha256(p.read_bytes()).hexdigest()==refs[k]['sha256'],k
def setup(e):
 checked('checks/k-mirror-three-landing-20261230/compose.py',e/'compose.py')
 checked('checks/k-mirror-three-landing-20261230/composition.json',e/'composition.json')
 sys.path.insert(0,str(e))
 import compose
 return compose
def merge():
 e,mobile,prior,c1,c2,a,b,public,out=map(lambda p:Path(p).resolve(),sys.argv[1:])
 lib=setup(e)
 sha,read,digest,files,verify=lib.sha,lib.read,lib.digest,lib.inventory,lib.verify
 parent=read(e/'composition.json')
 m=e/'joint.patch'
 checked('checks/k-mirror-three-landing-20261230/joint.patch',m)
 checked('forge/c03-mirror-joint/joint.patch',a)
 checked('forge/c03-mirror-joint-web/front.patch',b)
 stock=mobile/'coach'
 orig,pre,r1,r2=map(files,(stock,prior,c1,c2))
 assert [len(v)for v in [orig,pre,r1,r2]]==[861,870,861,861]
 assert digest(orig)==parent['hashes']['stock'] and digest(pre)==parent['hashes']['joint']
 assert digest(r1)=='8354f1e8f747af016adcd8c65d4dffc983b5fa04811f6dc31db964d99054a2d8'
 assert digest(r2)=='cd9cbb35ef281573b5029b846318b64d151e142a541be35d16cfea721cb7f51d'
 main,game,tool,land='src/main.ts','src/game.ts','tools/m04-69.mjs','src/perf-travel.ts'
 changes=lambda u,v:{k for k in u.keys()|v.keys()if u.get(k)!=v.get(k)}
 assert changes(orig,pre)==set(parent['changed'])
 assert changes(orig,r1)==changes(orig,r2)=={tool,game,main} and changes(r1,r2)=={tool,main}
 assert changes(orig,r2)&changes(orig,pre)=={tool}
 def combine(c03):
  t=pre[tool]
  for k in [main,game]:
   old,new=sha(orig[k]).encode(),sha(c03[k]).encode()
   assert t.count(old)==1 and not t.count(new)
   t=t.replace(old,new)
  both=pre|{tool:t,main:c03[main],game:c03[game]}
  p0,p1,p2,p3=map(verify,(orig,pre,c03,both))
  assert all(p3|{'files':p['files']}==p for p in (p0,p1,p2))
  assert changes(p0['files'],p2['files'])==changes(p1['files'],p3['files'])=={main,game}
  assert changes(p1['files'],p0['files']).isdisjoint({main,game})
  assert len(p3['files'])==96 and len(p0['files'])==87
  assert p3['files']==p1['files']|{k:p2['files'][k]for k in [main,game]}
  assert changes(both,pre)=={main,game,tool} and changes(orig,both)==set(parent['changed'])|{main,game}
  return both
 s1,res=combine(r1),combine(r2)
 assert not out.exists() and shutil.disk_usage(out.parent).free>512*1024**2
 assert all(not out.is_relative_to(x)for x in [stock,prior,c1,c2,public])
 out.mkdir()
 patch=out/'front-on-journals.patch'
 chunks=[]
 for k in [main,game,tool]:
  chunks.append('diff --git a/'+k+' b/'+k+'\n')
  chunks.extend(difflib.unified_diff(pre[k].decode().splitlines(True),res[k].decode().splitlines(True),fromfile='a/'+k,tofile='b/'+k,n=2))
 patch.write_text(''.join(chunks))
 if (here/patch.name).exists():assert patch.read_bytes()==(here/patch.name).read_bytes()
 tree=out/'coach'
 for name,v in orig.items():
  dest=tree/name;dest.parent.mkdir(parents=True,exist_ok=True)
  if name in changes(orig,res):dest.write_bytes(v)
  else:os.link(stock/name,dest)
 states=dict(stock=orig,control=r1,front=r2,tour=pre,tourControl=s1,combined=res,
             noLanding=res|{land:orig[land]},noJournals=r2|{land:pre[land]})
 log=[]
 def apply(p,n,*options,reject=False):
  args=['git','apply','--no-index','--whitespace=error',*options]
  test=subprocess.run(args+['--check',p],cwd=tree,capture_output=True)
  assert test.returncode==int(reject),(p.name,n,test.stderr[:130])
  if not reject:subprocess.run(args+[p],cwd=tree,check=True)
  actual=files(tree)
  assert states[n]==actual,(n,changes(states[n],actual))
  log.append(dict(delta={a:'5655991',b:'15316b7',m:'3771d1c',patch:patch.name}[p],options=options,check=test.returncode,applied=not reject,result=n,pins=len(verify(actual)['files'])))
 assert files(tree)==orig
 apply(m,'tour');apply(a,'tourControl');apply(b,'combined')
 apply(patch,'combined',reject=True)
 apply(b,'tourControl','-R');apply(a,'tour','-R')
 apply(patch,'combined');apply(patch,'tour','-R');apply(m,'stock','-R')
 apply(a,'control');apply(b,'front');apply(m,'combined')
 apply(m,'noLanding','-R','--include='+land);apply(m,'combined','--include='+land)
 apply(m,'noJournals','-R','--exclude='+land);apply(m,'combined','--exclude='+land)
 apply(m,'front','-R');apply(b,'control','-R');apply(a,'stock','-R')
 apply(m,'tour');apply(patch,'combined')
 assert files(tree)==res and all(files(k)==v for k,v in [(stock,orig),(prior,pre),(c1,r1),(c2,r2)])
 deps=tree/'node_modules';deps.mkdir()
 for child in (stock/'node_modules').iterdir():
  if not child.name.startswith('.'):(deps/child.name).symlink_to(child.resolve(),target_is_directory=child.is_dir())
 flags=mobile/'flags.json'
 assert sha(flags.read_bytes())=='c91cf318d2ae614a6bf620bfca201057ee93250dcb0185fa5fefad8587f31be1'
 (out/'flags.json').write_bytes(flags.read_bytes())
 assert len(read(mobile/'web1/observed.json')['effective'])==57
 w=mobile/'web1/runner'
 assert subprocess.check_output(['node','play.mjs','--verify'],cwd=w,text=True).strip()=='OK 101 '+parent['baselineOnly']['web']
 src=files(public)
 assert len(src)==70 and all((w/'web'/k).read_bytes()==v for k,v in src.items())
 old=read(mobile/'signed.json')
 assert sha((mobile/'delivery'/old['apk']).read_bytes())==parent['baselineOnly']['apkSha256']
 report=dict(base='3771d1c9562b010e76c44aed9769e1072a7faaa5',flags=57,addedFlags=[],model=sha(src['liora.glb']),
  sourceCount=[861,870],untouched=861-len(changes(orig,res)&orig.keys()),assets=70,applied=log,states={k:digest(v)for k,v in states.items()},
  pins=[87,96],shared=[tool],sharedPinChanges=[],delta={k:[sha(pre[k]),sha(res[k])] for k in sorted(changes(pre,res))},
  patch=sha(patch.read_bytes()),bytes=patch.stat().st_size,origApk=old['sha256'],originalManifest=parent['baselineOnly']['web'],
  preserved={k:sha(res[k]) for k in [land,'src/physics.ts','src/map.ts','src/core/save.ts','src/preview/m04-tour/guide.ts','src/cartography/m02-world-ride.ts']},
  newRailM=0,release=False)
 (out/'source.json').write_text(json.dumps(report,indent=2)+'\n')
 print(report['patch'],report['states']['combined'],len(log),report['bytes'])
if __name__=='__main__':merge()
