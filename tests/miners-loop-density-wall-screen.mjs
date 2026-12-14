import {readFileSync,writeFileSync} from "node:fs";
import {withBrowser,manual,ready} from "./browser.mjs";
const [file,out]=process.argv.slice(2);
const districts=JSON.parse(readFileSync(file));
await withBrowser(async page=>{
 await manual(page);
 await page.addInitScript(d=>sessionStorage.setItem("windstars.studio.trial.2",JSON.stringify({districts:d,id:"windstars-underground-review",start:[-116.9,-9.7,-90.75,"L-1"],hour:21.45,weather:0})),districts);
 await page.goto("/?studio=2");await ready(page);
 const result=await page.evaluate(async()=>{
  const T=await import("/node_modules/.vite/deps/three.js"),{phys,scene}=debug;
  const stock=["network/rock","network/geology"].map(n=>scene.getObjectByName(n));stock.forEach(s=>s.updateWorldMatrix(true,false));
  const sites=[[-122,-101,"z"],[-122,-108,"z"],[-117,-113,"x"],[-97,-113,"x"],[-92,-102,"z"],[-92,-98,"z"]];
  return sites.map(([x,z,along])=>{
   const base=-9.7,lip=2.3,witness=[];
   const p=(s,a,h)=>new T.Vector3(x+(along==="x"?s:-a),base+h,z+(along==="x"?a:s));
   for(const side of [-1,1]) {
    const dir=p(0,side,0).sub(p(0,0,0)).normalize();
    for(const [h,wide] of [[.14,.30],[.34,.30],[.27,.245],[1.24,.245],[2.30,.245],[2.29,.23]])for(const s of [-wide,wide]){
     const start=p(s,side*(lip-.14),h);
     const q=new T.Raycaster(start,dir,.004,1.35).intersectObjects(stock,false)[0];
     const ry=q?.face?.normal.y??null, nd=q?.face?.normal.dot(dir)??null, d=q?.distance??null;
     const shoulder=along==="z"&&side===1&&h>=2.29&&h<=2.30;
     const good=!!q&&d>.25&&d<1.15&&(shoulder?nd>.59&&ry>=0&&ry<.82:Math.abs(nd)>.55&&Math.abs(ry)<.46);
     const err=q?Math.abs(d-phys.ray(start,dir,1.35)):null;
     witness.push({side,s,h,d,ry,nd,err,good:good&&err<=.015});
    }
   }
   return {x,z,along,pass:witness.filter(q=>q.good).length,total:witness.length,witness};
  });
 });
 writeFileSync(out,JSON.stringify(result,null,2)+"\n");
 console.log(JSON.stringify(result.map(({witness,...a})=>a)));
});
