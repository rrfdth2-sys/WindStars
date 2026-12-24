// Oracle for map audits only. No game entrypoint, browser, Android, writes or real saves.
import { createRequire } from 'node:module'
import { join, resolve } from 'node:path'
import { runInNewContext } from 'node:vm'
import assert from 'node:assert/strict'
import { assemble, auditRoot, compileSource, sha, near } from './source.mjs'

export function nativeSurface(renderer) {
  const nodes = new Map()
  const stub = (tag) => {
    const item = tag === 'canvas' ? renderer.createCanvas(280, 280) : {}
    const attrs = new Map(),
      children = []
    return Object.assign(item, {
      isConnected: true,
      dataset: {},
      style: {},
      hidden: false,
      children,
      tagName: tag.toUpperCase(),
      addEventListener() {},
      removeEventListener() {},
      classList: { add() {}, remove() {}, toggle() {} },
      append(...list) {
        for (const child of list) {
          children.push(child)
          if (child.id) nodes.set(child.id, child)
        }
      },
      setAttribute(k, v) {
        attrs.set(k, v)
      },
      getAttribute(k) {
        return attrs.get(k)
      },
      removeAttribute(k) {
        attrs.delete(k)
      },
      getBoundingClientRect() {
        return { width: 510, height: 510, left: 0, top: 0, x: 0, y: 0 }
      },
      focus() {},
      remove() {
        this.isConnected = false
      },
      contains(a) {
        return children.includes(a)
      },
    })
  }
  const document = {
    body: stub('body'),
    createElement: stub,
    addEventListener() {},
    removeEventListener() {},
    getElementById(k) {
      if (!nodes.has(k)) nodes.set(k, stub(k === 'radar' ? 'canvas' : 'div'))
      return nodes.get(k)
    },
  }
  return { nodes, document }
}

export async function originalMap(env) {
  const req = createRequire(join(env.source, 'package.json'))
  const esbuild = req('esbuild'),
    renderer = req('@napi-rs/canvas')
  const { nodes, document } = nativeSurface(renderer)
  const district = 'field-habitat-v1/districts.json',
    flora = 'flora.json'
  assert.equal(sha(env.read(district)), env.receipt.source.world)
  assert.equal(sha(env.read(flora)), env.receipt.source.surfaceFlora)
  const fixture = env.read(
    'review/source-c03-region-r8-yard-occupancy/tests/m02-ridden-coach-east-return.local.mjs',
  )
  const config = env.read('review/source-c03-region-r8-yard-occupancy/vite.m02-world.config.ts')
  const origin = fixture.match(/const url="([^"]+)";/)[1]
  assert.equal(origin, 'https://appassets.androidplatform.net/index.html')
  assert(config.includes('__WS_PRIVATE_CREEK__:"true"') && config.includes('__WS_PRIVATE_FACADES__:"true"'))
  const modules = [
    'export {atlasData,atlas,closeChart,radar,layerNames,surfaceSurvey,centerItem} from "./src/map"',
    'export {bindM02Maps} from "./src/cartography/m02-atlas-mount"',
    'export {legend} from "./src/cartography/atlas-ink"',
    'export {visibleAtlasItems,indexAtlas} from "./src/cartography/atlas-catalog"',
    'export {waySlice,wayGoals,wayNodes,wayEdges} from "./src/cartography/wayfinding"',
    'export {drawRailAtlas,projectRailAtlas,railAtlasStops} from "./src/cartography/rail-atlas"',
    'export {fit,project,unproject,zoomAt} from "./src/cartography/surface-chart"',
    'export {resolveAtlasTravel} from "./src/cartography/atlas-host"',
    'export {railServicePlan} from "./src/cartography/rail-service-atlas"',
  ]
  const flags = {
    DEV: false,
    PROD: true,
    VITE_WS_M02_DUAL: '1',
    VITE_WS_M02_THROUGH: '1',
    VITE_WS_M02_UNIFIED: '1',
    VITE_WS_M02_WORLD: '1',
    VITE_WS_M02_SHAFT_PIN: env.receipt.source.shaft.pin,
    VITE_WS_U01_G: '1',
    VITE_WS_U01_V2_COPY: '1',
    VITE_WS_U01_REGIONAL: '1',
  }
  const built = await esbuild.build({
    stdin: { contents: modules.join('\n'), resolveDir: env.source, loader: 'ts' },
    write: false,
    platform: 'node',
    target: 'node24',
    absWorkingDir: env.source,
    bundle: true,
    format: 'iife',
    globalName: 'readOnlyHost',
    metafile: true,
    define: {
      __WS_PRIVATE_CREEK__: 'true',
      __WS_PRIVATE_FACADES__: 'true',
      'import.meta.env': JSON.stringify(flags),
    },
    plugins: [
      {
        name: 'pinned-map-inputs',
        setup(build) {
          build.onResolve({ filter: /^\.\/(districts|surface-flora-compiled)\.json$/ }, (args) => {
            if (!args.importer.endsWith('/src/cartography/active.ts')) return
            return { path: join(env.root, args.path === './districts.json' ? district : flora) }
          })
        },
      },
    ],
  })
  for (const file of Object.keys(built.metafile.inputs)) {
    if (file.startsWith('src/')) env.read(file)
    else if (
      !file.split('/').includes('node_modules') &&
      !['<define:import.meta.env>', '<stdin>'].includes(file)
    )
      assert(
        [district, flora].some((p) => resolve(env.source, file) === join(env.root, p)),
        file,
      )
  }
  const fail = () => {
    throw Error('Unexpected network, timer or storage access')
  }
  // The preserved source's native harness uses this URL string as static test data.
  // No navigation or WebView is created. All globals are private to the Node VM.
  const box = {
    Path2D: renderer.Path2D,
    HTMLCanvasElement: renderer.Canvas,
    document,
    location: new URL(origin),
    URL,
    URLSearchParams,
    window: new EventTarget(),
    AbortController,
    AbortSignal,
    console,
    TextEncoder,
    TextDecoder,
    performance,
    queueMicrotask,
    fetch: fail,
    setTimeout: fail,
    localStorage: new Proxy({}, { get: fail, set: fail }),
    sessionStorage: new Proxy({}, { get: fail, set: fail }),
  }
  runInNewContext(built.outputFiles[0].text, box, { timeout: 20000, filename: 'R8-map-memory.js' })
  const map = box.readOnlyHost
  assert(map.surfaceSurvey && map.surfaceSurvey.bounds)
  return { map, nodes, renderer, document }
}

export async function replay(root) {
  const env = auditRoot(root),
    api = await compileSource(env),
    origin = await assemble(env, api)
  const { lake, jade, mine, tie } = origin
  const lakeService = api.composeRailServiceAtlas(lake.index, lake.order)
  const reg = api.railRegistry(await api.emptyRailRegions('world'))
  const intertieIndex = await reg.register(tie.spec, reg.read().fingerprint)
  const guest = intertieIndex.regions[0]
  const shared = api.shareRegisteredBerths(
    guest,
    [...lake.index.regions, ...jade.service.index.regions],
    [lakeService.atlas],
  )
  const carIds = ['m02.north-ring.cart', tie.spec.id + '.cart', 'm02.ridge-tide.loaded']
  const indices = [lake.index, intertieIndex, mine.index]
  const makeMaps = (state = 'open') =>
    [lakeService.atlas, shared.atlas, mine.chart(state)].map((atlas, i) => {
      const index = indices[i]
      const stationId = atlas.stops[i === 2 ? 1 : 0].id.split('/').at(-1)
      const stop = index.regions.flatMap((r) => r.stopAnchors).find((p) => p.id === stationId)
      assert(stop)
      // Fixture positions use real station anchors, never a motion receipt.
      const dynamic = {
        scope: 'world',
        id: atlas.id,
        revision: atlas.revision,
        vehicles: [{ id: carIds[i], layer: stop.layer, position: [...stop.position] }],
        selected: [],
      }
      return { atlas, index, dynamic }
    })
  const registration = api.validateUnifiedRail(makeMaps())
  assert.equal(registration.records, 43)
  assert.equal(registration.berthCount, 11)
  for (const b of shared.ownership.berths) {
    near(b.gapM, 0)
    assert.equal(b.transferGranted, false)
  }
  const native = await originalMap(env)
  return { env, api, origin, lakeService, shared, makeMaps, registration, carIds, ...native }
}
