import { defineConfig } from "vite";
import { lstatSync, readFileSync } from "node:fs";
import { createHash } from "node:crypto";
import { join } from "node:path";
let reviewedBuild=false;
export default defineConfig({
  base: "./",
  plugins: [{
    name: "windstars-no-unreferenced-asset-metadata",
    enforce: "pre",
    apply: "build",
    load(id) {
      if (!reviewedBuild && id.replaceAll("\\","/").endsWith("/src/resources/e10b-approved.json"))
        return JSON.stringify({schema:"windstars.e10b.approved.1",rows:[]});
    },
    configResolved(config) {
      reviewedBuild=config.plugins.some(p => p.name==="windstars-approved-map-asset-metadata");
    }
  },{
    name: "e10b-local-approved-art",
    configureServer(server) {
      // Studio development only. Never walk source ZIPs, use external URLs,
      // or serve files outside the locally staged, hash-named art directory.
      const root = join(server.config.root,".studio-build","e10b-assets","objects");
      server.middlewares.use("/e10b-assets/objects", (req, res, next) => {
        const p = req.url ?? "";
        if (req.method !== "GET" || !/^\/[a-f0-9]{64}\.(png|jpg|bin|gltf)$/.test(p))
          return next();
        let body: Buffer;
        try {
          const art = join(root,p.slice(1));
          const info = lstatSync(art);
          if (!info.isFile() || info.isSymbolicLink() || info.size > 1_200_000) return next();
          body = readFileSync(art);
          if (createHash("sha256").update(body).digest("hex")!==p.slice(1,65)) return next();
        } catch { return next(); }
        res.setHeader("Content-Length",body.length);
        res.setHeader("Content-Type","application/octet-stream");
        res.setHeader("X-Content-Type-Options","nosniff");
        res.end(body);
      });
    }
  }],
  build: {
    target: "es2022",
    rollupOptions: {
      output: {
        manualChunks(id) {
          if (id.includes("@dimforge")) return "rapier-wasm";
          if (id.includes("/three/")) return "three";
        },
      },
    },
  },
});
