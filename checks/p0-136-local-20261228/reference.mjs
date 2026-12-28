// One startup-only capture. No turn, movement, pixel readback or timing.
import assert from 'node:assert/strict';
export async function run({page,save}){
  const info=await page.evaluate(()=>{
    const w=window.__probe136;
    return w.inventory136();
  });
  save('inventory',info);
  assert.equal(info.cells.length,42);
  assert(info.cells.every(x=>!x.index));
  const hashes=await page.evaluate(()=>window.__probe136.hash136());
  assert(hashes.length===42&&hashes.every(x=>x.bound&&x.position&&x.normal&&x.color));
  save('hashes',hashes);
}
