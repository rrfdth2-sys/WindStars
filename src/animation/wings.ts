// C01_Animation WingRig, standalone math subset from core/math.
const damp = (rate: number, dt: number) => 1 - Math.exp(-rate * dt);
const lerp = (a: number, b: number, t: number) => a + (b - a) * t;

export type WingMode = "folded" | "glide" | "flap" | "hover" | "brake";

interface WingPose {
  fold: number;
  amp: number;
  hz: number;
  sweep: number;
}
const POSES: Record<WingMode, WingPose> = {
  folded: { fold: 1, amp: 0, hz: 0, sweep: 0 },
  glide: { fold: 0, amp: 0.04, hz: 0.6, sweep: 0.1 },
  flap: { fold: 0, amp: 0.65, hz: 1.8, sweep: 0 },
  hover: { fold: 0.05, amp: 0.8, hz: 2.4, sweep: -0.15 },
  brake: { fold: 0, amp: 0.2, hz: 2.0, sweep: -0.45 },
};

export interface JointAngles {
  flap: number;
  fold: number;
  sweep: number;
}

/** 程序化翅膀（左右镜像由适配层处理轴向）。膜面抖动建议放到顶点着色器。 */
export class WingRig {
  private cur: WingPose = { ...POSES.folded };
  private phase = 0;
  constructor(
    private readonly joints = 3,
    private readonly maxFold = 1.9,
  ) {}

  update(
    mode: WingMode,
    airSpeed: number,
    dt: number,
    climb = 0,
    acceleration = 0,
  ): JointAngles[] {
    const goal = { ...POSES[mode] };
    const dive = Math.min(1, Math.max(0, -climb / 14));
    if (mode === "flap" || mode === "hover") {
      const load = Math.min(1, Math.max(0, climb / 12 + acceleration / 55));
      goal.hz += 0.54 * load - 0.72 * dive;
      goal.amp *= 1 + 0.18 * load - 0.75 * dive;
      goal.sweep += 0.37 * dive;
      goal.fold += 0.23 * dive;
    }
    const t = damp(6, dt);
    this.cur = {
      fold: lerp(this.cur.fold, goal.fold, t),
      amp: lerp(this.cur.amp, goal.amp, t),
      hz: lerp(this.cur.hz, goal.hz, t),
      sweep: lerp(this.cur.sweep, goal.sweep, t),
    };
    this.phase = (this.phase + this.cur.hz * dt) % 1;
    const flutter = Math.min(airSpeed / 30, 1) * 0.02;
    return Array.from({ length: this.joints }, (_, i) => {
      const angle = Math.PI * 2 * (this.phase - i * 0.12);
      // Quick downstroke followed by a longer unloaded return.
      const wave = Math.sin(angle - 0.23 * Math.sin(angle));
      return {
        flap:
          (this.cur.amp * wave + flutter * Math.sin(angle * 6 + i)) /
          (1 + i * 0.35),
        fold: this.cur.fold * this.maxFold * (i % 2 === 0 ? 1 : -1),
        sweep: this.cur.sweep / this.joints,
      };
    });
  }
}
