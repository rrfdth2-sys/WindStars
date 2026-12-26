// Static assembly unit cases. Does not run a character or modify any gameplay state.
import {createRequire} from 'node:module';
import {readFileSync as read} from 'node:fs';
import {resolve,join} from 'node:path';
import assert from 'node:assert/strict';
import {createHash} from 'node:crypto';
import {compileFunction} from 'node:vm';
const root=resolve(process.argv[2]),req=createRequire(join(root,'package.json'));
const file=read(join(root,'src/cartography/m02-transfer-native-fixture.ts'),'utf8');
assert.equal(createHash('sha256').update(file).digest('hex'),'aa7648b68f85be6c4f73900d97a6563f7e3a53c7e2bf969fe81a4c98b4784685');
const chunk=(a,b)=>{const i=file.indexOf(a),j=file.indexOf(b,i);assert(i>0&&j>i);return file.slice(i,j)};
const source=chunk(' const norm=',' function place(')+chunk(' const materials={deck:',' const joinView=');
const T=req('three'),V=T.Vector3,Q=T.Quaternion,up=new V(0,1,0);
const make=flag=>compileFunction(req('esbuild').transformSync(source,{loader:'ts',target:'node22',
 define:{'import.meta.env.VITE_WS_PRIVATE_M02_R8_COACH':JSON.stringify(flag)}}).code,
 ['T','V','Q','up','place','works','externalTerrain','closedOriginalShaftReceiverTrial','r']);
const on=make('1'),off=make('0');
const run=(fn,s,drop=.125,terrain=true,closed=true,id='m02.ridge-tide.exchange')=>{
 const rows=[],record=(id,kind,color,p,q,size)=>rows.push({id,kind,color,p,q,size});
 const original=JSON.stringify(s),t=s[0];
 fn(T,V,Q,up,record,{solids:s,approach:{end:[t.center[0],t.topY,t.center[2]],stepRiseM:drop}},terrain,closed,{id});
 assert.equal(original,JSON.stringify(s));assert.equal(rows.length,s.length);return rows;
};
let checks=0,rejected=0,untouched=0,worst=0;
for(const angle of [0,Math.PI/2,Math.PI,-1.36,Math.atan2(.35863444812834805,.9334780836290026)]){
 const forward=[Math.cos(angle),0,Math.sin(angle)],n=new V(...forward);
 const t={id:'entry',kind:'walk',center:[4,3,-1],topY:3.2,size:[.365,.4,1.45],forward};
 const solids=[t,{...t,id:'previous',center:[4.1,3,-1]},{...t,id:'deck',kind:'deck'},{...t,id:'post',kind:'bumper'},
  {...t,id:'other-tier',topY:4.2,center:[4,4,-1]}];
 const old=run(off,solids);
 for(const options of [[0],[-.01],[.151],[.125,false],[.125,true,false],[.125,true,true,'other']]){
   assert.deepEqual(run(on,solids,...options),old);rejected++;
 }
 for(const drop of [.1,.125,.15]){
   const now=run(on,solids,drop);assert.deepEqual(now.slice(1),old.slice(1));untouched+=now.length-1;
   const b=now[0];
   assert.equal(b.id,t.id);assert.equal(b.color,old[0].color);assert.equal(b.size[2],1.45);
   const end=(v,k)=>v.p.clone().add(new V(k*v.size[0]/2,v.size[1]/2,0).applyQuaternion(v.q));
   const upper=end(b,-1),lower=end(b,1);
   const error=Math.max(upper.distanceTo(end(old[0],-1)),lower.distanceTo(end(old[0],1).addScaledVector(up,-drop)),
     Math.abs(lower.clone().sub(upper).dot(n)-.365));
   assert(error<1e-10);worst=Math.max(worst,error);checks++;
 }
}
console.log(JSON.stringify({scope:'mount math only',validOrientationsAndRises:checks,unchangedNonTargets:untouched,inactiveOrInvalid:rejected,worstErrorM:worst},null,2));
