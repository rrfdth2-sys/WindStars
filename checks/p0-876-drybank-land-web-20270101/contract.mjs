// Contract only. Synthetic event arithmetic, no game state, native run or rendering.
import {derive,collect,distinct} from './meter.mjs'
import {readFileSync as read} from 'node:fs'
import {join,dirname} from 'node:path'
import {fileURLToPath} from 'node:url'
import {spawnSync} from 'node:child_process'
import {prepare,sha,pins} from './terrain.mjs'
import assert from 'node:assert/strict'
import {targets} from './probe.mjs'
const [app,delta]=process.argv.slice(2)
const root=dirname(fileURLToPath(import.meta.url))
const args=['--verify-terrain',delta]
new Function('return ('+collect.toString()+')')
const q=await prepare(app,delta,true)
const sites=targets(q.body.toString()).map(({condition,...loc})=>{new Function('return '+condition);return loc})
const dry=(file,args)=>spawnSync(process.execPath,[join(root,file),app,...args],{encoding:'utf8',timeout:6000})
const rejects=[]
for(const [file,key,args] of [
 ['terrain.mjs','extra arguments',['--verify','--bad','extra']],
 ['terrain.mjs','lookalike option',['--board']],
 ['terrain.mjs','missing delta',['--terrain']],
 ['terrain.mjs','stock with delta',['--stock',delta]],
 ['terrain.mjs','different JSON',['--verify-terrain',join(root,'delta.json')]],
 ['meter.mjs','meter missing delta',['--terrain']],
 ['meter.mjs','meter ambiguous mode',[]],
 ['meter.mjs','meter extra delta',['--stock',delta]]]){
 const p=dry(file,args)
 assert(p.status===1&&!p.stdout.includes('正在加载')&&p.stderr.includes('AssertionError'),key)
 rejects.push(key)
}
distinct(app,root)
assert.throws(()=>distinct(app,app))
assert.throws(()=>distinct(app,join(app,'web')))
const empty=derive([])
assert(Object.values(empty).every(x=>x===null))
const input=[{kind:'ready',at:10,loading:false},{kind:'highOpportunity',at:20,quality:2,adaptive:false,p:[0,0,115],level:'L0'},
 {kind:'mapAction',high:true,eventAt:100,at:102},{kind:'mapOpened',at:107},{kind:'mapOpportunity',at:115,stillOpen:true},
 {kind:'chooseRavine',eventAt:200,at:202},{kind:'landmark',at:240,level:'L0',quality:2,adaptive:false},
 {kind:'longtask',start:8,ms:35},{kind:'longtask',start:90,ms:60},{kind:'launcherHigh',at:15},{kind:'navigation',at:0}]
const x=derive(input)
assert(x.mapEventToOpenMs===7&&x.mapDispatchToOpenMs===5&&x.mapEventToTwoRafsMs===15&&x.landmarkAfterClickMs===40&&x.maxTaskStartedByReadyMs===35)
const fail=[]
for(const [i,v,attr]of [
 [9,{at:21},'highOpportunityMs'],[10,{kind:'other'},'highOpportunityMs'],[0,{loading:true},'mapOpenMs'],[1,{quality:1},'highOpportunityMs'],[1,{adaptive:true},'highOpportunityMs'],
 [1,{p:[1,18,78]},'highOpportunityMs'],[2,{high:false},'mapOpenMs'],[2,{eventAt:108},'mapEventToOpenMs'],
 [3,{at:101},'mapOpenMs'],[4,{stillOpen:false},'mapEventToTwoRafsMs'],[6,{level:'L-1'},'landmarkAfterClickMs']]){
 const list=structuredClone(input)
 Object.assign(list[i],v)
 assert.equal(derive(list)[attr],null)
 fail.push([i,Object.keys(v)[0],attr])
}
const a=dry('terrain.mjs',[]),b=dry('terrain.mjs',args)
assert(a.status===0&&b.status===0)
assert(JSON.parse(a.stdout).served===pins.original&&JSON.parse(b.stdout).served===pins.candidate)
console.log(JSON.stringify({node:process.version,offlineOnly:true,actualPlay:'NOT RUN',cliRejections:rejects,originalDefault:true,
 pinnedDelta:true,reportOutsideApp:true,blockedAppAndWeb:true,arithmeticFixturesOnly:true,nullOnMissing:true,invalidMetrics:fail,
 observer:sha(read(join(root,'meter.mjs'))),cloudProbePositionsNotExecuted:sites},null,1))
