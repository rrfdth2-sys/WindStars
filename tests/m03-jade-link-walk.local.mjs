// Physical trajectory with the application fixed tick. No waypoint warp,
// jump, climb, run button, switch, grant or commanded vehicle movement.
import assert from 'node:assert/strict';
import {m,V,R,sha,bank} from './m03-jade-link-host.local.mjs';
import {pace,targets,labels,names} from './m03-jade-link-route.local.mjs';
const dist=Math.hypot;
function rect(x,z,cx,cz,a,b){
  return dist(Math.max(0,Math.abs(x-cx)-a),Math.max(0,Math.abs(z-cz)-b));
}
export function walk(f,track,park,start,observe=()=>{}){
  const {game,phys,world,rail}=f,p=game.p,dir=new V(),zero=new V();
  const trace=[],stops=[],locations=[{name:'platform',location:world.locate(p,0)}];
  const air=[],joints=[],regions=[],metrics={},faults=[],crossings=[],water=[];
  const district=m.districts.find(q=>q.id==='jade-valley');
  const bridge=district.ways.find(q=>q.id==='jade-crossing'),portal=m.layout.features.find(q=>q.id==='jade-portal');
  const mark=world.markers.find(q=>q.id===m.networkId('jade-entrance'));
  const pine=m.layout.features.find(q=>q.id==='jade-pines-j');
  const radius=phys.capsule.radius(),routeMark=mark.at,sign=park.sign,cart=park.cart;
  const spot=portal.points[0],cave=portal.points.at(-1);
  assert.equal(bridge.title,'栖月桥');assert.equal(bridge.width,3.8);
  assert.deepEqual(mark.at.toArray(),[176,8,194]);assert.equal(mark.title,'听水洞入口');
  assert.equal(portal.width,6);assert.equal(portal.height,5);assert.equal(portal.title,'听水坡口');
  assert(Math.abs(radius-.30)<1e-6);assert.equal(pine.scale,.825);
  const down=new V(0,-1,0),up=new V(0,1,0);
  const ray=(x,y,z,distance,axis=down)=>phys.world.castRayAndGetNormal(
    new R.Ray(new V(x,y,z),axis),distance,true,R.QueryFilterFlags.EXCLUDE_SENSORS,undefined,phys.capsule);
  function support(x,z,y){
    const center=ray(x,y+.35,z,2);
    if(!center)throw Error('no vertical floor at '+[x,y,z]);
    const normal=center.normal.y,dy=center.timeOfImpact-.35;
    let under=dy,offset=0;
    if(Math.abs(dy)>.32){
      for(const h of [-.09,.09]){
        const other=ray(x,y+.35,z+h,.9);
        if(other&&other.normal.y>.7&&Math.abs(other.timeOfImpact-.35)<Math.abs(under)){
          under=other.timeOfImpact-.35;offset=h;
        }
      }
    }
    return {dy,normal,under,offset};
  }
  function min(k,n,extra){
    if(!metrics[k]||n<metrics[k].m)metrics[k]={m:n,tick:trace.length,xyz:p.toArray(),extra};
  }
  let metres=0,outbound=0,maxMove=0,maxFootDelta=0,elapsed=0,longest=0,off=0,guideSamples=0;
  let roof,previous,heading='out';
  function step(input){
    const old=p.clone();
    assert(!rail.tick(m.step));game.tick(input,false,false,0);
    const delta=old.distanceTo(p);metres+=delta;maxMove=Math.max(delta,maxMove);
    const [x,y,z]=p.toArray(),floor=support(x,z,y),loc=world.locate(p,0);
    const tick=trace.length;
    if(!phys.grounded){
      off++;longest=Math.max(longest,off);
      air.push({tick,xyz:p.toArray(),centerDeltaM:floor.dy,footDeltaM:floor.under,heading});
    }else off=0;
    if(floor.offset)joints.push({tick,xyz:p.toArray(),...floor});
    maxFootDelta=Math.max(maxFootDelta,Math.abs(floor.under));
    if(delta>=.12||!phys.capsule.isEnabled()||game.climb||game.fly||game.swim||phys.wall||Math.abs(floor.under)>.32){
      faults.push({tick,xyz:p.toArray(),delta,wall:phys.wall,climb:game.climb,fly:game.fly,swim:game.swim,floor});
    }
    const wet=m.waters.sample(p,game.time,.025);if(wet)water.push({tick,xyz:p.toArray(),id:wet.body.id});
    const region=loc.region+'/'+loc.layer;
    if(previous!==region){regions.push({tick,xyz:p.toArray(),region,heading});previous=region}
    const nearest=track.nearest(p);
    const pineGap=dist(x-pine.points[0][0],z-pine.points[0][2])-.35*pine.scale-radius;
    const postGap=rect(x,z,sign.x,sign.z,.07,.07)-radius;
    const signGap=rect(x,z,sign.x,sign.z,.58,.035)-radius;
    const box=rect(x,z,cart[0],cart[2],park.ext.x,park.ext.z)-radius;
    min('stationaryCart',box);min('centerline',nearest.centerSampleM,nearest.contact);
    min('stationSignPanel',signGap);min('stationSignPost',postGap);min('pine',pineGap);
    const candidate=z<=197.25;
    if(candidate){
      guideSamples++;min('guideRailBound',nearest.fullRadiusGapM,nearest.contact);
      min('guideCart',box);min('guideSign',signGap);min('guidePine',pineGap);
      min('originalMark',dist(x-routeMark.x,z-routeMark.z)-.633-radius);
      min('archivedMarker',rect(x,z,178.85,192.50,.35,.225)-radius);
      for(const o of district.structures.filter(q=>q.kind==='lamp')){
        min('bridgeLamps',dist(x-o.at[0],z-o.at[2])-.41*o.scale-radius,o.id);
      }
      if(x>=144&&x<=162)min('bridgeEdge',bridge.width/2-.17-Math.abs(z-196)-radius);
      if(z<=192)min('portalEdge',portal.width/2-Math.abs(x-174)-radius);
      {
        // A vertical capsule enlarged to 0.8 m diameter at torso height.
        // The lower end clears the floor even on the 40 percent ramp.
        const hit=phys.world.intersectionWithShape(new V(x,y+1,z),
          {x:0,y:0,z:0,w:1},new R.Capsule(.32,.4),R.QueryFilterFlags.EXCLUDE_SENSORS,undefined,phys.capsule);
        if(hit)crossings.push({tick,xyz:p.toArray(),shape:hit.shapeType()});
      }
    }
    const data=[x,y,z,phys.grounded,loc.layer,floor.dy,floor.normal,nearest.centerSampleM,heading];
    trace.push(data);observe(data,tick);elapsed+=m.step;
  }
  for(const [i,[x,z]] of targets.entries()){
    const name=labels[i];let ticks=0;
    while(dist(p.x-x,p.z-z)>.075){
      if(++ticks>410)throw Error('stuck at '+name+' '+p.toArray());
      step(dir.set(x-p.x,0,z-p.z).normalize().multiplyScalar(pace));
    }
    if(name==='photo'||name==='platform')for(let k=0;k<16;k++)step(zero);
    const floor=support(p.x,p.z,p.y),loc=world.locate(p,0);
    const stop={name,goal:[x,z],xyz:p.toArray(),tick:trace.length,metres,baseHeightM:m.height(p.x,p.z),
      floorY:p.y-floor.dy,ny:floor.normal,grounded:phys.grounded,canStand:phys.canStand(p),layer:loc.layer,region:loc.region};
    stops.push(stop);
    if(['crest','entrance','photo'].includes(name)){
      locations.push({name,location:loc});
      if(park.audit){park.audit(name);assert(!rail.board()&&!rail.busy())}
    }
    if(name==='photo'){
      const ceiling=ray(p.x,p.y+.15,p.z,6,up);
      roof={origin:[p.x,p.y+.15,p.z],surfaceY:ceiling?p.y+.15+ceiling.timeOfImpact:null,
        heightM:ceiling?.timeOfImpact+.15+floor.dy,normalY:ceiling?.normal.y};
      outbound=metres;heading='back';
    }
    if(i===2||i===names.length-1||i===targets.length-1)console.log(name,trace.length,p.toArray());
  }
  return {trace,locations,proof:{stops,regions,metrics,roof,water,air,longest,joints,faults,crossings,
    ticks:trace.length,elapsed,metres,outbound,returnM:metres-outbound,returnDeltaM:p.distanceTo(start),
    guideSamples,guideMaxZ:197.25,maxMove,maxFootDelta,sha256:sha(JSON.stringify(trace)),radius,
    portal:[spot,cave],mark:{id:mark.id,at:routeMark.toArray()},bridge:bridge.id,
    stationCenter:bank.platform.center,approachWidthM:bank.approach.widthM,platformWidthM:bank.platform.widthM}};
}
