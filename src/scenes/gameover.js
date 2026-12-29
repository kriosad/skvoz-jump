import Phaser from '../lib/phaser.js'
import { leaveChallenge, shareRun } from '../game/challenge.js'
import { screen, showBest } from './screen.js'

export default class GameOver extends Phaser.Scene {
    constructor() {
        super('game-over')
    }

    create({ seed, target }) {
        const score = this.registry.get('final-score')
        const stars = this.registry.get('final-stars')
        const best = this.registry.get('best')
        const { panel, bind } = screen(this, 'result', () => {
            this.scene.start('game', { seed, target, startMusic: true })
        })
        panel.querySelector('h2').textContent = best.improved ? 'Новый рекорд!' : 'Допрыгался!'
        panel.querySelector('.approved').hidden = !best.improved
        panel.querySelector('.score').textContent = score
        showBest(panel, best)
        panel.querySelector('.stars').textContent = stars
        panel.querySelector('.target').textContent = target == null ? '' :
            score > target ? `Вызов выигран! Цель — ${target}` :
            score === target ? `Ничья! Нужно ещё 1 очко` : `До победы — ${target - score + 1}`
        const status = panel.querySelector('.status')
        status.textContent = ''
        bind('.share', () => shareRun(seed, score, status))
        bind('.random', () => {
            leaveChallenge()
            this.scene.start('game', { startMusic: true })
        })
        bind('.home', () => this.scene.start('menu'))
    }
}
