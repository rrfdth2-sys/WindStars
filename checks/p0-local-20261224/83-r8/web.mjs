// Original R8-69 play.mjs/openWorld + real call button. No render or clock overrides.
import assert from "node:assert/strict";
import {readFileSync as read,writeFileSync as write} from "node:fs";
import {resolve,join} from "node:path";
import {spawnSync} from "node:child_process";
import {createHash} from "node:crypto";
process.umask(0o077);
const [arm,archive,ref,root,n65,out]=process.argv.slice(2);
assert(["A","B"].includes(arm)&&out);
const hash=b=>createHash("sha256").update(b).digest("hex");
let s=read(join(archive,"web.mjs"),"utf8");
assert.equal(hash(s),"aaec1c77da49460b144bb2fea65e9dffc012f1deaaac3bf4eeb37080a51eeb72");
function sub(a,b){assert.equal(s.split(a).length,2,a);s=s.replace(a,()=>b)}
if(arm==="B"){
 const proof=JSON.parse(read(join(root,"../package-proof.json")));
 assert.equal(proof.source,"8e778eaaf8fd7584e9e202a3eb21ce3e5d0cb812aa0a0df8ccd4735f12fcf433");
 assert.equal(proof.release,"HOLD");
 sub("const v=arm==='A'?'69':'72';","const v='83';");
 sub("bde0e6f569601be6164cf39578c14a5366b01a53299fc12ac4786003ea210332",proof.build);
 sub("d4e764f5a3451bd9ef401a6660bc1c15f36f73ed24decb47bb51f522eacda62e",proof.launcherSHA);
}
function prepare(){
 const a=station.indexOf(" const arrive=await page.evaluate"),b=station.indexOf(" const protectedKeys=",a);
 assert(a>0&&b>a);
 const early=async()=>{
   const t=window.__rail72;
   for(let i=0;i<50;i++){
     await new Promise(r=>requestAnimationFrame(r));
     const f=t.frames.at(-1);if(!f)continue;
     if(f.phase!=="calling"||!f.safe||f.hold||f.fallback||!f.deck||f.door||f.steps!==f.solves||f.active!==106)throw Error("unexpected call state");
     if(i%6===0)console.info("station69 motion",i,f.step,f.active,f.reads,f.full,f.quality,f.width,f.height);
     if(t.frames.length>=18)return {steps:f.step,v:f.v,active:f.active,dpr:devicePixelRatio};
   }
   throw Error("no call");
 };
 const segment=" const arrive=await page.evaluate("+early.toString()+");\n"+
    " const trace=await page.evaluate(()=>{const a=window.__rail72;return {frames:a.frames,clicks:a.clicks}});\n"+
    " const result={trace,checks:{calling:arrive.v>0}};\n";
 station=station.slice(0,a)+segment+station.slice(b);
 station=sub(station,"const seed=JSON.stringify(old.privateFixture);","let seed=JSON.stringify(old.privateFixture);");
 station=sub(station,"const slot=","seed=JSON.stringify({...old.privateFixture,prefs:{...old.privateFixture.prefs,quality:1}});\nconst slot=");
 station=sub(station,"width:480,height:300","width:1280,height:720");
 station=sub(station,"start.quality===0","start.quality===1");
}
sub("r72:e.__p0Trip72?.()","r83:e.__p0Motion83?.(),route83:q.travel.motion83,quality:document.querySelector('#quality').selectedIndex,width:e.width,height:e.height");
const i=s.indexOf("mkdirSync(out);"),j=s.indexOf("const depart=clicks.find",i),l=s.indexOf("assert(clicks.every",j);
assert(i>0&&j>i&&l>j);
s=s.slice(0,i)+"("+prepare.toString()+")();\n"+s.slice(i,j)+
 "assert(data.arrive.dpr===1&&data.checks.calling&&clicks.length===1&&clicks[0].name==='passenger'&&frames.length>=18);\n"+
 "assert(arm==='B'?frames.at(-1).r83?.run&&frames.at(-1).route83.groups>0:!frames.at(-1).r83);\n"+s.slice(l);
const script=resolve(out+".web.mjs");write(script,s,{flag:"wx"});
const run=spawnSync(process.execPath,[script,arm,"brake",ref,root,n65,out],{stdio:"inherit"});
assert.equal(run.status,0);

