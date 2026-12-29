// Read-only adapter to the existing Four wall builder and original Forge.
import {createRequire} from 'node:module';
import {readFileSync,writeFileSync,existsSync} from 'node:fs';
import {join,resolve} from 'node:path';
import {pathToFileURL} from 'node:url';
import {createHash} from 'node:crypto';
import assert from 'node:assert/strict';
export const four=resolve(process.env.WS_FOUR),field=resolve(process.env.WS_FIELD);
export const host=resolve(process.env.WS_STUDIO),web=resolve(process.env.WS_WEB),job=resolve(process.env.WS_JOB);
export const lib=createRequire(join(four,'package.json'));
export const T=await import(pathToFileURL(join(four,'node_modules/three/build/three.module.js')));
export const hash=data=>createHash('sha256').update(data).digest('hex');
export const read=p=>JSON.parse(readFileSync(p,'utf8')),sha=p=>hash(readFileSync(p));
export const digest=obj=>hash(JSON.stringify(obj));
export const raw=read(join(four,'studio/examples/m04b-lamina.json'));
export const recipe=raw.sites.find(x=>x.prefix==='copper-slit');
assert.equal(recipe.template,'mine_corridor');
assert.equal(sha(field),'5f8dda3f718691496ee73b17378a9d4e8ba35e2ba39e227682b01fe52da21fd4');
export function save(path,data){
 const bytes=Buffer.isBuffer(data)||typeof data==='string'?data:JSON.stringify(data,null,2)+'\n';
 if(existsSync(path))assert.equal(sha(path),hash(bytes),'output differs, choose a fresh job');
 else writeFileSync(path,bytes,{flag:'wx',mode:0o600});
}
const {createServer}=await import(pathToFileURL(lib.resolve('vite')));
export const config="export default {root:process.env.WS_FOUR,cacheDir:process.cwd()+'/.vite',envFile:false,publicDir:false,server:{ws:false},resolve:{alias:{'@dimforge/rapier3d-compat':process.env.WS_FOUR+'/node_modules/@dimforge/rapier3d-compat/rapier.es.js'}},define:{__WS_PRIVATE_CREEK__:'false',__WS_PRIVATE_FACADES__:'false'}};\n";
export async function withHost(root,fn){
 const server=await createServer({root,configFile:false,envFile:false,publicDir:false,cacheDir:join(job,root===four?'vite-four':'vite-studio'),
   appType:'custom',logLevel:'error',server:{middlewareMode:true,ws:false,hmr:false,watch:null},
   optimizeDeps:{noDiscovery:true,include:[]},resolve:{alias:{'@dimforge/rapier3d-compat':join(root,'node_modules/@dimforge/rapier3d-compat/rapier.es.js')}},
   define:{__WS_PRIVATE_CREEK__:'false',__WS_PRIVATE_FACADES__:'false'}});
 try{return await fn(path=>server.ssrLoadModule(path));}finally{await server.close();}
}

export async function withRock(fn){
 const districts=read(field), study=districts.find(d=>d.id===raw.district);
 assert(study.caveStudy.preserveLegacy&&study.caveStudy.seed===281191);
 const {createCanvas}=lib('@napi-rs/canvas');
 assert(!globalThis.location&&!globalThis.sessionStorage&&!globalThis.document);
 const frame=JSON.stringify({districts,id:study.id,start:study.start});
 globalThis.document={createElement:k=>{assert.equal(k,'canvas');return createCanvas(64,64);}};
 globalThis.location=new URL('http://127.0.0.1/?studio=2');
 globalThis.sessionStorage={getItem:k=>k==='windstars.studio.trial.2'?frame:null};
 try{
  return await withHost(four,async load=>{
   const {trial,studies}=await load('/src/cartography/active.ts');
   assert(trial&&studies.length===1&&digest(studies[0])===digest(study));
   const {initPhysics,Physics}=await load('/src/physics.ts');
   const {excavation}=await load('/src/cartography/excavation.ts');
   const {makeRelief,surveyWall}=await load('/src/cartography/m04b-lamina.local.ts');
   const {fitMine}=await load('/src/cartography/mine-kit.ts');
   const {compileRelief}=await load('/studio/forge/m04b-relief.ts');
   await initPhysics();
   const phys=new Physics(),scene=new T.Scene();
   try{
    const {atmosphere}=await load('/src/sky.ts');
    atmosphere(scene);
    assert(scene.getObjectByName('s4/lake-and-river'));
    excavation(scene,phys);
    scene.updateMatrixWorld(true);
    const shell=scene.getObjectByName('network/geology');
    assert(shell?.isMesh&&shell.geometry.index);
    const tris=shell.geometry.index.count/3;
    const oldColliders=phys.world.colliders.len(), oldLights=scene.getObjectsByProperty('isLight',true).length;
    const result=await fn({load,scene,study,districts,compileRelief,fitMine,shell,makeRelief,surveyWall,tris});
    assert.equal(phys.world.colliders.len(),oldColliders);
    assert.equal(scene.getObjectsByProperty('isLight',true).length,oldLights);
    assert.equal(digest(read(field)),digest(districts));
    return result;
   }finally{phys.world.free();}
  });
 }finally{delete globalThis.document;delete globalThis.location;delete globalThis.sessionStorage;}
}
