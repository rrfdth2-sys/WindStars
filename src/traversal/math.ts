export interface Vec3 { x: number; y: number; z: number }
export const vec = (x = 0, y = 0, z = 0): Vec3 => ({ x, y, z });
export const add = (a: Vec3, b: Vec3): Vec3 => vec(a.x + b.x, a.y + b.y, a.z + b.z);
export const sub = (a: Vec3, b: Vec3): Vec3 => vec(a.x - b.x, a.y - b.y, a.z - b.z);
export const scale = (a: Vec3, s: number): Vec3 => vec(a.x * s, a.y * s, a.z * s);
export const len = (a: Vec3) => Math.hypot(a.x, a.y, a.z);
export const clamp = (v: number, lo: number, hi: number) => Math.min(hi, Math.max(lo, v));
export const finite = (v: number | undefined, lo = -1, hi = 1) => Number.isFinite(v) ? clamp(v as number, lo, hi) : 0;
/** 与帧率无关的指数趋近系数 */
export const approach = (dt: number, tau: number) => 1 - Math.exp(-dt / Math.max(tau, 1e-4));
/** Y 轴向上，yaw=0 朝 -Z（Three.js 约定） */
export const forwardOf = (yaw: number) => vec(-Math.sin(yaw), 0, -Math.cos(yaw));
export const rightOf = (yaw: number) => vec(Math.cos(yaw), 0, -Math.sin(yaw));

/** Bound untrusted movement inputs before they reach WASM. */
export const safeVec = (v: Vec3 | undefined | null, limit = 100): Vec3 => vec(finite(v?.x,-limit,limit),finite(v?.y,-limit,limit),finite(v?.z,-limit,limit));
