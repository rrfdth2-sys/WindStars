// Faults are applied to copies of audit records in memory, never to a running scene.
import {readFileSync} from 'node:fs'
import {createHash} from 'node:crypto'
import assert from 'node:assert/strict'
const original=f=>readFileSync(new URL(f,import.meta.url),'utf8')
import {audit} from './verify-touch.mjs'
function trial(name,edit=undefined){
 const w=JSON.parse(original('touch.json')),files={}
 if(edit)edit(w,files)
 files['touch.json']=JSON.stringify(w)
 const check=()=>audit(path=>files[path]??original(path),()=>{})
 if(edit)assert.throws(check,{name:'AssertionError'});else check()
 console.log(name,edit?'REJECTED':'ACCEPTED')
}
function table(where,column,value){
 return (w,files)=>{
   let hits=0
   for(const path of Object.keys(w.frames)){
     const [titles,...body]=original(path).trimEnd().split('\n')
     const header=titles.split('\t'),i=header.indexOf(column)
     assert(i>=0)
     for(let j=0;j<body.length;j++){
        const row=body[j].split('\t')
        if(where(Object.fromEntries(header.map((k,n)=>[k,row[n]])))){
          row[i]=value
          body[j]=row.join('\t')
          hits++
          break
        }
     }
     if(hits){
        const text=[titles,...body,''].join('\n')
        files[path]=text
        w.frames[path]=createHash('sha256').update(text).digest('hex')
        break
     }
   }
   assert.equal(hits,1)
 }
}
trial('Original')
trial('Untrusted click',w=>w.inputs.find(x=>x[1]==='click'&&x[2]==='exit')[3]=false)
trial('Missing reboarding click',w=>w.inputs.splice(w.inputs.findLastIndex(x=>x[1]==='click'&&x[2]==='board'),1))
trial('Old key changed',w=>w.after.hashes[0]='invalid')
trial('Legacy overwrite',w=>w.closedLog.legacyOverwrites++)
trial('Duplicate solve',table(q=>q.phase==='ride','solves','7'))
trial('Broken step count',table(q=>q.phase==='exit','step','-1'))
trial('Buffer lost',table(q=>q.phase==='ride','bothBuffers','0'))
trial('Wrong vehicle',table(q=>q.phase==='board','otherStill','0'))
trial('Unsafe movement at landing',table(q=>q.phase==='walk'&&+q.step>1000,'v','0.14'))
trial('Blocked transfer',table(q=>q.phase==='exit','blocker','1'))
trial('Missing capsule on foot',table(q=>q.phase==='walk'&&+q.step>1000,'capsule','0'))
trial('Dropped transfer arc',table(q=>q.phase==='exit','y','4.7'))
trial('Early reversal',table(q=>q.command==='DWELL','command','DRIVE'))
trial('Exit despite adjacent refusal',table(q=>+q.step>=JSON.parse(original('touch.json')).events.at(-1).step,'phase','exit'))

trial('Full activation',table(q=>q.phase==='ride','active','7784'))
trial('83 revoked',table(q=>q.phase==='walk','motionFault','1'))
trial('85 failed',table(q=>q.phase==='ride','cabinFault','1'))
trial('Wrong source',w=>w.source='invalid')
trial('Lost speed control',w=>w.environment.sliderCount=0)
