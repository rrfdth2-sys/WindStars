// Fail a detached copy of every comparison field. No access to the game.
import assert from 'node:assert/strict';
import {observe} from './observe.mjs';
const source=String(observe);
function part(start,end){
 const a=source.indexOf(start),b=source.indexOf(end,a+1);
 assert(a>0&&b>a);
 return source.slice(a,b);
}
// Test the exact comparison functions Playwright serializes for the page.
const {difference,compareRows,compareBuffers,fields}=Function('check',
 part('function difference(','let L=null')+
 part("const fields=['order'","const compare=(a,b)")+
 'return {difference,compareRows,compareBuffers,fields};')(assert);
const px={width:8,height:3,b:new Uint8Array(96)};
assert.equal(difference(px,px).pixels,0);
const next={...px,b:px.b.slice()};next.b[8]=1;next.b[9]=3;next.b[95]=255;
assert.deepEqual(difference(px,next),{pixels:2,components:3,peak:255,sum:259,alpha:1,over1:2,bbox:[2,0,7,2]});
assert.throws(()=>difference(px,{...px,width:4}));
const rows=[fields.map(k=>k+1),fields.map(k=>k+2)];
for(let i=0;i<fields.length;i++){
 const x=structuredClone(rows);
 x[1][i]='broken';
 const d=compareRows(rows,x);
 assert.deepEqual(d.examples[0].slice(0,2),[1,[fields[i]]]);
 assert.equal(Object.values(d.mismatch).reduce((a,b)=>a+b),1);
}
assert.equal(compareRows(rows,rows.toReversed()).mismatch.order,2);
assert.equal(compareRows(rows,rows.slice(1)).mismatch.matrices,2);
for(const size of [1,2,3,4,5,7,8,9,129]){
 const a=new Uint8Array(size),b=a.slice();b[size-1]=8;
 assert.deepEqual(compareBuffers([a],[a]),{bytes:size,mismatched:0});
 assert.equal(compareBuffers([a],[b]).mismatched,1);
 assert.equal(compareBuffers([a],[]).mismatched,1);
}
console.log(JSON.stringify({fields,pixel:true,permutation:true,deletion:true,sizeMismatch:true,byteLengths:9}));
