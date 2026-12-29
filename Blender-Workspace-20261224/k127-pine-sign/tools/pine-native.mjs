// Locate only the original station in the loaded through service. The high line
// alone has a different western endpoint, which flips the painted sign.
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {fileURLToPath} from 'node:url';
import {resolve} from 'node:path';
import {T,V,hash,sha,pins,digest,lib,cart,forge,modules,original,file,checkedText,segment,visualFragment,save} from './pine-context.mjs';
const target='m02.silver-ridge.a';
const src='src/cartography/';
export function hostPlate(platforms,frame,lane){
 const ride=checkedText(src+'m02-world-ride.ts');
 assert(ride.includes('let platforms=[...i.platforms].sort((a,b)=>a.sM-b.sM),west=platforms[0]'));
 const west=platforms[0],chosen=platforms.find(p=>p.id===target);
 assert.equal(west.id,'m02.tide-ledge.b');assert.equal(chosen.title,'松岭南站');
 assert(west.sM<chosen.sM&&chosen.side===1);
 const offset=chosen.sM-chosen.localM;
 const hostLane={at:s=>lane.at(s-offset)};
 const {createCanvas,GlobalFonts}=lib('@napi-rs/canvas');
 // The host resolves system-ui in the browser. Supply a local CJK face in
 // this CPU canvas adapter. Keep the text, ink, type size and layout intact.
 const cjk=process.env.WS_CJK||'/usr/share/fonts/opentype/noto/NotoSansCJK-Bold.ttc';
 assert(GlobalFonts.registerFromPath(cjk,'WindPineCJK'));
 const root=new T.Group();
 const build=segment(ride,'  const model=new T.Group(),shellMaterial=', '  const chassisThicknessM=');
 const paint=segment(ride,'    // A real surface station remains legible','    phys.box(at.x,at.y+.60,at.z,.14,1.20,.14);').replace('system-ui,sans-serif','WindPineCJK');
 const doc={createElement:t=>{assert.equal(t,'canvas');return createCanvas(256,96);}};
 // Invoke just the original visual body. The original game's physics write
 // is outside this fragment. It is never copied or installed as decoration.
 visualFragment('const geom=new T.BoxGeometry();\n'+build+'\n'+paint,{root,railFrame:frame,west,p:chosen,lane:hostLane,document:doc});
 root.updateMatrixWorld(true);
 const sign=root.getObjectByName(chosen.id+'.station-sign');
 assert.equal(sign.children.length,3);
 const [post,board,pane]=sign.children;
 assert.deepEqual(post.scale.toArray(),[.12,1.2,.10]);
 assert.deepEqual(board.scale.toArray(),[1.16,.35,.07]);
 const f=frame(lane.at(chosen.localM)),pad=new V(...chosen.center);
 const delta=sign.position.clone().sub(pad);
 assert(Math.abs(delta.dot(f.f)-1.53)<.000001&&Math.abs(delta.dot(f.right)-.49)<.000001&&Math.abs(delta.y)<1e-6);
 assert(sign.quaternion.angleTo(f.q)<1e-5);
 const canvas=pane.material.map.image;
 assert.equal(canvas.width,256);assert.equal(canvas.height,96);
 assert(pane.position.z===-.036&&Math.abs(Math.abs(pane.rotation.y)-Math.PI)<1e-6);
 // Test ink in the label interior separately from its border.
 const pixels=canvas.getContext('2d').getImageData(13,17,230,62).data;
 let light=0;for(let i=0;i<pixels.length;i+=4)if(pixels[i]>200&&pixels[i+1]>185&&pixels[i+2]>140)light++;
 assert(light>120,'Missing sign lettering');
 const png=canvas.toBuffer('image/png');
 return {sign,board,post,pane,chosen,west,frame:f,pad,png,light,cjkSHA256:sha(cjk)};
}
export async function station(load,callback){
 const recipe=original('ridge-tide-link.recipe'),silver=original('silver-ridge.route'),tide=original('tide-ledge.route');
 const transfer=original('ridge-transfer.candidate'),manifest=original('ridge-tide.manifest');
 const works=original('silver-ridge.earthwork'),west=original('ridge-west.candidate'),link=original('ridge-link.candidate');
 const [ridge,lower]=manifest.regions;
 assert.equal(manifest.terrain,pins.terrain);
 assert.equal(ridge.routeSha256,pins.pinned['studio/examples/m02/silver-ridge.route.json']);
 assert.equal(ridge.worksSha256,pins.pinned['studio/examples/m02/silver-ridge.earthwork.json']);
 assert.equal(transfer.source.originalStop,target);assert.equal(transfer.source.terrain,pins.terrain);
 const {buildShaftLeads}=await forge(load,'m02-shaft-leads');
 const {registerShaftCorridor}=await cart(load,'m02-shaft-register');
 const {railFrame}=await cart(load,'rail-volume');
 const {buildTransferSite}=await forge(load,'m02-transfer-site');
 const {mountM02Earthwork,foundationEngine:R}=await cart(load,'m02-earthwork-mount');
 const {mountRailTrack}=await cart(load,'rail-fixed-track');
 const {mineLanternBatch}=await cart(load,'miner-lanterns');
 const {surveyRailRegion}=await cart(load,'rail-region');
 const pair=buildShaftLeads(lower.runs[0],ridge.runs[0],recipe);
 const pairFromNative=buildShaftLeads(tide.map.runs[0],silver.map.runs[0],recipe);
 assert.deepEqual(pair.map,pairFromNative.map);
 const corridor=await registerShaftCorridor({pair,tide:tide.map,upland:[silver.map,west.map,link.map]});
 let world;
 try{
   assert.equal(corridor.stations.length,6);assert.equal(corridor.index.links.length,3);
   assert.equal(corridor.index.scope,'world');assert(corridor.live());
   const topology=checkedText(src+'m02-unified-yard.local.ts').match(/const topology="([0-9a-f]{64})"/)[1];
   const donor=pair.map.runs.find(q=>q.id===transfer.source.mineLead);
   const yard=buildTransferSite(transfer,donor,topology);
   const originalSurvey=await surveyRailRegion(silver.map,'world');
   const lane=corridor.high.line.routes.main;
   const entry=checkedText(src+'m02-shaft-entry.ts');
   assert(entry.includes('const upperOrigin=corridor.upperStartM+pair.surface.lane.lengthM;')&&
     entry.includes('platforms:[oldLow.at(-1)!,...upStops]')&&entry.includes('donor=ridge.lane')&&
     entry.includes('ridge=lay(corridor.high.line.routes.main,'));
   // Use native service berths to rederive upper station order. Match the
   // exact placement in the world mount, including the lower station.
   const upperOrigin=corridor.upperStartM+pair.surface.lane.lengthM;
   const mapped=silver.construction.stops.map(s=>({id:s.id,title:s.title,localM:s.sM,sM:upperOrigin+s.sM,
     side:s.platform.side,center:s.platform.center}));
   const low=tide.construction.stops.at(-1);
   const live=[{id:low.id,sM:pair.lowerSource.lengthM-low.sM},
      ...corridor.high.berths.map(b=>({...b,localM:b.sM,sM:upperOrigin+b.sM,...mapped.find(p=>p.id===b.id)}))].sort((a,b)=>a.sM-b.sM);
   assert.equal(live.length,5);
   const berth=corridor.high.berths.find(b=>b.id===target);
   assert.equal(berth.sM,mapped[0].localM);assert.equal(berth.title,mapped[0].title);
   const plate=hostPlate(live,railFrame,lane),{sign,frame:f,pad}=plate;
   const checkFrame=railFrame(originalSurvey.runs[0].at(berth.sM));
   assert(f.p.distanceTo(checkFrame.p)<1e-6&&f.f.distanceTo(checkFrame.f)<1e-6&&f.u.y>.9999999);
   assert(Math.abs(pad.clone().sub(f.p).dot(f.right)-2.02)<.0001);
   await R.init();world=new R.World({x:0,y:-9.81,z:0});
   const scene=new T.Scene();
   const mount=mountM02Earthwork(scene,{world},works.strips,mapped);
   scene.updateMatrixWorld(true);
   const deck=scene.getObjectByName(target+'.deck.top'),skirt=scene.getObjectByName(target+'.deck.founded');
   const approach=scene.getObjectByName(target+'.apron.top');
   assert(deck?.isMesh&&skirt?.isMesh&&approach?.isMesh);
   const down=new V(0,-1,0),foot=mount.floors.get(target);
   assert.equal(foot.size,1);
   let maxDelta=0,postSamples=0;
   for(const x of [-.06,0,.06])for(const z of [-.05,0,.05]){
     const p=new V(x,0,z).applyMatrix4(sign.matrixWorld);
     const o=p.clone().add(new V(0,.3,0));
     const a=new T.Raycaster(o,down,0,.44).intersectObject(deck,false)[0];
     const b=world.castRayAndGetNormal(new R.Ray(o,down),.44,true,undefined,undefined,undefined,undefined,c=>foot.has(c));
     assert(a&&b&&b.normal.y>.99,'The stock post must sit on its own deck');
     maxDelta=Math.max(maxDelta,Math.abs(a.distance-.30),Math.abs(b.timeOfImpact-.30));postSamples++;
   }
   assert(maxDelta<.0002,'Suspended base');
   const parts=[];
   mountRailTrack({schema:'windstars.rail.gameplay.v1',id:'m02.ridge-running',gaugeM:1.06,maxGrade:.16,
       routes:{main:lane,siding:lane},switchM:lane.lengthM,homeM:0},[],()=>false,true,null,
     p=>{if(['steel','tie'].includes(p.kind)&&p.position.distanceTo(pad)<4.9)parts.push(p);},new T.Group());
   assert(parts.some(p=>p.kind==='steel')&&parts.some(p=>p.kind==='tie'));
   const sockets=world.colliders.len();
   const evidence={base:pins.four,station:target,corridorStops:corridor.stations.length,liveStops:live.length,
     fixedLinks:corridor.index.links.length,westernStop:live[0].id,profileSource:'original M02 loaded through service',
     placementFromStockSign:true,hostAxes:'1 m, +Y up, north -Z',nativeShaftMapSHA256:digest(pair.map),
     nativeTransferMapSHA256:digest(yard.map),nativeStationSHA256:digest(plate.chosen),
     originalStripSHA256:digest(works.strips.filter(s=>s.stopId===target)),originalSignInkSHA256:hash(plate.png),canvasFontSHA256:plate.cjkSHA256,
     poseSHA256:digest(sign.matrixWorld.elements),nativeDeckTriangles:deck.geometry.index.count/3,
     stockPostSamples:postSamples,maxSupportErrorM:+maxDelta.toFixed(9),referenceRailParts:parts.length,
     unchangedColliders:sockets,terrain:pins.terrain};
   const result=await callback({plate,sign,deck,skirt,approach,parts,world,scene,works,silver,lane,pair,yard,
      transfer,manifest,corridor,mineLanternBatch,railFrame,evidence,recipe});
   assert.equal(world.colliders.len(),sockets);assert(corridor.live());
   return result;
 }finally{
   if(world)world.free();
   const old=await corridor.rollback();
   assert.equal(old.fingerprint,corridor.prior.fingerprint);
 }
}
if(resolve(process.argv[1])===fileURLToPath(import.meta.url)){
 const state=await modules(load=>station(load,({plate,sign,evidence,yard})=>{
   save('station-label.png',plate.png);
   console.log('Reference and deck',plate.chosen.title,sign.position.toArray(),evidence.maxSupportErrorM);
   console.log('Yard spacing',sign.position.distanceTo(new V(...yard.deck.center)),evidence.referenceRailParts);
   return evidence;
 }));
 save('source-check.json',{...state,nativeRegistryRolledBack:true});
 console.log('NATIVE PASS',state.nativeStationSHA256,state.poseSHA256);
}
