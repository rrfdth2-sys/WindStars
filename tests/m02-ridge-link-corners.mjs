/** Scoped WebGL forensic view of the real wall/facet meshes only. Not a game,
 * gameplay screenshot or substitute for the separate production touch proof. */
import {createServer} from 'vite';
import {chromium} from 'playwright';
import {createHash} from 'node:crypto';
import {createRequire} from 'node:module';
import {dirname,join} from 'node:path';
import {mkdirSync,readFileSync as read,writeFileSync as write} from 'node:fs';
import assert from 'node:assert/strict';
import * as T from 'three';
const [field,out]=process.argv.slice(2),source='studio/examples/m02/ridge-link.candidate.json';
const sha=b=>createHash('sha256').update(b).digest('hex'),pack=JSON.parse(read(source));
assert.equal(sha(read(field)),pack.terrain);
const districts=JSON.parse(read(field));
globalThis.location={search:'?studio=2'};
globalThis.sessionStorage={getItem:()=>JSON.stringify({districts,id:'creekwind',start:districts.find(d=>d.id==='creekwind').start})};
const es=join(dirname(createRequire(import.meta.url).resolve('@dimforge/rapier3d-compat')),'rapier.es.js');
const server=await createServer({configFile:false,logLevel:'error',resolve:{alias:{'@dimforge/rapier3d-compat':es}},
 server:{middlewareMode:true,watch:null,hmr:false},optimizeDeps:{noDiscovery:true,include:[]},
 define:{__WS_PRIVATE_CREEK__:'false',__WS_PRIVATE_FACADES__:'false'}});
let browser;
try{
 const {height}=await server.ssrLoadModule('/src/land.ts');
 const {spreadReturns}=await server.ssrLoadModule('/src/cartography/m02-spread-bearing.ts');
 const {mountM02Earthwork}=await server.ssrLoadModule('/src/cartography/m02-earthwork-mount.ts');
 const {mountSpreadReturns}=await server.ssrLoadModule('/src/cartography/m02-spread-install.ts');
 const R=(await server.ssrLoadModule(es)).default;await R.init();
 const world=new R.World({x:0,y:-9.81,z:0}),scene=new T.Scene();
 const fixed=pack.strips.filter(s=>s.kind==='formation');
 const floors=mountM02Earthwork(scene,{world},fixed,[],true);
 const corners=spreadReturns(fixed).map(({a,b,toe,index,label})=>{
   const row=fixed[0].rows[index];
   const outward=new T.Vector3(...b).sub(new T.Vector3(...row[label==='left'?'right':'left'])).setY(0).normalize();
   return {a,b,toe,index,label,normal:outward.toArray()};
 });
 assert.equal(corners.length,8);
 // Same diagonal and metre grid as the production L0 floor. Rebuild only four
 // small surroundings, without replacing a terrain mesh or world in the game.
 const cells=new Set(),ground=[],facets=[];
 for(const {b} of corners)for(let i=-4;i<5;i++)for(let j=-4;j<5;j++){
   const x=Math.floor(b[0])+i,z=Math.floor(b[2])+j,id=x+':'+z;
   if(cells.has(id))continue;cells.add(id);
   const k=ground.length/3;
   for(const [u,v]of [[x,z],[x+1,z],[x,z+1],[x+1,z+1]])ground.push(u,height(u,v),v);
   facets.push(k,k+2,k+1,k+1,k+2,k+3);
 }
 const groundCollider=world.createCollider(R.ColliderDesc.trimesh(new Float32Array(ground),new Uint32Array(facets)));
 world.updateSceneQueries();
 const probe=()=>corners.map(({a,b,toe,normal})=>{
   const hits=[];
   for(const u of [.3,.55,.85])for(const v of [.2,.55]){
     const at=new T.Vector3(...a).lerp(new T.Vector3(...b).lerp(new T.Vector3(...toe),v),u);
     const n=new T.Vector3(...normal);
     const hit=world.castRay(new R.Ray(at.clone().addScaledVector(n,.06),n.negate()),.075,true);
     hits.push(hit?hit.collider.handle:null);
   }
   return hits;
 });
 const before=probe(),installed=mountSpreadReturns(scene,world,fixed),after=probe();
 assert(before.flat().every(h=>h===null));
 assert(after.flat().every(h=>h===installed.wall.handle));
 assert(groundCollider.isEnabled()&&[...floors.supports].every(c=>c.isEnabled()));
 const meshes=[];
 scene.traverse(obj=>{if(obj.isMesh)meshes.push({name:obj.name,positions:[...obj.geometry.attributes.position.array],
    indices:[...obj.geometry.index.array],color:obj.material.color.getHex()})});
 assert.equal(meshes.length,7);
 const soup=(positions,indices)=>Array.from({length:indices.length/3},(_,i)=>
   Array.from({length:3},(_,j)=>{const k=3*indices[i*3+j];return positions.slice(k,k+3).join(',')}).sort().join(';')).sort();
 assert.deepEqual(soup(meshes[6].positions,meshes[6].indices),soup([...installed.wall.vertices()],[...installed.wall.indices()]));
 world.free();
 const diagnostics={scope:'Sectional orthographic WebGL: installed formation/returns and measured native facets. No game or Android claim.',
    sha256:sha(read(source)),terrain:pack.terrain,oldWalls:sha(JSON.stringify(meshes.slice(0,6))),
    returns:sha(JSON.stringify(meshes[6])),pre:before.flat().filter(h=>h!==null).length,post:after.flat().length};
 browser=await chromium.launch({executablePath:process.env.CHROMIUM,args:['--no-sandbox','--disable-dev-shm-usage',
  '--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader']});
 const page=await browser.newPage({viewport:{width:1024,height:1344},deviceScaleFactor:1});
 const url='https://appassets.androidplatform.net';
 await page.route('**/*',route=>{
   const path=route.request().url();
   if(path===url+'/')return route.fulfill({contentType:'text/html',body:'<!doctype html><meta charset="utf-8"><style>body{margin:0;background:#131e26}canvas{display:block}</style>'});
   if(path===url+'/three.module.js'||path===url+'/three.core.js')
    return route.fulfill({contentType:'text/javascript',body:read('node_modules/three/build/'+path.split('/').at(-1))});
   return route.abort();
 });
 await page.goto(url);
 diagnostics.browser=browser.version();
 diagnostics.views=await page.evaluate(async({meshes,corners,ground,facets})=>{
   const T=await import('/three.module.js');
   const grid=document.createElement('canvas');grid.width=1024;grid.height=1344;
   document.body.appendChild(grid);
   const ctx=grid.getContext('2d');ctx.fillStyle='#101d28';ctx.fillRect(0,0,grid.width,grid.height);
   const draw=new T.WebGLRenderer({antialias:true,preserveDrawingBuffer:true});
   const w=248,h=290;
   draw.setSize(w,h);draw.setClearColor(0x364c5d);
   const thumb=document.createElement('canvas');thumb.width=w;thumb.height=h;
   const tc=thumb.getContext('2d',{willReadFrequently:true});
   const scene=new T.Scene(),ambient=new T.HemisphereLight(0xffffff,0xdde5ee,1.65),sun=new T.DirectionalLight(0xffefd5,1.65);
   scene.add(ambient,sun);
   let closure;
   for(const {name,positions,indices,color} of [...meshes,{name:'ground',positions:ground,indices:facets,color:0x648350}]){
     const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(positions,3));g.setIndex(indices);
     g.computeVertexNormals();
     const obj=new T.Mesh(g,new T.MeshLambertMaterial({color,side:T.DoubleSide}));scene.add(obj);
     if(name==='m02.formation.stepped-returns')closure=obj;
   }
   const views=[];
   for(const [i,{index,a,b,toe,normal,label}]of corners.entries()){
      const A=new T.Vector3(...a),B=new T.Vector3(...b),C=new T.Vector3(...toe),N=new T.Vector3(...normal);
      const target=B.clone().lerp(C,.5).lerp(A.clone().setY((B.y+C.y)*.5),.44);
      const half=.86;
      const cam=new T.OrthographicCamera(-half*w/h,half*w/h,half,-half,.02,2.25);
      cam.position.copy(target).addScaledVector(N,.95).addScaledVector(A.clone().sub(B).setY(0).normalize(),.20);
      cam.position.y+=.5;cam.lookAt(target);sun.position.copy(N).setY(.66);
      const both=[];
      for(const visible of [false,true]){
        closure.visible=visible;draw.render(scene,cam);
        tc.drawImage(draw.domElement,0,0);both.push(tc.getImageData(0,0,w,h).data);
        const x=(i%2*2+Number(visible))*256+4,y=Math.floor(i/2)*336;
        ctx.fillStyle=visible?'#8bd8ad':'#f4bc7e';ctx.font='bold 17px "Noto Serif CJK SC"';
        ctx.fillText(index+' 行 · '+(label==='left'?'左':'右')+' · '+(visible?'修复后':'修复前'),x+3,y+26);
        ctx.drawImage(thumb,x,y+38);
      }
      let changed=0;
      for(let p=0;p<both[0].length;p+=4)
        if([0,1,2].some(j=>Math.abs(both[0][p+j]-both[1][p+j])>=6))changed++;
      views.push({index,label,eye:cam.position.toArray(),target:target.toArray(),changedPixels:changed});
   }
   draw.dispose();return views;
 },{meshes,corners,ground,facets});
 mkdirSync(out,{recursive:true});
 diagnostics.png=sha(await page.screenshot({path:join(out,'ridge-link-return-ab.png')}));
 write(join(out,'ridge-link-return-ab.json'),JSON.stringify(diagnostics,null,2)+'\n');
 assert(diagnostics.views.every(q=>q.changedPixels>=80));console.log(diagnostics.views.map(v=>v.changedPixels));
}finally{await browser?.close();await server.close();}
