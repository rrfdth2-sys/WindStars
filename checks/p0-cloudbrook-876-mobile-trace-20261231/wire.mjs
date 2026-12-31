// Real JS sender -> Node MessageChannel -> Java 8 FrameTransfer -> memory output.
// The framework and system picker are not involved. Picker messages are fixture acknowledgements.
import {readFileSync as read,writeFileSync as write} from 'node:fs'
import {spawn} from 'node:child_process'
import {createInterface} from 'node:readline'
import {resolve,join} from 'node:path'
import {createHash} from 'node:crypto'
import {MessageChannel} from 'node:worker_threads'
import {once} from 'node:events'
import assert from 'node:assert/strict'
import {verify} from './check-report.mjs'
const [cp,root,out]=process.argv.slice(2)
let listener
const win={addEventListener(k,f){if(k==='message')listener=f}}
Object.assign(globalThis,{window:win,document:{hidden:false,addEventListener(){}},location:{href:'https://appassets.androidplatform.net/index.html'},isSecureContext:true})
win.top=win
const {openAndroidFramePort}=await import('./android-port.mjs')
const results=[]
for(const name of ['manual','travel']){
 const file=resolve(root,name+'.json'),txt=read(file,'utf8'),j=JSON.parse(txt),audit=verify(j)
 assert(audit.completeWindow&&!audit.review.length&&j.recorder==='C876-A01')
 const api=openAndroidFramePort()
 const channel=new MessageChannel()
 listener({isTrusted:true,source:null,origin:'',data:'windstars-frame-v1',ports:[channel.port1]})
 const child=spawn('java',['-Xmx96m','-cp',cp,'art.windstars.realm.PortRig',file],{stdio:['pipe','pipe','inherit']})
 const done=once(child,'exit')
 const statuses=[],commands=[],replies=[]
 let bytes=0
 const lines=createInterface({input:child.stdout})
 lines.on('line',s=>{replies.push(s.split(':')[0]);channel.port2.postMessage(s)})
 channel.port2.on('message',s=>{
  assert.equal(typeof s,'string')
  assert(s.length<=33000)
  const a=s.split(':');commands.push([a[0],s.length])
  if(a[0]==='chunk')bytes+=Buffer.from(a[3],'base64').length
  child.stdin.write(s+'\n')
 })
 try{
  const final=await new Promise(resolve=>api.save(txt,j.id,n=>statuses.push(n),(v,msg)=>{statuses.push(msg);resolve(v)}))
  assert.equal(final,'written')
  const [code]=await done;assert.equal(code,0)
  assert.equal(bytes,Buffer.byteLength(txt))
  assert.equal(commands.length,1+Math.ceil(bytes/24576))
  assert.deepEqual(replies.slice(-2),['picker','written'])
  assert(!api.pending)
  results.push({name,bytes,sha:createHash('sha256').update(txt).digest('hex'),commands,replies,statuses,javaByteEqual:true,streamFailuresChecked:['null','write','flush','close']})
 }finally{child.stdin.end();lines.close();channel.port1.close();channel.port2.close()}
}
write(out,JSON.stringify({scope:'Node port and JVM only. Picker messages simulated; document provider NOT RUN.',results},null,1)+'\n',{flag:'wx'})
console.log(results.map(i=>[i.name,i.bytes,i.commands.length-1,i.javaByteEqual]))
