import { spawnSync } from 'node:child_process'
import { readdirSync } from 'node:fs'
import { root } from './build.mjs'

const tests = readdirSync(new URL('./', import.meta.url))
    .filter(name => name.endsWith('.test.mjs')).map(name => 'tools/' + name)
for (const args of [['--test', ...tests], ['tools/build.mjs'], ['tools/smoke-test.mjs'], ['tools/browser.mjs']]) {
    const result = spawnSync(process.execPath, args, { stdio: 'inherit', cwd: root })
    if (result.status !== 0) process.exit(result.status ?? 1)
}
