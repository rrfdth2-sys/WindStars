// Isolated P0-128 experiment. Only an explicit, world-local owner can opt in.
import type R from "@dimforge/rapier3d-compat";

export type Ticket=Readonly<{id:string;generation:number}>;
type Kind="ordinary"|"protected";
type Row={ticket:Ticket;collider:R.Collider;kind:Kind};
type FloorHit={ticket:Ticket;distance:number;normal:R.Vector;supports:boolean};
type SweepHit={ticket:Ticket;distance:number};
type Solid=(c:R.Collider)=>boolean;
const books=new WeakMap<R.World,ContactBook>();
export function activeContacts(w:R.World){return books.get(w);}
const nearM=.001, maxContacts=8;
const xyz=(p:R.Vector)=>Number.isFinite(p.x)&&Number.isFinite(p.y)&&Number.isFinite(p.z);
const byId=(a:Ticket,b:Ticket)=>a.id<b.id?-1:a.id>b.id?1:0;

export class ContactBook {
  private live=new Map<string,Row>();
  private objects=new WeakMap<R.Collider,Row>();
  private generations=new Map<string,number>();
  private stopped=false;
  constructor(private w:R.World,private restore:(why:string)=>void){
    if(books.has(w))throw Error("duplicate contact owner");
    books.set(w,this);
  }
  private valid(c:R.Collider){
    return this.w.colliders.raw.contains(c.handle)&&this.w.colliders.get(c.handle)===c&&c.isValid();
  }
  // The region owner also calls this whenever it independently restores the full scene.
  suspend(){
    if(this.stopped)return;
    this.stopped=true;
    books.delete(this.w);
    this.live.clear();
    this.objects=new WeakMap<R.Collider,Row>();
    this.generations.clear();
  }
  private fail(why:string):undefined {
    if(!this.stopped){
      this.suspend();
      // Called only outside native traversals. Restore must complete or throw.
      this.restore(why);
    }
    return undefined;
  }
  attach(id:string,c:R.Collider,kind:Kind="ordinary"){
    if(this.stopped)return;
    if(!id||!this.valid(c)||this.live.has(id)||this.objects.has(c))return this.fail("identity-conflict");
    const generation=(this.generations.get(id)??0)+1;
    if(!Number.isSafeInteger(generation))return this.fail("generation-limit");
    const ticket=Object.freeze({id,generation}),row={ticket,collider:c,kind};
    this.live.set(id,row);
    this.objects.set(c,row);
    this.generations.set(id,generation);
    return ticket;
  }
  // Explicit tombstone at the owner's batch boundary. No numerical key can rebind a ticket.
  retired(id:string,c:R.Collider){
    if(this.stopped)return;
    const row=this.live.get(id);
    if(!row||row.collider!==c||c.isValid())return this.fail("retirement-conflict");
    this.live.delete(id);
    this.objects.delete(c);
  }
  identify(c:R.Collider){
    if(this.stopped)return;
    const row=this.objects.get(c);
    return row&&this.live.get(row.ticket.id)===row&&this.valid(c)?row.ticket:undefined;
  }
  inspectHandle(h:number){
    if(!this.w.colliders.raw.contains(h))return;
    const c=this.w.colliders.get(h);
    return c?.handle===h?this.identify(c):undefined;
  }
  resolve(t:Ticket){
    if(this.stopped||!t)return;
    const row=this.live.get(t.id);
    // Also rejects a copied or foreign-world ticket with the same (id,generation).
    if(row&&row.ticket===t&&row.ticket.generation===t.generation&&this.valid(row.collider))return row.collider;
  }
  // Only downward unit rays from Physics.swordFloor. Keep the original radius,
  // filter and exclusion. Repeated bounded single-hit calls preserve the local
  // index guard. Never disable colliders, enumerate a world or mutate from a filter.
  floor(ray:R.Ray,max:number,avatar:R.Collider):FloorHit|null|undefined {
    if(this.stopped)return;
    if(!this.valid(avatar)||!xyz(ray.origin)||!Number.isFinite(max)||max<0||
       ray.dir.x!==0||ray.dir.y!==-1||ray.dir.z!==0)return this.fail("invalid-floor");
    const seen=new Set<R.Collider>(),hits:FloorHit[]=[];
    let first=Infinity,forbidden=Infinity,steep=Infinity;
    for(;;){
      const h=this.w.castRayAndGetNormal(ray,Math.min(max,first+nearM),true,undefined,undefined,
        avatar,undefined,seen.size?c=>!seen.has(c):undefined);
      if(!h)break;
      const c=h.collider,ticket=this.identify(c),distance=h.timeOfImpact;
      if(!ticket||!c.isEnabled()||!Number.isFinite(distance)||distance<0||!xyz(h.normal)||
        seen.has(c)||seen.size===maxContacts)return this.fail("uncertain-floor");
      seen.add(c);
      first=Math.min(first,distance);
      const parent=c.parent();
      const fixed=!c.isSensor()&&(!parent||parent.isFixed());
      if(!fixed)forbidden=Math.min(forbidden,distance);
      else if(h.normal.y<=.77)steep=Math.min(steep,distance);
      hits.push({ticket,distance,normal:{x:h.normal.x,y:h.normal.y,z:h.normal.z},supports:fixed&&h.normal.y>.77});
    }
    // No support through a nearer steep face or through/at a moving body or sensor.
    // An equal-distance fixed walkable face can carry the player at an inclined seam.
    // Anchor all tolerances to the actual minimum, never chain pairwise comparisons.
    // Box and mesh casts of an aligned face can round in opposite directions.
    // This tolerance only vetoes ambiguous non-load-bearing surfaces.
    const guard=Math.min(nearM,Math.max(1,Math.abs(ray.origin.y),max)*2**-21);
    const candidates=hits.filter(h=>h.supports&&h.distance<=first+nearM&&h.distance<=steep&&h.distance+guard<forbidden);
    candidates.sort((a,b)=>b.normal.y-a.normal.y||a.distance-b.distance||byId(a.ticket,b.ticket));
    if(candidates.length)return candidates[0];
    if(!hits.length)return null;
    hits.sort((a,b)=>a.distance-b.distance||byId(a.ticket,b.ticket));
    return {...hits[0],supports:false};
  }
  // Apply only to the two existing shell queries. A miss costs one native call.
  // Preserve the earliest reported travel and the caller's own solid predicate.
  // Protected blockers belong to route logic. A mixed/unknown set restores the
  // full scene and repeats the original read, never generating a clear result.
  blocker(read:(allow:Solid)=>{collider:R.Collider;time:number}|null,solid:Solid,travel:number):SweepHit|null|undefined {
    if(this.stopped)return;
    if(!Number.isFinite(travel)||travel<0)return this.fail("invalid-sweep");
    const seen=new Set<R.Collider>();
    let best:SweepHit|null=null;
    for(;;){
      const h=read(seen.size?c=>!seen.has(c)&&solid(c):solid);
      if(!h)break;
      if(!Number.isFinite(h.time)||h.time<0||h.time>1)return this.fail("invalid-impact");
      // Hits well past the earliest contact cannot decide either braking or its owner.
      if(best&&(h.time-best.distance)*travel>nearM)break;
      const c=h.collider,ticket=this.identify(c);
      if(!ticket||!solid(c)||seen.has(c)||seen.size===maxContacts||
         this.objects.get(c)?.kind!=="ordinary")return this.fail("uncertain-obstacle");
      seen.add(c);
      if(!best||h.time<best.distance||(h.time===best.distance&&byId(ticket,best.ticket)<0))
        best={ticket,distance:h.time};
    }
    if(best&&!this.resolve(best.ticket))return this.fail("stale-obstacle");
    return best;
  }
}

export function shellCast(w:R.World,p:R.Vector,q:R.Rotation,d:R.Vector,shape:R.Shape,solid:Solid){
  const cast=(f:Solid)=>w.castShape(p,q,d,shape,.022,1,true,undefined,undefined,undefined,undefined,f);
  const book=activeContacts(w);
  if(book){
    const hit=book.blocker(filter=>{
      const h=cast(filter);
      return h?{collider:h.collider,time:h.time_of_impact}:null;
    },solid,Math.hypot(d.x,d.y,d.z));
    if(hit===null)return null;
    if(hit){
      const collider=book.resolve(hit.ticket);
      if(!collider)throw Error("expired swept contact");
      // Existing caller consumes a transient Collider and a travel fraction synchronously.
      return {collider,time_of_impact:hit.distance};
    }
  }
  return cast(solid);
}
export function shellOverlap(w:R.World,p:R.Vector,q:R.Rotation,shape:R.Shape,solid:Solid){
  const overlap=(f:Solid)=>w.intersectionWithShape(p,q,shape,undefined,undefined,undefined,undefined,f);
  const book=activeContacts(w);
  if(book){
    const hit=book.blocker(filter=>{
      const collider=overlap(filter);
      return collider?{collider,time:0}:null;
    },solid,0);
    if(hit===null)return null;
    if(hit){
      const collider=book.resolve(hit.ticket);
      if(!collider)throw Error("expired overlap");
      return collider;
    }
  }
  return overlap(solid);
}
