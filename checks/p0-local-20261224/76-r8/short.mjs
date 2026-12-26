// Use the production launcher through 76 and stop after the common empty-call window.
import assert from 'node:assert/strict';
import {readFileSync as read,writeFileSync as write} from 'node:fs';
import {spawnSync} from 'node:child_process';
const [arm,h,k,root,n65,out]=process.argv.slice(2);
const replace=(s,a,b)=>{assert.equal(s.split(a).length,2,a);return s.replace(a,()=>b)};
function brief(){
 const a=station.indexOf(' const arrive=await page.evaluate'),b=station.indexOf(' const protectedKeys=',a);
 assert(a>0&&b>a);
 station=station.slice(0,a)+`
 const arrive=await page.evaluate(async()=>{
  const a=window.__rail72;
  for(let i=0;i<52;i++){
   await new Promise(r=>requestAnimationFrame(r));
   const s=a.frames.at(-1);if(!s||s.phase!=='calling'||!s.safe||!s.deck||s.door||s.hold||s.fallback||s.active!==106||s.steps!==s.solves)throw Error('recall guard');
   if(a.frames.length>=32)return {tick:s.t,v:s.v,active:s.active};
  }
  throw Error('short call timed out');
 });
 const trace=await page.evaluate(()=>{const a=window.__rail72;return {frames:a.frames,clicks:a.clicks}});
 const result={trace,checks:{calling:arrive.v>0}};
`+station.slice(b);
}
let s=read(new URL('web.mjs',import.meta.url),'utf8');
s=replace(s,'const script=resolve(out+',`
const a=s.indexOf('mkdirSync(out);'),b=s.indexOf('const depart=clicks.find',a),c=s.indexOf('assert(clicks.every',b);
assert(a>0&&b>a&&c>b);
s=s.slice(0,a)+${JSON.stringify(brief.toString().slice(brief.toString().indexOf('{')+1,-1))}+s.slice(a,b)+s.slice(c);
const script=resolve(out+`);
const p=out+'.short.mjs';write(p,s,{flag:'wx'});
const run=spawnSync(process.execPath,[p,arm,h,k,root,n65,out],{stdio:'inherit'});assert.equal(run.status,0);
