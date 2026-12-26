// Extend the diagnostic stack depth, ending immediately after the recall window.
// The only destructive probes run after the final measured step in this disposable world.
import assert from 'node:assert/strict';
import {adapt as adaptQueries,start as startQueries} from './audit-queries.mjs';
export function adapt(code,arm){
 let s=adaptQueries(code,arm,'oracle');
 const src=new URL('audit-queries.mjs',import.meta.url).href;
 assert.equal(s.split(src).length,2);s=s.replace(src,import.meta.url);
 const i=s.indexOf("        stepUntil('empty call'"),j=s.indexOf("      }\n    }\n  }\n  tap76.finish()",i);
 assert(i>0&&j>i);
 return s.slice(0,i)+`
        tick(659,6);
        assert.equal(report.ticks,1346);
        assert.equal(q().phase,'calling');assert(q().v>0&&q().deck&&!q().door);
        report.end72={legacy:keysOK(),phase:q().phase,at:q().tick,tests:tap76.limits()};
        assert.equal(report.end72.legacy,8);
`+s.slice(j);
}
export function start(report,arm,lane){
 const live=startQueries(report,arm,lane),d=report.inspect76;
 d.forcing={};d.rows=[];let rig,canvas,where;
 const prior=live.demand;
 live.demand=function(c,name){
   prior(c,name);
   const step=report.ticks+1;if(step<717||step>1346)return;
   const depth=Error.stackTraceLimit;
   try{
     Error.stackTraceLimit=32;
     const src=new Error().stack.split('\n').filter(x=>x.includes('/src/')&&!x.includes('world/local-index.ts')&&!x.includes('world/sealed-cells.ts'))
       .map(x=>x.split(' at ')[1].replace(/[^ (]*\/src\//g,'')).slice(0,4);
     const owner=rig.physical.get(c.handle)?.id.split('.').slice(-4).join('.');
     assert(owner&&src.length);
     const key=[owner,where||'later',name,...src].join(' | ');
     d.forcing[key]=(d.forcing[key]??0)+1;
     d.rows.push([step,key]);
   }finally{Error.stackTraceLimit=depth}
 };
 const reg=live.register,attach=live.attach,begin=live.begin,end=live.end;
 live.register=r=>{reg(r);rig=r};live.attach=(p,c)=>{attach(p,c);canvas=c};
 live.begin=(id,ok)=>{where=id;begin(id,ok)};live.end=(...a)=>{where=null;end(...a)};
 live.limits=()=>{
   assert.equal(d.rows.length,630);assert.equal(new Set(d.rows.map(x=>x[0])).size,630);
   if(arm==='A')return [];
   const {world,travel,stock,occupied,R}=rig;
   assert.equal(stock()?.length,3);const c=travel.passenger.c[0],h=c.halfExtents(),out=[];
   const test=(name,write)=>{
     write();world.updateSceneQueries();const state=canvas.__p0SealedRead();
     assert.equal(stock(),undefined);assert.equal(state.active,7784);assert(state.fallback);
     for(const id of ['west','east'])assert.deepEqual(occupied(id,stock()).map(c=>c.handle),occupied(id).map(c=>c.handle));
     out.push({name,active:state.active,fallback:state.fallback,buffers:state.buffers,original:true});
   };
   test('changed-width',()=>c.setHalfExtents({...h,z:h.z+.03}));
   test('unknown-shape',()=>c.setShape(new R.Ball(.37)));
   c.setShape(new R.Cuboid(h.x,h.y,h.z));
   test('disabled',()=>c.setEnabled(false));c.setEnabled(true);
   test('sensor',()=>c.setSensor(true));
   return out;
 };
 return live;
}
