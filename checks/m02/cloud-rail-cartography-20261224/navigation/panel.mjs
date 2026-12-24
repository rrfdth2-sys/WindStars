// No side effects at import. Returns a new element; never accepts a game canvas or root.
import {
  activeStops,
  distanceHint,
  dim,
  fitLayer,
  fallbackCamera,
  gesture,
  levels,
  nearest,
  station,
  survey,
  isChartTarget,
} from './model.mjs'
import { paint } from './paint.mjs'
export function createRailPanel(options) {
  if (options?.enabled !== true) return null
  const d = options.document,
    source = options.source,
    cam = source?.camera ?? fallbackCamera
  const clock = options.clock ?? globalThis
  let data = source ? source.sample() : survey(options.chart)
  const state = { layer: 'L0', frame: null, selected: '', engineering: false }
  let pins = [],
    dead = false,
    alarmer,
    sequence = 0,
    equipment = null
  const root = d.createElement('section')
  root.className = 'm02-locator'
  root.setAttribute('aria-label', 'M02 独立铁路图')
  function add(parent, tag, cls = '', value = '') {
    const el = d.createElement(tag)
    if (cls) el.className = cls
    if (value) el.textContent = value
    parent.append(el)
    return el
  }
  function button(parent, id, title, action, cls = '') {
    const b = add(parent, 'button', cls, title)
    b.dataset.action = id
    b.type = 'button'
    b.onclick = () => {
      if (!dead) action()
    }
    return b
  }
  const title = add(root, 'header', 'm02-top')
  const word = add(title, 'div')
  add(word, 'small', '', 'WINDSTARS   /   M02   ·   R8 ON')
  add(word, 'h2', '', '铁路分层图')
  const topBar = add(title, 'div', 'm02-actions')
  const badge = add(topBar, 'span', 'm02-tag')
  button(topBar, 'close', '关闭', dispose)
  const levelsBar = add(root, 'nav', 'm02-levels')
  levelsBar.setAttribute('aria-label', '原地图层级')
  const tabs = levels.map((layer) =>
    button(levelsBar, layer, data.names[layer] + '\n' + layer, () => choose(layer)),
  )
  const layout = add(root, 'div', 'm02-layout')
  const column = add(layout, 'div', 'm02-map')
  const holder = add(column, 'div', 'm02-holder')
  const canvas = add(holder, 'canvas')
  canvas.width = canvas.height = dim * 2
  canvas.tabIndex = 0
  canvas.setAttribute('aria-label', '可拖动、捏合或用方向键与加减号浏览。Home 键恢复全层。')
  const controls = add(column, 'div', 'm02-zoom')
  add(controls, 'span', '', '拖动平移 · 捏合缩放')
  button(controls, 'plus', '＋', () => zoom(1.5)).setAttribute('aria-label', '放大')
  button(controls, 'minus', '−', () => zoom(1 / 1.5)).setAttribute('aria-label', '缩小')
  button(controls, 'fit', '全层', reset)
  const mapKeys = add(column, 'div', 'm02-keys')
  for (const [i, title] of ['银月线', '玉谷联络', '潮汐原井'].entries())
    add(mapKeys, 'span', 'm02-key m02-c' + i, title)
  const worksButton = button(
    mapKeys,
    'works',
    '工程层',
    () => {
      state.engineering = !state.engineering
      if (!state.engineering && !station(data, state.selected)?.marker) clearSelection()
      reset()
      list()
    },
    'm02-toggle',
  )
  const legend = add(column, 'p', 'm02-caption')
  const side = add(layout, 'aside', 'm02-side')
  const details = add(side, 'div', 'm02-card')
  details.setAttribute('aria-live', 'polite')
  const focusTitle = add(details, 'h3')
  const position = add(details, 'p')
  const hint = add(details, 'p', 'm02-distance')
  const bar = add(details, 'div', 'm02-actions')
  const focusBtn = button(bar, 'focus', '定位选站', () => focus(state.selected))
  const clear = button(bar, 'clear', '清除', () => {
    clearSelection()
    list()
    draw()
  })
  const fleet = add(side, 'div', 'm02-actions')
  const filter = add(side, 'label', 'm02-search')
  const refTitle = add(filter, 'span', '', '离线参考点')
  const ref = add(filter, 'select', 'm02-ref')
  ref.setAttribute('aria-label', '离线参考站')
  const opt = add(ref, 'option', '', '不设参考站')
  opt.value = ''
  for (const s of data.stations.filter(isChartTarget)) {
    const o = add(ref, 'option', '', s.title + ' · ' + s.layer)
    o.value = s.code
  }
  ref.onchange = () => draw()
  const chooser = add(side, 'label', 'm02-search m02-equipment')
  add(chooser, 'span', '', '工程定位')
  const picker = add(chooser, 'select', 'm02-pick')
  picker.setAttribute('aria-label', '按层定位工程设施')
  add(picker, 'option', '', '挡架、道岔和升降设备').value = ''
  const kind = { buffer: '挡架', switch: '道岔', lift: '井轴' }
  for (const [i, s] of data.symbols.entries()) {
    add(picker, 'option', '', s.layer + ' · ' + s.title).value = String(i)
  }
  picker.onchange = () => {
    const s = data.symbols[picker.value]
    if (!state.engineering || !s) {
      clearSelection()
      list()
      draw()
      return
    }
    equipment = s
    state.selected = s.node
    query.value = ''
    moveTo(s, s.type === 'lift' ? 7 : 14)
  }
  function clearSelection() {
    equipment = null
    picker.value = ''
    state.selected = ''
  }

  const query = add(side, 'input', 'm02-filter')
  query.type = 'search'
  query.placeholder = '按站名或 S 编号搜索全部层'
  query.setAttribute('aria-label', '按站名或 S 编号搜索全部层')
  query.oninput = () => list()
  const count = add(side, 'p', 'm02-count')
  const rows = add(side, 'div', 'm02-rows')
  add(root, 'footer', '', '仅供定位 · 无传送、进路或换乘授权 · 车场 0–5.8 m 保挡禁接')
  function moveTo(pt, zoom, layer = pt?.layer) {
    if (!pt || !levels.includes(layer)) return
    if (equipment && equipment.layer !== layer) clearSelection()
    state.layer = layer
    state.frame = { ox: pt.x, oz: pt.z, zoom }
    list()
    draw()
  }
  function focus(code) {
    if (equipment?.node === code) {
      moveTo(equipment, equipment.type === 'lift' ? 7 : 14)
      return
    }
    const s = station(data, code)
    if (!s || (!state.engineering && !s.marker)) return
    clearSelection()
    state.selected = s.code
    moveTo(s, s.layer === 'L-2' ? 12 : 5)
  }
  function choose(layer) {
    if (!levels.includes(layer)) return
    if (equipment?.layer && equipment.layer !== layer) clearSelection()
    state.layer = layer
    query.value = ''
    reset()
    list()
  }
  function reset() {
    state.frame = fitLayer(data, state.layer, state.engineering, cam)
    draw()
  }
  function zoom(factor, u = 0, v = 0) {
    state.frame = gesture(state.frame, { u, v, gap: 1 }, { u, v, gap: factor }, cam)
    draw()
  }
  function list() {
    if (dead) return
    chooser.hidden = !state.engineering
    rows.replaceChildren()
    const key = (query.value || '').trim().toLowerCase()
    const entries = key
      ? data.stations.filter(
          (s) => (s.marker || state.engineering) && (s.code + s.title).toLowerCase().includes(key),
        )
      : activeStops(data, state.layer, state.engineering)
    count.textContent = (key ? '全部层匹配' : '本层站位') + ' · ' + entries.length
    for (const s of entries) {
      const b = button(rows, s.code, '', () => focus(s.code), 'm02-row')
      const status = isChartTarget(s) ? s.layer : s.marker ? '停用' : s.kind === 'donor' ? '宿主' : '车场'
      add(b, 'span', 'm02-code', s.code)
      add(b, 'span', '', s.title)
      add(b, 'small', '', status)
      b.setAttribute('aria-pressed', String(s.code === state.selected))
      if (!isChartTarget(s)) b.dataset.readonly = 'true'
    }
    if (!entries.length) add(rows, 'p', '', key ? '没有匹配的已显示站位。' : '本层没有固定铁路站标。')
  }
  function tools() {
    fleet.replaceChildren()
    if (data.player) button(fleet, 'player', '查看所在层', () => moveTo(data.player, 5))
    for (const v of data.vehicles)
      button(fleet, 'car' + v.owner, '定位' + data.owners[v.owner].name + '车', () => moveTo(v, 8))
    button(fleet, 'shaft', '查看井轴', () => moveTo({ x: data.shaft[0], z: data.shaft[1], layer: 'L-1' }, 5))
    if (source) button(fleet, 'refresh', '刷新原图报告', refresh)
    filter.hidden = !!data.player
    refTitle.textContent = '参考站'
  }
  function draw() {
    if (dead) return
    for (const [i, b] of tabs.entries()) b.setAttribute('aria-pressed', String(levels[i] === state.layer))
    worksButton.setAttribute('aria-pressed', String(state.engineering))
    badge.textContent = data.note
    pins = paint(canvas, data, state, cam)
    const s = station(data, state.selected),
      sourceAt = data.player ?? station(data, ref.value)
    focusTitle.textContent = s
      ? s.code + '  ' + s.title + ' · ' + s.layer
      : data.names[state.layer] + ' · ' + state.layer
    position.textContent = s
      ? 'X ' + s.x.toFixed(3) + '   Y ' + s.y.toFixed(3) + '   Z ' + s.z.toFixed(3) + ' m'
      : state.layer === 'L-1'
        ? '原井在升降途中可显示车位。'
        : '点选站标或从目录查看坐标。'
    const prefix =
      sourceAt && isChartTarget(s) ? (data.player ? '相对当前位置' : '相对' + sourceAt.title) + ' · ' : ''
    hint.textContent = prefix + distanceHint(sourceAt, s)
    if (equipment) {
      const t = equipment,
        y = t.heights ? t.heights.map((a) => a.toFixed(3)).join(' 至 ') : t.y.toFixed(3)
      focusTitle.textContent = t.title + ' · ' + t.layer
      position.textContent = 'X ' + t.x.toFixed(3) + '   Y ' + y + '   Z ' + t.z.toFixed(3) + ' m'
      hint.textContent =
        t.type === 'lift'
          ? '井轴上下口高程 · 无换层授权'
          : t.type === 'buffer'
            ? t.node.startsWith('Y-')
              ? '0–5.8 m 封存 · 新轨 0 m · 保留挡架'
              : '实体挡架 · 禁止越端'
            : '道岔原点 · 仅测绘，无操作权限'
    }
    focusBtn.textContent = equipment ? '定位' + kind[equipment.type] : '定位选站'
    focusBtn.disabled = clear.disabled = !s && !equipment
    const stateText = {
      open: '井下岔位无锁定显示，活动段留空。',
      main: '原图显示主位。',
      west: '原图显示西位。',
    }[data.state]
    legend.textContent =
      (state.engineering ? '虚线为工程轴线，紫色方站仅核对。Forge 两端封闭。' : '实线为原图登记区间。') +
      (state.layer === 'L-2' ? stateText : '') +
      (data.route.some((s) => s.layer === state.layer) ? ' 金色实线为宿主选线。' : '') +
      (data.walking.some((s) => s.layer === state.layer) ? ' 金色虚线为原步行提示。' : '')
  }
  const pointers = new Map()
  let start,
    initial,
    drag = false
  const point = (e) => {
    const box = canvas.getBoundingClientRect()
    return {
      u: ((e.clientX - box.left) / box.width - 0.5) * dim,
      v: ((e.clientY - box.top) / box.height - 0.5) * dim,
    }
  }
  function input() {
    const [a, b] = pointers.values()
    return b
      ? { u: (a.u + b.u) / 2, v: (a.v + b.v) / 2, gap: Math.max(4, Math.hypot(a.u - b.u, a.v - b.v)) }
      : { ...a, gap: 0 }
  }
  function rebase() {
    start = input()
    initial = state.frame
  }
  canvas.onpointerdown = (e) => {
    if (dead || e.button !== 0 || pointers.size >= 2) return
    if (!pointers.size) drag = false
    else drag = true
    pointers.set(e.pointerId, point(e))
    canvas.setPointerCapture?.(e.pointerId)
    rebase()
  }
  canvas.onpointermove = (e) => {
    if (dead || !pointers.has(e.pointerId)) return
    pointers.set(e.pointerId, point(e))
    const now = input()
    if (Math.hypot(start.u - now.u, start.v - now.v) > 5) drag = true
    if (drag) {
      state.frame = gesture(initial, start, now, cam)
      draw()
    }
  }
  function release(e, cancel) {
    if (!pointers.has(e.pointerId) || dead) return
    const end = point(e)
    pointers.delete(e.pointerId)
    if (pointers.size) {
      rebase()
      return
    }
    if (cancel || drag || Math.hypot(end.u - start.u, end.v - start.v) > 5) return
    const r = nearest(pins, end.u, end.v, Math.min(30, Math.max(18, (18 * dim) / (canvas.clientWidth || dim))))
    if (r.ambiguous) hint.textContent = '站标相邻，请从目录选择 ' + r.ambiguous.join(' / ')
    else if (r.code) focus(r.code)
  }
  canvas.onpointerup = (e) => release(e, false)
  canvas.onpointercancel = canvas.onlostpointercapture = (e) => release(e, true)
  canvas.onwheel = (e) => {
    e.preventDefault()
    const p = point(e)
    zoom(Math.exp(-Math.max(-180, Math.min(e.deltaY, 180)) * 0.003), p.u, p.v)
  }
  canvas.onkeydown = (e) => {
    const k = e.key
    const move = { ArrowLeft: [45, 0], ArrowRight: [-45, 0], ArrowUp: [0, 45], ArrowDown: [0, -45] }[k]
    if (move) {
      state.frame = gesture(state.frame, { u: 0, v: 0, gap: 0 }, { u: move[0], v: move[1], gap: 0 }, cam)
      draw()
    } else if (k === '+' || k === '=') zoom(1.5)
    else if (k === '-') zoom(1 / 1.5)
    else if (k === 'Home') reset()
    else return
    e.preventDefault()
  }
  function expire() {
    if (!source) return
    if (alarmer !== undefined) clock.clearTimeout(alarmer)
    const ticket = ++sequence
    if (data.live)
      alarmer = clock.setTimeout(() => {
        if (dead || sequence !== ticket) return
        data = source.staticFrame()
        tools()
        draw()
      }, 5000)
  }
  function refresh() {
    if (dead || !source) return
    data = source.sample()
    expire()
    tools()
    draw()
  }
  function dispose() {
    if (dead) return
    dead = true
    if (alarmer !== undefined) clock.clearTimeout(alarmer)
    pointers.clear()
    for (const k of [
      'onpointerdown',
      'onpointermove',
      'onpointerup',
      'onpointercancel',
      'onlostpointercapture',
      'onwheel',
      'onkeydown',
    ])
      canvas[k] = null
    query.oninput = ref.onchange = picker.onchange = null
    observer?.disconnect()
    root.remove()
    options.onClose?.()
  }
  const Observer = options.ResizeObserver ?? d.defaultView?.ResizeObserver
  const observer = Observer ? new Observer(draw) : null
  reset()
  list()
  tools()
  expire()
  observer?.observe(canvas)
  return { element: root, refresh, dispose }
}
