  }else if(profile==='detail'){
    // Fresh accumulator: verify zero actually precedes expiry. In the edges
    // schedule a fractional carry means zeroThenExpired already advances 1.
    trial('expireAfterZero',right,[[8,90],[20,200],[72,72]])
    trial('delayBeyond',right,[215])
    trial('heldBeyond',[...start,...done(106,'stick',2,129,303)],[200])
    trial('tooShort',[...start,...done(47,'stick',2,129,303)],[90])
    trial('upReverse',[...start,...done(81,'stick',2,45,303)],[150])
    trial('moveReverseReturn',[...start,move(34,'stick',2,45,303),move(44,'stick',2,129,303),...end],[200])
    trial('doubleCancel',[...right,down(92,'stick',6),move(100,'stick',6,45,303),...done(145,'stick',6,45,303,'pointercancel')],[195])
    trial('handover',[...start,down(30,'stick',5),...end,...done(108,'stick',5)],[200])
    trial('worldOnly',[down(4,'world',7),move(57,'world',7,504,146),...done(75,'world',7,504,146)],[200])
    trial('resetView',[down(4,'world',8),move(57,'world',8,572,146),...done(75,'world',8,572,146)],[200])
    trial('jumpFirst',tap('jump'),[100],6)
    trial('falling',right,[200],11)
    trial('heldTooLong',[down(5,'stick',2),move(110,'stick',2,129,303),...done(170,'stick',2,129,303)],[100,100])
    trial('slower',[...start,...done(48,'stick',2,129,303)],[100])
    trial('multiMove',[down(5,'stick',2),move(11,'stick',2,91,303),move(14,'stick',2,116,303),
      move(25,'stick',2,129,303),move(42,'stick',2,130,302),...done(80,'stick',2,130,302)],[200])
    trial('leftFromKnob',[down(5,'stick',2,81,303),move(14,'stick',2,45,303),...done(81,'stick',2,45,303)],[200])
    trial('newestOnly',[...right,...drag(-42,0,9,88)],[200])
    trial('neutralAfter',[],[200],1)
