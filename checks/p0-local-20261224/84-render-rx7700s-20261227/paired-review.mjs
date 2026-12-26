// Offline verification of all three exported reports, including the known partial second sample.
import {readFileSync as read} from 'node:fs';
import {createHash} from 'node:crypto';
import assert from 'node:assert/strict';
const get=k=>JSON.parse(read(k+'.json','utf8'));
const base=get('trace'),fixed=get('fixed'),live=get('live');
const sum=v=>v.reduce((n,x)=>n+x,0),round=n=>+n.toFixed(4);
function verify(x){
 assert.equal(x.web,base.web);assert.equal(x.launcher,base.launcher);
 const realtime=x.tag==='r3';
 const files=realtime?['live-guard.py','live-focus.mjs','live.mjs']:['focus-guard.py','focus.mjs','paired.mjs'];
 assert.deepEqual(Object.keys(x.checks),files);
 for(const k of files)assert.equal(createHash('sha256').update(read(k)).digest('hex'),x.checks[k],k);
 const s=x.stock;
 assert.equal(s.to-s.from+1,s.n);assert.equal(s.n,s.intervals.length);
 assert.equal(round(s.n*1000/sum(s.intervals)),s.fps);
 assert.equal(s.intervals.slice().sort((a,b)=>a-b)[Math.ceil(.95*s.n)-1],s.p95);
 const col=(r,k)=>r[x.columns.indexOf(k)],metric=(g,k)=>g[x.groupColumns.indexOf(k)];
 const all=[],lanes=[[],[],[]];
 for(const w of Object.values(x.windows)){
  assert.equal(w.rows.length,w.n);let good=0;
  for(const [i,r] of w.rows.entries()){
   assert.equal(col(r,'serial'),w.rows[0][0]+i);
   assert(r.length===x.columns.length&&r.every(Number.isSafeInteger)&&r.every(z=>z>=0));
   const complete=!col(r,'topology')&&col(r,'same')+col(r,'changed')===(realtime?col(r,'members'):x.plan.nodes)&&col(r,'changed')===1&&col(r,'skyExact')===1&&col(r,'matchedViews')===2&&col(r,'binds')===2&&!col(r,'bindDiff')&&!col(r,'unexplained');
   if(complete&&!col(r,'versions'))good++;
   if(realtime){assert(complete);assert.equal(col(r,'moves')>0,col(r,'versions')>0)}
   all.push(r);
  }
  assert.equal(good,w.full);
  for(const k of ['draw','tri'])assert.equal(sum(w.rows.map(r=>col(r,k))),sum(Object.values(w.groups).flat().map(g=>metric(g,k))));
  for(const pass of Object.values(w.groups))for(const [j,g]of pass.entries()){
   assert(g.length===x.groupColumns.length&&g.every(Number.isSafeInteger)&&g.every(z=>z>=0));
   assert.equal(metric(g,'key'),sum(['version','space','shape','other'].map(k=>metric(g,k))));
   if(realtime){
    assert(!metric(g,'unsafe')&&metric(g,'eligible')>=metric(g,'outside')&&metric(g,'outside')<=metric(g,'reject'));
    if(j===2)assert(!sum(g));
   }
   lanes[j].push(g);
  }
 }
 const total=Object.fromEntries(x.columns.slice(2).map(k=>[k,sum(all.map(r=>col(r,k)))]));
 const byRoot=lanes.map(a=>Object.fromEntries(x.groupColumns.map(k=>[k,sum(a.map(g=>metric(g,k)))])));
 return {frames:all.length,stableIncludingInstanceVersion:sum(Object.values(x.windows).map(w=>w.full)),total,byRoot};
}
const a=verify(fixed),b=verify(live);assert.equal(a.stableIncludingInstanceVersion,20);assert.equal(b.stableIncludingInstanceVersion,88);
assert.equal(b.total.members,1466300);assert.equal(b.total.binds,200);
for(const breakIt of [t=>t.windows.stillPairs.rows[0][7]++,t=>t.windows.turnPairs.rows[0][10]++,t=>t.windows.afterPairs.groups.screen[0][15]++,t=>t.windows.walkPairs.groups.shadow[0][4]++]){const bad=structuredClone(live);breakIt(bad);assert.throws(()=>verify(bad))}
const times=[...base.native.rows.map(r=>r.at(-1)),...fixed.stock.intervals,...live.stock.intervals];
console.log(JSON.stringify({fixed:a,live:b,stockOnly:{n:times.length,fps:round(1000*times.length/sum(times)),p95:times.slice().sort((a,b)=>a-b)[Math.ceil(.95*times.length)-1],slow:times.filter(x=>x>100).length}},null,2));
