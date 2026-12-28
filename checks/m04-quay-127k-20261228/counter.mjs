// Exercise the original visit and star logic on the original points. No synthetic collection call.
const story={
 ...await mod('art'),...await mod('core/save'),T,scene,cos,sin,PI:Math.PI,hypot,
 ground:land.ground,trail:land.trail,p:game.p,game,book:copy.book,save,chime:noop,
 route:(await mod('exploration/pilgrimage')).pilgrimage(world,copy.book.data,game.p),
 toast:text=>messages.push([report.ticks+1,text])
}
const counterSource=[
 'const {found}=legacyView(book.data)',
 segment(main,'  const points: (number[] | null)[]','  const ambientDrift ='),
 'return {found,points,stars,tick(){',
 segment(main,'    const stop = route.visit(p);','    if ((saveAge += dt) > 4) save();'),
 segment(main,'    stars.forEach((m, i) => {\n      if (','  const shaftLayer='),
 ', persist(){for(const i of found)record(book.data.stars,STAR_IDS[i])}}'
].join('\n')
const counter=compileFunction(transform('function sourceScope(){\n'+counterSource+'\n}',{loader:'ts',target:'node22'}).code+'\nreturn sourceScope()',Object.keys(story))(...Object.values(story))
const ledger=[],launchStars=[...counter.found],watched=new Set(launchStars)
assert(counter.stars.length===30&&!counter.found.includes(3))
const onCollect=()=>{
 counter.tick()
 for(const i of counter.found)if(!watched.has(i)){
  watched.add(i)
  const m=counter.stars[i]
  assert(!m.visible&&!counter.points[i]&&copy.book.data.stars.includes(story.STAR_IDS[i]))
  ledger.push({step:report.ticks+1,id:story.STAR_IDS[i],at:game.p.toArray(),centre:m.position.toArray()})
  console.log('star',i,report.ticks+1,game.p.toArray())
 }
}
const guide=(await mod("preview/m04-tour/"+(report.guided?'tea':'guide'))).makeTour(()=>world.layer(game.p),canvas.dataset,{ridge:()=>ridge.visit?.snapshot().phase??"idle",star:()=>!!ridge.base.session?.snapshot().collected.length},text=>messages.push([report.ticks,text]),()=>counter.found.includes(3),ridge.visual,collection)
const decorated=ridge.visual.items.filter(e=>e.mesh.name.includes('quay-'))
report.quayArt=decorated.map(({mesh,role,box})=>({name:mesh.name.split('/').slice(-2)[0],role,
 count:mesh.count??1,triangles:(mesh.geometry.index?.count??mesh.geometry.attributes.position.count)/3,
 bounds:[box.min.toArray(),box.max.toArray()],shadow:mesh.castShadow,material:mesh.material.name}))
if(report.guided)assert(decorated.length>=3&&decorated.every(e=>e.mesh.frustumCulled&&!e.mesh.castShadow))
else assert.equal(decorated.length,0)

