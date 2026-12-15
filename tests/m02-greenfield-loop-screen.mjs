import {createServer} from 'vite'; import fs from 'node:fs';import assert from 'node:assert/strict';import path from 'node:path';import {createHash} from 'node:crypto';import {pathToFileURL} from 'node:url';
const [geo,districts,compiler,layoutFile]=process.argv.slice(2);
const sha=p=>createHash('sha256').update(fs.readFileSync(p)).digest('hex');
assert.equal(sha(districts),'5f8dda3f718691496ee73b17378a9d4e8ba35e2ba39e227682b01fe52da21fd4');
assert.equal(sha(compiler),'05d0301bf6f1ea6cabf6b0d8cf5db773172a7897fc60892552c9ea7a9a219e38');
const d=JSON.parse(fs.readFileSync(districts));const s=await createServer({root:path.resolve(geo),configFile:false,appType:'custom',ssr:{noExternal:['@dimforge/rapier3d-compat']},server:{middlewareMode:true,watch:null,hmr:false},optimizeDeps:{noDiscovery:true,include:[]},define:{__WS_PRIVATE_CREEK__:'false'},logLevel:'error'});globalThis.location={search:'?studio=2'};globalThis.sessionStorage={getItem:()=>JSON.stringify({districts:d,id:'creekwind',start:d.find(q=>q.id==='creekwind').start})};try{const {height:h}=await s.ssrLoadModule('/src/land.ts'),{waters}=await s.ssrLoadModule('/src/cartography/water/map.ts');
const {compileFixedRailLane:compile}=await import(pathToFileURL(path.resolve(compiler)));const {reserved}=await s.ssrLoadModule('/src/land.ts');const {withinWorld}=await s.ssrLoadModule('/src/cartography/active.ts');const plots=JSON.parse(fs.readFileSync(path.resolve(geo,'src/world/plots.json'))); const layout=JSON.parse(fs.readFileSync(layoutFile));const r=6.12,K=(4/3)*Math.tan(Math.PI/8);
const stones=plots.stones.filter(p=>p[2]>.9).map(([x,z,k])=>['old-stone',x,z,.8*k]);
const plants=plots.plants.map(([x,z,k])=>['old-trunk',x,z,.34*k]);
const models=d.flatMap(q=>q.features).filter(f=>f.solid&&f.kind==='model'&&f.points[0][3]==='L0').map(f=>[f.id,f.points[0][0],f.points[0][2],(/Tree|Pine/.test(f.model)?.35:1.0)*(f.scale??1)]);
const assets=[...stones,...plants,...models,...layout.reserves.map(f=>[f.id,...f.center,f.radius]),...layout.plots.map(f=>[f.id,...f.center,Math.hypot(layout.envelopes[f.model].visibleX,layout.envelopes[f.model].visibleZ)])];
const roads=d.flatMap(q=>q.ways).filter(w=>w.points[0][3]==='L0');
const dist=(x,z,a,b)=>{const t=Math.max(0,Math.min(1,((x-a[0])*(b[0]-a[0])+(z-a[2])*(b[2]-a[2]))/((b[0]-a[0])**2+(b[2]-a[2])**2||1)));return Math.hypot(x-a[0]-t*(b[0]-a[0]),z-a[2]-t*(b[2]-a[2]));};
const caseData=[
{id:'jade-east-wood',W:183,E:193,Z:178,Y:8.12, dx:0,dz:0, road:'jade-east'},
{id:'jade-lane-south',W:113,E:129,Z:207,Y:8.12,dx:0,dz:0,road:'jade-lane'},
{id:'creekwind-east-meadow',W:338,E:347,Z:108,Y:18.22,dx:-.061,dz:-.075,road:'cw-east'}
];
for(const f of caseData){const {W,E,Z,Y,dx,dz}=f, local=assets.filter(([id,x,z])=>x>W-14&&x<E+14&&Math.abs(z-Z)<16);
const groundY=(x,z)=>Y+dx*(x-(E+W)/2)+dz*(z-Z);
const edge=(id,p)=>({id,points:p.map(([x,z])=>[x,groundY(x,z),z])}); const straight=(id,x,e,z)=>edge(id,[[x,z],[x+(e-x)/3,z],[x+2*(e-x)/3,z],[e,z]]);
const arc=(id,c,u,v)=>{const at=t=>[c+r*Math.cos(t),Z+r*Math.sin(t)],a=at(u),b=at(v);const cue=(p,t,k)=>[p[0]-r*K*k*Math.sin(t),p[1]+r*K*k*Math.cos(t)];return edge(id,[a,cue(a,u,1),cue(b,v,-1),b])};
const a=Math.PI/2;const lane=compile('main',[straight('near',W,E,Z-r),arc('east-1',E,-a,0),arc('east-2',E,0,a),straight('far',E,W,Z+r),arc('west-1',W,a,2*a),arc('west-2',W,2*a,3*a)],.16,6,3.6);const front=lane.at(0),back=lane.at(lane.lengthM); const m={id:f.id,probes:0,lapM:lane.lengthM,flatToRoad:null,maxGrade:Math.max(...lane.edges.map(e=>e.grade)),minRadius:Math.min(...lane.edges.filter(e=>e.radius).map(e=>e.radius)),closure:Math.hypot(...front.position.map((a,i)=>a-back.position[i])),water:0,reserved:0,outside:0,road:0,oldAsset:0,assetNames:new Set(),terrainClear:Infinity,fill:0,cut:0};
for(let i=0;i<=Math.ceil(lane.lengthM/.18);i++){const q=lane.at(lane.lengthM*i/Math.ceil(lane.lengthM/.18)),[x,y,z]=q.position,[u,_,w]=q.tangent;for(const t of [-1.722,0,1.722])for(const j of [-1.047,0,1.047]){const p=x+t*u-j*w,b=z+t*w+j*u; const H=h(p,b);m.probes++;m.water+=!!waters.surface(p,b);m.reserved+=!!reserved(p,b);m.outside+=!withinWorld(p,b);m.terrainClear=Math.min(m.terrainClear,y+.063-H);for(const [id,X,Z,r] of local)if(Math.hypot(p-X,b-Z)<r+.09){m.oldAsset++;m.assetNames.add(id);} for(const R of roads)if(R.points.some((A,i)=>i&&dist(p,b,R.points[i-1],A)<R.width/2+.15))m.road++;}
for(const off of [-1.38,0,1.38]){const dy=y-.04-h(x-w*off,z+u*off);m.fill=Math.max(m.fill,dy);m.cut=Math.max(m.cut,-dy);}}
const stop=[(W+E)/2,Z-r-2.02],R=roads.find(x=>x.id===f.road),rPoint=[...R.points].sort((a,b)=>Math.hypot(a[0]-stop[0],a[2]-stop[1])-Math.hypot(b[0]-stop[0],b[2]-stop[1]))[0],L=Math.hypot(rPoint[0]-stop[0],rPoint[2]-stop[1]);let mx=0,fail=0;for(const off of [-.63,0,.63]){let prev;for(let i=0;i<=60;i++){const u=i/60,x=stop[0]+(rPoint[0]-stop[0])*u+off*(rPoint[2]-stop[1])/L,z=stop[1]+(rPoint[2]-stop[1])*u-off*(rPoint[0]-stop[0])/L,y=h(x,z);if(i)mx=Math.max(mx,Math.abs(y-prev)/(L/60));prev=y;if(!!waters.surface(x,z)||!withinWorld(x,z)||local.some(([id,X,Z,r])=>Math.hypot(x-X,z-Z)<r+.312))fail++;}}
m.flatToRoad={stop,road:f.road,waypoint:rPoint,lengthM:L,groundMaxGrade:mx,failed:fail,probes:183,rawApproachOnly:true};m.assetNames=[...m.assetNames];assert(m.reserved>0||m.oldAsset>0||m.road>0||m.water>0||m.terrainClear<.05||m.flatToRoad.failed>0,'historical HOLD changed; inspect before approving'); console.log(JSON.stringify(m));}
}finally{await s.close()}
