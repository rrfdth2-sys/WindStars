import assert from 'node:assert/strict';
export const order=['A1','Bfirst','Bsecond','A2'];
export const sum=xs=>xs.reduce((a,b)=>a+b,0);
export function distribution(us){
 assert(us.length&&us.every(v=>Number.isInteger(v)&&v>=0));
 const a=[...us].sort((a,b)=>a-b);
 return {mean:+(sum(a)/a.length/1000).toFixed(4),p50:a[Math.ceil(a.length*.5)-1]/1000,p95:a[Math.ceil(a.length*.95)-1]/1000,max:a.at(-1)/1000};
}
export function compare(rows,lo,hi,web=false){
 const series=rows.filter(a=>lo<=a[0]&&a[0]<=hi);
 assert.equal(series.length,hi-lo+1);
 const at=(name,ids)=>{
   const data=ids.flatMap(i=>series.map(a=>a.slice(1+7*i,8+7*i)));
   const col=i=>data.map(x=>x[i]),n=i=>sum(col(i));
   const values={name,n:data.length,solves:n(0),trees:n(1),reads:n(2)};
   return web?{...values,callback:distribution(col(3)),next:distribution(col(4)),sim:distribution(col(5)),rapier:distribution(col(6))}:
    {...values,poseWrites:n(3),cpu:distribution(col(4)),wall:distribution(col(5)),treeMs:distribution(col(6))};
 };
 return {lo,hi,perRun:order.map((name,i)=>at(name,[i])),pooled:[at('A',[0,3]),at('B',[1,2])]};
}
