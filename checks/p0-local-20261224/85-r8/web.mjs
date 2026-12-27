// Same 69/72 station controls, own verified 83 or 85 production launcher.
// Both arms persist the identical 18-frame Q1 window. An optional B ride continues in that profile.
import assert from 'node:assert/strict';
import {readFileSync as read,writeFileSync as write} from 'node:fs';
import {resolve,join} from 'node:path';
import {createHash} from 'node:crypto';
import {spawnSync} from 'node:child_process';
process.umask(0o077);
const [arm,archive,ref,root,n65,out,extended]=process.argv.slice(2);
assert(['A','B'].includes(arm)&&out&&(!extended||extended==='ride'&&arm==='B'));
const sha=v=>createHash('sha256').update(v).digest('hex');
let s=read(join(archive,'web.mjs'),'utf8');
assert.equal(sha(s),'aaec1c77da49460b144bb2fea65e9dffc012f1deaaac3bf4eeb37080a51eeb72');
function sub(a,b){assert.equal(s.split(a).length,2,a);s=s.replace(a,()=>b)}
const proof=JSON.parse(read(join(root,'../package-proof.json')));
assert.equal(proof.release,'HOLD');
assert.equal(proof.source,arm==='A'?'8e778eaaf8fd7584e9e202a3eb21ce3e5d0cb812aa0a0df8ccd4735f12fcf433':'f756510e662f79334c4574245ee3b8e339555c117328c50d3c8499848f257a2f');
sub("const v=arm==='A'?'69':'72';","const v=arm==='A'?'83':'85';");
sub('809381dba46ef1643a5ef86352706da4e96d5b29323122f6156e4eb4979e592a','21f94fd8d7e279ea0140755b1c459b9f6f659c8ec830a925b1d45ca50d484484');
sub('146eb26a0792e392f69900dc202acbcd9479891db1453f606d20ef9bfc30bdbf','cc910f7a4ddcfb309dc9e33370ec793102057cbf6a648fa16e1fba5c45c0c090');
sub('bde0e6f569601be6164cf39578c14a5366b01a53299fc12ac4786003ea210332','c38473ffcd8e8e2d63ac82e57908296b4c81cf4928c32fff820eec01b61f9754');
sub('d4e764f5a3451bd9ef401a6660bc1c15f36f73ed24decb47bb51f522eacda62e','74636e77a3f098b42e6fe417f2eec1a813604585810327d8b762460331e9a5b8');
sub('r72:e.__p0Trip72?.()', "r83:e.__p0Motion83?.(),r85:e.__p0Cabin85?.(),route83:q.travel.motion83,quality:document.querySelector('#quality').selectedIndex,width:e.width,height:e.height");
function prep(extended){
 const a=station.indexOf(" const arrive=await page.evaluate"),b=station.indexOf(" const protectedKeys=",a);
 assert(a>0&&b>a);
 const capture=async()=>{
  const t=window.__rail72;
  for(let i=0;i<50;i++){
   await new Promise(r=>requestAnimationFrame(r));
   const f=t.frames.at(-1);if(!f)continue;
   if(f.phase!=='calling'||!f.safe||f.hold||f.fallback||!f.deck||f.door||f.steps!==f.solves||f.active!==106||f.quality!==1||!f.draw||!f.tri)throw Error('unexpected call state');
   if(i%6===0)console.info('station69 motion',i,f.step,f.active,f.reads,f.full,f.quality,f.width,f.height);
   if(t.frames.length>=18)return {steps:f.step,v:f.v,active:f.active,dpr:devicePixelRatio};
  }
  throw Error('no call');
 };
 let early=" const arrive=await page.evaluate("+capture.toString()+");\n"+
  " const trace=await page.evaluate(()=>{const a=window.__rail72;return {frames:a.frames.slice(0,18),clicks:a.clicks}});\n"+
  " const result={trace,checks:{calling:arrive.v>0}};\n";
 if(!extended)station=station.slice(0,a)+early+station.slice(b);
 else{
  const z=station.indexOf('}finally{await ctx.close()}',b);assert(z>b);
  const checkpoint=early+station.slice(b,z).replace("'station.json'","'early.json'").replace("PASS real production Web station","Q1 early window");
  station=station.slice(0,a)+" {\n"+checkpoint+" }\n"+station.slice(a);
  station=sub(station,"try{\n assert(fresh","const until=Number(process.env.WEB_END_UTC_MS||0);\nconst budget=until?setTimeout(async()=>{console.error('External time budget reached');await ctx.close()},Math.max(0,until-Date.now())):undefined;\ntry{\n assert(fresh");
  station=sub(station,'}finally{await ctx.close()}','}finally{clearTimeout(budget);await ctx.close()}');
 }
 station=sub(station,'const seed=JSON.stringify(old.privateFixture);','let seed=JSON.stringify(old.privateFixture);');
 station=sub(station,'const slot=','seed=JSON.stringify({...old.privateFixture,prefs:{...old.privateFixture.prefs,quality:1}});\nconst slot=');
 station=sub(station,'width:480,height:300','width:1280,height:720');
 station=sub(station,'start.quality===0','start.quality===1');
}
const i=s.indexOf('mkdirSync(out);'),j=s.indexOf('const depart=clicks.find',i),l=s.indexOf('assert(clicks.every',j);
assert(i>0&&j>i&&l>j);
const check="assert(data.arrive.dpr===1&&data.checks.calling&&clicks.length===1&&clicks[0].name==='passenger'&&frames.length===18);\n"+
 "assert(frames.at(-1).r83?.run&&frames.at(-1).route83.groups>0&&Boolean(frames.at(-1).r85)===(arm==='B'));\n";
s=s.slice(0,i)+"("+prep.toString()+")("+Boolean(extended)+");\n"+s.slice(i,j)+(extended?s.slice(j,l):check)+s.slice(l);
if(extended)sub("watch72('outbound',40)","watch72('outbound',22)");
const script=resolve(out+'.web.mjs');write(script,s,{flag:'wx'});
const run=spawnSync(process.execPath,[script,arm,'brake',ref,root,n65,out],{stdio:'inherit'});
assert.equal(run.status,0);
