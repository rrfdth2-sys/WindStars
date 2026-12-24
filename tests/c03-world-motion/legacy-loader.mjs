// Only the pinned local project tests can be compiled into the native host.
// Keep their assertions, ordering, timings, thresholds and extra Node postcondition checks.
import assert from 'node:assert/strict';
export function prepare({ cases, read, segment, main, hash }) {
  const originals = {
    'c03.mjs': '32de31d707d83e6a74b7a547c2b3ce98d0f95fde6122c6160d675c0685a35f60',
    'c03-obstacles.mjs': 'eb178fa4aa481943c782fb2d7b89973d5194fe2b6f38a8bfc30732bf35796c0c',
    'c06.mjs': '71eb68e579ff09aa8b125ea08d79ea7c052da04c16d4043c15b3b22279f168da',
    'c03-neutral-dive.mjs': 'fc966ba6d8ae30338a030a898027aebeed141a387bbce493be0d6582635bfe45',
  };
  const [motion, obstacles, combat, water] = Object.entries(originals).map(([name, sha]) => {
    const text = read('tests/' + name);
    assert.equal(hash(text), sha, 'review modified contract ' + name);
    return text;
  });
  for (const [slot, body] of Object.entries({
    USE: segment(main, 'game.localUse = () => {', '  const hero = new Character('),
    MOTION: segment(motion, '    const { hero, game: g, phys, p } = debug;', '\n  });\n  console.log(report.join'),
    OBSTACLES: segment(obstacles, '    const scene = file.scene.clone(false);', '\n  });\n  console.log(JSON.stringify(result'),
    CHECKS: segment(obstacles, '  const [low, high] = result;', '  console.log("PASS autostep'),
    COMBAT: segment(combat, '    const scene = file.scene.clone(false),', '\n  });\n});'),
    SETUP: segment(combat, '    const scene = file.scene.clone(false),', '    const hip = () =>'),
    GATES: segment(combat, '    reset();g.climb=true;tap();', '\n  });\n});'),
    WATER: segment(water, '  const start = await tick(12);', '\n  console.log(JSON.stringify({ start,'),
    DEPTH: segment(water, '    const { p, game, waters } = debug;', '\n  }, n);'),
  })) {
    const marker = '/* ' + slot + ' */';
    assert.equal(cases.split(marker).length, 2, marker);
    cases = cases.replace(marker, () => body);
  }
  return { cases, originals };
}
