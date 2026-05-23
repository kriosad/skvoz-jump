import Phaser from '../lib/phaser.js'
import Star from '../game/star.js'

const FONT = '"Comic Sans MS", "Marker Felt", cursive'
const GAME_WIDTH = 480
const GAME_HEIGHT = 800
const PLAYER_SPEED = 265
const JUMP_SPEED = -690
const MIN_PLATFORM_X = 62
const MAX_PLATFORM_X = 418
const MAX_REACHABLE_DX = 155
const MIN_PLATFORM_GAP = 92
const MAX_PLATFORM_GAP = 128
const JUMP_SOUND_VOLUME = 0.2048
const COLLECT_SOUND_VOLUME = 0.288

export default class Game extends Phaser.Scene
{
    score = 0
    starsCollected = 0
    startY = 0
    highestY = 0
    moveDirection = 0
    isPaused = false
    musicStarted = false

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
    }

    preload()
    {
        this.load.setBaseURL('assets/')
        this.load.svg('paper-bg', 'Skvoz/paper_bg.svg', { width: 480, height: 800 })
        this.load.svg('platform-green', 'Skvoz/platform_green.svg', { width: 150, height: 42 })
        this.load.svg('platform-brown', 'Skvoz/platform_brown.svg', { width: 150, height: 42 })
        this.load.svg('star', 'Skvoz/star.svg', { width: 64, height: 64 })
        this.load.image('player', 'Skvoz/player.png')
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
        for (let i = 0; i < 9; i++)
        {
            this.addDoodle(Phaser.Math.Between(42, 438), 160 - i * 150)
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
        this.player = this.physics.add.sprite(240, 610, 'player').setScale(0.32)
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
        this.hud.add(this.markerLine(0, 114, 480))

        this.scoreText = this.add.text(28, 22, '0', {
            fontFamily: FONT,
            fontSize: '48px',
            color: '#111',
            stroke: '#fff',
            strokeThickness: 4
        })
        this.hud.add(this.scoreText)

        this.starIcon = this.add.image(50, 88, 'star').setScale(0.58)
        this.starsText = this.add.text(82, 68, '0', {
            fontFamily: FONT,
            fontSize: '36px',
            color: '#111',
            stroke: '#fff',
            strokeThickness: 4
        })
        this.hud.add([this.starIcon, this.starsText])

        this.pauseButton = this.add.text(394, 32, 'II', {
            fontFamily: FONT,
            fontSize: '44px',
            color: '#111',
            stroke: '#fff',
            strokeThickness: 4
        }).setInteractive({ useHandCursor: true })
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
        const canBeBrown = allowBrown && this.score > 450 && Phaser.Math.FloatBetween(0, 1) < 0.18
        const key = canBeBrown ? 'platform-brown' : 'platform-green'
        const platform = this.platforms.create(x, y, key)
        platform.setData('kind', canBeBrown ? 'brown' : 'green')
        platform.setData('broken', false)
        platform.refreshBody()
        platform.body.setSize(132, 18)
        platform.body.setOffset(9, 12)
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
            const x = this.getReachablePlatformX(anchor?.x ?? this.player.x)
            const y = (anchor?.y ?? scrollY) - Phaser.Math.Between(MIN_PLATFORM_GAP, MAX_PLATFORM_GAP)
            const brown = this.score > 450 && Phaser.Math.FloatBetween(0, 1) < 0.18
            platform.setTexture(brown ? 'platform-brown' : 'platform-green')
            platform.setData('kind', brown ? 'brown' : 'green')
            platform.setData('broken', false)
            platform.enableBody(true, x, y, true, true)
            platform.body.setSize(132, 18)
            platform.body.setOffset(9, 12)
            platform.refreshBody()

            if (Phaser.Math.FloatBetween(0, 1) < 0.45)
            {
                this.addStarAbove(platform)
            }
        })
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

    handlePlatformCollision(player, platform)
    {
        if (player.body.velocity.y < 0 || player.body.bottom > platform.body.top + 22)
        {
            return
        }

        player.setVelocityY(JUMP_SPEED)
        player.setTexture('player')
        player.setAngle(Phaser.Math.Between(-4, 4))

        if (this.cache.audio.exists('jump'))
        {
            this.sound.play('jump', { volume: JUMP_SOUND_VOLUME })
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
        const star = this.stars.get(platform.x + Phaser.Math.Between(-22, 22), platform.y - 58, 'star')
        star.setActive(true)
        star.setVisible(true)
        star.setScale(0.58)
        star.body.enable = true
        star.body.setSize(40, 40)
        star.body.setOffset(12, 12)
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
        this.player.setScale(vy < 0 ? 0.33 : 0.315)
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
        this.pauseButton.setText(this.isPaused ? '▶' : 'II')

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

    addDoodle(x, y)
    {
        const g = this.add.graphics({ x, y })
        g.setDepth(-1)
        g.lineStyle(3, 0x777777, 0.45)
        const type = Phaser.Math.Between(0, 2)
        if (type === 0)
        {
            g.strokeCircle(0, 0, 18)
            g.lineBetween(-24, 0, 24, 0)
            g.lineBetween(-8, 18, -8, 38)
            g.lineBetween(8, 18, 8, 38)
        }
        else if (type === 1)
        {
            g.strokeTriangle(0, -28, -19, 7, 19, 7)
            g.lineBetween(0, 7, 0, 34)
            g.lineBetween(-16, 34, 16, 34)
        }
        else
        {
            g.strokeCircle(0, 0, 15)
            g.strokeCircle(-14, 4, 13)
            g.strokeCircle(15, 5, 13)
            g.lineBetween(-22, 18, 22, 18)
        }
        this.doodles.add(g)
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
