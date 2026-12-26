// R20 private single-service check. Recover only the verified three-service
// stick directions. Never write avatar coordinates, time or contacts.
import {readFileSync as read} from 'node:fs';
import {createHash} from 'node:crypto';
import assert from 'node:assert/strict';
const sha=b=>createHash('sha256').update(b).digest('hex');
export function reconstruct(file,goals,V) {
  const q=JSON.parse(read(file+'.json')),raw=JSON.parse(read(file+'.trace'));
  assert.equal(q.which,'silver');assert.equal(q.mode,'on');
  assert.equal(raw.length,q.ticks);assert.equal(sha(JSON.stringify(raw)),q.trace);
  const steps=[],exit=q.snaps.find(row=>row.k==='exit-end').xyz;
  assert.equal(q.stops.length,goals.length);
  for(const [k,stop] of q.stops.entries()){
    const [label,x,z]=goals[k];assert.equal(label,stop.label);
    while(steps.length<stop.tick){
      const j=steps.length,t=raw[j];
      assert.equal(t[4],label);assert.equal(t[5],stop.way);
      const p=j?raw[j-1][0]:exit,dx=x-p[0],dz=z-p[2],d=Math.hypot(dx,dz);
      const input=d<.055?[0,0,0]:new V(dx,0,dz).normalize().multiplyScalar(d<.30?.45:.78).toArray();
      steps.push(input);
    }
  }
  assert.equal(steps.length,q.ticks);assert.equal(sha(JSON.stringify(steps)),q.controls);
  return {steps,digest:q.controls,owner:q.owner,source:q.trace};
}
export function recover(dir,goals,V){
  assert(/^\.\.\/private\/[a-z0-9-]+$/.test(dir));
  const one=reconstruct(dir+'/silver-on',goals,V),three=reconstruct(dir+'/joint-on',goals,V);
  assert.equal(one.owner,'silver');assert.equal(three.owner,'joint');
  assert.equal(one.steps.length,three.steps.length);
  let count=0,first=null,last=null,max=0;
  for(const [i,v] of three.steps.entries()){
    const [x,y,z]=one.steps[i],d=Math.hypot(v[0]-x,v[1]-y,v[2]-z);
    if(d===0)continue;
    count++;first??=i;last=i;max=Math.max(max,d);
  }
  return {input:three.steps,info:{from:'joint-on',source:three.source,digest:three.digest,
    single:one.digest,originalFeedbackDifference:{count,first,last,max}}};
}
