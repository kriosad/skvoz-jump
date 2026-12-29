import Phaser from './lib/phaser.js'
import Menu from './scenes/menu.js'
import Game from './scenes/game.js'
import GameOver from './scenes/gameover.js'

// Keep simulation coordinates at 480 × 800 while using the full sprite detail on HiDPI screens.
const density = window.devicePixelRatio > 1 ? 2 : 1

export default new Phaser.Game({
    type: Phaser.CANVAS,
    parent: 'stage',
    width: 480 * density,
    height: 800 * density,
    transparent: true,
    scene: [Menu, Game, GameOver],
    scale: {
        mode: Phaser.Scale.FIT,
        autoCenter: Phaser.Scale.NO_CENTER
    }
})
