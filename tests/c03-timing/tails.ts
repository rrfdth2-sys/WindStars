// Final slash exit and a real latched heavy from the previous queued cut.
// Exercise multiple absolute simulation times without setting the game clock.
const newBuffers=beats[0].buffer===.259;
const combo=[['slash1',19],['slash2',24],['slash3',29],['slash4',34]];
for(const warm of [0,90,180])for(const age of [20,21,22]) {
  await run('fourth exit / '+warm+' warm-up / age '+age,(f,r)=>{
    const {g,io}=f;
    f.tick(warm,{pose:false});
    const h=hits(f);
    io.tap('attack');h.advance();
    for(const link of [20,23,26]) {
      h.advance(12);
      io.tap('attack');h.advance(link-12);
    }
    h.advance(age);
    assert.equal(g.action,'slash4');
    io.tap('attack',7);
    r.accepted=g.queue.length===1;
    assert.equal(r.accepted,age>=21);
    const a=io.el('attack');
    a.dispatch('pointerdown',8);h.advance(2);a.dispatch('pointercancel',8);
    h.advance(90);
    const data=h.read();
    r.actual=data.log.map(v=>[v.tick,v.action,v.damage]);
    r.expected=combo.map(([name,damage],i)=>[[14,34,59,95][i],name,damage]);
    if(age>=21)r.expected.push([119,'slash1',19]);
    assert.deepEqual(r.actual,r.expected,'finisher exit lost or duplicated a tap');
    idle(f);
  });
}
for(const kind of ['clean','pointercancel','lostpointercapture','switch','seat','blur']) {
  await run('latched heavy on third cut / '+kind,(f,r)=>{
    const {g,io}=f, h=hits(f), a=io.el('attack');
    // Slash 3 is released at age 7 of slash 2 with the art buffers. Use
    // age 10 on the original controller so this isolates the heavy edge.
    const age2=newBuffers?7:10;
    io.tap('attack'); h.advance(13); io.tap('attack');h.advance(8+age2);
    assert.equal(g.action,'slash2');
    io.tap('attack',6);a.dispatch('pointerdown',7);h.advance(26);
    assert(g.action==='slash3' && g.chargeStage===1);
    a.dispatch('pointerup',7);
    const edge=g.queue[0];
    r.edge={age:Math.round((beats[2].duration-g.left)/step),level:edge?.level,code:edge?.code};
    assert.deepEqual(r.edge,{age:newBuffers?10:13,level:1,code:'heavy'});
    const reset=kind==='switch'||kind==='seat';
    if(kind!=='clean') {
      a.dispatch('pointerdown',8);
      if(kind==='switch') {
        io.el('c03-skill-mode').onclick();
        assert(!g.courtSkills);
        io.el('c03-skill-mode').onclick();
      } else if(kind==='seat'){enter(f);leave(f);}
      else if(kind==='blur')io.blur();
      else {h.advance(2);a.dispatch(kind,8);}
      a.dispatch('pointerup',8);
      assert(io.read().attackOwner===undefined && g.hold<0);
      if(reset || kind==='blur')assert(!g.queue.length);
      else assert(g.queue[0]===edge);
    }
    h.advance(100);
    r.actual=h.read().log.map(v=>[v.tick,v.action,v.damage]);
    r.expected=[[14,'slash1',19],[34,'slash2',24]];
    if(!reset)r.expected.push([59,'slash3',29]);
    if(!reset && kind!=='blur')r.expected.push([93,'heavy',57]);
    assert.deepEqual(r.actual,r.expected,'latched heavy did not retain its exact ownership');
    idle(f);
  });
}
finish();
