 // In a paired frame, reconstruct every submitted static instance by its
 // original parent, geometry, material and all 16 local Float32 words.
 // Compare non-target identities in order and count any crossings of a
 // live/untagged object. Audit source vs submitted data independently.
 const queues=new WeakMap();
 const family=(o,geo)=>{
   if(o.isInstancedMesh||geo.type!=='BoxGeometry')return 'other';
   let top=o;
   while(top.parent?.parent)top=top.parent;
   if(top.name==='m02.return.foothill.s43.turnout')return 'rail';
   if(top.name==='m02.ridge-tide'||top.name==='m02.lift-field.manual')return 'tower';
   if(top.name==='m02.ridge-tide.exchange.physical-lab')return 'yard';
   return 'other';
 };
 const bits=a=>new Uint32Array(a.buffer,a.byteOffset,a.length).join('.');
 const equal=(a,b)=>a.length===b.length&&a.every((v,i)=>Object.is(v,b[i]));
 function witness(L,cam,geo,mat,o,calls,tri){
   let q=queues.get(L);
   if(!q){
     q={rows:[],camera:[...cam.matrixWorldInverse.elements,...cam.projectionMatrix.elements],before:0};
     queues.set(L,q);
   }
   const proxy=o.name.startsWith('p0-132/'),tag=!!o.userData.wsStatic132;
   const kind=proxy?o.name.slice(7):family(o,geo);
   const row={o,geo,mat,calls,tri,kind,proxy,tag,before:q.before,world:o.matrixWorld.elements.slice()};
   if(proxy||tag){
     check(calls===1&&tri===(proxy?o.count:1)*12&&!o.castShadow&&!o.receiveShadow&&
       mat.isMeshLambertMaterial&&!mat.transparent&&mat.depthTest&&mat.depthWrite,'box state');
     row.parent=o.parent;
     row.local=proxy?o.instanceMatrix.array.slice():new Float32Array(o.matrix.elements);
     row.host=o.parent.matrixWorld.elements.slice();
     if(proxy)check(o.isInstancedMesh&&row.local.length===16*o.count&&equal(row.host,row.world),'instance host');
   }else{
     if(o.isInstancedMesh){
       row.stream=o.instanceMatrix.array.slice(0,16*o.count);
       row.colors=o.instanceColor?.array.slice(0,3*o.count);
     }
     q.before++;
   }
   q.rows.push(row);
 }
 function verifySource(base,L){
   const a=queues.get(base),b=queues.get(L);
   check(equal(a.camera,b.camera),'view matrix');
   const groups={},pool=new Map(),rest=[],originals=new Map(),expanded=[];
   for(const [list,col] of [[a.rows,0],[b.rows,1]])for(const item of list){
     const group=groups[item.kind]??=[0,0,0,0];
     group[col]+=item.calls;group[2+col]+=item.tri;
   }
   for(const item of a.rows){
     check(!item.proxy,'unexpected A instance');
     if(!item.tag){rest.push(item);continue}
     const key=bits(item.local),bucket=pool.get(key)??[];
     bucket.push(item);pool.set(key,bucket);
     originals.set(item.o,item);
   }
   let n=0,packed=0,crossings=0,loose=0,components=0,stableNative=0;
   for(const item of b.rows){
     if(!item.proxy&&!item.tag){
       const src=rest[n++];
       check(src&&src.o===item.o&&src.mat===item.mat&&src.geo===item.geo&&src.tri===item.tri&&
          equal(src.world,item.world),'unchanged object order '+n);
       if(src.stream){
         check(item.stream&&equal(src.stream,item.stream)&&equal(src.colors??[],item.colors??[]),'native data');
         stableNative+=src.stream.length/16;
       }
       continue;
     }
     for(let i=0;i<item.local.length;i+=16){
       const bucket=pool.get(bits(item.local.subarray(i,i+16)));
       const at=bucket?.findIndex(x=>x.parent===item.parent&&x.mat===item.mat&&x.geo===item.geo&&
         x.kind===item.kind&&(item.proxy||x.o===item.o));
       check(at>=0,'instance membership '+item.kind);
       const [src]=bucket.splice(at,1);
       check(equal(src.host,item.host)&&originals.delete(src.o),'parent, duplicate or transform');
       crossings+=+(src.before!==item.before);
       if(item.proxy){packed++;components+=16}
       else{check(equal(src.world,item.world),'original transform');loose++}
       expanded.push(src.o);
     }
   }
   check(n===rest.length&&!originals.size&&expanded.length===new Set(expanded).size,'lost source or duplicate');
   check(!crossings,'crossed '+crossings+' live or untagged items');
   const sum=[0,1,2,3].map(i=>Object.values(groups).reduce((s,v)=>s+v[i],0));
   check(equal(sum,[base.calls,L.calls,base.tri,L.tri])&&base.tri===L.tri,'GL accounting');
   check(packed===(L.stats?.packed??0)&&L.proxy===(L.stats?.batches??0),'batch count');
   return {packed,components,loose,crossings,unchanged:n,stableNative,groups};
 }
