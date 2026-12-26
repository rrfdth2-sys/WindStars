// Local QA for the private evidence file. No new screenshots, no external resources.
import assert from 'node:assert/strict';
import {chromium} from 'playwright';
import {pathToFileURL} from 'node:url';
import {resolve} from 'node:path';
import {readFileSync as read,writeFileSync as write} from 'node:fs';
import {createHash} from 'node:crypto';
const [filename,out]=process.argv.slice(2);
assert(/^private\/[a-zA-Z0-9-]+\.html$/.test(filename)&&/^private\/[a-z0-9-]+\.json$/.test(out));
const url=pathToFileURL(resolve(filename)).href,raw=read(filename),sha=x=>createHash('sha256').update(x).digest('hex');
const browser=await chromium.launch({headless:true,executablePath:process.env.M03_BROWSER,args:[
  '--disable-background-networking','--disable-sync','--disable-extensions','--no-first-run','--mute-audio']});
try {
  const result={sha256:sha(raw),bytes:raw.length,chromium:browser.version(),screens:[]};
  for(const [width,height] of [[390,844],[844,390],[1340,920]]){
    const ctx=await browser.newContext({viewport:{width,height},hasTouch:width<600,isMobile:width<600,serviceWorkers:'block'});
    const page=await ctx.newPage(),requests=[],errors=[];
    page.on('pageerror',e=>errors.push(e.message));
    await ctx.route('**/*',r=>{
      if(r.request().url()===url)return r.continue();
      requests.push(r.request().url().slice(0,75));return r.abort();
    });
    await page.goto(url,{waitUntil:'load'});
    const summary=await page.evaluate(async()=>{
      const imgs=[...document.images];for(const img of imgs)img.loading='eager';
      await Promise.all(imgs.map(img=>img.decode()));
      return {width:innerWidth,documentWidth:document.documentElement.scrollWidth,
        count:imgs.length,allDecoded:imgs.every(i=>i.naturalWidth===+i.getAttribute('width')&&i.naturalHeight===+i.getAttribute('height')),
        panels:document.querySelectorAll('article').length,pairs:document.querySelectorAll('article input').length,
        missing:[...document.querySelectorAll('a')].map(a=>a.getAttribute('href')).filter(h=>!h.startsWith('#')||!document.getElementById(h.slice(1))),
        scripts:document.scripts.length,inline:imgs.every(i=>i.src.startsWith('data:image/png;base64,')),
        viewBox:[...document.querySelectorAll('svg polyline')].map(e=>{
          const box=e.getBBox();return [box.x,box.y,box.x+box.width,box.y+box.height];
        }),links:[...document.querySelectorAll('svg a')].map(e=>e.getAttribute('href')),
        noDuplicateIds:new Set([...document.querySelectorAll('[id]')].map(e=>e.id)).size===document.querySelectorAll('[id]').length};
    });
    assert.equal(summary.width,width);assert.equal(summary.documentWidth,width);
    assert(summary.allDecoded&&summary.panels>=12&&summary.pairs>=3&&summary.scripts===0);
    assert.equal(summary.count,summary.panels+summary.pairs);assert.deepEqual(summary.missing,[]);
    assert(summary.noDuplicateIds&&summary.inline&&summary.links.length===6&&summary.viewBox.length===2);
    assert(summary.viewBox.every(([x,y,a,b])=>x>=0&&y>=0&&a<=1000&&b<=326));
    const pairs=page.locator('article:has(input)');
    for(let i=0;i<summary.pairs;i++){
      const box=pairs.nth(i),label=box.locator('label'),real=box.locator('.real'),other=box.locator('.alt');
      assert(await real.isVisible()&&!await other.isVisible());
      const toggle=()=>width<600?label.tap():label.click();
      const src=await real.getAttribute('src');assert.notEqual(src,await other.getAttribute('src'));
      const area=await real.boundingBox();await toggle();
      assert(!await real.isVisible()&&await other.isVisible());
      const alt=await other.boundingBox();
      assert.equal(area.width,alt.width);assert.equal(area.height,alt.height);
      await toggle();assert(await real.isVisible()&&!await other.isVisible());
    }
    const enlarged=await page.evaluate(()=>{
      for(const d of document.querySelectorAll('details'))d.open=true;
      return document.documentElement.scrollWidth;
    });
    assert.equal(enlarged,width);
    assert.deepEqual(errors,[]);assert.deepEqual(requests,[]);
    result.screens.push({...summary,allToggles:true,noRemoteRequests:true});
    await ctx.close();
  }
  write(out,JSON.stringify(result,null,2)+'\n',{flag:'wx'});console.log(JSON.stringify(result));
}finally{await browser.close()}
