  const vec11=p=>[p.x,p.y,p.z]
  const trio11=phys.props.slice(9,12)
  assert(phys.props.length===18&&trio11.every((o,i)=>o.kind===i&&o.body.isDynamic()))
  const start11=trio11.map(({body,mesh,kind})=>{
    const c=body.collider(0),xs=[]
    mesh.traverse(m=>{if(m.isMesh)xs.push({name:m.name,shape:sha(Buffer.from(m.geometry.attributes.position.array.buffer,m.geometry.attributes.position.array.byteOffset,m.geometry.attributes.position.array.byteLength)),material:m.material.name,scale:m.scale.toArray(),offset:m.position.toArray(),shadow:[m.castShadow,m.receiveShadow]})})
    return {kind,xyz:vec11(body.translation()),model:xs,mass:body.mass(),ccd:body.isCcdEnabled(),shape:c.shapeType(),friction:c.friction(),restitution:c.restitution()}
  })
  function surveyProp11(){
    const w=phys.world,V3=T.Vector3
    const solid=c=>c.isEnabled()&&!c.isSensor()&&!trio11.some(r=>r.body===c.parent())
    const ids=c=>({type:c.shapeType(),centre:vec11(c.translation()),dynamic:!!c.parent(),...(c.shapeType()===rapier.ShapeType.Cuboid?{half:vec11(c.halfExtents()),yaw:2*Math.atan2(c.rotation().y,c.rotation().w)}:{})})
    const probe=(i,x,z,y=height(x,z)+.93)=>{
      const obj=trio11[i],c=obj.body.collider(0),half=[.46,.59,.42][i]
      const xyz=[x,y,z],at=new V3(...xyz),r={x:0,y:0,z:0,w:1}
      const touch=p=>{
        const overlaps=[]
        w.intersectionsWithShape(p,r,c.shape,hit=>{overlaps.push(ids(hit));return true},undefined,undefined,undefined,undefined,solid)
        return overlaps
      }
      const down=w.castRayAndGetNormal(new rapier.Ray(at,new V3(0,-1,0)),3,true,undefined,undefined,undefined,undefined,solid)
      const foot=new V3(x,height(x,z)+half+.015,z)
      return {kind:i,xyz,conflicts:touch(at),landing:touch(foot),surface:down?[xyz[1]-down.timeOfImpact,down.normal.y,down.collider.shapeType()]:null}
    }
    const spot=(x,z)=>trio11.map((o,i)=>probe(i,x+1.36*i,z))
    const sample={initial:start11,stock:spot(39,70),positions:start11.map(({xyz:[x,y,z]},i)=>probe(i,x,z,y)),tests:[]}
    for(const x of [42.3,42.6,42.9,43.2,43.5])for(const z of [74.5,75,75.5,76,76.5,77]){
      const checks=spot(x,z)
      sample.tests.push([x,z,checks.map(c=>[c.conflicts.length,c.landing.length,...(c.surface||[])])])
    }
    sample.blockers=nature.blockers.filter(([x,z])=>x>33&&x<49&&z>65&&z<82)
    flush('spawn.local.json',sample)
    console.log('spawn probe',sample.positions.map(q=>[q.kind,q.conflicts.length,q.landing.length]))
  }
