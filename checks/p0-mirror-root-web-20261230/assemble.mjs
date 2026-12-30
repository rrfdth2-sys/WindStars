// Transpile only the last archived Trip15 and parser. No engine code is loaded.
import {readFileSync as read,writeFileSync as write}from'node:fs'
import {join}from'node:path'
import {createRequire}from'node:module'
import assert from'node:assert/strict'
import {createHash}from'node:crypto'
import {fileURLToPath}from'node:url'
const [mobile,src,w]=process.argv.slice(2)
const ts=createRequire(join(mobile,'coach/package.json'))('typescript')
const sha=x=>createHash('sha256').update(x).digest('hex')
const script=read(join(src,'window.ts'),'utf8')
assert.equal(sha(script),'567d0ca8e1019834f2cd4fc48fb8c1299047ec4a327de2d0585e2a0b3158de36')
const base=script.slice(0,script.indexOf('class Trip15'))
const load=script.slice(script.indexOf('class Trip15'),script.indexOf('class RootWindow15'))
const start=load.indexOf('    check15(hex15(new Uint8Array(await crypto.subtle.digest')
const stop=load.indexOf('    s.checks=this.data.cells.size')
const check=load.slice(start,stop)
assert(start>0&&stop>start&&check.includes('this.data=unpack15(raw)'))
const emit=(n,t)=>{
 const out=ts.transpileModule(t,{reportDiagnostics:true,compilerOptions:{module:ts.ModuleKind.ESNext,target:ts.ScriptTarget.ES2022}})
 assert(!out.diagnostics?.length)
 write(join(w,n),out.outputText,{flag:'wx',mode:0o600})
 return sha(out.outputText)
}
const cpuCheck=check.replace('check15(this.active,"abort");s.hashed=performance.now();','const hashed=performance.now();').replace('this.data=','const data=')
const worker=base+'\n'+`
globalThis.onmessage=async({data:raw})=>{
 const start=performance.now()
 try{
  ${cpuCheck}
  const stop=performance.now()
  globalThis.postMessage({data,hashMs:hashed-start,parseMs:stop-hashed},[raw.buffer])
  globalThis.postMessage({detached:raw.byteLength===0})
 }catch{globalThis.postMessage({failed:true})}
}
`
const traced=load.replace('const len=res.headers','note16("headers",0);const len=res.headers')
 .replace('s.chunks++;','s.chunks++;note16("chunk",s.read);')
const direct=traced.slice(0,traced.indexOf('  select(){'))+traced.slice(traced.indexOf('  stop(reason:string)'))
const off=direct.replace('class Trip15','class Transfer16').replace(check,'    this.data=await send16(raw,signal);check15(this.active,"abort");\n')
assert(!off.includes('crypto.subtle.digest')&&direct.includes(check))
const common=read(fileURLToPath(new URL('./probe.ts',import.meta.url)),'utf8')
const meta={compiler:ts.version,source:sha(script),parser:sha(base),validation:sha(check),
 main:emit('probe.mjs',base+direct+off+common),worker:emit('check.js',worker),originalRead:sha(load.slice(load.indexOf('    const res=await fetch'),start))}
write(join(w,'build.json'),JSON.stringify(meta,null,2)+'\n',{flag:'wx'})
console.log('Built isolated verification modules only.')
