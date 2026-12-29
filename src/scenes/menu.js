import Phaser from '../lib/phaser.js'

import { records } from '../game/records.js'

import { readChallenge, leaveChallenge } from '../game/challenge.js'
import { screen } from './screen.js'

export default class Menu extends Phaser.Scene
{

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

    create() {
        const challenge = readChallenge(location.href)
        const best = records()
        const { panel, bind } = screen(this, 'menu', () => {
            this.scene.start('game', { ...challenge, startMusic: true })
        })
        panel.querySelector('.best').textContent = `Рекорд  ${best.score}  ·  ★ ${best.stars}`
        panel.querySelector('.target').textContent = challenge ? `Побей результат друга — ${challenge.target}` : ''
        panel.querySelector('.random').hidden = !challenge
        panel.querySelector('.play').textContent = challenge ? 'Принять вызов' : 'Играть'
        bind('.random', () => {
            leaveChallenge()
            this.scene.start('game', { startMusic: true })
        })
    }
}
