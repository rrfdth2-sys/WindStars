// Mark the original statements once, in-place. No values are patched in physics, UI or animation.
export const names='enter fixed region root physDraw view restore hero skill trace railDraw railUI effects zone scene navHUD actionsHUD rendering stats'.split(' ')
export const subset='root physDraw restore hero railDraw railUI zone'.split(' ')
export function insert(s,one){
 s=one(s,'function ki(V){','function ki(V){globalThis.timerMark(0);')
 s=one(s,'w.simBegin(),a.info.reset()','globalThis.timerMark(1),w.simBegin(),a.info.reset()')
 s=one(s,'w.simEnd();let e1','w.simEnd();globalThis.timerMark(2);let e1')
 function before(n,key){s=one(s,key,'globalThis.timerMark('+n+'),'+key)}
 before(3,'O.root.position.lerpVectors(P.prev,F,a8/m1)')
 before(4,'k.draw(a8/m1)')
 before(5,'vi(ol);')
 before(6,'E?.restoreHero()')
 before(7,'O.update(_l?0:ol')
 before(8,'a3();const L1')
 before(9,'P.fx.traceBlade(')
 before(10,'E?.draw(a8/m1)')
 before(11,'E?.updateUI()')
 before(12,'P.fx.draw(')
 before(13,'C.tick(Al,ol)')
 before(14,'I(Al),S.animate')
 s=one(s,'{const Gl=F.y>=96','globalThis.timerMark(15);{const Gl=F.y>=96')
 before(16,'Ml("bar").style')
 before(17,'w.renderBegin()')
 before(18,'w.end(V)')
 s=one(s,'requestAnimationFrame(h3)}(await','globalThis.timerMark(19);requestAnimationFrame(h3)}(await')
 return s
}
