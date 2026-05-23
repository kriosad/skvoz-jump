import { access, readFile, stat } from 'node:fs/promises'
import { fileURLToPath } from 'node:url'
import path from 'node:path'

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..')

const requiredFiles = [
    'index.html',
    'src/main.js',
    'src/scenes/menu.js',
    'src/scenes/game.js',
    'src/scenes/gameover.js',
    'src/game/star.js',
    'src/lib/phaser-3.60.0.js',
    'assets/Skvoz/player.png',
    'assets/Skvoz/paper_bg.svg',
    'assets/Skvoz/platform_green.svg',
    'assets/Skvoz/platform_brown.svg',
    'assets/Skvoz/star.svg',
    'assets/Skvoz/music.mp3'
]

const requiredSourceMarkers = [
    ['index.html', 'src/lib/phaser-3.60.0.js'],
    ['src/main.js', 'scene: [Menu, Game, GameOver]'],
    ['src/main.js', 'Phaser.Scale.FIT'],
    ['src/scenes/menu.js', "this.scene.start('game'"],
    ['src/scenes/game.js', "this.load.image('player', 'Skvoz/player.png')"],
    ['src/scenes/game.js', "this.load.svg('star', 'Skvoz/star.svg'"],
    ['src/scenes/game.js', 'this.input.on(\'pointerdown\''],
    ['src/scenes/game.js', 'this.registry.set(\'final-score\''],
    ['src/scenes/game.js', 'this.registry.set(\'final-stars\''],
    ['src/scenes/game.js', 'MAX_REACHABLE_DX'],
    ['src/scenes/game.js', 'findHighestActivePlatform'],
    ['src/scenes/game.js', 'getReachablePlatformX'],
    ['src/scenes/gameover.js', "this.scene.start('game'"]
]

for (const file of requiredFiles)
{
    const fullPath = path.join(root, file)
    await access(fullPath)
    const info = await stat(fullPath)
    if (info.size === 0)
    {
        throw new Error(`${file} is empty`)
    }
}

for (const [file, marker] of requiredSourceMarkers)
{
    const text = await readFile(path.join(root, file), 'utf8')
    if (!text.includes(marker))
    {
        throw new Error(`${file} is missing marker: ${marker}`)
    }
}

console.log(`Smoke test passed: ${requiredFiles.length} files and ${requiredSourceMarkers.length} source markers verified.`)
