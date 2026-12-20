import { createServer } from "vite";
// Same Vite-resolved modules as studio.html, including the real base survey.
// No files supplied by a project are imported as JS or executed.
export async function loadForge(entry = "/studio/forge/compile.ts") {
  const server = await createServer({
    appType: "custom",
    logLevel: "error",
    server: { middlewareMode: true, hmr: false, watch: null },
    optimizeDeps: { noDiscovery: true, include: [] },
  });
  try {
    return await server.ssrLoadModule(entry);
  } finally {
    await server.close();
  }
}
