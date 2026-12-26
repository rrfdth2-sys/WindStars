import { build } from 'esbuild'
import { execFileSync } from 'node:child_process'
for (const entry of ['traversal-math', 'c03-water', 'c03-rig']) {
  const result = await build({
    entryPoints: ['tests/' + entry + '.ts'],
    bundle: true,
    platform: 'node',
    format: 'esm',
    write: false,
    define: {
      __WS_PRIVATE_CREEK__: 'false',
      __WS_PRIVATE_FACADES__: 'false',
      'import.meta.env.DEV': 'false',
      'import.meta.env.PROD': 'true',
    },
  })
  execFileSync(process.execPath, ['--input-type=module'], {
    input: result.outputFiles[0].contents,
    stdio: ['pipe', 'inherit', 'inherit'],
  })
}
