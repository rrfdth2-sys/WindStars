// Run from an isolated, prepared R20 source tree. See REPRODUCE.md.
import {m,T,V,R,open,sha,pin} from '../../source/tests/m03-moon-world.mjs';
import {recover} from './fixed-commands.mjs';
import {plan,route,silver,tide,sign,arc} from './route.mjs';
import {corridor,parkedGap,railSource,summarise,horizontal} from './measure.mjs';
import {readFileSync as read,writeFileSync as write} from 'node:fs';
import assert from 'node:assert/strict';
const [which,mode,out,replayDir]=process.argv.slice(2),owner=process.env.M03_OWNER;
const under=which==='tide',joint=owner==='joint',enabled=mode==='on';
assert(['silver','tide'].includes(which)&&['off','on'].includes(mode)&&(joint||which===owner));
assert(/^\.\.\/private\/[a-z0-9-]+\.json$/.test(out));
const home=under?JSON.parse(read('studio/examples/m02/tide-ledge.route.json')).construction.stops[1]
  :JSON.parse(read('studio/examples/m02/silver-foothills.route.json')).construction.stop;
const service=under?tide:silver,fixture=home.platform.center;
const t=Date.now(),f=await open(),{game,phys,scene,rail,sync,click,d,world,canvas}=f,p=game.p;
try{
  const radius=phys.capsule.radius(),sweep=m.MINE_CART_PROFILE.halfSweepM,step=m.step;
  const counts=()=>[phys.world.colliders.len(),phys.world.bodies.len()],boot=counts();
  console.log('boot',which,mode,owner,boot,Date.now()-t);
  const census=()=>{
    const chunks=Object.fromEntries([...phys.chunks].map(([k,v])=>[k,v.length]).sort()),[colliders,bodies]=counts();
    return {colliders,bodies,chunks,fixed:colliders-Object.values(chunks).reduce((a,b)=>a+b,0)};
  };
  const track=corridor('../private',under,radius,sweep);
  const snaps=[],stops=[],regions=[],air=[],faults=[],markers=[],raw=[],inputs=[],lod=[],births=[];
  const camera=new T.PerspectiveCamera(56,16/9,.07,950),zero=new V(),dir=new V(),down=new V(0,-1,0),up=new V(0,1,0);
  const show=enabled?m.createMoonWalk(scene,phys,canvas,m.waters):null;
  if(enabled){assert(show);assert.equal(m.createMoonWalk(scene,phys,canvas,m.waters),undefined)}
  const roster=()=>joint?JSON.parse(d.m02DualTrains):[[rail.map().atlas.id,rail.state().s,rail.state().v,rail.map().dynamic.selected?.length??0]];
  let initial,interlocks,body,obstacle,post;
  function snapshot(k){
    sync();const trains=roster(),mine=trains.find(q=>q[0]===service);
    assert(mine&&trains.length===(joint?3:1)&&trains.every(e=>e[2]===0&&e[3]===0));
    if(!initial)initial=trains;else assert.deepEqual(trains,initial);
    if(joint){
      const j=JSON.parse(d.m02JadeMirror),s=JSON.parse(d.m02TideShaft),r=JSON.parse(d.m02RecoveredForge),y=JSON.parse(d.m02UnifiedYard);
      assert(j.held&&!j.authorized&&s.noPublicRouting&&s.externalCap.id==='m02.ridge-link.saddle.limit'&&s.externalCap.hit>0&&s.externalCap.hit<1);
      assert(!y.routeGrant&&r.regions===10&&r.endBuffers===2&&!r.routable&&r.owners===3);
      const locks={held:j.held,authorized:j.authorized,shaftPrivate:s.noPublicRouting,cap:s.externalCap,forge:r,routeGrant:y.routeGrant};
      if(!interlocks)interlocks=locks;else assert.deepEqual(locks,interlocks);
    }
    if(obstacle){
      assert(phys.world.getCollider(obstacle.handle)===obstacle&&obstacle.isValid()&&obstacle.isEnabled()&&!obstacle.isSensor());
      assert.deepEqual(readBody(obstacle),body);
    }
    const active=joint?d.m02DualActive:(rail.busy()||d.m02CanBoard==='true'?service:'');
    const rec={k,active,canBoard:d.m02CanBoard==='true',phase:d.m02RidePhase,xyz:p.toArray(),ground:phys.grounded,capsule:phys.capsule.isEnabled(),
      ...(active?{station:d.m02Station,s:mine[1],rev:+d.m02RideRevision,cart:d.m02Cart}:{})};
    snaps.push(rec);return rec;
  }
  function operate(key,rev){
    const boarding=key==='board',prev=snapshot(key+'-start');
    assert.equal(prev.active,service);assert.equal(prev.station,home.id);
    if(boarding)assert(prev.canBoard);
    click(key);let n=0;
    while(rail.busy()&&!rail.mounted()){assert(++n<120);assert(rail.tick(step));world.tick(p)}
    const end=snapshot(key+'-end');end.ticks=n;
    assert.equal(end.active,service);assert.equal(end.station,home.id);assert.equal(end.rev,rev);
    assert.equal(rail.mounted(),boarding);assert.equal(end.capsule,!boarding);assert.equal(end.phase,boarding?'ride':'walk');
    assert.equal(end.cart,prev.cart);return end;
  }
  function readBody(c) {
    const h=c.halfExtents(),a=c.translation(),q=c.rotation();
    return {center:[a.x,a.y,a.z],half:[h.x,h.y,h.z],rotation:[q.x,q.y,q.z,q.w]};
  }
  function identify(cart){
    const [x,y,z]=cart.split(',').map(Number),hits=[];
    phys.world.forEachCollider(c=>{
      if(!c.isEnabled()||c.isSensor()||c.shapeType()!==R.ShapeType.Cuboid)return;
      const a=c.translation();if(Math.hypot(x-a.x,y+.63-a.y,z-a.z)>.001)return;
      const h=c.halfExtents();if(Math.hypot(h.x-1.20,h.y-.36,h.z-.65)<.00001)hits.push(c);
    });
    assert.equal(hits.length,1);obstacle=hits[0];body=readBody(obstacle);
    const sign=scene.getObjectByName(home.id+'.station-sign');assert(sign);
    const a=sign.getWorldPosition(new V());
    post=[[a.x-.07,a.y,a.z-.07],[a.x+.07,a.y+1.2,a.z+.07]];
  }
  const saved=world.locate(new V(...fixture).add(new V(0,.015,0)),0);
  const restored=world.restore(saved);
  assert(restored&&restored.distanceTo(new V(...fixture))<.08,'original platform restore');
  const init={saved,restored:restored.toArray(),fixedBeforeRail:f.fixed,coreRegions:world.origins.size};
  game.warp(...restored.toArray(),0);game.warp=()=>{throw Error('second spawn')};
  for(let i=0;i<24;i++){assert(!rail.tick(step));game.tick(zero,false,false,0);world.tick(p)}
  const at=snapshot('start');assert(at.ground&&at.canBoard);identify(at.cart);
  const first=operate('board',1),left=operate('exit',2),start=census();
  console.log('alight',left.xyz,left.cart,Date.now()-t);
  let longestGap=0,minHead=Infinity,lastLevel='',leg='',way='out',maxSide=0;
  const ray=(v,y,len)=>phys.world.castRayAndGetNormal(new R.Ray({x:p.x,y:p.y+y,z:p.z},v),len,true,R.QueryFilterFlags.EXCLUDE_SENSORS,undefined,phys.capsule);
  function visual(){
    if(!show)return;
    const prior=[d.m03SilverTrailhead,d.m03MirrorNorth],before=counts();
    camera.position.set(p.x,p.y+1.5,p.z+2.2);
    show(p,camera,1,under);
    const next=[d.m03SilverTrailhead,d.m03MirrorNorth];
    for(let i=0;i<2;i++)if(prior[i]!==next[i]){
      const r=JSON.parse(next[i]),after=counts();assert.deepEqual(before,after);assert.equal(r.status,'VISUAL_ONLY');
      births.push({i,tick:raw.length,xyz:p.toArray(),before,after,result:r});
    }
    const l=[d.m03SilverTrailheadLod??'-1',d.m03MirrorNorthLod??'-1'].join(',');
    if(l!==lastLevel){lod.push([raw.length,l]);lastLevel=l}
    assert(l.split(',').filter(x=>x!=='-1').length<=1);
  }
  function tick(input){
    const old=p.clone(),i=raw.length;inputs.push(input.toArray());
    assert(!rail.tick(step));game.tick(input,false,false,0);world.tick(p);
    const xyz=p.toArray(),delta=p.distanceTo(old),floor=ray(down,.35,2),roof=ray(up,.30,12);
    const gap=floor?floor.timeOfImpact-.35:999,head=roof?roof.timeOfImpact+.30+gap:999;
    longestGap=Math.max(longestGap,Math.abs(gap));minHead=Math.min(minHead,head);
    const wet=m.waters.sample(p,game.time,.025);
    if(!phys.grounded)air.push({i,leg,way,xyz,gap});
    if(!phys.capsule.isEnabled()||game.swim||game.climb||game.fly||phys.wall||wet||delta>.12||Math.abs(gap)>.32||head<2.23)
      faults.push({i,leg,xyz,delta,gap,head,wall:phys.wall,water:!!wet,swim:game.swim,climb:game.climb,fly:game.fly,capsule:phys.capsule.isEnabled()});
    const loc=world.locate(p,0),region=loc.region+'/'+loc.layer;
    if(regions.at(-1)?.region!==region)regions.push({i,xyz,region});
    if(under&&leg==='along')maxSide=Math.max(maxSide,Math.abs(p.z+198.115));
    visual();raw.push([xyz,phys.grounded,gap,head,leg,way]);
  }
  const pair=under?[['side',-90.70,-198.115],['along',-91.54,-198.115],['nose',-91.74,-198.24],
    ['ramp',-93.75,-198.24],['crest',-91.75,-198.24],['return-side',-90.43,-198.115]]:route(plan(m.dist));
  const goals=[...pair,['station',fixture[0],fixture[2]]];
  if(replayDir)assert(owner==='silver'&&!under);
  const recorded=replayDir?recover(replayDir,goals,V):null;
  for(const [label,x,z]of goals){
    let n=0,stopped=false;leg=label;
    const side=under&&['side','along','return-side'].includes(label),tol=side?.003:.055;
    while(Math.hypot(p.x-x,p.z-z)>tol||!stopped){
      if(++n>450)throw Error('stuck '+label+' '+p.toArray());
      const l=Math.hypot(x-p.x,z-p.z);
      if(recorded){
        const input=recorded.input[raw.length];
        assert(input&&input.length===3);
        tick(dir.fromArray(input));
      }else tick(l<tol?zero:dir.set(x-p.x,0,z-p.z).normalize().multiplyScalar(side?Math.max(.025,Math.min(.48,l*3.7)):l<.3?.45:.78));
      if(l<tol)stopped=true;
    }
    if(under)for(let i=0;i<16;i++)tick(zero);
    const xyz=p.toArray(),r=track.nearest(xyz);
    const stop={label,way,tick:raw.length,xyz,ground:phys.grounded,stand:phys.canStand(p),gap:raw.at(-1)[2],rail:r.gap,parked:parkedGap(xyz,body,radius)};
    stops.push(stop);
    if(under||['silver','moon','overlook','station'].includes(label)){
      const rec=snapshot(label);
      if(['silver','moon','overlook','ramp'].includes(label))assert(!rec.active&&!rec.canBoard&&!rail.board()&&!rail.busy());
      if(['moon','silver'].includes(label)&&enabled){
        const group=scene.getObjectByName(label==='silver'?sign:arc);
        assert(group?.visible);markers.push([label,way,raw.length,group.getWorldPosition(new V()).toArray()]);
      }
      console.log(label,way,raw.length,xyz,stop.ground,stop.rail,Date.now()-t);
    }
    if(label===(under?'ramp':'overlook'))way='return';
  }
  const returned=snapshot('back'),end=census(),last=operate('board',3),reseated=census();
  assert.deepEqual(first.xyz,last.xyz);assert.deepEqual(start,end);assert.deepEqual(start,reseated);assert.equal(ready(),true);
  function ready(){return returned.canBoard&&returned.station===home.id&&last.cart===first.cart&&last.s===first.s}
  const points=[left.xyz,...raw.map(q=>q[0])],walk=summarise(points,radius,sweep,track,body,post);
  const pavilion=under?undefined:f.corners.map(c=>{
    const gaps=points.map(pt=>parkedGap(pt,c,radius)),min=Math.min(...gaps),index=gaps.indexOf(min);
    return {...c,min,index,xyz:points[index]};
  });
  const data={scope:'Original R20 valley with pavilion assets and all three contact boxes, WorldCore with empty add-on list, original streaming scenery, one synthetic platform restoration, stand-in rig, no rendering or dispatch.',
    init,pavilion,
    owner,which,mode,pin,service,station:home.id,fixture,source:sha(read('src/main.ts')),step,roster:initial,interlocks,
    blockers:m.blockers.length,boot,start,end,reseated,body,post,sameCollider:true,railSource,walk,stops,regions,air,faults,
    maxAbsFloorGapM:longestGap,minimumOverheadM:minHead===999?null:minHead,maxSideErrorM:under?maxSide:null,
    snaps,markers,births,lod,ticks:raw.length,controls:sha(JSON.stringify(inputs)),trace:sha(JSON.stringify(raw)),
    sample:points.filter((p,i)=>i%80===0||i===points.length-1)};
  if(recorded){
    assert.equal(raw.length,recorded.input.length);
    assert.equal(data.controls,recorded.info.digest);data.replay=recorded.info;
  }
  write(out,JSON.stringify(data,null,2)+'\n',{flag:'wx'});
  write(out.replace(/\.json$/,'.trace'),JSON.stringify(raw)+'\n',{flag:'wx'});
  console.log('complete',JSON.stringify({steps:data.ticks,metres:walk.metres,delta:walk.deltaM,rail:walk.rail.nearest.gap,
    parked:walk.parked.value,signPost:walk.signPost.value,air:air.length,faults:faults.length,trace:data.trace,elapsed:Date.now()-t}));
  assert(!faults.length&&walk.rail.nearest.gap>0&&walk.parked.value>0&&walk.signPost.value>0);
  assert(walk.deltaM<.18&&stops.every(s=>s.stand));
  if(!under)assert(!air.length&&stops.every(s=>s.ground)&&walk.metres>200&&pavilion.every(c=>c.min>1.2));
  if(under)assert(maxSide<=.01);
  assert.equal(births.length,enabled&&!under?2:0);
}finally{phys.world.free()}
