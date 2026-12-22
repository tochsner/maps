import { cp, mkdir, rm, writeFile } from 'node:fs/promises'
import { promisify } from 'node:util'
import { gzip } from 'node:zlib'
import { build } from 'vite'
import { loadStreetLines } from '../server/network.ts'
import { CITIES } from '../src/cities.ts'

// see https://vercel.com/docs/build-output-api
const OUTPUT = '.vercel/output'
const FUNCTION = `${OUTPUT}/functions/api.func`

const compress = promisify(gzip)

await rm(OUTPUT, { recursive: true, force: true })
await mkdir(`${FUNCTION}/streets`, { recursive: true })
await cp('dist', `${OUTPUT}/static`, { recursive: true })

// a single file with all dependencies
await build({
  configFile: false,
  publicDir: false,
  logLevel: 'warn',
  ssr: { noExternal: true },
  build: { ssr: 'server/vercel.ts', outDir: FUNCTION, emptyOutDir: false, rolldownOptions: { output: { entryFileNames: 'index.mjs' } } },
})

// new instances would otherwise download hundreds of map tiles before their first answer
for (const { id } of CITIES) {
  await writeFile(`${FUNCTION}/streets/${id}.json.gz`, await compress(JSON.stringify(await loadStreetLines(id))))
}

await writeJson(`${FUNCTION}/.vc-config.json`, {
  runtime: 'nodejs24.x',
  handler: 'index.mjs',
  launcherType: 'Nodejs',
  shouldAddHelpers: false,
  maxDuration: 60,
  // close to the cities and to most of the services
  regions: ['fra1'],
})

await writeJson(`${OUTPUT}/config.json`, {
  version: 3,
  routes: [
    { src: '^/assets/(.*)$', headers: { 'Cache-Control': 'public, max-age=31536000, immutable' }, continue: true },
    { src: '^/api/([^/]*)$', dest: '/api?route=$1' },
    { handle: 'filesystem' },
  ],
})

function writeJson(path: string, content: unknown) {
  return writeFile(path, JSON.stringify(content, null, 2))
}
