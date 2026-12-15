import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { createServer } from 'vite';

const here=path.dirname(fileURLToPath(import.meta.url));
const read=(p)=>fs.readFileSync(p);
const sha=(a)=>createHash('sha256').update(a).digest('hex');
const source=read(path.resolve(here,'../checks/m02/terrain-reuse-layout.json'));
const spec=JSON.parse(source),[geography,districtFile,compilerFile,out]=process.argv.slice(2);
assert(geography&&districtFile&&compilerFile&&out,
  'node tests/m02-terrain-reuse.mjs <6965ad9 source> <field-habitat-v1 districts.json> <exact rail-line.ts> <new result>');
assert.equal(sha(read(districtFile)),spec.inputs.terrain.districtsSha256);
assert.equal(sha(read(compilerFile)),spec.inputs.compiler.compilerSha256);
const {compileFixedRailLane}=await import(pathToFileURL(path.resolve(compilerFile)));
const districts=JSON.parse(read(districtFile)), creek=districts.find(d=>d.id==='creekwind');
globalThis.location={search:'?studio=2'};
globalThis.sessionStorage={getItem:()=>JSON.stringify({districts,id:'creekwind',start:creek.start})};
const server=await createServer({root:path.resolve(geography),configFile:false,appType:'custom',ssr:{noExternal:['@dimforge/rapier3d-compat']},
  server:{middlewareMode:true,watch:null,hmr:false},
  optimizeDeps:{noDiscovery:true,include:[]},define:{__WS_PRIVATE_CREEK__:'false'},logLevel:'error'});
const r=(n)=>Number(n.toFixed(5));
try{
  const {height,reserved,riverPass}=await server.ssrLoadModule('/src/land.ts');
  const {withinWorld,districtAt}=await server.ssrLoadModule('/src/cartography/active.ts');
  const {waters}=await server.ssrLoadModule('/src/cartography/water/map.ts');
  const M=await server.ssrLoadModule(path.resolve(here,'../studio/forge/m02-terrain-reuse.ts'));
  assert(riverPass?.deck.points.length>50);
  const water=(x,z)=>{
    const w=waters.surface(x,z);
    return w?{id:w.body?.id??w.id, surfaceY:w.surfaceY,bedY:w.bedY}:null;
  };
  const terrain={height,protect:(x,z)=>!withinWorld(x,z)||reserved(x,z),water};
  const [sideDraft,spanDraft]=spec.designs;
  const line=(r)=>compileFixedRailLane('main',r.edges,r.maxGrade,r.minRadiusM,3.6);
  const slope=line(sideDraft),cross=line(spanDraft);
  const side=M.reuseHillside(slope,sideDraft.layout,terrain),span=M.reuseShoreSpan(cross,spanDraft.layout,terrain);
  assert.equal(span.terrainChanges,false);assert.equal(span.submergedPiers,false);
  assert.deepEqual(span.measurements.waterIds,['creekwind-brook']);
  assert(side.measurements.cutMaxM<.39&&side.measurements.cutMaxM>.23&&side.measurements.fillMaxM<1.55);
  assert(span.measurements.minFreeboardM>2.65&&span.measurements.minBedGapM>=spanDraft.layout.minBedGapM);
  const ground=M.applySlopeCut(side.cut,height);
  const supportReferences={surveyedProtectedProbes:0,unchangedWetProbes:0,unchangedRoadAndBridgeProbes:0,
    changedDryCutProbes:0,maxDryCutM:0,minimumSpanToOriginalBridgeM:Infinity,
    measuredWorld:'6965ad9 exact L0, 2 terrain arrangements; no B25 mutations'};
  for(let x=250;x<=281;x+=.22)for(let z=113;z<=122;z+=.22){
    const y=height(x,z),g=ground(x,z),t=terrain.protect(x,z)||water(x,z);
    if(t){assert.equal(g,y,'side cut overlaps stable host constraint');supportReferences.surveyedProtectedProbes++}
    if(y-g>1e-9){supportReferences.changedDryCutProbes++;supportReferences.maxDryCutM=Math.max(supportReferences.maxDryCutM,y-g);}
  }
  assert(supportReferences.changedDryCutProbes>20);
  for(let x=331;x<=360;x+=.38)for(let z=56;z<=84;z+=.38){
    if(!water(x,z))continue;
    assert.equal(ground(x,z),height(x,z),'cut modifies actual brook');
    supportReferences.unchangedWetProbes++;
  }
  for(const way of creek.ways)for(const [x,,z] of way.points){
    assert.equal(ground(x,z),height(x,z),'cut touches existing road or bridge');
    supportReferences.unchangedRoadAndBridgeProbes++;
  }
  const oldBridge=creek.ways.find(w=>w.id==='cw-brook-span');assert(oldBridge&&oldBridge.points.length>10);
  for(const q of span.rows)for(const p of [q.left,q.right])for(const b of oldBridge.points)
    supportReferences.minimumSpanToOriginalBridgeM=Math.min(supportReferences.minimumSpanToOriginalBridgeM,
      Math.hypot(p[0]-b[0],p[2]-b[2])-oldBridge.width/2);
  assert(supportReferences.minimumSpanToOriginalBridgeM>4.5,'bridge assets encroach on an existing deck');
  const geometry=(s,id,topOffsetM,rows,patch)=>{
    const port=(i,u)=>{
      const q=s.at(u),row=rows[i], P=q.position;
      assert(Math.hypot((row.left[0]+row.right[0])/2-P[0],(row.left[2]+row.right[2])/2-P[2])<.001,
        'formation port does not line up in XZ');
      assert(Math.abs(row.left[1]-P[1]-topOffsetM)<.001);
      assert.equal(districtAt(P[0],P[2])?.id,'creekwind');
      return {id:id+(i===0?'.start':'.end'),layer:'L0',center:P,tangent:q.tangent,sM:u,connected:false};
    };
    const r0=spec.inputs.compiler.loadedSweep, rr=r0.widthM/2+r0.marginM,half=r0.lengthM/2+r0.marginM;
    let clearance=Infinity,sweptTests=0;
    const n=Math.ceil((s.lengthM-7.2)/.22);
    for(let i=0;i<=n;i++){
      const p=s.at(3.6+(s.lengthM-7.2)*i/n),[x,y,z]=p.position,[a,b,c]=p.tangent,f=Math.hypot(a,c);
      for(const k of [-half,0,half])for(const j of [-rr,0,rr]){
        const xx=x+k*a-j*c/f, zz=z+k*c+j*a/f;
        const YY=y+k*b+(r0.centerHeightM-r0.heightM/2-r0.marginM);
        clearance=Math.min(clearance,YY-patch(xx,zz));
        assert(YY-patch(xx,zz)>=.04,'terrain enters swept seated envelope');
        sweptTests++;
      }
    }
    return {lengthM:r(s.lengthM),maxGrade:r(Math.max(...s.edges.map(e=>e.grade))),
      minRadiusM:Math.min(...s.edges.map(e=>e.radius??Infinity))===Infinity?null:r(Math.min(...s.edges.map(e=>e.radius??Infinity))),
      ports:[port(0,0),port(rows.length-1,s.lengthM)],gaugeM:1.06,minimumTerrainClearanceM:r(clearance),sweptTests};
  };
  const a=geometry(slope,side.id,sideDraft.layout.topOffsetM,side.rows,ground);
  const b=geometry(cross,span.id,spanDraft.layout.topOffsetM,span.rows,height);
  const stripped=(what)=>structuredClone(what), negative=[];
  const throws=(label,fn,reason)=>{assert.throws(fn,reason);negative.push(label);};
  throws('excess dry excavation',()=>M.reuseHillside(slope,{...sideDraft.layout,cutLimitM:.04},terrain),/exceeds dry bench cut budget/);
  throws('occupied road inside cut',()=>M.reuseHillside(slope,sideDraft.layout,{...terrain,protect:(x,z)=>terrain.protect(x,z)||x<255&&z>117}),/hits a road/);
  const missing=stripped(spanDraft.layout);missing.footings=[];
  throws('empty shore supports',()=>M.reuseShoreSpan(cross,missing,terrain),/missing or disconnected dry abutment/);
  const drowned=stripped(spanDraft.layout);drowned.span[0]=drowned.footings[0].sM=12.7-spanDraft.rejectedPrototype.trimM;
  throws('unsafe abutment in real stream',()=>M.reuseShoreSpan(cross,drowned,terrain),/penetrates a wet cross section/);
  const lowered=stripped(spanDraft.layout);lowered.minFreeboardM=span.measurements.minFreeboardM+.20;
  throws('insufficient clear opening above water',()=>M.reuseShoreSpan(cross,lowered,terrain),/blocks water/);
  const old=stripped(spanDraft.layout), delta=spanDraft.rejectedPrototype.trimM;
  old.span=old.span.map(n=>n+delta);old.footings.forEach(f=>f.sM+=delta);
  throws('original start hits present cw-ring verge',()=>M.reuseShoreSpan(line({...spanDraft, edges:spanDraft.rejectedPrototype.edges}),old,terrain),/protected road or structure/);
  const wrong=stripped(sideDraft);wrong.edges[1].points[0][0]+=.02;
  throws('twenty-mm open rail port',()=>line(wrong),/discontinuous fixed lane/);
  const result={schema:'windstars.forge.rail-terrain-reuse.evidence.v1',stage:spec.stage,sourceSha256:sha(source),baseline:spec.originalEarthworkSha,
    wallClock:'Procedural runtime height and S4 field via actual immutable L0 source snapshot; not a game run',
    side:{...side,geometry:a},span:{...span,geometry:b},supportReferences,negative,licenses:'WindStars Internal; adds no imported media',
    playerWalking:'NOT RUN',renderedBrowser:'NOT RUN',railDriving:'NOT RUN',Android:'NOT RUN',b25Changed:false};
  fs.writeFileSync(out,JSON.stringify(result)+'\n');
  console.log(JSON.stringify({hill:side.measurements,bridge:span.measurements,geometry:[a,b],supportReferences,negative},null,2));
}finally{await server.close();}
