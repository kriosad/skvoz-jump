import Phaser from '../lib/phaser.js'
import { touchesStar } from '../game/star.js'
import { recordRun, records } from '../game/records.js'
import { leaveChallenge } from '../game/challenge.js'

import { planDoodle, doodleOpacity } from '../game/decor.js'
import { course, WIDTH, HEIGHT } from '../game/course.js'
import { runner, step, STEP, FEET, STAR_POINTS, enemyX, hitsEnemy, hasFallen } from '../game/physics.js'
import { hellCourse, hellRunner, hellStep } from '../game/hell.js'
import { resort, sign, landingEffect } from './resort.js'

import { screen, playAdler } from './screen.js'
const JUMP_SOUND_VOLUME = 0.2048
const COLLECT_SOUND_VOLUME = 0.288

export default class Game extends Phaser.Scene
{
    constructor()
    {
        super({ key: 'game' })
    }

    init(data)
    {
        this.finished = false
        this.score = 0
        this.starsCollected = 0
        this.moveDirection = 0
        this.isPaused = false
        this.musicStarted = Boolean(data?.startMusic)
        this.seed = data?.seed ?? crypto.getRandomValues(new Uint32Array(1))[0]
        this.target = data?.target
        this.hell = Boolean(data?.hell)
        this.route = this.hell ? hellCourse(this.seed) : course(this.seed)
        this.hero = this.hell ? hellRunner() : runner()
        this.elapsed = 0
        this.accumulator = 0
        this.rows = []
        this.platforms = []
    }

    create()
    {
        this.cameras.main.setOrigin(0, 0).setZoom(this.scale.width / WIDTH)
        this.doodleCount = 0

        const key = this.hell ? 'hell-hero' : 'player'
        this.player = this.add.image(240, 610, key).setDisplaySize(82, 118).setDepth(5)
        this.twin = this.add.image(-240, 610, key).setDisplaySize(82, 118).setDepth(5)
        this.populate()
        this.createInput()
        this.createHud()
        if (this.hell) this.drawResort = resort(this)
        this.createAudio()
    }

    update(time, delta)
    {
        if (this.isPaused || this.finished) return
        const left = this.cursors.left.isDown || this.keys.A.isDown
        const right = this.cursors.right.isDown || this.keys.D.isDown
        const direction = Number(right) - Number(left) || this.moveDirection
        this.accumulator += Math.min(delta, 100) / 1000
        while (this.accumulator >= STEP && !this.finished) {
            this.accumulator -= STEP
            this.tick(direction)
        }
    }

    tick(direction)
    {
        const hero = this.hero
        this.elapsed += STEP
        const landing = this.hell ? hellStep(hero, direction, this.platforms, this.elapsed)
            : step(hero, direction, this.platforms)
        if (landing) this.bounce(landing)

        if (direction) this.player.setFlipX(direction < 0)
        this.player.setPosition(hero.x, hero.y).setRotation(direction * 0.105)
        this.twin.setPosition(hero.x + (hero.x < WIDTH / 2 ? WIDTH : -WIDTH), hero.y)
            .setFlipX(this.player.flipX).setRotation(this.player.rotation)
        this.cameras.main.scrollY = hero.scroll
        this.populate()
        let hit = false
        for (const row of this.rows) {
            if (row.kind === 'motor') row.image.x = row.x
            if (row.doodle) row.doodle.image.setAlpha(doodleOpacity(row.doodle, hero))
            if (row.enemy) {
                const enemy = row.enemy
                enemy.image.x = enemyX(enemy, this.elapsed)
                enemy.image.angle = (enemy.image.x - enemy.x) / enemy.range * 7
                hit ||= !(hero.auf > 0) && row.enemy.y - 45 < hero.scroll + HEIGHT && hitsEnemy(hero, row.enemy, this.elapsed)
            }
            if (row.star && row.star.y - 18 < (hero.lava ?? hero.scroll + HEIGHT) &&
                (touchesStar(this.player, row.star) || touchesStar(this.twin, row.star))) {
                this.collect(row.star)
                row.star = null
            }
        }
        if (this.hell) this.drawResort()
        this.score = Math.floor((610 - hero.highest) * 1.45) + this.starsCollected * STAR_POINTS + (hero.bonus ?? 0)
        if (this.scoreText.textContent !== String(this.score)) this.scoreText.textContent = this.score
        if (hit) this.finish('Неваляшка')
        else if (this.hell && hero.y + FEET >= hero.lava) this.finish('Лава')
        else if (hasFallen(hero)) this.finish('Падение')
    }

    populate()
    {
        const bottom = this.hero.scroll + HEIGHT
        while (this.rows.length && this.rows[0].y > bottom + 120) {
            const row = this.rows.shift()
            row.doodle?.image.destroy()
            row.star?.destroy()
            row.enemy?.image.destroy()
            row.image.destroy()
            row.spring?.image.destroy()
            this.platforms.splice(0, row.spring ? 2 : 1)
        }
        while (!this.rows.length || this.rows.at(-1).y > this.hero.scroll - 270) {
            const row = this.route.next().value
            this.rows.push(row)
            const below = this.rows.at(-2)
            if (below && this.hell) {
                if (below.index % 3 === 1) below.doodle = sign(this, below)
            } else if (below) {
                below.doodle = planDoodle(below, this.rows, this.seed, this.doodleCount)
                if (below.doodle) {
                    const d = below.doodle
                    d.image = this.add.image(d.x, d.y, 'decal-' + d.key)
                        .setDisplaySize(d.width, d.height).setAngle(d.angle).setDepth(-1)
                        .setAlpha(doodleOpacity(d, this.hero))
                    this.doodleCount++
                }
            }
            for (const p of row.spring ? [row, row.spring] : [row]) {
                const texture = (this.hell ? 'hell-' : 'platform-') + p.kind
                p.image = this.add.image(p.x, p.y, texture).setOrigin(0.5, this.hell ? .22 : 0)
                p.image.setScale(p.width / p.image.width)
                this.platforms.push(p)
            }
            if (row.star) {
                row.star = this.add.image(row.star.x, row.star.y, 'star').setDisplaySize(36, 35).setDepth(4)
            }
            if (row.enemy) {
                const warning = this.add.graphics().lineStyle(4, this.hell ? 0xffcc89 : 0xe44536)
                for (const side of [-1, 1]) {
                    warning.lineBetween(side * 32, -20, side * 43, -30)
                    warning.lineBetween(side * 36, -10, side * 48, -13)
                }
                const doll = this.add.image(0, 0, this.hell ? 'hell-imp' : 'monster-nevalyashka').setDisplaySize(66, 89)
                row.enemy.image = this.add.container(row.enemy.x, row.enemy.y, [warning, doll]).setDepth(3)
            }
        }
    }

    createInput()
    {
        this.cursors = this.input.keyboard.createCursorKeys()
        this.keys = this.input.keyboard.addKeys('A,D')

        this.input.on('pointerdown', pointer => this.setTouchDirection(pointer))
        this.input.on('pointermove', pointer =>
        {
            if (pointer.isDown)
            {
                this.setTouchDirection(pointer)
            }
        })
        this.input.on('pointerup', () => { this.moveDirection = 0 })
        this.input.on('pointerupoutside', () => { this.moveDirection = 0 })
        const shortcut = event => {
            if (event.repeat || event.ctrlKey || event.metaKey || event.altKey) return
            if (event.code === 'KeyP') this.togglePause()
        }
        const pause = () => {
            if (!this.isPaused && !this.finished) this.togglePause()
        }
        window.addEventListener('keydown', shortcut)
        window.addEventListener('blur', pause)
        this.events.once('shutdown', () => {
            window.removeEventListener('keydown', shortcut)
            window.removeEventListener('blur', pause)
        })
    }

    createHud()
    {
        const { panel, bind } = screen(this, 'hud', () => this.togglePause())
        this.overlay = panel.querySelector('.overlay')
        this.overlay.hidden = true
        this.scoreText = panel.querySelector('.points b')
        this.scoreText.textContent = '0'
        this.starsText = panel.querySelector('.count')
        this.starsText.textContent = '0'
        panel.querySelector('.goal').textContent = this.target == null ? 'Рекорд ' + records(this.hell).score : 'Цель ' + this.target
        bind('.pause', () => this.togglePause())
        bind('.home', () => {
            recordRun(this.score, this.starsCollected, this.hell)
            if (this.hell) leaveChallenge()
            this.tweens.resumeAll()
            this.scene.start('menu', { hell: false })
        })
    }

    createAudio()
    {
        this.gameMusic = null
        if (this.hell) {
            const track = document.querySelector('#adler')
            this.gameMusic = { pause: () => track.pause(), resume: playAdler }
            this.events.once('shutdown', () => track.pause())
            return
        }
        if (this.cache.audio.exists('music'))
        {
            this.gameMusic = this.sound.add('music', { loop: true, volume: 0.42 })
            this.events.once('shutdown', () => this.gameMusic?.destroy())
            if (this.musicStarted)
            {
                this.gameMusic.play()
            }
        }
    }

    bounce(platform)
    {
        if (this.cache.audio.exists('jump')) this.sound.play('jump', { volume: JUMP_SOUND_VOLUME })
        const image = platform.image
        if (this.hell) landingEffect(this, platform)
        else if (platform.kind === 'spring') this.caption(platform.x, platform.y, 'АУФ!')
        if (platform.broken) {
            this.tweens.add({ targets: image, alpha: 0, y: image.y + 26, angle: 12, duration: 160 })
        } else {
            this.tweens.add({
                targets: image, scaleY: image.scaleY * (platform.kind === 'spring' ? 0.55 : 0.83),
                yoyo: true, duration: 85
            })
        }
    }

    caption(x, y, text)
    {
        const pad = this.hell ? 85 : 50
        const label = this.add.text(Phaser.Math.Clamp(x, pad, WIDTH - pad), y - 25, text, {
            fontFamily: 'Russo, sans-serif', fontSize: this.hell ? '24px' : '30px', color: this.hell ? '#fff098' : '#264c99',
            stroke: this.hell ? '#310c29' : '#fff', strokeThickness: 6
        }).setAngle(-9).setOrigin(0.5).setDepth(6)
        this.tweens.add({ targets: label, y: y - 120, alpha: 0, duration: 620, onComplete: () => label.destroy() })
    }

    collect(star)
    {
        this.starsText.textContent = ++this.starsCollected
        this.caption(star.x, star.y, '+' + STAR_POINTS)
        this.tweens.add({
            targets: star, y: star.y - 44, alpha: 0, angle: 75, duration: 210,
            onComplete: () => star.destroy()
        })
        if (this.cache.audio.exists('collect')) this.sound.play('collect', { volume: COLLECT_SOUND_VOLUME })
    }

    finish(reason)
    {
        if (this.finished) return
        this.finished = true
        this.registry.set('best', recordRun(this.score, this.starsCollected, this.hell))
        this.registry.set('final-score', this.score)
        this.registry.set('final-stars', this.starsCollected)
        const { jumps, perfects, maxCombo, repeats } = this.hero
        const stats = { jumps, perfects, maxCombo, repeats, time: this.elapsed.toFixed(1), reason }
        this.scene.start('game-over', { seed: this.seed, target: this.target, hell: this.hell, stats })
    }

    setTouchDirection(pointer)
    {
        if (pointer.y < this.scale.height * 0.108 || this.isPaused)
        {
            return
        }

        this.moveDirection = pointer.x < this.scale.width * 0.5 ? -1 : 1
    }

    togglePause()
    {
        this.isPaused = !this.isPaused
        this.moveDirection = 0
        if (this.isPaused) this.tweens.pauseAll()
        else this.tweens.resumeAll()
        this.overlay.hidden = !this.isPaused

        if (this.gameMusic)
        {
            if (this.isPaused)
            {
                this.gameMusic.pause()
            }
            else if (this.musicStarted)
            {
                this.gameMusic.resume()
            }
        }
    }
}
