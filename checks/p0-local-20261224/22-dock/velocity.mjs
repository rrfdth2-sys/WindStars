import fs from "node:fs";
const s=fs.readFileSync("tests/p0-dock-native.mjs","utf8");
const collect=()=>{
  const steels=[...rig.points.west.rows,...rig.points.east.rows];
  const before=steels.map(({body:b})=>[b.translation(),b.nextTranslation(),b.linvel(),b.rotation()]);
  const frames=[];
  for(let i=0;i<=12;i++){
    let equal=0,zero=0,changed=0,rot=0,max=0,high=0,example=null;
    const now=steels.map(({body:b},k)=>{
      const p=b.translation(),n=b.nextTranslation(),v=b.linvel(),q=b.rotation(),d=Math.hypot(v.x,v.y,v.z);
      const delta=(a,b)=>Math.hypot(...Object.keys(a).map(t=>a[t]-b[t]));
      if(delta(p,n)===0)equal++;
      if(d===0)zero++;
      if(delta(before[k][0],p))changed++;
      if(delta(before[k][3],q))rot++;
      max=Math.max(max,d);
      high=Math.max(high,delta(p,n));
      if(!example&&d)example={p,n,v,q};
      return [p,n,v,q];
    });
    frames.push({i,equal,zero,changed,rot,max,high,...(i<=1?{example}:{})});
    if(i<12)w.step();
  }
  console.log(JSON.stringify({count:steels.length,frames}));
  process.exit(0);
};
const code=s.slice(0,s.indexOf("const p=spawnSync")).replace('const base16=true;', 'const base16=true;')+
'edit("    let armed,parked;","    ('+collect.toString().replaceAll("\n","\\n").replaceAll('"','\\"')+')();\\n    let armed,parked;");\nconst child=spawnSync(process.execPath,["--input-type=module","-"],{input:src,encoding:"utf8",windowsHide:true,maxBuffer:5000000});console.log(child.stdout);if(child.status)throw Error(child.stderr.slice(-800))';
await import("data:text/javascript;base64,"+Buffer.from(code).toString("base64"));