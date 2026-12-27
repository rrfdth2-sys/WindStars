    // This run leaves the platform on foot, with no vehicle request or warp.
    const center107=new V(...site.deck.rail.position);
    const loc107=()=>[game.p.clone().sub(center107).dot(along),game.p.clone().sub(center107).dot(outer),game.p.y-center107.y];
    const foot107=[],heads107=[];
    for(const rail of globalThis.__track107edges)for(const e of rail.edges){
      if(!["platform","surface","passenger-store"].some(name=>e.id.startsWith(spec.id+"."+name+"."))||
         !(e.lengthM>=5&&e.lengthM<=8.01&&e.radius===null&&e.grade<1e-6&&e.bankDeg===0))continue;
      for(const side of [-1,1])for(const s of [.02,.25*e.lengthM,.5*e.lengthM,.75*e.lengthM,e.lengthM-.02]){
        const hit=scope.native.head(e.at(s),side);
        heads107.push({edge:e.id,side,s,hit});
      }
    }
    flush("wheels.json",heads107);
    assert(heads107.length===60&&heads107.every(x=>x.hit?.normalY>=.92&&x.hit.errorM<=.024&&x.hit.name===x.edge));
    const prev107=observe;
    observe=()=>{
      prev107();
      const hits=[];
      for(let i=0;i<phys.controller.numComputedCollisions();i++){
        const row=phys.controller.computedCollision(i);
        if(!row?.collider||row.normal1.y<.65)continue;
        const tag=scope.native.physical.get(row.collider.handle);
        if(tag)hits.push(tag.group);
      }
      foot107.push({n:report.ticks,stage:label105,local:loc107(),ground:phys.grounded,climb:game.climb,wall:phys.wall,health:game.health,hits});
    };
    function stride107(label,dir,strength,goal){
      label105=label;push(dir,strength);
      try{stepUntil(label,goal,255,6)}finally{released();flush('walk.json',foot107)}
      tick(24,6);
      console.error('foot',label,loc107(),phys.grounded,game.health);
      assert(phys.grounded&&!game.climb&&game.health===100);
    }
    stride107('onto-track',f,.62,()=>loc107()[1]<.115);
    stride107('cross-joint',along.clone().negate(),.64,()=>loc107()[0]<-2.6);
    stride107('over-far-rail',f,.58,()=>loc107()[1]<-.72);
    flush('walk.json',foot107);
    const run107=foot107.filter(x=>x.stage==='cross-joint'),ys=run107.map(x=>x.local[2]);
    assert(run107[0].local[0]>1&&run107.at(-1).local[0]<-2&&run107.every(x=>Math.abs(x.local[1])<.38));
    assert(Math.min(...ys)>-.07&&Math.max(...ys)<.34);
    assert(foot107.some(x=>x.hits.includes("steel"))&&run107.some(x=>x.hits.includes("bed")||x.hits.includes("tie")));
    assert(foot107.every(x=>x.health===100&&!x.climb));
    finish105();
