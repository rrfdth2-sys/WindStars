// Only the instrumented local launcher imports this file.
import {mkdir,lstat,readFile,writeFile} from 'node:fs/promises'
import {join} from 'node:path'
import assert from 'node:assert/strict'
const entry='https://appassets.androidplatform.net/index.html'
const key=/^WindStars-Frame-([0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12})\.json$/
export async function handleTrace(page,file,directory){
 const name=file.suggestedFilename()
 const id=key.exec(name)?.[1]
 if(!id||page.url()!==entry||!file.url().startsWith('blob:https://appassets.androidplatform.net/'))return false
 let ok=false,saved=''
 try{
  const temp=await file.path()
  const s=await lstat(temp)
  assert(s.isFile()&&s.size>0&&s.size<=8388608)
  const data=await readFile(temp,'utf8')
  const j=JSON.parse(data)
  assert.equal(j.schema,'windstars.cloudbrook.frame.v1')
  assert.equal(j.source,'9040000a2119be6af4e44487781c897398890d60aab8d9d20800bdeac1a523b3')
  assert(j.id===id&&j.build==='CloudBrook-876'&&Array.isArray(j.frames)&&j.frames.length&&j.frames.length<=3200)
  assert(j.stats.frames===j.frames.length&&j.targetMs===10000&&Buffer.byteLength(data)===s.size)
  const original=await page.evaluate(()=>document.querySelector('#ws-full-perf-raw')?.value??'')
  assert(data===original&&page.url()===entry)
  await mkdir(directory,{recursive:true,mode:0o700})
  assert((await lstat(directory)).isDirectory())
  for(let n=0;n<10;n++){
   saved=n?name.slice(0,-5)+'-'+n+'.json':name
   try{
    const dest=join(directory,saved)
    await writeFile(dest,data,{flag:'wx',mode:0o600})
    assert.equal(await readFile(dest,'utf8'),data)
    ok=true;break
   }catch(e){if(e.code!=='EEXIST')throw e}
  }
 }catch{}
 if(ok)console.log('已保存本机记录',saved)
 else console.warn('未能写入，页面仍可复制 JSON。')
 if(page.url()===entry)await page.evaluate(meta=>{
   window.dispatchEvent(new CustomEvent('ws-frame-receipt',{detail:meta}))
 },{id,ok,name:saved}).catch(()=>{})
 return ok
}
