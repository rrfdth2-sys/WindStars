"""One opt-in candidate. Only suppress intermediate DOM diagnostic writes in a remote, idle yard."""
from prepare import *
import difflib
main='src/main.ts'
yard='src/cartography/m02-unified-yard.local.ts'
adapter='tools/m04-69.mjs'
flag='VITE_WS_PRIVATE_P0_YARD_104'
def once(text,a,b):
 assert text.count(a)==1
 return text.replace(a,b)
def changes(src,on):
 out=src.copy()
 text=src[main].decode()
 anchor='      scene,phys,game,hero,canvas,save,toast,uiAvailable:()=>!dialog.open&&!lens,'
 addition='''
      // Read the existing accumulator only. The same subtraction follows simulate().
      ...(import.meta.env.VITE_WS_PRIVATE_P0_YARD_104==="1"?{moreYardSteps:()=>acc-step>=step}:{}),'''
 out[main]=once(text,anchor,anchor+addition).encode()
 text=src[yard].decode()
 sig='busy:()=>boolean;uiAvailable:()=>boolean'
 text=once(text,sig,sig+';moreYardSteps?:()=>boolean')
 anchor='   const q=mine.cart.view();\n   if(import.meta.env.VITE_WS_PRIVATE_YARD_PRESENTATION'
 ins='''   // The diagnostic snapshot below has no game reader. Leave controls, input,
   // dispatch, safety checks and the recovery save path live on every tick.
   // Always publish first observation, the last tick and any active/near state.
   if(host.moreYardSteps?.()===true && ui.hidden && host.canvas.dataset.m02UnifiedYard &&
      cmd.kind==="wait" && cmd.reason==="idle" && !plate && !pending && !authorized &&
      !passenger.busy() && !host.busy() && host.uiAvailable() && host.phys.grounded &&
      !mine.target() && !drives.passenger.target() && mine.current().zone==="mine-store" &&
      drives.passenger.current().zone==="surface" && rig.travel.mine.stationary &&
      rig.travel.passenger.stationary && host.game.p.distanceTo(new T.Vector3(...site.deck.center))>10)
     return;
'''
 # After all presentation and input handling, immediately before dataset serialization.
 line='   host.canvas.dataset.m02UnifiedYard=JSON.stringify('
 assert text.index(anchor)<text.index(line)
 out[yard]=once(text,line,ins+line).encode()
 t=src[adapter].decode()
 assert t.count(sha(src[main]))==1
 t=once(t,sha(src[main]),sha(out[main]))
 k='    "VITE_WS_PRIVATE_P0_CABIN_85": "1"'
 if on:t=once(t,k,k+',\n    "'+flag+'": "1"')
 out[adapter]=t.encode()
 assert len(out)==853 and set(k for k in out if out[k]!=src[k])=={yard,main,adapter}
 return out
def build(base,rebuilt,input_dir,observer,local,mode):
 assert mode in ('on','off','rollback')
 on=mode=='on'
 sourcefiles=source(base)
 assert file(rebuilt/'build.json')==BUILD and file(observer)=='ec261255cd8d724178e87f848675fe942e2f41f8bc2385918b13e09862ec041a'
 assert file(base/'flags.json')=='510056db55b2a61ba9bdb04a3908f4b027457fc1ae08a5d7e1825912c125fec1'
 stock=local/'stock'
 verify(stock,WEB)
 out=local/mode
 out.mkdir()
 root=out/'coach'
 fs=changes(sourcefiles,on or mode=="rollback")
 for k,b in fs.items():put(root/k,b)
 deps=root/'node_modules'
 deps.mkdir()
 for p in (base/'coach/node_modules').iterdir():
  if not p.name.startswith('.'): (deps/p.name).symlink_to(p.resolve(),target_is_directory=True)
 patch=''.join(''.join(difflib.unified_diff(sourcefiles[k].decode().splitlines(True),fs[k].decode().splitlines(True),'a/'+k,'b/'+k,n=1)) for k in [main,yard,adapter])
 put(out/'candidate.patch',patch.encode())
 env={'PATH':os.environ['PATH'],'HOME':str(out),'LANG':'C.UTF-8','GOMAXPROCS':'2','OPENBLAS_NUM_THREADS':'1','OMP_NUM_THREADS':'1'}
 def run(cmd,**opt):return subprocess.run(['nice','-n','18',*cmd],cwd=root,env=env,check=True,**opt)
 def apply(sign):
  run(['git','apply','--whitespace=error-all','--unidiff-zero',*sign,'-'],input=patch.encode())
 apply(['-R']);assert inventory(root)==sourcefiles
 if mode=='rollback':
  assert (out/'candidate.patch').read_bytes()==(local/'on/candidate.patch').read_bytes()
  fs=sourcefiles
 else:apply([])
 assert inventory(root)==fs
 flags=json.loads((base/'flags.json').read_bytes())
 expected=json.loads((rebuilt/'observed.json').read_bytes())['effective']
 if on:flags[flag]='1'; expected[flag]='1'
 save(out/'flags.json',flags)
 run(['node','node_modules/typescript/bin/tsc','--noEmit','--pretty','false'])
 district=input_dir/'field-habitat-v1/districts.json'
 flora=input_dir/'flora.json'
 pub=rebuilt/'public'
 fixed=inventory(pub)
 assert len(fixed)==70 and all((stock/'web'/k).read_bytes()==v for k,v in fixed.items())
 env.update({**flags,'WS_M04_69':'1','NODE_ENV':'production','WS_M02_DISTRICTS':str(district),
  'WS_M02_DISTRICT_SHA256':file(district),'WS_M02_PUBLIC':str(pub),'WS_PRIVATE_C03_MODEL':str(pub/'liora.glb'),
  'WS_U01_FLORA_INSTANCES':str(flora),'WS_U01_FLORA_SHA256':file(flora),
  'WS_U01_RETURN_COLD':file(pub/'v01f/return-closed.json'),'WS_M02_SHAFT_PIN':file(pub/'v01f/ridge-tide-site.json'),
  'WS_U01_RETURN_MOUTH_PILOT':'lap'})
 for k in 'M02_UNIFIED M02_DUAL M02_THROUGH U01_JOINT U01_G U01_REGIONAL U01_NORTH U01_SIGHT U01_V2_COPY U01_G_MANUAL_LIFT U01_G_S43'.split():env['WS_'+k]='1'
 run(['node',str(observer),str(out),str(out/'flags.json'),'B'])
 obs=json.loads((out/'observed.json').read_bytes())
 assert obs['effective']==expected and obs['flags']==flags and obs['storageTests']==30 and obs['rejectedBeforeRead']==6
 assert obs['mainVisits']==1 and obs['reachable']==29 and obs['m04Plugins']==1
 for k,b in fixed.items():put(out/'web'/k,b)
 shutil.copytree(stock/'runtime',out/'runtime')
 web=manifest(out/'web')
 put(out/'play.mjs',once((stock/'play.mjs').read_text(),WEB,web).encode())
 verify(out,web)
 assert file(rebuilt/'build.json')==BUILD and source(base)==sourcefiles and inventory(root)==fs
 assert inventory(rebuilt/'public')==fixed
 unchanged=sum(v==inventory_0 for k,v in inventory(out/'web').items() if (inventory_0:=(stock/'web'/k).read_bytes() if (stock/'web'/k).exists() else None) is not None)
 info=dict(mode=mode,base=SOURCE,files=len(fs),candidate=identity(fs),reverseVerified=True,tsc=True,
  patch=file(out/'candidate.patch'),changed={k:[sha(sourcefiles[k]),sha(fs[k])] for k in [main,yard,adapter] if sourcefiles[k]!=fs[k]},flags=len(flags),effective=len(expected),fixed=70,storage=30,rejected=6,reachable=obs['reachable'],launcher=file(out/'play.mjs'),web=web,webFiles=len(inventory(out/'web')),sameAsStock=unchanged)
 if mode=='rollback':
  assert web==WEB and inventory(out/'web')==inventory(stock/'web') and info['sameAsStock']==101
  assert (stock/'play.mjs').read_bytes()==(out/'play.mjs').read_bytes() and info['candidate']==SOURCE
  assert info['changed']=={} and len(flags)==36 and len(expected)==53
  info['identicalOfflineEntry']=True
 save(out/'candidate.json',info)
 print(json.dumps(info),flush=True)
if __name__=='__main__':build(*(Path(p).resolve() for p in sys.argv[1:6]),sys.argv[6])
