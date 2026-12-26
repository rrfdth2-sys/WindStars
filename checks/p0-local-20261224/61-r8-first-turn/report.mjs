// Strip profiles, paths, shader text, world data and renderer identifiers other than model.
// Numeric columns keep the first-visit and revisit calculations reproducible.
import assert from 'node:assert/strict';
import {createHash} from 'node:crypto';
import {readFileSync as read,writeFileSync as write} from 'node:fs';
import {resolve} from 'node:path';
import {pathToFileURL} from 'node:url';
export function report(source,outfile){
const {trace:t,rows,pre,post,errors,keys,backend,web,entry,launcher,quality,laps,style}=source;
assert.deepEqual(errors,[]);assert.deepEqual(t.errors,[]);
assert(pre.checked&&pre.ready>0&&pre.menu>=pre.ready&&!pre.old&&!post.old&&pre.offline);
assert.deepEqual(pre.px,[1280,720]);assert.deepEqual(post.px,pre.px);
assert(!pre.toggles.some(Boolean)&&pre.sun===10.35&&pre.q===quality&&pre.dpr===1);
assert(t.frames.every(f=>f.checked)&&rows.every(f=>f.pins&&!f.fallback&&f.steps===f.fixed));
assert(post.closed&&post.pins.every(Boolean)&&post.total===7784&&post.forge===52211&&post.regions===10);
assert(source.terrain&&post.clips===28&&post.bones===65);
assert(backend==='native'||pre.khr===(backend==='khr'));
const count=t.inputs.length/laps;assert([1,3,12].includes(count));
const round=x=>Number.isFinite(x)?+x.toFixed(2):null;
const sum=a=>round(a.reduce((x,y)=>x+y,0));
const hash=b=>createHash('sha256').update(b).digest('hex');
const info=new Map(keys.map(([id,k])=>[id,hash(k)]));
const route=[65,130,195,130,65,0,-65,-130,-195,-130,-65,0];
const phases=['mirror','screen','prepMirror','prepScreen'];
const data={web,launcher,entry,backend,version:source.version,engine:t.engine,khr:pre.khr,quality,style,laps,lead:source.lead,
 size:pre.px,dpr:pre.dpr,sun:pre.sun,weather:pre.weather,adaptive:pre.toggles[0],shake:pre.toggles[1],blur:pre.toggles[2],flow:pre.toggles[3],
 assets:source.assets,terrain:source.terrain,warm:source.warm,queue:post.queue??null,
 guards:{total:post.total,active:post.active,forge:post.forge,regions:post.regions,closed:post.closed,
 pins:post.pins,clips:post.clips,bones:post.bones,oldSlotAbsent:!post.old,offline:pre.offline,errors:errors.length,checked:true}};
const frame=n=>t.frames[n-1];
const sample=new Map(rows.map(r=>[r.ownerSteps,r]));
const lookup=f=>sample.get(f.steps);
const moved=t.frames.filter((f,i)=>f.moves&&(f.moves!==t.frames[i-1]?.moves));
assert.equal(moved.length,t.inputs.length);
const events=(n,key)=>t.events.filter(e=>e[0]===n&&e[2]===key);
const first=moved[0],last=moved.at(-1);
const links=t.events.filter(e=>e[2]==='link');
const polled=t.events.filter(e=>e[2]==='param'&&e[4]===37297);
const logs=t.events.filter(e=>e[2]==='log');
const param=(id,k)=>t.events.filter(e=>e[2]==='param'&&e[3]===id&&e[4]===k);
const prep=l=>l[4].startsWith('prep');
const programs=links.filter(l=>prep(l)||l[0]>=first.i);
const total=(k,filter=()=>true)=>t.events.filter(e=>e[2]===k&&filter(e)).length;
data.timing={ready:t.ready,menu:t.menu,launcherReturn:round(source.returnMs),down:t.down,
 inputIssued:round(t.inputs[0][3]),inputReceived:t.inputs[0][2],firstTurnEnd:first.end,
 firstTurnNext:frame(first.i+1).at,firstHotspotNext:frame(moved[Math.min(2,count-1)].i+1).at,
 firstLapNext:count===12?frame(moved[11].i+1).at:null,lastLapNext:frame(last.i+1).at};
data.gl={links:links.length,programLogs:logs.length,shaderLogs:total('shader'),linkChecks:total('param',x=>x[4]===35714),
 failed:total('param',x=>x[4]===35714&&x[5]!==true),uniformQueries:total('param',x=>x[4]===35718),
 attributeQueries:total('param',x=>x[4]===35721),nonemptyLogs:logs.filter(e=>e[6]).length,
 shaderMessages:total('shader',x=>x[5]),polls:polled.length,falsePolls:polled.filter(x=>!x[5]).length,
 pollMs:sum(polled.map(x=>x[6])),maxPollMs:round(Math.max(0,...polled.map(x=>x[6]))),
 startupLinkCount:links.filter(l=>l[0]<first.i&&!prep(l)).length,
 startupLogMs:sum(logs.filter(l=>l[0]<first.i).map(l=>l[5])),prelinks:links.filter(prep).length,
 lastReadyAt:polled.filter(x=>x[5]===true).at(-1)?.[1]??null,
 firstInputReady:polled.filter(x=>x[5]===true&&x[1]<t.inputs[0][2]).length};
assert.equal(data.gl.failed,0);
// Report launch, receipt, render and following callback separately. The GPU
// may present later. The launcher clock has a different origin from performance.now().
const issued=t.inputs[0][3],hot=frame(moved[Math.min(2,count-1)].i+1).at;
const startup=t.frames.filter(f=>f.at<t.ready),prelinks=links.filter(prep);
data.clock={firstFrame:t.frames[0].at,firstScreenEnd:t.frames[0].end,
 beforeReadyFrames:startup.length,firstPrepLink:prelinks[0]?.[1]??null,
 linksBeforeReady:prelinks.filter(l=>l[1]<t.ready).length,
 completeBeforeIssued:polled.filter(x=>x[5]===true&&x[1]<issued).length,
 fromReadyToIssued:round(issued-t.ready),inputQueueMs:round(t.inputs[0][2]-issued),
 firstResponse:round(first.end-issued),firstResponseNext:round(frame(first.i+1).at-issued),
 readyToHotNext:round(hot-t.ready),issuedToHotNext:round(hot-issued),
 readyToLastColdNext:round(frame(moved[count-1].i+1).at-t.ready),
 prepProgramLogs:logs.filter(e=>e[4].startsWith('prep')).length,
 prepShaderLogs:total('shader',e=>e[3].startsWith('prep'))};
assert.equal(data.clock.prepProgramLogs+data.clock.prepShaderLogs,0);
data.frameColumns='id steps input yawRad begin end prevRAF cpu sim rapier render fixed draws triangles programs cameraMoves active'.split(' ');
data.frames=t.frames.map(f=>{
 const row=lookup(f)??{};
 return [f.i,f.steps,f.moves,f.yaw,f.at,f.end,round(row.raf),round(row.frame),round(row.sim),round(row.rapier),round(row.render),
 row.fixed??null,row.draw??null,row.tri??null,row.programs??f.programs,row.cameraMoves??null,row.active??null];
});
data.moveColumns='input offsetPx frame inputIssued received screenEnd nextFrameBegin nextRAF render cpu sim rapier draws triangles links logCount logMs shaderCount uniformCount uniformMs'.split(' ');
data.moves=moved.map((f,i)=>{
 const [seq,dx,received,issued]=t.inputs[i],r=lookup(f),next=frame(f.i+1);
 assert.equal(seq,i+1);assert.equal(f.moves,seq);assert.equal(dx,count===1?195:route[i%count]);assert(Math.abs(f.yaw+dx*.005)<.0001);
 assert(r?.cameraMoves===1&&r.cameraHeld&&lookup(next)?.raf>0);
 const uniforms=events(f.i,'param').filter(e=>e[4]===35718);
 const log=events(f.i,'log');
 return [seq,dx,f.i,round(issued),received,f.end,next.at,round(lookup(next).raf),round(r.render),round(r.frame),
 round(r.sim),round(r.rapier),r.draw,r.tri,events(f.i,'link').filter(l=>!prep(l)).length,
 log.length,sum(log.map(l=>l[5])),events(f.i,'shader').length,uniforms.length,sum(uniforms.map(e=>e[6]))]
});
data.phases=phases;
data.batchColumns='frame phase links cpuMs'.split(' ');
data.batches=t.events.filter(e=>e[2]==='batch').map(e=>[e[0],phases.indexOf(e[3]),e[4],round(e[5])]);
data.programColumns='keySHA256 phase linkFrame linkAt falsePolls trueFrame trueAt firstLogFrame logAt logMs linkStatus uniformCount uniformMs attributes uniformFrame uniformAt statusFrame attributeFrame'.split(' ');
data.programs=programs.map(l=>{
 const id=l[3],poll=param(id,37297),ready=poll.find(x=>x[5]===true),log=logs.find(x=>x[3]===id);
 const u=param(id,35718)[0],attr=param(id,35721)[0],ok=param(id,35714)[0],key=info.get(id);
 assert(key&&phases.includes(l[4]));
 return [key,phases.indexOf(l[4]),l[0],l[1],poll.filter(x=>!x[5]).length,ready?.[0]??null,ready?.[1]??null,
 log?.[0]??null,log?.[1]??null,round(log?.[5]),ok?.[5]??null,u?.[5]??null,round(u?.[6]),attr?.[5]??null,u?.[0]??null,u?.[1]??null,ok?.[0]??null,attr?.[0]??null];
});
const quant=(data,p)=>data.slice().sort((a,b)=>a-b)[Math.ceil(p*data.length)-1];
data.summary=Array.from({length:laps},(_,lap)=>{
 const group=data.moves.slice(lap*count,lap*count+count),a=group[0],z=group.at(-1),third=group[Math.min(2,count-1)];
 const span=data.frames.filter(x=>x[0]>a[2]&&x[0]<=z[2]+1);
 const raf=span.map(x=>x[6]);
 return {lap:lap+1,intervals:raf.length,rafTotal:sum(raf),rafP50:quant(raf,.5),rafP95:quant(raf,.95),
  rafMax:Math.max(...raf),elapsed:round(z[6]-a[3]),firstThree:round(third[6]-a[3]),
  movedRender:sum(group.map(x=>x[8])),movedRenderP50:quant(group.map(x=>x[8]),.5),
  movedNextRAF:sum(group.map(x=>x[7])),links:sum(group.map(x=>x[14])),logs:sum(group.map(x=>x[15])),
  logMs:sum(group.map(x=>x[16])),shaderLogs:sum(group.map(x=>x[17])),uniforms:sum(group.map(x=>x[18])),uniformMs:sum(group.map(x=>x[19]))};
});
const json=JSON.stringify(data)+'\n';
assert(!/\/(?:tmp|workspace|home)\/|localStorage|Bearer |data:image|function\(/.test(json));
write(outfile,json,{mode:0o600,flag:'wx'});
return data;
}
if(process.argv[1]&&pathToFileURL(resolve(process.argv[1])).href===import.meta.url){
 const [infile,outfile]=process.argv.slice(2);
 const data=report(JSON.parse(read(infile)),outfile);
 console.log(JSON.stringify({time:data.timing,queue:data.queue,gl:data.gl,batches:data.batches,laps:data.summary}));
}
