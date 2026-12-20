/** Native offline joint assembly only. Reads exact Forge payloads and old
 * measured rail segments; never changes gameplay, registration, or brakes. */
import assert from 'node:assert/strict';
import {readFileSync,writeFileSync} from 'node:fs';
import {createHash} from 'node:crypto';
import {createRequire} from 'node:module';
import {dirname,join} from 'node:path';
import {createServer} from 'vite';
const [root,out]=process.argv.slice(2);assert(root&&out,"EXACT_FORGE_PAYLOAD_DIRECTORY OUTPUT required");
const spec=[
 ['return-west-valley','5facea3abb9ea64946a540da6fd9d4b7fe66306dc7f3f2965092069c7c8c50d7',true],
 ['middle-jade-rock-span','eb53da9035a92ea20357b8306f8127861d825401b514560c0adb9e018a0d8a93'],
 ['jade-fold-approach','3d6bcd6d1a586b0c0892aa45b0259549151b4500e6b7c15e535a0e0c0eec0723'],
 ['jade-fold-bend','c895efb3ba51def42318c00c0075527e114dc427a64844cbb873948174283792'],
 ['jade-fold-hollow','5d2ac9750353252394c6491db01612e0c9365bcd70340aada1b689078edb9443'],
 ['jade-final-west-closure','456293af3d12746b853a1378138a65ad88675e7023f0e8acdf53ef32b805c8fd'],
 ['jade-protected-short-bore','82a1fbc7ffe12dbac6ab65f58ede948b8db5f6bef88d7b7cbc6ebd97f1e24c3e',true],
 ['jade-bank-pine-gap','d9a93d69e02f5e4486f609c398f7a63462aa12e8495cd06d00dd0f514d1d8de3',true]
];
const report={result:'HOLD',physics:'same Rapier runtime, detached structure (old landscapes, cuts, rain and actual driver are not part of this preflight)',sha:spec,outerPorts:"SEALED; original pine-area stop stays",routeConnections:[],android:"NOT RUN"};
const es=join(dirname(createRequire(import.meta.url).resolve('@dimforge/rapier3d-compat')),'rapier.es.js');
const v=await createServer({configFile:false,server:{middlewareMode:true,hmr:false,watch:null},resolve:{alias:{'@dimforge/rapier3d-compat':es}},optimizeDeps:{noDiscovery:true,include:[]}});
try{
 const T=await import('three');
 const R=(await v.ssrLoadModule(es)).default;await R.init();
 const {compileFixedRailLane}=await v.ssrLoadModule('/src/cartography/rail-line.ts');
 const {railFrame}=await v.ssrLoadModule('/src/cartography/rail-volume.ts');
 const {prepareReturnMeshes,mountReturnMeshes}=await v.ssrLoadModule('/src/cartography/m02-return-shared-mesh.ts');
 const {auditReturnRunningHeads}=await v.ssrLoadModule('/src/cartography/m02-return-seam.ts');
 const head=p=>p.role==="running-head"||p.role==="rail-head";
 const allIds=new Set(),steelGeometry=new Map();
 const sections=spec.map(([key,pin,reverse])=>{
   const b=readFileSync(join(root,'m02-'+key+'.json'));assert.equal(createHash('sha256').update(b).digest('hex'),pin,key);
   const r=JSON.parse(b),g=r.geometry??r.bridge??r.rail,parts=g.parts??r.parts;
   assert(g.gaugeM===1.06&&!g.links?.length,key);
   assert((g.sockets??g.ports).every(s=>s.lockedClosed===true||key==='return-west-valley'&&s.lockedClosed===undefined),key);
   const raw=reverse?g.edges.slice().reverse().map(p=>({...p,points:p.points.slice().reverse()})):g.edges;
   for(const name of [...raw.map(x=>x.id),...parts.map(x=>x.id)]){
      assert(!allIds.has(name),name);allIds.add(name);
   }
   const nativeParts=parts.map(p=>{
     assert(typeof p.role==='string'&&p.vertices.every(row=>row.length===3&&row.every(Number.isFinite)),p.id);
     if(head(p)){
       const shape=p.vertices.map(row=>row.map(x=>x.toFixed(5)).join(',')).sort().join(';');
       assert(!steelGeometry.has(shape),`duplicate native head ${p.id} / ${steelGeometry.get(shape)}`);
       steelGeometry.set(shape,p.id);
     }
     return {id:p.id,positions:p.vertices.flat(),indices:p.indices,color:0x82888a};
   });
   const groups=[];for(let i=0;i<nativeParts.length;i+=400)groups.push(prepareReturnMeshes(nativeParts.slice(i,i+400)));
   const lane=compileFixedRailLane('main',raw,.16,6,0);
   assert(Math.abs(lane.lengthM-g.lengthM)<.001,key);
   return {key,lane,parts,groups,heads:[]};
 });
 const fits=sections.slice(1).map((s,i)=>{
   const before=sections[i].lane,after=s.lane;
   const a=railFrame(before.at(before.lengthM)),b=railFrame(after.at(0));
   const gapM=a.p.distanceTo(b.p),tangentDot=a.f.dot(b.f),rollDot=a.u.dot(b.u);
   assert(gapM<.001&&tangentDot>=.99985&&rollDot>=.99985,`bad native seam ${sections[i].key}/${s.key}: ${gapM}, ${tangentDot}`);
   return {before,after,gapM,tangentDot,rollDot};
 });
 const w=new R.World({x:0,y:-9.81,z:0}),scene=new T.Scene(),nativeNames=new Map();
 for(const s of sections)for(const group of s.groups){
   const nodes=mountReturnMeshes(scene,w,group,true);
   for(const [id,c] of nodes.colliders){
     nativeNames.set(c.handle,id);
     if(head(s.parts.find(p=>p.id===id)))s.heads.push(c);
   }
 }
 report.runs=sections.map(s=>({id:s.key,lengthM:s.lane.lengthM,colliders:s.parts.length,heads:s.heads.length}));
 report.nativeMeshCount=nativeNames.size;
 report.lengthM=report.runs.reduce((a,b)=>a+b.lengthM,0);
 report.seams=fits.map((fit,i)=>({from:sections[i].key,to:sections[i+1].key,gapM:fit.gapM,dot:fit.tangentDot,
     forwards:auditReturnRunningHeads(w,fit,{before:sections[i].heads,after:sections[i+1].heads})}));
 const assembled=(m)=>{
   let d=m;
   for(const s of sections){if(d<=s.lane.lengthM)return railFrame(s.lane.at(Math.max(0,d)));d-=s.lane.lengthM;}
   const s=sections.at(-1);return railFrame(s.lane.at(s.lane.lengthM));
 };
 const bottom=.44-.14/2-.018,top=2.56,body=new R.Cuboid(1.70,(top-bottom)/2,1.145),pos=q=>q.p.clone().addScaledVector(q.u,(top+bottom)/2);
 const issue=[],n=Math.ceil(report.lengthM/.22),hits=new Map(),signed={"1":0,"-1":0},byPart={};
 for(const dir of [1,-1])for(let step=0;step<n;step++){
    const at=(dir===1?step:n-step)*report.lengthM/n,to=at+dir*report.lengthM/n;
    const a=assembled(at),b=assembled(to),from=pos(a),end=pos(b);
    const h=w.castShape(from,a.q,end.clone().sub(from),body,.022,1,true);
    const other=h?.collider??w.intersectionWithShape(end,b.q,body);
    if(other){
      signed[dir]++;const id=nativeNames.get(other.handle),area=id.startsWith("m02.jade.short-bore.")?"shortBore":"westValleyRockJoin";
      (byPart[area]??={"1":0,"-1":0})[dir]++;
      const count=(hits.get(id)??0)+1;hits.set(id,count);
      if(count===1)issue.push({id,atM:at,toM:to,dir,toI:h?.time_of_impact??null,xyz:a.p.toArray()});
    }
 }
 report.sweptFrames=n*2;report.hitsByDirection=signed;report.hitsByPart=byPart;report.hits=[...hits].map(([id,n])=>({id,n}));report.first=issue;
 const positive=report.seams.every(x=>x.forwards.proved);
 // Disable just one fixture collider as a deliberate negative, not game geometry.
 const nativeCase=sections[1].heads[0];
 nativeCase.setEnabled(false);w.updateSceneQueries();
 const stale=auditReturnRunningHeads(w,fits[0],{before:sections[0].heads,after:sections[1].heads});
 assert(!stale.proved&&stale.reason==='STALE_OR_FOREIGN_STEEL');
 report.withheldRailNegative=stale;
 report.result=positive&&hits.size===0?'PASS detached complete west-chain native support; not authorized or drive-tested':'HOLD measured structural continuity or swept overlap';
 w.free();
}catch(e){report.error=String(e.stack??e);}
finally{await v.close();writeFileSync(out,JSON.stringify(report,null,2)+'\n');}
console.log(report.result,report.lengthM,report.sweptFrames,report.error??report.first);
process.exitCode=report.result.startsWith('PASS')?0:1;
