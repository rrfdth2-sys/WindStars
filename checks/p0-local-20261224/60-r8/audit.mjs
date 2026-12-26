// Test-only in-solver state reads. No rendering and no callbacks passed to the game solver.
import assert from 'node:assert/strict';
import {join,resolve} from 'node:path';
import {pathToFileURL} from 'node:url';
const [variant,...paths]=process.argv.slice(2);
assert(['base','on','off'].includes(variant)&&paths.length===7);
const [profile,overlay,checks,work,rec,seed,out]=paths.map(x=>resolve(x));
const {load,sub,save}=await import(pathToFileURL(join(profile,'host.mjs')));
const {useOverlay,view}=await import(pathToFileURL(join(profile,'overlay.mjs')));
const {measure}=await import(pathToFileURL(join(profile,'meter.mjs')));
const env=await load(checks,work,rec,seed),host=env.stage('dash',out);
let s=useOverlay(host.code,env,'on',overlay);
if(variant==='off')s=sub(s,"flags.PRIVATE_P0_STATIC_60='1';","");
const on=variant==='on';
function direct(phys,canvas,report,on,R){
  const w=phys.world,raw=w.colliders.raw,pp=w.physicsPipeline,solve=pp.step;
  const samples=report.raw60=[];
  let before,visits=0;
  function live(){
    const list=[];raw.forEachColliderHandle(h=>list.push(h));
    assert.equal(list.length,w.colliders.len());
    return {list,n:list.reduce((a,h)=>a+(raw.coIsEnabled(h)?1:0),0)};
  }
  pp.step=function(...a){
    const tick=++visits;
    if([1,6,24,36,40,64,99,130,131,136,158,200,279].includes(tick)){
      const state=canvas.__p0SolverRead(),f=canvas.__p0SealedRead();
      const {list,n}=live();
      const {far,cold,sealed,areas}=globalThis.__bits60;
      const extra=new Set(far),h0=new Set(cold);
      assert.equal(extra.size,far.length);assert.equal(h0.size,cold.length);
      assert.equal(h0.size+extra.size,state.masked);
      assert.equal(extra.size,state.static60?.masked??0);
      assert.equal(sealed.size,7784);
      assert.equal([...sealed.keys()].filter(h=>raw.coIsEnabled(h)).length,f.active);
      let checks=0;
      for(const h of extra){
        assert(!sealed.has(h)&&!h0.has(h)&&!raw.coIsEnabled(h));
        const c=w.colliders.get(h);
        assert(c&&c.isValid()&&!c.parent()&&!c.isSensor());
        // Independent OBB corner transform, not the production matrix extent calculation.
        const p=c.translation(),q=c.rotation(),b=c.shapeType()===R.ShapeType.Cuboid?c.halfExtents():null;
        const v=b??{x:c.radius(),y:c.halfHeight(),z:c.radius()};
        const lo=[Infinity,Infinity,Infinity],hi=[-Infinity,-Infinity,-Infinity];
        const cyl=!b;
        for(const x of [-v.x,v.x])for(const y of [-v.y,v.y])for(const z of [-v.z,v.z]){
          const tx=2*(q.y*z-q.z*y),ty=2*(q.z*x-q.x*z),tz=2*(q.x*y-q.y*x);
          const xyz=cyl?[p.x+x,p.y+y,p.z+z]:[p.x+x+q.w*tx+q.y*tz-q.z*ty,
            p.y+y+q.w*ty+q.z*tx-q.x*tz,p.z+z+q.w*tz+q.x*ty-q.y*tx];
          for(let j=0;j<3;j++){lo[j]=Math.min(lo[j],xyz[j]);hi[j]=Math.max(hi[j],xyz[j]);}
        }
        for(const a of areas){
          assert(lo.some((n,i)=>n-.049>a.max[i]||hi[i]+.049<a.min[i]),'protected static went cold');
          checks++;
        }
      }
      if(on)assert(checks&&areas.length===44);
      for(const h of h0)assert(!raw.coIsEnabled(h));
      before={tick,total:list.length,forge:f.active,old:h0.size,extra:extra.size,enabled:n,checks};
    }
    return solve.apply(this,a);
  };
  return function after(){
    if(!before)return;
    const {list,n}=live(),{cold,far}=globalThis.__bits60;
    assert.equal(list.length,before.total);
    for(const h of [...cold,...far])assert(raw.coIsEnabled(h));
    assert.equal(n,before.enabled+before.old+before.extra);
    samples.push({...before,restored:n});before=undefined;
  };
}
const arm='  (await mod("world/sealed-cells")).armSealedCells(phys,canvas);';
s=sub(s,arm,'  const after60=('+direct.toString()+')(phys,canvas,report,'+on+', (await v.ssrLoadModule(es)).default);\n'+arm);
const hook='      name: \'pinned-r8-world\',';
const marker='        for(;i<handles.length;i++)set(handles[i],false);';
const probe='globalThis.__bits60={sealed,cold:handles,'+(on?'far,areas':'far:[],areas:[]')+'};';
s=sub(s,hook,hook+'\n      transform(code,id){if(!id.endsWith("/world/solver-regions.ts"))return null;'+
  'const anchor='+JSON.stringify(marker)+';assert.equal(code.split(anchor).length,2);return code.replace(anchor,'+
  JSON.stringify(probe)+'+anchor);},');
s=measure(s);
s=sub(s,'meter.step(performance.now()-t);','meter.step(performance.now()-t);after60();');
s=sub(s,'  report.guards={proof:',[
  '  tick(180,6);',
  '  const far60=globalThis.__bits60.far;',
  '  if(far60.length){',
  '    const R=(await v.ssrLoadModule(es)).default;',
  '    const c=w.colliders.get(far60[0]);',
  '    const found=w.castRay(new R.Ray(c.translation(),{x:0,y:1,z:0}),1,true,undefined,undefined,undefined,undefined,q=>q===c);',
  '    assert(found&&found.collider===c&&found.timeOfImpact===0);report.farRay=true;',
  '  }',
  '  report.guards={proof:'
].join('\n'));
const result=host.run(s);
assert.equal(result.source,view(env,overlay));assert.equal(result.raw60.length,13);
assert(!result.firstFallback&&result.ticks===279&&result.samples.every(x=>x.health===100&&!x.bypass));
assert.equal(!!result.farRay,on);
const summary={variant,source:result.source,steps:result.ticks,trace:result.path.trace,
  sameRemoteHandle:result.farRay??null,samples:result.raw60};
save(join(out,'actual.json'),summary);
console.log(JSON.stringify({variant,steps:result.ticks,checks:result.raw60.reduce((a,r)=>a+r.checks,0),r24:result.raw60[2]}));
