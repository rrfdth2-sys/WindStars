// Actual R8 modules and resources. Headless Node adapter for disk, UI, storage and canvas only.
// No WebGL, camera captures, browser input, audio, original save, or user pack is simulated.
import {readFileSync as read} from "node:fs";
import {resolve,join,dirname,sep} from "node:path";
import {createRequire} from "node:module";
import assert from "node:assert/strict";
import {createServer} from "vite";
import * as T from "three";
import {verify,pins,buildEnv} from "./pins.mjs";
const require=createRequire(import.meta.url);
const {createCanvas,loadImage,Path2D}=require("@napi-rs/canvas");
class UI extends EventTarget{
 style={setProperty(){},removeProperty(){}}
 dataset={};classList={add(){},remove(){},toggle(){},contains(){return false}}
 hidden=false;disabled=false;children=[];byKey=new Map();width=512;height=512
 querySelector(k){if(!this.byKey.has(k)){const child=new UI();child.parent=this;this.byKey.set(k,child)}return this.byKey.get(k)}
 querySelectorAll(){return []}
 insertAdjacentHTML(){} add(){} setAttribute(){} removeAttribute(key){if(key==='id')delete this.id} remove(){} focus(){} blur(){}
 append(...c){this.children.push(...c)} appendChild(o){this.append(o);return o}
 before(...c){this.parent?.append(...c)}after(...c){this.parent?.append(...c)} prepend(...c){this.children.unshift(...c)}
 replaceChildren(...c){this.children=[...c]}
 click(){if(!this.disabled)this.onclick?.({target:this,preventDefault(){},stopPropagation(){}})}
 getContext(){this.surface??=createCanvas(this.width,this.height);return this.surface.getContext('2d')}
}
class Memory{
  data=new Map();get length(){return this.data.size;}key(i){return [...this.data.keys()][i]??null;}
  getItem(k){return this.data.get(k)??null;} setItem(k,v){this.data.set(k,String(v));} removeItem(k){this.data.delete(k);} clear(){this.data.clear();}
}
const flags={
  WS_M02_UNIFIED:"1",WS_M02_WORLD:"1",WS_M02_DUAL:"1",WS_M02_THROUGH:"1",WS_U01_JOINT:"1",WS_U01_G:"1",
  WS_U01_REGIONAL:"1",WS_U01_NORTH:"1",WS_U01_SIGHT:"1",WS_U01_V2_COPY:"1",WS_U01_G_MANUAL_LIFT:"1",
  WS_U01_G_S43:"1",WS_U01_RETURN_MOUTH_PILOT:"lap",WS_U01_RETURN_COLD:pins.cold,WS_M02_SHAFT_PIN:pins.shaft,
  WS_M02_JADE_RETURN:"1",WS_M02_UPLAND:"1",
  ...Object.fromEntries(Object.entries(buildEnv).map(([k,v])=>[k.replace(/^VITE_/,"").replace(/_OPTIN$/,""),v]))
};
function browserAdapter(web){
  const fetchBlob=globalThis.fetch;
  globalThis.ProgressEvent??=class extends Event {constructor(type,data){super(type);Object.assign(this,data);}};
  globalThis.location=new URL("https://appassets.androidplatform.net/index.html");
  globalThis.document=Object.assign(new UI(),{body:new UI(),createElement:()=>new UI(),getElementById(k){return this.querySelector(k);}});
  globalThis.matchMedia=()=>({matches:false});globalThis.window=new EventTarget();globalThis.self=globalThis;globalThis.Path2D=Path2D;
  globalThis.localStorage=new Memory();globalThis.sessionStorage=new Memory();
  globalThis.createImageBitmap=async b=>loadImage(Buffer.from(await b.arrayBuffer()));
  globalThis.fetch=async input=>{
    const u=new URL(input.url??String(input),location.href);
    if(u.protocol==="blob:")return fetchBlob(input);
    assert.equal(u.origin,location.origin);assert(!u.search&&!u.hash);
    const path=resolve(web,"."+u.pathname);assert(path.startsWith(web+sep));
    const buf=read(path);
    return new Response(buf,{headers:{"content-length":String(buf.length)}});
  };
}
export async function withHost(recovery,atlas,run,mode="scene",seed){
  const base=verify(recovery,atlas),{web,disk,flora}=base;browserAdapter(web);
  process.env.NODE_ENV="production";
  const rapier=join(dirname(require.resolve("@dimforge/rapier3d-compat")),"rapier.es.js");
  const vite=await createServer({root:process.cwd(),cacheDir:resolve(".m04-a-cache"),configFile:false,mode:"production",logLevel:"error",
    resolve:{alias:{"@dimforge/rapier3d-compat":rapier}},
    plugins:[{name:"m04-a-read-only-host",enforce:"pre",resolveId(name,src){
      if(!src?.endsWith("/cartography/active.ts"))return null;
      return name==="./districts.json"?disk:name==="./surface-flora-compiled.json"?flora:null;
    }}],server:{middlewareMode:true,watch:null,hmr:false},optimizeDeps:{noDiscovery:true,include:[]},
    define:{__WS_PRIVATE_CREEK__:"true",__WS_PRIVATE_FACADES__:"true",
      ...Object.fromEntries(Object.entries(flags).map(([k,v])=>["import.meta.env.VITE_"+k,JSON.stringify(v)]))}
  });
  let phys;
  try {
    const mod=name=>vite.ssrLoadModule("/src/"+name+".ts"),studio=name=>vite.ssrLoadModule("/studio/forge/"+name+".ts");
    const rail=await mod("cartography/m02-dual-entry");await rail.mountM02Landscape();
    const land=await mod("land"),active=await mod("cartography/active"),{waters}=await mod("cartography/water/map");
    assert.equal(active.districts.length,3);assert.equal(land.sites[0][0],"风语草原");
    const context={...base,mod,studio,land,active,waters,T};
    if(mode==="field")return await run(context);
    const R=(await vite.ssrLoadModule(rapier)).default,{Physics,initPhysics}=await mod("physics");
    await initPhysics();phys=new Physics();
    const scene=new T.Scene(),manager=new (await mod("assets")).Resources();
    const glb=async (name,full=false)=>{
      const bytes=read(join(web,name+".glb"));
      const model=await manager.gltf.parseAsync(bytes.buffer.slice(bytes.byteOffset,bytes.byteOffset+bytes.byteLength),"");return full?model:model.scene;
    };
    const house=await glb("pavilion"),far=await glb("pavilion-far"),collection=await glb("scenery");
    const sky=(await mod("sky")).atmosphere(scene);sky.quality(0);
    const terrain=land.terrain(scene);terrain(0);land.beginLandmarks();
    (await mod("peaks")).peaks(scene);
    const eco=(await mod("eco")).undergrowth(scene),nature=await mod("nature"),grass=nature.meadow(scene);
    (await mod("art")).monuments(scene);
    if(waters.ports.length)(await mod("cartography/water/bank-roots")).shieldBanks(scene,waters);
    const zone=(await mod("valley")).valley(scene,phys,house,far,collection);
    const saveModule=await mod("core/save"),tour=mode==="tour";
    if(tour&&seed)await seed(localStorage,saveModule);
    const copy=tour?(await mod("core/u01-v2-copy")).prepareV2Copy(localStorage,location.href):null;
    const book=copy?.book??new saveModule.SaveBook(new Memory());
    if(tour&&book.data.visits.includes("windstars.base.moon.open"))zone.unlock();
    // Keep the WorldCore → E09 → artsReady sequence synchronous, exactly as in boot().
    const baseModules={};for(const id of ['exploration/wayfinding', 'world/starCourt', 'world/scenery', 'world/bloom', 'water/falls', 'water/optics', 'water/expedition', 'water/reef'])baseModules[id]=await mod(id);
    const world=new (await mod("world/world")).WorldCore(scene,phys,house,collection,[],book.data,()=>{},()=>{});
    new baseModules["exploration/wayfinding"].CaveGuide(scene,world,phys);
    baseModules["world/starCourt"].starCourt(scene,phys);
    const lod=baseModules["world/scenery"].scenery(scene,phys,collection);
    baseModules["world/bloom"].bloom(scene);
    baseModules["water/falls"].falls(scene,phys,collection);
    baseModules["water/optics"].diveOptics(scene,sky);
    baseModules["water/expedition"].expedition(scene,phys,collection);
    const school=baseModules["water/reef"].reef(scene,phys,collection);
    await world.cavern.artsReady;
    (await mod("batch")).batch(scene);
    // Native run only creates material hooks. No GPU context or KTX2 transcoder here.
    (await mod("render")).paintWorld(scene,new T.Texture(),collection,0);
    const canvas=new UI(),game=new (await mod("game")).Adventure(scene,phys,zone,()=>{});
    game.courtSkills=true;
    const hero=new (await mod("character")).Character(scene,await glb("liora",true),sky.sun);
    const handle=await rail.openM02WorldRail({scene,phys,canvas,game,hero,save(){},clearFootInput(){if(tour)game.resetFootActions()},
      seatedPhysics:(p,t)=>phys.tickSeatedRail(p,t),releasePhysics:p=>phys.finishSeatedRail(p),uiAvailable:()=>tour,dryRail:()=>true,toast(){}});
    const forge=JSON.parse(canvas.dataset.m02RecoveredForge),shaft=JSON.parse(canvas.dataset.m02TideShaft);
    assert(!handle.busy()&&!handle.mounted()&&forge.routable===false&&forge.regions===10&&forge.endBuffers>=2);
    assert(shaft.noPublicRouting&&shaft.closedPort==="m02.ridge-link.run.end");
    (await studio("rustic-fronts")).registerCottageYardKit(scene,collection);
    await (await studio("settlement-trial")).mountSettlement(scene,phys,world,true,{lod,player:game.p});
    if(tour){
      game.localUse=()=>{
        if(handle.busy()||handle.board())return true;
        const use=world.interact(game.p); if(!use)return false;
        use.action();return true;
      };
      if(book.data.position){
        const q=world.restore(book.data.position);
        assert(q,"Stored position is no longer safe");
        game.warp(...q.toArray(),-book.data.position.yaw);
      }
      copy.confirm(true,[],world.locate(game.p,book.data.position?.yaw??0));
    }
    phys.stream(game.p);phys.world.updateSceneQueries();scene.updateMatrixWorld(true);
    (await mod("cartography/m02-forge-cold-cohort.local")).armColdForge(phys,canvas);
    return await run({...context,scene,phys,R,world,collection,canvas,game,hero,handle,school,lod,eco,grass,nature,terrain,forge,shaft,zone,book,copy});
  }finally{phys?.world.free();await vite.close();}
}
