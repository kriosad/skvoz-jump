import Phaser from '../lib/phaser.js'

import { DOODLES } from '../game/decor.js'
import { records } from '../game/records.js'

import { readChallenge, leaveChallenge } from '../game/challenge.js'
import { screen, showBest, startRun } from './screen.js'

export default class Menu extends Phaser.Scene
{

    constructor()
    {
        super({ key: 'menu' })
    }

    init(data) {
        this.challenge = readChallenge(location.href)
        this.hell = Boolean(this.challenge?.hell || data?.hell)
    }

    preload() {
        this.load.setBaseURL('assets/')
        for (const kind of ['green', 'brown', 'spring']) {
            this.load.svg('platform-' + kind, 'ink/' + kind + '.svg')
        }
        this.load.svg('star', 'ink/star.svg')
        this.load.image('player', 'Skvoz/player-ink.webp')
        this.load.image('monster-nevalyashka', 'Skvoz/doll-ink.webp')
        for (const kind of ['banana', 'flat', 'motor', 'spring']) {
            this.load.svg('hell-' + kind, 'hell/' + kind + '.svg')
        }
        for (const kind of ['hero', 'imp']) this.load.image('hell-' + kind, 'hell/' + kind + '.webp')
        for (const { key } of DOODLES) {
            this.load.svg('decal-' + key, 'ink/' + key + '.svg')
        }
        this.load.audio('jump', 'Audio/phaseJump2.ogg')
        this.load.audio('collect', 'Audio/powerUp5.ogg')
        if (!this.hell) this.load.audio('music', 'Skvoz/music.mp3')
    }

    create() {
        document.querySelector('#loading').hidden = true
        const { challenge, hell } = this
        document.body.classList.toggle('hell', hell)
        document.querySelector('meta[name=theme-color]').content = hell ? '#300f2f' : '#212c61'
        if (hell) {
            const { panel, bind } = screen(this, 'holiday', () => {
                startRun(this, { ...challenge, hell: true })
            })
            showBest(panel, records(true))
            panel.querySelector('.target').textContent = challenge
                ? 'Побей результат друга — ' + challenge.target : 'Целься в центр. Лава догоняет!'
            bind('.home', () => {
                leaveChallenge()
                this.scene.restart({ hell: false })
            })
            return
        }
        const best = records()
        const { panel, bind } = screen(this, 'menu', () => {
            startRun(this, { ...challenge })
        })
        showBest(panel, best)
        bind('.hell-link', () => this.scene.restart({ hell: true }))
        panel.querySelector('.target').textContent = challenge ? `Побей результат друга — ${challenge.target}` : ''
        panel.querySelector('.random').hidden = !challenge
        panel.querySelector('.play').textContent = challenge ? 'Принять вызов' : 'Играть'
        bind('.random', () => {
            leaveChallenge()
            startRun(this, {})
        })
    }
}
