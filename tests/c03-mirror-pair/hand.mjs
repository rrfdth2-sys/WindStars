  const profile=config.scenario
  const side=[...start,...tap('dodge'),...end]
  const cancel=(t,k,id,x,y)=>done(t,k,id,x,y,'pointercancel')
  if(profile==='split'||profile==='gap'){
    const intervals=profile==='split'?[50,50]:[350]
    trial('side',side,intervals,6)
    trial('shortPush',right,intervals,3)
  }else if(profile==='cross'){
    // Same drag and press as the 350 ms case, but now the released axis is still fresh.
    trial('side',side,[200],6)
    trial('blur',[...side,[95,'blur']],[200])
    trial('mode',[...side,[99,'mode']],[200])
    trial('modeBack',[[5,'mode']],[50],0)
    trial('blade',[...start,...tap('attack'),...end],[200],6)
    trial('skill',[...right,...tap('Q',5,95,115)],[200],8)
    trial('afterRelease',[...right,...tap('dodge',6,94,115)],[200],6)
    trial('cancelButton',[...start,down(25,'dodge',3),...cancel(44,'dodge',3),...end],[200],6)
    trial('cancelStick',[...start,...tap('dodge'),...cancel(81,'stick',2,129,303)],[200],6)
    trial('noRepeat',[],[350])
  }else if(profile==='short'){
    trial('right',right,[200])
    trial('stale',right,[215])
    trial('cancel',[...start,...cancel(81,'stick',2,129,303)],[200])
    trial('lost',[...start,end[1]],[200])
    trial('blur',[...right,[95,'blur']],[200])
    trial('opposite',[...start,move(55,'stick',2,45,303),...done(81,'stick',2,45,303)],[200])
    trial('replace',[...right,...drag(-42,0,7,90)],[200])
    trial('replaceCancel',[...right,down(93,'stick',8),move(106,'stick',8,45,303),...cancel(161,'stick',8,45,303)],[200])
    trial('threeCancel',[...start,down(19,'world',3),down(28,'attack',4),move(39,'world',3,492,146),
      ...cancel(58,'attack',4),...cancel(66,'world',3,492,146),...end],[200])
    trial('resetPan',[down(4,'world',9),move(15,'world',9,584,146),...done(19,'world',9,584,146)],[100])
    trial('zeroExpired',right,[[8,90],[20,200],[72,72]])
    trial('zeroFresh',right,[[8,90],[10,15],[82,82]])
    trial('seen',right,[17,183])
    trial('activeReplacement',[...side,down(88,'stick',7,45,303)],[180],0)
    trial('liftReplacement',[...done(2,'stick',7,45,303)],[100],6)
    trial('clean',tap('dodge',8),[200],6)
  }else if(profile==='rapid'){
    trial('zeroThenOne',[down(1,'stick',13,129,303),...tap('dodge',14,2,4),
      ...tap('dodge',15,6,9),...done(11,'stick',13,129,303)],[5,8,4],7)
    trial('plainAfter',tap('dodge',16),[200],6)
    trial('zeroPair',side,[[8,89],[10,14],[82,82]],6)
    trial('cancelAcrossZero',[...side,[96,'blur']],[[8,90],[10,16],[82,82]])
    trial('noRepeat',[],[180])
  }else if(profile==='hit'){
    phase='approach'
    for(const [at,key,id,type,x,y] of JSON.parse(here('approach.json'))){
      while(n<at)frame(100)
      assert.equal(n,at)
      fire(edge(0,key,id,type,x,y),wall)
    }
    while(n<522)frame(100)
    frame(84)
    assert(n===527 && g.health===89 && g.anim==='idle' && phys.grounded)
    // One live solver step in a delayed callback. Fresh push on the actual impact.
    trial('onImpact',right,[[17,200]],0)
    assert(n===528 && g.anim==='hit' && g.health===78)
    trial('hitWindow',side,[350],7)
    trial('afterHit',tap('attack'),[75],5)
  }else throw Error(profile)
  assert(!contacts.size && !rail.busy() && !rail.mounted())
  flush('sample.json',{config,beforeArm,events,frames,rows,cases})
  console.log('recorded',profile,n,events.length)
}
await withHost(null,null,run,'tour')
