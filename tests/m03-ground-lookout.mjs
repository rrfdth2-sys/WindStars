import assert from 'node:assert/strict';
import {createServer} from 'vite';
const vite=await createServer({configFile:false,appType:'custom',logLevel:'error',server:{middlewareMode:true,watch:null,hmr:false}});
try{
 const {planGroundLookout}=await vite.ssrLoadModule('/studio/forge/m03-ground-lookout.ts');
 const point=[12,-26,-9],calls=[];
 const good=(x,z)=>{calls.push([x,z]);return {y:-26,wet:false,clearM:2.30};};
 const layout=planGroundLookout(point,good);
 assert.equal(calls.length,81);
 assert.equal(layout.length,7);
 const [stone,deck]=layout;const top=(p)=>p.center[1]+p.size[1]/2,bottom=(p)=>p.center[1]-p.size[1]/2;
 assert(bottom(stone)<point[1]&&top(stone)>=bottom(deck));
 assert(top(deck)-point[1]<.10);
 assert(layout.slice(2).every(p=>p.center[2]<point[2]-.50));
 assert(layout.filter(p=>p.kind==='post').every(p=>bottom(p)<=top(deck)));
 for(const bad of [null,{y:-26,wet:true,clearM:2.30},{y:-26,wet:false,clearM:1.80},{y:-26.10,wet:false,clearM:2.30},{y:NaN,wet:false,clearM:2.30}]){
   assert.throws(()=>planGroundLookout(point,(x,z)=>x===12&&z===-8?bad:good(x,z)),/continuous, dry, accessible bearing floor/);
 }
 console.log(JSON.stringify({status:'PASS',scope:'portable lookout plan; floor/entry/clearance and rejection contracts',checks:8}));
}finally{await vite.close();}
