// Native Adventure + Character + Rapier, no changes to owner ticks or input code.
import assert from 'node:assert/strict'
import { writeFileSync, existsSync } from 'node:fs'
import { resolve, join } from 'node:path'
import { pathToFileURL } from 'node:url'
const [src, output] = process.argv.slice(2)
assert(src && output)
const dest = resolve(output),
  root = resolve(src)
process.chdir(root)
const adapter = existsSync('src/animation/c03Grounded.ts')
const { withBrowser } = await import(pathToFileURL(join(root, 'tests/browser.mjs')))
await withBrowser(async (page) => {
  await page.goto('/__blank')
  const result = await page.evaluate(async (candidate) => {
    const { initPhysics, Physics } = await import('/src/physics.ts')
    const { Resources } = await import('/src/assets.ts')
    const { Adventure } = await import('/src/game.ts')
    const { Character } = await import('/src/character.ts')
    const { V } = await import('/src/art.ts')
    const { beats } = await import('/src/animation/beats.ts')
    const help = candidate ? await import('/src/animation/c03Grounded.ts') : null
    await initPhysics()
    const phys = new Physics(),
      file = await new Resources().gltf.loadAsync('/liora.glb')
    const scene = file.scene.clone(false),
      g = new Adventure(scene, phys, {}, () => {}),
      hero = new Character(scene, file, {})
    phys.box(0, 159.5, 0, 60, 1, 90)
    const v = new V(),
      b = hero.bone('blade'),
      p = g.p
    const r = (x) => +x.toFixed(5)
    const world = (name, x = 0, y = 0, z = 0) => hero.bone(name).localToWorld(new V(x, y, z))
    const xyz = (name, y = 0) => world(name, 0, y).sub(p).toArray().map(r)
    const tap = () => {
      g.press('down')
      g.press('up')
    }
    let tick = 0,
      hits = []
    const resolve = g.impact.bind(g)
    g.impact = (...args) => {
      hits.push([tick, g.action])
      return resolve(...args)
    }
    const step = () => {
      tick++
      g.tick(v, false, false, 0)
    }
    // Verify each local arm segment directly. World skin matrices have
    // already passed through Float32 storage at a large world offset.
    const segments = ['fore-1', 'hand-1', 'fore1', 'hand1'].map((name) => hero.bone(name))
    const lengths = segments.map((j) => j.position.length())
    let checks = 0,
      maxLocalDeltaMm = 0
    function draw(dt) {
      hero.root.position.copy(p)
      hero.root.rotation.y = g.yaw
      hero.update(dt, g.time, g.anim, g.motion.speed, phys, !g.air, g.traversalAnim, g.motion, 1)
      hero.root.updateMatrixWorld(true)
      segments.forEach((joint, i) => {
        checks++
        maxLocalDeltaMm = Math.max(maxLocalDeltaMm, 1000 * Math.abs(joint.position.length() - lengths[i]))
      })
      g.fx.traceBlade(b, g.anim, g.motion.age, dt, g.motion.spiral, hero.root.position, g.motion.power)
      if (!hero.root.position.equals(p)) throw Error('player moved by rendering')
    }
    const reset = (animate = true) => {
      g.warp(0, 160, 22, 0)
      for (let i = 0; i < 40; i++) {
        step()
        if (animate) draw(1 / 60)
      }
      tick = 0
      hits = []
    }
    const taps = [0, 23, 48, 75]
    const runs = []
    for (const hz of [60, 30, 20, 15, 10, 120]) {
      reset()
      const frames = [],
        skip = Math.max(1, 60 / hz),
        sub = Math.max(1, hz / 60)
      let maxWrist = 0,
        maxGrip = 0,
        maxSupport = 0,
        maxBend = 0
      for (let i = 0; i < 222; i++) {
        if (taps.includes(i)) tap()
        step()
        if ((i + 1) % skip) continue
        for (let j = 0; j < sub; j++) draw(1 / hz)
        const age = g.motion.age,
          act = g.anim
        if (!act.startsWith('slash')) continue
        const right = world('hand1', 0.002, -0.046, -0.017).distanceTo(world('blade'))
        const left = world('hand-1', -0.002, -0.046, -0.017).distanceTo(world('blade', 0, -0.088, 0))
        const grip = g.motion.draw === 1
        maxGrip = Math.max(maxGrip, grip ? right : 0)
        if (
          grip &&
          ((act === 'slash3' && age > 0.13 && age < 0.34) || (act === 'slash4' && age > 0.17 && age < 0.515))
        )
          maxSupport = Math.max(maxSupport, left)
        maxWrist = Math.max(maxWrist, 2 * Math.acos(Math.min(1, Math.abs(hero.bone('hand1').quaternion.w))))
        maxBend = Math.max(maxBend, -hero.bone('calf1').rotation.x, -hero.bone('calf-1').rotation.x)
        const swing = g.fx.swing
        frames.push({
          tick,
          act,
          age: r(age),
          tip: xyz('blade', 1.085),
          hand: xyz('hand1'),
          pelvis: xyz('pelvis'),
          visible: swing.visible,
          alpha: swing.visible ? r(swing.geometry.attributes.stroke.getZ(0)) : 0,
          draw: r(g.motion.draw),
        })
      }
      const contacts = hits.map(([at, action]) => {
        const arr = frames.filter((x) => x.act === action)
        const contact = arr.find((x) => x.tick >= at)
        return {
          action,
          at,
          sampled: contact.tick,
          tip: contact.tip,
          alpha: contact.alpha,
          firstLight: arr.find((f) => f.visible)?.tick ?? null,
        }
      })
      runs.push({
        hz,
        contacts,
        maxWrist: r(maxWrist),
        maxGripMm: r(1000 * maxGrip),
        maxSupportMm: r(1000 * maxSupport),
        maxBend: r(maxBend),
        idle: !g.motion.draw && !g.queue.length,
        frames: hz === 60 ? frames : undefined,
      })
    }
    const windows = []
    for (let i = 0; i < 3; i++) {
      const eligible = [],
        accepted = []
      const start = taps[i]
      for (let offset = 0; offset <= 18; offset++) {
        reset(false)
        for (let j = 0; j <= start + offset; j++) {
          if (taps.includes(j) && j <= start) tap()
          step()
        }
        const age = g.motion.age
        const key = 'slash' + (i + 1)
        if (g.anim !== key) throw Error('unexpected action ' + g.anim)
        const advice = help?.nextTapWindow(g.anim, age, false)
        for (let j = 0; j < 6; j++) tap()
        if (g.queue.length > 1) throw Error('repeat request was not coalesced')
        if (g.queue.length) eligible.push(offset)
        if (help && help.nextTapWindow(g.anim, age, true).canBuffer) throw Error('pending duplicate proposed')
        // Include the finisher's 26 tick strike delay after its link.
        for (let j = 0; j < 60; j++) step()
        const linked = hits.some((x) => x[1] === 'slash' + (i + 2))
        if (linked) accepted.push(offset)
        if (help && advice.canBuffer !== linked)
          throw Error('hint mismatch ' + key + ' @ ' + offset + ' age ' + age)
        if (hits.length !== i + 1 + Number(linked)) throw Error('unexpected repeated hit')
      }
      if (help && eligible.join() !== accepted.join()) throw Error('queued input expires before link')
      windows.push({
        from: i + 1,
        firstQueuedAgeTick: eligible[0],
        firstLinkedAgeTick: accepted[0],
        lastTestedAgeTick: 18,
        accepted: accepted.length,
        linkAt: beats[i].link,
        buffer: beats[i].buffer,
      })
    }
    if (help && (help.nextTapWindow('slash4', 0.5) || help.nextTapWindow('idle', 0)))
      throw Error('false advisory')
    return { adapter: !!help, runs, windows, boneProbe: { checks, maxLocalDeltaMm } }
  }, adapter)
  writeFileSync(dest, JSON.stringify(result, null, 2) + '\n')
  console.log(result.windows)
  for (const row of result.runs) {
    console.log(
      row.hz,
      'Hz',
      row.contacts.map((c) => c.tip.map((r) => r.toFixed(2)).join('/')).join(' '),
      'wrist',
      row.maxWrist,
      'grips/mm',
      row.maxGripMm,
      row.maxSupportMm,
    )
    assert.deepEqual(
      row.contacts.map((x) => x.at),
      [14, 37, 64, 101],
    )
    assert(
      row.maxGripMm < 0.01 && row.maxSupportMm < 4 && row.maxBend < 2.041 && row.maxWrist < 0.85 && row.idle,
    )
  }
})
