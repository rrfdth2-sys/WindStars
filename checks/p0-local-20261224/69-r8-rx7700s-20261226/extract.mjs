// Export only numeric observations, actions and allow-listed diagnostic metadata.
// Read-only input. Use a fresh output directory for each export.
import {readFileSync as read,writeFileSync as write,mkdirSync} from 'node:fs';
import {join} from 'node:path';
import {createHash} from 'node:crypto';
import assert from 'node:assert/strict';
const [out,...tags]=process.argv.slice(2);
assert(tags.length&&[out,...tags].every(t=>/^[a-z0-9-]+$/.test(t)));
mkdirSync(out);
const sha=b=>createHash('sha256').update(b).digest('hex');
const pick=(o,keys)=>Object.fromEntries(keys.split(' ').filter(k=>o[k]!==undefined).map(k=>[k,o[k]]));
const safe=s=>{
 assert(!/([a-z]:[\\/](?!\/)|file:\/\/|\/Users\/|\/home\/|\/tmp\/|privateFixture|localStorage|data:image|bearer |\.save\.|token=|\.zip|\.glb|\.ktx2|\.usdz|\.png|cookie|shaderSource|keyCode|https?:\/\/[^a])/i.test(s));
 return s;
};
const time='raf sim rapier solver queryStep queryOther frame render readMs listenerLag observerMs'.split(' ');
const measures='serial step steps solverCalls fullIndexes queryStepCalls queryOtherCalls reads queries draw tri programs parts bodies active blocked speed tick permitted bypass'.split(' ');
const fields='segment phase seat capsule ground deck cabin door fixedBody pinned pins reason mineEpoch legs zone brake lock queue opens closes rebinds coachEpoch coachCount refusals identity receiver donor authority vehicles lifts hold'.split(' ');
const headers=['state',...measures,...time];
for(const tag of tags){
 const raw=read(join(tag,'trace.json')),meta=read(join(tag,'run.json'));
 const {samples,events,keys,limit}=JSON.parse(raw),run=JSON.parse(meta);
 assert(!limit&&run.tag===tag&&run.start.utc&&run.end.utc);
 const status=run.completed?'completed':'preliminary';
 assert(status==='completed'||tag==='q1-a1');
 const config=pick(run,'tag version quality variant web launcherSHA entry viewport fixtureMatch cpu profile powerStart powerEnd start end driver observer browser fresh pre post assets assetSet errorCount');
 for(const k of ['pre','post'])if(config[k])config[k]=pick(config[k],'engine viewport size dpr quality adaptive shake flow blur sun weather khr offline visible context legacy copy canCall platform receiver unselected ground active total step vehicles lifts pins parts regions clips bones owners native hasCoachGuard');
 const milestones=run.marks.map(r=>[r.label,r.serial]);
 const moves=run.moves.map(m=>pick(m,'target steps pushes displacementMm residualMm ground cabin deck'));
 const stages=Object.fromEntries(Object.entries(run.stages).map(([k,v])=>[k,[v.from,v.to]]));
 const clicks=events.map(e=>pick(e,'name label downTrusted downHandler initialStep initialSerial initialTree clickTrusted clickEvent clickStart clickEnd afterHandlerActive afterHandlerTree afterHandlerStep nextRAF nextSerial nextSteps nextSim nextRapier nextCPU nextRender nextActive nextStep nextTree enabledAt enabledSerial followingRAF'));
 const states=[],codes=new Map();
 const frames=samples.map(r=>{
   assert(r.ownerSteps===r.step&&r.fixed===r.steps&&r.parts===r.colliders&&r.epoch===r.mineEpoch);
   assert(r.active<=7784&&r.deckCount===7784&&r.cameraMoves===0&&!r.cameraHeld);
   assert((r.fallback||'')===r.reason);
   const state=JSON.stringify(fields.map(k=>r[k]??null));
   if(!codes.has(state)){codes.set(state,states.length);states.push(JSON.parse(state))}
   return [codes.get(state),...measures.map(k=>r[k]??null),...time.map(k=>+r[k].toFixed(3))];
 });
 const result={status,source:[sha(meta),sha(raw)],config,milestones,moves,stages,clicks,keyboard:keys,fields,states,headers};
 const start=JSON.stringify(result,null,1).slice(0,-2);
 const packed=safe(start+', "frames":[\n'+frames.map(a=>JSON.stringify(a)).join(',\n')+'\n]}\n');
 write(join(out,tag+'.json'),packed,{flag:'wx'});
 console.log(tag,status,frames.length,states.length,packed.length,sha(packed));
}
