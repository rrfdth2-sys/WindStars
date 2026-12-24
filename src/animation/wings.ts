// C01 wing clock. Angles are relative to the previous spar. The character
// maps the same beat to both sides, including the asymmetric turn loading.
const unit = (a: number) => Math.max(0, Math.min(1, a));
const tau = Math.PI * 2;
const foldShape = [0.415, 0.28, -0.196, 0.299];
export type WingMode = "folded" | "glide" | "flap" | "hover" | "brake";

interface WingPose {
  fold: number;
  amp: number;
  hz: number;
  sweep: number;
}
const POSES: Record<WingMode, WingPose> = {
  folded: { fold: 1, amp: 0, hz: 0, sweep: 0 },
  glide: { fold: 0, amp: 0.032, hz: 0.53, sweep: 0.113 },
  flap: { fold: 0.038, amp: 0.43, hz: 1.44, sweep: 0.12 },
  hover: { fold: 0.023, amp: 0.66, hz: 1.79, sweep: 0.012 },
  brake: { fold: 0, amp: 0.25, hz: 1.33, sweep: -0.062 },
};

export interface JointAngles {
  flap: number;
  fold: number;
  sweep: number;
  twist: number;
}

export class WingRig {
  private cur = { ...POSES.folded };
  private phase = 0.145;
  private readonly angles: JointAngles[];
  /** Normalized pressure on the powered stroke, signed on the return. */
  pressure = 0;
  lift = 0;

  constructor(
    private readonly joints = 3,
    private readonly maxFold = 1.9,
  ) {
    this.angles = Array.from({ length: joints }, () => ({
      flap: 0,
      fold: 0,
      sweep: 0,
      twist: 0,
    }));
  }

  update(
    mode: WingMode,
    airSpeed: number,
    dt: number,
    climb = 0,
    acceleration = 0,
    flare = 0,
  ): JointAngles[] {
    const goal = POSES[mode];
    const dive = unit((-climb - 2) / 12) * (1 - flare);
    const powered = mode === "flap" || mode === "hover";
    const load = powered ? unit(climb / 13 + acceleration / 60) : 0;
    const speed = unit(airSpeed / 22);
    const fold = mode === "folded" ? 1 : goal.fold + 0.61 * dive;
    const freq =
      goal.hz + 0.62 * load - (powered ? 0.76 * dive + 0.1 * speed : 0);
    // Integrating the exponential, rather than using its end value, keeps
    // the same stroke count at 15, 30 and 60 Hz during a load change.
    const rate = 8,
      k = 1 - Math.exp(-rate * dt);
    const cur = this.cur;
    this.phase = (this.phase + freq * dt + ((cur.hz - freq) * k) / rate) % 1;
    cur.hz += (freq - cur.hz) * k;
    cur.amp +=
      (goal.amp * (1 + 0.13 * load - 0.88 * dive) * (1 - 0.56 * flare) -
        cur.amp) *
      k;
    cur.sweep += (goal.sweep + 0.13 * dive - 0.1 * flare - cur.sweep) * k;
    cur.fold +=
      (fold - cur.fold) * (1 - Math.exp(-(mode === "folded" ? 14 : 10) * dt));
    if (mode === "folded" && cur.amp < 0.005) this.phase = 0.145;

    let previous = 0;
    const flutter = mode === "folded" ? 0 : speed * 0.014;
    for (let i = 0; i < this.joints; i++) {
      const u = i / Math.max(1, this.joints - 1);
      const angle = tau * (this.phase - 0.148 * u);
      // The shoulder loads first. The tip stays high through the start of
      // the downstroke, then pronates and draws in on the unloaded return.
      const beat = angle - 0.24 * Math.sin(angle);
      const raising = Math.cos(beat);
      const opening = Math.sin(beat);
      const swing =
        cur.amp * (0.58 + 0.62 * u) * opening +
        flutter * u * u * Math.sin(4 * angle);
      const joint = this.angles[i];
      joint.flap = swing - previous;
      previous = swing;
      joint.sweep = cur.sweep * (i === 0 ? 0.64 : 0.36 / (this.joints - 1));
      joint.fold = this.maxFold * cur.fold * (foldShape[i] ?? 0);
      joint.fold += (0.015 + 0.127 * u) * Math.max(0, raising) * cur.amp;
      joint.twist = (i === 0 ? 0.17 : 0.092) * raising * cur.amp;
      if (i === 0) {
        this.pressure = -raising * cur.amp;
        this.lift = opening * cur.amp;
      }
    }
    return this.angles;
  }
}
