  const events121=[], rows121=[], stack121=[], serial121=[], held121=[];
  let ch121={}, ids121=new Set(), pos121=new Set(), movers121=new Set(), conflict121=null, request121=null, need121=null;
  const pack121=h=>Math.round(h/Number.MIN_VALUE);
  Error.stackTraceLimit=28;
  const prev121=()=>{const a=canvas.__p0SealedRead(),l=canvas.__p0LocalRead();return [a.fullIndexes,a.queries,l.stepBuilds,l.demand,l.explicit,l.deferred,a.controllers]};
  let prevCounts121=prev121(), beg121=[...prevCounts121];
  if(trace121)globalThis.__probe121={
    move:(h,c)=>movers121.add(c?'actor':pack121(h)),
    change:(key,h,b)=>{ch121[key]=(ch121[key]??0)+1;ids121.add(pack121(h));},
    pos:h=>pos121.add(pack121(h)), hit:(h,c)=>conflict121=c?'actor':pack121(h),
    demand:(name,b,box)=>need121=[name,b,box],
    request:(step,invalid,age)=>request121=[step,invalid,age],
    build(n){
      const stack=new Error().stack.split('\n').slice(2).filter(x=>/\/src\/|yard.mjs/.test(x)).map(x=>x.trim().replace(/^at /,'').replace(/(file:\/\/)?\/[^() ]+\/(src\/|yard\.mjs)/,'$2')).slice(0,14).join('|');
      let site=stack121.indexOf(stack);if(site<0)site=stack121.push(stack)-1;
      const pattern=JSON.stringify({site,scope:scope121,request:request121,demand:need121,conflict:conflict121,writes:ch121,ids:[...ids121],changed:[...pos121],movers:[...movers121]});
      let index=serial121.indexOf(pattern);if(index<0)index=serial121.push(pattern)-1;
      events121.push([report.ticks+(scope121==='simulate'?1:0),n,index]);
      ch121={};ids121.clear();pos121.clear();movers121.clear();conflict121=null;need121=null;request121=null;
    }
  };
  snap121=()=>{
    const now=prev121(),diff=now.map((x,i)=>x-prevCounts121[i]);prevCounts121=now;
    assert.equal(diff[0],diff[2]+diff[4]);
    const v=car(),c=call(),z=sw(),l=lift(),s=canvas.__p0SealedRead();
    const sample={n:report.ticks,phase:readout121(),counts:diff,threadUs:Math.round(dtCPU*1000),wallUs:Math.round(dtWall*1000),solveUs:Math.round(solveWall*1000),
      s:v[1],v:v[2],fault:c?.fault,arm:c?.arm,query:+d.m02Queries,id:c?.body,active:s.active,proof:sha(JSON.stringify([lastInput,game.p,game.v,game.anim,phys.grounded,phys.capsule.isEnabled(),car(),c,z,l,readout('m02TideProofs'),status(),s.buffers,rail.busy(),rail.mounted(),readout('m02DualTrains'),keysOK(),worldSteps]))};
    rows121.push(sample);
    if(report.ticks%60===0)flush('partial121.json',{rows:rows121,events:events121,head:beg121,tail:now,stacks:stack121,patterns:serial121.map(JSON.parse)});
  }
  function readout121(){return recalling()?call()?.block:call()?.fault?'fault':report.ticks<=24?'old-feet':'station'}

