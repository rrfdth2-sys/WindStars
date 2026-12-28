"""Read a mounted stock S43 installation from the actual R8-63 host.
No time claims, no edits to geometry, ports or route selection."""
from pathlib import Path
import sys,json
import driver
from run import sub,sha,j
from verify import digest
assert __debug__
def make(template,base,game,d,kind):
 m=driver.configure(template,base,game,d,kind)
 s=(d/'yard.mjs').read_text()
 s=sub(s,'        if(!trace121)return;',r"""        if(id.endsWith('/cartography/m02-s43-install.ts')){
          once(' const {engage}=carriers();',' if(globalThis.__sleeve132)throw Error("duplicate");'+
           'globalThis.__sleeve132={at,world,T,parts:[...o.scene.getObjectByName(raw.stableDeviceCandidateId)!.children],'+
           'heads:stockHeads.slice(),names:[...names],a:stockEdge.s0-raw.candidate.start,b:stockEdge.s1-raw.candidate.start};'+
           ' const {engage}=carriers();')
          return s;
        }
        if(!trace121)return;""")
 s=sub(s,'  const clocks123=[],qp123=w123.queryPipeline,update123=qp123.update;',r'''  { const W=globalThis.__sleeve132,A=globalThis.__r121;
  assert(W&&W.world===w123&&W.parts.length===786&&W.heads.every(c=>c.isValid()&&c.isEnabled()));
  const signature=W.parts.map(u=>{
    assert(u.isMesh&&u.visible&&u.parent&&u.scale.y>0&&u.matrixWorld.elements.every(Number.isFinite));
    return [u.matrixWorld.elements,u.material.color.getHex(),u.material.transparent,u.castShadow,u.receiveShadow,u.frustumCulled,u.geometry.type]
  });
  const stockRows=[],rays=[],survey=[],feetProbe=[];
  const v=(a)=>[a.x,a.y,a.z],carrierHeads=new Set();
  let topGap=0,minHeadNormal=1;
  const up132=new W.T.Vector3(0,1,0),down132=new W.T.Vector3(0,-1,0),capsule132=new A.Capsule(.56,.30),identity132=new W.T.Quaternion();
  for(const [handle,name]of W.names){
    const c=w123.getCollider(handle);
    assert(c&&c.isValid()&&c.isEnabled()&&!c.parent()&&!c.isSensor());
    assert.equal(c.shapeType(),A.ShapeType.Cuboid);
    const h=c.halfExtents();
    if(Math.abs(h.y-.016)>1e-6)continue;
    const pos=c.translation(),rot=c.rotation(),axis=new W.T.Quaternion(rot.x,rot.y,rot.z,rot.w);
    carrierHeads.add(handle);stockRows.push([name,...v(pos),...v(h),...v(rot),rot.w]);
    const down=down132.clone().applyQuaternion(axis);
    for(const x of [-.86,0,.86])for(const z of [-.026,0,.026]){
      const p=new W.T.Vector3(x*h.x,.106,z).applyQuaternion(axis).add(pos);
      const hit=w123.castRayAndGetNormal(new A.Ray(p,down),.14,true,undefined,undefined,undefined,undefined,r=>r===c);
      assert(hit&&hit.collider===c,'missing head '+name);
      const gap=Math.abs(hit.timeOfImpact-.09),n=-down.dot(hit.normal);
      topGap=Math.max(topGap,gap);minHeadNormal=Math.min(minHeadNormal,n);
      rays.push([hit.timeOfImpact,...v(hit.normal)]);
    }
  }
  assert.equal(carrierHeads.size,262);
  assert(W.heads.length>0&&W.heads.every(c=>carrierHeads.has(c.handle)));
  // Ground reads keep the complete installed world, including original
  // sleepers, terrain and supports. Never step or connect across a port.
  for(const [arm,a,b]of [[0,W.a,-.004],[0,5.004,W.b],[1,5.004,9]]){
    const count=Math.ceil((b-a)/.01);
    for(let i=0;i<count;i++){
      const k=a+(b-a)*(i+.5)/count;
      for(const hand of [-1,1]){
        const p=W.at(arm,k,.28,hand),ray=new A.Ray(p,down132);
        const hit=w123.castRayAndGetNormal(ray,.13,true,undefined,undefined,undefined,undefined,r=>carrierHeads.has(r.handle));
        survey.push(hit?[hit.timeOfImpact,...v(hit.normal)]:null);
      }
      if(i%8===0)for(const side of [-1.65,-1,-.42,0,.42,1,1.65]){
        const p=W.at(arm,k,1.40,side);
        const h=w123.castShape(p,identity132,down132,capsule132,0,1.5,true);
        feetProbe.push(h?[h.time_of_impact,h.normal1.y]:null)
      }
    }
  }
  const sample132={stock:stock123,parts:signature.length,visual:sha(JSON.stringify(signature)),heads:stockRows.length,
   receivers:W.heads.length,steel:sha(JSON.stringify(stockRows)),headSamples:rays.length,topGap,minHeadNormal,
   headRays:sha(JSON.stringify(rays)),interior:survey.length,interiorEmpty:survey.filter(q=>!q).length,
   running:sha(JSON.stringify(survey)),fixedCount:W.names.length,footEntries:feetProbe.length};
  assert(topGap<.0001&&minHeadNormal>.999);
  flush('sleeve.local.json',{sample132,feetProbe}); }
  const clocks123=[],qp123=w123.queryPipeline,update123=qp123.update;''')
 s=s[:s.index('  let observe=()=>{};')]+r'''
 flush('origin.local.json',{stock123,b:begin,g});
 report.state='APPROACH_SURVEY';
 '''+s[s.rindex('} catch (e) {'):]
 (d/'yard.mjs').write_text(s);m['driver']=sha(s.encode())
 return m
def verify(dest,a,b):
 summaries=[];probes=[]
 for d in [a,b]:
  raw=j(d/'sleeve.local.json');m=j(d/'meta.json');o=j(d/'origin.local.json')
  assert not m['code']and sha((d/'yard.mjs').read_bytes())==m['driver']
  assert not o['b']['fallback']and not o['g']['fallbacks']and o['b']['buffers']==[True,True]and o['b']['active']==106
  summary=raw['sample132']
  summary.update(source=m['source'],driver=m['driver'],raw=sha((d/'sleeve.local.json').read_bytes()))
  summaries.append(summary);probes.append(raw['feetProbe'])
 left,right=summaries
 for k in ['parts','visual','heads','receivers','steel','headSamples','topGap','minHeadNormal','headRays','interior','interiorEmpty','running','footEntries']:
  assert left[k]==right[k],k
 assert left['fixedCount']==786 and right['fixedCount']==262
 assert left['stock']['world']-right['stock']['world']==524 and left['stock']['bodies']==right['stock']['bodies']
 assert all(bool(x)==bool(y)for x,y in zip(*probes,strict=True))
 delta=[abs(x[0]-y[0])for x,y in zip(*probes) if x and y]
 out=dict(runs=summaries,capsule=dict(hits=len(delta),noFloor=len(probes[0])-len(delta),timeChanges=sum(a>1e-6 for a in delta),
   maxAbsHeightChangeM=max(delta),hashes=[digest(v)for v in probes]))
 print(out)
 dest.write_text(json.dumps(out,indent=1)+'\n')
driver.run.make=make
if __name__=='__main__':
 if sys.argv[1]=='check':verify(*map(Path,sys.argv[2:]))
 else:driver.run.run(*map(Path,sys.argv[1:]))
