// Read-only alignment. No mounted points, native grants or train inputs.
import {readFileSync as read} from 'node:fs';
import {resolve} from 'node:path';
import {build} from 'esbuild';
import {createRequire} from 'node:module';
import assert from 'node:assert/strict';
import {m,V,root,pin,owner,bank} from './m03-jade-link-host.local.mjs';

export async function measureTrack(){
  const bundle=await build({entryPoints:['studio/forge/m02-intertie-alignment.ts'],format:'cjs',platform:'node',
    packages:'external',target:'node24',bundle:true,write:false,logLevel:'silent',
    define:{__WS_PRIVATE_CREEK__:'true',__WS_PRIVATE_FACADES__:'true','import.meta.env':'{}'}});
  const mod={exports:{}};
  new Function('module','exports','require',bundle.outputFiles[0].text)(mod,mod.exports,createRequire(import.meta.url));
  const plan=JSON.parse(read('studio/examples/m02/jade-mirror-intertie.candidate.json'));
  const mirror=JSON.parse(read('studio/examples/m02/mirror-lake.route.json')).map;
  const west=await m.compileJadeReturn();
  const ring=JSON.parse(read(resolve(root,'return.json')));
  assert.equal(plan.sources.ring,pin['return.json']);assert.equal(ring.routeGrant,false);
  const slices=ring.sections.map(({id,edges})=>({owner:id,run:{edges}}));
  const {spec,measuredRoute:line}=mod.exports.compileIntertieAlignment(plan,mirror,west.extension,slices,plan.end.sectionId);
  const s=spec.stops.find(p=>p.id===bank.id).sM;
  assert.equal(spec.id,owner);assert.deepEqual(line.at(s).position.map(n=>+n.toFixed(4)),[141.03,8.62,203.62]);
  const profile=m.MINE_CART_PROFILE,half=profile.halfSweepM;
  // An enclosing 3D radius also covers bank, grade, roof height and end corners.
  const radius=Math.hypot(profile.halfLongM,half,profile.topSweepAboveRailM+profile.railHeadAboveFrameM);
  const lines=[line,west.service.line.routes.main],samples=[];
  const counts=lines.map((route,i)=>{
    const n=Math.ceil(route.lengthM/.1);
    for(let j=0;j<=n;j++){
      const at=j*route.lengthM/n,[x,y,z]=route.at(at).position;
      samples.push({x,y,z,i,at});
    }
    return n+1;
  });
  const info={owner,s,metres:lines.map(q=>q.lengthM),counts,halfSweepM:half,radiusM:radius,
    marginM:.1,scope:'intertie and Jade west/south centerlines, static survey only'};
  return {info,nearest(p){
    let best=Infinity,contact;
    for(const q of samples){
      const d=(p.x-q.x)**2+(p.z-q.z)**2;
      if(d<best){best=d;contact=q}
    }
    const dist=Math.sqrt(best);
    return {centerSampleM:dist,lowerCenterM:dist-.1,fullRadiusGapM:dist-.1-radius-.30,contact};
  }};
}
