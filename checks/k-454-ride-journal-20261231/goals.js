 case 'lowDeck':return stop(shaft.deck)&&rail.mounted()&&lift()?.ready&&lift().side==='low'&&lift().permit&&lift().rider&&offered76('lift')
 case 'up':return lift()?.dy>0&&lift().phase==='transfer'&&lift().rider
 case 'highDock':return lift()?.phase==='dock'&&lift().side==='high'&&lift().permit&&lift().pins[1]&&lift().gate[1]&&lift().align[1]&&stop(shaft.deck)
 case 'young':return guide.snapshot().leg==='cascade'&&guide.snapshot().index===2
 case 'dew':return guide.snapshot().leg==='cascade'&&guide.snapshot().index===3
 case 'collected':return !!guide.snapshot().dew&&stationary76()&&guide.hint(game.p,io.read().yaw)==='已收录 · 一滴过双檐'
