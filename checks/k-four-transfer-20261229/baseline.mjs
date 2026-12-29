// Read the actual geometry of the original HUD. Never activate diagnostics.
import assert from 'node:assert/strict'
export default async function baseline(a,[label]){
 const {seen,mark,point}=a
 assert(seen().doc===2&&seen().active&&!seen().dialog)
 const run=await point('#ws-full-perf-run',false)
 const copy=await point('#ws-full-perf-copy[hidden]',false)
 let toast=null
 if(label==='arrival'){
  const sel='#toast:has-text("松岭南站")'
  // The original toast is intentionally pointer-transparent. point() records
  // its hit test first, then rejects a non-interactive target.
  try{await point(sel,false)}
  catch(e){
   const prefix='target '+sel+' '
   if(e.message.startsWith(prefix))toast=JSON.parse(e.message.slice(prefix.length))
   else{mark('toast-missed',{label});return}
  }
 }
 mark('baseline',{label,run,copy,toast})
}
