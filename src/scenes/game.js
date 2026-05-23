import Phaser from '../lib/phaser.js'
import Star from '../game/star.js'

const FONT = '"Comic Sans MS", "Marker Felt", cursive'
const GAME_WIDTH = 480
const GAME_HEIGHT = 800
const PLAYER_SPEED = 265
const JUMP_SPEED = -690
const SPRING_JUMP_SPEED = -940
const PLAYER_SCALE_UP = 0.29
const PLAYER_SCALE_DOWN = 0.277
const PLATFORM_SCALE = 0.306
const SPRING_PLATFORM_SCALE = 0.288
const STAR_SCALE = 0.162
const HUD_STAR_SCALE = 0.198
const MIN_PLATFORM_X = 62
const MAX_PLATFORM_X = 418
const MAX_REACHABLE_DX = 155
const CROSS_SCREEN_CHANCE = 0.24
const WRAP_PLATFORM_CHANCE = 0.14
const MIN_PLATFORM_GAP = 92
const MAX_PLATFORM_GAP = 128
const CROSS_MIN_PLATFORM_GAP = 70
const CROSS_MAX_PLATFORM_GAP = 94
const PLATFORM_BODY_WIDTH = 268
const PLATFORM_BODY_HEIGHT = 14
const PLATFORM_BODY_OFFSET_X = 84
const PLATFORM_BODY_OFFSET_Y = 81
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
    score = 0
    starsCollected = 0
    startY = 0
    highestY = 0
    moveDirection = 0
    isPaused = false
    musicStarted = false
    nextEnemyScore = 900

    constructor()
    {
        super({ key: 'game' })
    }

    init(data)
    {
        this.score = 0
        this.starsCollected = 0
        this.moveDirection = 0
        this.isPaused = false
        this.musicStarted = Boolean(data?.startMusic)
        this.nextEnemyScore = 900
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
        this.createWorld()
        this.createPlayer()
        this.createStars()
        this.createInput()
        this.createHud()
        this.createAudio()
    }

    update()
    {
        if (this.isPaused)
        {
            return
        }

        this.recyclePlatforms()
        this.recycleEnemies()
        this.recycleDecor()
        this.updateControls()
        this.updatePlayerPose()
        this.horizontalWrap(this.player)
        this.updateScore()
        this.checkGameOver()
    }

    createWorld()
    {
        this.background = this.add.tileSprite(240, 400, 480, 800, 'paper-bg')
            .setScrollFactor(0)
            .setDepth(-5)

        this.doodles = this.add.group()
        this.addDoodle(118, -180, 'decal-stamp')
        for (let i = 0; i < 9; i++)
        {
            this.addDoodle(Phaser.Math.Between(42, 438), 160 - i * 185)
        }

        this.platforms = this.physics.add.staticGroup()
        const platformRows = [700, 570, 445, 320, 195, 70]
        let lastX = 240
        platformRows.forEach((y, index) =>
        {
            const x = index === 0 ? lastX : this.getReachablePlatformX(lastX)
            this.spawnPlatform(x, y, false)
            lastX = x
        })
    }

    createPlayer()
    {
        this.player = this.physics.add.sprite(240, 610, 'player').setScale(PLAYER_SCALE_UP)
        this.player.setDepth(5)
        this.player.setDragX(1100)
        this.player.setMaxVelocity(PLAYER_SPEED, 900)
        this.player.body.checkCollision.up = false
        this.player.body.checkCollision.left = false
        this.player.body.checkCollision.right = false
        this.player.body.setSize(132, 190)
        this.player.body.setOffset(75, 190)

        this.startY = this.player.y
        this.highestY = this.player.y

        this.physics.add.collider(this.player, this.platforms, this.handlePlatformCollision, undefined, this)
        this.enemies = this.physics.add.group({ allowGravity: false, immovable: true })
        this.physics.add.overlap(this.player, this.enemies, this.handleEnemyHit, undefined, this)

        this.cameras.main.startFollow(this.player, false, 0, 1)
        this.cameras.main.setDeadzone(GAME_WIDTH * 1.5, 170)
        this.cameras.main.setBounds(0, -200000, GAME_WIDTH, 200800)
    }

    createStars()
    {
        this.stars = this.physics.add.group({ classType: Star, allowGravity: false })
        this.physics.add.overlap(this.player, this.stars, this.handleCollectStar, undefined, this)

        this.platforms.getChildren().slice(1).forEach(platform =>
        {
            if (Phaser.Math.FloatBetween(0, 1) < 0.55)
            {
                this.addStarAbove(platform)
            }
        })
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
        this.input.keyboard.on('keydown-P', () => this.togglePause())
        this.input.keyboard.on('keydown-M', () => this.toggleMute())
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

    spawnPlatform(x, y, allowBrown = true)
    {
        const kind = this.pickPlatformKind(allowBrown)
        const key = this.getPlatformTexture(kind)
        const platform = this.platforms.create(x, y, key)
        platform.setScale(kind === 'spring' ? SPRING_PLATFORM_SCALE : PLATFORM_SCALE)
        platform.setData('kind', kind)
        platform.setData('broken', false)
        this.setPlatformBody(platform)
        return platform
    }

    recyclePlatforms()
    {
        const scrollY = this.cameras.main.scrollY
        this.platforms.children.iterate(child =>
        {
            const platform = child
            if (platform.y < scrollY + GAME_HEIGHT + 80)
            {
                return
            }

            const anchor = this.findHighestActivePlatform(platform)
            const nextSpot = this.getNextPlatformSpot(anchor?.x ?? this.player.x, anchor?.y ?? scrollY)
            const x = nextSpot.x
            const y = nextSpot.y
            const kind = this.pickPlatformKind(true)
            platform.setTexture(this.getPlatformTexture(kind))
            platform.setScale(kind === 'spring' ? SPRING_PLATFORM_SCALE : PLATFORM_SCALE)
            platform.setData('kind', kind)
            platform.setData('broken', false)
            platform.enableBody(true, x, y, true, true)
            this.setPlatformBody(platform)

            if (Phaser.Math.FloatBetween(0, 1) < 0.45)
            {
                this.addStarAbove(platform)
            }
        })
    }

    pickPlatformKind(allowSpecial)
    {
        if (!allowSpecial)
        {
            return 'green'
        }

        const roll = Phaser.Math.FloatBetween(0, 1)
        if (this.score > 650 && roll < 0.12)
        {
            return 'spring'
        }
        if (this.score > 450 && roll < 0.28)
        {
            return 'brown'
        }
        return 'green'
    }

    getPlatformTexture(kind)
    {
        if (kind === 'brown')
        {
            return 'platform-brown'
        }
        if (kind === 'spring')
        {
            return 'platform-spring'
        }
        return 'platform-green'
    }

    setPlatformBody(platform)
    {
        if (platform.getData('kind') === 'spring')
        {
            platform.body.setSize(320, 32)
            platform.body.setOffset(39, 58)
            platform.refreshBody()
            return
        }

        platform.body.setSize(PLATFORM_BODY_WIDTH, PLATFORM_BODY_HEIGHT)
        platform.body.setOffset(PLATFORM_BODY_OFFSET_X, PLATFORM_BODY_OFFSET_Y)
        platform.refreshBody()
    }

    findHighestActivePlatform(excludedPlatform)
    {
        let highest = null
        this.platforms.getChildren().forEach(platform =>
        {
            if (platform === excludedPlatform || !platform.active || !platform.visible)
            {
                return
            }

            if (!highest || platform.y < highest.y)
            {
                highest = platform
            }
        })

        return highest
    }

    getReachablePlatformX(anchorX)
    {
        const minX = Math.max(MIN_PLATFORM_X, anchorX - MAX_REACHABLE_DX)
        const maxX = Math.min(MAX_PLATFORM_X, anchorX + MAX_REACHABLE_DX)
        return Phaser.Math.Between(minX, maxX)
    }

    getNextPlatformSpot(anchorX, anchorY)
    {
        const roll = Phaser.Math.FloatBetween(0, 1)
        if (roll < WRAP_PLATFORM_CHANCE)
        {
            return this.getWrapPlatformSpot(anchorX, anchorY)
        }
        if (roll < WRAP_PLATFORM_CHANCE + CROSS_SCREEN_CHANCE)
        {
            return this.getCrossScreenPlatformSpot(anchorX, anchorY)
        }

        return {
            x: this.getReachablePlatformX(anchorX),
            y: anchorY - Phaser.Math.Between(MIN_PLATFORM_GAP, MAX_PLATFORM_GAP)
        }
    }

    getCrossScreenPlatformSpot(anchorX, anchorY)
    {
        const goingRight = anchorX < GAME_WIDTH * 0.5
        const minX = goingRight ? 300 : MIN_PLATFORM_X
        const maxX = goingRight ? MAX_PLATFORM_X : 180
        return {
            x: Phaser.Math.Between(minX, maxX),
            y: anchorY - Phaser.Math.Between(CROSS_MIN_PLATFORM_GAP, CROSS_MAX_PLATFORM_GAP)
        }
    }

    getWrapPlatformSpot(anchorX, anchorY)
    {
        const fromLeft = anchorX < GAME_WIDTH * 0.5
        return {
            x: fromLeft ? Phaser.Math.Between(360, MAX_PLATFORM_X) : Phaser.Math.Between(MIN_PLATFORM_X, 120),
            y: anchorY - Phaser.Math.Between(CROSS_MIN_PLATFORM_GAP, CROSS_MAX_PLATFORM_GAP)
        }
    }

    handlePlatformCollision(player, platform)
    {
        if (player.body.velocity.y < 0 || player.body.bottom > platform.body.top + 22)
        {
            return
        }

        const isSpring = platform.getData('kind') === 'spring'
        player.setVelocityY(isSpring ? SPRING_JUMP_SPEED : JUMP_SPEED)
        player.setTexture('player')
        player.setAngle(Phaser.Math.Between(-4, 4))

        if (this.cache.audio.exists('jump'))
        {
            this.sound.play('jump', { volume: JUMP_SOUND_VOLUME })
        }

        if (isSpring)
        {
            this.tweens.add({
                targets: platform,
                scaleY: 0.25,
                yoyo: true,
                duration: 90
            })
        }

        if (platform.getData('kind') === 'brown' && !platform.getData('broken'))
        {
            platform.setData('broken', true)
            this.tweens.add({
                targets: platform,
                alpha: 0,
                y: platform.y + 26,
                duration: 150,
                onComplete: () =>
                {
                    platform.disableBody(true, true)
                    platform.alpha = 1
                }
            })
        }
    }

    addStarAbove(platform)
    {
        const star = this.stars.get(platform.x + Phaser.Math.Between(-22, 22), platform.y - 68, 'star')
        star.setActive(true)
        star.setVisible(true)
        star.setScale(STAR_SCALE)
        star.body.enable = true
        star.body.setSize(128, 128)
        star.body.setOffset(40, 40)
        star.setDepth(4)
        return star
    }

    handleCollectStar(player, star)
    {
        this.stars.killAndHide(star)
        star.body.enable = false
        this.starsCollected++
        this.starsText.setText(String(this.starsCollected))

        if (this.cache.audio.exists('collect'))
        {
            this.sound.play('collect', { volume: COLLECT_SOUND_VOLUME })
        }
    }

    spawnEnemyNear(platform)
    {
        const enemy = this.enemies.get(platform.x, platform.y - 82, 'monster-nevalyashka')
        enemy.setActive(true)
        enemy.setVisible(true)
        enemy.setScale(0.23)
        enemy.setDepth(3)
        enemy.body.enable = true
        enemy.body.setSize(170, 150)
        enemy.body.setOffset(80, 145)
        enemy.setData('baseX', platform.x)
        enemy.setData('baseY', platform.y - 82)
        enemy.setData('range', Phaser.Math.Between(18, 34))
        enemy.setData('speed', Phaser.Math.FloatBetween(0.0015, 0.0022))
        this.nextEnemyScore = this.score + Phaser.Math.Between(700, 1050)
        return enemy
    }

    recycleEnemies()
    {
        const scrollY = this.cameras.main.scrollY
        this.enemies.children.iterate(enemy =>
        {
            if (!enemy.active)
            {
                return
            }

            const baseX = enemy.getData('baseX')
            const range = enemy.getData('range')
            const speed = enemy.getData('speed')
            enemy.x = baseX + Math.sin(this.time.now * speed) * range
            enemy.y = enemy.getData('baseY')

            if (enemy.y > scrollY + GAME_HEIGHT + 120)
            {
                this.enemies.killAndHide(enemy)
                enemy.body.enable = false
            }
        })

        if (this.score < this.nextEnemyScore || this.enemies.countActive(true) > 0)
        {
            return
        }

        const candidates = this.platforms.getChildren().filter(platform =>
            platform.active &&
            platform.visible &&
            platform.getData('kind') === 'green' &&
            platform.y < scrollY + 220 &&
            platform.y > scrollY - 700
        )

        if (candidates.length > 0)
        {
            this.spawnEnemyNear(Phaser.Utils.Array.GetRandom(candidates))
        }
    }

    handleEnemyHit()
    {
        this.registry.set('final-score', this.score)
        this.registry.set('final-stars', this.starsCollected)
        if (this.gameMusic?.isPlaying)
        {
            this.gameMusic.stop()
        }
        this.scene.start('game-over')
    }

    updateControls()
    {
        const keyboardDirection =
            (this.cursors.left.isDown || this.keys.A.isDown ? -1 : 0) +
            (this.cursors.right.isDown || this.keys.D.isDown ? 1 : 0)
        const direction = keyboardDirection || this.moveDirection

        this.player.setVelocityX(direction * PLAYER_SPEED)
        if (direction !== 0)
        {
            this.player.setFlipX(direction < 0)
        }
    }

    updatePlayerPose()
    {
        const vy = this.player.body.velocity.y
        this.player.setRotation(Phaser.Math.Clamp(this.player.body.velocity.x / 1900, -0.18, 0.18))
        this.player.setScale(vy < 0 ? PLAYER_SCALE_UP : PLAYER_SCALE_DOWN)
    }

    updateScore()
    {
        this.highestY = Math.min(this.highestY, this.player.y)
        this.score = Math.max(this.score, Math.floor((this.startY - this.highestY) * 1.45))
        this.scoreText.setText(String(this.score))
        this.background.tilePositionY = this.cameras.main.scrollY * 0.45
    }

    checkGameOver()
    {
        if (this.player.y < this.cameras.main.scrollY + GAME_HEIGHT + 150)
        {
            return
        }

        this.registry.set('final-score', this.score)
        this.registry.set('final-stars', this.starsCollected)
        if (this.gameMusic?.isPlaying)
        {
            this.gameMusic.stop()
        }
        this.scene.start('game-over')
    }

    setTouchDirection(pointer)
    {
        if (pointer.y < 126)
        {
            return
        }

        this.moveDirection = pointer.x < GAME_WIDTH * 0.5 ? -1 : 1
    }

    togglePause()
    {
        this.isPaused = !this.isPaused
        this.physics.world.isPaused = this.isPaused
        this.pauseLabel.setVisible(this.isPaused)
        this.pauseButton.setAlpha(this.isPaused ? 0.55 : 1)

        if (this.gameMusic)
        {
            if (this.isPaused)
            {
                this.gameMusic.pause()
            }
            else if (!this.sound.mute && this.musicStarted)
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

    horizontalWrap(sprite)
    {
        const halfWidth = sprite.displayWidth * 0.5
        if (sprite.x < -halfWidth)
        {
            sprite.x = GAME_WIDTH + halfWidth
        }
        else if (sprite.x > GAME_WIDTH + halfWidth)
        {
            sprite.x = -halfWidth
        }
    }

    recycleDecor()
    {
        const scrollY = this.cameras.main.scrollY
        this.doodles.children.iterate(child =>
        {
            if (child.y < scrollY + GAME_HEIGHT + 90)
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

    markerLine(x, y, width)
    {
        const g = this.add.graphics()
        g.lineStyle(5, 0x111111, 1)
        g.beginPath()
        g.moveTo(x, y)
        for (let i = 0; i <= width; i += 20)
        {
            g.lineTo(x + i, y + Phaser.Math.Between(-2, 2))
        }
        g.strokePath()
        return g
    }
}
