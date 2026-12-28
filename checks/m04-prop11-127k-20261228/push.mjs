// Existing quay surface save exactly on the intended centre of the rock.
// Confirm the player remains at the saved point and the props take the second row.
tick(50)
assert(stand75()&&world.layer(game.p)==='L0'&&Math.hypot(game.p.x-45.32,game.p.z-75)<.06)
assert(start11.every(s=>s.xyz[2]===77))
const stone=trio11[2],target=()=>new V().copy(stone.body.translation())
const pose11=()=>({n:report.ticks,p:point75(),xyz:target().toArray(),speed:new V().copy(stone.body.linvel()).length()})
const before11=pose11()
assert(!world.interact(game.p)&&!rail.busy()&&game.p.distanceTo(target())<3.5)
assert(before11.speed<.1)
key72('KeyF',true);tick();key72('KeyF',false);tick(2)
const moved11=pose11()
assert(messages.some(([,s])=>s.includes('推动物件')),JSON.stringify(messages))
assert(moved11.speed>.1)
tick(87)
const after11=pose11()
assert(Math.hypot(after11.xyz[0]-before11.xyz[0],after11.xyz[2]-before11.xyz[2])>.1)
assert(stand75()&&!phys.wall&&!stuck75)
save()
const saved=copy.book.data.position
assert(saved?.layer==='L0'&&saved.region==='windstars.base.site.quay')
const again=prepareV2Copy(localStorage,origin)
assert.deepEqual(again.book.data.position,saved)
const restored=world.restore(again.book.data.position)
assert(restored&&restored.distanceTo(game.p)<.04)
assert(phys.canStand(restored))
for(const [key,val] of old)assert.equal(localStorage.getItem(key),val)
assert(localStorage.writes.every(k=>[copyPrefix+SLOT,copyPrefix+OLD].includes(k)))
report.push={before:before11,after3:moved11,after90:after11,restored:restored.toArray(),savedLayer:saved.layer,
  sourceKeys:old.length,copyOnly:true,action:messages.find(([,s])=>s.includes('推动物件')),inputs,
  visits:copy.book.data.visits.length,stars:counter.found.length,saves,solver:canvas.__p0SolverRead()}
console.log('PUSH',JSON.stringify(report.push).slice(0,560))
report.state='PUSH'
