  const profile=config.scenario
  const toward=drag(-15,39)
  const cast=[...toward.slice(0,2),...tap('Q'),...toward.slice(2)]
  if(profile==='split'||profile==='gap'){
    phase='approach'
    for(const [at,key,id,type,x,y] of APPROACH){
      while(n<at)frame(100)
      assert.equal(n,at)
      fire(edge(0,key,id,type,x,y),wall)
    }
    while(n<498)frame(100)
    assert(n===498&&g.health===89&&phys.grounded&&g.anim==='idle')
    trial('drive',cast,profile==='split'?[50,50]:[350],7)
  }else if(profile==='guard'){
    await import('./guards.mjs')
  }else throw Error(profile)
  flush('sample.json',{config,beforeArm,events,frames,rows,cases})
  console.log('recorded',profile,n,events.length)
}
await withHost(null,null,run,'tour')
