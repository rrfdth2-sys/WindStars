// Build inventory and native input planning only. No browser is imported.
import assert from 'node:assert/strict';
import {readFileSync as read,writeFileSync as write} from 'node:fs';
import {join,resolve} from 'node:path';
import {fileURLToPath} from 'node:url';
import {url,saves,pin} from './m03-creekwind-host.local.mjs';
import {runDir,verify} from './m03-mirror-north-build.local.mjs';
import {V,sha,setup,fixture,history,bank,points,x,z,star,radius} from './m03-mirror-north-world.local.mjs';
import {closest} from './m03-mirror-north-route.local.mjs';

const entry=read('src/main.ts','utf8');
const radial=entry.includes('const k=gain(x,y,.12)');
assert(radial?entry.includes('rect.width*.355'):entry.includes('r = Math.max(39, hypot(x, y))'));
export const modes=['off','north'],hours={day:10.35,dusk:19.25};
export function stick(box,p,goal){
  const dx=goal[0]-p[0],dz=goal[1]-p[2],d=Math.hypot(dx,dz);
  assert(d>0);
  // Original seed yaw PI. Apply the actual host's rect-relative or 55 px center.
  const r=d<.9?19/39:d<2?22/39:25/39;
  const x=-r*dx/d,y=-r*dz/d;
  return {x,y,clientX:box.x+(radial?box.width*(.5+x*.355):55+x*39),
    clientY:box.y+(radial?box.height*(.5+y*.355):55+y*39)};
}
export const route=collect=>points.slice(0,collect?8:7);
const globals=['window','document','Path2D','location','fetch'];
async function measure(){
  const saved=globals.map(k=>[k,Object.getOwnPropertyDescriptor(globalThis,k)]);
  try{return await setup(radial?'export {gain} from "./src/controls";':'')}
  finally{for(const [k,d] of saved)if(d)Object.defineProperty(globalThis,k,d);else delete globalThis[k]}
}
function simulate(data,collect){
  const f=fixture(data),{game,phys,m,a,lane}=f;
  try{
    const p=game.p,dir=new V(),start=p.toArray(),way=route(collect);
    const goals=[...way,...way.slice(0,-1).reverse(),[start[0],start[2]]],stops=[];
    const box={x:0,y:0,width:110,height:110};
    let ticks=0,travel=0,starMin=Infinity,trigger=false,margin=Infinity,minSide=Infinity;
    const y=m.height(...star)+1.16;
    function step(){
      const old=p.clone();game.tick(dir,false,false,Math.PI);ticks++;
      const stepM=p.distanceTo(old);travel+=stepM;
      assert(stepM<.12&&ticks<4600&&!phys.wall&&!game.swim&&!game.fly&&!game.climb&&phys.capsule.isEnabled());
      for(const t of Object.values(hours))assert(!m.waters.surface(p.x,p.z,t));
      margin=Math.min(margin,Math.hypot(p.x-x,p.z-z)-radius-phys.capsule.radius());
      minSide=Math.min(minSide,closest(lane,p.x,p.z).side);
      const ds=Math.hypot(p.x-star[0],p.z-star[1]);
      starMin=Math.min(starMin,ds);
      trigger||=ds<1.8&&Math.abs(p.y-y)<3;
    }
    for(const [i,goal] of goals.entries()){
      const gap=()=>Math.hypot(p.x-goal[0],p.z-goal[1]),tol=i===goals.length-1?.28:.36;
      while(gap()>tol||!phys.grounded){
        if(gap()<.01)dir.setScalar(0);
        else{
          const {clientX,clientY}=stick(box,p.toArray(),goal);
          const dx=(clientX-55)/(radial?110*.355:39),dy=(clientY-55)/(radial?110*.355:39);
          dir.set(-dx,0,-dy).multiplyScalar(radial?a.gain(dx,dy,.12):1);
        }
        for(let k=0;k<8;k++)step();
      }
      dir.setScalar(0);for(let k=0;k<12;k++)step();
      assert(phys.grounded&&gap()<.48);
      stops.push({goal,xyz:p.toArray(),gap:gap(),tick:ticks});
    }
    assert.equal(trigger,collect);assert(margin>.8&&minSide>.8);
    return {collect,ticks,travel,margin,minSide,starMin,trigger,stops};
  }finally{phys.world.free()}
}
export async function plan(tag){
  const dir=runDir(tag),raw=read(join(dir,'matrix.json')),matrix=JSON.parse(raw);
  assert.equal(matrix.status,'PASS_MIRROR_NORTH_UNIFIED_WEB_MATRIX');
  for(const [p,h] of Object.entries(matrix.files))assert.equal(sha(read(p)),h,p);
  for(const mode of modes){
    assert.deepEqual(verify(dir,mode),matrix.runs[mode]);
    const web=join(dir,mode);
    for(const [name,p] of [['return-closed.json','return.json'],['ridge-tide-site.json','shaft.json']])
      assert.equal(sha(read(join(web,'v01f',name))),pin[p]);
    const js=read(join(dir,mode+'.receipt.json'));
    assert.equal(JSON.parse(js).source.closedReturn.authorized,false);
  }
  const data=await measure(),m=data.m;
  const site=JSON.parse(read('studio/examples/m02/silver-foothills.route.json')).construction.stop;
  assert.equal(site.id,'m02.silver-foothills.foot');assert.equal(data.station.id,bank);
  assert.equal(m.copyPrefix,'windstars.u01-g-m02-unified-copy-v2.');
  const origin=[0,Math.max(m.height(0,115),-.82),115];
  assert(Math.abs(origin[1]-18.279682575062147)<1e-6);
  const offset=site.platform.center.map((q,i)=>q-origin[i]+(i===1?.015:0));
  const seeds={},keys={};
  for(const [label,hour] of Object.entries(hours)){
    const old=saves(m,offset,Math.PI,hour),s=JSON.parse(old[m.SLOT]);
    s.position.region='windstars.base.site.meadow';
    old[m.SLOT]=JSON.stringify(s);
    for(const prefix of ['windstars.u01-g-ridge-tide-shaft-copy-v2.','windstars.u01-g-jade-mirror-copy-v2.'])
      old[prefix+m.SLOT]=JSON.stringify({...s,visits:['windstars.test.previous']});
    const map=new Map(Object.entries(old)),copy=m.copyPrefix+m.SLOT;
    const store={get length(){return map.size},key:i=>[...map.keys()][i]??null,
      getItem:k=>map.get(k)??null,setItem:(k,v)=>map.set(k,String(v)),removeItem:k=>map.delete(k),
      clear:()=>assert.fail('no reset')};
    const test=m.prepareV2Copy(store,url);test.confirm(true,[],test.book.data.position);
    assert.equal(map.get(copy),old[m.SLOT]);
    for(const [k,v] of Object.entries(old))assert.equal(map.get(k),v);
    seeds[label]={old,copy,stars:s.stars};keys[label]=Object.values(old).map(sha);
  }
  const report={status:'PASS_NATIVE_STICK_AND_BUILD_PLAN',entry:url,site:site.id,start:site.platform.center,bank,
    stationM:data.station.sM,history,viewport:[850,460],modes,hours,keys,stick:radial?'radial':'linear',
    matrixSHA256:sha(raw),scriptSHA256:sha(read('tests/m03-mirror-north-plan.local.mjs')),
    scope:'Eight fixed 60 Hz native ticks per assumed gesture, twelve settling ticks. No DOM or trusted input. Synthetic seeds. Actual touch timing, boarding and visuals NOT RUN.',
    checks:[simulate(data,true),simulate(data,false)],browser:'NOT RUN',screenReview:'NOT RUN',android:'NOT RUN'};
  return {dir,report,seeds};
}
if(process.argv[1]&&resolve(process.argv[1])===fileURLToPath(import.meta.url)){
  const [tag,file]=process.argv.slice(2),{report}=await plan(tag);
  if(file)write(file,JSON.stringify(report,null,2)+'\n',{flag:'wx'});
  console.log(report.status,report.stick,report.checks.map(({stops,...c})=>c));
}
