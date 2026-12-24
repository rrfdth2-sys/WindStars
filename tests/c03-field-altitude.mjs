// Exercise the actual height of the streamed world. Start on foot by the
// observatory and leave the island under normal wing power. No warp during
// the flight or landing. Repeat the takeoff inside the underground hall.
import assert from "node:assert/strict";

export async function altitude({ page, go, move, release, tap, shot, choose }) {
  const ridge = !!process.env.RIDGE;
  const read = async (name) => {
    const posture = await shot(name);
    const extra = await page.evaluate((sampleRoof) => {
      const { hero, game: g, phys } = debug;
      const s = g.motion.spiral;
      // Read the rendered mesh, including both shoes, the horn tips
      // and the flexible flight feathers. The ankle pivot is not a sole.
      hero.root.updateMatrixWorld(true);
      const mesh = hero.actor.getObjectByName("Liora");
      const ids = mesh.geometry.attributes.skinIndex;
      const v = g.p.clone();
      let boot = Infinity,
        crown = -Infinity,
        feather = -Infinity;
      for (let i = 0; i < ids.count; i++) {
        const joint = mesh.skeleton.bones[ids.getX(i)].name;
        if (
          !joint.startsWith("foot") &&
          !(sampleRoof && (joint === "head" || joint.startsWith("wing")))
        )
          continue;
        const height = mesh
          .getVertexPosition(i, v)
          .applyMatrix4(mesh.matrixWorld).y;
        if (joint === "head") crown = Math.max(crown, height);
        else if (joint.startsWith("wing")) feather = Math.max(feather, height);
        else boot = Math.min(boot, height);
      }
      const roof = phys.ray(g.p, g.p.clone().set(0, 1, 0), 20);
      const point = (name, y = 0) =>
        hero.bone(name).localToWorld(g.p.clone().set(0, y, 0));
      return {
        fall: g.v.y,
        turn: s.turns,
        inverted: s.invert,
        planted: s.planted,
        groundY: s.point.y,
        ankle: point("foot1").y,
        sole: boot,
        tip: point("blade", 1.085).y,
        head: point("head").y,
        roof,
        crownGap: sampleRoof ? g.p.y + roof - crown : undefined,
        wingGap: sampleRoof ? g.p.y + roof - feather : undefined,
        room: hero.flight.space.slice(),
      };
    }, name === "underground");
    console.log(
      "contact",
      name,
      JSON.stringify(extra, (_, v) =>
        typeof v === "number" ? +v.toFixed(3) : v,
      ),
    );
    return { ...posture, ...extra };
  };
  const until = async (flag, bound) =>
    page.evaluate(
      ({ flag, bound }) => {
        const { renderer: r, game: g } = debug,
          draw = r.render;
        let i = 0;
        try {
          r.render = () => {};
          while (
            i < bound &&
            g.air &&
            !(flag === "plant" && g.motion.spiral.planted)
          ) {
            tick((now += 1000 / 60));
            i++;
          }
        } finally {
          r.render = draw;
        }
        return i;
      },
      { flag, bound },
    );
  await choose("spire");
  const start = await read("observatory");
  assert(start.ground && start.layer === "L+2");
  await tap("#R");
  await go(12);
  const opened = await read("open-wings");
  assert(
    opened.fly && opened.at[1] > start.at[1] && Math.max(...opened.room) < 0.1,
    "clear of the observatory roof on takeoff",
  );
  await move(0, 1, "jump");
  await go(68);
  await release();
  await move(0, 1);
  // Releasing over the first mountainside gives a ~53 degree slope.
  // Fly beyond the ridge to reach the rolling valley for a clean plant.
  await go(ridge ? 104 : 596);
  await release();
  const open = await read("offshore");
  assert(open.fly && open.wing < 0.9 && open.at[1] > start.at[1] + 5);
  await tap("#R");
  await go(42);
  const glide = await read("outbound");
  assert(glide.glide && !glide.fly);
  await tap("#attack");
  await go(25);
  const dive = await read("inverted");
  assert(
    dive.inverted === 1 && dive.tip < dive.head - 1 && dive.head < dive.sole,
  );
  await tap("#attack");
  await go(90);
  const halfway = await read("descent");
  assert(
    halfway.action === "plunge" &&
      halfway.turn > dive.turn + 2 &&
      !halfway.planted,
  );
  const before = await until("plant", 300);
  const impact = await read(ridge ? "steep" : "sword-first");
  const after = await until("land", 30);
  const ground = await read("feet");
  await go(70);
  const end = await read("recover");
  console.log(
    "elapsed ticks after mid-flight",
    before,
    after,
    "drop",
    glide.at[1] - end.at[1],
  );
  if (ridge) {
    assert(!impact.planted && impact.ground && impact.action === "plungeLand");
    assert(end.layer === "L+1" && end.ground && !end.air && !end.planted);
    console.log(
      "PASS steep mountain has no unsafe sword anchor, landing recovers",
    );
  } else {
    assert(
      impact.planted &&
        impact.air &&
        !impact.ground &&
        impact.sole > impact.groundY + 1,
    );
    assert(impact.tip < impact.groundY + 0.035);
    assert(
      after > 0 &&
        after < 30 &&
        ground.ground &&
        ground.action === "plungeLand",
    );
    assert(!end.fly && end.ground && end.layer === "L0" && !end.planted);
    assert(glide.at[1] - end.at[1] > 75);
    console.log(
      "PASS L+2 to L0 across the rim, normal energy, sword before feet and recovered",
    );
  }
  await choose("prism");
  await go(130);
  const hall = await read("hall");
  assert(hall.layer === "L-1" && hall.ground);
  await tap("#R");
  await move(0, 0, "jump");
  await go(104);
  await release();
  const under = await read("underground");
  assert(under.fly && under.roof > 1.4 && under.roof < 2.55);
  assert(under.room[1] > 0.04);
  assert(
    under.crownGap > 0 && under.wingGap > 0,
    "mine ceiling above the crown and wing surfaces",
  );
  await move(0, 0, "run");
  await go(126);
  await release();
  const down = await read("settle");
  assert(down.at[1] >= hall.at[1] - 0.12 && down.at[1] < hall.at[1] + 0.35);
  console.log("PASS overhead clearance, roof tuck and floor limit");
}
