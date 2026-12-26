// Diagnostic transforms only. The timed game uses no diagnostic source hooks.
import assert from 'node:assert/strict';
import {createHash} from 'node:crypto';
const sub=(s,a,b)=>{assert.equal(s.split(a).length,2,a);return s.replace(a,()=>b)};
export function adapt(code,arm,lane){
 const edit=(a,b)=>code=sub(code,a,b);
 edit('const flags = {','const tap76=globalThis.__tap76=(await import('+JSON.stringify(import.meta.url)+')).start(report,'+JSON.stringify(arm)+','+JSON.stringify(lane)+');\nconst flags = {');
 edit("      name: 'pinned-r8-world',","      name: 'pinned-r8-world',\n      transform(s,id){return tap76.patch(s,id)},");
 edit('  meter.arm();','  meter.arm();tap76.attach(phys,canvas);');
 edit('  report.state67=','  tap76.finish();report.state67=');
 return code;
}
export function start(report,arm,lane){
 const d=report.inspect76={arm,lane,counts:{},queries:{},roster:[],samples:{}};
 const tick=()=>report.ticks+1, selected=()=>tick()>=687&&tick()<=1382;
 let physical,travel,phys,canvas;
 function label(c){
   return c===phys.capsule?'player':physical?.get(c.handle)?.id.split('.').slice(-4).join('.')??('other/'+c.parent()?.bodyType()+'/'+c.shapeType());
 }
 const sample=()=>d.samples[tick()]??={changed:[],demand:[],points:[]};
 const seen=()=>[708,800,965,1090,1200,1352].includes(tick());
 const add=(k,n=1)=>d.counts[k]=(d.counts[k]??0)+n;
 function patch(s,id){
   if(id.endsWith('/world/local-index.ts')){
     s=sub(s,'if(++changes>256)return false;', 'globalThis.__tap76.change(c,old,j,p,q);if(++changes>256)return false;');
     s=sub(s,'        return false;\n      }\n      return true;\n    }))return;', '        globalThis.__tap76.demand(c,name);return false;\n      }\n      return true;\n    }))return;');
     return s;
   }
   if(id.endsWith('/cartography/m02-transfer-native-fixture.ts')){
     s=sub(s,' const occupied=(id:Key)=>{',' globalThis.__tap76.register(physical,travel);\n const occupied=(id:Key)=>{');
     s=sub(s,'     points[id]!.update(h,','     globalThis.__tap76.observe(id,blocks,points[id]!.stage,world);points[id]!.update(h,');
     return s;
   }
 }
 function attach(p,c){phys=p;canvas=c;}
 return {patch,attach,register(map,owner){physical=map;travel=owner},
   change(c,old,j,p,q){
    if(!selected())return;
    const k=label(c);add('change/'+k);
    if(seen())sample().changed.push({id:k,mm:+(1000*Math.hypot(old[j]-p.x,old[j+1]-p.y,old[j+2]-p.z)).toFixed(4),rotation:old[j+3]!==q.x||old[j+4]!==q.y||old[j+5]!==q.z||old[j+6]!==q.w});
   },
   demand(c,name){
     if(!selected())return;
     const stack=new Error().stack.split('\n').filter(x=>x.includes('/src/')).map(x=>x.split(' at ')[1].replace(/[^ (]*\/src\//g,'')).slice(2,7);
     const id=label(c);add('demand/'+id+'/'+name+'/'+stack.slice(0,3).join(' '));
     if(seen())sample().demand.push({id,name,stack});
   },
   observe(id,blocks,stage,w){
     if(!selected())return;
     if(!d.roster.length){
       d.topology={map:physical.size,total:w.colliders.len(),bodies:w.bodies.len(),actors:[travel.mine.c.length,travel.passenger.c.length]};
       for(const [h,m] of physical)if(m.group==='vehicle'){
        const c=w.colliders.get(h),b=c.parent();d.roster.push({id:label(c),shape:c.shapeType(),type:b.bodyType(),parts:b.numColliders(),sensor:c.isSensor(),enabled:c.isEnabled()&&b.isEnabled()});
       }
       console.error('roster76',d.roster,d.topology);
     }
     add('prepare/'+id+'/'+stage+'/'+blocks.map(label).join('+'));
     if(seen()){sample().points.push({id,blocks:blocks.map(label),stage});if(id==='east')console.error('POINT76',tick(),JSON.stringify(sample()))}
   },
   finish(){console.error('summary76',JSON.stringify(d.counts))}
 };
}
