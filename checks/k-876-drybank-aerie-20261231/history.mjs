// Read eight raw JSON files via the immutable Git refs and paths in references.json.
// Either supply a local repository with the pinned commits or a directory of <id>.json files.
import {readFileSync} from 'node:fs'
import {createHash} from 'node:crypto'
import {execFileSync} from 'node:child_process'
import assert from 'node:assert/strict'
import {join,resolve} from 'node:path'
const root=resolve(process.argv[2]),useGit=process.argv[3]==='--git'
const get=file=>JSON.parse(readFileSync(new URL(file,import.meta.url)))
const refs=get('references.json'),input={}
for(const [k,{ref,path,blob}] of Object.entries(refs)){
 assert(/^[0-9a-f]{40}$/.test(ref)&&path.startsWith('checks/'))
 const b=useGit?execFileSync('git',['-C',root,'show',ref+':'+path]):readFileSync(join(root,k+'.json'))
 assert.equal(createHash('sha1').update('blob '+b.length+'\0').update(b).digest('hex'),blob,k)
 input[k]=JSON.parse(b)
}
function compare(files,proof){
 const must=(p)=>{if(!p)throw Error("Historical evidence failed cross-check")}
 const old="5f0af37a578a319171bc7a455ab38154b28ad043f61f6c61ea5f0ef3ad197011"
 const out={scope:'Pre-existing arms only. No replay or promotion to DryBank Web.',web:{},cpu:{}}
 for(const key of ['roost','cascade','windward','brook']){
  const d=files[key],a=d.states[2],z=d.states.at(-1)
  const label=proof.journal[key].stamp
  const meets=s=>[s.route,s.toast].includes(label)
  must(d.fresh&&d.closed&&d.status==='COMPLETE'&&d.errors.length===0)
  must(d.events.every(e=>e.trusted)&&d.events.some(e=>e.key==='KeyM'))
  must(d.manifest===(key==='brook'?proof.oldWeb:old)&&d.manifest!==proof.web)
  must(z.label==='returned'&&meets(z)&&d.path.find(meets).steps===z.steps)
  const leg=d.path.filter(v=>v.steps>=a.steps&&v.steps<=z.steps)
  must(leg.every(r=>r.ground&&!r.fallback&&!r.bypass&&r.buffers.every(Boolean)&&r.locked&&!r.lost&&r.quality===2&&!r.auto))
  const dist=leg.reduce((s,v,i)=>s+(i?Math.hypot(v.p[0]-leg[i-1].p[0],v.p[2]-leg[i-1].p[2]):0),0)
  out.web[key]={web:d.manifest,stepStart:a.steps,stampStep:z.steps,stamp:label,samples:leg.length,trusted:d.events.length,
   movementKeys:[...new Set(d.events.map(t=>t.key).filter(k=>k&&k!=='KeyM'))],distanceXZ:+dist.toFixed(6),groundedAtSamples:true,
   start:a.p,end:z.p,device:false}
 }
 const c=files.aerie,v=files.before,w=files.wet,base=files.scope
 must(v.web==='NOT RUN'&&v.stampStep===575&&v.retainedStep===1472)
 out.cpu.prior873={xz:v.candidate.metresXZ,firstStamp:v.stampStep,reopen:v.backMenuStep,retained:v.retainedStep,web:v.web}
 must(c.source===proof.oldSource&&c.build===proof.oldWeb&&c.finalStamps.every(Boolean)&&c.simultaneousMenus===0)
 must(c.checked.length===5&&c.sky.grounded===c.sky.samples&&c.leg.grounded===c.leg.samples)
 out.cpu.prior876={web:c.build,brook:c.leg,aerie:c.sky,stamps:c.stampSteps,stillPresent:c.finalStamps,menuCount:c.menuChecks,
   simultaneousLocalPanels:c.simultaneousMenus,otherEntryChecks:c.checked}
 const j=w.journal
 must(w.source===proof.oldSource&&w.web===proof.oldWeb&&w.solves===27086&&j.collectStep===26878&&j.enteredAgain===27066)
 must(j.menuAfter.title===proof.journal.cascade.stamp&&j.menuAfter.option.includes(proof.journal.cascade.again))
 out.cpu.prior876.cascade={stampAt:j.collectStep,reopenAt:j.enteredAgain,xz:j.loop.xzM,label:j.menuAfter.title}
 const sp=base.markers.find(d=>d.id===proof.visitID)
 must(base.source===proof.source&&base.web===proof.web&&base.totals.PASS===44&&sp.status==='PASS'&&sp.web==='NOT RUN'&&sp.added.visits===1)
 out.dryBankPrior={id:sp.id,ground:sp.settledXYZ,layer:sp.layer,added:sp.added,route:'landing and short walk only',web:sp.web}
 return out
}
const out=compare(input,get('source.json'))
assert.deepEqual(out,get('history.json'))
console.log('Verified eight archived evidence files, four older keyboard walks, two older CPU builds and the current landing baseline.')
