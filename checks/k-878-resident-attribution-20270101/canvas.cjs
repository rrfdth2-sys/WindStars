// B2 graphics dependency in isolation. No game, physics, scene, DOM, workers or web storage.
// Usage: NODE_PATH=... node --expose-gc canvas.cjs retained | drained | pixels
const {createCanvas}=require('@napi-rs/canvas')
const {readFileSync:read}=require('node:fs'),assert=require('node:assert/strict')
const hash=v=>require('node:crypto').createHash('sha256').update(v).digest('hex')
const variant=process.argv[2]
const source=createCanvas(510,510),brush=source.getContext('2d')
brush.fillStyle='#438bf2';brush.fillRect(0,0,510,510)
brush.fillStyle='#eed26f';brush.fillRect(60,70,90,130)
for(let j=0;j<510;j+=11){brush.fillStyle=j%2?'#546782':'#a33a63';brush.fillRect(j,4,3,491)}
const radar=()=>createCanvas(280,280)
const left=radar(),r=left.getContext('2d')
const pixels=c=>hash(c.getContext('2d').getImageData(0,0,280,280).data)
function sample(n){
 global.gc();global.gc()
 const {rss,heapUsed,heapTotal,external,arrayBuffers}=process.memoryUsage()
 const anonymous=+read('/proc/self/smaps_rollup','utf8').match(/^Anonymous:\s*(\d+)/m)[1]*1024
 return {n,rss,heapUsed,heapTotal,external,arrayBuffers,anonymous}
}
function draw(ctx,i){
 ctx.fillStyle='#294658';ctx.fillRect(0,0,280,280)
 ctx.save();ctx.translate(140,140);ctx.scale(1.75,1.75);ctx.translate(-i+100,20)
 ctx.imageSmoothingEnabled=false
 ctx.drawImage(source,7,7,496,496,-248,-248,496,496)
 ctx.restore();ctx.save();ctx.rotate(i*.03)
 ctx.strokeStyle='#cdefab';ctx.strokeRect(120,52,16,19);ctx.restore()
}
;(async()=>{
 assert.equal(require('@napi-rs/canvas/package.json').version,'0.1.100')
 const {drainRadar}=await import('./radar-drain.mjs')
 if(variant==='pixels'){
  const right=radar(),b=right.getContext('2d')
  const env={id:id=>id==='radar'?{paint:right}:null,raf:i=>draw(b,i)}
  const count=drainRadar(env),frames=[]
  for(let i=0;i<36;i++){
   draw(r,i);env.raf(i)
   const before=pixels(left),after=pixels(right)
   frames.push([i+1,before,after]);assert.equal(before,after)
  }
  assert.equal(count(),3);assert(new Set(frames.map(f=>f[1])).size>=30)
  console.log(JSON.stringify({variant,drains:count(),frames}));return
 }
 assert(['retained','drained'].includes(variant))
 const env={id:id=>id==='radar'?{paint:left}:null,raf:i=>draw(r,i)}
 const drains=variant==='drained'?drainRadar(env):()=>0
 const rows=[sample(0)]
 for(let i=0;i<108;i++){
  env.raf(i)
  if((i+1)%12===0)rows.push(sample(i+1))
 }
 console.log(JSON.stringify({variant,rows,drains:drains(),sha:pixels(left)}))
})().catch(e=>{console.error(e);process.exitCode=1})
