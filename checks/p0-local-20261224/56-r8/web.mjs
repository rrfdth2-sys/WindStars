// Offline real production Web input. Pin 55's asset, receiver, touch,
// diagnostic frame, quality and save checks. Sample the moving phase
// rather than inferring its cost from time spent parked at the platform.
import {readFileSync,writeFileSync,mkdirSync} from 'node:fs';
import {join,resolve} from 'node:path';
import {createHash} from 'node:crypto';
import {spawnSync} from 'node:child_process';
import assert from 'node:assert/strict';
const [mode,...input]=process.argv.slice(2);
assert(['55','56'].includes(mode)&&input.length===5,
  'CHROMIUM_BIN=... node web.mjs MODE SOURCE ORIGINAL_WEB WEB SYNTHETIC_SEED NEW_WORK');
const work=resolve(input.pop());
let s=readFileSync(new URL('../55-r8/web.mjs',import.meta.url),'utf8').replace(/\r\n/g,'\n');
assert.equal(createHash('sha256').update(s).digest('hex'),'04721d922bee0a9fdca0cc5a3797a8c5dd4b4d95f17bfbf775ac8f02e8487113');
const sub=(a,b)=>{assert.equal(s.split(a).length,2,a);s=s.replace(a,()=>b)};
sub('["53","54","55"]','["55","56"]');
sub('const owner=Number(mode),n=24;', 'const owner=55,n=12;');
sub('mode:s.dockMode?55:', 'proof:c.__p0Query56?.(),mode:s.dockMode?55:');
sub('assert.equal(q.mode,owner);','assert.equal(!!q.proof,mode==="56");assert.equal(q.mode,owner);');
sub("assert.equal(rows.length,n);","const n=label==='moving'?96:12;assert.equal(rows.length,n);");
// Keep an independent, passive log of the first moving frame. No test
// transport, simulated gamepad, timer repair or manual fixed step.
const a='  const center=await page.evaluate(',b='  result.callMetres=';
assert(s.indexOf(a)>0&&s.indexOf(a)<s.indexOf(b));
sub(s.slice(s.indexOf(a),s.indexOf(b)),String.raw`
  await ready('call');
  await page.evaluate(()=>{
    const c=document.querySelector('#world');
    let prior=c.__p0Frames55().at(-1);
    const watch=window.__travelObserver={steps:[],rows:[],gap:0,begin:null};
    const observe=()=>{
      const rows=c.__p0Frames55(prior.serial);
      if(rows.length===1){
        const r=rows[0],y=JSON.parse(c.dataset.m02UnifiedYard);
        if(y.mine.moving&&Math.abs(y.v)>0){
          if(!watch.begin)watch.begin=prior;
          watch.rows.push(r);
          watch.steps.push([r.serial,r.ownerSteps,y.s,y.v,r.active,r.fullIndexes,!!y.routeGrant,
            !!c.c03ReadOnly.grounded,!!y.occupiedAvatar,!!y.dock.open,!!y.dock.physicalPlate]);
        }
        prior=r;
      }else if(rows.length>1){watch.gap++;prior=rows.at(-1)}
      if(watch.rows.length<96)requestAnimationFrame(observe);
    };
    requestAnimationFrame(observe);
  });
  await tap('call');console.error('calling');
  await ready('deploy');const arrived=await stamp('arrived');
  const motion=await page.evaluate(()=>window.__travelObserver);
  assert.equal(motion.gap,0);assert.equal(motion.rows.length,96);
  phase('moving',motion.begin,motion.rows);
  result.travel=motion.steps;
  assert(motion.steps.every(([serial,tick,s,v,active,index,route,grounded,seated,open,plate],i)=>{
    const before=i?motion.steps[i-1][0]:motion.begin.serial;
    return serial===before+1&&active===106&&!route&&grounded&&!seated&&!open&&!plate&&Math.abs(v)>0&&Math.abs(v)<=2.20001&&Number.isFinite(s);
  }));
  const moving=result.phases.at(-1);
  assert.equal(moving.steps,576);
  assert.equal(moving.fullIndexes,motion.rows.reduce((n,r)=>n+r.queryStepCalls+r.queryOtherCalls,0));
`);
sub('for(let i=1;i<=2;i++){','for(let i=1;i<=1;i++){');
sub('end.dock.epoch===4&&end.dock.rebinds===4','end.dock.epoch===2&&end.dock.rebinds===2');
mkdirSync(work,{mode:0o700});
const file=join(work,'browser.mjs');
writeFileSync(file,s,{flag:'wx',mode:0o600});
const p=spawnSync(process.execPath,[file,mode,...input],{stdio:'inherit'});
if(p.status!==0)process.exitCode=p.status??1;
