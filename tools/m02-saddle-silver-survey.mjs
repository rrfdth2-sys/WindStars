/** Pinned real terrain sampling for a new South Saddle–Silver Foothills
 * connector. Survey data only: never introduces rail geometry, digging or motion.
 */
import assert from 'node:assert/strict';
import {createHash} from 'node:crypto';
import {readFileSync as read,writeFileSync as write} from 'node:fs';
import {createServer} from 'vite';
const [field,out]=process.argv.slice(2),sha=x=>createHash('sha256').update(x).digest('hex');
const districts=read(field),parse=x=>JSON.parse(x),pins={
 terrain:'5f8dda3f718691496ee73b17378a9d4e8ba35e2ba39e227682b01fe52da21fd4',
 plot:'668bf91d20cbac07bb8be8f83ac0a1e66d007adf24ed2c02a142b152d8b793fe',
 ridge:'d56f747bc5aaaae62b720e12dc212d2d62d108e5c8c6fba9d820e338d67a0584',
 silver:'50164718c9b13acd39614ad399772931c0b3cfb1aeedf643fff02146172bc952'
};
const dir='studio/examples/m02/',a=read(dir+'ridge-link.candidate.json'),b=read(dir+'silver-foothill-west-trunk-01.candidate.json'),p=read('src/world/plots.json');
assert.deepEqual([districts,p,a,b].map(sha),Object.values(pins));
const D=parse(districts),A=parse(a),B=parse(b),P=parse(p);
const from=A.externalPort,to=B.ports.find(x=>x.id.endsWith('.southwest'));
assert(!from.authorized&&to.closed&&A.map.runs[0].gaugeM===B.gaugeM);
globalThis.location={search:'?studio=2'};globalThis.sessionStorage={getItem:()=>JSON.stringify({
 districts:D,id:'creekwind',start:D.find(d=>d.id==='creekwind').start})};
const server=await createServer({configFile:false,logLevel:'error',appType:'custom',
 server:{middlewareMode:true,watch:null,hmr:false},optimizeDeps:{noDiscovery:true,include:[]},
 define:{__WS_PRIVATE_CREEK__:'false',__WS_PRIVATE_FACADES__:'false'}});
try{
 const {height,path,reserved}=await server.ssrLoadModule('/src/land.ts');
 const {withinWorld}=await server.ssrLoadModule('/src/cartography/active.ts');
 const {waters}=await server.ssrLoadModule('/src/cartography/water/map.ts');
 const {cellAt,cablePlaza}=await server.ssrLoadModule('/src/cartography/cells.ts');
 const {plotsClear}=await server.ssrLoadModule('/src/world/strata.ts');
 const {railPortPin,surveyRailRegion}=await server.ssrLoadModule('/src/cartography/rail-region.ts');
 const {offset}=await server.ssrLoadModule('/studio/forge/m02-earthwork.ts');
 const grid={x0:-157,x1:-26,z0:-166,z1:-29,step:1},round=v=>+v.toFixed(5);
 const tags=[],data=[],waterTags=[],put=(tags,x)=>{const n=tags.indexOf(x);return n<0?tags.push(x)-1:n};
 const dim=(x,z)=>x>=grid.x0-8&&x<=grid.x1+8&&z>=grid.z0-8&&z<=grid.z1+8;
 const hour=10.35;
 for(let z=grid.z0;z<=grid.z1;z++)for(let x=grid.x0;x<=grid.x1;x++){
   const h=height(x,z),r=path(x,z),w=waters.surface(x,z,hour),c=cellAt(x,z);
   data.push([round(h),round(r),+withinWorld(x,z),+reserved(x,z,.20),+cablePlaza(x,z,.4),
     w===undefined||w===null?null:round(w.surfaceY),c?put(tags,c.id):-1,
     c?round(c.floor(x,z)):null,c?round(c.floor(x,z)+c.height):null,+(c?.open??false)]);
 }
 // Forest survey ties to the same unchanged world layout. Conservative tree
 // root/radii are reported separately from road, water, actual cave and footing.
 const p2=P.plants.flatMap(([x,z,s,ang,pink],i)=>{
   if(!dim(x,z)||plotsClear(x,z))return [];
   return [{id:'tree.'+i,x,z,y:round(height(x,z)),r:round(.34*s),roots:round(1.28*s+.25),crown:round(1.45*s+.35),h:round(5.5*s),pink:!!pink}];
 });
 const rocks=P.stones.flatMap(([x,z,s],i)=>dim(x,z)&&!plotsClear(x,z)?[{id:'stone.'+i,x,z,y:round(height(x,z)),
   r:round(.85*s+.30),h:round(s*.78)}]:[]);
 const protectedRail=await Promise.all(
  ['silver-ridge.route','ridge-west.candidate','ridge-link.candidate','silver-foothills.route','north-ring.route','mirror-lake.route'].map(async name=>{
   const d=parse(read(dir+name+'.json')),raw=d.map;
   if(!raw)return [];
   const sample=await surveyRailRegion(raw,'world');
   return sample.runs.map(r=>({id:r.id,length:r.lengthM,rows:Array.from({length:1+Math.ceil(r.lengthM/.50)},(_,i)=>{
      const at=r.at(Math.min(r.lengthM,i*.50));return at.position.map(round);
   }).filter(row=>dim(row[0],row[2]))}));
  }));
 const donor=await surveyRailRegion(A.map,'world');
 assert.equal(railPortPin(donor.ports.find(x=>x.id===from.id)).fingerprint,from.fingerprint);
 const fixture={schema:'windstars.m02.saddle-silver-survey.v1',units:'world-space metres',pins,grid,
  valueColumns:['height','oldPathDistance','insideWorld','reserved','cable','waterLevel','caveIndex','caveFloor','caveCeiling','caveOpen'],
  hour,from,to,gaugeM:A.map.runs[0].gaugeM,
  fromDeck:A.strips.find(x=>x.kind==='formation').rows.at(-1),silverDeck:B.parts.map(x=>x.id),
  caveTags:tags,plants:p2,rocks,oldRail:protectedRail.flat(),samples:data};
 write(out,JSON.stringify(fixture)+'\n',{flag:'wx'});console.log(JSON.stringify({grid,samples:data.length,plots:p2.length,rocks:rocks.length,caveTags:tags,from,to}));
}finally{await server.close();}
