import { Vec3, vec, clamp, safeVec, finite } from './math';

export interface WindZone {
  center: Vec3;
  halfExtents: Vec3;
  velocity: Vec3;   // m/s，上升气流给正 y
  falloff: number;  // 边缘过渡宽度 m
}

/** 确定性风场：基础风 + 区域风 + 阵风。同样的位置和时间得到同样的结果。 */
export class WindField {
  constructor(
    public base: Vec3 = vec(),
    public zones: WindZone[] = [],
    public gust = { strength: 0, frequency: 0.25 },
  ) {}

  sample(p: Vec3, time: number): Vec3 {
    time = Number.isFinite(time) ? time : 0;
    p = safeVec(p,100000);
    const w = 2 * Math.PI * finite(this.gust.frequency,0,10) * time;
    const g = 1 + this.gust.strength *
      (0.6 * Math.sin(w + p.x * 0.05) + 0.4 * Math.sin(2.3 * w + p.z * 0.08));
    const out = vec(this.base.x * g, this.base.y * g, this.base.z * g);
    for (const z of this.zones) {
      const inside = Math.min(
        z.halfExtents.x - Math.abs(p.x - z.center.x),
        z.halfExtents.y - Math.abs(p.y - z.center.y),
        z.halfExtents.z - Math.abs(p.z - z.center.z),
      );
      if (inside <= 0) continue;
      const t = z.falloff > 0 ? clamp(inside / z.falloff, 0, 1) : 1;
      const k = t * t * (3 - 2 * t);
      out.x += z.velocity.x * k; out.y += z.velocity.y * k; out.z += z.velocity.z * k;
    }
    return safeVec(out,50);
  }
}
