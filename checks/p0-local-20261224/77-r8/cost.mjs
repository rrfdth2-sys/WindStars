import {readFileSync as read,writeFileSync as write} from 'node:fs';
import {join} from 'node:path';
import assert from 'node:assert/strict';
import {order,distribution} from './stats.mjs';
const [work,to]=process.argv.slice(2);
const fields=['sim','tree','solve','world','rail','game','query','index'];
const data=order.map(n=>JSON.parse(read(join(work,'short'+n,'private.json'))).samples.slice(36,101));
const rows=data.map(s=>{
 assert(s.length===65&&s[0].tick===37&&s.at(-1).tick===101&&s.every(i=>i.solves===1));
 return s.map(x=>fields.map(k=>Math.round(x[k]*1000)));
});
const summary=arr=>Object.fromEntries(fields.map((n,i)=>[n,distribution(arr.map(row=>row[i]))]));
write(join(to,'cost.json'),JSON.stringify({order,perRun:rows.map(summary),A:summary([...rows[0],...rows[3]]),B:summary([...rows[1],...rows[2]])},null,2)+'\n',{flag:'wx'});
