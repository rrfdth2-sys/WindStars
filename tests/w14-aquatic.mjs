// Original S4 sampler and actual Three uniforms. Unit/integration seam only;
// real WebGL, movement and visibility are a separate replay.
import assert from "node:assert/strict";
import * as T from "three";
import { createServer } from "vite";
const server = await createServer({
 appType: "custom", logLevel: "error",
 server: { middlewareMode: true, hmr: false, watch: null },
 optimizeDeps: { noDiscovery: true, include: [] },
});
try {
const loadForge=q=>server.ssrLoadModule(q);
const { waters }=await loadForge("/src/cartography/water/map.ts");
const { aquaticLook,lakeStencil }=await loadForge("/src/water/presentation-look.ts");
const { aquaticPreset,moonPresentation,presentationBudgets }=await loadForge("/src/water/presentation-profile.ts");
const { diveOptics }=await loadForge("/src/water/optics.ts");
const { waterReview }=await loadForge("/studio/forge/water-review.ts");
const report=waterReview(waters.plan).aquaticPresentation, keys=[
 "ClearAlpineLake","EmeraldForestBasin","TwilightDeepTrench","TurbidRiverineChannel",
];
assert.deepEqual(Object.keys(report.presets),keys);
assert.deepEqual(report.trialBindings,[{body:"moon-lake",layer:"L0",preset:keys[0]}]);
assert.equal(report.schema,"windstars.forge.aquatic-presentation/1");
assert.equal(aquaticPreset("__proto__"),null);
assert.equal(aquaticPreset("missing"),null);
for(const id of keys){
 const v=aquaticPreset(id);
 assert(v.caustics.intensity>0 && v.caustics.max_effective_depth_m>0 &&
   v.depth_lighting.absorption_coeff>0 && v.visibility_and_particles.visibility_range_m>0);
}
const look=aquaticLook(waters), mask=look.stencil;
assert.equal(mask.mask.length,65536);
assert(mask.owned>0&&mask.owned<mask.mask.length);
const [x,z,dx,dz]=mask.bounds;
let sampled=0;
for(let i=0;i<mask.mask.length;i++){
 if(!mask.mask[i])continue;
 const c=waters.surface(x+dx*(i%mask.size+.5)/mask.size,z+dz*(Math.floor(i/mask.size)+.5)/mask.size,0);
 assert(c.body===mask.lake&&c.surfaceY===mask.y&&c.depth>.08);
 sampled++;
}
assert.equal(sampled,mask.owned);
assert.equal(lakeStencil({plan:{bodies:[{...mask.lake,layer:"L-1"}]},surface:waters.surface}),null);
assert.equal(lakeStencil({plan:{bodies:[{...mask.lake}]},surface:()=>null}),null);
assert.equal(moonPresentation({...mask.lake,kind:"river"}),null);
assert.equal(look.accepts({...mask.lake}),false,"layer identity from field, not fake identical ID");
const scene=new T.Scene(), sky={sun:new T.DirectionalLight(),ambient:new T.HemisphereLight()};
scene.fog=new T.FogExp2(0x889aaa,.006);
const fog0=scene.fog.color.clone(),cam=new T.PerspectiveCamera();
const optics=diveOptics(scene,sky,look),dust=scene.getObjectByName("s4/silt"),rays=scene.getObjectByName("s4/shafts");
assert.equal(scene.children.length,2,"no new light, particles or mesh");
const checks=[];
for(let q=0;q<4;q++){
 scene.fog.color.copy(fog0);scene.fog.density=.006;sky.sun.intensity=1;
 cam.position.set(12,-2,52);optics.update(cam,q,8,1);
 const b=presentationBudgets[q];
 assert.equal(optics.stats.body,"moon-lake");
 assert.equal(optics.stats.submerged,1);
 assert.equal(dust.geometry.drawRange.count,b.particles);
 assert(optics.stats.beams<=b.shafts && optics.stats.beams<=12);
 assert.equal(look.uniforms.w14Dual.value,b.interference);
 checks.push({...optics.stats,quality:q,daylight:sky.sun.intensity});
}
cam.position.set(12,.7,53);optics.update(cam,0,9,1);
assert(!dust.visible&&!rays.visible&&optics.stats.submerged===0);
scene.fog.color.copy(fog0);scene.fog.density=.006;sky.sun.intensity=1;
cam.position.set(176,-.45,-7.682);optics.update(cam,0,10,1);
assert.equal(optics.stats.body,"ravine");
assert.equal(optics.stats.particles,52,"old river fallback has not inherited the lake profile");
console.log(JSON.stringify({state:"PASS L1",keys,sampled,stencilGPUBytes:mask.mask.byteLength,
 scope:"visible props only, production game and Android separate",checks}));
} finally { await server.close(); }
