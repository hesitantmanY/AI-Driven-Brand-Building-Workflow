import { existsSync, readdirSync, readFileSync } from 'node:fs'
import { dirname, join } from 'node:path'
import { fileURLToPath } from 'node:url'

const root = dirname(dirname(fileURLToPath(import.meta.url)))
const outDir = join(root, '..', 'docs', 'app')
const indexPath = join(outDir, 'index.html')
const assetsDir = join(outDir, 'assets')

function fail(message) {
  console.error(`verify-build: ${message}`)
  process.exit(1)
}

if (!existsSync(indexPath)) fail(`missing ${indexPath} — run npm run build in web/`)
if (!existsSync(assetsDir)) fail(`missing ${assetsDir} — run npm run build in web/`)

const html = readFileSync(indexPath, 'utf8')
if (!html.includes('/app/assets/')) {
  fail('docs/app/index.html does not reference /app/assets/ — check vite base')
}

const assets = readdirSync(assetsDir)
if (!assets.some(name => name.endsWith('.js'))) {
  fail('no JS asset in docs/app/assets — build looks incomplete')
}

console.log(`verify-build: OK (${assets.length} assets)`)
