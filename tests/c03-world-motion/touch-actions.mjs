// A neutral Q reveals the player's facing direction. The production observer
// reports world positions, no yaw. Only export changes in X and Z.
import assert from 'node:assert/strict';
const rounded=n=>+n.toFixed(6);
const delta=(p,b)=>[0,2].map(i=>rounded(p[i]-b[i]));
const length=v=>Math.hypot(...v);

export async function exercise({page,record,wait,observe,point,send,frames,shot,geometry}) {
  const extras=()=>page.evaluate(()=>['ws-full-perf-run','ws-full-perf-copy'].map(id=>{
    const e=document.getElementById(id),{x,y,width:w,height:h}=e.getBoundingClientRect();
    return {id,rect:[x,y,w,h],self:e.contains(document.elementFromPoint(x+w/2,y+h/2))};
  }));
  const clear=rows=>rows.every(t=>t.self && t.rect[2]>=46 && t.rect[3]>=46);
  record.diagnostics=await extras();
  assert(clear(record.diagnostics),'diagnostic controls');
  const tap=async id=>{
    const p=await point(id,4);
    await send('touchStart',[p]); await send('touchEnd');
  };
  const rest=async (p,name)=>{
    await frames(24);
    const q=await observe(name);
    const drift=rounded(length(delta(q,p)));
    assert(drift<.01,name+' drift '+drift);
    return drift;
  };

  // Repeat the original press, right 0.30, 24 rAFs, cancel, neutral Q.
  const attack=await point('attack',7),stick=await point('stick',1,.30);
  await send('touchStart',[attack]); await wait('charge');
  const base=await observe('holding attack');
  await send('touchStart',[attack,stick]);await frames(24);
  const turning=await observe('hold + right 0.30');
  await send('touchCancel');await wait('idle');
  const start=await observe('neutral after cancel');
  await tap('Q'); await wait('lunge');await observe('neutral Q');
  await wait('idle');const end=await observe('recovered');
  record.steeringXZ=delta(turning,base);
  record.driveXZ=delta(end,start);
  const [dx]=record.driveXZ;
  record.rightDot=rounded(dx/Math.max(1e-8,length(record.driveXZ)));
  assert(record.steeringXZ[0]>.005 && dx>.2 && record.rightDot>.9);
  record.restDriftM=await rest(end,'24 frames at rest');
  if(record.mode==='large')return;

  // The third pointer turns the camera while the stick is centred. The
  // attack finger crosses Q without releasing. Left input must track yaw.
  const centred=await point('stick',1),left=await point('stick',1,-.30);
  const cross=await point('Q',7);
  const camera=await point('world',9),moved={...camera,x:camera.x+120};
  const logStart=await page.evaluate(()=>window.c03TouchLog.frame);
  await send('touchStart',[attack]); await wait('charge');
  const anchor=await observe('second charge');
  await send('touchStart',[attack,centred]);
  await send('touchStart',[attack,centred,camera]);
  for(const n of [1,2,3]){
    await send('touchMove',[cross,centred,{...camera,x:camera.x+40*n}]);
    await frames(1);
  }
  await frames(3);
  const turned=await observe('camera +120 px, attack over Q, centred stick');
  record.cameraOnlyDriftM=rounded(length(delta(turned,anchor)));
  assert(record.cameraOnlyDriftM<.01);
  await send('touchMove',[cross,left,moved]);await frames(24);
  const walking=await observe('three fingers, left 0.30');
  await send('touchCancel');await wait('idle');
  const cancelled=await observe('released all owners');
  record.orbitXZ=delta(walking,turned);
  const a=.005*120, v=record.orbitXZ;
  record.expectedYawRad=rounded(a);
  record.orbitDot=rounded((-Math.cos(a)*v[0]-Math.sin(a)*v[1])/Math.max(1e-8,length(v)));
  assert(length(v)>.005 && v[1]<0 && record.orbitDot>.99, 'camera-relative heading');
  record.cancelDriftM=await rest(cancelled,'24 frames after three-finger cancel');
  const {events,actions}=await page.evaluate(n=>({
    events:window.c03TouchLog.events.filter(e=>e[0]>=n),
    actions:window.c03TouchLog.actions.filter(e=>e[0]>=n)
  }),logStart);
  const down=events.filter(e=>e[2]==='pointerdown');
  assert.deepEqual(down.map(e=>e[4]),['attack','stick','world']);
  assert.equal(new Set(down.map(e=>e[3])).size,3);
  for(const [, , ,id,target] of down) {
    const own=events.filter(e=>e[3]===id);
    assert(own.every(e=>e[4]===target));
    for(const type of ['gotpointercapture','pointercancel','lostpointercapture'])
      assert.equal(own.filter(e=>e[2]===type).length,1,type+' '+target);
  }
  assert(!actions.some(([,state])=>/^(slash|heavy|lunge|thrust|riser|dodge|jump)/.test(state)));
  assert(!events.some(e=>e[2]==='click'));
  record.distinctOwners=down.length;

  for(const [id,anim] of [['attack','slash1'],['jump','jump'],['E','riser']]){
    await tap(id);await wait(anim);await observe(id+' tap');
    await wait('idle');await observe('recovery '+id);
  }
  await shot('recovery');
  await tap('settings');
  await page.locator('dialog[open] #options').waitFor({timeout:60000});
  await tap('close');
  await page.locator('dialog[open]').waitFor({state:'hidden',timeout:60000});
  await page.locator('#m02-unified-yard-controls').waitFor({state:'visible',timeout:60000});
  await observe('settings closed');
  record.settingsRoundTrip=true;

  // Extra geometry only, on the same running page. Do not replay any
  // gameplay at these widths or count them as device runs.
  record.resize=[];
  for(const [width,height] of [[850,470],[740,360],[667,375],[640,360],[568,320],[520,320],[480,320],[960,540]]){
    await page.setViewportSize({width,height});await frames(2);
    const g=await page.evaluate(geometry),items=Object.values(g.items);
    const missed=Object.keys(g.items).filter(k=>{
      const t=g.items[k];
      return !t.self || t.overlap>0 || !t.pixels || t.owned!==t.pixels;
    });
    const centre=await page.evaluate(()=>document.elementFromPoint(innerWidth/2,innerHeight/2)?.id);
    // A clear centre alone can miss a diagnostic strip across the avatar.
    const cameraClear=await page.evaluate(()=>[-12,0,12].every(dx=>
      [.5,.56,.62].every(t=>document.elementFromPoint(innerWidth/2+dx,innerHeight*t)?.id==='world')));
    const summary={cameraClear,diagnostics:clear(await extras()),viewport:g.viewport,panel:g.panel,centres:items.filter(t=>t.self).length,missed,centre};
    record.resize.push(summary);
    console.error('resize',width,height,summary.centres,centre,cameraClear,missed);
    if(width===480||width===568||width===640)await shot('width-'+width);
  }
  assert(record.resize.every(r=>r.cameraClear && r.diagnostics && r.centres===20 && !r.missed.length && r.centre==='world'),'additional layout coverage');
  await observe('restored 960');
}
