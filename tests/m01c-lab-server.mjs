// Private DEV-only runner. A and G07 are pinned, mounted in memory on loopback.
// Nothing in the staged inputs is written into public/ or a production bundle.
import assert from "node:assert/strict";
import { createHash } from "node:crypto";
import { readFileSync } from "node:fs";
import { pathToFileURL } from "node:url";
import { createServer } from "vite";
import { stagePartnerA } from "./m01m-stage-signed-return.mjs";

const hash = (bytes) => createHash("sha256").update(bytes).digest("hex");
export const entry = "/?lab=m01c-rider-v1";
export async function stage() {
  const env = process.env;
  const gate = readFileSync(env.M01M_G07_GATE);
  const g07 = hash(gate);
  assert.equal(
    g07,
    "8775ef576ee05289e048b2911ca29ae877f0bdf86809c35fe24d15a4aae145cf",
  );
  const { config, module, provenance } = await stagePartnerA(
    env.M01M_BASE_DIR,
    env.M01P_A_ZIP,
    env.M01M_A_RETURN_PATCH,
    env.M01M_A_RETURN_CONFIG,
  );
  const configSha = hash(JSON.stringify(config));
  const pin = {
    g07,
    configSha,
    fixture: "m01p-flat-proxy",
    controllerA: provenance.controllerA,
    baseA: provenance.baseA,
    archive: provenance.sourceArchive,
  };
  // Fail closed if any component which can affect the recreated run changes.
  const replayFiles = [
    "src/main.ts",
    "tests/m01c-host.mjs",
    "tests/m01c-rider.mjs",
    "tests/m01c-dock.mjs",
    "tests/m01m-three-shaft-fixture.mjs",
    "tests/m01p-host-deps.ts",
    "src/physics.ts",
    "public/liora.glb",
    "package-lock.json",
  ];
  // esbuild emits comments with an absolute randomized staging directory.
  // Strip only those full-line labels, not executable text or config values.
  const stableModule = module.replace(
    /^\/\/ [^\n]*m01p-pinned-a-[^\n]*$/gm,
    "",
  );
  pin.host = hash(
    JSON.stringify([
      pin,
      hash(stableModule),
      ...replayFiles.map((path) => hash(readFileSync(path))),
    ]),
  );
  const routes = new Map([
    ["/__m01c_gate.mjs", gate],
    ["/__m01c_sim.mjs", module],
    ["/__m01c_cfg.json", JSON.stringify({ config, pin })],
  ]);
  return { routes, pin };
}

export async function openLab() {
  const { routes, pin } = await stage();
  const port = Number(process.env.M01C_PORT ?? 0);
  assert(
    Number.isInteger(port) && (port === 0 || (port >= 1024 && port <= 65535)),
  );
  const server = await createServer({
    logLevel: "error",
    server: {
      host: "127.0.0.1",
      port,
      strictPort: port > 0,
      hmr: false,
      watch: null,
      cors: false,
      fs: { strict: true },
    },
    plugins: [
      {
        name: "m01c-stage",
        configureServer(s) {
          s.middlewares.use((req, res, next) => {
            const url = req.url.split("?")[0];
            if (!routes.has(url)) return next();
            if (req.method !== "GET") {
              res.statusCode = 405;
              res.end();
              return;
            }
            res.setHeader(
              "Content-Type",
              url.endsWith(".json")
                ? "application/json"
                : "application/javascript",
            );
            res.setHeader("Cache-Control", "no-store");
            res.setHeader("Cross-Origin-Resource-Policy", "same-origin");
            res.end(routes.get(url));
          });
        },
      },
    ],
  });
  await server.listen();
  return { server, pin };
}
if (
  process.argv[1] &&
  import.meta.url === pathToFileURL(process.argv[1]).href
) {
  const { server } = await openLab();
  console.log(
    "WindStars · M01-C  " +
      "http://127.0.0.1:" +
      server.httpServer.address().port +
      entry,
  );
}
