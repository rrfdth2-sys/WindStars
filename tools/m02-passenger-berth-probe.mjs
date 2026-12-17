import {createServer} from 'vite';
import {readFileSync as read} from 'node:fs';
const D=JSON.parse(read(process.argv[2]));
globalThis.location={search:'?studio=2'};
globalThis.sessionStorage={getItem:()=>JSON.stringify({districts:D,id:'creekwind',start:D.find(x=>x.id==='creekwind').start})};
const v=await createServer({configFile:false,logLevel:'error',appType:'custom',server:{middlewareMode:true,watch:null,hmr:false},optimizeDeps:{noDiscovery:true,include:[]},define:{__WS_PRIVATE_CREEK__:'false',__WS_PRIVATE_FACADES__:'false'}});
try{
 const {height,path,reserved}=await v.ssrLoadModule('/src/land.ts');
 const {withinWorld}=await v.ssrLoadModule('/src/cartography/active.ts');
 const {waters}=await v.ssrLoadModule('/src/cartography/water/map.ts');
 const {plants,stones}=JSON.parse(read('src/world/plots.json'));
 const obstacles=[...plants.map(([x,z,d])=>[x,z,1.45*d+.35]),...stones.map(([x,z,d])=>[x,z,.85*d+.30])];

 const c=JSON.parse(read('studio/examples/m02/passenger-long-lab.candidate.json'));
 const {compileFixedRailLane}=await v.ssrLoadModule('/src/cartography/rail-line.ts');
 const l=compileFixedRailLane('main',c.edges,.04,40,8,5);
 for(const a of c.berths){
  const q=l.at(a.sM),[,y]=q.position,[dx,,dz]=q.tangent;
  const normal=[-dz*a.side,dx*a.side],t=[dx,dz],fits=[];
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
        if(gap<-.043||gap>6||!withinWorld(x,z)||reserved(x,z,1)||path(x,z)<3.4||waters.surface(x,z,10.35)||obstacles.some(([X,Z,r])=>(x-X)**2+(z-Z)**2<(r+.12)**2))collisions++;
      }
      if(!collisions)fits.push({id:a.id,u,turn,grade,len,begin,end,floor,top:y+.6,max,low,vector:v});
    }
  }
  console.log(JSON.stringify(fits.sort((a,b)=>a.len-b.len).slice(0,3)));
 }
}finally{await v.close();}
