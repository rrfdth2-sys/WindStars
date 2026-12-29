 // Add two test-only fixed faces. Their distinct normals meet at exactly the
 // same TOI. The selected normal must agree with a full-roster reference.
 const ties=[
  phys.world.createCollider(R.ColliderDesc.cuboid(.5,2,2).setTranslation(719.5,128,700)),
  phys.world.createCollider(R.ColliderDesc.cuboid(2,.5,2).setTranslation(720,127.5,700))
 ]
 const plug=phys.world.createCollider(R.ColliderDesc.cuboid(.08,.08,.08).setTranslation(500,-190,500))
 phys.world.updateSceneQueries()
 const perf=measureNative(phys.world)
