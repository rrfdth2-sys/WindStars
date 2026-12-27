// P0-84 isolated source proposal only. No game imports this file.
// A revision is valid only for the audited scene, before and after one synchronous mirror.
// Return null for an untracked writer, camera turn, topology change or uncertain state.
import type { Mesh, PerspectiveCamera, Scene, WebGLRenderer } from 'three';

type PairRequest = {
  optIn: boolean
  quality: number
  scene: Scene
  sky: Mesh
  camera: PerspectiveCamera
  renderer: Pick<WebGLRenderer, 'getRenderTarget' | 'xr' | 'shadowMap'>
  revision?: () => number | null
  reflect: () => boolean
  renderScreen: () => void
}

type Transaction = { nested: boolean; suppressed: boolean }
const active = new WeakMap<Scene, Transaction>()
function readStamp(read: NonNullable<PairRequest['revision']>): number | null {
  try { return read() } catch { return null }
}

export function renderPair84(p: PairRequest): boolean {
  const { scene, sky, camera, renderer } = p
  const usable = () => (
    p.optIn && p.quality === 1 && !scene.parent && !camera.parent &&
    !scene.overrideMaterial && scene.matrixWorldAutoUpdate &&
    sky.parent === scene && !sky.children.length && sky.matrixAutoUpdate &&
    sky.matrixWorldAutoUpdate && !renderer.xr.enabled &&
    renderer.shadowMap.autoUpdate && renderer.getRenderTarget() === null
  )
  const ordinary = () => { p.renderScreen(); return false }
  const outer = active.get(scene)
  if (outer) {
    outer.nested = true
    const saved = scene.matrixWorldAutoUpdate
    if (outer.suppressed) scene.matrixWorldAutoUpdate = true
    try { p.reflect(); return ordinary() }
    finally { if (outer.suppressed) scene.matrixWorldAutoUpdate = saved }
  }
  if (!usable() || !p.revision) {
    p.reflect()
    return ordinary()
  }
  const owner = { nested: false, suppressed: false }
  active.set(scene, owner)
  try {
    const before = readStamp(p.revision)
    const reflected = p.reflect()
    if (!reflected || before === null || !Number.isSafeInteger(before) || before < 0 ||
        !usable() || scene.matrixWorldNeedsUpdate || !sky.position.equals(camera.position) ||
        readStamp(p.revision) !== before || owner.nested) return ordinary()
    // The restored sky is the only permitted transform change. Leave the camera,
    // projection, LOD, shadow pass, instance uploads and all draw calls to Three.
    sky.updateMatrixWorld(true)
    const auto = scene.matrixWorldAutoUpdate
    owner.suppressed = true
    scene.matrixWorldAutoUpdate = false
    try { p.renderScreen() } finally { scene.matrixWorldAutoUpdate = auto }
    return true
  } finally { active.delete(scene) }
}
