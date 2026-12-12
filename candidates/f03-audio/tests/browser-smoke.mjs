// Real Chromium + Web Audio; zero-filled buffers are ephemeral test fixtures, not assets.
import {spawn} from 'node:child_process';import {mkdtemp,readFile,rm} from 'node:fs/promises';import {tmpdir} from 'node:os';import {join,resolve} from 'node:path';import assert from 'node:assert/strict';
const root=resolve('dist');const profile=await mkdtemp(join(tmpdir(),'f03-chromium-'));
const url='about:blank';
// Encode the unmodified compiled ES module graph as data URLs to avoid sandboxed local navigation.
const modules=new Map();async function moduleURL(file){if(modules.has(file))return modules.get(file);let source=await readFile(join(root,file),'utf8');for(const m of [...source.matchAll(/from ['\"]\.\/([^'\"]+)['\"]/g)])source=source.replace(m[0], 'from '+JSON.stringify(await moduleURL(m[1])));const out='data:text/javascript;base64,'+Buffer.from(source).toString('base64');modules.set(file,out);return out;}
const entry=await moduleURL('index.js');
const browser=spawn(process.env.CHROMIUM||'/usr/bin/chromium',['--headless','--no-sandbox','--disable-dev-shm-usage','--no-proxy-server','--autoplay-policy=no-user-gesture-required','--remote-debugging-port=0',`--user-data-dir=${profile}`,url],{stdio:'ignore'});
const sleep=ms=>new Promise(r=>setTimeout(r,ms));let ws;
try{
 let port;for(let i=0;i<100;i++){try{port=(await readFile(join(profile,'DevToolsActivePort'),'utf8')).split('\n')[0];break;}catch{await sleep(100);}}assert.ok(port,'Chromium debugging port');
 let page;for(let i=0;i<100;i++){try{page=(await (await fetch(`http://127.0.0.1:${port}/json/list`)).json()).find(x=>x.type==='page'&&x.url===url);if(page)break;}catch{}await sleep(100);}assert.ok(page,'test page');
 ws=new WebSocket(page.webSocketDebuggerUrl);await new Promise((r,j)=>{ws.addEventListener('open',r,{once:true});ws.addEventListener('error',j,{once:true});});
 const expression=`(async()=>{const {EnvironmentAudio,WebAudioBackend}=await import(${JSON.stringify(entry)});const ctx=new AudioContext();const b=new WebAudioBackend(ctx,ctx.destination,2);const c=new EnvironmentAudio(b);const checks=[];const check=(ok,label)=>{if(!ok)throw Error(label);checks.push('PASS '+label)};try{
 await c.start();check(ctx.state==='running','real AudioContext resumed');
 check(b.loop('rain')===null,'missing resource creates no voice');
 const buf=ctx.createBuffer(1,Math.ceil(ctx.sampleRate*.08),ctx.sampleRate);b.register(new Map([['wind',buf],['step.grass',buf]]));
 const f={position:{x:0,y:0,z:0},hour:12,weather:{rain:0,wind:0},indoor:false,speed:0,grounded:true,surface:'grass',suppressSteps:false,dt:1/60};
 for(let i=0;i<1000;i++)c.update(f);check(b.diagnostics().loops===1,'1000 frames use one looping node');
 c.update({...f,indoor:true});c.setVolume({master:.4,muted:true});c.setVolume({muted:false});check(b.diagnostics().loops===1,'gain ramps retain existing node');
 check(b.step('step.grass',.1)&&b.step('step.grass',.1)&&!b.step('step.grass',.1),'one-shot polyphony cap');
 const until=performance.now()+3000;while(b.diagnostics().shots&&performance.now()<until)await new Promise(r=>setTimeout(r,30));check(b.diagnostics().shots===0,'onended removes one-shot nodes');
 b.step('step.grass',.1);c.pause();check(b.diagnostics().loops===0&&b.diagnostics().shots===0,'pause stops and releases active nodes');
 await c.start();c.update(f);check(b.diagnostics().loops===1,'resume creates exactly one new loop');
 c.dispose();c.dispose();check(b.diagnostics().disposed&&b.diagnostics().buffers===0&&b.diagnostics().loops===0,'dispose releases resources idempotently');check(ctx.state==='running','shared context not closed');return checks;
 }finally{c.dispose();await ctx.close()}})()`;
 const result=await new Promise((r,j)=>{let timer=setTimeout(()=>j(Error('CDP timeout')),15000);ws.addEventListener('message',ev=>{let m=JSON.parse(ev.data);if(m.id===1){clearTimeout(timer);r(m);}});ws.send(JSON.stringify({id:1,method:'Runtime.evaluate',params:{expression,awaitPromise:true,returnByValue:true}}));});
 if(result.error||result.result?.exceptionDetails)throw Error(JSON.stringify(result));const checks=result.result.result.value;assert.equal(checks.length,10);console.log(checks.join('\n'));console.log('PASS 10/10 Chromium Web Audio checks');
}finally{ws?.close();browser.kill('SIGTERM');await new Promise(r=>{if(browser.exitCode!==null||browser.signalCode!==null)return r();browser.once('exit',r);setTimeout(r,2000).unref();});await rm(profile,{recursive:true,force:true,maxRetries:5,retryDelay:100});}
