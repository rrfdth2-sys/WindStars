// Use the original standing fixture and physical dock. This check ends
// back on the platform, before any retraction request or route authority.
import assert from 'node:assert/strict';
export async function exercise({page,record,wait,observe,point,send,frames,shot,geometry}){
  const panel='#m02-unified-yard-controls';
  record.station=[];
  const step=async (name,check)=>{
    const handle=await page.waitForFunction(check,null,{timeout:name==='arrived'?1800000:480000});
    await handle.dispose();
    const state=await page.evaluate(()=>{
      const c=document.getElementById('world'),y=JSON.parse(c.dataset.m02UnifiedYard),d=y.dock;
      return {seat:d.seat,occupied:y.occupiedAvatar,open:d.open,solid:d.physicalPlate,
        stationary:y.v===0 && !y.mine.moving,onDeck:y.grounded,cabin:d.cabinFooting,
        blockedRetraction:d.blockedRetraction,busy:c.c03ReadOnly.busy,
        buttons:[...document.querySelectorAll('[data-yard]:enabled')].map(b=>b.dataset.yard)};
    });
    const g=await page.evaluate(geometry);
    const stable=Object.entries(g.items).every(([k,t])=>t.self&&t.owned===t.pixels&&!t.overlap&&
      t.rect.every((n,i)=>n===record.layout.items[k].rect[i]));
    record.station.push({name,...state,stable});
    assert(stable,name+' moved or obscured buttons');
    assert(state.stationary && state.blockedRetraction===0,name+' should stay parked');
    await observe(name);
    return state;
  };
  const tap=async name=>{
    const b=page.locator(panel+' [data-yard="'+name+'"]');
    const p=await b.evaluate(e=>{
      const r=e.getBoundingClientRect(),x=r.x+r.width/2,y=r.y+r.height/2;
      return !e.disabled && document.elementFromPoint(x,y)===e ? {x,y,id:3}:null;
    });
    assert(p,'unavailable '+name);
    await send('touchStart',[p]);await send('touchEnd');
  };
  await tap('call');
  const moving=await page.waitForFunction(()=>{
    const y=JSON.parse(document.getElementById('world').dataset.m02UnifiedYard);
    if(!y.mine.moving || Math.abs(y.v)<=.1)return false;
    const disabled=id=>document.querySelector('[data-yard="'+id+'"]').disabled;
    return {moving:true,closed:!y.dock.open && !y.dock.physicalPlate,
      protected:['deploy','retract','sit','stand'].every(disabled)};
  },null,{timeout:180000});
  record.approach=await moving.jsonValue();
  await moving.dispose();
  assert(record.approach.closed && record.approach.protected);
  await observe('car approaching');
  const arrived=await step('arrived',()=>document.querySelector('[data-yard="deploy"]:enabled'));
  assert(arrived.stationary && !arrived.open && arrived.onDeck);
  await tap('deploy');
  const opened=await step('ramp',()=>JSON.parse(document.getElementById('world').dataset.m02UnifiedYard).dock.open);
  assert(opened.solid && opened.stationary && !opened.occupied);
  const {edge,sill}=await page.evaluate(()=>{
    const {edge,sill}=JSON.parse(document.getElementById('world').dataset.m02UnifiedYard).dock;
    return {edge,sill};
  });
  const leg=[sill[0]-edge[0],sill[2]-edge[2]],len=Math.hypot(...leg),dir=leg.map(n=>n/len);
  record.plateM=+len.toFixed(6);
  async function cross(sign){
    const p=await point('stick',12);
    p.x+=dir[0]*sign*12;p.y+=dir[1]*sign*12;
    assert(await page.evaluate(({x,y})=>document.getElementById('stick').contains(document.elementFromPoint(x,y)),p));
    await send('touchStart',[p]);
    try{
      const h=await page.waitForFunction(({sign,dir,len,edge})=>{
        const y=JSON.parse(document.getElementById('world').dataset.m02UnifiedYard),d=y.dock;
        const offset=(d.player[0]-edge[0])*dir[0]+(d.player[2]-edge[2])*dir[1];
        return d.open&&d.grounded&&(sign===1?d.cabinFooting && offset>len+.22:y.grounded && offset<-.68);
      },{sign,dir,len,edge},{timeout:360000});
      await h.dispose();
    }finally{await send('touchEnd');}
    await wait('idle');
  }
  await cross(1);
  const inside=await step('entered on foot',()=>document.querySelector('[data-yard="sit"]:enabled'));
  assert(inside.open && inside.cabin && !inside.occupied);
  await tap('sit');
  const seated=await step('seated',()=>document.querySelector('[data-yard="stand"]:enabled'));
  assert(seated.seat.phase==='seated' && seated.occupied && seated.busy && !seated.seat.capsule);
  assert(!seated.buttons.includes('retract') && !seated.buttons.includes('park'));
  await shot('seat');
  const anchor=await observe('seated before input');
  const attack=await point('attack',7),stick=await point('stick',1,.30);
  await send('touchStart',[attack]);await send('touchStart',[attack,stick]);
  await frames(12);const held=await observe('seated input guard');
  await send('touchCancel');await frames(2);
  const guarded=record.observations.at(-1);
  record.seatDriftM=+Math.hypot(...held.map((n,i)=>n-anchor[i])).toFixed(6);
  assert(guarded.busy && guarded.charge===0 && guarded.anim==='idle' && record.seatDriftM<.01);
  await tap('stand');
  const stood=await step('stood',()=>{
    const y=JSON.parse(document.getElementById('world').dataset.m02UnifiedYard);
    return !y.occupiedAvatar && y.dock.seat.phase==='walk' && y.dock.cabinFooting && y.dock.grounded;
  });
  assert(!stood.busy && stood.seat.capsule && stood.seat.revision===2);
  await wait('idle');const p=await observe('standing still');
  await frames(24);const q=await observe('standing after 24 frames');
  record.standDriftM=+Math.hypot(q[0]-p[0],q[2]-p[2]).toFixed(6);
  assert(record.standDriftM<.01);
  await cross(-1);
  const exited=await step('back on deck',()=>JSON.parse(document.getElementById('world').dataset.m02UnifiedYard).grounded);
  assert(exited.open && !exited.occupied && !exited.cabin && exited.onDeck);
  const events=await page.evaluate(()=>window.c03TouchLog.events);
  const starts=events.filter(e=>e[2]==='pointerdown');
  assert.deepEqual(starts.map(e=>e[4]),['call','deploy','stick','sit','attack','stick','stand','stick']);
  // Chromium may also emit a DOM click on a stationary joystick release.
  // Keep it in the trace, require a real up on its own pointer and owner.
  const clicks=events.filter(e=>e[2]==='click');
  for(const click of clicks) {
    const source=starts.findIndex(d=>d[3]===click[3] && d[4]===click[4]);
    assert([0,1,2,3,6,7].includes(source),'unowned click or cancelled gesture');
    assert(events.some(e=>e[2]==='pointerup' && e[3]===click[3] && e[4]===click[4] && e[1]<=click[1]));
  }
  record.stationClicks=clicks.filter(e=>e[4]!=='stick').map(e=>e[4]);
  assert.deepEqual(record.stationClicks,['call','deploy','sit','stand']);
}
