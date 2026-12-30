    // All negative controls must remain identical, including the already queued Q.
    const stamp=(t,k)=>edge(t,k,0,'change',0,0)
    const rQ=[...start,...tap('Q'),...end]
    trial('blur',[...rQ,stamp(87,'blur')],[350],0)
    trial('modeSwitch',[...rQ,stamp(85,'mode'),stamp(89,'mode')],[350],0)
    trial('stickCancel',[...start,...tap('Q'),...done(81,'stick',2,129,303,'pointercancel')],[350],4)
    trial('linkedQ',rQ,[350],9)
    trial('buttonCancel',[...start,down(23,'Q',3),...done(43,'Q',3,743,184,'pointercancel'),...end],[350],9)
    trial('returnCenter',[...start,...tap('Q'),move(60,'stick',2),...done(81,'stick',2)],[350],9)
    trial('liveOverride',[...rQ,down(84,'stick',11),move(88,'stick',11,45,303),...done(119,'stick',11,45,303)],[100,50],9)
    trial('noStick',tap('Q'),[350],9)
    trial('dodgeFirst',[...start,...tap('Q'),...tap('dodge',4,55,72),...end],[350],12)
    trial('exploreQ',[stamp(1,'mode'),...rQ],[350],9)
