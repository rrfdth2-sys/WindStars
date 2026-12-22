import { MathUtils } from "three";
import { beat,driveBeat } from "./beats";
import { ease } from "./pose";

function foot() {
  return {
    reach: 0,
    lift: 0,
    roll: 0,
    from: 0,
    height: 0,
    angle: 0,
    speed: 0,
    entry: 0,
  };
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
  private momentum = 0;
  private velocity = 0;
  private leadTime = 0;

  update(action: string, t: number, clearance: number, dt: number) {
    const timing = beat(action);
    if (action !== this.previous) {
      this.leadTime = beat(this.previous) && timing ? Math.min(dt, 1 / 30) : 0;
      this.momentum = this.velocity;
      this.previous = action;
      this.origin = this.advance;
      for (const f of [this.left, this.right]) {
        f.from = f.reach;
        f.height = f.lift;
        f.angle = f.roll;
        f.entry = f.speed;
      }
    }
    const attack=driveBeat(action);
    if(attack){
      const counter=action==="thrust";
      const lead=counter?this.left:this.right, rear=counter?this.right:this.left;
      const coil=ease((t+dt)/(counter?.082:.128));
      const stride=ease((t-attack.delay)/attack.pulse);
      const land=ease((t-attack.contact+.096)/.095);
      const recovery=ease((t-attack.contact-.055)/(attack.duration-attack.contact-.055));
      const lift=Math.sin(Math.PI*stride);
      const width=.28+.72*clearance;
      this.sweep=this.pivot=this.velocity=0;
      this.advance=(MathUtils.lerp(this.origin,-.081,coil)*(1-stride)+.19*stride)*(1-recovery)*clearance;
      lead.reach=(MathUtils.lerp(lead.from,-.082,coil)*(1-stride)+.494*stride)*width*(1-recovery);
      rear.reach=MathUtils.lerp(rear.from,-.411,coil)*width*(1-recovery);
      lead.roll=lead.angle*(1-coil);
      lead.lift=lead.height*(1-coil)+.173*lift+.05*Math.sin(Math.PI*recovery);
      rear.roll=(rear.angle*(1-coil)+coil*(.32+.38*lift+.13*land))*(1-recovery);
      rear.lift=rear.height*(1-coil)+.069*lift+.078*Math.sin(Math.PI*recovery);
      lead.speed=rear.speed=0;
      return;
    }
    if (action==="plungeLand") {
      // Split stance catches the falling weight. Rear toe braces while the
      // front knee loads, then draw the rear foot under the torso first.
      const recover=ease((t-.22)/.4);
      this.sweep=this.pivot=this.velocity=0;
      this.advance=(.115+.079*ease(t/.09))*(1-recover)*clearance;
      this.right.reach=.385*(1-recover)*(.4+.6*clearance);
      this.left.reach=-.37*(1-ease((t-.18)/.34));
      this.left.roll=.405*(1-recover);
      this.right.roll=this.left.speed=this.right.speed=0;
      this.left.lift=.083*Math.sin(Math.PI*ease((t-.18)/.34));
      this.right.lift=.062*Math.sin(Math.PI*recover);
      return;
    }
    if (!timing) {
      this.sweep = this.pivot = this.advance = this.velocity = 0;
      for (const f of [this.left, this.right])
        f.reach = f.lift = f.roll = f.speed = 0;
      return;
    }
    const { duration, contact } = timing;
    const spin = action === "slash4";
    const reverse = action === "slash2";
    const chop = action === "slash3";
    const lead = reverse ? this.left : this.right;
    const support = reverse ? this.right : this.left;
    // The loaded foot stays down until the other has returned under the hip.
    const before = this.advance,
      rear = support.reach,
      front = lead.reach;
    // Continue the outgoing withdrawal through a link. Hermite tangents
    // go to zero at the plant so neither foot overshoots its target.
    const transfer = spin ? 0.125 : 0.094;
    const age = t + this.leadTime;
    const u = Math.min(1, age / transfer);
    const set = ease(u);
    const tangent = age * (1 - u) ** 2;
    const plant = contact - 0.012;
    const start = spin ? 0.041 : transfer - this.leadTime;
    const stride = ease((t - start) / (plant - start));
    const unload = ease((t - contact - 0.045) / (duration - contact - 0.045));
    const press = ease((t - plant + 0.11) / 0.119) * (1 - unload);
    const gather = ease(age / (spin ? 0.132 : 0.106));
    this.pivot = spin ? gather * (1 - ease((t - 0.297) / 0.101)) : 0;
    // Reuse the arm's wall probe to shorten the stride in confined space.
    this.sweep = this.pivot * 0.126;
    const distance =
      (spin ? 0.477 : chop ? 0.453 : reverse ? 0.392 : 0.42) *
      (0.32 + 0.68 * clearance);
    const drive = spin ? 0.223 : chop ? 0.212 : reverse ? 0.168 : 0.187;
    const load = spin ? 0 : -0.082;
    this.advance =
      (MathUtils.lerp(this.origin, load, gather) + tangent * this.momentum) *
        (1 - press) *
        (1 - unload) +
      drive * press;
    this.advance *= clearance;
    // Blend from the actual previous step, including early or delayed links.
    // Drive off the ball of the rear foot. A long split stance lets the
    // back knee open while the front leg absorbs the cut.
    const retreat = spin ? -0.411 : chop ? -0.376 : reverse ? -0.301 : -0.354;
    support.reach =
      (MathUtils.lerp(support.from, retreat, set) + tangent * support.entry) *
      (1 - unload);
    support.lift =
      support.height * (1 - set) +
      (spin
        ? 0
        : Math.max(
            0,
            Math.min(0.075, Math.abs(support.from - retreat) * 0.24) -
              support.height * 0.55,
          )) *
        Math.sin(Math.PI * set);
    // Keep the rear heel off the floor during the deep loading phase.
    // The toe remains in contact through the transfer and push-off.
    const heel = spin ? ease(t / 0.044) * (1 - gather) : set;
    support.roll =
      support.angle * (1 - set) +
      (0.285 * heel * (1 - press) + press * 0.41) * (1 - unload);
    lead.reach =
      (MathUtils.lerp(lead.from, distance, stride) + tangent * lead.entry) *
      (1 - unload);
    lead.lift =
      lead.height * (spin ? 1 - gather : 1 - set) +
      (spin ? 0.242 : chop ? 0.204 : reverse ? 0.179 : 0.17) *
        Math.sin(Math.PI * stride) +
      0.096 * Math.sin(Math.PI * unload);
    lead.roll = lead.angle * (1 - set);
    if (dt > 0) {
      this.velocity = MathUtils.clamp((this.advance - before) / dt, -2.4, 2.4);
      support.speed = MathUtils.clamp((support.reach - rear) / dt, -3.6, 3.6);
      lead.speed = MathUtils.clamp((lead.reach - front) / dt, -3.6, 3.6);
    }
  }
}
