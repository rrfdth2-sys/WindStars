"""Only the pinned R8-96 original and the isolated support delta. Uses the prior observers, never their game edits."""
from pathlib import Path
import hashlib, sys, json
assert __debug__
H0=Path(__file__).resolve().parent
C=Path(sys.argv.pop(1)).resolve()
for k,h in {'native107.py':'b4d29b00ad24417c4a45f22a59c44e40c92d49e63d49cc122cfef9d686d4705f','census.js':'8d948a01c1ba04dfe051b885e8964de557ed9aef8909e2b48af051de153fea50'}.items():
 assert hashlib.sha256((C/k).read_bytes()).hexdigest()==h
def once110(t,a,b):
 assert t.count(a)==1,a
 return t.replace(a,b)
def adapt110(s,which,name):
 # Observe actual calls including survey rays and additional seam work. No return is replaced.
 s=once110(s,"  census107('ready');", """  census107('ready');
  const unit110=scope.vehicles.passenger,head110=native.head;
  const axle110=[],sha110=createHash('sha256'),directions110=createHash('sha256');
  native.passengerVisual.root.traverse(o=>{if(o.name.includes('.axle.')&&o.userData.radiusM)axle110.push(o)});
  assert.equal(axle110.length,6);
  let read110=0,bridge110=0,bad110=0,checks110=0,shapes110=0,pre110=0;
  const affix110='m02.ridge-tide.exchange.platform.e1';
  native.head=function(...a){
    const h=head110.apply(this,a);
    if(a[0].edgeId===affix110)read110++;
    if(h?.bridged)bridge110++;
    if(!h||h.normalY<.92||h.errorM>.024)bad110++;
    return h;
  };
  const issued110=[];
  function record110(row){
    const ev=unit110.evidence,m=ev.support110;
    const live=ev.headChecks,sh=ev.shapeChecks,survey=ev.motion83.samples;
    row.h110=[live-checks110,sh-shapes110,survey-pre110,read110,bridge110,bad110];
    checks110=live;shapes110=sh;pre110=survey;read110=bridge110=bad110=0;
    row.support=m?{...m}:null;
    const view=unit110.cart.view();
    row.airBrake=[view.reason,view.arm,view.blockedBy,view.safetyInterventions];
    const xyz=unit110.point();
    row.edge=xyz.edgeId.split('.').slice(-2).join('.');
    const p=site.lanes.common.lane.at(8),z=xyz.position;
    row.station=(z[0]-p.position[0])*p.tangent[0]+(z[2]-p.position[2])*p.tangent[2];
    directions110.update(JSON.stringify(lastInput)+'\n');
    sha110.update(JSON.stringify(axle110.map(o=>[o.rotation.z,o.matrixWorld.elements]))+'\n');
    if(row.n%300===0)console.error('observation',row.n,live,sh,m);
  }
  function finish110(){
    report.details110={axles:axle110.length,wheels:sha110.digest('hex'),inputs:directions110.digest('hex')};
    report.evidence=unit110.evidence;
    finish105();
  }
""".replace("+'\n'","+'\\n'"))
 s=once110(s,'log105.at(-1).ms.solver=perf.solver;observe();','log105.at(-1).ms.solver=perf.solver;record110(log105.at(-1));observe();')
 s=once110(s,'report.evidence=scope.vehicles.passenger.evidence;finish105();','finish110();')
 if name.split('-')[0] not in ('ride','repeat','short'):
  from scenarios110 import case110
  s=case110(s,name.split('-')[0],which)
 if name.startswith('short-'):
  a=s.index("        click('stand');tick(10);")
  b=s.index('  checkpoint();reads.rawHash=',a)
  s=s[:a]+'      }\n    }\n  }\n'+s[b:]
  s=once110(s,'  assert(!q().door&&!q().fixed&&q().blocked===2&&phys.grounded&&!rail.busy());','  assert(q().door&&q().fixed&&q().seat.phase==="seated");')
 return s
code=(C/'native107.py').read_text()
code=once110(code,'H=Path(__file__).resolve().parent','H=C')
code=once110(code,"  if which=='B':assert actual=='ed8c46cebb962f9b6a558c7f51a79f16c3a4c411f4107daa4fb7c477cdce67dc'",'''  assert file(H0/'candidate.patch')==json.loads((L/'on/candidate.json').read_bytes())['patch']''')
code=code.replace('PRIVATE_P0_TRACK_107','PRIVATE_P0_SUPPORT_110')
code=once110(code," put(out/'yard.mjs',s.encode())"," s=adapt110(s,which,name)\n put(out/'yard.mjs',s.encode())")
if __name__=='__main__':
 assert sys.argv[9]=='repeat'
 exec(compile(code,'<pinned-observer>','exec'))

