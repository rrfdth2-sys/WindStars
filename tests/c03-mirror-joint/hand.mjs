  // Follow the archived side / mirror / split controls and one short push.
  const rightQ=[...start,...tap('Q'),...end]
  trial('stale',right,[215])
  trial('blurQ',[...rightQ,[95,'blur']],[200],0)
  trial('modeQ',[...rightQ,[91,'mode'],[97,'mode']],[200],0)
  trial('cancelDodge',[...start,...tap('dodge'),...done(81,'stick',2,129,303,'pointercancel'),[93,'blur']],[200],0)
  // Both orderings enter the existing action queue. No synthetic action calls.
  trial('dodgeThenQ',[...start,...tap('dodge'),...tap('Q',4,55,72),...end],[200],6)
  trial('pan',[down(1,'world',17),move(5,'world',17,453,146),...done(8,'world',17,453,146)],[50],0)
  trial('qAfterLift',[...right,...tap('Q',5,95,115)],[200],9)
  trial('panBack',[down(1,'world',17),move(5,'world',17,623,146),...done(8,'world',17,623,146)],[50],0)
  trial('qThenDodge',[...start,...tap('Q'),...tap('dodge',4,55,72),...end],[200],6)
  trial('liveLeft',[...rightQ,down(84,'stick',11),move(88,'stick',11,45,303),...done(119,'stick',11,45,303)],[100,50],9)
  trial('cancelQ',[...start,down(23,'Q',3),...done(43,'Q',3,743,184,'pointercancel'),...end],[200],9)
  // A zero-step callback, a single update and five more steps. Only one drive can be admitted.
  trial('repeatQ',[...start,...tap('Q'),...tap('Q',8,52,63),...end],[[8,90],[10,15],[82,82]],9)
  trial('quiet',[],[350],1)
  assert(!contacts.size&&!rail.busy()&&!rail.mounted())
  flush('sample.json',{config,beforeArm,events,frames,rows,cases})
  console.log('recorded',config.scenario,n,events.length)
}
await withHost(null,null,run,'tour')
