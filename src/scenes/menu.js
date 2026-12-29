import Phaser from '../lib/phaser.js'

import { records } from '../game/records.js'

import { readChallenge, leaveChallenge } from '../game/challenge.js'
import { screen, showBest } from './screen.js'

export default class Menu extends Phaser.Scene
{

    constructor()
    {
        super({ key: 'menu' })
    }

    preload() {
        this.load.setBaseURL('assets/')
        for (const kind of ['green', 'brown', 'spring']) {
            this.load.svg('platform-' + kind, 'ink/' + kind + '.svg')
        }
        this.load.svg('star', 'ink/star.svg')
        this.load.image('player', 'Skvoz/player.png')
        this.load.image('monster-nevalyashka', 'Skvoz/monster_nevalyashka.png')
        for (const name of ['crown', 'horseshoe', 'cloud', 'star_small', 'star_outline', 'horse', 'arrow', 'stamp', 'doll']) {
            this.load.image('decal-' + name.replace('_', '-'), 'Skvoz/decal_' + name + '.png')
        }
        this.load.audio('jump', 'Audio/phaseJump2.ogg')
        this.load.audio('collect', 'Audio/powerUp5.ogg')
        this.load.audio('music', 'Skvoz/music.mp3')
    }

    create() {
        document.querySelector('#loading').hidden = true
        const challenge = readChallenge(location.href)
        const best = records()
        const { panel, bind } = screen(this, 'menu', () => {
            this.scene.start('game', { ...challenge, startMusic: true })
        })
        showBest(panel, best)
        panel.querySelector('.target').textContent = challenge ? `Побей результат друга — ${challenge.target}` : ''
        panel.querySelector('.random').hidden = !challenge
        panel.querySelector('.play').textContent = challenge ? 'Принять вызов' : 'Играть'
        bind('.random', () => {
            leaveChallenge()
            this.scene.start('game', { startMusic: true })
        })
    }
}
