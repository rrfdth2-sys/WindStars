// Read actual R20 samples immediately on both sides of each contact interruption.
import {readFileSync as read,writeFileSync as write} from 'node:fs';
import {createHash} from 'node:crypto';
import assert from 'node:assert/strict';
import {length} from './measure.mjs';
const [file,out]=process.argv.slice(2);
assert(/^private\/[a-z0-9-]+\.trace$/.test(file)&&/^private\/[a-z0-9-]+\.json$/.test(out));
const r=JSON.parse(read(new URL('native-s12.json',import.meta.url))),rows=JSON.parse(read(file));
assert.equal(createHash('sha256').update(JSON.stringify(rows)).digest('hex'),r.trace);
const blocks=[];
for(let i=0;i<rows.length;i++)if(!rows[i][1]){
  if(blocks.at(-1)?.at(-1)!==i-1)blocks.push([]);
  blocks.at(-1).push(i);
}
assert.equal(blocks.flat().length,r.air.length);
const windows=blocks.map(block=>{
  const first=block[0],last=block.at(-1),before=rows[first-1],after=rows[last+1];
  const near=rows.slice(first-1,last+2);assert(before[1]&&after[1]);
  const window=near.map(([xyz,ground,gap],i)=>{
    const t=i+first-1,p=rows[t-1][0];
    return {i:t,xyz,ground,gapMM:gap*1000,dyMM:(xyz[1]-p[1])*1000,dxMM:(xyz[0]-p[0])*1000,travelMM:length(xyz,p)*1000};
  });
  const off=window.slice(1,-1),s=Math.sign(window[0].dxMM);
  return {way:rows[first][5],goal:rows[first][4],first,last,fixedSteps:off.length,elapsedMS:off.length*r.step*1000,
    sameXDirection:window.every(q=>Math.sign(q.dxMM)===s),advanceMM:(off.at(-1).xyz[0]-before[0][0])*1000,
    riseMM:(off.at(-1).xyz[1]-before[0][1])*1000,maxStepAbsDYmm:Math.max(...off.map(z=>Math.abs(z.dyMM))),
    maxDownRayGapMM:Math.max(...off.map(z=>z.gapMM)),window};
});
const result={scope:'R20 native short S12 pass only. Zero-based fixed-step indices, world-space player position. The foot ray gap is not the vertical displacement or an estimate of screen movement.',
  trace:r.trace,step:r.step,windows,safety:'HOLD',owner:'M02'};
write(out,JSON.stringify(result,null,2)+'\n',{flag:'wx'});
console.log(JSON.stringify(windows.map(({window,...q})=>q)));
