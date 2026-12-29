import assert from 'node:assert/strict'
import { readFile, stat } from 'node:fs/promises'
import path from 'node:path'
import { root, files } from './build.mjs'

const html = await readFile(path.join(root, 'index.html'), 'utf8')
const canonical = 'https://kriosad.github.io/skvoz-jump/'
const list = await files()
for (const name of list) {
    assert.ok((await stat(path.join(root, name))).size > 0, name)
    if (!name.endsWith('.js') || name.startsWith('src/lib')) continue
    const code = await readFile(path.join(root, name), 'utf8')
    for (const [, ref] of code.matchAll(/from ['"](\..+?)['"]/g)) {
        const dependency = path.posix.join(path.posix.dirname(name), ref)
        assert.ok(list.includes(dependency), dependency)
    }
}
const css = await readFile(path.join(root, 'style.css'), 'utf8')
for (const [, name] of [
    ...html.matchAll(/(?:src|href)="(?!https:)([^"]+)"/g),
    ...css.matchAll(/url\((assets\/[^)]+)\)/g)
]) assert.ok(list.includes(name), name)

assert.equal(html.match(/<title>/g)?.length, 1)
assert.ok(html.includes('rel="canonical" href="' + canonical + '"'))
assert.ok(html.includes('property="og:url" content="' + canonical + '"'))
assert.ok(html.includes('property="og:image" content="' + canonical + 'assets/Preview/cover.png"'))
assert.ok(!html.includes('emadkhezri'))
for (const [file, width, height] of [['cover', 1200, 630], ['touch', 180, 180]]) {
    const png = await readFile(path.join(root, 'assets/Preview', file + '.png'))
    assert.equal(png.readUInt32BE(16), width)
    assert.equal(png.readUInt32BE(20), height)
}
console.log('Smoke passed · imports, styles, runtime assets, canonical URL, social preview and icons')
