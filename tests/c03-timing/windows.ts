// Age is measured after the current slash starts, not from touch-down.
// Match the actual fixed step. Resolve through the real release callback,
// action queue and impact method. The target is the existing practice fixture.
const values=beats.map(b=>b.buffer);
const ar=values[0]===.259;
assert.deepEqual(values,ar?[.259,.2668,.2668,.25]:[.225,.233,.245,.25]);
assert.deepEqual(beats.map(b=>[b.duration,b.contact,b.link,b.dodge]),[
  [.46,.217,.333,.283],[.5,.217,.367,.3],[.54,.25,.417,.333],[.71,.417,.6,.5],
]);
const originalOpen=[7,9,11], artOpen=[5,7,10];
const openings=ar?artOpen:originalOpen;
const links=[20,23,26];
const contacts=[14,34,59,95];
const steps=[1,21,44,70];
const combo=[['slash1',19],['slash2',24],['slash3',29],['slash4',34]];
report.windows={source:ar?'e74cadf7 / buffer only':'3ad40a2',values,openings,links,contacts};
function setup(f,i,age) {
  const h=hits(f);
  f.io.tap('attack',3);h.advance();
  for(let j=0;j<i;++j) {
    h.advance(12);
    f.io.tap('attack',4+j);
    h.advance(links[j]-12);
  }
  h.advance(age);
  assert.equal(f.g.action,combo[i][0]);
  assert(Math.abs(beats[i].duration-f.g.left-age*step)<1e-8);
  assert(!f.g.queue.length && f.g.hold<0);
  return h;
}
function release(f,h,r,i,age,kind) {
  const {io,g}=f, a=io.el('attack');
  const delay=links[i]-age;
  io.tap('attack',11);
  const edge=g.queue[0];
  r.edge={age,at:steps[i]+age,queued:!!edge,wait:delay,ttl:edge?pack(edge.until-g.time):null};
  assert.equal(!!edge,age>=openings[i]);
  if(edge) assert(g.queue.length===1 && edge.code==='slash');
  if(kind==='clean')return;
  if(kind==='repeat') {
    io.tap('attack',13);
    assert.equal(g.queue[0],edge);
    assert.equal(g.queue.length,Number(!!edge));
    return;
  }
  a.dispatch('pointerdown',12);
  assert(io.read().attackOwner===12 && g.hold===0);
  if(kind==='seat' || kind==='switch') {
    if(kind==='seat') {
      enter(f);
      a.dispatch('pointerup',12);io.tap('attack',13);
      leave(f);
    } else {
      const mode=io.el('c03-skill-mode');
      mode.onclick();assert(!g.courtSkills);
      a.dispatch('pointerup',12);
      mode.onclick();assert(g.courtSkills);
    }
    r.reset={queued:g.queue.length,hold:g.hold,free:io.read().attackOwner===undefined};
    assert.deepEqual(r.reset,{queued:0,hold:-1,free:true});
    return;
  }
  const after=kind==='cancel after link';
  h.advance(after?delay+1:2);
  const before=g.queue[0];
  a.dispatch(kind==='lostpointercapture'?kind:'pointercancel',12);
  a.dispatch('pointerup',12);
  r.cancel={age:after?age+delay+1:age+2,queued:g.queue.length,free:io.read().attackOwner===undefined};
  assert(r.cancel.free && g.hold<0 && g.queue[0]===before);
  if(!after)assert.equal(before,edge);
}
for(let i=0;i<3;i++) {
  const ages=[...new Set([artOpen[i]-1,artOpen[i],originalOpen[i]-1,originalOpen[i],originalOpen[i]+1])];
  for(const age of ages) {
    const kinds=['clean'];
    if (age===artOpen[i] || age===originalOpen[i])kinds.push('pointercancel','lostpointercapture','cancel after link','seat','switch','repeat');
    else if(age>=artOpen[i] && age<originalOpen[i])kinds.push('pointercancel');
    for(const kind of kinds)await run('slash'+(i+1)+' / age '+age+' / '+kind,(f,r)=>{
      const h=setup(f,i,age);
      release(f,h,r,i,age,kind);
      const end=steps[i]+links[i];
      const elapsed=kind==='cancel after link'?end+1:
        steps[i]+age+(['pointercancel','lostpointercapture'].includes(kind)?2:0);
      if(!['seat','switch'].includes(kind) && elapsed < end) {
        h.advance(end-elapsed-1);
        const req=f.g.queue[0];
        r.link={step:end,before:f.g.action,queued:!!req,
          remainingMs:req?pack((req.until-f.g.time)*1000):null,
          marginMs:req?pack((req.until-f.g.time-step)*1000):null};
        h.advance();
        Object.assign(r.link,{after:f.g.action,queueAfter:f.g.queue.length});
      }
      h.advance(100);
      const reset=kind==='seat' || kind==='switch';
      const count=reset?i:i+1+Number(age>=openings[i]);
      const d=h.read();
      r.actual=d.log.map(row=>[row.tick,row.action,row.damage]);
      r.expected=combo.slice(0,count).map(([name,power],j)=>[contacts[j],name,power]);
      assert.deepEqual(r.actual,r.expected,'accepted release must hit once at the original beat');
      assert.equal(d.lost,r.expected.reduce((sum,row)=>sum+row[2],0));
      idle(f);
      if(reset) {
        f.io.tap('attack',15); h.advance(50);
        const last=h.read().log.slice(count);
        r.fresh=last.map(row=>[row.action,row.damage]);
        assert.deepEqual(r.fresh,[['slash1',19]]);
        idle(f);
      }
    });
  }
}
await run('first accepted release on every link / cancel only the later holds',(f,r)=>{
  const h=hits(f), a=f.io.el('attack');
  f.io.tap('attack',3);h.advance();
  for(let i=0;i<3;++i) {
    h.advance(openings[i]);
    f.io.tap('attack',5);
    const edge=f.g.queue[0];
    a.dispatch('pointerdown',6);h.advance(2);a.dispatch('pointercancel',6);
    assert(edge && f.g.queue[0]===edge);
    h.advance(links[i]-openings[i]-2);
    if(f.g.action!==combo[i+1][0])break;
  }
  h.advance(100);
  r.actual=h.read().log.map(row=>[row.tick,row.action,row.damage]);
  r.expected=combo.map(([name,power],j)=>[contacts[j],name,power]);
  assert.deepEqual(r.actual,r.expected,'first accepted release must link all four strikes');
  idle(f);
});
finish();
