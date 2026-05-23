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
    'assets/Skvoz/paper_bg.png',
    'assets/Skvoz/platform_green.png',
    'assets/Skvoz/platform_brown.png',
    'assets/Skvoz/platform_spring.png',
    'assets/Skvoz/star.png',
    'assets/Skvoz/pause_icon.png',
    'assets/Skvoz/wavy_divider.png',
    'assets/Skvoz/monster_nevalyashka.png',
    'assets/Skvoz/decal_horseshoe.png',
    'assets/Skvoz/decal_star_small.png',
    'assets/Skvoz/decal_star_outline.png',
    'assets/Skvoz/decal_stamp.png',
    'assets/Skvoz/decal_doll.png',
    'assets/Skvoz/music.mp3'
]

const requiredSourceMarkers = [
    ['index.html', 'src/lib/phaser-3.60.0.js'],
    ['src/main.js', 'scene: [Menu, Game, GameOver]'],
    ['src/main.js', 'Phaser.Scale.FIT'],
    ['src/scenes/menu.js', "this.scene.start('game'"],
    ['src/scenes/game.js', "this.load.image('player', 'Skvoz/player.png')"],
    ['src/scenes/game.js', "this.load.image('star', 'Skvoz/star.png'"],
    ['src/scenes/game.js', "this.load.image('platform-spring', 'Skvoz/platform_spring.png')"],
    ['src/scenes/game.js', "this.load.image('monster-nevalyashka', 'Skvoz/monster_nevalyashka.png')"],
    ['src/scenes/game.js', "this.load.image('decal-horseshoe', 'Skvoz/decal_horseshoe.png')"],
    ['src/scenes/game.js', "this.load.image('decal-stamp', 'Skvoz/decal_stamp.png')"],
    ['src/scenes/game.js', 'DECAL_KEYS'],
    ['src/scenes/game.js', "this.addDoodle(118, -180, 'decal-stamp')"],
    ['src/scenes/game.js', 'getDecalScale'],
    ['src/scenes/game.js', 'this.input.on(\'pointerdown\''],
    ['src/scenes/game.js', 'this.registry.set(\'final-score\''],
    ['src/scenes/game.js', 'this.registry.set(\'final-stars\''],
    ['src/scenes/game.js', 'SPRING_JUMP_SPEED'],
    ['src/scenes/game.js', 'handleEnemyHit'],
    ['src/scenes/game.js', 'PLATFORM_BODY_OFFSET_Y'],
    ['src/scenes/game.js', 'platform.refreshBody()'],
    ['src/scenes/game.js', 'PLAYER_SCALE_UP'],
    ['src/scenes/game.js', 'PLATFORM_SCALE'],
    ['src/scenes/game.js', 'STAR_SCALE'],
    ['src/scenes/game.js', 'MAX_REACHABLE_DX'],
    ['src/scenes/game.js', 'CROSS_SCREEN_CHANCE'],
    ['src/scenes/game.js', 'WRAP_PLATFORM_CHANCE'],
    ['src/scenes/game.js', 'getNextPlatformSpot'],
    ['src/scenes/game.js', 'getCrossScreenPlatformSpot'],
    ['src/scenes/game.js', 'getWrapPlatformSpot'],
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
