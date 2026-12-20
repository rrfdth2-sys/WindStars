import { MathUtils } from "three";
import { beat } from "./beats";
import { ease } from "./pose";

function foot() {
  return { reach: 0, lift: 0, roll: 0, from: 0, height: 0, angle: 0 };
}

// Ankle targets in the turning actor's frame, in metres. Only GroundPose
// resolves these against the floor. No motion is applied to the capsule.
export class SwordSteps {
  right = foot();
  left = foot();
  advance = 0;
  sweep = 0;
  pivot = 0;
  private previous = "";
  private origin = 0;

  update(action: string, t: number, clearance: number) {
    const timing = beat(action);
    if (action !== this.previous) {
      this.previous = action;
      this.origin = this.advance;
      for (const f of [this.left, this.right]) {
        f.from = f.reach;
        f.height = f.lift;
        f.angle = f.roll;
      }
    }
    if (!timing) {
      this.sweep = this.pivot = this.advance = 0;
      for (const f of [this.left, this.right]) f.reach = f.lift = f.roll = 0;
      return;
    }
    const { duration, contact } = timing;
    const spin = action === "slash4";
    const reverse = action === "slash2";
    const chop = action === "slash3";
    const lead = reverse ? this.left : this.right;
    const support = reverse ? this.right : this.left;
    // The loaded foot stays down until the other has returned under the hip.
    const set = ease(t / (spin ? 0.105 : 0.087));
    const plant = contact - 0.024;
    const start = spin ? 0.044 : 0.087;
    const stride = ease((t - start) / (plant - start));
    const unload = ease((t - contact - 0.072) / (duration - contact - 0.072));
    const press = ease((t - plant + 0.089) / 0.107) * (1 - unload);
    const gather = ease(t / (spin ? 0.126 : 0.093));
    this.pivot = spin ? gather * (1 - ease((t - 0.297) / 0.101)) : 0;
    // Reuse the arm's wall probe to shorten the stride in confined space.
    this.sweep = this.pivot * 0.126;
    const distance =
      (spin ? 0.477 : chop ? 0.453 : reverse ? 0.392 : 0.42) *
      (0.32 + 0.68 * clearance);
    const drive = spin ? 0.223 : chop ? 0.212 : reverse ? 0.168 : 0.187;
    const load = spin ? 0 : -0.082;
    this.advance =
      MathUtils.lerp(this.origin, load, gather) * (1 - press) * (1 - unload) +
      drive * press;
    this.advance *= clearance;
    // Blend from the actual previous step, including early or delayed links.
    // Drive off the ball of the rear foot. A long split stance lets the
    // back knee open while the front leg absorbs the cut.
    const retreat = spin ? -0.411 : chop ? -0.376 : reverse ? -0.301 : -0.354;
    support.reach = MathUtils.lerp(support.from, retreat, set) * (1 - unload);
    support.lift =
      support.height * (1 - set) +
      (spin ? 0 : Math.min(0.084, Math.abs(support.from - retreat) * 0.3)) *
        Math.sin(Math.PI * set);
    // Keep the rear heel off the floor during the deep loading phase.
    // The toe remains in contact through the transfer and push-off.
    const heel = spin ? ease(t / 0.044) * (1 - gather) : set;
    support.roll =
      support.angle * (1 - set) +
      (0.285 * heel * (1 - press) + press * 0.41) * (1 - unload);
    lead.reach = MathUtils.lerp(lead.from, distance, stride) * (1 - unload);
    lead.lift =
      lead.height * (spin ? 1 - gather : 1 - set) +
      (spin ? 0.242 : chop ? 0.204 : reverse ? 0.179 : 0.17) *
        Math.sin(Math.PI * stride) +
      0.096 * Math.sin(Math.PI * unload);
    lead.roll = lead.angle * (1 - set);
  }
}
