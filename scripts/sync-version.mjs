/** 把 version.json 里的公开版本写进默认客户端的 package.json 和 lockfile。Vue 回滚副本保持自己的版本。 */

import { readFileSync, writeFileSync } from 'node:fs'
import path from 'node:path'
import { fileURLToPath } from 'node:url'

const root = path.dirname(path.dirname(fileURLToPath(import.meta.url)))
const version = JSON.parse(readFileSync(path.join(root, 'version.json'), 'utf8')).version
if (typeof version !== 'string' || version === '') {
  throw new Error('version.json needs a version')
}

function writeKeepingNewlines(rel, update) {
  const file = path.join(root, rel)
  const raw = readFileSync(file, 'utf8')
  const next = update(raw)
  if (next === raw) return
  writeFileSync(file, next)
}

for (const rel of ['package.json', 'web/package.json', 'server/package.json']) {
  writeKeepingNewlines(rel, (raw) => {
    const hits = raw.match(/"version": "[^"]+"/g) || []
    if (hits.length !== 1) throw new Error(`${rel} should contain one version field`)
    return raw.replace(/"version": "[^"]+"/, `"version": "${version}"`)
  })
}

writeKeepingNewlines('package-lock.json', (raw) => raw
  .replace(/^(\{\r?\n  "name": "float-island",\r?\n  "version": ")[^"]+(")/, `$1${version}$2`)
  .replace(/("packages": \{\r?\n    "": \{\r?\n      "name": "float-island",\r?\n      "version": ")[^"]+(")/, `$1${version}$2`)
  .replace(/(\r?\n    "server": \{\r?\n      "version": ")[^"]+(")/, `$1${version}$2`)
  .replace(/(\r?\n    "web": \{\r?\n      "version": ")[^"]+(")/, `$1${version}$2`))

console.log(`synced public version ${version}`)
