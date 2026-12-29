import { mkdir, copyFile, readdir, stat } from 'node:fs/promises'
import path from 'node:path'
import { fileURLToPath } from 'node:url'

export const root = fileURLToPath(new URL('../', import.meta.url))
export const out = path.join(root, 'dist')

// Only deploy runtime files. Keep source sheets, experiments and dev dependencies out.
export async function files() {
    const list = [
        'index.html', 'style.css', 'src/main.js', 'src/lib/phaser.js',
        'src/lib/phaser-3.60.0.js', 'src/lib/PHASER-LICENSE.md',
        'assets/Audio/phaseJump2.ogg', 'assets/Audio/powerUp5.ogg',
        'assets/Skvoz/player.png', 'assets/Skvoz/monster_nevalyashka.png', 'assets/Skvoz/music.mp3'
    ]
    for (const dir of ['src/game', 'src/scenes', 'assets/fonts', 'assets/ink', 'assets/Skvoz', 'assets/Preview']) {
        for (const name of await readdir(path.join(root, dir))) {
            if (dir === 'assets/Skvoz' && !name.startsWith('decal_')) continue
            if (dir === 'assets/Preview' && !['cover.png','touch.png'].includes(name)) continue
            if (/\.(svg|js|ttf|txt|png)$/.test(name)) list.push(dir + '/' + name)
        }
    }
    return list
}

export async function build() {
    const list = await files()
    let bytes = 0
    for (const name of list) {
        const dest = path.join(out, name)
        await mkdir(path.dirname(dest), { recursive: true })
        await copyFile(path.join(root, name), dest)
        bytes += (await stat(dest)).size
    }
    console.log(`dist/ · ${list.length} files · ${(bytes / 1e6).toFixed(2)} MB`)
}

if (process.argv[1] === fileURLToPath(import.meta.url)) await build()
