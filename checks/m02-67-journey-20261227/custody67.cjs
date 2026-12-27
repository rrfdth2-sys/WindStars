// Independent read-only checks. This program neither starts nor releases a game.
const fs=require('node:fs'), path=require('node:path'), zlib=require('node:zlib'),
    crypto=require('node:crypto'), assert=require('node:assert/strict');
const base=__dirname,dir=process.argv[2],file=(d,n)=>fs.readFileSync(path.join(d,n)),
    load=(d,n)=>JSON.parse(file(d,n)),sha=()=>crypto.createHash('sha256'),
    hash=b=>sha().update(b).digest('hex'),roll=h=>h.copy().digest('hex');
const root=path.join(base,'raw'),run=load(root,'run.json'),pins=load(root,'pins.json');
const session='f6901f78-5b01-48ce-87fe-f6baa69bb4fd';
assert.equal(run.session.id,session);
assert.equal(run.source,pins.source);
const ledger=JSON.parse(zlib.gunzipSync(file(root,'ledger.json.gz')));
const previous=fs.readdirSync(base).filter(f=>/^prefix-[0-9]+\.json$/.test(f)).map(f=>load(base,f));
for(const e of previous)assert(e.session===session && e.sameSession && e.captured<=run.captured);
let records=0,rd=sha(),nd=sha(),parts=0,seen=0;
for(const [name,n,length,packed,flat]of run.chunks){
 const b=file(root,name),s=zlib.gunzipSync(b);
 assert.equal(name,'steps-'+String(records+1).padStart(5,'0')+'.jsonl.gz');
 assert.equal(b.length,length);assert.equal(hash(b),packed);assert.equal(hash(s),flat);
 assert.equal(s[s.length-1],10);
 const lines=s.toString('utf8').split('\n');assert.equal(lines.pop(),'');assert.equal(lines.length,n);
 for(const line of lines){
  rd.update(line+'\n');records++;
  for(const e of previous)if(records===e.captured){assert.equal(roll(rd),e.projectionsSha256);seen++}
 }
}
assert.equal(seen,previous.length);
assert.equal(records,run.captured);assert.equal(roll(rd),run.projectionsSha256);
if(dir){
 const privatePins=load(dir,'pins.json');assert.deepEqual(privatePins,pins);
 for(const [k,v]of Object.entries(pins.observer))assert.equal(hash(file(dir,k)),v);
 for(const [k,v]of Object.entries(pins.driver))assert.equal(hash(file(base,k)),v);
 assert.equal(hash(file(dir,'down65.mjs')),pins.down);
 const current=load(dir,fs.existsSync(path.join(dir,'complete.local.json'))?'complete.local.json':'partial.local.json');
 assert.equal(current.session67.id,session);
 assert.equal(current.session67.started,run.session.started);
 assert.equal(current.test,run.test);assert.equal(current.source,run.source);
 assert.deepEqual(current.session67.tideFrom,run.session.tideFrom);
 let steps=0,matched=0;
 for(const [part,n,length,h]of ledger){
  const b=file(dir,'steps-'+String(part).padStart(3,'0')+'.local.jsonl');
  assert.equal(++parts,part);assert.equal(length,b.length);assert.equal(hash(b),h);
  assert.equal(b[b.length-1],10);
  assert.equal(b.toString('utf8').split('\n').length-1,n);
  nd.update(b);steps+=n;
  for(const e of previous)if(e.captured===steps){
   assert.equal(e.originalParts,parts);assert.equal(roll(nd),e.rawSha256);matched++;
  }
  for(const p of run.pauses)if(p.n===steps)assert.equal(roll(nd),p.rawSHA);
 }
 assert.equal(matched,previous.length);assert.equal(steps,run.captured);assert.equal(roll(nd),run.rawSha256);
 for(const [i,p] of run.pauses.entries()){
  const rawPause=load(dir,'pause-'+(i+1)+'.local.json'),entry=current.session67.pauses[i];
  assert.equal(hash(JSON.stringify(rawPause.state)),p.snapshotSHA);
  assert.equal(rawPause.n,p.n);assert.equal(rawPause.rawSHA,p.rawSHA);
  assert.deepEqual(entry.state,rawPause.state);
  if(p.resume){
   assert.equal(entry.resume,p.resume);assert.equal(p.resumedSHA,p.snapshotSHA);
   assert.equal(entry.resumedSHA,p.snapshotSHA);
   assert.equal(rawPause.state.part,ledger.findIndex(x=>x[0]===rawPause.state.part)+1);
   const first=JSON.parse(file(dir,'steps-'+String(rawPause.state.part+1).padStart(3,'0')+'.local.jsonl').toString('utf8').split('\n')[0]);
   assert.equal(first.n,p.n+1);assert.equal(first.solves,first.n);assert.deepEqual(first.input[0],rawPause.state.input);
   assert.deepEqual(first.input[1],rawPause.state.pending);assert(first.link.live);
   console.log('Original state immediately before release and first next input verified',p.n,first.n,p.snapshotSHA);
  }
 }
 if(run.postSteps){
  let k=0,ph=sha();
  for(const text of file(dir,'post.local.jsonl').toString('utf8').split('\n')){
   if(!text||k===run.postSteps)break;
   const o=JSON.parse(text);assert(o.n<=run.captured&&o.live);ph.update(text+'\n');k++;
  }
  assert.equal(k,run.postSteps);assert.equal(roll(ph),run.rawPostSha256);
 }
 if(run.kind==='suspended'){
  assert(!fs.existsSync(path.join(dir,'complete.local.json')));
  assert.equal(current.ticks,steps);assert.equal(current.session67.pauses.length,run.pauses.length);
  const v=load(dir,'pause-'+run.pauses.length+'.local.json'),m=run.pauses.at(-1);
  assert.deepEqual(v,current.session67.pauses.at(-1));assert(!v.resume);
  assert.equal(v.state.n,steps);assert.equal(v.state.solves,steps);assert.equal(v.state.part,parts);
  assert(v.state.live);assert.equal(v.state.legacy,8);
  assert.equal(hash(JSON.stringify(v.state)),v.snapshotSHA);assert.equal(roll(nd),v.rawSHA);
  for(const k of ['n','rawSHA','snapshotSHA','at'])assert.equal(v[k],m[k]);
  function compare(a,b){for(const [k,v] of Object.entries(b)){
   if(v!==null&&typeof v==='object'&&!Array.isArray(v))compare(a[k],v);else assert.deepEqual(a[k],v)
  }}
  compare(v.state,m.state);
  assert.equal(fs.readdirSync(dir).filter(f=>/^steps-\d+\.local\.jsonl$/.test(f)).length,parts);
  assert(Date.parse(file(dir,'window.utc').toString().trim())<=Date.parse(v.at));
  console.log('Pause matched',v.at,v.snapshotSHA);
 }
 console.log('Private byte verification',parts,'original parts',roll(nd));
}
console.log('Projection verification',session,records,previous.length,'previous prefixes',roll(rd),run.kind);
