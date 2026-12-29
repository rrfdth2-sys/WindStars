"""Private disposable probe. It leaves every enabled collider in the actual Rapier update."""
def memory_only(d,once):
 k='src/world/sealed-cells.ts'
 r='src/cartography/m02-world-ride.ts'
 s=d[k]
 s=once(s,'type Cell = Bounds', '''// Only the synchronous, empty Tide preflight may use the enabled set.
// No player/controller or driving query can inherit this short-lived tree.
type ReadKind="standing"|"clearance"|"turnout"|"port"|"bearing"|"link";
type TideCheck={ready:()=>boolean;station:(p:R.Vector)=>boolean;close:()=>void;mark:(kind:ReadKind,x:object)=>void;live:()=>boolean};
export function ticket128<T extends object>(w:R.World,kind:ReadKind,x:T){
  tideChecks128.get(w)?.mark(kind,x);
  return x;
}
export const tideChecks128=new WeakMap<R.World,TideCheck>();
type Cell = Bounds''')
 s=once(s,'  function flush() {','''  let testing=false,requested=false,limited=false,limitedBuilds=0,forced=0;
  let token:{kind:ReadKind;x:object}|undefined;
  const byRole={standing:0,clearance:0,turnout:0,port:0,bearing:0,link:0};
  const eligible=()=>armed&&fullTree&&localReady&&!dirty&&retirement&&!state.fallback&&
    state.pinned===2&&state.active===106&&state.changes===0&&w.colliders.raw===raw;
  function closeLimited(){
    token=undefined;testing=requested=false;
    if(limited){forced++;update();}
  }
  function flush() {''')
 s=once(s,'        reach(queryBounds(name,a),"query:"+name);','''        reach(queryBounds(name,a),"query:"+name);
        if(limited){
          const claim=token;token=undefined;
          const occupancy=claim&&(claim.kind==="standing"||claim.kind==="clearance");
          if(!claim||dirty||state.fallback||state.changes!==0||state.active!==106||
             (occupancy?name!=="intersectionWithShape"||claim.x!==a[2]:name!=="castRay"||claim.x!==a[0]))closeLimited();
          else byRole[claim.kind]++;
        }''')
 s=once(s,'    state.controllers++;','''    if(limited)closeLimited();
    state.controllers++;''')
 s=once(s,'    fullTree=false;','''    const partial=requested&&testing&&eligible()&&this===query&&args[0]===w.colliders;
    token=undefined;
    fullTree=false;requested=false;limited=false;
    if(partial){
      limited=true;
      const result=originalUpdate.apply(this,args);
      limitedBuilds++;
      return result;
    }''')
 s=once(s,'    if(retirement){\n      wrapQueries();','''    if(retirement&&useForge55&&import.meta.env.VITE_WS_PRIVATE_P0_TIDE_127K==="1"&&
        import.meta.env.VITE_WS_PRIVATE_P0_OWNED_128F==="1"){
      tideChecks128.set(w,{
        ready:eligible,
        live:()=>limited,
        mark(kind,x){if(limited){if(token){closeLimited();return;}token={kind,x};}},
        station(p){
          // The older direct raw setters may predate installed watchers.
          // Always propagate and publish now. Never infer freshness from the setter log.
          testing=requested=true;
          try{update();}finally{testing=requested=false;}
          const shape=new R.Capsule(.545,.289);
          return !w.intersectionWithShape(p,{x:0,y:0,z:0,w:1},ticket128(w,"standing",shape),undefined,undefined,phys.capsule);
        },
        close:closeLimited
      });
      Object.defineProperty(canvas,"__p0Preflight128",{value:()=>({limitedBuilds,limited,forced,byRole:{...byRole}})});
    }
    if(retirement){
      wrapQueries();''')
 s=once(s,'  // its contact normal. Keep the exact input set and order on EVERY native\n  // refresh. Only the solver runs with distant closed cells suspended.','''  // its contact normal. Preserve the full roster for public reads, controllers
  // and driving. The private, bounded before-lift test uses only occupancy
  // and filtered scalar distances. A cell wake rebuilds before use.''')
 d[k]=s
 t='import {tideChecks128} from "../world/sealed-cells";\n'+d[r]
 t=once(t,'  function waiting(){','  function waiting(station?:(p:R.Vector)=>boolean){')
 t=once(t,'dryDeckBelow(callSite)&&phys.canStand(game.p);','dryDeckBelow(callSite)&&phys.canStand(game.p,false,station);')
 t=once(t,'    if(!waiting())revoke("platform");','''    const check=tideBody&&block!=="lift"&&block!=="upper"?tideChecks128.get(world):undefined;
    try{
    if(!waiting(check?.ready()?check.station:undefined))revoke("platform");''')
 t=once(t,'    o.toast(arrived?"松岭南站 · 潮汐矿车已停稳":"空车已制动 · 请检查站位与线路");','''    o.toast(arrived?"松岭南站 · 潮汐矿车已停稳":"空车已制动 · 请检查站位与线路");
    }finally{check?.close();}''')
 d[r]=t
 p='src/physics.ts'
 d[p]=once(d[p],'  canStand(p: T.Vector3, swimming = false) {','  canStand(p: T.Vector3, swimming = false, occupancy?:(p:R.Vector)=>boolean) {')
 d[p]=once(d[p],'    let free = true;\n    this.world.intersectionsWithShape(','    if(occupancy)return occupancy(new V(p.x,p.y+.92,p.z));\n    let free = true;\n    this.world.intersectionsWithShape(')
 imp='import {ticket128,tideChecks128} from "../world/sealed-cells";\n'
 i='src/cartography/m02-intertie-switch.ts'
 d[i]=imp+once(d[i],'        const hit=world.castRayAndGetNormal(ray,.28,true,undefined,undefined,undefined,undefined,c=>railHeads.has(c)&&valid(c));','''        const selected=(c:R.Collider)=>railHeads.has(c)&&valid(c);
        if(tideChecks128.get(world)?.live()&&!world.castRay(ticket128(world,"link",ray),.28,true,undefined,undefined,undefined,undefined,selected))return false;
        const hit=world.castRayAndGetNormal(ray,.28,true,undefined,undefined,undefined,undefined,selected);''')
 for file,original,kind,expr in [('m02-shaft-entry','world.castRay(new R.Ray(origin,down),.16,true','port','new R.Ray(origin,down)'),
     ('m02-s43-carrier','world.castRay(new R.Ray(p,down),.113,true','turnout','new R.Ray(p,down)'),
     ('m02-loaded-lift-device','world.castRay(new R.Ray(origin,new T.Vector3(0,-1,0)),.24,true','bearing','new R.Ray(origin,new T.Vector3(0,-1,0))')]:
  name='src/cartography/'+file+'.ts'
  d[name]=imp.replace(',tideChecks128','')+once(d[name],original,original.replace(expr,'ticket128(world,"'+kind+'",'+expr+')'))
 name='src/cartography/m02-loaded-lift-device.ts'
 d[name]=once(d[name],'world.intersectionWithShape(start,q,hull,','world.intersectionWithShape(start,q,ticket128(world,"clearance",hull),')
 return 'VITE_WS_PRIVATE_P0_OWNED_128F'
