import Phaser from '../lib/phaser.js'
import { leaveChallenge, shareRun } from '../game/challenge.js'
import { screen, showBest } from './screen.js'
import { ticketClass } from '../game/hell.js'

export default class GameOver extends Phaser.Scene {
    constructor() {
        super('game-over')
    }

    create({ seed, target, hell, stats }) {
        const score = this.registry.get('final-score')
        const stars = this.registry.get('final-stars')
        const best = this.registry.get('best')
        const { panel, bind } = screen(this, 'result', () => {
            this.scene.start('game', { seed, target, hell, startMusic: true })
        })
        panel.querySelector('h2').textContent = hell ? 'Путёвка сгорела!' : best.improved ? 'Новый рекорд!' : 'Допрыгался!'
        if (hell) {
            const { rank, title } = ticketClass(score)
            panel.querySelector('.rank strong').textContent = rank
            panel.querySelector('.rank span').textContent = title
            const { jumps, perfects, maxCombo, repeats, time, reason } = stats
            const accuracy = jumps ? Math.round(perfects / jumps * 100) : 0
            const statsPanel = panel.querySelector('.stats')
            statsPanel.replaceChildren()
            for (const [label, value] of [['Время', time + ' с'], ['Идеально', accuracy + '%'], ['Серия', maxCombo]]) {
                const stat = document.createElement('span')
                const number = document.createElement('b')
                number.textContent = value
                stat.append(label, number)
                statsPanel.append(stat)
            }
            const note = document.createElement('small')
            note.textContent = `${reason} · Идеальных ${perfects} из ${jumps} · Повторов ${repeats}`
            statsPanel.append(note)
        }
        panel.querySelector('.approved').hidden = !best.improved
        panel.querySelector('.score').textContent = score
        showBest(panel, best)
        panel.querySelector('.stars').textContent = stars
        panel.querySelector('.target').textContent = target == null ? '' :
            score > target ? `Вызов выигран! Цель — ${target}` :
            score === target ? `Ничья! Нужно ещё 1 очко` : `До победы — ${target - score + 1}`
        const status = panel.querySelector('.status')
        status.textContent = ''
        bind('.share', () => shareRun(seed, score, status, hell))
        bind('.random', () => {
            leaveChallenge()
            this.scene.start('game', { hell, startMusic: true })
        })
        bind('.home', () => {
            if (hell) leaveChallenge()
            this.scene.start('menu', { hell: false })
        })
    }
}
