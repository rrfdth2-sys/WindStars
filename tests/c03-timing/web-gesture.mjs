// Use as touch-actions.mjs in a private copy of the original touch-web driver.
// Chrome delivers all touch/capture events. Only the display callback time is
// controlled after the unmodified production page has loaded and settled.
// The observer exposes action and pose, not enemy HP. No controller access.
import assert from 'node:assert/strict';

export async function exercise({page,record,observe,point,send}) {
  assert.equal(record.mode,'small');
  assert.equal(record.game,'ac84fd6d0e41acd43db457ca6394be0f934a5b9b1d683659b950ac512fa2b71c');
  const attack=await point('attack',7), stick=await point('stick',8,.54);
  record.scope='Production 960x540, Chromium CDP touch, controlled RAF timestamps after idle, synthetic storage. No HP observer, hardware timings or Android.';
  record.schedule=[];
  // Complete the last naturally scheduled frame. Queue subsequent callbacks
  // for native frame delivery with a chosen timestamp. Keep deltas under
  // the in-game 100 ms cap. Each boundary below is checked against the
  // read-only age of the actual animation, in fixed steps.
  record.gate=await page.evaluate(()=>new Promise(resolve=>{
    const native=window.requestAnimationFrame.bind(window);
    const cancel=window.cancelAnimationFrame.bind(window);
    const pending=new Map();
    let id=0;
    window.requestAnimationFrame=fn=>{pending.set(--id,fn);return id;};
    window.cancelAnimationFrame=key=>key<0?pending.delete(key):cancel(key);
    native(origin=>{
      let tick=0;
      window.c03NextFrame=n=>new Promise((done,reject)=>native(()=>{
        try {
          tick+=n;
          const callbacks=[...pending.values()];
          pending.clear();
          const stamp=origin+.5+tick*1000/60;
          for(const fn of callbacks)fn(stamp);
          const q=document.querySelector('#world').c03ReadOnly;
          done({tick,anim:q.anim,pose:q.pose,ageSteps:+(q.age*60).toFixed(5),tier:q.charge,
            grounded:q.grounded,draw:q.renderer.calls>0 && q.renderer.triangles>0});
        } catch(e){reject(e);}
      }));
      resolve({callbacks:pending.size,offsetMs:.5,maxTicksPerFrame:5});
    });
  }));
  assert(record.gate.callbacks>=2);
  async function advance(n,anim,age,tier=0) {
    let q;
    do {
      const count=Math.min(5,n);
      q=await page.evaluate(steps=>window.c03NextFrame(steps),count);
      record.schedule.push(q);
      assert(q.grounded && q.draw);
      n-=count;
    } while(n>0);
    assert.equal(q.anim,anim,JSON.stringify(q));
    assert.equal(q.pose,anim,JSON.stringify(q));
    if (age!==null)assert.equal(q.ageSteps,age,JSON.stringify(q));
    assert.equal(q.tier,tier);
  }
  const tap=async()=>{
    await send('touchStart',[attack]);
    await send('touchEnd');
  };
  await advance(0,'idle',null);
  // First admitted windows in 3ad40a2, including both formerly lost taps.
  await tap();await advance(8,'slash1',7);
  await tap();await advance(13,'slash2',0);
  await observe('second slash');
  await advance(9,'slash2',9);
  await tap();
  await send('touchStart',[attack]);
  await advance(2,'slash2',11);await send('touchCancel');
  await advance(11,'slash2',22);await advance(1,'slash3',0);
  await observe('third slash after a cancelled later finger');
  await advance(11,'slash3',11);
  await tap();
  await send('touchStart',[attack]);
  await advance(2,'slash3',13);await send('touchCancel');
  await advance(12,'slash3',25);await advance(1,'slash4',0);
  await observe('fourth slash after a cancelled later finger');
  await advance(44,'idle',null);
  await observe('four-strike recovery');
  // Start moving one step before the pre-charge slowdown.
  await send('touchStart',[attack]);await advance(6,'idle',null);
  await send('touchStart',[attack,stick]);await advance(1,'start',0);
  await advance(1,'charge',0);
  const from=await observe('charge takes over start on hold step 8');
  await advance(18,'charge',18,1);
  const to=await observe('first tier on hold step 26');
  record.rightM=+(to[0]-from[0]).toFixed(6);
  assert(record.rightM>0);
  await send('touchCancel');
  await advance(24,'idle',null);
  const stop=await observe('double cancel recovered');
  await advance(24,'idle',null);
  const end=await observe('24 more fixed steps at rest');
  record.restM=+Math.hypot(stop[0]-end[0],stop[2]-end[2]).toFixed(6);
  assert(record.restM<.001);
  const events=await page.evaluate(()=>window.c03TouchLog.events);
  const pointers=events.filter(e=>e[2]==='pointerdown');
  const byOwner={};
  for(const row of pointers){
    const id=row[3],owner=row[4],group=events.filter(e=>e[3]===id);
    assert(group.every(e=>e[4]===owner && e[7]===true));
    const count=k=>group.filter(e=>e[2]===k).length;
    assert(count('gotpointercapture')===1 && count('lostpointercapture')===1);
    assert(count('pointercancel')+count('pointerup')===1);
    if(count('pointercancel'))assert.equal(count('click'),0);
    const tally=byOwner[owner]??={up:0,cancel:0};
    tally.up+=count('pointerup');tally.cancel+=count('pointercancel');
  }
  record.owners=byOwner;
  assert.deepEqual(byOwner,{attack:{up:4,cancel:3},stick:{up:0,cancel:1}});
  const visible=[];
  for(const q of record.schedule)if(visible.at(-1)!==q.anim)visible.push(q.anim);
  assert.deepEqual(visible,['idle','slash1','slash2','slash3','slash4','idle','start','charge','idle']);
}
