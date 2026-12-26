// Keep the restrictive checks separate from a completed playthrough or a matching trace.
import {readFileSync as read} from 'node:fs';
const r=JSON.parse(read(new URL('native-parity.json',import.meta.url)));
let issues=0;
for(const [name,q]of Object.entries(r.pairs)){
  if(q.sweepGap<.8){console.error(name,'HOLD',q.sweepGap,'m below 0.80 m sweep clearance');issues++}
  if(q.air){console.error(name,'HOLD',q.air,'ungrounded steps');issues++}
}
if(r.legacy.decision==='HOLD'){console.error('M02 review required for inherited S12 HOLD');issues++}
if(issues)process.exitCode=1;
