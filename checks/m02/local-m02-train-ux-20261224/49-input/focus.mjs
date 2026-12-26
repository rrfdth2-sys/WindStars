// Test before and after in fresh, offline Chromium contexts. No game assets or account data.
import assert from 'node:assert/strict';
import {readFileSync as read,writeFileSync as write} from 'node:fs';
import {createHash} from 'node:crypto';
import {createRequire} from 'node:module';
import {join,resolve,dirname} from 'node:path';
import {fileURLToPath} from 'node:url';
const here=dirname(fileURLToPath(import.meta.url));
const sha=b=>createHash('sha256').update(b).digest('hex');
const [root,original,out]=process.argv.slice(2).map(s=>resolve(s));
assert(out&&process.argv.length===5&&process.env.CHROMIUM,
 'CHROMIUM=... node focus.mjs PATCHED_SUBJECT ORIGINAL_COACH_TS NEW_RECEIPT');
process.umask(0o077);
const req=createRequire(join(root,'package.json'));
const {chromium}=req('playwright'),esbuild=req('esbuild');
const file=(name,pin)=>{
  const bytes=read(name);if(pin)assert.equal(sha(bytes),pin,name);return bytes.toString();
};
const svc='src/cartography/m02-coach-service.local.ts';
const before=file(original,'5cb01ca87327c31e87a219699e26e18f1c101618283fb7f3f99d68b74fb9b9ca');
const after=file(join(root,svc),'e76e5a47f1820e57bffa489ca16f619de611fb7113a0349187d174810bb590c1');
const main=file(join(root,'src/main.ts'),'50b3562e9223358257691873bc781b1cdf47454336d475c750f7d5ac579c55a7');
file(join(root,'src/game.ts'),'ac84fd6d0e41acd43db457ca6394be0f934a5b9b1d683659b950ac512fa2b71c');
const block=main.slice(main.indexOf('const commands: Record<string, string>'),main.indexOf('const key = (s: string) => Number(keys.has(s))'));
assert.equal(sha(block),'87a7e8afaec504dc64f60c904c6d6ede2b16a9d9a71cfb23c14fc4a9091ff13e');
const pinned={
 'controls.ts':'56e8d933ff9721ad736b9739b2ffc1e73bb9e213beffbc5bc889fa4594c651f2',
 'cartography/m02-cabin-camera.local.ts':'1de49a1713eca38abba3750f8a4300eeb0130defbfd2d0a4bda06cd35cc587e3',
 'cartography/m02-docked-passenger.local.ts':'2e9df01ab52d5f8d1c08244d59693b94ffb6ee0d723e012b07647c168e6c8492',
 'cartography/m02-passenger-preview.ts':'05d513b67e75c41fcc2fb76ccdd8490c66d02ac8a932e4fcac6d2661f16dc522',
 'cartography/m02-vehicle-profile.ts':'d554a98c6994b3043905e2d5ab495bf5e4de776a1f2f0232ba32116952745841',
};
for(const [k,pin] of Object.entries(pinned))file(join(root,'src',k),pin);
const fixture=file(join(here,'panel-host.ts'));
assert.equal(fixture.split('/* ORIGINAL_MAIN_INPUT */').length,2);
const result={scope:'Offline Chromium DOM. Real coach service, camera, passenger phase and main.ts input handlers. Fixed station/desk and collision answers. Game.press spy. No rendering or world simulation.',
 playwright:req('playwright/package.json').version,esbuild:esbuild.version,fixture:sha(fixture),test:sha(read(fileURLToPath(import.meta.url))),
 main:sha(main),input:sha(block),pinned,before:sha(before),after:sha(after),runs:[]};
const css=file(join(root,'src/style.css'),'33cb9fd4e41307b80e5aa20bb24bceb365b6e71a0f20fab3dfebf79b6cd9a8ef');
result.style=sha(css);result.viewport=[880,480,.35];
const markup='<!doctype html><html lang="zh-CN"><meta name="viewport" content="width=device-width,initial-scale=1"><style>'+css+'</style><body>'+
 '<div hidden>'+['E','Q','R','F','dodge','attack','run','c03-skill-mode'].map(k=>'<button id="'+k+'"></button>').join('')+
 '<div id="stick"><div></div></div></div><div id="touch"><button id="jump">跃</button></div><canvas id="world"></canvas></body></html>';
const browser=await chromium.launch({executablePath:process.env.CHROMIUM,headless:true,
 args:['--disable-gpu','--disable-audio-output','--disable-background-networking']});
result.chromium=browser.version();
try{
 for(const [name,service] of [['before',before],['after',after]]){
   const bundle=await esbuild.build({stdin:{contents:fixture.replace('/* ORIGINAL_MAIN_INPUT */',()=>block),loader:'ts',resolveDir:root},
     platform:'browser',format:'iife',target:'es2022',write:false,bundle:true,
     plugins:[{name:'pinned-coach',setup(b){b.onLoad({filter:/m02-coach-service\.local\.ts$/},a=>{
        assert.equal(a.path,join(root,svc));return {loader:'ts',contents:service,resolveDir:dirname(a.path)};
     })}}],
     define:{'import.meta.env':JSON.stringify({DEV:false,PROD:false,VITE_WS_PRIVATE_M02_R8_COACH:'1'}),
       __WS_PRIVATE_CREEK__:'false',__WS_PRIVATE_FACADES__:'false'}});
   const ctx=await browser.newContext({isMobile:true,hasTouch:true,deviceScaleFactor:.35,viewport:{width:880,height:480},offline:true,serviceWorkers:'block'});
   const page=await ctx.newPage();page.setDefaultTimeout(3500);
   const errors=[],requests=[];
   page.on('pageerror',e=>{console.error(e.message);errors.push(e.message)});
   page.on('request',r=>requests.push(r.url()));
   await page.setContent(markup);
   await page.addScriptTag({content:bundle.outputFiles[0].text});
   assert.deepEqual(errors,[]);
   const cdp=await ctx.newCDPSession(page);
   const edge=async(x,y)=>{
     assert.equal(await page.evaluate(([x,y])=>document.elementFromPoint(x,y)?.dataset?.yard,[x,y]),'vista');
     await cdp.send('Input.dispatchTouchEvent',{type:'touchStart',touchPoints:[{x,y,id:7}]});
     await cdp.send('Input.dispatchTouchEvent',{type:'touchEnd',touchPoints:[]});
     return sample();
   };
   const sample=async(n=1)=>{assert.deepEqual(errors,[]);return page.evaluate(n=>window.probe.sample(n),n)};
   const button=k=>page.locator('[data-yard="'+k+'"]');
   const tap=async(k,n=1)=>{await button(k).tap();return sample(n)};
   const key=async(code,repeat=0)=>{
     await page.keyboard.down(code);
     for(let i=0;i<repeat;i++)await page.keyboard.down(code);
     await page.keyboard.up(code);
     return sample();
   };
   const tabTo=async k=>{
     for(let i=0;i<8;i++){
       await page.keyboard.press('Tab');
       if(await button(k).evaluate(b=>b===document.activeElement)){await sample();return}
     }
     throw Error('Tab failed to reach '+k);
   };
   const count=(s,type,k)=>s.events.filter(e=>e.type===type&&e.target===k).length;
   const clicks=(s,k)=>count(s,'click',k);
   const run={name,checks:[]};result.runs.push(run);
   const check=(label,s)=>{
     assert(s.events.every(e=>e.trusted),'untrusted event at '+label);
     assert.equal(s.held.length,0,label+': held key');
     assert(!s.up,label+': held touch');
     assert.equal(s.pressed,String(s.outside),label+': camera/button mismatch');
     const row={label,trustedEvents:s.events.length,focus:s.focus,seat:s.seat,view:s.outside?'outside':s.active?'cabin':'none',
       button:s.button,calls:s.calls,downs:s.events.filter(e=>e.type==='pointerdown').map(e=>[e.target,e.pointer]),
       clicks:s.events.filter(e=>e.type==='click').map(e=>[e.target,e.detail,e.x,e.y]),
       keyboard:s.events.filter(e=>e.type.startsWith('key')).length,hostSpace:s.hostKeys.filter(e=>e[1]==='Space')};
     run.checks.push(row);console.log(label,JSON.stringify(row));
   };
   const setup=await sample();assert.equal(setup.phase,'ready');
   const call=await tap('call');assert.equal(call.phase,'docked');assert.equal(clicks(call,'call'),1);
   const deployed=await tap('deploy');assert.equal(clicks(deployed,'deploy'),1);
   const seated=await tap('sit',26);assert.equal(seated.seat,'seated');assert.equal(clicks(seated,'sit'),1);
   assert.equal(seated.button,'观景模式');assert(seated.active&&!seated.outside);
   check('seated',seated);
   const keys48=['KeyE','KeyQ','KeyZ','KeyR','Space','KeyX'];
   for(const code of keys48)await page.keyboard.press(code);
   const quiet=await sample(12);assert.deepEqual(quiet.calls,[]);
   run.vistaBounds=await button('vista').boundingBox();
   const out1=await edge(450.671875,399),in1=await edge(540,399);
   for(const s of [out1,in1]){
     assert.equal(count(s,'pointerdown','vista'),1);assert.equal(clicks(s,'vista'),1);
     assert(s.events.find(e=>e.type==='pointerdown').pointer==='touch');
   }
   assert(out1.outside&&out1.button==='返回车内');assert(!in1.outside&&in1.button==='观景模式');
   check('touch-out',out1);check('touch-in',in1);
   for(const code of keys48)await page.keyboard.press(code);
   const challenge=await sample();
   check('after-touch-EQZR-Space-X',challenge);
   assert.deepEqual(challenge.calls,[]);assert.equal(challenge.events.filter(e=>e.type==='pointerdown').length,0);
   assert.equal(challenge.events.filter(e=>e.type.startsWith('key')).length,12);
   assert.deepEqual(challenge.hostKeys.filter(e=>e[1]==='Space'),[['keydown','Space',true],['keyup','Space',false]]);
   if(name==='before'){
     assert.equal(in1.focus,'vista');
     run.singleExtra=clicks(challenge,'vista');
     if(run.singleExtra){
       const i=challenge.events.findIndex(e=>e.type==='click'),extra=challenge.events[i];
       assert.deepEqual([extra.detail,extra.x,extra.y],[0,0,0]);
       assert.deepEqual([challenge.events[i-1].type,challenge.events[i-1].code],['keyup','Space']);
     }
     const held=await key('Space',2);check('pointer-then-held-Space',held);
     run.repeatExtra=clicks(held,'vista');
     assert.equal(run.repeatExtra,1);assert.notEqual(held.outside,challenge.outside);
     const last=held.events.at(-1);assert.deepEqual([last.type,last.detail,last.x,last.y],['click',0,0,0]);
     assert.deepEqual(held.events.filter(e=>e.type==='keydown').map(e=>e.repeat),[false,true,true]);
   }else{
     assert.equal(in1.focus,'BODY');assert.equal(clicks(challenge,'vista'),0);assert(!challenge.outside);
     const held=await key('Space',2);check('pointer-then-held-Space',held);
     assert(!clicks(held,'vista')&&!held.outside);
     await tabTo('vista');
     for(const [code,repeat,expected] of [['Space',0,true],['Enter',0,false],['Space',2,true],['Enter',2,false]]){
       const a=await key(code,repeat);check('keyboard-'+code+'-repeat-'+repeat,a);
       assert.equal(a.focus,'vista');assert.equal(clicks(a,'vista'),1);assert.equal(a.outside,expected);
       assert.deepEqual(a.calls,[]);assert.equal(a.events.find(e=>e.type==='click').detail,0);
       assert(!a.hostKeys.some(e=>e[0]==='keydown'&&e[1]===code));
     }
     // Programmatic activation models a no-pointer click only. Never count it as a trusted input.
     const viaAPI=async()=>{
       await button('vista').evaluate(b=>b.click());
       const a=await sample();assert.equal(a.focus,'vista');assert.equal(clicks(a,'vista'),1);
       assert.deepEqual(a.events.map(e=>[e.detail,e.trusted]),[[0,false]]);assert(!a.calls.length);
       return a.outside;
     };
     run.programmaticViews=[await viaAPI(),await viaAPI()];assert.deepEqual(run.programmaticViews,[true,false]);
     // Pointer wins while UI Space is down. Its release must not activate a second time.
     await page.keyboard.down('Space');await button('vista').tap();await page.keyboard.up('Space');
     const overlap=await sample();check('UI-Space-touch-release',overlap);
     assert(overlap.outside&&overlap.focus==='BODY'&&clicks(overlap,'vista')===1&&!overlap.calls.length);
     const restored=await tap('vista');assert(!restored.outside&&clicks(restored,'vista')===1);
     await button('vista').click();
     const mouse=await sample();check('mouse-out',mouse);
     assert(mouse.outside&&mouse.focus==='BODY'&&clicks(mouse,'vista')===1);
     assert.equal(mouse.events.find(e=>e.type==='pointerdown').pointer,'mouse');
     const mouseKey=await key('Space');check('mouse-then-Space',mouseKey);
     assert(mouseKey.outside&&!clicks(mouseKey,'vista'));
     const in2=await tap('vista');assert(!in2.outside&&in2.focus==='BODY');
     await page.evaluate(()=>window.probe.gamepad());
     const padBlocked=await sample();assert(!padBlocked.calls.length&&!padBlocked.outside);
     run.padWhileSeated=padBlocked.calls;
     await page.keyboard.down('KeyW');await page.keyboard.down('Space');
     await button('stand').tap();const stand=await sample(1);
     assert.equal(stand.seat,'stand');assert.equal(clicks(stand,'stand'),1);assert(!stand.outside);
     await page.keyboard.up('Space');await page.keyboard.up('KeyW');
     const walking=await sample(26);
     check('stand-hold',stand);check('stand-release',walking);
     assert.equal(walking.seat,'walk');assert(walking.active&&!walking.button&&!walking.outside);
     assert(!clicks(walking,'vista')&&!clicks(walking,'stand')&&!walking.calls.includes('jump'));
     const jump=await key('Space',2);check('walk-Space',jump);
     assert.deepEqual(jump.calls,['jump']);assert(!jump.outside&&!jump.events.some(e=>e.type==='click'));
     await page.locator('#jump').tap();
     const touchJump=await sample();check('touch-jump',touchJump);
     assert.deepEqual(touchJump.calls,['jump']);assert(!touchJump.outside&&!clicks(touchJump,'vista'));
     await page.evaluate(()=>window.probe.gamepad());
     const pad=await sample();check('simulated-pad-A',pad);
     assert.deepEqual(pad.calls,['jump']);assert(!pad.outside);
     await tabTo('sit');
     const sit=await key('Space');check('keyboard-sit',sit);
     assert.equal(sit.seat,'sit');assert.equal(clicks(sit,'sit'),1);assert(!sit.calls.includes('jump'));
     const again=await sample(26);assert(again.seat==='seated'&&!again.outside&&again.button==='观景模式');
     await tabTo('stand');
     const up=await key('Space',2);check('keyboard-stand',up);
     assert.equal(up.seat,'stand');assert.equal(clicks(up,'stand'),1);assert(!up.calls.includes('jump'));
     const end=await sample(26);assert.equal(end.seat,'walk');assert(!end.outside&&!end.held.length);
     // The Space down belonged to walking. Give focus to a live seat button before key-up.
     await page.keyboard.down('Space');const start=await sample();
     assert.deepEqual(start.calls,['jump']);assert(start.held.includes('Space'));
     await tabTo('sit');await page.keyboard.up('Space');
     const released=await sample();check('jump-release-over-sit',released);
     assert.equal(released.focus,'sit');assert.equal(released.seat,'walk');
     assert(!clicks(released,'sit')&&!released.outside&&!released.calls.length);
     assert.deepEqual(released.hostKeys.filter(e=>e[1]==='Space'),[['keyup','Space',false]]);
   }
   assert.deepEqual(errors,[]);assert.deepEqual(requests,[]);run.errors=errors;run.requests=requests;
   await ctx.close();
 }
 result.status='PASS';
 write(out,JSON.stringify(result,null,2)+'\n',{flag:'wx'});
}finally{await browser.close()}
