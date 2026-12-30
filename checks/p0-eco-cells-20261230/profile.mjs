// Profile only. No counters or probe transformations are present in the timed A/B/A pass.
import {writeFileSync as write} from "node:fs"
import {createHash} from "node:crypto"
const dir=process.argv[2]
const receipt=JSON.parse(read(join(dir,"receipt.json")))
let entered=0
const probe={name:"eco-section-readings",enforce:"pre",transform(s,id){
 if(!id.endsWith("/src/eco.ts"))return null
 assert.equal(++entered,1)
 assert.equal(createHash("sha256").update(s).digest("hex"),receipt.sourcePins["src/eco.ts"])
 const one=(a,b)=>{assert.equal(s.split(a).length,2,a);s=s.replace(a,b)}
 one("export function undergrowth",`export const readings:any[]=[]
 export function undergrowth`)
 one("    let seed =",`    const rec:any={i,j,picks:0,roots:0,kept:0,blade:0,tones:{},guard:0,height:0,path:0,shape:0,convert:0,vertex:0,shade:0,indices:0,mesh:0}
    const now=()=>performance.now()
    const start=now()
    let seed =`)
 one("      (seed =", "      (++rec.picks,seed =")
 one("      c.push(...t.toArray());",`      const begin=now()
      c.push(...t.toArray());
      rec.shade+=now()-begin`)
 one("      const q = p.length / 3,",`      rec.blade++;rec.tones[tone]=(rec.tones[tone]||0)+1
      const first=now()
      const q = p.length / 3,`)
 one("        col = new T.Color",`        built=now(),
        col = new T.Color`)
 one("      pt(x, y, z, col.clone()",`      const mixed=now()
      pt(x, y, z, col.clone()`)
 one("      indices.push(",`      const written=now()
      indices.push(`)
 one("        q + 3,\n      );",`        q + 3,
      );
      const end=now()
      rec.shape+=built-first;rec.convert+=mixed-built;rec.vertex+=written-mixed;rec.indices+=end-written`)
 one("        y = height(x, z),",`        t0=now(),
        y = height(x, z),
        t1=now(),`)
 one("        d = path(x, z);",`        d = path(x, z);
      const t2=now()
      rec.roots++;rec.height+=t1-t0;rec.path+=t2-t1`)
 one("        continue;\n      if((import.meta.env.DEV",`        {rec.guard+=now()-t2;continue;}
      rec.guard+=now()-t2;rec.kept++
      if((import.meta.env.DEV`)
 one("    let g = new T.BufferGeometry();",`    const tm=now()
    let g = new T.BufferGeometry();`)
 one("    return m;",`    rec.mesh=now()-tm;rec.total=now()-start;rec.endSeed=seed;rec.vertices=w.length;rec.entries=indices.length;rec.mask=!!groups
    readings.push(rec)
    return m;`)
 return {code:s,map:null}
}}
await withHost(null,null,async({mod,waters,T})=>{
 const {undergrowth,readings}=await mod('eco')
 const scene=new T.Scene(),eco=undergrowth(scene)
 if(waters.ports.length)(await mod('cartography/water/bank-roots')).shieldBanks(scene,waters)
 const batches=[]
 for(let pass=0;pass<3;pass++){
   for(const [frame,[x,z]] of receipt.cameraXZ.entries()){
     const n=readings.length,cb=process.threadCpuUsage(),ts=performance.now()
     eco(x,z,2)
     const ms=performance.now()-ts,dt=process.threadCpuUsage(cb)
     const cells=readings.slice(n)
     if(!cells.length)continue
     const sums=Object.fromEntries(Object.keys(cells[0]).filter(k=>typeof cells[0][k]==='number'&&!['i','j','endSeed'].includes(k)).map(k=>[k,cells.reduce((a,r)=>a+r[k],0)]))
     const tones=new Set(cells.flatMap(r=>Object.keys(r.tones)))
     const toneCells=cells.reduce((a,r)=>a+Object.keys(r.tones).length,0)
     console.log(JSON.stringify({pass,frame,ms,sums,tones:tones.size,toneCells}))
     batches.push({pass,frame,ms,cpuUs:dt.user+dt.system,sums,tones:tones.size,toneCells,cells})
   }
 }
 write(join(dir,"profile.json"),JSON.stringify({scope:"Field-only instrumented callback. shade is inside vertex. Probe overhead included. Not an unmodified frame time.",batches})+"\n",{flag:"wx"})
},"field")
