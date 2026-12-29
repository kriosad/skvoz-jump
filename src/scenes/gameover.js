import Phaser from '../lib/phaser.js'

const FONT = '"Comic Sans MS", "Marker Felt", cursive'

export default class GameOver extends Phaser.Scene
{
    constructor()
    {
        super('game-over')
    }

    create()
    {
        const score = this.registry.get('final-score') || 0
        const stars = this.registry.get('final-stars') || 0

        this.add.tileSprite(240, 400, 480, 800, 'paper-bg')
        this.add.rectangle(240, 0, 480, 112, 0xc9dceb, 0.72).setOrigin(0.5, 0)
        this.markerLine(0, 112, 480)
        const best = this.registry.get('best')
        this.add.text(240, 55, `${best.improved ? 'Новый рекорд' : 'Рекорд'}  ${best.score}   ★ ${best.stars}`, {
            fontFamily: FONT, fontSize: '28px', color: '#111'
        }).setOrigin(0.5)

        const panel = this.add.graphics()
        panel.fillStyle(0xfffbef, 0.96)
        panel.lineStyle(5, 0x111111, 1)
        panel.fillRoundedRect(54, 185, 372, 410, 18)
        panel.strokeRoundedRect(54, 185, 372, 410, 18)

        this.add.text(240, 255, 'GAME OVER', {
            fontFamily: FONT,
            fontSize: '52px',
            color: '#111',
            stroke: '#fff',
            strokeThickness: 6
        }).setOrigin(0.5)

        this.add.text(240, 350, `score  ${score}`, {
            fontFamily: FONT,
            fontSize: '38px',
            color: '#111'
        }).setOrigin(0.5)

        this.add.image(176, 420, 'star').setScale(0.198)
        this.add.text(214, 400, `${stars}`, {
            fontFamily: FONT,
            fontSize: '42px',
            color: '#111'
        })

        const restart = this.add.text(240, 520, 'AGAIN', {
            fontFamily: FONT,
            fontSize: '44px',
            color: '#111',
            stroke: '#ffffff',
            strokeThickness: 7
        }).setOrigin(0.5).setInteractive({ useHandCursor: true })

        restart.on('pointerdown', () => this.restart())
        this.input.keyboard.once('keydown-SPACE', () => this.restart())
        this.input.keyboard.once('keydown-ENTER', () => this.restart())
    }

    restart()
    {
        this.scene.start('game', { startMusic: true })
    }

    markerLine(x, y, width)
    {
        const g = this.add.graphics()
        g.lineStyle(5, 0x111111, 1)
        g.beginPath()
        g.moveTo(x, y)
        for (let i = 0; i <= width; i += 22)
        {
            g.lineTo(x + i, y + Phaser.Math.Between(-2, 2))
        }
        g.strokePath()
        return g
    }
}
