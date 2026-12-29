import Phaser from '../lib/phaser.js'

import { records } from '../game/records.js'

const FONT = '"Comic Sans MS", "Marker Felt", cursive'

export default class Menu extends Phaser.Scene
{
    hasStarted = false

    constructor()
    {
        super({ key: 'menu' })
    }

    preload()
    {
        this.load.setBaseURL('assets/')
        this.load.image('paper-bg', 'Skvoz/paper_bg.png')
        this.load.image('platform-green', 'Skvoz/platform_green.png')
        this.load.image('platform-brown', 'Skvoz/platform_brown.png')
        this.load.image('platform-spring', 'Skvoz/platform_spring.png')
        this.load.image('star', 'Skvoz/star.png')
        this.load.image('player', 'Skvoz/player.png')
        this.load.image('wavy-divider', 'Skvoz/wavy_divider.png')
        this.load.audio('jump', 'Audio/phaseJump2.ogg')
        this.load.audio('collect', 'Audio/powerUp5.ogg')
        this.load.audio('music', 'Skvoz/music.mp3')
    }

    create()
    {
        this.add.tileSprite(240, 400, 480, 800, 'paper-bg')

        this.add.rectangle(240, 0, 480, 104, 0xc7d9e8, 0.72).setOrigin(0.5, 0)
        this.drawMarkerLine(0, 104, 480)
        const best = records()
        this.add.text(240, 46, `Рекорд  ${best.score}   ★ ${best.stars}`, {
            fontFamily: FONT, fontSize: '28px', color: '#111'
        }).setOrigin(0.5)

        this.add.text(240, 175, 'SKVOZ\nJUMP', {
            fontFamily: FONT,
            fontSize: '70px',
            color: '#111',
            align: 'center',
            stroke: '#ffffff',
            strokeThickness: 9
        }).setOrigin(0.5)

        this.add.image(240, 410, 'player').setScale(0.55).setAngle(-3)
        this.add.image(240, 600, 'platform-green').setScale(0.306)

        const play = this.add.text(240, 690, 'PLAY', {
            fontFamily: FONT,
            fontSize: '46px',
            color: '#111',
            stroke: '#ffffff',
            strokeThickness: 7
        }).setOrigin(0.5).setInteractive({ useHandCursor: true })

        this.add.text(240, 745, 'tap or press space', {
            fontFamily: FONT,
            fontSize: '22px',
            color: '#4a4a4a'
        }).setOrigin(0.5)

        play.on('pointerdown', () => this.startGame())
        this.input.once('pointerdown', () => this.startGame())
        this.input.keyboard.once('keydown-SPACE', () => this.startGame())
        this.input.keyboard.once('keydown-ENTER', () => this.startGame())
    }

    startGame()
    {
        if (this.hasStarted)
        {
            return
        }

        this.hasStarted = true
        this.scene.start('game', { startMusic: true })
    }

    drawMarkerLine(x, y, width)
    {
        const g = this.add.graphics()
        this.add.image(x + width * 0.5, y, 'wavy-divider').setDisplaySize(width, 18)
    }
}
