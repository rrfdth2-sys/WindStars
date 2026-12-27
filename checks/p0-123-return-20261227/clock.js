  // Gather handles only before the stock sealed-world guard arms.
  const w123=phys.world, roster123=[];
  const stock123={world:w123.colliders.len(),bodies:w123.bodies.len(),mesh:0,tri:0,fixed:0};
  w123.forEachCollider(c=>{
    roster123.push(c);
    if(!c.parent())stock123.fixed++;
    if(c.shapeType()===globalThis.__r121.ShapeType.TriMesh){
      stock123.mesh++;
      stock123.tri+=c.indices().length/3;
    }
  });
  assert.equal(roster123.length,stock123.world);
  const clocks123=[],qp123=w123.queryPipeline,update123=qp123.update;
  qp123.update=function(...args){
    const a=process.threadCpuUsage(),b=performance.now();
    try{return update123.apply(this,args)}
    finally{
      const wall=performance.now()-b,c=process.threadCpuUsage(a);
      clocks123.push([report.ticks,Math.round(1000*wall),c.user+c.system]);
    }
  };
  (await mod("world/sealed-cells")).armSealedCells(phys,canvas);
  stock123.enabled=roster123.filter(c=>c.isEnabled()).length;
  stock123.enabledStatic=roster123.filter(c=>c.isEnabled()&&!c.parent()).length;
  console.log('123 inventory',stock123);
