import Phaser from '../lib/phaser.js'
import { touchesStar } from '../game/star.js'
import { recordRun, records } from '../game/records.js'

import { course, WIDTH, HEIGHT } from '../game/course.js'
import { runner, step, STEP, STAR_POINTS, enemyX, hitsEnemy, hasFallen } from '../game/physics.js'

import { screen } from './screen.js'
const JUMP_SOUND_VOLUME = 0.2048
const COLLECT_SOUND_VOLUME = 0.288
const DECAL_KEYS = [
    'decal-crown',
    'decal-horseshoe',
    'decal-cloud',
    'decal-star-small',
    'decal-star-outline',
    'decal-arrow',
    'decal-doll',
    'decal-horse',
    'decal-stamp'
]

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
        this.route = course(this.seed)
        this.hero = runner()
        this.elapsed = 0
        this.accumulator = 0
        this.rows = []
        this.platforms = []
    }

    create()
    {
        this.cameras.main.setOrigin(0, 0).setZoom(this.scale.width / WIDTH)
        this.doodles = this.add.group()
        this.addDoodle(100, 494, 'decal-stamp')
        for (let i = 0; i < 8; i++) {
            this.addDoodle(i % 2 ? 110 : 358, 720 - i * 142, DECAL_KEYS[i])
        }

        this.player = this.add.image(240, 610, 'player').setDisplaySize(82, 118).setDepth(5)
        this.twin = this.add.image(-240, 610, 'player').setDisplaySize(82, 118).setDepth(5)
        this.populate()
        this.createInput()
        this.createHud()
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
        const landing = step(hero, direction, this.platforms)
        if (landing) this.bounce(landing)

        if (direction) this.player.setFlipX(direction < 0)
        this.player.setPosition(hero.x, hero.y).setRotation(direction * 0.105)
        this.twin.setPosition(hero.x + (hero.x < WIDTH / 2 ? WIDTH : -WIDTH), hero.y)
            .setFlipX(this.player.flipX).setRotation(this.player.rotation)
        this.cameras.main.scrollY = hero.scroll
        this.recycleDecor()
        this.populate()
        let hit = false
        for (const row of this.rows) {
            if (row.enemy) {
                const enemy = row.enemy
                enemy.image.x = enemyX(enemy, this.elapsed)
                enemy.image.angle = (enemy.image.x - enemy.x) / enemy.range * 7
                hit ||= row.enemy.y - 45 < hero.scroll + HEIGHT && hitsEnemy(hero, row.enemy, this.elapsed)
            }
            if (row.star && row.star.y - 18 < hero.scroll + HEIGHT &&
                (touchesStar(this.player, row.star) || touchesStar(this.twin, row.star))) {
                this.collect(row.star)
                row.star = null
            }
        }
        this.score = Math.floor((610 - hero.highest) * 1.45) + this.starsCollected * STAR_POINTS
        if (this.scoreText.textContent !== String(this.score)) this.scoreText.textContent = this.score
        if (hit || hasFallen(hero)) this.finish()
    }

    populate()
    {
        const bottom = this.hero.scroll + HEIGHT
        while (this.rows.length && this.rows[0].y > bottom + 120) {
            const row = this.rows.shift()
            row.star?.destroy()
            row.enemy?.image.destroy()
            row.image.destroy()
            row.spring?.image.destroy()
            this.platforms.splice(0, row.spring ? 2 : 1)
        }
        while (!this.rows.length || this.rows.at(-1).y > this.hero.scroll - 270) {
            const row = this.route.next().value
            this.rows.push(row)
            for (const p of row.spring ? [row, row.spring] : [row]) {
                p.image = this.add.image(p.x, p.y, 'platform-' + p.kind).setOrigin(0.5, 0)
                p.image.setScale(p.width / p.image.width)
                this.platforms.push(p)
            }
            if (row.star) {
                row.star = this.add.image(row.star.x, row.star.y, 'star').setDisplaySize(36, 35).setDepth(4)
            }
            if (row.enemy) {
                const warning = this.add.graphics().lineStyle(4, 0xe44536)
                for (const side of [-1, 1]) {
                    warning.lineBetween(side * 32, -20, side * 43, -30)
                    warning.lineBetween(side * 36, -10, side * 48, -13)
                }
                const doll = this.add.image(0, 0, 'monster-nevalyashka').setDisplaySize(66, 89)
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
        panel.querySelector('.goal').textContent = this.target == null ? 'Рекорд ' + records().score : 'Цель ' + this.target
        bind('.pause', () => this.togglePause())
        bind('.home', () => {
            recordRun(this.score, this.starsCollected)
            this.tweens.resumeAll()
            this.scene.start('menu')
        })
    }

    createAudio()
    {
        this.gameMusic = null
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
        if (platform.kind === 'spring') this.caption(platform.x, platform.y, 'АУФ!')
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
        const label = this.add.text(Phaser.Math.Clamp(x, 50, WIDTH - 50), y - 25, text, {
            fontFamily: 'Russo, sans-serif', fontSize: '30px', color: '#264c99',
            stroke: '#fff', strokeThickness: 6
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

    finish()
    {
        if (this.finished) return
        this.finished = true
        this.registry.set('best', recordRun(this.score, this.starsCollected))
        this.registry.set('final-score', this.score)
        this.registry.set('final-stars', this.starsCollected)
        this.scene.start('game-over', { seed: this.seed, target: this.target })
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

    recycleDecor()
    {
        const scrollY = this.cameras.main.scrollY
        this.doodles.children.iterate(child =>
        {
            if (child.y < scrollY + HEIGHT + 90)
            {
                return
            }

            child.x = Phaser.Math.Between(38, 442)
            child.y = scrollY - Phaser.Math.Between(70, 210)
            child.setAngle(Phaser.Math.Between(-8, 8))
        })
    }

    addDoodle(x, y, forcedKey = null)
    {
        const key = forcedKey || Phaser.Utils.Array.GetRandom(DECAL_KEYS)
        const decal = this.add.image(x, y, key)
            .setDepth(-1)
            .setAlpha(key === 'decal-stamp' ? 0.59 : 0.43)
            .setScale(this.getDecalScale(key))
            .setAngle(Phaser.Math.Between(-7, 7))
        this.doodles.add(decal)
    }

    getDecalScale(key)
    {
        if (key === 'decal-horse')
        {
            return 0.25
        }
        if (key === 'decal-stamp')
        {
            return 0.32
        }
        if (key.includes('star'))
        {
            return 0.28
        }
        return 0.29
    }

}
