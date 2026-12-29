import Phaser from '../lib/phaser.js'
import { touchesStar } from '../game/star.js'
import { recordRun } from '../game/records.js'

import { course, WIDTH, HEIGHT } from '../game/course.js'
import { runner, step, STEP, STAR_POINTS, enemyX, hitsEnemy, hasFallen } from '../game/physics.js'

const FONT = '"Comic Sans MS", "Marker Felt", cursive'
const HUD_STAR_SCALE = 0.198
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

    preload()
    {
        this.load.setBaseURL('assets/')
        this.load.image('paper-bg', 'Skvoz/paper_bg.png')
        this.load.image('platform-green', 'Skvoz/platform_green.png')
        this.load.image('platform-brown', 'Skvoz/platform_brown.png')
        this.load.image('platform-spring', 'Skvoz/platform_spring.png')
        this.load.image('star', 'Skvoz/star.png')
        this.load.image('player', 'Skvoz/player.png')
        this.load.image('pause-icon', 'Skvoz/pause_icon.png')
        this.load.image('wavy-divider', 'Skvoz/wavy_divider.png')
        this.load.image('monster-nevalyashka', 'Skvoz/monster_nevalyashka.png')
        this.load.image('decal-crown', 'Skvoz/decal_crown.png')
        this.load.image('decal-horseshoe', 'Skvoz/decal_horseshoe.png')
        this.load.image('decal-cloud', 'Skvoz/decal_cloud.png')
        this.load.image('decal-star-small', 'Skvoz/decal_star_small.png')
        this.load.image('decal-star-outline', 'Skvoz/decal_star_outline.png')
        this.load.image('decal-horse', 'Skvoz/decal_horse.png')
        this.load.image('decal-arrow', 'Skvoz/decal_arrow.png')
        this.load.image('decal-stamp', 'Skvoz/decal_stamp.png')
        this.load.image('decal-doll', 'Skvoz/decal_doll.png')
        this.load.audio('jump', 'Audio/phaseJump2.ogg')
        this.load.audio('collect', 'Audio/powerUp5.ogg')
        this.load.audio('music', 'Skvoz/music.mp3')
    }

    create()
    {
        this.background = this.add.tileSprite(240, 400, WIDTH, HEIGHT, 'paper-bg').setScrollFactor(0).setDepth(-5)
        this.doodles = this.add.group()
        this.addDoodle(118, -180, 'decal-stamp')
        for (let i = 0; i < 9; i++) this.addDoodle(Phaser.Math.Between(42, 438), 160 - i * 185)

        this.player = this.add.image(240, 610, 'player').setScale(0.29).setDepth(5)
        this.twin = this.add.image(-240, 610, 'player').setScale(0.29).setDepth(5)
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
        this.recycleDecor()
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
        this.background.tilePositionY = hero.scroll * 0.45
        this.populate()
        let hit = false
        for (const row of this.rows) {
            if (row.enemy) {
                row.enemy.image.x = enemyX(row.enemy, this.elapsed)
                hit ||= row.enemy.y - 45 < hero.scroll + HEIGHT && hitsEnemy(hero, row.enemy, this.elapsed)
            }
            if (row.star && row.star.y - 18 < hero.scroll + HEIGHT &&
                (touchesStar(this.player, row.star) || touchesStar(this.twin, row.star))) {
                this.collect(row.star)
                row.star = null
            }
        }
        this.score = Math.floor((610 - hero.highest) * 1.45) + this.starsCollected * STAR_POINTS
        this.scoreText.setText(String(this.score))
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
                row.enemy.image = this.add.image(row.enemy.x, row.enemy.y, 'monster-nevalyashka')
                    .setDisplaySize(66, 89).setDepth(3)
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
            if (event.code === 'KeyM') this.toggleMute()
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
        this.hud = this.add.container(0, 0).setScrollFactor(0).setDepth(20)

        const shade = this.add.rectangle(240, 0, 480, 116, 0xc9dceb, 0.8).setOrigin(0.5, 0)
        this.hud.add(shade)
        this.hud.add(this.add.image(240, 114, 'wavy-divider').setDisplaySize(480, 18))

        this.scoreText = this.add.text(28, 22, '0', {
            fontFamily: FONT,
            fontSize: '48px',
            color: '#111',
            stroke: '#fff',
            strokeThickness: 4
        })
        this.hud.add(this.scoreText)
        if (this.target != null) {
            this.hud.add(this.add.text(160, 70, 'Цель ' + this.target, {
                fontFamily: FONT, fontSize: '22px', color: '#111'
            }))
        }

        this.starIcon = this.add.image(50, 88, 'star').setScale(HUD_STAR_SCALE)
        this.starsText = this.add.text(82, 68, '0', {
            fontFamily: FONT,
            fontSize: '36px',
            color: '#111',
            stroke: '#fff',
            strokeThickness: 4
        })
        this.hud.add([this.starIcon, this.starsText])

        this.pauseButton = this.add.image(402, 60, 'pause-icon').setScale(0.32).setInteractive({ useHandCursor: true })
        this.pauseButton.on('pointerdown', () => this.togglePause())

        this.muteButton = this.add.text(436, 35, '♪', {
            fontFamily: FONT,
            fontSize: '34px',
            color: '#111',
            stroke: '#fff',
            strokeThickness: 4
        }).setInteractive({ useHandCursor: true })
        this.muteButton.on('pointerdown', () => this.toggleMute())

        this.pauseLabel = this.add.text(240, 370, 'PAUSED', {
            fontFamily: FONT,
            fontSize: '58px',
            color: '#111',
            stroke: '#fff',
            strokeThickness: 7
        }).setOrigin(0.5).setVisible(false)

        this.hud.add([this.pauseButton, this.muteButton, this.pauseLabel])
    }

    createAudio()
    {
        this.gameMusic = null
        if (this.cache.audio.exists('music'))
        {
            this.gameMusic = this.sound.add('music', { loop: true, volume: 0.42 })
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
        if (platform.broken) {
            this.tweens.add({ targets: image, alpha: 0, y: image.y + 26, angle: 12, duration: 160 })
        } else {
            this.tweens.add({
                targets: image, scaleY: image.scaleY * (platform.kind === 'spring' ? 0.55 : 0.83),
                yoyo: true, duration: 85
            })
        }
    }

    collect(star)
    {
        this.starsText.setText(String(++this.starsCollected))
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
        this.gameMusic?.destroy()
        this.scene.start('game-over', { seed: this.seed, target: this.target })
    }

    setTouchDirection(pointer)
    {
        if (pointer.y < 126)
        {
            return
        }

        this.moveDirection = pointer.x < WIDTH * 0.5 ? -1 : 1
    }

    togglePause()
    {
        this.isPaused = !this.isPaused
        this.moveDirection = 0
        if (this.isPaused) this.tweens.pauseAll()
        else this.tweens.resumeAll()
        this.pauseLabel.setVisible(this.isPaused)
        this.pauseButton.setAlpha(this.isPaused ? 0.55 : 1)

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

    toggleMute()
    {
        this.sound.mute = !this.sound.mute
        this.muteButton.setText(this.sound.mute ? '×' : '♪')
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
            .setAlpha(key === 'decal-stamp' ? 0.24 : 0.2)
            .setScale(this.getDecalScale(key))
            .setAngle(Phaser.Math.Between(-7, 7))
        this.doodles.add(decal)
    }

    getDecalScale(key)
    {
        if (key === 'decal-horse')
        {
            return 0.17
        }
        if (key === 'decal-stamp')
        {
            return 0.21
        }
        if (key.includes('star'))
        {
            return 0.28
        }
        return 0.22
    }

}
