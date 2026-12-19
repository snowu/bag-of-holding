// Builds _site/: copies every served file and writes sw.js with the full
// precache list and a content hash as its version, so any change to any file
// makes phones fetch the new bundle once, then play offline.
import { readdirSync, statSync, mkdirSync, copyFileSync, readFileSync, writeFileSync, rmSync } from 'node:fs'
import { join, relative, dirname } from 'node:path'
import { createHash } from 'node:crypto'

const root = new URL('..', import.meta.url).pathname
const out = join(root, '_site')
const skip = new Set(['.git', '.github', 'tools', '_site', 'node_modules', 'README.md', 'CLAUDE.md', 'sw.template.js', 'package.json', 'package-lock.json'])

const files = []
function walk(dir) {
  for (const name of readdirSync(dir)) {
    if (skip.has(name) || name.startsWith('.')) continue
    const p = join(dir, name)
    if (statSync(p).isDirectory()) walk(p)
    else files.push(relative(root, p))
  }
}
walk(root)
files.sort()

rmSync(out, { recursive: true, force: true })
const hash = createHash('sha256')
for (const f of files) {
  mkdirSync(dirname(join(out, f)), { recursive: true })
  copyFileSync(join(root, f), join(out, f))
  hash.update(f); hash.update(readFileSync(join(root, f)))
}
const version = hash.digest('hex').slice(0, 12)
// Directory URLs are what the launcher links to; cache them too.
const urls = ['./', ...files.map((f) => './' + f.replace(/(^|\/)index\.html$/, '$1'))]
const unique = [...new Set(urls)]
const sw = readFileSync(join(root, 'tools', 'sw.template.js'), 'utf8')
  .replace('__VERSION__', version)
  .replace('__FILES__', JSON.stringify(unique, null, 1))
writeFileSync(join(out, 'sw.js'), sw)
writeFileSync(join(out, 'version.json'), JSON.stringify({ version, files: unique.length }))
console.log(`built _site: ${files.length} files, version ${version}`)
