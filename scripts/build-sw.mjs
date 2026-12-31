import { createHash } from 'node:crypto'
import { readFile, readdir, writeFile } from 'node:fs/promises'
import path from 'node:path'

const output = new URL('../dist/', import.meta.url)
const template = await readFile(new URL('./service-worker.js', import.meta.url), 'utf8')
const entries = await readdir(output, { recursive: true, withFileTypes: true })
const files = entries
  .filter((entry) => entry.isFile() && entry.name !== 'sw.js')
  .map((entry) => path.relative(path.resolve('dist'), path.join(entry.parentPath, entry.name)).split(path.sep).join('/'))
  // R08 voice weights, WASM and music are fetched only on demand.
  .filter(name => !name.startsWith('r08/'))
  .sort()

const version = createHash('sha256').update(template)
for (const name of files) version.update(name).update(await readFile(new URL(name, output)))
const indexIntegrity = createHash('sha256').update(await readFile(new URL('index.html', output))).digest('base64')

await writeFile(
  new URL('sw.js', output),
  template.replace('__CACHE_VERSION__', version.digest('hex').slice(0, 20))
    .replace('__INDEX_INTEGRITY__', `sha256-${indexIntegrity}`)
    .replace('__APP_FILES__', JSON.stringify(files.map((file) => `./${file}`))),
)
