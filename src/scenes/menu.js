import Phaser from '../lib/phaser.js'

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
        this.load.svg('paper-bg', 'Skvoz/paper_bg.svg', { width: 480, height: 800 })
        this.load.svg('platform-green', 'Skvoz/platform_green.svg', { width: 150, height: 42 })
        this.load.svg('platform-brown', 'Skvoz/platform_brown.svg', { width: 150, height: 42 })
        this.load.svg('star', 'Skvoz/star.svg', { width: 64, height: 64 })
        this.load.image('player', 'Skvoz/player.png')
        this.load.audio('jump', 'Audio/phaseJump2.ogg')
        this.load.audio('collect', 'Audio/powerUp5.ogg')
        this.load.audio('music', 'Skvoz/music.wav')
    }

    create()
    {
        this.add.tileSprite(240, 400, 480, 800, 'paper-bg')

        this.add.rectangle(240, 0, 480, 104, 0xc7d9e8, 0.72).setOrigin(0.5, 0)
        this.drawMarkerLine(0, 104, 480)

        this.add.text(240, 175, 'SKVOZ\nJUMP', {
            fontFamily: FONT,
            fontSize: '70px',
            color: '#111',
            align: 'center',
            stroke: '#ffffff',
            strokeThickness: 9
        }).setOrigin(0.5)

        this.add.image(240, 410, 'player').setScale(0.62).setAngle(-3)
        this.add.image(240, 600, 'platform-green')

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
        g.lineStyle(5, 0x111111, 1)
        g.beginPath()
        g.moveTo(x, y)
        for (let i = 0; i <= width; i += 24)
        {
            g.lineTo(x + i, y + Phaser.Math.Between(-2, 2))
        }
        g.strokePath()
        g.lineStyle(2, 0x111111, 0.35)
        g.lineBetween(x, y + 6, x + width, y + 4)
    }
}
