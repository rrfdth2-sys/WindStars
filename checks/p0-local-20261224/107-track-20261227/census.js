  const {native,site,R}=scope;
  function census107(stage){
    const groups={},form={},edges={},loaded={},visual=[],protectedRows=[];
    const inc=(bag,k)=>bag[k]=(bag[k]||0)+1;
    const world={total:w.colliders.len(),enabled:0,noParent:0,enabledStatic:0,bodies:w.bodies.len(),awakeBodies:0};
    w.forEachActiveRigidBody(()=>world.awakeBodies++);
    originalColliders.forEach(c=>{
      if(!c.isValid())return;
      const live=c.isEnabled()&&(!c.parent()||c.parent().isEnabled());
      world.enabled+=+live;world.noParent+=+!c.parent();world.enabledStatic+=+(live&&!c.parent());
    });
    for(const [h,a] of native.physical){
      const c=w.getCollider(h);assert(c&&c.isValid());
      const parent=!!c.parent(),tag=(parent?'attached.':'fixed.')+a.group;
      inc(groups,tag);
      if(!parent&&['steel','tie','bed','support'].includes(a.group)){
        assert(c.isEnabled()&&!c.isSensor()&&c.shapeType()===R.ShapeType.Cuboid);
        const v=c.halfExtents();
        inc(form,[a.group,round(2*v.y),round(2*v.z)].join('/'));
        inc(edges[a.id]??={},a.group);
      }else protectedRows.push([a.id,a.group,parent,c.translation(),c.rotation(),c.isEnabled(),c.isSensor(),c.shapeType(),c.shapeType()===R.ShapeType.Cuboid?c.halfExtents():null]);
    }
    for(const [h,id] of globalThis.__track107loaded){
      const c=w.getCollider(h);
      inc(loaded,(!c?'removed':c.parent()?'parent':c.isEnabled()?'live':'off')+'.'+(id.endsWith('.running-head')?'running':id.endsWith('.cold-native-head-mate')?'mate':'other'));
    }
    native.group.traverse(o=>{
      if(o.isMesh)visual.push([o.type,o.name,o.visible,o.geometry.type,o.material.color?.getHex(),o.position.toArray(),o.quaternion.toArray(),o.scale.toArray(),o.isInstancedMesh?sha(new Uint8Array(o.instanceMatrix.array.buffer)):null]);
    });
    const spans=globalThis.__track107edges.map(l=>l.edges.map(e=>{
      const a=e.at(0),b=e.at(e.lengthM);
      return [e.id,round(e.lengthM),round(new V(...a.position).distanceTo(new V(...b.position))),round(new V(...a.tangent).dot(new V(...b.tangent))),a.bankRad,b.bankRad];
    }));
    const stats={stage,groups,form,edges,spans,loaded,world,regions:native.group.userData.fixedTrackRegions,
      visualMeshes:visual.length,visual:sha(JSON.stringify(visual)),other:sha(JSON.stringify(protectedRows)),forge:canvas.__p0SealedRead().active};
    flush('census-'+stage+'.json',stats);
  }
  census107('ready');
  assert(!canvas.__p0SealedRead().fallback);
