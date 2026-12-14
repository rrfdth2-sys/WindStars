import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {createRequire} from 'node:module';
import {resolve} from 'node:path';
const [overlayFile,bindingFile,forgeDir]=process.argv.slice(2);
assert.ok(overlayFile&&bindingFile&&forgeDir,'usage: node check_forge_binding.mjs overlay.json binding.json forge-checkout');
const read=(p)=>JSON.parse(readFileSync(p,'utf8'));
const o=read(overlayFile),b=read(bindingFile), g=b.geometry;
assert.equal(b.exportable,false);
assert.equal(b.production,false);
assert.equal(b.status,'HOLD_NATIVE_FORGE');
assert.ok(Object.values(b.bindings).every(s=>s.forgeKind===null));
assert.deepEqual(g,{foundationOrigin:[0,0,0],forward:[0,0,1],railheadOffset:[0,.18,0],laneCenters:[-.53,.53],railHalfWidth:.03});
const pose=(s,d)=>({foundation:[0,0,s],railhead:[0,.18,s],outward:[0,0,d]});
const pieces=o.labA.baseRail.map(([start,end],i)=>({id:b.naming.pieceIds[i],enter:pose(start,-1),exit:pose(end,1)}));
assert.equal(new Set(pieces.map(p=>p.id)).size,5);
assert.equal(pieces[0].enter.foundation[2],0);
assert.equal(pieces.at(-1).exit.foundation[2],40);
for(let i=1;i<pieces.length;i++){
 assert.deepEqual(pieces[i-1].exit.railhead,pieces[i].enter.railhead);
 assert.equal(pieces[i-1].exit.outward[2],-pieces[i].enter.outward[2]);
}
const base=resolve(forgeDir);process.chdir(base);
const req=createRequire(resolve(base,'package.json'));
const {createServer}=await import(req.resolve('vite'));
const server=await createServer({configFile:false,appType:'custom',logLevel:'error',server:{middlewareMode:true,hmr:false,watch:null},optimizeDeps:{noDiscovery:true,include:[]}});
try{
 const {routes}=await server.ssrLoadModule('/studio/forge/spec.ts');
 const {parseProject}=await server.ssrLoadModule('/studio/forge/validate.ts');
 const project=read('studio/examples/jade-valley.json');
 assert.equal(parseProject(project).schema,2);
 assert.throws(()=>{const p=structuredClone(project);p.areas[0].ways[0].kind='rail';parseProject(p);},/未知道路/);
 assert.ok(!Object.hasOwn(routes,'rail'));
 console.log(JSON.stringify({nativeReference:'existing parseProject',nativeBase:'PASS',nativeRail:'REJECTED 未知道路',pieces,scope:'offline authoring only',nativePlacement:'HOLD',physics:'NOT RUN'}));
}finally{await server.close();}
