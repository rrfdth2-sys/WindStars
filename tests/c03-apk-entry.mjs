// Empty checked-in districts are valid only for the practice build on Android.
import { build } from "esbuild";
import { runInNewContext } from "node:vm";
import assert from "node:assert/strict";

async function probe(env, districts = []) {
  const { outputFiles } = await build({
    entryPoints: ["src/cartography/active.ts"],
    bundle: true,
    write: false,
    define: {
      "import.meta.env": JSON.stringify({ DEV: false, PROD: true, ...env }),
      __WS_PRIVATE_CREEK__: "false",
    },
    plugins: [
      {
        name: "test-districts",
        setup(b) {
          b.onLoad({ filter: /\/cartography\/districts\.json$/ }, () => ({
            loader: "json",
            contents: JSON.stringify(districts),
          }));
        },
      },
    ],
    format: "iife",
    globalName: "entry",
  });
  const location = new URL(
    "https://appassets.androidplatform.net/index.html?studio=2#showcase=court",
  );
  return runInNewContext(outputFiles[0].text + "\nentry", {
    location,
    URLSearchParams,
  });
}
const court = { VITE_C03_COURT: "1" };
assert.equal((await probe(court)).trial, false);
await assert.rejects(probe({}), /正式矿道数据缺失/);
await assert.rejects(
  probe({ ...court, VITE_WS_M02_WORLD: "1" }),
  /正式矿道数据缺失/,
);
await assert.rejects(
  probe(court, [{ id: "incomplete", features: [] }]),
  /正式矿道数据缺失/,
);
const mine = {
  id: "windstars-underground-review",
  caveStudy: true,
  features: [],
};
assert.equal((await probe({}, [mine])).studies[0].id, mine.id);
const field = { VITE_C03_WORLD: "1" };
await assert.rejects(probe(field), /正式矿道数据缺失/);
const actual = await probe(field, [mine]);
assert.equal(actual.studies[0].id, mine.id);
assert.equal(actual.trial, false);
console.log(
  "PASS isolated full world requires campaign data even on deep links",
);
console.log(
  "PASS isolated court, required campaign data, mixed flags, incomplete districts, campaign mine",
);
