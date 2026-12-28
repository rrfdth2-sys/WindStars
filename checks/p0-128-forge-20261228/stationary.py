"""Verify disconnected civil clusters under the real pinned production mount."""
from pathlib import Path
import sys,json,math
import driver
from run import sub,j,sha
assert __debug__
def prepare(template,base,game,d,kind):
 m=driver.configure(template,base,game,d,kind)
 f=d/'yard.mjs';s=f.read_text()
 s=sub(s,"const trace121=false;","""const trace121=false;
 const {survey}=await import('./stationary.mjs');
 globalThis.__civil135=q=>survey(q,flush);""")
 s=sub(s,'        if(!trace121)return;',r"""        if(id.endsWith('/cartography/m02-return-unified-closed.ts')){
          once(' const objects=new Map<string,R.Collider>()',' const roots:any[]=[]; const objects=new Map<string,R.Collider>()');
          once('   for(const pair of m.colliders)','   roots.push(m.root);for(const pair of m.colliders)');
          once(' return {sha:p.sha,metres:p.metres,physicalObjects:objects.size',
            ' globalThis.__civil135({R,T,p,world,objects,roots,closed,routeTrack,measured,railFrame,readbacks,witnessReturningWheels});'+
            ' return {sha:p.sha,metres:p.metres,physicalObjects:objects.size');
          return s;
        }
        if(!trace121)return;""")
 s=s[:s.index('  let observe=()=>{};')]+"""
 flush('origin.local.json',{stock123,b:begin,g});
 report.state='STATIC_COMPONENTS';
 """+s[s.rindex('} catch (e) {'):]
 (d/'stationary.mjs').write_bytes(Path(__file__).with_suffix('.mjs').read_bytes())
 f.write_text(s);m['driver']=sha(s.encode())
 return m
def check(dest,*runs):
 assert len(runs)==2
 out=[];samples=[]
 for d in runs:
  m=j(d/'meta.json');o=j(d/'origin.local.json');r=j(d/'civil.local.json')
  assert m['code']==0 and sha((d/'yard.mjs').read_bytes())==m['driver']
  assert (d/'stationary.mjs').read_bytes()==Path(__file__).with_suffix('.mjs').read_bytes()
  assert j(d/'complete.local.json')['state']=='STATIC_COMPONENTS'
  assert not o['b']['fallback']and not o['g']['fallbacks']and o['b']['buffers']==[True,True]and o['b']['active']==106
  summary=r['summary']
  summary.update(source=m['source'],driver=m['driver'],raw=sha((d/'civil.local.json').read_bytes()),stock=o['stock123'])
  out.append(summary);samples.append(r)
 a,b=out
 assert [x['source']for x in out]==['3a8ccc194980a9706a8b7b443d3d3ccf09ccb30b82b38595d233e1b09fc1e7c9','f9f02d34cf237da0acf43c49301b303925a618ae866f4133c5dc56717f10ce9f']
 assert a['objects']==6439 and b['objects']==3395 and len(b['hist'])>0
 for key in a:
  if key not in ['source','driver','raw','stock','objects','hist','footHash']:assert a[key]==b[key],key
 assert samples[0]['bad']==samples[1]['bad']
 assert a['stock']['tri']==b['stock']['tri']
 assert a['stock']['world']-b['stock']['world']==a['stock']['enabled']-b['stock']['enabled']==3044
 assert b['stock']['bodies']==a['stock']['bodies']
 gaps=[];normal=[];diff=0;current=0
 for left,right in zip(samples[0]['hits'],samples[1]['hits'],strict=True):
  assert bool(left)==bool(right)
  if not left:continue
  assert left[2]==right[2]
  gaps.append(abs(left[0]-right[0]));normal.append(abs(left[1]-right[1]))
  if left!=right:diff+=1
  if (left[1]>.65)!=(right[1]>.65):current+=1
 comp=dict(paired=len(gaps),changed=diff,maxGapM=max(gaps),over1mm=sum(x>.001 for x in gaps),maxNormalY=max(normal),switchAt65=current)
 print(comp,flush=True)
 dest.write_text(json.dumps(dict(control=a,trial=b,feet=comp,checker=sha(Path(__file__).with_suffix('.mjs').read_bytes())),indent=1)+'\n')
if __name__=='__main__':
 if sys.argv[1]=='check':check(*map(Path,sys.argv[2:]))
 else:
  driver.run.make=prepare
  driver.run.run(*map(Path,sys.argv[1:]))
