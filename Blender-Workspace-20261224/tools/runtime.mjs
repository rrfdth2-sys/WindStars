// Local extraction adapter for the exact transferred preview, based on local-check-r2.mjs.
// Only the response of a disposable headless test context receives the observation taps.
// No persisted edits to preview/, no user browser session, external content, or user saves.
import {join,resolve,extname,sep} from 'node:path';
import {pathToFileURL} from 'node:url';
import {existsSync,readdirSync,readFileSync,writeFileSync,mkdirSync,openSync,closeSync,writeSync} from 'node:fs';
import {freemem} from 'node:os';
import assert from 'node:assert/strict';
import {work,source,base,save,json,sha,verify} from './prepare.mjs';
import {installTap} from './runtime-tap.mjs';
const web=join(base,'preview'),cache=join(work,'cache'),capture=join(work,'private','runtime');
const entry=join(web,'assets','index-C-jgzIIC.js');
const pin='51069d23aa5a617901b2d63caefbdad1e01fa04e4f5f7af909b11fd010c37866';
const origin='https://appassets.androidplatform.net';
const mime={'.html':'text/html; charset=utf-8','.js':'text/javascript; charset=utf-8','.css':'text/css','.json':'application/json','.wasm':'application/wasm',
  '.glb':'model/gltf-binary','.gltf':'model/gltf+json','.bin':'application/octet-stream','.png':'image/png','.jpg':'image/jpeg','.ktx2':'image/ktx2','.svg':'image/svg+xml'};
function guard(mb){
  if(freemem()/1048576<mb)throw Error('HOLD: available memory below '+mb+' MiB');
}
function instrument(){
  assert.equal(sha(entry),pin,'Different preview. Locate and review new callsites before extracting.');
  let s=readFileSync(entry,'utf8');
  function one(anchor,replacement){
    assert.equal(s.split(anchor).length,2,'missing or ambiguous capture site: '+anchor);
    s=s.replace(anchor,()=>replacement);
  }
  const ws='globalThis.__ws';
  one('await e;const p=new Vr','await e;'+ws+'.assets(w);const p=new Vr');
  one('const M=b6(d);M(h),o6();',ws+'.tag(d,"sky");const M=b6(d);M(h),o6();'+ws+'.tag(d,"terrain");');
  for(const [key,call] of Object.entries({peaks:'uc(d)',understory:'tc(d)',meadow:'ei(d)',monuments:'fi(d)',banks:'ii(d,Bl)',
      valley:'Jc(d,p,w.house.scene,w.far.scene,w.scenery.scene)',world:'new $r(d,p,w.house.scene,w.scenery.scene,yn.regions,u.data,Ql,H)',
      signs:'new ns(d,C,p)',court:'Gi(d,p)',scenery:'T6(d,p,w.scenery.scene)',bloom:'Li(d)',falls:'bd(d,p,w.scenery.scene)',
      optics:'H7(d,m)',expedition:'td(d,p,w.scenery.scene)',reef:'dd(d,p,w.scenery.scene)',actor:'new Ec(d,w.hero,m.sun)'})){
    one(call,ws+'.step(d,"'+key+'",()=>'+call+')');
  }
  one('await C.cavern.artsReady,ec(d);','await C.cavern.artsReady,'+ws+'.remember(d),ec(d),'+ws+'.batched(d);');
  one('const q='+ws+'.step(d,"actor"',ws+'.tag(d,"adventure");const q='+ws+'.step(d,"actor"');
  one('const V=Ys(C,u.data,I),Y=ll(d,',ws+'.tag(d,"transport");const V=Ys(C,u.data,I),Y=ll(d,');
  one('function Y0(O){try{co(O)}','function Y0(O){if('+ws+'.done)return;try{co(O)}');
  one('v.renderBegin(),m.reflect(s,a,','v.renderBegin(),'+ws+'.finish(d),m.reflect(s,a,');
  return s;
}
async function main(){
  const observed=instrument(),locked=verify();
  if(process.argv.includes('--check')){console.log('PREVIEW PIN + TAPS OK',locked);return;}
  guard(3550);
  if(existsSync(join(capture,'receipt.json')))throw Error('Retain previous successful runtime output');
  mkdirSync(capture,{recursive:true});mkdirSync(join(capture,'textures'),{recursive:true});
  const {chromium}=await import(pathToFileURL(join(source,'node_modules/playwright/index.mjs')));
  const exe=join(process.env['ProgramFiles(x86)'],'Microsoft/Edge/Application/msedge.exe');
  const errors=[],failures=[],observedPaths=new Set();
  const browser=await chromium.launch({executablePath:exe,headless:true,timeout:45000,
    env:{...process.env,TMP:cache,TEMP:cache},args:['--disable-background-networking','--disable-component-update','--disable-sync','--no-first-run','--renderer-process-limit=2','--mute-audio']});
  try{
    const page=await browser.newPage({viewport:{width:480,height:280},deviceScaleFactor:1,serviceWorkers:'block',acceptDownloads:false});
    await page.addInitScript(installTap);
    page.on('pageerror',e=>{errors.push(e.message.slice(0,300));console.log('Page error',e.message.slice(0,300));});
    page.on('console',m=>{if(m.type()==='error')console.log('Preview error',m.text().slice(0,320));});
    await page.route('**/*',route=>{
      const u=new URL(route.request().url());
      if(u.origin!==origin)return route.abort();
      const file=resolve(web,'.'+decodeURIComponent(u.pathname));
      if(!file.startsWith(web+sep)||!mime[extname(file)])return route.abort();
      try{
        const body=file===entry?observed:readFileSync(file);
        observedPaths.add(file);
        return route.fulfill({body,contentType:mime[extname(file)]});
      }catch{failures.push(u.pathname);return route.fulfill({status:404});}
    });
    await page.goto(origin+'/index.html',{waitUntil:'domcontentloaded',timeout:50000});
    await page.waitForFunction(()=>globalThis.__ws?.done||document.getElementById('loading')?.textContent.includes('加载失败'),null,{timeout:95000,polling:350});
    const state=await page.evaluate(()=>({done:globalThis.__ws.done,text:document.getElementById('loading')?.textContent?.slice(0,250)}));
    assert(state.done,JSON.stringify({state,errors,failures}));
    const summary=await page.evaluate(()=>globalThis.__ws.inventory());
    console.log('INVENTORY',JSON.stringify(summary));
    assert(summary.rows>200&&summary.stats.terrain&&summary.stats.world&&summary.stats.transport&&summary.bytes<780*1048576);
    guard(1650);
    const info={};
    for(const [k,n] of Object.entries({mats:summary.materials,meshes:summary.meshes,rows:summary.rows,lights:summary.lights})){
      const fd=openSync(join(capture,k+'.jsonl'),'w');
      let count=0;
      try{
        for(let i=0;i<n;i+=600){
          const chunk=await page.evaluate(([k,i])=>globalThis.__ws.metadata(k,i,600),[k,i]);
          writeSync(fd,chunk.map(v=>JSON.stringify(v)+'\n').join(''));count+=chunk.length;
        }
      }finally{closeSync(fd);}
      assert.equal(count,n);
      info[k]=sha(join(capture,k+'.jsonl'));
    }
    const handle=openSync(join(capture,'geometry.bin'),'w');let total=0;
    try{
      let i=0,offset=0;
      while(i<summary.data){
        guard(1550);
        const packet=await page.evaluate(([i,start])=>globalThis.__ws.bytes(i,start,2*1024*1024),[i,offset]);
        i=packet.i;offset=packet.offset;
        const b=Buffer.from(packet.body,'base64');
        assert(b.length);total+=writeSync(handle,b);
      }
    }finally{closeSync(handle);}
    assert.equal(total,summary.bytes);
    const missed=[],textureHashes=[];
    for(let i=0;i<summary.textures;i++){
      const b64=await page.evaluate(i=>globalThis.__ws.texture(i),i);
      if(!b64){missed.push(i);continue;}
      const p=join(capture,'textures',i+'.png');
      writeFileSync(p,Buffer.from(b64,'base64'));textureHashes.push([i,sha(p)]);
    }
    assert(!errors.length&&!failures.length,JSON.stringify([errors,failures]));
    const receipt={entry:pin,inspectedFiles:observedPaths.size,source:locked,summary,metaSHA256:info,
      dataSHA256:sha(join(capture,'geometry.bin')),missedTextures:missed,textureHashes,errors,failures,
      baselineChanged:false,view:'First native frame. Pre-batch source transforms + mounted rail. Static art only.'};
    save('private/runtime/receipt.json',receipt);
    console.log('CAPTURE PASS',total,textureHashes.length,'textures',missed.length,'not decoded');
  }finally{await browser.close();}
}
await main();
