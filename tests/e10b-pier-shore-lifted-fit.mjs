import assert from 'node:assert/strict';
import {createHash} from 'node:crypto';
import {mkdirSync,readFileSync,writeFileSync} from 'node:fs';
import {join} from 'node:path';
import {withBrowser} from './browser.mjs';
import {pilot} from './network-controls.mjs';

const out=process.argv[2];
assert.ok(out&&process.argv.length===3,'usage: node tests/e10b-pier-shore-lifted-fit.mjs <receipt-dir>');
const hash=createHash('sha256').update(readFileSync('public/__e10b_bridging/bridging-pier.glb')).digest('hex');
assert.equal(hash,'a8ced254cb6f254884fcd2d94287e55541925cf1f5a6c004208a9e1d021dbc3b');
mkdirSync(out,{recursive:true});
let result;
await withBrowser(async page=>{
 await pilot(page);
 result=await page.evaluate(async()=>{
  const {inspectCandidates,fixtureRay,fixtureThree}=await import('/tests/e10b-bridging-collision.fixture.ts');
  const {p,ground,waters,phys,scene}=debug;
  const time=0,wet=(x,z)=>waters.sample({x,y:0,z},time,.02);
  const lake=(x,z)=>{const s=wet(x,z);return s?.body.id==='moon-lake'?s:null;};
  const step=2.5,probes=[];
  for(let x=-65;x<=65;x+=step)for(let z=-55;z<=55;z+=step){
   const ground0=ground(x,z);if(!(ground0>=.20&&ground0<=1.3)||lake(x,z))continue;
   for(let i=0;i<8;i++){
    const yaw=i*Math.PI/4,c=Math.cos(yaw),s=Math.sin(yaw);
    const at=(u,v)=>[x+u*c+v*s,z-u*s+v*c];
    const water=lake(...at(0,6.55));
    if(!water||water.depth<.2||water.depth>1.9)continue;
    const tip=[-.85,0,.85].map(u=>lake(...at(u,6.45))?.depth??0);
    if(Math.min(...tip)<.20)continue;
    const cross=[-.85,0,.85].map(u=>ground(...at(u,0)));
    if(Math.max(...cross)-Math.min(...cross)>.125)continue;
    probes.push({x,z,yaw,ground0,tip,score:Math.abs(ground0-.53)+Math.abs(water.depth-.6)});
   }
  }
  probes.sort((a,b)=>a.score-b.score||a.x-b.x||a.z-b.z||a.yaw-b.yaw);
  if(!probes.length)return {status:'NO_SHORE_CANDIDATE',surveyedPolygon:[-65,-55,65,55],step};
  const pick=probes[0],{x,z,yaw}=pick,c=Math.cos(yaw),s=Math.sin(yaw);
  const at=(u,v)=>[x+u*c+v*s,z-u*s+v*c],center=at(0,3.34);
  // Stock only: the top crown of the shored-up landward edge is at most 2cm above the natural approach.
  const base=.425,lanes=[-.62,-.4,0,.4,.62];
  phys.stream(p.clone().set(x,pick.ground0,z));phys.world.updateSceneQueries();
  const q=await inspectCandidates('pier',{x:center[0],y:base,z:center[1]},yaw);
  const down=p.clone().set(0,-1,0),up=p.clone().set(0,1,0);
  const soils=new Set([...phys.chunks.values()].map(c=>c[0]?.handle).filter(h=>h!==undefined));
  const ray=(u,v,y,dir,dist,accept)=>{
   const [X,Z]=at(u,v),o=p.clone().set(X,y,Z);
   const hit=phys.world.castRay(fixtureRay(o,dir),dist,true,undefined,undefined,undefined,undefined,accept);
   return hit?y+dir.y*hit.timeOfImpact:null;
  };
  const model=c=>c.handle===q.colliderHandle,terrain=c=>soils.has(c.handle);
  const footprint=[];
  for(let v=.22;v<=6.50;v+=.24)for(let u=-1.26;u<=1.27;u+=.24){
   const bottom=ray(u,v,base-.12,up,1.65,model);
   if(bottom===null||Math.abs(bottom-base)>.024)continue;
   const bed=ray(u,v,pick.ground0+2.6,down,7,terrain);
   footprint.push({u,v,bottom,bed,gap:bed===null?null:bottom-bed});
  }
  const seam=lanes.map(u=>{
   const land=ray(u,-.10,pick.ground0+2.6,down,7,terrain);
   const deck=ray(u,.10,pick.ground0+2.6,down,7,model);
   const gapRows=Array.from({length:21},(_,i)=>i*.02-.20).filter(v=>{
    const top=ray(u,v,pick.ground0+2.6,down,7,c=>model(c)||terrain(c));
    return top===null||Math.abs(top-pick.ground0)>.09;
   });
   return {u,land,deck,gapRows};
  });
  const waterSections=[3.4,4.1,4.8,5.5,6.2].map(v=>{
   const samples=[-.62,0,.62].map(u=>{
    const col=lake(...at(u,v));
    const underside=col?ray(u,v,col.surfaceY-.27,up,3,model):null;
    return {u,depth:col?.depth??null,surface:col?.surfaceY??null,underside};
   });return {v,samples};
  });
  const globalWet=waterSections.flatMap(r=>r.samples).filter(s=>s.depth!==null&&s.depth>=.2);
  // Clearance only where there is suitable water; vertical obstructions are genuine stock geometry.
  const checks={seat:seam.every(s=>s.land!==null&&s.deck!==null&&Math.abs(s.land-s.deck)<=.055&&!s.gapRows.length),
   footing:footprint.length>0&&footprint.every(r=>r.gap!==null&&r.gap>=-.09&&r.gap<=.035),
   wet:globalWet.length>=3&&globalWet.every(s=>s.underside!==null&&s.underside-s.surface>=.40)};
  // Fit at this exact measured site only. Lift the stock bottom above the wet envelope.
  // Determine whether the walk surface can be connected before placing any adapters.
  const rawSeated=seam.map(s=>s.deck);
  const profile=rawSeated[2], bedAt=(u,v)=>ray(u,v,pick.ground0+3,down,8,terrain);
  const option=[];
  if(rawSeated.every(y=>y!==null)&&Math.max(...rawSeated)-Math.min(...rawSeated)<.055){
   for(let L=1;L<=4;L+=.25){
    const line=lanes.map(u=>bedAt(u,-L));
    if(line.some(x=>x===null))continue;
    const outer=(Math.max(...line)+Math.min(...line))/2;
    if(Math.max(...line)-Math.min(...line)>.085||Math.abs(profile-outer)/L>.21)continue;
    const samples=Array.from({length:17},(_,i)=>i/16).flatMap(t=>lanes.map(u=>{
     const v=-L+t*L,bed=bedAt(u,v);
     return {u,v,bed,y:outer+(profile-outer)*t};
    }));
    if(samples.every(a=>a.bed!==null&&a.y-a.bed>=-.045&&a.y-a.bed<=.55)){
     option.push({L,outer,profile,samples});break;
    }
   }
  }
  const piers=[1.35,4.15].flatMap(v=>[-1.02,1.02].map(u=>({
   u,v,bed:bedAt(u,v),top:ray(u,v,base-.03,up,1.55,model)
  })));
  const fit=option[0],geomFits=Boolean(fit)&&checks.wet&&piers.every(r=>r.bed!==null&&r.top!==null&&r.top-r.bed>.10&&r.top-r.bed<1.55);
  const receipt={anchor:pick,base,fit:fit??null,piers,seam,waterSections,stockFoot:footprint,calibration:q.result,checks};
  if(!geomFits)return {status:'HOLD_LIFTED_SHORE_FIT',...receipt};
  const {BoxGeometry,Mesh,MeshStandardMaterial}=fixtureThree;
  const materials={pier:new MeshStandardMaterial({color:0x655c54}),ramp:new MeshStandardMaterial({color:0x765035})};
  const add=(u,v,y,w,h,d,role,tilt=0)=>{
   const node=new Mesh(new BoxGeometry(w,h,d),materials[role]);
   const [X,Z]=at(u,v); node.position.set(X,y,Z);
   node.rotation.order='YXZ';node.rotation.y=yaw;node.rotation.x=tilt;
   scene.add(node);node.updateMatrixWorld(true);
   const verts=[],idx=[],a=node.geometry.attributes.position;
   for(let i=0;i<a.count;i++)verts.push(...p.clone().fromBufferAttribute(a,i).applyMatrix4(node.matrixWorld).toArray());
   for(let i=0;i<node.geometry.index.count;i++)idx.push(node.geometry.index.getX(i));
   const prior=new Set();phys.world.forEachCollider(c=>prior.add(c.handle));phys.shell(verts,idx,0);
   let hnd;phys.world.forEachCollider(c=>{if(!prior.has(c.handle))hnd=c.handle;});
   if(hnd===undefined)throw Error('adapter lacks mesh collision');return {handle:hnd,node};
  };
  for(const r of piers)add(r.u,r.v,(r.top+r.bed)/2,.27,r.top-r.bed+.04,.30,'pier');
  const pitch=Math.atan2(fit.profile-fit.outer,fit.L);
  const L=Math.hypot(fit.L,fit.profile-fit.outer);
  // Leave the entire last edge unmounted first, then use the true axle and thickness.
  const tilt=-pitch, height=.12;
  const attach=(gap)=>{
   const d=L-gap+.018, shift=gap*Math.cos(pitch)/2;
   return add(0,-fit.L/2-shift-height*Math.sin(tilt)/2,
    (fit.profile+fit.outer)/2-gap*Math.sin(pitch)/2-height*Math.cos(tilt)/2,1.80,height,d,'ramp',tilt);
  };
  const scan=(ramp)=>lanes.map(u=>{
   const rows=Array.from({length:41},(_,i)=>-.40+i*.012).map(v=>({
    v,hit:ray(u,v,pick.ground0+3,down,8,k=>model(k)||k.handle===ramp.handle),
   }));
   return {u,miss:rows.filter(q=>q.hit===null||Math.abs(q.hit-fit.profile)>.12).length};
  });
  const open=attach(.30);phys.world.updateSceneQueries();const negative=scan(open);
  phys.world.removeCollider(phys.world.getCollider(open.handle),true);
  // Only remove the matching temporary visual from the isolated scene.
  scene.remove(open.node);open.node.geometry.dispose();
  const installed=attach(0);phys.world.updateSceneQueries();const positive=scan(installed);
  const valid=negative.every(r=>r.miss>=12)&&positive.every(r=>r.miss===0);
  return {status:valid?'LIFTED_PHYSICAL_FIT_PASS_WALK_NOT_RUN':'HOLD_LIFTED_SEAM',...receipt,negative,positive};
 });
},{isMobile:false,hasTouch:false,viewport:{width:980,height:620}});
writeFileSync(join(out,'pier-shore-lifted-fit.json'),JSON.stringify({hash,...result},null,2)+'\n');
console.log(result.status);
if(result.status!=='LIFTED_PHYSICAL_FIT_PASS_WALK_NOT_RUN')process.exitCode=2;
