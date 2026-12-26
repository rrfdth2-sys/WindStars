// Test-only additions to a pinned native driver. No world time or control override.
import assert from 'node:assert/strict';
import {createHash} from 'node:crypto';
import {attachProbe} from './profile.mjs';
const single=(s,a,b)=>{assert.equal(s.split(a).length,2,a);return s.replace(a,()=>b)};
export function instrument(arm,lane){
 return 'code=(await import('+JSON.stringify(import.meta.url)+')).adapt(code,'+JSON.stringify(arm)+','+JSON.stringify(lane)+');';
}
export function adapt(code,arm,lane){
 const edit=(a,b)=>code=single(code,a,b);
 edit("const flags = {", 'const inspect73=await import('+JSON.stringify(import.meta.url)+');\n'+
  'const tap73=globalThis.__tap73=inspect73.start(report,'+JSON.stringify(arm)+','+JSON.stringify(lane)+');\nconst flags = {');
 edit("      name: 'pinned-r8-world',","      name: 'pinned-r8-world',\n      transform(s,id){return tap73.patch(s,id,req)},");
 edit("  meter.arm();","  meter.arm();tap73.attach(phys.world,canvas);");
 edit("  report.state67=","  tap73.finish();report.state67=");
 if(lane==='probe')edit('      meter.end(performance.now()', '      __inspect73();meter.end(performance.now()');
 if(lane==='fault'){
   const i=code.indexOf('        tick(257);'),j=code.indexOf('        report.end72=',i);assert(i>0&&j>i);
   edit(code.slice(i,j),`        tick(39);assert(q().lock&&q().v>0&&report.ticks===1684&&!p0().fallback&&p0().active===106);
        tick(8);assert(firstFallback?.tick===1685&&p0().active===7784&&q().lock&&!q().door&&q().v>0&&q().seat.phase==="seated"&&keysOK()===8);
        assert.equal(p0().fallback,"dock55-unexpected-coSetHalfExtents");
`);
 }
 return code;
}
// Keep the order and short circuit of every original boolean sub-expression.
// Store only those actually reached in the release transaction.
export function predicates(source,ts){
 const ast=ts.createSourceFile('coach.ts',source,ts.ScriptTarget.Latest,true,ts.ScriptKind.TS);
 const ranges=[];
 function test(n,scope){
   if(ts.isParenthesizedExpression(n))return test(n.expression,scope);
   if(ts.isPrefixUnaryExpression(n)&&n.operator===ts.SyntaxKind.ExclamationToken&&ts.isParenthesizedExpression(n.operand))
     return test(n.operand,scope);
   if(ts.isBinaryExpression(n)&&[ts.SyntaxKind.AmpersandAmpersandToken,ts.SyntaxKind.BarBarToken].includes(n.operatorToken.kind)){
     test(n.left,scope);test(n.right,scope);return;
   }
   if(ts.isConditionalExpression(n)){test(n.condition,scope);test(n.whenTrue,scope);test(n.whenFalse,scope);return}
   const i=n.getStart(ast),j=n.getEnd(),{line,character}=ast.getLineAndCharacterOfPosition(i);
   // Nested safe() callbacks have their own conditions. Do not double-wrap.
   if(n.getText(ast).includes('safe(()=>'))return;
   ranges.push({i,j,key:scope+'@'+(line+1)+'.'+(character+1),value:n.getText(ast)});
 }
 function walk(n,scope){
   if(ts.isFunctionDeclaration(n))scope=n.name?.text;
   if(['run','stopped','openOK'].includes(scope)){
     if(ts.isIfStatement(n))test(n.expression,scope);
     if(ts.isVariableDeclaration(n)&&n.name.getText(ast)==='returned')test(n.initializer,scope);
   }
   ts.forEachChild(n,c=>walk(c,scope));
 }
 walk(ast);
 let last=source.length;
 for(const {i,j,key,value} of ranges.sort((a,b)=>b.i-a.i)){
   assert(j<=last&&i<j);last=i;
   source=source.slice(0,i)+'globalThis.__tap73.pred('+JSON.stringify(key)+','+JSON.stringify(value)+',('+value+'))'+source.slice(j);
 }
 source=single(source,'function run(event:Scope72,fn:()=>void){','function run(event:Scope72,fn:()=>void){globalThis.__tap73.begin(event.kind,rig.tick);');
 source=single(source,'const loc=vec(a.translation()),rot=a.rotation(),next=a.nextRotation();',
   'const loc=vec(a.translation()),rot=a.rotation(),next=a.nextRotation();globalThis.__tap73.vector(i,a,arrival72,returned,rig.tick);');
 return source;
}
export function start(report,arm,lane){
 const store=report.test73={arm,lane,first:0,reuses:0,replayed:0,ordered:0,positive:0,occupied:0,invalidated:0,
   shadowQueries:0,shadowHits:0,stepped:0,rel:[],vectors:[],q:{}};
 let live=false,observed=0,release=false,last=[],segment=null,canvas,world;
 const trace=createHash('sha256'),queries=createHash('sha256');
 function patch(s,id,req){
  if(lane==='probe')return;
  if(id.endsWith('/world/p0-coach67.ts')&&arm==='C'&&lane==='trip')return predicates(s,req('typescript'));
  if(!id.endsWith('/cartography/m02-transfer-travel.ts')||arm==='A')return;
  s=single(s,'if(valid&&sample)return sample;',`
    globalThis.__tap73.before(tick,physical,!!sample,valid);
    if(valid&&sample){globalThis.__tap73.reuse(tick,physical,sample);return sample;}
    globalThis.__tap73.open(tick,valid);`);
  s=single(s,'const live=physical.feedback("east");','const live=physical.feedback("east");globalThis.__tap73.close(tick,live,valid);');
  return s;
 }
 function attach(w,c){
  canvas=c;world=w;
  if(lane==='probe')return attachProbe(w,report,c);
  for(const name of ['castRay','castRayAndGetNormal','castShape','intersectionWithShape']){
   const orig=w[name];
   w[name]=function(...a){
    const r=orig.apply(this,a);
    if(!segment&&!(lane==='shadow'&&report.ticks>=686))return r;
    const arg=name==='intersectionWithShape'?a.slice(0,3):name==='castShape'?a.slice(0,7):a.slice(0,3);
    const end=name==='intersectionWithShape'?r?.handle:[r?.collider?.handle,r?.timeOfImpact??r?.time_of_impact,r?.normal??r?.normal1,r?.normal2,r?.witness1,r?.witness2,r?.featureType,r?.featureId];
    const data=JSON.stringify([name,arg,end]);
    if(lane==='shadow'&&report.ticks>=686){
      queries.update(data+'\n');
      const z=store.q[name]??={reads:0,hits:0};z.reads++;if(r)z.hits++;
    }
    if(segment)segment.push([data,!!r]);
    return r;
   };
  }
 }
 const inspect=t=>lane==='shadow'||lane==='trip'&&(t%19===0||t>=1857&&t<=1872||t>=3838);
 return {
   patch,attach,
   open(tick,ok){if(ok&&inspect(tick))segment=[];else segment=null},
   close(tick,answer,valid){
     if(valid){store.first++;if(answer.occupied.length)store.occupied++}
     if(tick===1685&&lane==='fault'&&!valid)store.invalidated++;
     last=segment;segment=null;
   },
   before(tick,physical,cached,valid){
     if(lane==='fault'&&tick===1685&&cached&&valid&&!store.edited){
       const gate=physical.travel.passenger.group[1].collider(15),h=gate.halfExtents();
       assert.equal(canvas.__p0SealedRead().active,106);
       gate.setHalfExtents({...h,x:h.x+.01});
       const x=canvas.__p0SealedRead();assert.equal(x.fallback,'dock55-unexpected-coSetHalfExtents');
       assert.equal(x.active,7784);gate.setHalfExtents(h);store.edited=tick;
     }
   },
   reuse(tick,physical,sample){
     assert.notEqual(tick,store.edited);store.reuses++;
     if(!inspect(tick))return;
     assert(last?.length);const count=canvas.__p0SealedRead().fullIndexes;
     segment=[];const native=physical.feedback('east');const current=segment;segment=null;
     assert.equal(canvas.__p0SealedRead().fullIndexes,count);
     assert.deepEqual(native,sample);assert.deepEqual(current,last);
     store.replayed++;store.ordered+=current.length;
     store.positive+=current.filter(x=>x[1]).length;
     if(native.occupied.length)store.nonemptyReplay=(store.nonemptyReplay??0)+1;
     const k=store.byTick??={};k[tick]=(k[tick]??0)+current.length;
     trace.update(JSON.stringify([tick,native,current])+'\n');
   },
   begin(k,t){release=k==='release';if(release)store.releaseTick=t},
   pred(key,expression,value){
     if(release)store.rel.push([key,expression,!!value]);
     return value;
   },
   vector(i,a,arrival,returned,tick){
     if(!release)return;
     const v=a.linvel(),u=arrival?.velocity,l=a.translation(),n=a.nextTranslation();
     const speed=Math.hypot(v.x,v.y,v.z),omega=a.angvel();
     store.vectors.push({i,tick,returned:!!returned,age:arrival&&tick-arrival.tick,
       estimate:u?.toArray(),readback:[v.x,v.y,v.z],speed,estimated:u?.length(),
       delta:u&&Math.hypot(v.x-u.x,v.y-u.y,v.z-u.z),pendingM:Math.hypot(l.x-n.x,l.y-n.y,l.z-n.z),
       omega:Math.hypot(omega.x,omega.y,omega.z),fixed:a.isFixed()});
   },
   finish(){
     store.orderDigest=trace.digest('hex');store.queryDigest=queries.digest('hex');
     if(lane==='fault')assert(store.invalidated>0&&store.edited===1685);
     if(lane==='trip'&&arm==='C')assert(store.rel.length&&store.vectors.length);
     if(lane==='shadow'&&arm==='B')assert(store.reuses>0&&store.replayed===store.reuses);
     if(lane==='trip'||lane==='shadow')assert(arm==='A'||store.first>200&&store.reuses>1000);
   }
 };
}
