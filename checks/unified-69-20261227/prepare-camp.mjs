// Pin the original touch test to the unified production launcher. Camp continues to windcomb on foot.
import assert from 'node:assert/strict'
import {readFileSync as read,writeFileSync as write} from 'node:fs'
import {join,resolve} from 'node:path'
import {createHash} from 'node:crypto'
process.umask(0o077)
const [m,out]=process.argv.slice(2).map(p=>resolve(p))
let src=read(join(m,'web.mjs'),'utf8')
assert.equal(createHash('sha256').update(src).digest('hex'),'2a70e54835f0a069e54cfc23b30a67be01d438970b2c8c4bc4edfc35def208bd')
const sub=(a,b)=>{assert.equal(src.split(a).length,2,a);src=src.replace(a,()=>b)}
sub('c31c63591750b8ad8c40ad9c1b1fa4aa50005fad67406600d59c72d14632e55b','6306e2c92ceeb58afcafb48e907a004604f6ceb8d1e72b531671c0e893af7d56')
sub('const start=Date.now()',`assert.equal(hash(read(launcher)),"3309d2f752e70a01d0d1be2a591ef3dbe0addb8d7d5ed44ac2c976a595deea2c")
assert.equal(hash(read(join(bundle,'web/liora.glb'))),"cc2b0e4f5699d6973fbde738722dda8aba452e8c2ccc44f9082b25e010363826")
const start=Date.now()`)
sub('page.setDefaultTimeout(75000)',`page.setDefaultTimeout(140000)
  page.on('console',m=>{if(m.text().startsWith('U69'))console.log(m.text())})`)
sub('  const after=await map()',`
  // Drive only normal movement events. No clock override or camera/actor injection.
  if(camp){
    const drive=await page.evaluate(async()=>{
      const c=document.querySelector("#world"),route=document.querySelector("#route")
      const next=()=>new Promise(ok=>requestAnimationFrame(ok))
      const path=[[.25,118.50],[-5,117.8],[-10.5,119.5],[-15.6,122],[-19,123.5],[-22.6,124.45]]
      const stat={profile:'empty',way:[],anims:{},frames:0,steps:0,solves:0,bad:0,air:0,peak:0,fall:0,quality:2,images:{},firstJump:null,landed:null}
      const held=new Set(),key=(code,on)=>window.dispatchEvent(new KeyboardEvent(on?'keydown':'keyup',{code,bubbles:true,cancelable:true}))
      function keys(...wanted){
        for(const k of held)if(!wanted.includes(k)){key(k,false);held.delete(k)}
        for(const k of wanted)if(!held.has(k)){key(k,true);held.add(k)}
      }
      const log=()=>{
        const p=c.c03ReadOnly,g=c.__p0Guard53(),s=c.__p0SealedRead(),f=c.__p0Frames55().at(-1)
        stat.frames++;stat.steps+=f.steps;stat.solves+=f.solverCalls
        stat.peak=Math.max(stat.peak,s.active)
        stat.quality=Math.min(stat.quality,document.querySelector('#quality').selectedIndex)
        if(s.fallback||g.fallbacks||s.total!==7784||s.buffers.length!==2||!s.buffers.every(Boolean)||
          g.vehicles!==5||g.lifts!==2||p.bones!==65||p.clips.length!==28||f.steps!==f.solverCalls||c.getContext('webgl2').isContextLost())stat.bad++
        stat.anims[p.anim]=(stat.anims[p.anim]||0)+1
        if(!p.grounded)stat.air++
        if(p.anim==='fall')stat.fall++
        if(['walk','run','jump','fall'].includes(p.anim)&&!stat.images[p.anim])stat.images[p.anim]=c.toDataURL('image/png').split(',')[1]
        return {tick:s.steps,ground:p.grounded,anim:p.anim,hint:route.textContent}
      }
      const frame=async()=>{await next();return log()}
      try{
        for(const [i,[x,z]] of path.entries()){
          let f=0,error=Infinity
          while(f++<35){
            const p=c.c03ReadOnly.p,dx=x-p[0],dz=z-p[2]
            error=Math.hypot(dx,dz)
            if(error<.52)break
            const d=[],peak=Math.max(Math.abs(dx),Math.abs(dz))
            if(Math.abs(dx)>.41*peak)d.push(dx<0?'KeyA':'KeyD')
            if(Math.abs(dz)>.41*peak)d.push(dz<0?'KeyW':'KeyS')
            if(i===0&&f<=6||error<.78)d.push('ControlLeft')
            if(i>=2&&error>2.3)d.push('ShiftLeft')
            keys(...d);await frame()
          }
          keys()
          const row={waypoint:i+1,error:+error.toFixed(4),...await frame()}
          stat.way.push(row)
          console.log("U69",JSON.stringify(row))
          if(i===1){
            await frame();await frame();const y0=c.c03ReadOnly.p[1]
            keys('Space')
            let height=0
            for(let j=0;j<23;j++){
              const q=await frame();keys()
              if(!q.ground&&!stat.firstJump)stat.firstJump=q.tick
              height=Math.max(height,c.c03ReadOnly.p[1]-y0)
              if(stat.firstJump&&q.ground){stat.landed=q.tick;break}
            }
            stat.height=+height.toFixed(4)
          }
          if(error>1)break
        }
        await frame();await frame()
        stat.look=route.textContent
        return stat
      }finally{keys()}
    })
    for(const [name,b64] of Object.entries(drive.images)){
      const data=Buffer.from(b64,'base64')
      write(join(out,name+'.png'),data,{flag:'wx'})
      drive.images[name]={bytes:data.length,sha256:hash(data)}
    }
    log("walk",drive)
    save("drive",drive)
    await page.mouse.move(600,235)
    await page.mouse.down({button:'right'})
    await page.mouse.move(280,235,{steps:2})
    await page.mouse.up({button:'right'})
    await tick(11)
    const observed=await status()
    log("view",observed.hint,observed.notice)
    save("observed",observed)
    check(observed)
    const img=await page.evaluate(async()=>{await new Promise(requestAnimationFrame);return document.querySelector('#world').toDataURL('image/png').split(',')[1]})
    write(join(out,'windcomb.png'),Buffer.from(img,'base64'),{flag:'wx'})
  }
  const after=await map()
  save('after',after)`)
sub('+(camp?0:1)+','+1+')
sub('if(!camp)assert(after.stamps===stamp)',`assert(after.stamps===(camp?"风梳双岩":stamp))
  if(camp){
    const d=JSON.parse(read(join(out,'drive.json')))
    assert(d.anims.walk&&d.anims.run&&d.firstJump&&d.landed>d.firstJump&&d.height>.2)
    assert(d.quality===2&&!d.bad&&d.solves===d.steps&&d.way.length===6&&d.way.every(w=>w.error<1))
  }`)
write(out,src,{flag:'wx'})

