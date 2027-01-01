// Pure coordinates from the shipping donor lane. Never change connection, route or authority.
import {readFileSync as read} from 'node:fs'
import {join} from 'node:path'
import {createHash} from 'node:crypto'
import assert from 'node:assert/strict'
const source=join(process.argv[6],process.argv[7]==='B'?'../../source/coach':'../source/coach')
const json=p=>JSON.parse(read(p,'utf8')), sha=p=>createHash('sha256').update(read(p)).digest('hex');
async function src(name,pin){const f=join(source,'src/cartography/'+name+'.ts');assert.equal(sha(f),pin);return import(f)}
const {compileFixedRailLane}=await src('rail-line','05d0301bf6f1ea6cabf6b0d8cf5db773172a7897fc60892552c9ea7a9a219e38');
const {railFrame,railSteels}=await src('rail-volume','8b3fa6055690198327b3f0bc90c54f62239a7586bc92dd610aba3487b087d025');
const data=(name,id)=>{const f=join(source,'studio/examples/m02/creekwind-'+name+'.json');assert.equal(sha(f),id);return json(f)};
const raw=data('return-foothill-s43.candidate','5f5974e08638741a7b9c1f745c054587e8486c4185f60a56ebbd93663ac800af');
const stock=data('south.route','01af9ed62078c029e11bfd8a07ad72c369e1d1c43675b3fe5d9fff90faa91c0f');
const old=compileFixedRailLane("main",stock.map.runs[0].edges,.16,6,0),joinM=raw.candidate.start;

assert.equal(joinM,43)
assert(!raw.authority.authorityGrant&&raw.authority.routeConnections.length===0)
export function right(d,side=.53){
 const f=railFrame(old.at(joinM+d))
 return f.p.clone().addScaledVector(f.u,.206).addScaledVector(f.right,side)
}
export function bearing(d,h=.32){
 const v=right(d+h).sub(right(d));return Math.atan2(v.x,-v.z)
}
export function locations(world){
 return [-2,-1,-.13,0,4.98,5.5,7.5].map(d=>{
  const p=right(d),yaw=bearing(d)
  return {d,p:p.toArray(),loc:world.locate(p,yaw)}
 })
}
