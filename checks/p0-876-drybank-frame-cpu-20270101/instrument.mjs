// Sampling boundaries only. Original application calls stay in sequence.
import assert from 'node:assert/strict'
function insert(s,k,replacement){
 assert(s.indexOf(k)>-1&&s.indexOf(k)===s.lastIndexOf(k),k)
 return s.replace(k,()=>replacement)
}
export function profile(s){
 const start=s.indexOf('function Ca(O){'),end=s.indexOf('requestAnimationFrame(z5)}(await',start)
 assert(start>0&&end>start)
 let t=s.slice(start,end)
 for(const [id,marker,sep] of [
 ['head','v.simBegin()',','],['fixed','v.simEnd()', ';'],['follow','za(nl)',';'],
 ['contact','Z.forEach((Xl,n1)=>','<'],['lights','const h1=Kt(),Ll=','<'],
 ['lod','j(a,h,Ll)',','],['ridge','Y.draw(a,h,Ll,!yl&&!_l&&!E?.busy(),nl)',','],['islands','D.update(a,h,Ll)',','],
 ['avatar','w5()',';'],['fx-ui','E?.draw(n0/a1)','!'],['rail-view','E?.updateUI()',','],
 ['fx','P.fx.draw(yl?0:nl,R,P.anim==="frost")',','],['zone','C.tick(Il,nl)',','],
 ['court','I(Il)',','],['landmarks','S.animate(Il,P.mill>0?nl:0)',','],
 ['sky','A.cavern(Il,R,a)','!'],['cavern','A.cavern(Il,R,a)',','],['falls','T.update(a,R,h,Il)',','],
 ['wake','P.wake.draw(P.time)',','],['optics','M.setImmersion(q.stats.submerged)',','],
 ['school','N.draw(a.position,h)',','],['eco','b(a.position.x,a.position.z,h)',','],
 ['grass','z(a.position.x,a.position.z,h,a.position.y,a.zoom)',','],
 ['ambient','If({dt:nl,hour:Bl','!'],['audio','{const Xl=R.y>=96','<'],
 ['way-hud','im(R.x,R.z,Nl,al,K,H,Sl,A,_.plan)','<'],['radar','im(R.x,R.z,Nl,al,K,H,Sl,A,_.plan)',';'],
 ['hud','v.renderBegin()',','],['mirror','M.reflect(i,a,h>0&&a.position.y>0&&f1(a.position.x,a.position.z)<163)',','],
 ['main','i.render(d,a)',','],['post','v.end(O)',',']]){
  const q='globalThis.__wsLap('+JSON.stringify(id)+')'
  t=insert(t,marker,sep==='<'?q+';'+marker:sep==='!'?q+','+marker:marker+sep+q)
 }
 return s.slice(0,start)+t+s.slice(end)
}
export function observeLists(s){
 for(const [marker,id] of [['   if(scene.matrixWorldAutoUpdate)','enter'],['   if(scene.isScene)scene.onBeforeRender','matrix'],
 ['   this.functions.projectObject','before'],['   this.list.finish()','project'],['   observe.begin(','sort'],
 ['   this.layer=which','shadow'],['   if(scene.isScene)scene.onAfterRender','dispatch'],['   observe.end(','after']])
   s=insert(s,marker,'   globalThis.__wsLap(which+"-'+id+'")\n'+marker)
 return s
}
