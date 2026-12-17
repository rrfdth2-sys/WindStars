import {createServer} from 'vite';
import * as T from 'three';
import {createRequire} from 'node:module';
import {join,dirname} from 'node:path';
import {readFileSync as read} from 'node:fs';
const D=JSON.parse(read(process.argv[2]));
globalThis.location={search:'?studio=2'};
globalThis.sessionStorage={getItem:()=>JSON.stringify({districts:D,id:'creekwind',start:D.find(x=>x.id==='creekwind').start})};
const es=join(dirname(createRequire(import.meta.url).resolve('@dimforge/rapier3d-compat')),'rapier.es.js');
const v=await createServer({resolve:{alias:{'@dimforge/rapier3d-compat':es}},configFile:false,logLevel:'error',appType:'custom',server:{middlewareMode:true,watch:null,hmr:false},optimizeDeps:{noDiscovery:true,include:[]},define:{__WS_PRIVATE_CREEK__:'false',__WS_PRIVATE_FACADES__:'false'}});
try{
 const {height,path,reserved}=await v.ssrLoadModule('/src/land.ts');
 const {withinWorld}=await v.ssrLoadModule('/src/cartography/active.ts');
 const {waters}=await v.ssrLoadModule('/src/cartography/water/map.ts');
 const {plants,stones}=JSON.parse(read('src/world/plots.json'));
 const obstacles=[...plants.map(([x,z,d])=>[x,z,1.45*d+.35]),...stones.map(([x,z,d])=>[x,z,.85*d+.30])];

 const c=JSON.parse(read('studio/examples/m02/passenger-long-lab.candidate.json'));
 const {compileFixedRailLane}=await v.ssrLoadModule('/src/cartography/rail-line.ts');
 const l=compileFixedRailLane('main',c.edges,.04,40,8,5);

 const R=(await v.ssrLoadModule(es)).default;await R.init();
 const world=new R.World({x:0,y:-9.81,z:0}), V=T.Vector3,Q=T.Quaternion,UP=new V(0,1,0),q0=new Q();
 // Production cubic volumes from src/valley.ts, for all nine preserved pavilions.
 const boxes=[
 [30,71,1.11,-.47],[43,68,1.38,-.36],[49,79,.87,-.67],[29,84,.74,.27],[89,34,.93,.13],
 [117,-2,.82,-.31],[-55,-65,.87,1],[-69,-78,1.2,1.1],[-34,-81,.82,1.52]];
 const ids=new Map();
 for(const [x,z,s,a] of boxes)for(const [dy,l,h,b] of [[3.97,7,8.25,7],[8.82,8,.48,8],[9.7,4,1.3,4]]) {
   const c=world.createCollider(R.ColliderDesc.cuboid(l*s/2,h*s/2,b*s/2).setTranslation(x,height(x,z)+dy*s,z).setRotation(new Q().setFromAxisAngle(UP,a)));
   ids.set(c.handle,[x,z,dy]);
 }
 world.updateSceneQueries();
 const standing=new R.Capsule(.58,.29), hit=(x,y,z,shape=standing,q=q0)=>world.intersectionWithShape(new V(x,y,z),q,shape);
 const protectedAt=(x,z)=>!withinWorld(x,z)||!!reserved(x,z,1)||path(x,z)<3.4||!!waters.surface(x,z,10.35)||obstacles.some(([X,Z,r])=>(x-X)**2+(z-Z)**2<(r+.12)**2);
 for(const old of c.berths)for(const side of [-1,1]){
  const q=l.at(old.sM),[x,y,z]=q.position,[dx,,dz]=q.tangent;
  const normal=[-dz*side,dx*side],t=[dx,dz],fits=[];
  const a={...old,side,center:[x+normal[0]*2.15,y,z+normal[1]*2.15]};
  const cx=a.center[0]-dx*1.98,cz=a.center[2]-dz*1.98, foot=hit(cx,y+.60+.93,cz);
  const dq=new Q().setFromAxisAngle(UP,-Math.atan2(dz,dx));
  const deck=hit(a.center[0],y+.525,a.center[2],new R.Cuboid(6,.075,.70),dq);
  if(foot||deck){console.log(JSON.stringify({id:a.id,side,foot:foot?ids.get(foot.handle):null,deck:deck?ids.get(deck.handle):null,fits:[]}));continue;}
  let platformOK=true;
  for(let f=-6;f<=6;f+=.25)for(let e=-.7;e<=.701;e+=.35){
   const X=a.center[0]+dx*f+normal[0]*e,Z=a.center[2]+dz*f+normal[1]*e;
   if(protectedAt(X,Z)||height(X,Z)>y+.57)platformOK=false;
  }
  if(!platformOK){console.log(JSON.stringify({id:a.id,side,why:'hold-platform-footprint',fits:[]}));continue;}
  for(let u=-4.5;u<=4.5;u+=1.5)for(let turn=-1.05;turn<=1.05;turn+=.15){
    const v=[normal[0]*Math.cos(turn)+t[0]*Math.sin(turn),normal[1]*Math.cos(turn)+t[1]*Math.sin(turn)];
    const begin=[a.center[0]+normal[0]*.65+t[0]*u,a.center[2]+normal[1]*.65+t[1]*u];
    for(let len=6;len<=23;len+=.25){
      const end=begin.map((x,i)=>x+v[i]*len),floor=height(...end),grade=(y+.6-floor)/len;
      if(Math.abs(grade)>.19||grade<.006)continue;
      let collisions=0,max=0,low=Infinity;
      for(let d=0;d<=len;d+=.25)for(const side of [-.42,0,.42]){
        const x=begin[0]+v[0]*d-v[1]*side,z=begin[1]+v[1]*d+v[0]*side,pad=y+.6-grade*d;
        const gap=pad-height(x,z);
        max=Math.max(max,gap);low=Math.min(low,gap);
        if(hit(x,pad+.93,z)||gap<-.043||gap>6||!withinWorld(x,z)||reserved(x,z,1)||path(x,z)<3.4||waters.surface(x,z,10.35)||obstacles.some(([X,Z,r])=>(x-X)**2+(z-Z)**2<(r+.12)**2))collisions++;
      }
      if(!collisions)fits.push({id:a.id,side,center:a.center,u,turn,grade,len,begin,end,floor,top:y+.6,max,low,vector:v});
    }
  }
  console.log(JSON.stringify({id:a.id,side,foot:null,deck:null,fits:fits.sort((a,b)=>a.len-b.len).slice(0,3)}));
 }
}finally{await v.close();}
