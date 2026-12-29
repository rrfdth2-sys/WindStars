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

// Compiled from immutable, registered collision geometry in one complete owner domain.
// Each 1m cell stores a conservative union of the face bounds for each logical ID.
// This is static adjacency data. It never replaces the original scene's first hit.
type Box=[number,number,number,number,number,number];
type V3=[number,number,number];
type Probe={ray:R.Ray;limit:number}|{shape:R.Shape;p:R.Vector;q:R.Rotation;d?:R.Vector};
type AtlasHooks={complete:()=>boolean;full:(reason:string)=>void;actor:R.Collider};
const pad=.012,zero={x:0,y:0,z:0};
const key=(x:number,y:number,z:number)=>((x+2048)*4096+(y+2048))*4096+z+2048;
const vv=(v:R.Vector):V3=>[v.x,v.y,v.z];
const inside=(v:number)=>Number.isFinite(v)&&v>=-2048&&v<2048;
const intersect=(b:ArrayLike<number>,n:number,r:Box)=>b[n]<=r[3]&&b[n+3]>=r[0]&&b[n+1]<=r[4]&&b[n+4]>=r[1]&&b[n+2]<=r[5]&&b[n+5]>=r[2];
function visit(r:Box,limit:number,fn:(k:number)=>boolean){
  if(!r.every(inside))return false;
  const [x,y,z,X,Y,Z]=r.map(Math.floor);
  if((X-x+1)*(Y-y+1)*(Z-z+1)>limit||x>X||y>Y||z>Z)return false;
  for(let i=x;i<=X;i++)for(let j=y;j<=Y;j++)for(let k=z;k<=Z;k++)if(!fn(key(i,j,k)))return false;
  return true;
}
const around=(p:R.Vector,r:number):Box=>[p.x-r,p.y-r,p.z-r,p.x+r,p.y+r,p.z+r];
function face(a:V3,b:V3,c:V3):Box{
  return [Math.min(a[0],b[0],c[0])-pad,Math.min(a[1],b[1],c[1])-pad,Math.min(a[2],b[2],c[2])-pad,
          Math.max(a[0],b[0],c[0])+pad,Math.max(a[1],b[1],c[1])+pad,Math.max(a[2],b[2],c[2])+pad];
}
function compile(rows:ReadonlyMap<string,Row>,actor:R.Collider){
  const temp=new Map<number,Map<number,Box>>(),names:string[]=[];
  const edges=new Map<string,number[]>();
  const data={faces:0,boxes:0,sharedEdges:0,sharedFaces:0,insertions:0,ids:0,cells:0,links:0,max:0,p50:0,p95:0,packedBytes:0,overflow:0};
  function edge(a:V3,b:V3,id:number){
    const s=a.map(Math.fround).join(','),t=b.map(Math.fround).join(',');
    const k=s<t?s+'/'+t:t+'/'+s,prev=edges.get(k);
    if(prev===undefined)edges.set(k,[id,data.faces]);
    else prev.push(id,data.faces);
  }
  function add(b:Box,id:number){
    return visit(b,4096,k=>{
      if(++data.insertions>400000||temp.size>65536)return false;
      let cell=temp.get(k);
      if(!cell)temp.set(k,cell=new Map());
      const prev=cell.get(id);
      if(prev)for(let j=0;j<3;j++){
        prev[j]=Math.min(prev[j],b[j]);
        prev[j+3]=Math.max(prev[j+3],b[j+3]);
      }else cell.set(id,b.slice() as Box);
      return true;
    });
  }
  for(const [id,row]of rows){
    const c=row.collider;
    if(c===actor)continue;
    if(c.parent()||!c.isEnabled()||!c.isValid())return;
    const index=names.length,p=c.translation(),q=c.rotation();
    // The certified Four batch bakes orientation into the vertex stream.
    if(!xyz(p)||q.x!==0||q.y!==0||q.z!==0||q.w!==1)return;
    names.push(id);
    if(c.shapeType()===6){ // Rapier 0.17.3 TriMesh
      const vertices=c.vertices(),indices=c.indices();
      if(!indices||!indices.length||indices.length%3||vertices.length%3)return;
      const point=(i:number):V3=>[p.x+vertices[3*i],p.y+vertices[3*i+1],p.z+vertices[3*i+2]];
      for(let j=0;j<indices.length;j+=3){
        const a=point(indices[j]),b=point(indices[j+1]),d=point(indices[j+2]);
        if(!add(face(a,b,d),index))return;
        edge(a,b,index);edge(b,d,index);edge(d,a,index);data.faces++;
      }
    }else if(c.shapeType()===1){ // Cuboid
      const h=c.halfExtents();
      if(!xyz(h)||!add([p.x-h.x-pad,p.y-h.y-pad,p.z-h.z-pad,p.x+h.x+pad,p.y+h.y+pad,p.z+h.z+pad],index))return;
      data.boxes++;
    }else return;
  }
  // Record every cross-owner edge's incident (owner,source-face) pairs.
  // The grid is the conservative superset for near seams and face interiors.
  const shared:number[]=[];
  for(const faces of edges.values()){
    let cross=false;
    for(let i=2;i<faces.length;i+=2)if(faces[i]!==faces[0]){cross=true;break;}
    if(!cross)continue;
    data.sharedEdges++;data.sharedFaces+=faces.length/2;
    shared.push(faces.length/2);
    for(const x of faces)shared.push(x);
  }
  const seams=Uint32Array.from(shared);
  const counts=[...temp.values()].map(c=>c.size).sort((a,b)=>a-b);
  if(!counts.length)return;
  data.ids=names.length;data.cells=counts.length;
  data.max=counts.at(-1)!;data.p50=counts[Math.floor(counts.length/2)];data.p95=counts[Math.ceil(counts.length*.95)-1];
  data.links=counts.reduce((x,y)=>x+y,0);data.overflow=counts.filter(n=>n>24).length;
  const ranges=new Map<number,number>(),offsets=new Uint32Array(counts.length+1);
  const members=new Uint32Array(data.links),bounds=new Float64Array(data.links*6);
  let n=0,i=0;
  for(const [k,cell]of temp){
    ranges.set(k,i);offsets[i++]=n;
    for(const [owner,b]of cell){members[n]=owner;bounds.set(b,6*n++);}
  }
  offsets[i]=n;
  data.packedBytes=seams.byteLength+offsets.byteLength+members.byteLength+bounds.byteLength;
  return {names,ranges,offsets,members,bounds,seams,data};
}
type Adjacency=NonNullable<ReturnType<typeof compile>>;

export class ContactBook {
  private table?:Adjacency;
  private hooks?:AtlasHooks;
  readonly counts={rays:0,shells:0,solo:0,competing:0,cells:0,localRay:0,localCast:0,localOverlap:0,peak:0,fallback:""};
  seal(hooks:AtlasHooks){
    if(this.stopped||this.table||this.hooks)throw Error("not a fresh contact owner");
    this.hooks=hooks;
    if(!hooks.complete()||this.w.colliders.raw.len()!==this.live.size||!this.identify(hooks.actor)){
      this.abandon("not-complete");return;
    }
    this.table=compile(this.live,hooks.actor);
    if(!this.table){this.abandon("outside-contract");return;}
    return this.table.data;
  }
  private abandon(reason:string){
    const h=this.hooks;
    this.table=undefined;this.hooks=undefined;
    if(h){
      this.counts.fallback=reason;
      // Outside native traversal. The owner restores everything synchronously
      // and retires the local path. Existing bounded native rules remain.
      h.full(reason);
    }
    return undefined;
  }
  beforeRead(){
    if(this.hooks&&(!this.hooks.complete()||this.w.colliders.raw.len()!==this.live.size))this.abandon("uncertain-coverage");
    return !!this.table;
  }
  private local(hit:R.Collider,p:R.Vector,r:number,allow:Solid,skipActor:boolean){
    const m=this.table!,a=this.hooks!.actor,first=this.identify(hit);
    if(!first||this.live.get(first.id)?.kind!=="ordinary"||!xyz(p)||!Number.isFinite(r)||r<0)return this.abandon("first-or-range");
    // Only the one registered avatar can move in this closed proof. Preserve
    // the empty-car filter and never assume the player is out of its path.
    if(!skipActor&&allow(a)){
      if(!this.valid(a)||a.shapeType()!==2)return this.abandon("dynamic-actor");
      const t=a.translation(),s=a.radius()+a.halfHeight()+r+pad;
      if(!xyz(t)||!Number.isFinite(s)||Math.hypot(t.x-p.x,t.y-p.y,t.z-p.z)<=s)
        return this.abandon("dynamic-coverage");
    }
    const b=around(p,r),found=new Set<number>(),list:Row[]=[];
    let seen=false,work=0;
    const ok=visit(b,256,key=>{
      this.counts.cells++;
      const i=m.ranges.get(key);
      if(i===undefined)return true;
      const end=m.offsets[i+1],lo=m.offsets[i];
      work+=end-lo;
      if(end-lo>24||work>1024)return false;
      for(let k=lo;k<end;k++){
        if(!intersect(m.bounds,6*k,b))continue;
        const id=m.members[k],name=m.names[id];
        if(name===first.id){seen=true;continue;}
        if(found.has(id))continue;
        if(found.size===24)return false;
        found.add(id);
        const row=this.live.get(name);
        if(!row||row.kind!=="ordinary"||!this.resolve(row.ticket))return false;
        if(allow(row.collider))list.push(row);
      }
      return true;
    });
    if(!ok||!seen)return this.abandon("unbounded-or-protected-neighbour");
    this.counts.peak=Math.max(this.counts.peak,list.length);
    if(list.length)this.counts.competing++;else this.counts.solo++;
    return list;
  }
  private localFloor(ray:R.Ray,max:number,avatar:R.Collider):FloorHit|null|undefined {
    if(this.hooks!.actor!==avatar||max>12||!vv(ray.origin).every(inside)||!inside(ray.origin.y-max))
      return this.abandon("floor-domain");
    this.counts.rays++;
    const h=this.w.castRayAndGetNormal(ray,max,true,undefined,undefined,avatar);
    if(!h)return null;
    if(!this.table||!xyz(h.normal)||!(h.timeOfImpact>=0&&h.timeOfImpact<=max))return this.abandon("invalid-distance");
    const list=this.local(h.collider,ray.pointAt(h.timeOfImpact),0,c=>c!==avatar,true);
    if(!list)return;
    const first=this.identify(h.collider)!;
    if(!list.length&&!h.collider.isSensor()){
      return {ticket:first,normal:h.normal,distance:h.timeOfImpact,supports:h.normal.y>.77};
    }
    const hits:FloorHit[]=[];
    let earliest=Infinity,steep=Infinity,forbidden=Infinity;
    const accept=(ticket:Ticket,c:R.Collider,t:number,normal:R.Vector)=>{
      if(!Number.isFinite(t)||t<0||!xyz(normal)||hits.length===maxContacts)return false;
      const fixed=!c.isSensor();
      if(!fixed)forbidden=Math.min(forbidden,t);
      else if(normal.y<=.77)steep=Math.min(steep,t);
      earliest=Math.min(earliest,t);
      hits.push({ticket,distance:t,normal,supports:fixed&&normal.y>.77});
      return true;
    };
    if(!accept(first,h.collider,h.timeOfImpact,h.normal))return this.abandon("initial-normal");
    for(const row of list){
      this.counts.localRay++;
      const q=row.collider.castRayAndGetNormal(ray,Math.min(max,h.timeOfImpact+nearM),true);
      if(q&&!accept(row.ticket,row.collider,q.timeOfImpact,q.normal))return this.abandon("local-floor-limit");
    }
    return this.choose(ray,max,hits,earliest,steep,forbidden);
  }
  private localBlocker(read:(allow:Solid)=>{collider:R.Collider;time:number}|null,solid:Solid,travel:number,probe:Probe){
    let radius=0;
    if("ray" in probe){
      const {ray,limit}=probe;
      if(!xyz(ray.dir)||!vv(ray.origin).every(inside)||Math.abs(Math.hypot(...vv(ray.dir))-1)>1e-5||
        !Number.isFinite(limit)||limit<0||limit>1||!vv(ray.pointAt(limit)).every(inside))return this.abandon("ray-domain");
      this.counts.rays++;
    }else{
      const {p,q,d,shape}=probe;
      if(!vv(p).every(inside)||shape.type!==1||!xyz(q)||!Number.isFinite(q.w)||
        Math.abs(Math.hypot(q.x,q.y,q.z,q.w)-1)>1e-5||travel>.27||(d&&!xyz(d)))
        return this.abandon("shell-domain");
      const h=(shape as R.Cuboid).halfExtents;
      if(!xyz(h)||Math.min(...vv(h))<=0)return this.abandon("unknown-shell");
      // A rotated body can touch two different points at the same time. Use
      // the circumscribed body at the earliest TOI, not a point witness.
      radius=Math.hypot(h.x,h.y,h.z)+(d ? .022 : 0)+nearM;
      if(radius>2.75||!around(p,radius+travel).every(inside))return this.abandon("wide-shell");
      this.counts.shells++;
    }
    const h=read(solid);
    if(!h)return null;
    if(!this.table||!Number.isFinite(h.time)||h.time<0||h.time>1)return this.abandon("impact-range");
    const p="ray"in probe?probe.ray.pointAt(h.time):{
      x:probe.p.x+(probe.d?.x??0)*h.time,y:probe.p.y+(probe.d?.y??0)*h.time,z:probe.p.z+(probe.d?.z??0)*h.time};
    const list=this.local(h.collider,p,radius,solid,false);
    if(!list)return;
    let best={ticket:this.identify(h.collider)!,distance:h.time},n=1;
    for(const {collider:c,ticket}of list){
      let t:number|undefined;
      if("ray"in probe){
        this.counts.localRay++;
        t=c.castRayAndGetNormal(probe.ray,probe.limit,true)?.timeOfImpact;
      }else if(probe.d){
        this.counts.localCast++;
        t=c.castShape(zero,probe.shape,probe.p,probe.q,probe.d,.022,1,true)?.time_of_impact;
      }else{
        this.counts.localOverlap++;
        if(c.intersectsShape(probe.shape,probe.p,probe.q))t=0;
      }
      if(t===undefined)continue;
      if(!Number.isFinite(t)||t<0||t>1||++n>maxContacts)return this.abandon("local-impact-limit");
      if(t<best.distance||(t===best.distance&&byId(ticket,best.ticket)<0))best={ticket,distance:t};
    }
    return best;
  }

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
    this.stopped=true;this.table=undefined;this.hooks=undefined;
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
    if(this.beforeRead()){
      const local=this.localFloor(ray,max,avatar);
      if(local!==undefined)return local;
    }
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
    return this.choose(ray,max,hits,first,steep,forbidden);
  }
  private choose(ray:R.Ray,max:number,hits:FloorHit[],first:number,steep:number,forbidden:number){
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
  blocker(read:(allow:Solid)=>{collider:R.Collider;time:number}|null,solid:Solid,travel:number,probe?:Probe):SweepHit|null|undefined {
    if(this.stopped)return;
    if(!Number.isFinite(travel)||travel<0)return this.fail("invalid-sweep");
    if(this.beforeRead()){
      if(!probe)this.abandon("unknown-probe");
      else{
        const local=this.localBlocker(read,solid,travel,probe);
        if(local!==undefined)return local;
      }
    }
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
    },solid,Math.hypot(d.x,d.y,d.z),{p,q,d,shape});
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
    },solid,0,{p,q,shape});
    if(hit===null)return null;
    if(hit){
      const collider=book.resolve(hit.ticket);
      if(!collider)throw Error("expired overlap");
      return collider;
    }
  }
  return overlap(solid);
}
