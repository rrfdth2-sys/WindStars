// Optional, explicit adapter for the original APIs. No host import and no auto-registration.
// The caller supplies fresh { manifest, maps: services.map(s => s.map()), player?, guide? }.
// This module owns neither the atlas painter nor a routing or save handle.
import { token, survey, inkSignature, healthyPoint } from './model.mjs'
const finiteXZ = (p) => Array.isArray(p) && p.length === 2 && p.every(Number.isFinite)
const sane = (p) => healthyPoint(p) && Math.max(Math.abs(p.x), Math.abs(p.z)) <= 512
function check(ok) {
  if (!ok) throw Error('invalid snapshot')
}
function frameFor(layer) {
  return { scope: 'world', w: 2048, h: 2048, layer, project: (x, z) => [x, z] }
}
function clear(base, reason = '原图报告无效') {
  return { ...base, note: reason + ' · 已回到静态测绘' }
}
export function originalSource(options) {
  if (options?.enabled !== true) return null
  const { api, read, chart } = options
  const base = survey(chart)
  const { project, unproject, zoomAt, fit, projectRailAtlas, railAtlasStops, waySlice } = api
  check(
    [project, unproject, zoomAt, fit, projectRailAtlas, railAtlasStops, waySlice, read].every(
      (v) => typeof v === 'function',
    ),
  )
  const camera = { project, unproject, zoomAt, fit }
  const verified = new WeakSet()
  function registered(atlas, owner) {
    check(
      atlas?.scope === 'world' &&
        atlas.world === 'windstars' &&
        atlas.units === 'm' &&
        atlas.north === '-Z' &&
        atlas.id === owner.id &&
        atlas.schema === 'windstars.rail.atlas.v1' &&
        Object.hasOwn(owner.signatures, atlas.revision),
    )
    if (!verified.has(atlas)) {
      check(inkSignature(atlas) === owner.signatures[atlas.revision])
      check(
        railAtlasStops(atlas, 'world').every((marker) =>
          base.stations.some(
            (s) =>
              s.marker === marker.id &&
              s.layer === marker.layer &&
              s.title === marker.title &&
              Math.hypot(s.x - marker.x, s.z - marker.z) < 0.00001,
          ),
        ),
      )
      if (
        Object.isFrozen(atlas) &&
        Object.isFrozen(atlas.runs) &&
        Object.isFrozen(atlas.stops) &&
        atlas.stops.every(Object.isFrozen) &&
        atlas.runs.every(
          (r) =>
            Object.isFrozen(r) &&
            Object.isFrozen(r.spans) &&
            r.spans.every(
              (s) => Object.isFrozen(s) && Object.isFrozen(s.samples) && s.samples.every(Object.isFrozen),
            ),
        )
      )
        verified.add(atlas)
    }
  }
  function validLive(d, a, car, i) {
    if (
      !d ||
      d.id !== a.id ||
      d.scope !== 'world' ||
      d.revision !== a.revision ||
      !Array.isArray(d.vehicles) ||
      d.vehicles.length !== 1
    )
      return false
    const v = d.vehicles[0]
    return (
      v?.id === car &&
      Array.isArray(v.position) &&
      v.position.length === 3 &&
      v.position.every(Number.isFinite) &&
      Math.max(Math.abs(v.position[0]), Math.abs(v.position[2])) <= 512 &&
      (i === 2 ? ['L0', 'L-1', 'L-2'].includes(v.layer) : v.layer === 'L0')
    )
  }
  const sample = () => {
    try {
      const snap = read()
      check(snap?.manifest === token && Array.isArray(snap.maps) && snap.maps.length === 3)
      const state = {
        ...base,
        live: true,
        network: [],
        route: [],
        vehicles: [],
        walking: [],
        note: '原图只读帧',
      }
      for (const [i, owner] of base.owners.entries()) {
        const m = snap.maps.find((m) => m?.atlas?.id === owner.id)
        check(m)
        const { atlas: a, dynamic: d } = m
        registered(a, owner)
        if (!validLive(d, a, owner.car, i)) {
          state.network.push(...base.network.filter((n) => n.owner === i))
          state.note = '部分报告缺失 · 隐藏相应车辆和选线'
          continue
        }
        const v = d.vehicles[0]
        if (i === 2) state.state = a.revision.split('.').at(-1)
        // Shaft maps never supply a selected route. For the others use only the
        // host's current report. No route search, dispatch or drawing across gaps.
        const selection =
          i !== 2 &&
          Array.isArray(d.selected) &&
          d.selected.length <= 32 &&
          d.selected.every(
            (p) => p && typeof p.runId === 'string' && Number.isFinite(p.fromM) && Number.isFinite(p.toM),
          )
            ? d.selected
            : []
        const report = { id: d.id, scope: d.scope, revision: d.revision, vehicles: [v], selected: selection }
        for (const layer of i === 2 ? ['L0', 'L-1', 'L-2'] : ['L0']) {
          const projected = projectRailAtlas(a, frameFor(layer), report)
          for (const group of ['network', 'route'])
            for (const stroke of projected[group]) {
              check(stroke.points.length >= 2 && stroke.points.every(finiteXZ))
              if (group === 'route') check(stroke.direction === 1 || stroke.direction === -1)
              state[group].push({ layer, owner: i, points: stroke.points, direction: stroke.direction })
            }
          for (const p of projected.vehicles) {
            check(
              p.id === owner.car &&
                p.id === v.id &&
                p.at[0] === v.position[0] &&
                p.at[1] === v.position[2] &&
                v.layer === layer,
            )
            state.vehicles.push({ owner: i, layer, x: p.at[0], z: p.at[1], heading: p.heading })
          }
        }
      }
      if (sane(snap.player)) {
        const { x, z, layer } = snap.player
        state.player = { x, z, layer }
        const plan = snap.guide?.plan
        if (
          plan?.state === 'walk' &&
          Array.isArray(plan.line) &&
          plan.line.length <= 1024 &&
          plan.line.every(sane)
        ) {
          const part = waySlice(plan.line, layer)
          // The host includes the first crossing endpoint. In this separate
          // rail view omit that point so it cannot read as a transfer.
          const points = part.filter((p) => p.layer === layer).map((p) => [p.x, p.z])
          if (points.length > 1) state.walking = [{ layer, points }]
        }
      }
      state.live = state.vehicles.length > 0 || !!state.player
      return state
    } catch {
      return clear(base)
    }
  }
  return { camera, sample, staticFrame: () => clear(base, '原图报告已过期') }
}
