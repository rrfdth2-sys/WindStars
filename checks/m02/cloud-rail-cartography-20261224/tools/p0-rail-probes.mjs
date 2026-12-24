// Node 24. Read-only R8 stations -> P0 visual lookup candidates. No game imports or I/O beyond reading the survey and stdout.
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { decode, round } from './geometry.mjs'
import { manifest, auditRoot, compileSource, assemble, dist, sha } from './source.mjs'
const read = name => JSON.parse(readFileSync(new URL('../data/' + name + '.json', import.meta.url)))
const d = read('survey'), geometry = { ...read('surface'), ...read('below') }
assert.equal(d.build.sha256, manifest)
assert.deepEqual([d.nodes.length, d.edges.length, Object.keys(geometry).length, d.transferGranted], [122,104,104,false])
assert.deepEqual([d.gap.rangeM, d.gap.newRailM, d.gap.bufferS], [[0,5.8],0,5.44])
const shaft = d.shafts.find(a => a.id === 'm02.ridge-tide.shaft')
const key = xyz => xyz.map(x => Math.floor(x / 48)).join(',')
const cells = {}
function register(xyz) {
  const id = key(xyz), lo = id.split(',').map(x => 48 * Number(x))
  cells[id] = [lo, lo.map(x => x + 48)]
  return id
}
// A probe stays on one surveyed fixed edge. Never traverse a coincidence, switch, deck or closure.
function track(id) {
  if (id === 'lift') return [[0,...shaft.axis[0]], [shaft.riseM,...shaft.axis[1]]]
  const e = d.edges.find(e => e.id === id)
  assert(e?.kind === 'fixed' && e.line !== 'F' && e.line !== 'Y', 'HOLD ' + id)
  const points = decode(geometry[id])
  for (const [i, node] of [[0,e.u], [-1,e.v]]) {
    const n = d.nodes.find(a => a.id === node)
    assert(points.at(i).every((x,j) => Math.abs(x - [n.sM,...n.xyz][j]) < .000051))
  }
  return points
}
function probe(id, s, v, seconds = 3) {
  const p = track(id), lo = p[0][0], hi = p.at(-1)[0], dir = Math.sign(v) || 1
  assert(s >= lo && s <= hi && Number.isFinite(v) && seconds > 0 && Number.isFinite(seconds))
  const at = u => {
    const i = Math.max(1,p.findIndex(a => a[0] >= u)), a = p[i-1], b = p[i]
    return a.slice(1).map((x,k) => x + (b[k+1]-x) * ((u-a[0])/(b[0]-a[0])))
  }
  const xyz = at(s), current = register(xyz)
  const layer = id === 'lift' ? (s === lo ? 'L-2' : s === hi ? 'L0' : 'L-1') : d.edges.find(e => e.id === id).layer
  function walk(sign) {
    const end = Math.min(hi, Math.max(lo, s + 24 * sign))
    const stations = p.map(a => a[0]).filter(t => (t-s)*sign > 0 && (end-t)*sign > 0).sort((a,b) => sign*(a-b))
    const transitions = []
    let prev = s, last = current
    // Split every chord at all XYZ cell planes. A diagonal can enter two different cells in under a metre.
    for (const t of [...stations,end]) {
      const a = at(prev), b = at(t), cuts = [0,1]
      a.forEach((x,j) => {
        for (let k = Math.floor(Math.min(x,b[j])/48)+1; k*48 < Math.max(x,b[j]); k++)
          cuts.push((k*48-x)/(b[j]-x))
      })
      cuts.sort((a,b) => a-b)
      for (let i = 1; i < cuts.length; i++) {
        if (cuts[i] === cuts[i-1]) continue
        const cell = register(at(prev + (t-prev)*(cuts[i]+cuts[i-1])/2))
        if (cell !== last) transitions.push([cell,round(Math.abs(prev-s+(t-prev)*cuts[i-1]))])
        last = cell
      }
      prev = t
    }
    if (key(at(end)) !== last) transitions.push([register(at(end)),round(Math.abs(end-s))])
    return {end:round(end), transitions}
  }
  const ahead = walk(dir), behind = walk(-dir)
  const next = ahead.transitions.filter(([,m]) => m <= Math.abs(v)*seconds && v !== 0).map(([cell,m]) => [cell,round(m/Math.abs(v))])
  return {id,layer,s:round(s),v,xyz:xyz.map(x => round(x)),current,ahead,behind,next}
}
const rows = [
  probe('R11',190,2), probe('C04',50,1), probe('I02',116,1), probe('I02',116,3.1),
  probe('I02',126,-2.55), probe('B02',6,1.2), probe('P02',12,-1), probe('P02',8,0),
  probe('lift',0,0), probe('lift',22.936,1.2), probe('lift',shaft.riseM,0)
]
const report = {
  r8:manifest, survey:'071ea3a09202d287bf5649ebb00ffb9726763a29', p0Rules:'8b019b5389eec305bc73e06275aa16210ddd1596',
  status:'ADVISORY_ONLY', grant:false, loaded:'NOT RUN', lod:'host only', units:'m, m/s, s', span:48, window:24, horizon:3,
  keys:'XYZ index. Surface lookup uses X/Z/Y. Bounds [min,max) are grid extents only. Check actual batch bounds and host LOD.',
  p0:{surface:'cc0/<variant>/<name>/<ix>/<iz>/<iy>',forge:'m02.forge.visual.<color>.<ix>,<iy>,<iz> (closed, no requests)',
    quality:'Q0..Q3, use actual camera distance to first transform, never the rail sample as camera',
    nearM:[54,78,106,135], decorM:[52,75,100,148], otherM:[158,214,292,395],
    guard:'host radius + decor/other, host frustum and pass guards. No overrides. 24 m physics cells and 10/16 m scatter are separate.'},
  fields:'s is line chainage or lift rise. v signed. transitions [cell,distance]. next [cell,ETA]. Stopped orientation +s.',
  holds:['R11 CLOSED_NO_VEHICLE, geometry probe only','F closed 1040.450733 m','Y excluded, 0–5.8 m NO-GO, buffer 5.44 m','no transfers'],
  hall:{id:'prism',feature:'prism-atrium',layer:'L-1',xyz:[-110,-9.7,-94],source:'world.json mark prism',cell:register([-110,-9.7,-94]),rail:'HOLD',next:[]},
  cells, rows
}
for (const id of ['F01','Y01','Y02','Y03','T03','K01','prism-atrium']) assert.throws(() => track(id), /HOLD/)
assert.deepEqual(rows[3].next.map(a => a[0]), ['2,0,0','2,0,1'])
assert.deepEqual(rows[4].next.map(a => a[0]), ['2,0,0','1,0,0'])
assert.deepEqual(rows[2].next, [])
assert.deepEqual(rows[5].next.map(a => a[0]), ['-3,-1,-4'])
assert.deepEqual(rows.slice(-3).map(r => r.layer), ['L-2','L-1','L0'])
assert.equal(rows[9].next[0][1],2.5)
assert(rows.every(r => !r.v ? !r.next.length : r.next.every(([,t]) => t >= 0 && t <= report.horizon)))
// Optional independent reference for these probes alone. No game boot.
if (process.argv[2] === '--check' && process.argv[3]) {
  const env = auditRoot(process.argv[3]), q = await assemble(env,await compileSource(env))
  assert.equal(sha(env.read('studio/forge/m02-underground-batch.ts')),'446fb042ba4997ddf094b13759fd56f10e0233fe913c90bde3ff49bee1f4f72b')
  assert.equal(sha(env.read('src/world/scenery.ts')),'2561ec312e26c50500a7e597e51a3330d3b98bc771a3937c1c0b5cd6eaa3d3ac')
  const hall = JSON.parse(env.read('src/cartography/world.json')).features.find(a => a.id === report.hall.id)
  assert.deepEqual(hall.points[0],[...report.hall.xyz,report.hall.layer])
  const lanes = {R11:q.closed, C04:q.meadow.line.routes.main, I02:q.tieLane, B02:q.pair.bottom.lane, P02:q.yard.lanes.common.lane}
  const errors = [], crossing = []
  for (const r of rows) {
    const axis = s => [q.pair.g.center[0], q.pair.g.center[1]+s, q.pair.g.center[2]]
    const point = r.id === 'lift' ? axis : s => lanes[r.id].at(s).position
    errors.push(dist(point(r.s),r.xyz))
    assert.equal(key(point(r.s)),r.current)
    for (const side of [r.ahead,r.behind]) {
      const sign = Math.sign(side.end-r.s)
      for (const [cell,m] of side.transitions) {
        const start = r.s+sign*m
        let a = -.01, b = .01
        assert.notEqual(key(point(start+sign*a)),cell)
        assert.equal(key(point(start+sign*b)),cell)
        for(let k=0;k<24;k++) {
          const mid = (a+b)/2
          if (key(point(start+sign*mid)) === cell) b=mid
          else a=mid
        }
        crossing.push(Math.abs((a+b)/2))
      }
    }
  }
  const max = a => round(1000*Math.max(...a))
  console.log({rows:errors.length,maxMm:max(errors),crossings:crossing.length,maxCrossingMm:max(crossing)})
  assert(max(errors)<1 && max(crossing)<10)
}
if (process.argv[2] === '--check') assert.deepEqual(read('p0-rail-probes'),report)
else process.stdout.write(JSON.stringify(report,null,2)+'\n')
