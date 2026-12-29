 if(config.profile==='steer'){
    trial('walking',right,72,2)
    assert(io.read().headingActive && g.left<=0 && phys.grounded)
    trial('panDodge',[ev(5,'world',6,'down'),ev(15,'world',6,'move',453,146),...tap('dodge'),
      ev(67,'world',6,'up',453,146),ev(67,'world',6,'lost',453,146),...end],375,6)
 } else
