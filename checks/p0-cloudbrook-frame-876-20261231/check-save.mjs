// Real local writes. Fake Playwright notification sink and downloaded temp file only.
import {readFile as read,writeFile as write,mkdir,readdir,lstat,symlink} from 'node:fs/promises'
import {join,resolve} from 'node:path'
import {createHash} from 'node:crypto'
import {handleTrace} from './save-trace.mjs'
import assert from 'node:assert/strict'
process.umask(0o077)
const [raw,trial]=process.argv.slice(2).map(x=>resolve(x))
const text=await read(raw,'utf8'),data=JSON.parse(text)
const expected='https://appassets.androidplatform.net/index.html'
const name='WindStars-Frame-'+data.id+'.json'
const disk=join(trial,'exports')
await mkdir(trial)
let stored=text,ack
const page={url:()=>expected,evaluate:async(fn,msg)=>msg?ack=msg:stored}
const d={suggestedFilename:()=>name,url:()=>'blob:https://appassets.androidplatform.net/trace',path:async()=>raw}
const checks={}
async function test(label,ok,download=d,browser=page,directory=disk){
 ack=undefined
 const result=await handleTrace(browser,download,directory)
 assert.equal(result,ok,label)
 if(ack){assert.equal(ack.id,data.id);assert.equal(ack.ok,ok)}
 if(ok){assert(ack);assert.equal(await read(join(disk,ack.name),'utf8'),text)}
 checks[label]=true
}
await test('reject-traversal',false,{...d,suggestedFilename:()=>'../'+name})
await test('reject-extension',false,{...d,suggestedFilename:()=>name+'.cmd'})
await test('reject-external',false,{...d,url:()=>'https://invalid.example/file'})
await test('reject-origin',false,d,{...page,url:()=>expected+'?path'})
await test('reject-non-blob',false,{...d,url:()=>expected})
await test('reject-download-error',false,{...d,path:async()=>{throw Error()}})
stored='different'
await test('reject-page-mismatch',false)
for(const [kind,b] of Object.entries({schema:JSON.stringify({...data,schema:'unknown'}),build:JSON.stringify({...data,build:'other'}),
 empty:JSON.stringify({...data,frames:[]}),wrongId:JSON.stringify({...data,id:'not-matching'}),bad:'{',size:'z'.repeat(8388609)})){
 stored=b
 const path=join(trial,kind)
 await write(path,b,{flag:'wx'})
 await test('reject-'+kind,false,{...d,path:async()=>path})
}
stored=text
await test('reject-export-to-file',false,d,page,join(trial,'bad'))
assert(!(await readdir(trial)).includes('exports'))
await test('write-read-equal',true)
await test('avoid-overwrite',true)
assert.notEqual(ack.name,name)
const files=await readdir(disk)
assert.equal(files.length,2)
for(const k of files){
 assert((await lstat(join(disk,k))).isFile())
 assert.equal(await read(join(disk,k),'utf8'),text)
}
const result={scope:'Node filesystem and actual native sample, mocked Playwright notification and download interface. No browser I/O.',
 bytes:Buffer.byteLength(text),sha256:createHash('sha256').update(text).digest('hex'),copies:files.length,checks}
await write(join(trial,'checked.json'),JSON.stringify(result,null,1)+'\n',{flag:'wx'})
console.log('checks done',Object.keys(checks).length)
