// Optional Playwright check. This module never starts a browser or a server.
// Call only inside an already coordinated, isolated R8 page, with the reviewed
// synthetic seed and the same locally routed origin as the R8 yard harness.
import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { readFileSync, readdirSync, statSync } from 'node:fs';
import { join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
const sha = b=>createHash('sha256').update(b).digest('hex');
const origin='https://appassets.androidplatform.net';
const seedHash='c64ae69d60628d943c991247f6f513e050419756c9abcebb6309933e3f856ed0';
const modelHash='c2b450c4da6da32c73ddd0527d7e95f69133e4d8b05be9b4452778aa74aa4588';
export function preflight(folder, seedFile) {
  const base=resolve(folder);
  assert.equal(sha(readFileSync(seedFile)),seedHash,'unreviewed synthetic fixture');
  const receipt=JSON.parse(readFileSync(base+'.receipt.json','utf8'));
  const rows=readdirSync(base,{recursive:true}).sort().flatMap(name=>{
    const f=join(base,name), stat=statSync(f);
    return stat.isFile() ? [{name,bytes:stat.size,sha256:sha(readFileSync(f))}] : [];
  });
  assert.equal(rows.length,95);
  assert.equal(sha(JSON.stringify(rows)),receipt.result.sha256);
  assert.equal(rows.find(x=>x.name==='liora.glb')?.sha256,modelHash);
  const html=readFileSync(join(base,'index.html'),'utf8');
  const path=html.match(/<script\b[^>]*\bsrc=["'](?:\.\/|\/)?(assets\/index-[\w-]+\.js)["']/)?.[1];
  assert(path && rows.some(x=>x.name===path));
  const code=readFileSync(join(base,path),'utf8');
  for(const s of ['c03ReadOnly','courtSkills','clock','charge','grounded','clips','bones','renderer'])
    assert(code.includes(s),'missing entry symbol '+s);
  for(const id of ['world','jump','attack','stick','charge-meter']) assert(html.includes('id="'+id+'"'));
  return {state:'PREFLIGHT_ONLY',manifest:receipt.result.sha256,entry:sha(code),model:modelHash,
    synthetic:seedHash,files:rows.length,browserRun:false,android:false};
}

export async function exerciseTouch({page,context,web,seedFile}) {
  const inputs=preflight(web,seedFile);
  const seed=readFileSync(seedFile,'utf8');
  assert.equal(page.context(),context);
  assert.equal(page.url(),origin+'/index.html');
  const verifyLegacy=async()=>assert(await page.evaluate(s=>
    localStorage.getItem('windstars.save.2')===s,seed),'synthetic legacy slot mismatch');
  await verifyLegacy();
  await page.waitForFunction(()=>document.body.dataset.ready==='1' &&
    !!document.querySelector('#world')?.c03ReadOnly,null,{timeout:240000});
  const client=await context.newCDPSession(page);
  const sample=()=>page.evaluate(()=>{
    const q=document.querySelector('#world').c03ReadOnly;
    const meter=document.querySelector('#charge-meter');
    return { anim:q.anim,pose:q.pose,charge:q.charge,busy:q.busy,grounded:q.grounded,
      bones:q.bones,clips:q.clips.length,courtSkills:q.courtSkills,
      rendered:q.renderer.calls>0 && q.renderer.triangles>0,stage:meter.dataset.stage,
      visible:!meter.hidden, p:q.p };
  });
  const wait=async(name,timeout=90000)=>{
    const handle=await page.waitForFunction(k=>{
      const q=document.querySelector('#world').c03ReadOnly;
      return !q.busy && (k==='idle' ? q.grounded&&q.anim==='idle'&&!q.charge :
        k==='ready' ? q.charge>=1 :
        k==='up' ? !q.grounded&&q.anim==='jump' :
        k==='moving' ? q.anim==='walk' : q.anim===k);
    }, name, { timeout });
    await handle.dispose();
  };
  let active=false;
  const release=async(type='touchEnd')=>{
    if(active) {
      await client.send('Input.dispatchTouchEvent',{type,touchPoints:[]});
      active=false;
    }
  };
  const press=async(id,offset=0)=>{
    const b=await page.locator('#'+id).boundingBox();
    assert(b && b.width>0 && b.height>0,id);
    const x=b.x+b.width*(.5+offset*.355), y=b.y+b.height*.5;
    assert.equal(await page.evaluate(({x,y,id})=>!!document.elementFromPoint(x,y)?.closest('#'+id),
      {x,y,id}),true,'control obscured');
    active=true;
    await client.send('Input.dispatchTouchEvent',{type:'touchStart',touchPoints:[{id:7,x,y}]});
  };
  const record={...inputs,state:'HOLD',browserRun:true,observations:[]};
  const checkpoint=async(name)=>{
    await verifyLegacy();
    const {p,...q}=await sample();
    assert(q.bones===65&&q.clips===28&&!q.busy&&q.courtSkills&&q.rendered);
    record.observations.push({name,...q});
    return {p,...q};
  };
  try {
    await wait('idle');
    const base=await checkpoint('start');
    await press('attack');
    await wait('ready');
    const charging=await checkpoint('charge');
    assert(charging.visible && Number(charging.stage)===charging.charge);
    await release('touchCancel');
    await wait('idle');
    const cancelled=await checkpoint('cancelled');
    assert.equal(cancelled.charge,0);
    await press('attack'); await release();
    await wait('slash1'); await checkpoint('fresh slash');
    await wait('idle');
    await press('jump'); await release();
    await wait('up'); await checkpoint('jump');
    await wait('idle'); await checkpoint('land');
    const from=await sample();
    await press('stick',.18);
    await wait('moving'); await checkpoint('micro walk'); await release();
    await wait('idle'); const stop=await checkpoint('stop');
    const dist=(a,b)=>Math.hypot(a.p[0]-b.p[0],a.p[2]-b.p[2]);
    record.handledMovementM=+dist(from,stop).toFixed(6);
    assert(record.handledMovementM>0 && base.grounded);
    await page.evaluate(async()=>{for(let i=0;i<24;i++)await new Promise(requestAnimationFrame);});
    const rest=await checkpoint('settled');
    record.restDriftM=+dist(stop,rest).toFixed(6);
    assert(record.restDriftM<.01);
    record.state='PASS_BROWSER_TOUCH_SAMPLE';
    return record;
  } finally {
    try { await release('touchCancel'); }
    finally { await client.detach(); await verifyLegacy(); }
  }
}
if(process.argv[1] && resolve(process.argv[1])===fileURLToPath(import.meta.url)){
  assert.equal(process.argv.length,4,'usage: node pending-touch.mjs <local-web> <synthetic-save>');
  console.log(JSON.stringify(preflight(process.argv[2],process.argv[3]),null,2));
}
