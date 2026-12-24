// Offline test host for event handlers. No browser, network, storage or game globals.
import assert from 'node:assert/strict'
import { runInNewContext } from 'node:vm'
import { readFileSync } from 'node:fs'

export function harness(renderer = null, size = 510) {
  const ui = { paintCount: 0, reads: 0, focus: null, clock: {}, next: 0, alarms: new Map() }
  const pen = {
    depth: 0,
    labels: [],
    save() {
      this.depth++
    },
    restore() {
      assert.equal(--this.depth, 0)
    },
    measureText(t) {
      return { width: Array.from(t).length * 14 }
    },
    setTransform() {
      this.labels = []
      ui.paintCount++
    },
    fillText(t, x, y) {
      assert([x, y].every(Number.isFinite))
      this.labels.push(t)
    },
  }
  for (const k of [
    'fillRect',
    'strokeRect',
    'beginPath',
    'moveTo',
    'lineTo',
    'closePath',
    'arc',
    'translate',
    'fill',
    'stroke',
    'setLineDash',
    'strokeText',
  ])
    pen[k] = (...args) => {
      for (const a of args) if (typeof a === 'number') assert(Number.isFinite(a), k)
    }
  ui.clock.setTimeout = (fn, ms) => {
    assert.equal(ms, 5000)
    ui.alarms.set(++ui.next, fn)
    return ui.next
  }
  ui.clock.clearTimeout = (n) => ui.alarms.delete(n)
  ui.timeout = () => {
    for (const [n, fn] of [...ui.alarms]) {
      ui.alarms.delete(n)
      fn()
    }
  }
  const walk = (n) => (n ? [n, ...n.children.flatMap(walk)] : [])
  function element(tag) {
    const node = tag === 'canvas' && renderer ? renderer.createCanvas(2 * size, 2 * size) : {}
    const attrs = new Map()
    if (tag === 'canvas' && !renderer) node.getContext = () => pen
    return Object.assign(node, {
      tag,
      clientWidth: size,
      className: '',
      dataset: {},
      children: [],
      hidden: false,
      value: '',
      disabled: false,
      replaceChildren(...kids) {
        this.children = []
        this.append(...kids)
      },
      append(...kids) {
        for (const n of kids) {
          n.parent = this
          this.children.push(n)
        }
      },
      querySelector(selector) {
        return walk(this).find((t) => t.tag === selector)
      },
      setAttribute(k, v) {
        attrs.set(k, v)
      },
      getAttribute(k) {
        return attrs.get(k)
      },
      focus() {
        ui.focus = this
      },
      remove() {
        if (this.parent) this.parent.children = this.parent.children.filter((t) => t !== this)
      },
      getBoundingClientRect() {
        return { left: 18, top: 30, width: size, height: size }
      },
      setPointerCapture(id) {
        this.capture = id
      },
    })
  }
  const root = element('main'),
    front = element('section'),
    start = element('button'),
    slot = element('div')
  front.append(start)
  root.append(front, slot)
  ui.document = {
    createElement: element,
    getElementById(id) {
      if (id === 'data') {
        ui.reads++
        return { textContent: ui.json }
      }
      assert(['viewer', 'front', 'start'].includes(id), id)
      return { front, start, viewer: slot }[id]
    },
  }
  const match = (f, optional = false) => {
    const el = walk(root).find(f)
    if (!optional) assert(el, 'missing element')
    return el
  }
  const action = (id, optional = false) => match((t) => t.dataset.action === id, optional)
  const css = (cls) => match((t) => t.className.split(' ').includes('m02-' + cls))
  const canvas = () => match((t) => t.tag === 'canvas')
  const tap = (id) => {
    const b = action(id)
    assert(!b.disabled, id)
    b.onclick()
  }
  const point = (name, pid, u, v) =>
    canvas()['onpointer' + name]({
      button: 0,
      pointerId: pid,
      clientX: 18 + size * (u / 510 + 0.5),
      clientY: 30 + size * (v / 510 + 0.5),
    })
  const key = (k) => {
    let handled = false
    canvas().onkeydown({
      key: k,
      preventDefault() {
        handled = true
      },
    })
    assert(handled)
  }
  const wheel = (dy, u, v) => {
    let prevented = false
    canvas().onwheel({
      deltaY: dy,
      clientX: 18 + size * (u / 510 + 0.5),
      clientY: 30 + size * (v / 510 + 0.5),
      preventDefault() {
        prevented = true
      },
    })
    assert(prevented)
  }
  const search = (v) => {
    const input = css('filter')
    input.value = v
    input.oninput()
  }
  const select = (id, v) => {
    const item = css(id)
    item.value = v
    item.onchange()
  }
  const reference = (v) => select('ref', v)
  const equipment = (v) => select('pick', v)
  const standalone = () => {
    const file = readFileSync(new URL('../navigation/preview.html', import.meta.url), 'utf8')
    const js = file.match(/<script>([^]*?)<\/script>/)[1]
    ui.json = file.match(/id="data">([^]*?)<\/script>/)[1]
    runInNewContext(js, { document: ui.document }, { timeout: 2000 })
  }
  return Object.assign(ui, {
    pen,
    root,
    start,
    front,
    slot,
    match,
    action,
    tap,
    css,
    canvas,
    point,
    key,
    wheel,
    search,
    reference,
    equipment,
    standalone,
  })
}
