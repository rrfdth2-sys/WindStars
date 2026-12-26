// Additional negative tests on isolated Rapier fixtures. The passenger
// identifier and a different hull must not inherit 55's mine-only permit.
// This changes the test doubles only. No passenger implementation is added.
import assert from 'node:assert/strict';
import {readFileSync,writeFileSync,mkdirSync} from 'node:fs';
import {resolve,join} from 'node:path';
import {createHash} from 'node:crypto';
import {spawnSync} from 'node:child_process';
assert.equal(process.argv.length,4,'node roles.mjs CANDIDATE NEW_WORK');
const [root,work]=process.argv.slice(2).map(p=>resolve(p));
const read=p=>readFileSync(p,'utf8').replace(/\r\n/g,'\n');
const sha=s=>createHash('sha256').update(s).digest('hex');
let s=read(new URL('safety.mjs',import.meta.url));
const driver=sha(s);assert.equal(driver,'6b73bf8214db2f7251cf9a61fad08f88fff99a55e47212ac89eeca38b1a38329');
const sub=(a,b)=>{assert.equal(s.split(a).length,2,a);s=s.replace(a,()=>b)};
sub("new URL('../54-retirement/retirement.mjs',import.meta.url)",
    'new URL('+JSON.stringify(new URL('../54-retirement/retirement.mjs',import.meta.url).href)+')');
sub("issue==='wrong-owner'?'foreign':mine","issue==='passenger-id'?id+'.car.passenger':mine");
sub("    openBoarding(){",String.raw`
    openBoarding(role){
      if(role==='passenger'){
        const c=rig.travel.passenger.c[0],v=[];
        assert(c!==hull&&physical.get(c.handle).id===id+'.car.passenger.body.0');
        for(const x of [-1.2,1.2])for(const y of [-1.104,-.99])for(const z of [-.62,.62])v.push(x,y,z);
        // Even an exact copy of the permitted mine floor is the wrong owner.
        c.setShape(new R.ConvexPolyhedron(new Float32Array(v)));
        return false;
      }`);
sub("  const register=()=>lib.registerMine55",String.raw`
  if(issue==='passenger-shape'){
    const b=w.createRigidBody(R.RigidBodyDesc.kinematicPositionBased().setTranslation(pos.x+5,pos.y,pos.z));
    const c=w.createCollider(R.ColliderDesc.cuboid(1.2,1.104,.62),b);
    rig.travel.passenger={role:'passenger',group:[b],c:[c],stationary:true};
    physical.set(c.handle,{id:id+'.car.passenger.body.0',group:'vehicle'});
  }
  const register=()=>lib.registerMine55`);
sub("    if(issue==='off56'){",String.raw`
    if(issue==='passenger-id'||issue==='passenger-shape'){
      const edited=issue==='passenger-shape';
      if(edited){
        assert(!initial.fallback&&canvas.__p0Query56&&canvas.__p0Dock55().epoch===0);
        assert.equal(rig.openBoarding('passenger'),false);
        assert.equal(hull.shapeType(),R.ShapeType.Cuboid);
        assert.equal(rig.travel.passenger.c[0].shapeType(),R.ShapeType.ConvexPolyhedron);
      }
      const first=sample('closed');
      assert.equal(first.fallback,edited?'shape-change:setShape':'dock55-live-roster');
      assert.equal(first.active,7784);
      for(let i=0;i<110;i++)w.step();
      const after=sample('latched'),o=canvas.__p0Dock55?.();
      assert.equal(after.active,7784);assert.equal(first.fallback,after.fallback);
      assert(!o?.epoch&&!o?.rebinds&&!o?.opens);
      output.faults.push({mode,reason:first.fallback,initial:first.active,after110:after.active,
        epoch:o?.epoch??0,rebinds:o?.rebinds??0,otherHull:edited,unchangedMine:edited?hull.shapeType()===R.ShapeType.Cuboid:null});
      return;
    }
    if(issue==='off56'){`);
mkdirSync(work,{mode:0o700});
const file=join(work,'roles.mjs');
writeFileSync(file,s,{mode:0o600,flag:'wx'});
const run=spawnSync(process.execPath,[file,root,join(work,'cases'),'dock/passenger-id','dock/passenger-shape'],
  {encoding:'utf8',stdio:['ignore','pipe','inherit']});
assert(run.stdout&&run.status===0,run.stdout?.slice(-500));
const result=JSON.parse(run.stdout);assert.equal(result.status,'PASS');
assert.deepEqual(result.faults.map(x=>x.reason),['dock55-live-roster','shape-change:setShape']);
console.log(JSON.stringify({scope:'Synthetic negative roles, actual Rapier and unchanged R8 guard',driver,
  mine:'m02.ridge-tide.exchange.car.mine',passenger:'m02.ridge-tide.exchange.car.passenger',
  status:result.status,version:result.version,owner:result.sources['src/world/p0-dock55.ts'],
  query:result.sources['src/world/p0-query56.ts'],faults:result.faults},null,2));
