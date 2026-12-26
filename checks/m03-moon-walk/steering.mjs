// Differential steering test with held analogue inputs. No browser or game time overrides.
import {m,V,open,sha} from '../../source/tests/m03-moon-world.mjs';
import {sections,guidePath,pace,silver} from './route.mjs';
import {length,parkedGap} from './measure.mjs';
import assert from 'node:assert/strict';
import {readFileSync as read,writeFileSync as write} from 'node:fs';
const [hold,out]=process.argv.slice(2),n=+hold;
assert([6,12,18,24].includes(n)&&process.env.M03_OWNER==='silver');
assert(/^\.\.\/private\/[a-z0-9-]+\.json$/.test(out));
const host=await open();
const {game,rail,sync,click,phys,world,d}=host,p=game.p,zero=new V();
const fixture=JSON.parse(read('studio/examples/m02/silver-foothills.route.json')).construction.stop.platform.center;
const start=world.restore(world.locate(new V(...fixture).add(new V(0,.015,0)),0));
assert(start);game.warp(...start.toArray(),0);game.warp=()=>{throw Error('unexpected warp')};
const action=(k,rev)=>{
  sync();assert(k!=='board'||d.m02CanBoard==='true');click(k);
  let i=0;while(rail.busy()&&!rail.mounted()){assert(++i<100&&rail.tick(m.step));world.tick(p)}
  sync();assert.equal(+d.m02RideRevision,rev);assert.equal(d.m02RidePhase,k==='board'?'ride':'walk');
  return [d.m02Station,d.m02Cart,p.toArray(),d.m02RailS];
};
try{
  for(let i=0;i<24;i++){assert(!rail.tick(m.step));game.tick(zero,false,false,0);world.tick(p)}
  const seat=action('board',1),exit=action('exit',2),list=sections(m.dist);
  list.push({goal:['station',exit[2][0],exit[2][2]],tolerance:.135,guide:[],back:true});
  let minimum=Infinity,metres=0,air=0,wall=0,climb=0,swim=0,commands=0;
  const raw=[],stops=[];
  const send=(dir,steps)=>{
    for(let i=0;i<steps;i++){
      const prev=p.toArray();assert(!rail.tick(m.step));game.tick(dir,false,false,0);world.tick(p);
      const here=p.toArray();
      assert(phys.capsule.isEnabled()&&!game.fly&&length(prev,here)<.12);
      metres+=length(prev,here);
      const margin=Math.min(...host.corners.map(c=>parkedGap(here,c,phys.capsule.radius())));
      minimum=Math.min(minimum,margin);air+=!phys.grounded;wall+=!!phys.wall;climb+=!!game.climb;swim+=!!game.swim;
      raw.push([here,phys.grounded,margin]);
    }
  };
  for(const {goal:[name,x,z],tolerance:tol,guide,back}of list){
    const path=guide.length>1?guidePath(p.toArray(),guide):null;
    let k=0;
    for(let retry=0;retry<5;retry++){
      while(Math.hypot(p.x-x,p.z-z)>tol){
        assert(++k<500,'stuck at '+name+' '+p.toArray());
        const aim=path?path(p.toArray()):{x,z,drift:0},v=new V(aim.x-p.x,0,aim.z-p.z);
        const speed=pace(tol,path,aim,v.length(),p.x);
        const r=.12+.88*(Math.sqrt(.74**2+4*.26*speed)-.74)/.52;
        v.setLength(r);v.multiplyScalar(m.gain(v.x,v.z,.12));
        send(v,n);commands++;
      }
      send(zero,18);
      if(Math.hypot(p.x-x,p.z-z)<=1.35*tol)break;
    }
    const gap=Math.hypot(p.x-x,p.z-z);
    assert(gap<Math.min(.42,tol*1.8)&&phys.grounded&&phys.canStand(p),name);
    if(['silver','ring-38','moon','station'].includes(name))stops.push([name,back,p.toArray(),gap]);
  }
  const delta=length(p.toArray(),exit[2]),again=action('board',3);
  assert.deepEqual(again,seat);
  assert.equal(rail.map().atlas.id,silver);assert.equal(rail.state().v,0);
  const report={scope:'Individual original Silver service in R20 WorldCore. Direction feedback sampled every N fixed steps, then 18 idle steps at stops. No browser or frame-rate assertion.',
    heldSteps:n,nominalMilliseconds:n*m.step*1000,commands,steps:raw.length,metres,delta,seat,exit,again,stops,
    minimumPavilionXZ:minimum,air,wall,climb,swim,digest:sha(JSON.stringify(raw)),release:'HOLD'};
  write(out,JSON.stringify(report,null,2)+'\n',{flag:'wx'});
  console.log({n,metres,delta,minimum,air,wall,climb,swim});
  assert(minimum>.85&&!air&&!wall&&!climb&&!swim&&delta<.39);
}finally{phys.world.free()}
