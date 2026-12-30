  else if(profile==='windows'){
    // Both taps are delivered before the first single fixed step. The original
    // deduplication may admit only one dodge. The stick is up at consumption.
    trial('zeroThenOne',[down(1,'stick',13,129,303),...tap('dodge',14,2,4),
      ...tap('dodge',15,6,9),...done(11,'stick',13,129,303)],[5,8,4],7)
    trial('plainAfter',tap('dodge',16),[200])
    // Use actual receiving-order offsets from the archived Web listener,
    // not its event creation time. The starting point is different.
    trial('yaw',[down(1,'world',17),move(5,'world',17,453,146),...done(8,'world',17,453,146)],[50],0)
    trial('recorded',[
      down(3.4,'stick',14,129,303),down(4.1,'dodge',15),
      edge(12.5,'stick',14,'pointerup',129,303),edge(12.8,'stick',14,'lostpointercapture',129,303),
      ...done(13,'dodge',15)],[1369.5])
    // Direction already active. Pan and press while three distinct contacts
    // are live, then lift both inputs and the camera within the gap.
    trial('steering',[down(1,'stick',18,45,303)],[18],0)
    trial('threePan',[down(1,'world',19),move(9,'world',19,623,146),...tap('dodge',20,18,28),
      ...done(47,'stick',18,45,303),...done(52,'world',19,623,146)],[600])
  }
  else if(profile==='controls'){
    const cancel=(t,key,id,x,y)=>done(t,key,id,x,y,'pointercancel')
    const turn=(t,id,x)=>[down(t,'world',id),move(t+2,'world',id,x,146),...done(t+5,'world',id,x,146)]
    trial('nudge',[...right,...end],[200],3)
    trial('mode',[...dodge,[88,'mode']],[310],1)
    trial('modeBack',[[10,'mode']],[50],0)
    trial('blur',[...right,...tap('dodge'),[60,'blur'],...end],[320],2)
    trial('threeCancel',[...right,down(20,'attack',3),down(24,'world',4),move(38,'world',4,465,146),
      ...cancel(54,'attack',3),...cancel(57,'world',4,465,146),...cancel(62,'stick',2,129,303)],[350],2)
    trial('lookBack',turn(1,5,611),[100],0)
    trial('cancelStick',[...right,...tap('dodge'),...cancel(78,'stick',2,129,303)],[355])
    trial('lostStick',[...right,...tap('dodge'),end[1]],[320])
    trial('turnLeft',turn(2,6,224),[50],0)
    trial('cancelDodge',[...right,down(20,'dodge',7),...cancel(47,'dodge',7),...end],[600])
    trial('recenter',[...right,...tap('dodge'),move(65,'stick',2),...done(81,'stick',2)],[600])
    trial('turnBack',turn(2,8,224),[50],0)
    trial('opposite',[...right,...tap('dodge'),move(53,'stick',2,45,303),...done(81,'stick',2,45,303)],[320])
    trial('afterUp',[...right,...done(19,'stick',2,129,303),...tap('dodge')],[200])
    trial('turnRight',turn(2,9,224),[50],0)
    trial('newOwner',[...dodge,down(84,'stick',10,45,303)],[220],0)
    trial('liftNew',[...done(1,'stick',10,45,303)],[100],5)
    trial('keyOverride',[...dodge,[88,'key','KeyA','down']],[250],0)
    trial('liftKey',[[1,'key','KeyA','up']],[100],5)
    trial('dead',[down(5,'stick',2,89,303),...tap('dodge'),...done(75,'stick',2,89,303)],[240])
    trial('noShiftQ',[...right,...tap('Q'),...end],[600],8)
    trial('sword',tap('attack'),[205],5)
    trial('jump',tap('jump'),[225],10)
  }
  else if(profile==='hit'){
    // First 19 observed browser edges of the previous brief approach.
    // Reuse their completed step numbers, no transfers, teleports or enemy writes.
    const route=JSON.parse(here('approach.json'))
    phase='approach'
    for(const [at,key,id,type,x,y] of route){
      while(n<at)frame(100)
      assert.equal(n,at)
      fire(edge(0,key,id,type,x,y),now)
    }
    for(let i=0;i<33 && !(g.anim==='hit' && phys.grounded);i++)frame(100)
    if(g.anim==='hit' && phys.grounded && g.health<100){
      trial('hitWindow',dodge,[350],7)
      trial('afterHit',tap('attack'),[75],5)
    }else console.log('No observed grounded hit. NOT RUN.')
  }
