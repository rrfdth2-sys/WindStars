// Furniture and face generation share one recipe and a common material table.
// Z is the side of the waymark and local +X is the measured arrow direction.
import {readFileSync} from 'node:fs';
import {join,resolve} from 'node:path';
import assert from 'node:assert/strict';
import {T,V,sha,hash,digest,save,read,job,home,trail,canvas,pins,original,checkedText,segment,visualFragment,file} from './east-context.mjs';
import {openWaymarks} from './east-attach.mjs';
const cfg=read(process.argv[2]?resolve(process.argv[2]):join(home,'east-recipe.json'));
const survey=read(join(job,'east-survey.json')),study=read(join(job,'east-site.json'));
assert.equal(sha(join(job,'east-site.json')),survey.privateSurveySHA256);
assert.equal(survey.overlayRecipeSHA256,digest(read(join(home,'east-recipe.json'))));
assert.equal(study.links.length,2);
const checkConfig=c=>{
  const baked=read(join(home,'east-recipe.json'));
  assert.deepEqual({...c,sites:null},{...baked,sites:null});
  assert.equal(c.sites.length,2);
  assert.notEqual(c.sites[0].paint,c.sites[1].paint,'Keep the two junction colours distinct');
  c.sites.forEach((s,i)=>{
    const {postM,paint,...rest}=s,{postM:a,paint:b,...target}=baked.sites[i];
    assert.deepEqual(rest,target);
    assert(Number.isFinite(postM)&&postM>=1.38&&postM<=1.76);
    assert(['red','tile'].includes(paint));
  });
};
checkConfig(cfg);
const rejects=[x=>x.approved=true,x=>x.sites.reverse(),x=>x.collision=true,x=>x.lights=1,x=>x.sites[1].seat=true,
 x=>x.sites[0].target='other',x=>x.sites[0].heading=0,x=>x.sites[1].title='else',x=>x.sites[0].postM=2.5,x=>x.sites.pop()];
for(const f of rejects){const test=structuredClone(cfg);f(test);assert.throws(()=>checkConfig(test));}
const R4=checkedText('R4'),m03=readFileSync(trail,'utf8');
const old=Object.fromEntries([...m03.matchAll(/(\w+)=material\((0x[a-f0-9]+)\)/g)].map(m=>[m[1],Number(m[2])]));
const art=Object.fromEntries([...segment(R4,' const palette={',' const originalSurface').matchAll(/(\w+):painter\((0x[a-f0-9]+),/g)].map(m=>[m[1],Number(m[2])]));
assert(R4.includes('ink.fillText("栖灯驿"')&&m03.includes('银月林径'));
const names=['timber','warm','stone','endgrain','ribs','edge','tile','wall','red','wood','ridge'];
const materials=Object.fromEntries(names.map(name=>{
  const rgb=old[name]??art[name];
  assert(Number.isInteger(rgb),name);return [name,{rgb,atlas:false}];
}));
materials.lettering={rgb:0xffffff,atlas:true};
const logs=[],woodSample={};
visualFragment(segment(m03,'  for(const [y,z] of [[.22','  scene.add(group);'),{
  timber:woodSample,endgrain:{},trim:{add:x=>logs.push(x)}});
assert.equal(logs.length,3);
const reused=logs[0].geometry;
assert.equal(reused.type,'CylinderGeometry');assert.equal(reused.parameters.radialSegments,7);
// The edition keeps the original seven-sided tapered log. Extract its
// separate timber and endgrain draw groups as linked single-paint meshes.
const groups=reused.groups;
assert.equal(groups.length,3);
function ranges(rows){
 const g=reused.clone();
 g.setIndex(rows.flatMap(({start,count})=>Array.from(reused.index.array.slice(start,start+count))));
 g.clearGroups();return g;
}
const bark=ranges(groups.slice(0,1)),ends=ranges(groups.slice(1));
function atlas(){
 const cjk=process.env.WS_CJK||'/usr/share/fonts/opentype/noto/NotoSansCJK-Bold.ttc';
 assert(canvas.GlobalFonts.registerFromPath(cjk,'EastWay'));
 const surface=canvas.createCanvas(1024,640),ctx=surface.getContext('2d');
 const ink=(s,f,y,color,width)=>{
   ctx.font='bold '+f+'px EastWay';ctx.textBaseline='middle';ctx.textAlign='center';
   const metric=ctx.measureText(s);assert(metric.width<=width&&metric.width>0);
   ctx.fillStyle=color;ctx.fillText(s,512,y);
 };
 for(const [i,s] of study.links.entries()){
   const y=i*320;
   ctx.fillStyle='#'+materials[cfg.sites[i].paint].rgb.toString(16).padStart(6,'0');ctx.fillRect(0,y,1024,320);
   ctx.strokeStyle='#efcb8e';ctx.lineWidth=5;
   ctx.beginPath();
   for(const [x,z] of [[46,15],[978,15],[1007,44],[1007,276],[978,305],[46,305],[17,276],[17,44]])
     ctx.lineTo(x,z+y);
   ctx.closePath();ctx.stroke();
   ink(s.title,166,y+111,'#ffefc8',850);
   ink(s.route+' · '+s.via,66,y+247,'#ffe1aa',850);
   for(const x of [105,919]){
     ctx.fillStyle='#efc07d';ctx.save();ctx.translate(x,y+117);ctx.rotate(Math.PI/4);
     ctx.fillRect(-18,-18,36,36);ctx.restore();
   }
 }
 return {bytes:surface.toBuffer('image/png'),font:sha(cjk)};
}
const image=atlas(),ink=save('east-labels.png',image.bytes);
const shapes={},items=[],used=new Map();
function register(name,geo){
 if(used.has(geo))return used.get(geo);
 assert(!Object.hasOwn(shapes,name));
 const g=geo.attributes;
 const positions=Array.from(g.position.array),indices=geo.index?[...geo.index.array]:Array.from({length:g.position.count},(_,j)=>j);
 const normals=[...g.normal.array],uv=g.uv?[...g.uv.array]:Array(g.position.count*2).fill(0);
 assert(positions.every(Number.isFinite)&&normals.every(Number.isFinite)&&uv.every(Number.isFinite));
 assert(indices.every(n=>Number.isInteger(n)&&n>=0&&n<g.position.count));
 assert(indices.length%3===0);
 shapes[name]={positions,normals,uv,indices};used.set(geo,name);return name;
}
register('beam',new T.BoxGeometry());
register('log',bark);register('grain',ends);
register('boss',new T.CylinderGeometry(1,1,1,8));
function plate(name,path,thickness,bevel=0){
 const profile=new T.Shape(path.map(p=>new T.Vector2(...p)));
 const shape=new T.ExtrudeGeometry(profile,{depth:thickness,steps:1,bevelEnabled:bevel>0,bevelSize:bevel,bevelThickness:bevel,bevelSegments:1});
 shape.translate(0,0,-thickness/2);register(name,shape);
}
const outline=[[-.690,-.215],[.524,-.215],[.524,-.294],[.962,0],[.524,.294],[.524,.215],[-.690,.215]];
plate('carved',outline,.118,.012);plate('plain',outline,.144);
plate('point',[[.549,-.233],[.901,0],[.549,.233]],.028);
plate('feather',[[.598,-.131],[.793,0],[.598,.131],[.598,.078],[.706,0],[.598,-.078]],.022);
for(const [i,l] of study.links.entries()){
 // A seated enamel inlay, with the back embedded into the wood. Keep the
 // legend on the outward face. Use the solid atlas margin on returns.
 const g=new T.BoxGeometry(1.16,.373,.010);
 const {uv,normal}=g.attributes;
 for(let j=0;j<uv.count;j++){
    if(normal.getZ(j)>.99)uv.setY(j,1-(i+1)*.5+.003+.494*uv.getY(j));
    else uv.setXY(j,.005,1-(i+1)*.5+.25);
 }
 register('inlay-'+l.id,g);
}
// A closed, level-topped stone footing. Clip vertices on shared edges
// cancel in pairs, leaving only the real outer perimeter for side faces.
function padShape(name,pad,y0,top){
 const P=[],tri=[],edges=new Map();
 const add=(a,b,c)=>{P.push(...a,...b,...c);tri.push(P.length/3-3,P.length/3-2,P.length/3-1);};
 const high=q=>[q[0],top,q[2]];
 for(const row of pad.bottom){
   const [a,b,c]=row.map(p=>[p[0],p[1]-y0-.010,p[2]]);
   add(a,c,b);add(high(a),high(b),high(c));
   for(const [u,v] of [[a,b],[b,c],[c,a]]){
     const k=[u.join('/'),v.join('/')].sort().join('|');
     if(edges.has(k))edges.delete(k);else edges.set(k,[u,v]);
   }
 }
 for(const [a,b] of edges.values()){
    add(a,b,high(b));add(a,high(b),high(a));
 }
 const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(P,3));
 g.setIndex(tri);g.computeVertexNormals();return register(name,g);
}
const arr=v=>v.map(x=>+x.toFixed(9));
const anchors={},proofs=[];
for(const [i,s] of cfg.sites.entries()){
 const loc=study.links[i],receipt=survey.links[i],site=s.key;
 assert(site===loc.id&&receipt.title===loc.title&&loc.targetSHA256===receipt.targetSHA256);
 assert.equal(digest(loc.matrix),receipt.frameSHA256);
 const M=new T.Matrix4().fromArray(loc.matrix),center=new V().setFromMatrixPosition(M);
 assert(Math.abs(M.determinant()-1)<1e-7);
 anchors[site]=loc.matrix;
 const [foot,...bench]=loc.pads,base=foot.hi-center.y+.098;
 const benchBase=bench.length?Math.max(...bench.map(f=>f.hi))-center.y+.079:0;
 for(const f of loc.pads)padShape(site+'-'+f.name,f,center.y,f===foot?base:benchBase);
 for(const lod of ['near','far']){
   const near=lod==='near';
   const put=(id,mesh,paint,xyz,size=[1,1,1],rot=[0,0,0])=>{
     assert(materials[paint]&&shapes[mesh]&&size.every(v=>v>0));
     const local=new T.Matrix4().compose(new V(...xyz),new T.Quaternion().setFromEuler(new T.Euler(...rot)),new V(...size));
     items.push({site,lod,id,mesh,paint,local:arr(local.elements)});
   };
   const box=(id,paint,xyz,size,r)=>put(id,'beam',paint,xyz,size,r);
   const h=base+s.postM;
   for(const f of loc.pads)put('foot.'+f.name,site+'-'+f.name,'stone',[f.x,0,0]);
   box('mast','timber',[0,(base+h-.16)/2,0],[.147,h-.16-base+.018,.125]);
   box('foot.cap','edge',[0,base+.021,0],[.363,.057,.327]);
   box('socket','ribs',[0,base+.134,0],[.206,.225,.194]);
   box('corbel','wood',[0,h-.249,0],[.39,.098,.179]);
   if(near){
     for(const [k,dy] of [[0,.063],[1,.228],[2,.277]]){
       box('socket.ring.'+k,k===1?'edge':'warm',[0,base+dy,0],[.224,.039,.204]);
     }
     for(const side of [-1,1]){
       box('mast.reveal.'+side,'endgrain',[side*.051,(base+h)/2,0],[.01,s.postM-.598,.14]);
       box('corbel.knee.'+side,'warm',[side*.147,h-.37,0],[.297,.061,.104],[0,0,side*.73]);
     }
     box('corbel.trim','edge',[0,h-.279,0],[.412,.029,.195]);
     box('route.band','red',[0,h-.515,0],[.181,.09,.162]);
     box('route.copper','edge',[0,h-.515,0],[.186,.026,.165]);
     box('crest','edge',[0,h-.616,0],[.091,.091,.139],[0,0,Math.PI/4]);
     box('crest.core',s.paint,[0,h-.616,0],[.057,.057,.146],[0,0,Math.PI/4]);
   }
   put('arrow',near?'carved':'plain','endgrain',[0,h,0]);
   box('panel',s.paint,[-.078,h,0],[1.174,.382,.149]);
   for(const side of [-1,1]){
     put('legend.'+side,'inlay-'+site,'lettering',[-.078,h,side*.0745],[1,1,1],[0,side===1?0:Math.PI,0]);
     put('tip.'+side,'point',s.paint,[0,h,side*.074]);
     if(near)put('feather.'+side,'feather','wall',[0,h,side*.089]);
   }
   if(near){
     for(const x of [-.64,.484]){
       put('rivet.'+x,'boss','edge',[x,h,0],[.013,.162,.013],[Math.PI/2,0,0]);
     }
     box('head.rail','wood',[-.069,h+.223,0],[1.21,.063,.172]);
     box('head.cap','ridge',[-.069,h+.258,0],[1.239,.037,.217]);
     box('head.copper','edge',[-.069,h+.278,0],[1.235,.013,.198]);
   }
   if(s.seat){
     // Original M03 logs are reused horizontally. Adjust the two level
     // timber crosspieces to the measured toe tops. Keep the seat visual.
     for(const [j,pad] of bench.entries()){
       box('rest.trestle.'+j,'timber',[pad.x,benchBase+.019,0],[.112,.056,.488]);
       box('rest.batten.'+j,'warm',[pad.x,benchBase+.177,0],[.106,.069,.473]);
     }
     if(near)for(const side of [-1,1]){
       const pos=[1.36,benchBase+.108,side*.137],scale=[.61,1.084,.61],rot=[0,0,Math.PI/2];
       put('rest.log.'+side,'log','timber',pos,scale,rot);
       put('rest.ends.'+side,'grain','endgrain',pos,scale,rot);
     }
     else box('rest.beam','timber',[1.36,benchBase+.106,0],[1.10,.153,.38]);
     if(near){
       for(const j of [-1,0,1])box('rest.plank.'+j,j===0?'warm':'endgrain',[1.36,benchBase+.235,j*.154],[1.165,.062,.146]);
       for(const [j,f] of bench.entries()){
          box('rest.strap.'+j,'ribs',[f.x,benchBase+.237,0],[.049,.065,.468]);
          for(const side of [-1,1])put('rest.bolt.'+j+'.'+side,'boss','edge',[f.x,benchBase+.269,side*.154],[.016,.01,.016]);
       }
     }else box('rest.plank','endgrain',[1.36,benchBase+.235,0],[1.165,.064,.455]);
   }
   const rows=items.filter(r=>r.site===site&&r.lod===lod),b=new T.Box3(),world=new T.Box3();
   assert.equal(new Set(rows.map(r=>r.id)).size,rows.length);
   let triangles=0,tip=-Infinity;
   for(const r of rows){
     const g=shapes[r.mesh],m=new T.Matrix4().fromArray(r.local);
     triangles+=g.indices.length/3;
     for(const j of g.indices){
       const v=new V().fromArray(g.positions,3*j).applyMatrix4(m);
       b.expandByPoint(v);if(r.id==='arrow')tip=Math.max(tip,v.x);
       world.expandByPoint(v.applyMatrix4(M));
     }
   }
   const e=loc.shape;
   assert(b.min.x>=e.min&&b.max.x<=e.max&&Math.max(-b.min.z,b.max.z)<e.halfWidth);
   assert(world.max.y<Math.max(...loc.pads.map(f=>f.hi))+2.42);
   assert(tip>.96&&tip<.99);
   const direction=new V(1,0,0).transformDirection(M),toGoal=new V(...loc.destination).sub(center).setY(0).normalize();
   assert(direction.distanceTo(toGoal)<1e-7);
   assert((i===0&&direction.z<-.98)||(i===1&&direction.x<-.97));
   const size=arr(b.getSize(new V()).toArray());
   proofs.push({site,lod,title:loc.title,parts:rows.length,triangles,sizeM:size,
     stationSideRest:s.seat,direction:i?'west':'north',aimErrorDeg:+(direction.angleTo(toGoal)*180/Math.PI).toFixed(6),
     twoSidedReadable:rows.filter(r=>r.paint==='lettering').length===2,footCount:loc.pads.length,
     worldBoundsSHA256:digest(arr([...world.min.toArray(),...world.max.toArray()]))});
 }
}
assert.deepEqual(new Set(items.map(r=>r.mesh)),new Set(Object.keys(shapes)));
assert.deepEqual(new Set(items.map(r=>r.paint)),new Set(Object.keys(materials)));
const all={schema:'windstars.east-walk.geometry.1',scope:cfg.scope,base:cfg.base,approved:false,collision:false,lights:0,
 surveySHA256:survey.privateSurveySHA256,atlasSHA256:ink,configSHA256:digest(cfg),anchors,geometry:shapes,materials,items};
const bytes=Buffer.from(JSON.stringify(all));
const proof={geometrySHA256:hash(bytes),atlasSHA256:ink,surveySHA256:survey.privateSurveySHA256};
const loadImage=async b=>canvas.loadImage(b);
const open=opts=>openWaymarks(T,{bytes,atlas:image.bytes,proof,reviewOnly:true,lod:'near',loadImage,...opts});
await assert.rejects(open({reviewOnly:false}),/Review-only/);
await assert.rejects(open({lod:'medium'}),/Unsupported/);
await assert.rejects(open({atlas:Buffer.concat([image.bytes,Buffer.from('!')])}),/changed/);
await assert.rejects(open({proof:{...proof,surveySHA256:'f'.repeat(64)}}),/Stale/);
const batches=[];
for(const lod of ['near','far']){
 const {group,release}=await open({lod});
 const view=new T.Scene();view.add(group);view.updateMatrixWorld(true);
 const seen=new Set(),meshes=new Set(),paints=new Set(),shared=new Set();
 const rows=items.filter(r=>r.lod===lod);
 let err=0,total=0;
 const faceChecks=[];
 for(const inst of group.children){
   assert(inst.isInstancedMesh&&!inst.isLight);
   const names=inst.userData.ids;
   if(new Set(names.map(k=>k.split('/')[0])).size===2)shared.add(inst);
   meshes.add(inst.geometry);paints.add(inst.material);
   for(let i=0;i<inst.count;i++){
     const m=new T.Matrix4();inst.getMatrixAt(i,m);
     const id=names[i],r=rows.find(q=>q.site+'/'+q.id===id);assert(r&&!seen.has(id));
     assert.equal(r.paint,inst.material.name);
     const expected=new T.Matrix4().fromArray(anchors[r.site]).multiply(new T.Matrix4().fromArray(r.local));
     err=Math.max(err,...m.elements.map((v,j)=>Math.abs(v-expected.elements[j])));
     seen.add(id);total+=inst.geometry.index.count/3;
     if(r.paint==='lettering')faceChecks.push({inst,i,m,id});
   }
 }
 for(const {inst,i,m,id} of faceChecks){
   const normal=new V(0,0,1).transformDirection(m);
   for(const x of [-.32,0,.32]){
     const origin=new V(x,0,0).applyMatrix4(m).addScaledVector(normal,1.5);
     const q=new T.Raycaster(origin,normal.clone().negate(),0,2).intersectObject(view,true)[0];
     assert(q&&q.object===inst&&q.instanceId===i,'Occluded label '+id);
   }
 }
 assert.equal(seen.size,rows.length);assert(err<.00002);
 assert.equal(total,proofs.filter(q=>q.lod===lod).reduce((a,b)=>a+b.triangles,0));
 assert(shared.size>=4&&[...paints].filter(p=>p.map).length===1);
 batches.push({lod,objects:rows.length,triangles:total,instancedDraws:group.children.length,sharedDrawsBetweenSites:shared.size,
   sharedTextures:1,materials:paints.size,meshTypes:meshes.size,maxTransformErrorM:err,labelFirstHits:faceChecks.length*3});
 release();release();assert.equal(view.children.length,0);
}
assert(batches[1].triangles<batches[0].triangles*.64);
const recipes=cfg.originalRecipes.map((name,i)=>{
 assert.equal(digest(original(name)),survey.nativeRecipes[i]);
 const source='studio/examples/m02/'+name+'.json';
 assert.equal(sha(file(source)),pins.pinned[source]);
 return save(name+'.json',readFileSync(file(source)));
});
assert.equal(save('east-geometry.json',bytes),proof.geometrySHA256);
save('east-parameters.json',cfg);
save('east-build.json',{base:pins.four,m03Art:pins.m03Art,r4:pins.r4,scope:cfg.scope,...proof,configSHA256:digest(cfg),
    fontSHA256:image.font,originalRecipeBytesSHA256:recipes,appliedNativeFootprints:true,forms:proofs,batches,
    rejectedChanges:rejects.length,blockedOpenCases:4,sceneReleased:true,addedColliders:0,lights:0,newRailsM:0,
    appliedToOfficialMap:false,studioRegistration:false,art:'HOLD',hostPlaythrough:'NOT RUN',device:'NOT RUN'});
console.log('BATCH PASS',proof.geometrySHA256);
console.log('SHARED',JSON.stringify(batches));
for(const row of proofs)console.log(row.site,row.lod,row.parts,row.triangles,row.sizeM);
