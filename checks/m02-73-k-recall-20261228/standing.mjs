// Reload data into a separate staged SaveBook, never activate or move the actor.
{
 const count=localStorage.writes.length,readback=prepareV2Copy(localStorage,origin).book.data
 assert.deepEqual(readback.position,copy.book.data.position)
 const pos=world.restore(readback.position)
 assert(pos&&readback.position.layer==='L-2'&&pos.distanceTo(game.p)<.1&&phys.canStand(pos))
 assert.equal(count,localStorage.writes.length)
 const from=game.p.clone().add(new V(0,.9,0)),to=new V(...high.platform.center).add(new V(0,.9,0))
 const ray=dir=>{
  const h=w.castRayAndGetNormal(new runtime72.Ray(from,dir),to.distanceTo(from),true,
   undefined,undefined,phys.capsule,undefined,c=>c.isEnabled()&&!c.isSensor())
  return h?{hit:pack(h.collider.handle),distance:h.timeOfImpact,normalY:h.normal.y}:null
 }
 trip.standing={restoredLayer:world.layer(pos),gapM:pos.distanceTo(game.p),writes:localStorage.writes.length-count,
   routeLength:from.distanceTo(to),rise:to.y-from.y,vertical:ray(new V(0,1,0)),direct:ray(to.clone().sub(from).normalize()),
   savedGear:Object.hasOwn(readback,'direction'),candidate:!!localStorage.getItem(copyPrefix+SLOT)}
}
