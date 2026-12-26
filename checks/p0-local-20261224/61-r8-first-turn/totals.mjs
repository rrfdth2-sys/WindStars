// Aggregate API time on the normal renderer. Does not reinterpret a poll
// interval as GPU time or infer device throughput from CPU call durations.
import assert from 'node:assert/strict';
import {readFileSync as read,writeFileSync as write} from 'node:fs';
import {createHash} from 'node:crypto';
import {resolve} from 'node:path';
import {pathToFileURL} from 'node:url';
const round=v=>Math.round(v*100)/100;
const digest=b=>createHash('sha256').update(b).digest('hex');
const fields=['link','programLog','shaderLog','linkStatus','uniforms','attributes','completion','batch'];
const pname=new Map([[35714,3],[35718,4],[35721,5],[37297,6]]);
function kind(e){
 switch(e[2]){
  case 'link':return [0,e[5]];
  case 'log':return [1,e[5]];
  case 'shader':return [2,e[4]];
  case 'param':return [pname.get(e[4]),e[6]];
  case 'batch':return [7,e[5]];
  default:throw Error('unrecognized WebGL record');
 }
}
function table(events){
 const totals=fields.map(()=>[0,0,0]);
 for(const e of events){
  const [idx,t]=kind(e),cell=totals[idx];
  assert(Number.isFinite(t)&&t>=0);
  cell[0]++;cell[1]+=t;cell[2]=Math.max(cell[2],t);
 }
 return totals.map(([calls,total,max])=>[calls,round(total),round(max)]);
}
export function detail(source,reportText){
 const d=JSON.parse(reportText),{trace:t}=source;
 assert(d.style!=='clean'&&source.web===d.web&&source.launcher===d.launcher);
 assert(!source.errors.length&&!t.errors.length);
 const {frames,events}=t,moves=d.moves,count=moves.length/d.laps;
 const first=moves[0][2],last=moves[count-1][2],issued=t.inputs[0][3];
 assert.equal(d.timing.ready,t.ready);assert.equal(d.timing.inputIssued,round(issued));
 assert.equal(d.frames.length,frames.length);assert.equal(moves.length,t.inputs.length);
 for(const [i,f] of frames.entries()){
  assert.deepEqual([f.i,f.at,f.end],[d.frames[i][0],d.frames[i][4],d.frames[i][5]]);
  assert(f.checked);
 }
 for(let i=0;i<events.length;i++)if(i)assert(events[i][1]>=events[i-1][1]);
 const slice=(lo,hi)=>events.filter(e=>e[0]>=lo&&e[0]<=hi);
 const phase={
  all:table(events),loading:table(events.filter(e=>e[1]<t.ready)),
  beforeMovement:table(events.filter(e=>e[1]>=t.ready&&e[0]<first)),
  firstLap:table(slice(first,last)),first:table(slice(first,first)),
 };
 for(const i of [2,3,7])if(count>=i)phase['move'+i]=table(slice(moves[i-1][2],moves[i-1][2]));
 if(count===4&&moves[3][1]===-65)phase.move7=table(slice(moves[3][2],moves[3][2]));
 if(d.laps===2)phase.secondLap=table(slice(moves[count][2],moves.at(-1)[2]));
 assert.equal(phase.all[0][0],d.gl.links);assert.equal(phase.all[1][0],d.gl.programLogs);
 assert.equal(phase.all[2][0],d.gl.shaderLogs);assert.equal(phase.all[6][0],d.gl.polls);
 const startLinks=events.filter(e=>e[2]==='link'&&e[4].startsWith('prep'));
 assert.equal(startLinks.length,d.gl.prelinks);
 const lookup=new Map(source.keys.map(([id,key])=>[id,digest(key)]));
 const batchLengths=[],verified=[];
 let preReady=0,used=0,completeBeforeRead=0,late=0,neverRead=0;
 const pollLengths=[],firstWait=[];
 for(const l of startLinks){
  const id=l[3],key=lookup.get(id),p=d.programs.find(x=>x[0]===key);
  assert(p&&p[2]===l[0]&&p[3]===l[1]);
  const calls=events.filter(e=>e[3]===id&&['param','log'].includes(e[2]));
  const done=calls.find(e=>e[2]==='param'&&e[4]===37297&&e[5]===true);
  const read=calls.find(e=>e[2]==='log'||e[4]!==37297);
  if(l[1]<t.ready)preReady++;
  if(done){
   assert.equal(p[6],done[1]);assert(done[0]>l[0]);
   pollLengths.push(done[1]-l[1]);
  }
  if(!read){neverRead++;continue}
  used++;assert.equal(read[2],'log');
  assert.equal(read[1],p[8]);assert.equal(p[10],true);
  if(done&&calls.indexOf(done)<calls.indexOf(read)){
   completeBeforeRead++;
   firstWait.push(Math.max(0,read[1]-read[5]-done[1]));
  }else late++;
  const count=code=>calls.filter(e=>e[2]==='param'&&e[4]===code).length;
  assert(count(35714)===1&&count(35718)===1&&count(35721)===1);
  verified.push(key);
 }
 for(const e of events)if(e[2]==='batch')batchLengths.push(e[5]);
 const samples=arr=>{
  if(!arr.length)return null;
  const sorted=[...arr].sort((a,b)=>a-b);
  return [sorted.length,round(sorted[0]),round(sorted[Math.ceil(sorted.length/2)-1]),round(sorted.at(-1))];
 };
 const coverage={preReady,used,completeBeforeRead,late,neverRead,
  keys:verified.length?digest(JSON.stringify(verified.sort())):null,
  linkToTrue:samples(pollLengths),trueToFirstLogStart:samples(firstWait),batchCpu:samples(batchLengths)};
 assert.equal(used+neverRead,d.gl.prelinks);
 return {web:d.web,reportSHA:digest(reportText),fields,unit:['calls','totalMs','maxMs'],coverageColumns:['n','minMs','p50Ms','maxMs'],coverage,phase};
}
if(process.argv[1]&&pathToFileURL(resolve(process.argv[1])).href===import.meta.url){
 const [raw,report,out]=process.argv.slice(2);
 const result=detail(JSON.parse(read(raw)),read(report));
 write(out,JSON.stringify(result)+'\n',{mode:0o600,flag:'wx'});
 console.log(result.coverage,result.phase.move3??result.phase.first);
}
