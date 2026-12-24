// Read-only adapter for the pinned R8 review source. No build, game boot or renderer.
import assert from 'node:assert/strict'
import { createHash } from 'node:crypto'
import { lstatSync, readFileSync, readdirSync } from 'node:fs'
import { createRequire, registerHooks } from 'node:module'
import { join, resolve } from 'node:path'
import { pathToFileURL } from 'node:url'

export const manifest = '72eaf861ab7037f0e7b4f7d47fc77b2d1f3f3343cebc7b6fa0c3bdb29be5e98d'
export const sha = (bytes) => createHash('sha256').update(bytes).digest('hex')
export const dist = (a, b) => Math.hypot(...a.map((x, i) => x - b[i]))
export const dot = (a, b) => a.reduce((v, x, i) => v + x * b[i], 0)
export function near(a, b, eps = 1e-7) {
  assert(Number.isFinite(a) && Number.isFinite(b) && Math.abs(a - b) < eps, a + ' vs ' + b)
}

export function auditRoot(path) {
  assert(path, 'Pass the preserved recovery directory (read only)')
  const root = resolve(path),
    source = join(root, 'review/source-c03-region-r8-yard-occupancy')
  const build = 'c03-composite-r8-on',
    web = join(root, build)
  const pins = {}
  function read(name) {
    const rel =
      name.startsWith('src/') ||
      name.startsWith('studio/') ||
      name.startsWith('tools/') ||
      name === 'package-lock.json'
    const data = readFileSync(join(rel ? source : root, name))
    pins[(rel ? 'review/' : '') + name] = sha(data)
    return data.toString('utf8')
  }
  const json = (name) => JSON.parse(read(name))
  const example = (name) => json('studio/examples/m02/' + name + '.json')
  const receipt = json(build + '.receipt.json'),
    exact = receipt.result
  // Same byte inventory as tools/m02-world-preview.mjs, no asset copies.
  const inventory = readdirSync(web, { recursive: true })
    .sort()
    .flatMap((name) => {
      const path = join(web, name),
        stat = lstatSync(path)
      assert(!stat.isSymbolicLink(), name)
      return stat.isFile() ? [{ name, bytes: stat.size, sha256: sha(readFileSync(path)) }] : []
    })
  assert.equal(sha(JSON.stringify(inventory)), manifest)
  assert.deepEqual(exact, { files: 95, bytes: 27962788, sha256: manifest })
  const check = (name, pin) => assert.equal(sha(read(name)), pin, name)
  const samples = 'studio/examples/m02/'
  const q = receipt.source
  for (const [key, name] of [
    ['originalRoute', 'creekwind-south.route'],
    ['route', 'village-south-extension.route'],
    ['jadeRoute', 'jade-south.route'],
  ])
    check(samples + name + '.json', q[key])
  for (const sample of q.regional)
    for (const [key, part] of [
      ['route', 'route'],
      ['geometry', 'geometry'],
      ['alignment', 'alignment'],
      ['works', 'earthwork'],
    ]) {
      if (sample[key]) check(samples + sample.name + '.' + part + '.json', sample[key])
    }
  check(samples + 'meadow-jade-lift.geometry.json', q.manualLoadedLift.geometry)
  check(build + '/v01f/return-closed.json', q.closedReturn.sha256)
  check(build + '/v01f/ridge-tide-site.json', q.shaft.pin)
  const shaft = json('c03-composite-r8-shaft/receipt.json'),
    seat = json('c03-composite-r8-seated-reload/receipt.json')
  assert.equal(shaft.source.sha256, manifest)
  assert.equal(seat.assetManifest, manifest)
  assert(shaft.status.startsWith('PASS_COMPOSITE_R8') && !shaft.faults.length)
  assert(
    seat.status === 'PASS_COMPOSITE_REAL_SEATED_RELOAD_YARD' &&
      !seat.errors.length &&
      !seat.networkFailures.length,
  )
  assert(
    seat.records.every(
      (row) =>
        row.caps.owners === 3 &&
        row.caps.endBuffers === 2 &&
        row.caps.routable === false &&
        row.yard.routeGrant === false,
    ),
  )
  assert.equal(shaft.summary.movingWithPin, 0)
  assert.equal(shaft.summary.forgeCaps, 2)
  for (const n of [
    'm02-shaft-entry',
    'm02-unified-yard.local',
    'm02-dual-entry',
    'm02-jade-mirror-entry',
    'm02-forge-co-install-recovery.local',
    'm02-transfer-native-fixture',
    'm02-s43-install',
    'm02-loaded-field-preview',
    'm02-intertie-switch',
    'm02-return-unified-closed',
    'm02-s43-carrier',
    'm02-shaft-turnout',
    'm02-world-ride',
    'm02-silver-foothills-entry',
  ])
    read('src/cartography/' + n + '.ts')
  read('package-lock.json')
  return { root, source, pins, read, json, example, receipt, shaft, seat, build }
}

// Extract ONLY the two production adapters and their pure dependencies.
// Avoid executing module-level terrain, DOM, storage, and physics initializers.
function pureAdapter(env, name, binding, constants = []) {
  const src = env.read('src/cartography/' + name + '.ts'),
    ts = createRequire(join(env.source, 'package.json'))('typescript')
  const sf = ts.createSourceFile(name + '.ts', src, ts.ScriptTarget.Latest, true)
  const body = sf.statements.filter(
    (x) =>
      (ts.isFunctionDeclaration(x) && x.name?.text === binding) ||
      (ts.isVariableStatement(x) &&
        x.declarationList.declarations.some((d) => constants.includes(d.name.getText(sf)))),
  )
  assert.equal(body.length, 1 + constants.length)
  return body.map((x) => x.getText(sf)).join('\n')
}

export async function compileSource(env, extra = '') {
  const req = createRequire(join(env.source, 'package.json'))
  const api = req('esbuild')
  const code = [
    'export {compileFixedRailLane} from "./src/cartography/rail-line"',
    'export {railFrame,railSteels,railHeadTopM} from "./src/cartography/rail-volume"',
    'export {railRegistry,emptyRailRegions} from "./src/cartography/rail-region"',
    'export {compileM02ThroughService} from "./src/cartography/m02-through-service"',
    'export {registerShaftCorridor} from "./src/cartography/m02-shaft-register"',
    'export {shareRegisteredBerths, composeRailServiceAtlas} from "./src/cartography/rail-service-atlas"',
    'export {compileRailAtlas, projectRailAtlas, drawRailAtlas, railAtlasStops} from "./src/cartography/rail-atlas"',
    'export {fit, project, unproject} from "./src/cartography/surface-chart"',
    'export {validateUnifiedRail} from "./src/cartography/m02-unified-contract"',
    'export {compileMeasuredReturnCircuit} from "./src/cartography/m02-return-circuit-shape"',
    'export {buildShaftLeads} from "./studio/forge/m02-shaft-leads"',
    'export {buildTransferSite} from "./studio/forge/m02-transfer-site"',
    'export {compileUndergroundChain} from "./studio/forge/m02-underground-batch"',
    'export {compileIntertieAlignment} from "./studio/forge/m02-intertie-alignment"',
    'export {compileIntertie} from "./studio/forge/m02-intertie"',
    'import {surveyRailRegion} from "./src/cartography/rail-region";export {surveyRailRegion}',
    'import {compileM02ThroughService} from "./src/cartography/m02-through-service"',
    'import candidate from "./studio/examples/m02/jade-west-return.geometry.json"',
    'import oldRaw from "./studio/examples/m02/jade-south.route.json"',
    'import raw from "./studio/examples/m02/creekwind-south.route.json"',
    'import construction from "./studio/examples/m02/creekwind-south.earthwork.json"',
    pureAdapter(env, 'm02-jade-west-return-entry', 'compileJadeReturn', ['pin']),
    pureAdapter(env, 'm02-world-entry', 'firstWorldRailInput'),
    extra,
  ].join('\n')
  const compiled = api.buildSync({
    stdin: { contents: code, loader: 'ts', resolveDir: env.source },
    write: false,
    bundle: true,
    format: 'esm',
    mainFields: ['module', 'main'],
    external: ['three'],
    platform: 'node',
    target: 'node24',
    absWorkingDir: env.source,
    metafile: true,
    define: { 'import.meta.env': '{}' },
  })
  for (const file of Object.keys(compiled.metafile.inputs))
    if (file.startsWith('src/') || file.startsWith('studio/')) env.read(file)
  // Virtual module from the pinned source. Output stays in memory.
  const url = pathToFileURL(join(env.source, '__read_only_survey_' + sha(code) + '.mjs')).href
  const hooks = registerHooks({
    resolve(request, context, next) {
      return request === url ? { url, shortCircuit: true } : next(request, context)
    },
    load(file, context, next) {
      return file === url
        ? { format: 'module', source: compiled.outputFiles[0].text, shortCircuit: true }
        : next(file, context)
    },
  })
  try {
    return await import(url)
  } finally {
    hooks.deregister()
  }
}

export async function assemble(env, api) {
  const { example: ex, seat, shaft } = env,
    map = (n) => ex(n + '.route').map
  const lane = (edges, g = 0.16, r = 6, bank = 9.8) => api.compileFixedRailLane('main', edges, g, r, 0, bank)
  const lakeSpec = ['mirror-lake', 'north-ring', 'silver-foothills'].map(map)
  const lake = await api.compileM02ThroughService(lakeSpec, lakeSpec.map((x) => x.id).reverse())
  const jade = await api.compileJadeReturn()
  const meadow = await api.compileM02ThroughService([
    api.firstWorldRailInput().spec,
    map('village-south-extension'),
  ])
  const tide = map('tide-ledge'),
    ridge = map('silver-ridge')
  const pair = api.buildShaftLeads(tide.runs[0], ridge.runs[0], ex('ridge-tide-link.recipe'))
  const mine = await api.registerShaftCorridor({
    pair,
    tide,
    upland: [ridge, ex('ridge-west.candidate').map, ex('ridge-link.candidate').map],
  })
  const donor = ex('ridge-tide-link.candidate').map.runs[1]
  assert.deepEqual(donor.edges, pair.surface.run.edges)
  const yardRecipe = ex('ridge-transfer.candidate')
  const topology = env
    .read('src/cartography/m02-unified-yard.local.ts')
    .match(/const topology="([0-9a-f]{64})"/)[1]
  const yard = api.buildTransferSite(yardRecipe, donor, topology)
  const ring = env.json(env.build + '/v01f/return-closed.json')
  const sections = ring.sections.map((s) => ({ owner: s.id, run: { edges: s.edges } }))
  assert.equal(ring.routeGrant, false)
  assert.equal(ring.physicalCaps.length, 22)
  assert.equal(sections.length, 30)
  const closed = lane(sections.flatMap((q) => q.run.edges))
  near(closed.lengthM, ring.geoLengthM)
  const plan = ex('jade-mirror-intertie.candidate')
  const tie = api.compileIntertieAlignment(plan, lakeSpec[0], jade.extension, sections, plan.end.sectionId)
  const guest = await api.surveyRailRegion(tie.spec, 'world')
  assert.equal(guest.fingerprint, '350006c2ccf52e8cda2016ddd7a9a9149b205560fdeed1d25d53aebade3212c2')
  const tieLane = api.compileIntertie(plan, tie.stock, tie.throat).lane
  const lift = ex('meadow-jade-lift.geometry'),
    s43 = ex('creekwind-return-foothill-s43.candidate')
  const west = lane([{ id: 'm02.return.course.actual-s43', points: s43.candidate.controls }])
  const forge = api.compileUndergroundChain(
    'm02.forge.recovered.closed-survey',
    ['bluedepth-west-trunk', 'bluedepth-northwest-arc'].map((n) => ex(n + '.candidate')),
  )
  const forgeLane = forge.line.routes.main
  near(forgeLane.lengthM, seat.records[0].caps.metres)
  assert.equal(forge.regions.length, seat.records[0].caps.regions)
  near(pair.g.high.position[1] - pair.g.low.position[1], shaft.summary.riseM)
  return {
    lane,
    lake,
    meadow,
    jade,
    tide,
    pair,
    mine,
    yard,
    yardRecipe,
    ring,
    sections,
    closed,
    plan,
    tie,
    tieLane,
    guest,
    lift,
    s43,
    west,
    forge,
    forgeLane,
  }
}
