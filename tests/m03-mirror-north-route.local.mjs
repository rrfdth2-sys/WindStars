// Native movement controls for the historical route. The rail query models
// measured steel and the reserved art envelope only. No train boarding or
// authority in the running game is implied by this fixture.
import assert from 'node:assert/strict';
import {readFileSync as read} from 'node:fs';
import {V,bank,points,x,z,star,radius,ground,sha} from './m03-mirror-north-world.local.mjs';
const norm=Math.hypot;
export function closest(lane,X,Z) {
  // A coarse search identifies the nearest edge, then a local refinement.
  let best=Infinity,at=0;
  const distance=s=>{const [u,,v]=lane.at(s).position;return (X-u)**2+(Z-v)**2};
  for(let i=0;i<=Math.ceil(lane.lengthM/.5);i++){
    const s=Math.min(i*.5,lane.lengthM),d=distance(s);
    if(d<best){at=s;best=d}
  }
  let lo=Math.max(0,at-.55),hi=Math.min(lane.lengthM,at+.55);
  for(let i=0;i<22;i++){
    const a=lo+(hi-lo)/3,b=hi-(hi-lo)/3;
    if(distance(a)<distance(b))hi=b;else lo=a;
  }
  const s=(lo+hi)/2,p=lane.at(s),[tx,,tz]=p.tangent;
  return {s,xyz:p.position,edge:p.edgeId,d:norm(X-p.position[0],Z-p.position[2]),
    side:((X-p.position[0])*tz-(Z-p.position[2])*tx)/norm(tx,tz)};
}

// Project each 3D rail-aligned envelope onto its local horizontal axes.
// This includes the lateral contributions of bank, height and grade.
export function envelope(a,lane,s,profile){
  const {p,f,u,right}=a.railFrame(lane.at(s)),F=new V(f.x,0,f.z).normalize(),R=new V(-F.z,0,F.x);
  const delta=new V(x-p.x,0,z-p.z);
  const extension=axis=>Math.abs(axis.dot(f))*profile.halfLongM+
    Math.abs(axis.dot(right))*profile.halfSweepM+
    Math.abs(axis.dot(u))*(profile.railHeadAboveFrameM+profile.topSweepAboveRailM);
  return norm(Math.max(0,Math.abs(delta.dot(F))-extension(F)),
    Math.max(0,Math.abs(delta.dot(R))-extension(R)))-radius;
}

export function drive(f){
  const {a,lane,station,service,heads}=f;
  const preset=a.MINE_CART_PROFILE,from=service.line.homeM,to=station.sM;
  let probes=0,last=-1,bogieChecks=0,intervals=0,minBoundM=Infinity;
  const query=(start,end,branch)=>{
    assert.equal(branch,'main');
    // One sphere for a long braking request over-reserves the bend.
    // Retain the same full profile diagonal. Cover the ENTIRE query with
    // intervals <= .25 m, subtracting a full interval at each midpoint.
    probes++;
    const count=Math.max(1,Math.ceil(Math.abs(end-start)/.25));
    const step=(end-start)/count;
    for(let i=0;i<count;i++){
      const [u,,v]=lane.at(start+step*(i+.5)).position;
      const safe=norm(x-u,z-v)-radius-norm(preset.halfLongM,preset.halfSweepM,
        preset.topSweepAboveRailM+preset.railHeadAboveFrameM)-Math.abs(step);
      intervals++;minBoundM=Math.min(minBoundM,safe);
      if(!(safe>.8))return {freeM:0,blockerId:'reserved-art'};
    }
    return {freeM:Math.abs(end-start),blockerId:null};
  };
  const cart=a.createRailCart(service.line,query,{fixedLane:'main',startM:from,
    scopedStop:()=>to,localReverse:{minimum:()=>from,maxMps:1.25},endContinuous:true,reverseContinuous:true});
  function leg(goal){
    const states=[];let minGap=Infinity,maxSpeed=0;
    assert(cart.input('power'));
    for(let i=0;i<8000;i++){
      cart.step(1/60);const {s,v,blockedBy,reason,safetyInterventions}=cart.view();
      assert(!blockedBy&&reason!=='QUERY_FAULT'&&!safetyInterventions,'rail movement failed at '+s);
      if(Math.abs(s-last)>.09||s===goal){assert(heads.supports(s));last=s;bogieChecks++}
      minGap=Math.min(minGap,envelope(a,lane,s,preset));
      maxSpeed=Math.max(maxSpeed,Math.abs(v));states.push([s,v,reason]);
      if(v===0&&Math.abs(goal-s)<.025)break;
    }
    assert(cart.input('brake'));
    const {s,v,parked}=cart.view();
    assert(parked&&v===0&&Math.abs(goal-s)<.025&&minGap>.8);
    return {ticks:states.length,s,v,parked,maxSpeed,minEnvelopeGapM:minGap,sha256:sha(JSON.stringify(states))};
  }
  const outbound=leg(to);assert(cart.input('reverse'));const back=leg(from);
  assert.equal(station.id,bank);
  return {profile:preset.id,from,to,outbound,back,probes,intervals,minBoundM,bogieChecks,railHeads:heads.measurements()};
}

export function walk(f,collect,update=()=>{}){
  const {game,phys,lane,m}=f,dir=new V(),p=game.p,start=p.clone();
  const route=collect?points:points.slice(0,-1),goals=[...route,...route.slice(0,-1).reverse(),[start.x,start.z]];
  const trace=[],stops=[],air=[];
  const main=read('src/main.ts','utf8');
  assert(main.includes('89 * cos(a), 87 * sin(a)')&&main.includes('p.z - m.position.z) < 1.8')&&
    main.includes('Math.abs(m.position.y - p.y) < 3'));
  const starY=m.height(...star)+1.16;
  let meters=0,outbound=0,walls=0,wet=0,minSide=Infinity,minRail=Infinity,minGap=Infinity;
  let minStar=Infinity,crossing=null,maxMove=0;
  function step(){
    const old=p.clone();game.tick(dir,false,false,0);update(p);
    const d=p.distanceTo(old);meters+=d;maxMove=Math.max(maxMove,d);
    assert(d<.12&&phys.capsule.isEnabled()&&!game.climb&&!game.swim&&!game.fly);
    const signed=closest(lane,p.x,p.z);
    minRail=Math.min(minRail,signed.d);minSide=Math.min(minSide,signed.side);
    const capsule=phys.capsule.radius();
    minGap=Math.min(minGap,norm(p.x-x,p.z-z)-radius-capsule);
    const ds=norm(p.x-star[0],p.z-star[1]);minStar=Math.min(minStar,ds);
    if(!crossing&&ds<1.8&&Math.abs(starY-p.y)<3)crossing={tick:trace.length+1,xyz:p.toArray(),distanceM:ds};
    if(phys.wall)walls++;
    if(m.waters.surface(p.x,p.z,10.35)||m.waters.surface(p.x,p.z,19.25))wet++;
    if(!phys.grounded)air.push({tick:trace.length+1,xyz:p.toArray(),height:p.y-ground(f,p.x,p.z,p.y+.42).xyz[1]});
    trace.push([...p.toArray(),phys.grounded,phys.wall,game.action]);
  }
  for(const [i,[u,v]] of goals.entries()){
    let ticks=0;
    while(norm(p.x-u,p.z-v)>.10){
      assert(++ticks<400,'stalled at '+i);dir.set(u-p.x,0,v-p.z).normalize().multiplyScalar(.56);step();
    }
    assert(phys.grounded&&phys.canStand(p));
    stops.push({goal:[u,v],xyz:p.toArray(),tick:trace.length,meters});
    if(i===route.length-1)outbound=meters;
  }
  dir.setScalar(0);for(let i=0;i<24;i++)step();
  const proof={mode:collect?'original-eight':'original-seven-avoid',start:start.toArray(),end:p.toArray(),
    returnDeltaM:p.distanceTo(start),outboundM:outbound,backM:meters-outbound,ticks:trace.length,
    walls,wet,air,minSideM:minSide,minRailCenterM:minRail,minCapsuleToArtM:minGap,maxMoveM:maxMove,
    star014:{center:[star[0],starY,star[1]],minDistanceM:minStar,firstPredicate:crossing},
    stops,trajectorySHA256:sha(JSON.stringify(trace))};
  assert(!walls&&!wet&&minSide>.8&&minGap>.8&&p.distanceTo(start)<.20&&phys.grounded,JSON.stringify(proof).slice(0,560));
  assert(air.length<=6&&air.every(q=>Math.abs(q.height)<.06),JSON.stringify(air).slice(0,450));
  assert.equal(!!crossing,collect);
  assert.equal(stops.length,collect?16:14);
  return {proof,trace};
}
