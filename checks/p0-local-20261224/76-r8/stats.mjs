// Time columns in the exported series are integer microseconds.
import assert from 'node:assert/strict';
export const sum=x=>x.reduce((a,b)=>a+b,0);
export const fix=x=>{assert(Number.isFinite(x));return +x.toFixed(5)};
export function summary(us){
 assert(us.length&&us.every(x=>Number.isFinite(x)&&x>=0));const a=us.slice().sort((x,y)=>x-y);
 return {mean:fix(sum(a)/a.length/1000),p50:fix(a[Math.ceil(.5*a.length)-1]/1000),p95:fix(a[Math.ceil(.95*a.length)-1]/1000),max:fix(a.at(-1)/1000)};
}
export function nativeStats(s){
 // Columns after tick are A/B reads, A/B trees, then cpu/wall us by order.
 const stats=(arm,indexes)=>{
   const k=arm==='A'?1:2,c=idx=>indexes.flatMap(j=>s.map(row=>row[idx+2*j]));
   const count=idx=>sum(s.map(row=>row[idx]))*indexes.length;
   return {arm,steps:s.length*indexes.length,reads:count(k),trees:count(k+2),cpuMs:summary(c(5)),wallMs:summary(c(6))};
 };
 return {perRun:['A','B','B','A'].map((arm,i)=>stats(arm,[i])),pooled:[stats('A',[0,3]),stats('B',[1,2])]};
}
export function webStats(s){
 const col=i=>s.map(x=>x[i]),steps=sum(col(0)),trees=sum(col(2));
 return {frames:s.length,steps,solves:sum(col(1)),trees,treesPerStep:fix(trees/steps),reads:sum(col(3)),
   frameMs:summary(col(4)),nextRafMs:summary(col(5)),simMs:summary(col(6)),rapierMs:summary(col(7)),renderMs:summary(col(8)),
   elapsedMs:sum(col(5))/1000,simPerStepMs:fix(sum(col(6))/1000/steps)};
}
