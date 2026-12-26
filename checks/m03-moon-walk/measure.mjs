// Distances use the old cartography as an independent ruler. R20 still owns physics.
import {readFileSync as read} from 'node:fs';
import {createHash} from 'node:crypto';
import assert from 'node:assert/strict';
export const railSource={commit:'3016d7acefe36c0010bb9dc8c5729e240f1d48e5',
  files:{'surface.json':'fb36699acd660d2b88583b2a67b9e09a61bdbf2c','below.json':'a1642e7bdfb9c564fe293420d612f6eeabb8eb33'}};
export function corridor(dir,tide,radius,sweep) {
  const file=tide?'below.json':'surface.json',data=read(dir+'/'+file);
  assert.equal(createHash('sha1').update('blob '+data.length+'\0').update(data).digest('hex'),railSource.files[file]);
  const runs=[],ids=[],pattern=tide?/^T0[1-5]$/:/^N0[1-8]$/;
  for(const [id,rows] of Object.entries(JSON.parse(data))){
    if(!pattern.test(id))continue;
    ids.push(id);let a=[0,0,0,0],prev;
    for(let i=0;i<rows.length;i+=4){
      a=a.map((n,j)=>n+rows[i+j]);const [s,x,y,z]=a.map(n=>n/1e4);
      if(prev){
        const dx=x-prev.x,dz=z-prev.z;
        runs.push({id,...prev,dx,dz,ds:s-prev.s,den:dx*dx+dz*dz});
      }
      prev={x,z,s};
    }
  }
  assert.equal(ids.length,tide?5:8);assert(runs.every(r=>r.den>0));
  function nearest([x,y,z]){
    let s,id,along,best=Infinity;
    for(const r of runs){
      const a=x-r.x,b=z-r.z;
      const t=Math.max(0,Math.min(1,(a*r.dx+b*r.dz)/r.den));
      const d=(a-r.dx*t)**2+(b-r.dz*t)**2;
      if(d<best){best=d;s=r.s+t*r.ds;id=r.id;along=[r.x+t*r.dx,r.z+t*r.dz]}
    }
    return {id,s,along,gap:Math.sqrt(best)-sweep-radius};
  }
  return {ids,nearest,segments:runs.length};
}
// XZ clearance to the actual parked Rapier cuboid. The two berths are level.
export function parkedGap([x,y,z],body,radius){
  const {center:[a,b,c],half:[hx,hy,hz],rotation:[u,v,w,k]}=body;
  assert(Math.hypot(u,w)<.0001);
  const dx=x-a,dz=z-c,cos=1-2*v*v,sin=2*v*k;
  return Math.hypot(Math.max(0,Math.abs(dx*cos-dz*sin)-hx),Math.max(0,Math.abs(dx*sin+dz*cos)-hz))-radius;
}
export const horizontal=([x,y,z],[[a,b,c],[d,e,f]],radius=0)=>
  Math.hypot(Math.max(0,a-x,x-d),Math.max(0,c-z,z-f))-radius;
export const length=(a,b)=>Math.hypot(...a.map((v,i)=>v-b[i]));
export function summarise(points,radius,sweep,track,body,post){
  const rail=points.map(track.nearest);
  const gap=points.map(p=>parkedGap(p,body,radius)),sign=points.map(p=>horizontal(p,post,radius));
  const min=v=>{const value=Math.min(...v),index=v.indexOf(value);return {value,index,xyz:points[index]}};
  const d=points.slice(1).map((p,i)=>length(points[i],p));
  const nearest=min(rail.map(q=>q.gap));Object.assign(nearest,rail[nearest.index]);
  return {samples:points.length,metres:d.reduce((a,b)=>a+b,0),maxStep:Math.max(...d),deltaM:length(points.at(-1),points[0]),
    rail:{ids:track.ids,segments:track.segments,radius,sweep,nearest,countBelow080:rail.filter(q=>q.gap<.80).length},
    parked:min(gap),signPost:min(sign)};
}
