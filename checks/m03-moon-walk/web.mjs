// Launch only an ephemeral, locally served, exact R20 production build. No public deployment.
import {chromium} from 'playwright';
import {build} from 'esbuild';
import {readFileSync as read,writeFileSync as write,mkdirSync,readdirSync,statSync} from 'node:fs';
import {join,resolve,extname} from 'node:path';
import {createHash} from 'node:crypto';
import assert from 'node:assert/strict';
import {observe} from './observer.mjs';
import {plan,route,sign,arc,silver,tide} from './route.mjs';
const [mode,folder,out]=process.argv.slice(2),underground=mode==='tide';
assert(['tide','silver'].includes(mode)&&/^private\/[a-z0-9-]+$/.test(out)&&/^private\/[a-z0-9-]+\/on$/.test(folder));
const exe=process.env.M03_BROWSER;assert(exe);mkdirSync(out,{recursive:false});
const sha=x=>createHash('sha256').update(x).digest('hex'),json=p=>JSON.parse(read(p));
const root=resolve(folder),origin='https://appassets.androidplatform.net',web=json(folder+'.receipt.json');
const files=readdirSync(root,{recursive:true}).sort().flatMap(name=>{
  const file=join(root,name),s=statSync(file);return s.isFile()?[{name,bytes:s.size,sha256:sha(read(file))}]:[];
});
assert.equal(sha(JSON.stringify(files)),web.result.sha256);
assert.equal(web.source.closedReturn.authorized,false);assert.equal(web.source.shaft.publicRoute,false);
const allowed=new Set(files.map(f=>'/'+f.name)),expected=underground?tide:silver;
const types={'.html':'text/html','.js':'text/javascript','.css':'text/css','.json':'application/json','.wasm':'application/wasm',
  '.glb':'model/gltf-binary','.ktx2':'image/ktx2','.jpg':'image/jpeg','.png':'image/png','.svg':'image/svg+xml'};
const bundle=await build({entryPoints:['source/src/core/save.ts'],format:'cjs',bundle:true,write:false,platform:'node',target:'node24',logLevel:'silent'});
const mod={exports:{}};new Function('module','exports',bundle.outputFiles[0].text)(mod,mod.exports);
const {migrate,SLOT,OLD,ORIGINAL,RESTORE}=mod.exports;
const berth=underground?json('source/studio/examples/m02/tide-ledge.route.json').construction.stops[1]:
  json('source/studio/examples/m02/silver-foothills.route.json').construction.stop;
const seed=migrate({open:[0,1],found:[5,20]});
Object.assign(seed.clock,{hour:10.35,flow:false,mode:0});
Object.assign(seed.prefs,{quality:0,adaptive:false,volume:0,blur:false,shake:false});
// The surface slot is relative to the meadow, not absolute world XYZ.
// Use the world origin in the original R20 dual-service touch test.
const orig=read('source/tests/u01-g-dual-touch.mjs');
assert.equal(sha(orig),'d0f03058a24ec3f479954a6a06c816fe9a8ba16b5d50de80dd29643acb0a0255');
const meadow=JSON.parse(orig.toString().match(/offset=isJ\?\[0,0,0\]:(\[[.0-9,]+\]);/)[1]);
const fixture=structuredClone(seed),base=underground?[-106,-26,-199]:meadow;
fixture.position={region:underground?'windstars.base.network.tide-hall':'windstars.base.site.meadow',layer:underground?'L-2':'L0',
  xyz:berth.platform.center.map((v,i)=>v-base[i]+(i===1?.015:0)),yaw:underground?2.4:0};
const original={[SLOT]:JSON.stringify(fixture),[OLD]:JSON.stringify({open:[0,1],found:[5,20]}),
  [ORIGINAL]:JSON.stringify({open:[0],found:[5]}),[RESTORE]:JSON.stringify(seed)};
for(const key of ['windstars.u01-g-copy-v2.','windstars.u01-g-ridge-tide-shaft-copy-v2.','windstars.u01-g-jade-mirror-copy-v2.'])
  original[key+SLOT]=JSON.stringify({...seed,visits:[mode,key]});
const slot='windstars.u01-g-m02-unified-copy-v2.'+SLOT;
const report={status:'HOLD',release:'HOLD',observeSettling:process.env.M03_OBSERVE_SETTLE==='1',stopHolds:[],mode,entry:origin+'/index.html',build:web.result,initial:fixture.position,originXYZ:base,platformXYZ:berth.platform.center,quality:0,
  scope:'Local R20 unified Web production bundle, fresh Playwright context, simulated mobile viewport and browser-generated touch. No Android, user saves, driving, P0 or dispatch changes.',
  errors:[],logs:[],screens:{},checkpoints:[],legacy:[],visited:[]};
const flush=()=>write(join(out,'record.json'),JSON.stringify(report,null,2)+'\n');
const log=(name,o)=>{report.logs.push([name,o]);flush();console.log(name,JSON.stringify(o)?.slice(0,890))};
const start=Date.now(),tapTime=()=>Math.round((Date.now()-start)/1000);
const browser=await chromium.launch({headless:true,executablePath:exe,timeout:90000,args:[
  '--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader','--disable-dev-shm-usage',
  '--disable-extensions','--renderer-process-limit=1','--num-raster-threads=2','--disable-background-networking','--disable-sync','--no-first-run','--mute-audio',
  '--disable-background-timer-throttling','--disable-backgrounding-occluded-windows','--disable-renderer-backgrounding']});
const viewport={width:1050,height:590},dpr=.85;
report.browser=browser.version();report.viewport=viewport;report.dpr=dpr;
try{
  const ctx=await browser.newContext({viewport,deviceScaleFactor:dpr,hasTouch:true,isMobile:true,serviceWorkers:'block',locale:'zh-CN'});
  await ctx.addInitScript(observe,{origin,original,sign,arc,contactStrip:underground&&report.observeSettling});
  await ctx.route('**/*',async r=>{
    const u=new URL(r.request().url()),n=u.pathname;
    if(u.origin!==origin||!allowed.has(n)){
      if(u.origin===origin&&['/favicon.ico','/sw.js','/__windstars_installed_build.json'].includes(n))return r.fulfill({status:404});
      report.errors.push('unexpected request '+u.origin+n);return r.abort();
    }
    report.visited.push(n);return r.fulfill({status:200,contentType:types[extname(n)]??'application/octet-stream',body:read(join(root,n))});
  });
  const page=await ctx.newPage();page.setDefaultTimeout(600000);
  page.on('pageerror',e=>{report.errors.push(e.message);log('error',e.stack?.slice(0,670))});
  page.on('console',m=>{if(m.type()==='error'){const err=m.text().slice(0,500);if(!err.includes('404'))report.errors.push(err);console.log('console',err)}});
  page.on('crash',()=>{report.errors.push('browser tab crashed');flush()});
  const cdp=await ctx.newCDPSession(page);
  const state=()=>page.evaluate(()=>globalThis.m03Probe?.status());
  const sleep=ms=>new Promise(r=>setTimeout(r,ms));
  const compact=q=>q&&({frame:q.frame,p:q.p,ground:q.ground,board:q.board,owner:q.owner,station:q.station,phase:q.phase,rev:q.rev,lod:q.lod});
  async function wait(test,label,timeout=600000){
    const t=Date.now();let s,at=Date.now();
    do{
      s=await state();if(s&&test(s))return s;
      if(Date.now()-at>45000){at=Date.now();log('waiting',[label,tapTime(),report.visited.length,compact(s),s?.loading?.trim().slice(0,130)]);}
      if(report.errors.length||s?.loading?.includes('失败'))throw Error(label+' '+JSON.stringify([s,report.errors]));
      await sleep(100);
    }while(Date.now()-t<timeout);
    throw Error(label+' timeout '+JSON.stringify(s));
  }
  const after=(s,n=1)=>wait(q=>q.frame>=s.frame+n,'waiting for '+n+' game frame(s)');
  const key=k=>page.locator('#m02-rail-controls:not([hidden]) [data-m02="'+k+'"]:visible');
  const storage=async label=>{
    const r=await page.evaluate(({keys,slot})=>({values:keys.map(k=>localStorage.getItem(k)),copy:localStorage.getItem(slot)}),
      {keys:Object.keys(original),slot});
    assert.deepEqual(r.values,Object.values(original));assert(r.copy);
    const c=JSON.parse(r.copy);report.legacy.push({label,oldCount:r.values.length,unchanged:true,seven:sha(JSON.stringify(r.values)),
      private:sha(r.copy),candidateStarCount:c.stars.length,addedStars:c.stars.filter(x=>!seed.stars.includes(x))});flush();
  };
  const snap=async(label,which='')=>{
    const {images,...r}=await page.evaluate(w=>globalThis.m03Probe.capture(w),which);
    r.png={};
    for(const [key,url]of Object.entries(images)){
      const b=Buffer.from(url.split(',')[1],'base64');assert(b.length>3000);r.png[key]={sha256:sha(b),bytes:b.length};
      write(join(out,label+'-'+key+'.png'),b,{flag:'wx'});
    }
    report.screens[label]=r;
    log('capture '+label,[compact(r.state),r.pose,r.live,r.change,r.replay,r.off,r.on]);
    if(which&&!(r.samePose&&r.change.changed>0&&r.on.calls>r.off.calls))report.errors.push('unproved view '+label);
    if(which||['side','along','crest','station'].includes(label))await trace();
    return r;
  };
  const ui=async name=>{const png=await page.screenshot({path:join(out,name+'-ui.png'),timeout:480000});report.screens[name].hud=sha(png);flush()};
  const contactStrip=async()=>{
    if(!underground||!report.observeSettling||report.seam)return;
    const samples=await page.evaluate(()=>globalThis.m03Probe.seam());
    report.seam=samples.map(({image,...frame})=>{
      const bytes=Buffer.from(image.split(',')[1],'base64');
      assert(bytes.length>3000);
      write(join(out,'seam-'+frame.frame+'.png'),bytes,{flag:'wx'});
      return {...frame,sha256:sha(bytes),bytes:bytes.length};
    });
    log('seam frames',report.seam.map(q=>[q.frame,q.xyz,q.grounded]));
  };
  const trace=async()=>{
    const r=await page.evaluate(()=>globalThis.m03Probe.read());
    write(join(out,'trace.json'),JSON.stringify(r)+'\n');
    report.frames=r.track.length;report.eventCount=r.events.length;
    report.trace=sha(JSON.stringify(r.track));report.eventDigest=sha(JSON.stringify(r.events));flush();
    return r;
  };
  try {
    log('open',[mode,web.result.sha256]);
    await page.goto(origin+'/index.html',{waitUntil:'domcontentloaded',timeout:3600000});
    log('dom',[tapTime(),report.visited.length]);
    const before=await wait(q=>q.ready&&q.frame>=3&&q.view&&q.board&&q.ground&&q.station===berth.id,'original station',3600000);
    log('station',{seconds:tapTime(),...before});assert.equal(before.owner,expected);
    assert(Math.hypot(...before.p.map((q,i)=>q-berth.platform.center[i]))<.08);
    assert(before.sealed.regions===10&&before.sealed.endBuffers===2&&!before.sealed.routable&&before.sealed.owners===3);
    assert(before.trains.length===3&&before.held&&before.authorized===false&&before.shaft&&before.grant===false);
    assert(before.trains.every(t=>t[2]===0&&t[3]===0));await storage('start');
    const be=async(k,rev)=>{
      await key(k).tap();
      const q=await wait(q=>q.phase===(k==='board'?'ride':'walk')&&q.rev===rev&&q.capsule===(k!=='board')&&
          (k==='board'||q.ground&&q.board),k);
      assert.deepEqual(q.trains,before.trains);assert.equal(q.station,berth.id);assert.equal(q.owner,expected);
      assert.equal(q.cart,before.cart);assert.equal(q.v,0);assert(q.authorized===false&&q.held&&q.shaft&&q.grant===false);
      log('tap '+k,[tapTime(),compact(q),q.cart]);return q;
    };
    const first=await be('board',1),left=await be('exit',2);
    await trace();
    await snap('alight');await ui('alight');
    const b=await page.locator('#stick').boundingBox();assert(b);
    const cx=b.x+b.width/2,cy=b.y+b.height/2;let id=100;
    const send=(type,points)=>cdp.send('Input.dispatchTouchEvent',{type,touchPoints:points});
    const release=()=>send('touchEnd',[]);
    const yaw=s=>Math.atan2(s.view.direction[0],-s.view.direction[2]);
    const look=async(angle,pitch=.145)=>{
      for(let i=0;i<5;i++){
        const s=await state(),a=angle-yaw(s),dx=Math.max(-360,Math.min(360,Math.atan2(Math.sin(a),Math.cos(a))/.005));
        const dy=Math.max(-130,Math.min(130,(pitch+Math.asin(s.view.direction[1]))/.004));
        if(Math.hypot(dx,dy)<3)return;
        const [x,y]=await page.evaluate(([x,y])=>{
          for(const b of [0,-55,55,-90,90])for(const a of [0,80,-80])
            if(document.elementFromPoint(x+a,y+b)?.id==='world')return [x+a,y+b];
          throw Error('camera gesture blocked');
        },[viewport.width*.5-dx/2,viewport.height*.46-dy/2]);
        const point={x,y,id:++id};await send('touchStart',[point]);
        try{await send('touchMove',[{...point,x:x+dx,y:y+dy}]);}finally{await release();}
        await after(await state(),2);
      }
    };
    const zoom=async(delta)=>{
      const width=delta>0?90:350,ax=viewport.width/2,y=viewport.height*.43;
      const a=++id,h=++id,pts=w=>[{x:ax-w/2,y,id:a},{x:ax+w/2,y,id:h}];
      assert(await page.evaluate(ps=>ps.every(p=>document.elementFromPoint(p.x,p.y)?.id==='world'),pts(width)));
      await send('touchStart',pts(width));
      try{for(let i=1;i<=3;i++)await send('touchMove',pts(width+delta*i/3));}finally{await release()}
      await after(await state(),3);
    };
    // Move continuously around the original bend between observations. Only
    // the real on-screen stick is driven. All coordinates are feedback from
    // the live canvas. No time, avatar, gamepad, camera or physics overrides.
    function guidePath(origin,goals){
      const pts=[[origin[0],origin[2]],...goals.map(q=>q.slice(1))],segments=[];
      let sum=0;
      for(const [i,[x,z]]of pts.slice(1).entries()){
        const [a,b]=pts[i],u=x-a,v=z-b,len=Math.hypot(u,v);
        assert(len>0);segments.push({a,b,u,v,len,at:sum});sum+=len;
      }
      return p=>{
        let drift=Infinity,pos=0;
        for(const {a,b,u,v,len,at}of segments){
          const t=Math.max(0,Math.min(1,((p[0]-a)*u+(p[2]-b)*v)/(len*len)));
          const cross=Math.hypot(p[0]-a-u*t,p[2]-b-v*t);
          if(cross<drift){drift=cross;pos=at+len*t;}
        }
        const look=Math.min(sum,pos+(drift>.65?.65:1.95));
        const segment=segments.find(q=>q.at+q.len>=look)??segments.at(-1);
        const f=(look-segment.at)/segment.len;
        return {x:segment.a+segment.u*f,z:segment.b+segment.v*f,drift,pos};
      };
    }
    async function walk([label,x,z],tol=.23,attempt=0,guide=[]){
      let s=await state(),pressed=false,lastMove=null,tries=0;
      const t=Date.now(),steer=guide.length>1?guidePath(s.p,guide):null;id++;
      let best=-1,stalled=0;
      try{for(;;){
        assert(s.capsule&&!s.swim&&s.p&&s.authorized===false&&s.held&&s.grant===false&&s.shaft);
        const remaining=Math.hypot(x-s.p[0],z-s.p[2]);
        if(remaining<=tol)break;
        const aim=steer?steer(s.p):{x,z,drift:0,pos:0};
        const dx=aim.x-s.p[0],dz=aim.z-s.p[2],l=Math.hypot(dx,dz);
        if(steer){
          if(aim.pos>best+.06){best=aim.pos;stalled=0;}else stalled++;
        }
        if(!l||Date.now()-t>(steer?3600000:1800000)||++tries>(steer?550:320))throw Error('stuck at '+label+' '+JSON.stringify(compact(s)));
        const a=yaw(s),speed=Math.max(tol<.05?.013:.03,Math.min(steer?(aim.drift>.65?.51:.85):.975,l*(tol<.05?.55:.68)));
        const radius=(.12+.88*(Math.sqrt(.74**2+4*.26*speed)-.74)/.52)*.355*b.width;
        const pt={x:cx+(dx*Math.cos(a)+dz*Math.sin(a))*radius/l,y:cy+(dz*Math.cos(a)-dx*Math.sin(a))*radius/l,id};
        if(!pressed){await send('touchStart',[pt]);pressed=true;lastMove=pt;}
        else if(Math.hypot(pt.x-lastMove.x,pt.y-lastMove.y)>(tol<.05?.08:.32)){await send('touchMove',[pt]);lastMove=pt;}
        s=await after(s);
        if(tries%12===0)console.log('toward',label,tries,tapTime(),remaining.toFixed(3),s.frame,s.p,s.stick,aim.drift.toFixed(3));
        if(steer?stalled>=6:tries%18===0){await release();pressed=false;stalled=0;id++;s=await after(await state(),2);}
      }}finally{if(pressed)await release();}
      s=await after(await state(),2);
      // A transient contact loss remains a recorded HOLD. In the optional
      // observational run, release all input and wait for natural support.
      if(!s.ground){
        const hold={label,frame:s.frame,p:s.p};report.stopHolds.push(hold);log('HOLD contact',hold);
        if(report.observeSettling){
          for(let i=0;i<8&&!s.ground;i++){
            assert(s.capsule&&!s.swim&&s.held&&!s.authorized&&s.grant===false);s=await after(s);
          }
          if(s.ground){hold.restoredFrame=s.frame;hold.restoredAt=s.p;log('support returned',hold)}
        }
        assert(s.capsule&&s.ground&&!s.swim);
      }
      const gap=Math.hypot(x-s.p[0],z-s.p[2]);
      if(gap>tol*1.35&&attempt<4)return walk([label,x,z],tol,attempt+1);
      if(gap>Math.min(.42,1.8*tol))throw Error(label+' stopped short '+gap+' '+JSON.stringify(compact(s)));
      assert(s.capsule&&s.ground&&!s.swim);assert.deepEqual(s.trains,before.trains);
      report.checkpoints.push({label,goal:[x,z],gap,...compact(s)});
      console.log('walk',label,tapTime(),s.frame,s.p.map(n=>n.toFixed(3)).join(','),gap.toFixed(4),s.lod);flush();return s;
    }
    if(underground){
      // Deliberately examine the old 0.45 m lateral margin, not the prior vault route.
      await walk(['side',-90.70,-198.115],.007);
      await look(2.39,.34);await snap('side');await ui('side');
      await walk(['along',-91.54,-198.115],.007);await look(1.82,.27);await snap('along');
      await look(-1.60,.26);await walk(['nose',-91.74,-198.24],.092);
      await walk(['ramp',-93.75,-198.24],.095);
      await look(1.76,.13);await snap('ramp');await walk(['crest',-91.75,-198.24],.085);
      await snap('crest');await walk(['return-side',-90.43,-198.115],.008);
      await look(-2.78,.33);await snap('return-side');await contactStrip();
    }else{
      const dist=(x,z)=>Math.hypot(x,z*1.06)+4*Math.sin(x*.08)+3*Math.cos(z*.12);
      const goals=plan(dist);
      let back=false,guide=[];
      for(const goal of route(goals)){
        const [name]=goal;
        if(name.startsWith('ring')){
          guide.push(goal);
          if(!(back?['ring-40','ring-44']:['ring-32','ring0','ring28']).includes(name))continue;
        }
        const tolerance=['foot','ramp','turn','nose'].includes(name)?.105:['moon','silver'].includes(name)?.145:.22;
        const q=await walk(goal,tolerance,0,guide);guide=[];
        if(['silver','moon'].includes(name))assert(!q.owner&&!q.board&&q.phase==='walk');
        if(name==='silver'&&!back){
          assert.equal(q.a,'VISUAL_ONLY');await look(.015,-.06);await zoom(205);
          await snap('silver',name);await ui('silver');await zoom(-205);await look(1.00,.165);
        }
        if(name==='ring-32'&&!back){await look(1.24,.17);await snap('ridge');}
        if(name==='ring0'&&!back){await look(1.84,.16);await snap('pines');}
        if(name==='moon'&&!back){
          assert.equal(q.b,'VISUAL_ONLY');await look(3.02,.19);await zoom(205);
          await snap('moon',name);await ui('moon');
        }
        if(name==='overlook'){await look(-2.52,.165);await snap('overlook','moon');await zoom(-205);back=true;await look(-1.38,.15);}
        if(name==='ring-40'&&back){await look(-2.16,.16);await snap('return-approach');}
        if(name==='silver'&&back){await look(-.06,-.05);await snap('silver-return','silver');await look(2.48,.2);}
      }
    }
    const returned=await walk(['station',left.p[0],left.p[2]],.135);
    assert(returned.board&&returned.station===berth.id);
    await snap('station');const last=await be('board',3);assert.deepEqual(last.p,first.p);
    await snap('reboard');await ui('reboard');await storage('end');
    const {track,events}=await trace();
    const contacts=events.filter(e=>!(e[1]==='pointermove'&&e[3]==='mouse'&&e[0]<before.frame));
    assert(contacts.length>5&&contacts.every(e=>e[2]&&e[3]==='touch'&&e[1]!=='pointercancel'));
    assert(track.every(q=>q[10]===JSON.stringify(before.trains)));
    const xyz=track.filter(q=>q[0]>=left.frame&&q[0]<=returned.frame).map(q=>q[2].split(',').map(Number));
    const dis=(a,b)=>Math.hypot(...a.map((v,i)=>v-b[i]));
    const walkM=xyz.slice(1).map((v,i)=>dis(v,xyz[i]));
    report.walk={samples:xyz.length,frameSumM:walkM.reduce((a,b)=>a+b,0),maxFrameM:Math.max(...walkM),deltaM:dis(returned.p,left.p),
      station:berth.id,owner:expected,seat:first.p,seatMatch:true,roster:before.trains,
      sideMinM:underground?Math.min(...xyz.map(p=>Math.abs(p[2]-(-196.22))-1.145-.3)):null};
    assert(report.walk.deltaM<.39&&report.walk.maxFrameM<.74);
    if(!underground)assert(report.walk.frameSumM>195);
    if(underground)for(const label of ['side','along','return-side']){
      const q=report.screens[label].state;
      assert(Math.abs(q.p[2]+198.115)<.015);
    }
    assert.deepEqual(report.errors,[]);
    report.status='RETURNED_TO_SAME_CART';log('complete',report.walk);
  }catch(e){
    log('failure',String(e.stack).slice(0,1700));
    if(!report.errors.includes('browser tab crashed'))try{log('last',await state());await trace();await contactStrip();await snap('last')}catch{}
    throw e;
  }
}finally{flush();await browser.close()}
