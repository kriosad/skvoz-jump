import Phaser from './lib/phaser.js'
import Menu from './scenes/menu.js'
import Game from './scenes/game.js'
import GameOver from './scenes/gameover.js'


export default new Phaser.Game(
    {
        type: Phaser.AUTO,
        width: 480,
        height: 800,
        backgroundColor: '#202126',
        scene: [Menu, Game, GameOver],
        scale: {
            mode: Phaser.Scale.FIT,
            autoCenter: Phaser.Scale.CENTER_BOTH
        },
        physics: {
            default: 'arcade',
            arcade: {
                gravity: {
                    y: 900
                },
                debug: false
            }
        }
    });
