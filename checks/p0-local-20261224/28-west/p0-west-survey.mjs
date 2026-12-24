import {open,id} from "./p0-100-lib.mjs";
globalThis.location=new URL("https://appassets.androidplatform.net/index.html");
const {v,chain,track}=await open(true);
try{
 const l=chain.line.routes.main,parts=track(chain.line);
 const rows=parts.filter(r=>r.s>=460&&r.s<560);
 const g=rows.filter(r=>!["bolt","head","sleeper"].includes(r.role));
 const groups=new Set(g.map(p=>"west/"+p.id+"/"+p.position.toArray().map(x=>Math.floor(Math.fround(x)/6)).join(",")+"/"+Number(p.kind==="steel")));
 const civil=chain.regions.reduce((k,r)=>{const n=Math.ceil((r.s1-r.s0)/.35);for(let i=0;i<n;i++){const s=r.s0+(i+.5)*(r.s1-r.s0)/n;if(s>=460&&s<560)k+=6}return k},0);
 const kinds={};for(const r of rows)kinds[r.role]=(kinds[r.role]??0)+1;
 const s=Array.from({length:101},(_,i)=>l.at(460+i)),f=s.map(m=>m.tangent),g0=f.map(([x,y,z])=>100*y/Math.hypot(x,z)),k=f.slice(1).map(([x,,z],j)=>Math.atan2(x*f[j][2]-z*f[j][0],x*f[j][0]+z*f[j][2])*180/Math.PI);
 console.log(JSON.stringify({start:s[0].position,end:s[100].position,edges:l.edges.filter(e=>e.s0<560&&e.s1>460).map(e=>[e.id,e.s0,e.s1]),gradePct:[Math.min(...g0),Math.max(...g0)],turnPerMetreDeg:[Math.min(...k),Math.max(...k)],maxBankDeg:Math.max(...s.map(x=>Math.abs(x.bankRad*180/Math.PI))),groups:groups.size,boxes:g.length,rows:rows.length,kinds,civil,stock:49666-g.length-kinds.bolt+groups.size}));
}finally{await v.close()}