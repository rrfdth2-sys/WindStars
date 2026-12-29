 if(config.profile==='right'){
    trial('sideDodge',[...right,...tap('dodge'),...end],350,6)
 } else if(config.profile==='left'){
    trial('firstQ',[ev(5,'stick',2,'down'),ev(14,'stick',2,'move',45,303),...tap('Q'),ev(81,'stick',2,'up',45,303),ev(81,'stick',2,'lost',45,303)],600,8)
 } else {
    assert.equal(config.profile,'cancel')
    const segment=(label,seq,delays)=>{
      phase=label
      const initial=state(),origin=now
      for(const e of seq){
        assert(e[0]<delays[0])
        injected(e,origin+e[0])
      }
      for(const dt of delays)frame(dt)
      const endStep=state(),delta=endStep.p.map((x,i)=>x-initial.p[i])
      stages.push({label,origin,initial,endStep,delta})
      console.log(label,initial.n,n,rows.slice(initial.n).filter((r,i)=>i===0||r.anim!==rows[initial.n+i-1].anim).map(r=>[r.n,r.anim]))
    }
    segment('hold',[ev(5,'attack',3,'down')],[100,100])
    segment('release',[ev(13,'attack',3,'cancel'),ev(13,'attack',3,'lost')],[100,100])
    // Same relative press offsets as the archived combat tail. Ground only.
    segment('sword',tap('attack',4),[50,100,67])
    segment('withdraw',tap('dodge',5),[100,100,100,100,100,67,50])
    segment('lunge',tap('Q',6),[100,100,100,67])
    segment('evade',tap('dodge',7),[100,100,100,100,100,100,66])
 }
