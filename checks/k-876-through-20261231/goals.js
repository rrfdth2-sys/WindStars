 case 'arrivedCoach':return coach876()?.phase==='docked'&&coach876().legs===1&&yLive876('deploy')
 case 'seatCoach':return coach876()?.seat.phase==='seated'&&coach876().door&&yLive876('depart')
 case 'eastEnd':return coach876()?.phase==='east'&&coach876().lock&&coach876().v===0&&yLive876('return')
 case 'backHome':return coach876()?.phase==='docked'&&coach876().legs===3&&!coach876().lock&&coach876().door&&yLive876('stand')
 case 'standCoach':return coach876()?.seat.phase==='walk'&&stationary76()&&yLive876('retract')
 case 'atSouth':return !guide.active()&&offered76('call')&&stationary76()&&gap76()<.5
 case 'young':return guide.snapshot().leg==='cascade'&&guide.snapshot().index===2
 case 'dew':return guide.snapshot().leg==='cascade'&&guide.snapshot().index===3
 case 'collected':return !!guide.snapshot().dew&&stationary76()&&guide.hint(game.p,io.read().yaw)==='已收录 · 一滴过双檐'
