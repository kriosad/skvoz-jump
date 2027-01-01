import assert from 'node:assert/strict'
import { mkdir } from 'node:fs/promises'
import path from 'node:path'
import { chromium } from 'playwright-core'
import { out, root } from './build.mjs'
import { serve } from './serve.mjs'
import { readChallenge } from '../src/game/challenge.js'

const browser = await chromium.launch({ channel: process.env.BROWSER_CHANNEL || 'msedge' })
const { server, url } = await serve(out)
const output = path.join(root, 'test-results')
const errors = []
const screenshot = (page, name) => page.screenshot({path: path.join(output, name + '.png'), scale: 'css'})
const route = page => page.evaluate(() => gameScene.rows.slice(0, 6).map(row =>
    [row.x, row.y, row.kind, row.spring?.x, row.enemy?.x]))
const gameReady = async page => {
    await page.waitForSelector('#hud:visible')
    await page.evaluate(async () => {
        window.gameScene = (await import('./src/main.js')).default.scene.getScene('game')
    })
}

async function openGame(context, link) {
    const page = await context.newPage()
    page.setDefaultTimeout(10000)
    page.on('pageerror', err => errors.push(err.message))
    page.on('response', r => { if (!r.ok() && r.status() !== 304) errors.push(r.url()) })
    page.on('requestfailed', req => {
        // Navigating away cancels the remaining bytes of a playing MP3.
        // HTTP failures, decoder failures and failure to advance still fail the test.
        if (req.resourceType() === 'media' && req.url().endsWith('/hell/adler.mp3') &&
            req.failure()?.errorText === 'net::ERR_ABORTED') return
        errors.push(req.url())
    })
    await page.goto(link)
    await page.waitForSelector('#menu:visible')
    await page.evaluate(() => document.fonts.ready)
    const bounds = await page.locator('main').boundingBox()
    assert.ok(Math.abs(bounds.x * 2 + bounds.width - page.viewportSize().width) <= 1)
    assert.ok(bounds.y >= -1)
    assert.ok(await page.evaluate(() => [...document.images].every(img => img.naturalWidth > 0)))
    return page
}

async function desktop() {
    const context = await browser.newContext({viewport:{width:1366, height:900}, reducedMotion:'reduce'})
    let page = await openGame(context, url)
    const margins = await page.evaluate(() => {
        // Check the actual shipped silhouettes, including the bottom of both shoes.
        return ['.hero', '.loser'].map(selector => {
            const image = document.querySelector(selector)
            const canvas = document.createElement('canvas')
            const w = canvas.width = image.naturalWidth
            const h = canvas.height = image.naturalHeight
            const ctx = canvas.getContext('2d')
            ctx.drawImage(image, 0, 0)
            const pixels = ctx.getImageData(0, 0, w, h).data
            let margin = Infinity
            for (let i = 0; i < w * h; i++) {
                if (pixels[4 * i + 3] < 128) continue
                const x = i % w, y = Math.floor(i / w)
                margin = Math.min(margin, x, y, w - x - 1, h - y - 1)
            }
            return margin
        })
    })
    assert.ok(margins.every(value => Number.isFinite(value) && value >= 3))
    await screenshot(page, 'desktop')
    await page.screenshot({path: path.join(output, 'screenshot.jpg'), quality: 94})
    await page.keyboard.press('Space')
    await gameReady(page)
    assert.ok(await page.evaluate(() => gameScene.gameMusic?.key === 'music' &&
        gameScene.gameMusic.isPlaying && document.querySelector('#adler').paused &&
        !performance.getEntriesByType('resource').some(r => r.name.endsWith('/hell/adler.mp3'))))
    const start = await route(page)
    const seed = await page.evaluate(() => gameScene.seed)
    await page.waitForFunction(() => gameScene.hero.vy < 0)
    await page.keyboard.down('ArrowLeft')
    await page.waitForFunction(() => gameScene.hero.x < 218)
    await page.keyboard.up('ArrowLeft')
    await page.keyboard.press('KeyP')
    await page.waitForSelector('.overlay:visible')
    const frozen = await page.evaluate(() => gameScene.elapsed)
    await page.keyboard.press('KeyM')
    assert.equal(await page.getAttribute('#hud .audio', 'aria-pressed'), 'false')
    await page.waitForTimeout(100)
    assert.equal(frozen, await page.evaluate(() => gameScene.elapsed))
    await page.keyboard.press('KeyP')
    await page.waitForFunction(time => gameScene.elapsed > time, frozen)

    // Start at a known ledge and aim a star at the top of the hat. Watch
    // discrete simulation ticks, independent of host timing or refresh rate.
    const fall = await page.evaluate(() => {
        const s = gameScene
        const firstStar = s.rows[0].star = s.add.image(0, 0, 'star').setDisplaySize(36, 35)
        s.hero.y = 80
        s.hero.vy = 120
        s.hero.scroll = -208
        firstStar.setPosition(s.hero.x, s.hero.y - 71)
        const stars = s.starsCollected
        s.platforms = []
        const scroll = s.hero.scroll
        let reversed = false, ticks = 0
        while (!s.finished && ticks++ < 100) {
            s.tick(0)
            if (s.hero.scroll !== scroll) reversed = true
        }
        return { reversed, ticks, bottom: s.hero.y - s.hero.scroll, picked: s.starsCollected > stars }
    })
    assert.ok(fall.picked && !fall.reversed && fall.ticks < 60 && fall.bottom >= 808 && fall.bottom < 825)
    await page.waitForSelector('#result:visible')
    assert.ok(await page.isVisible('#result .approved'))
    const score = Number(await page.textContent('#result .score'))
    assert.ok(score > 0)
    // In a fresh test context substitute an unavailable clipboard. No OS clipboard writes.
    await page.evaluate(() => Object.defineProperty(navigator, 'clipboard', {value: undefined}))
    await page.click('#result .share')
    await page.waitForSelector('dialog[open]')
    const link = await page.inputValue('#manual-link')
    assert.deepEqual(readChallenge(link), {seed, target: score})
    await page.close()
    page = await openGame(context, link)
    assert.ok((await page.textContent('#menu .best')).includes(String(score)))
    await page.click('#menu .play')
    await gameReady(page)
    assert.deepEqual(await route(page), start)
    assert.equal(await page.evaluate(() => gameScene.target), score)
    await page.evaluate(() => {
        const s = gameScene
        const row = s.rows[0]
        row.enemy = {x:s.hero.x, y:s.hero.y, speed:0, range:1, phase:0, image:s.add.container()}
        s.tick(0)
    })
    await page.waitForSelector('#result:visible')
    await page.click('#result .play')
    await gameReady(page)
    assert.deepEqual(await route(page), start)
    await page.click('#hud .pause')
    await page.click('#hud .home')
    await page.click('#menu .random')
    await gameReady(page)
    assert.equal(page.url(), url)
    assert.equal(await page.evaluate(() => gameScene.target), undefined)
    await context.close()
    console.log('Desktop · keyboard, pause, sound, pickup, fall, records, challenge, collision, retry and exit passed')
}

async function mobile() {
    const context = await browser.newContext({
        viewport:{width:390,height:844}, hasTouch:true, isMobile:true, deviceScaleFactor:2
    })
    const page = await openGame(context, url + '?v=2&seed=2&score=3500')
    await screenshot(page, 'challenge')
    await page.tap('#menu .play')
    await gameReady(page)
    const box = await page.locator('canvas').boundingBox()
    const cdp = await context.newCDPSession(page)
    const touch = (type, fraction) => cdp.send('Input.dispatchTouchEvent', {
        type, touchPoints: fraction ? [{x:box.x + box.width * fraction, y:box.y + box.height * .63}] : []
    })
    await touch('touchStart', .15)
    await page.waitForFunction(() => gameScene.hero.x < 210)
    await touch('touchMove', .85)
    await page.waitForFunction(() => gameScene.hero.x > 240)
    await touch('touchEnd')
    await page.waitForFunction(() => gameScene.moveDirection === 0)
    await page.tap('#hud .audio')
    assert.equal(await page.getAttribute('#hud .audio', 'aria-pressed'), 'false')
    await page.tap('#hud .pause')
    await page.waitForSelector('.overlay:visible')
    await page.tap('#hud .play')
    await page.waitForFunction(() => !gameScene.isPaused)
    await page.evaluate(() => new Promise(resolve => {
        gameScene.events.once('create', () => resolve())
        gameScene.scene.restart({ seed:2, target:3500, startMusic:true })
    }))
    await page.evaluate(() => {
        // Drive only horizontal input. Track landings directly so that
        // variable frame rates cannot skip the first few ticks of a bounce.
        const s = gameScene
        let intended = 0
        const bounce = s.bounce.bind(s)
        s.bounce = platform => {
            bounce(platform)
            intended = platform.index + 1
        }
        const auto = () => {
            const row = s.rows.find(row => row.index === intended)
            const dx = (row.x - s.hero.x + 720) % 480 - 240
            s.moveDirection = Math.abs(dx) < 6 ? 0 : Math.sign(dx)
            if (intended >= 8 && s.hero.vy > -130) {
                s.events.off('preupdate', auto)
                s.bounce = bounce
                s.moveDirection = 0
                window.climbed = true
            }
        }
        s.events.on('preupdate', auto)
    })
    await page.waitForFunction(() => window.climbed, undefined, {timeout:20000})
    await screenshot(page, 'mobile')
    await page.evaluate(() => {
        gameScene.platforms = []
        Object.defineProperty(navigator, 'share', {value: async data => { window.payload = data }})
    })
    await page.waitForSelector('#result:visible')
    await screenshot(page, 'result')
    await page.tap('#result .share')
    const payload = await page.evaluate(() => window.payload)
    assert.equal(readChallenge(payload.url).seed, 2)
    assert.equal(readChallenge(payload.url).target, Number(await page.textContent('#result .score')))
    await context.close()
    console.log('Mobile · touch down, drag, release, mute, pause, ascent and share payload passed')
}

async function holiday() {
    const context = await browser.newContext({ viewport:{ width:1366, height:900 } })
    const page = await openGame(context, url)
    await page.click('#menu .hell-link')
    await page.waitForSelector('#holiday:visible')
    await page.waitForFunction(() => document.getAnimations().some(a => a.animationName === 'drop'))
    await screenshot(page, 'postcard')
    await page.waitForFunction(() => getComputedStyle(document.querySelector('#holiday h2 span:last-child')).opacity === '0')
    await screenshot(page, 'adler')
    await page.click('#holiday .play')
    await gameReady(page)
    assert.equal(await page.evaluate(() => gameScene.hell), true)
    await page.keyboard.down('KeyD')
    await page.waitForFunction(() => gameScene.hero.x > 265)
    await page.keyboard.up('KeyD')
    await page.keyboard.press('KeyP')
    await page.waitForSelector('.rules:visible')
    assert.ok(await page.evaluate(() => document.querySelector('#adler').paused))
    const frozen = await page.evaluate(() => gameScene.hero.lava)
    await page.waitForTimeout(120)
    assert.equal(await page.evaluate(() => gameScene.hero.lava), frozen)
    await page.keyboard.press('KeyP')
    await page.waitForFunction(() => {
        const track = document.querySelector('#adler')
        return !track.paused && track.currentTime > .05 && track.loop && track.duration > 217
    })
    await page.keyboard.press('KeyM')
    assert.ok(await page.evaluate(() => document.querySelector('#adler').muted))
    await page.keyboard.press('KeyM')
    assert.ok(await page.evaluate(() => !document.querySelector('#adler').muted))
    await page.waitForSelector('#result:visible')
    assert.ok(await page.evaluate(() => document.querySelector('#adler').paused))
    assert.match(await page.textContent('.stats'), /Лава/)
    const score = Number(await page.textContent('#result .score'))
    const seed = await page.evaluate(() => gameScene.seed)
    await page.evaluate(() => Object.defineProperty(navigator, 'clipboard', {value: undefined}))
    await page.click('#result .share')
    const link = await page.inputValue('#manual-link')
    assert.deepEqual(readChallenge(link), {seed, target:score, hell:true})
    await page.click('dialog button')
    await page.click('#result .home')
    await page.waitForSelector('#menu:visible')
    assert.equal(await page.textContent('#menu .best'), 'Рекорд 00')
    await page.goto(link)
    await page.waitForSelector('#holiday:visible')
    assert.ok((await page.textContent('#holiday .best')).includes(String(score)))
    await page.keyboard.press('Space')
    await gameReady(page)
    assert.equal(await page.evaluate(() => gameScene.target), score)
    await page.click('#hud .pause')
    await page.click('#hud .home')
    await page.waitForSelector('#menu:visible')
    assert.equal(page.url(), url)
    await context.close()
    console.log('Adler desktop · postcard, keyboard, rising lava, pause, separate record and challenge passed')
}

async function holidayMobile() {
    const context = await browser.newContext({
        viewport:{width:390,height:844}, hasTouch:true, isMobile:true, deviceScaleFactor:2, reducedMotion:'reduce'
    })
    const page = await context.newPage()
    page.on('pageerror', err => errors.push(err.message))
    page.on('response', r => { if (!r.ok() && r.status() !== 304) errors.push(r.url()) })
    page.setDefaultTimeout(9000)
    await page.goto(url + '?v=hell1&seed=2&score=2500')
    await page.waitForSelector('#holiday:visible')
    assert.ok(await page.evaluate(() => !performance.getEntriesByType('resource').some(r => r.name.endsWith('.mp3'))))
    assert.equal(await page.isVisible('#holiday h2 span:first-child'), false)
    await page.tap('#holiday .play')
    await gameReady(page)
    const start = await route(page)
    const box = await page.locator('canvas').boundingBox()
    const cdp = await context.newCDPSession(page)
    const touch = (type, fraction) => cdp.send('Input.dispatchTouchEvent', {
        type, touchPoints: fraction ? [{x:box.x + box.width * fraction, y:box.y + box.height * .63}] : []
    })
    await touch('touchStart', .15)
    await page.waitForFunction(() => gameScene.hero.x < 220)
    await touch('touchMove', .85)
    await page.waitForFunction(() => gameScene.hero.x > 240)
    await touch('touchEnd')
    await page.waitForFunction(() => gameScene.moveDirection === 0)
    await page.tap('#hud .pause')
    await screenshot(page, 'hell-pause')
    await page.tap('#hud .play')
    await page.waitForSelector('#result:visible')
    const position = await page.evaluate(() => document.querySelector('#adler').currentTime)
    assert.ok(position > 0)
    await page.tap('#result .play')
    await gameReady(page)
    await page.waitForFunction(t => document.querySelector('#adler').currentTime > t, position)
    assert.deepEqual(await route(page), start)
    // Let Phaser render and advance tweens normally. Supply horizontal input
    // once per physics tick so slow screenshot capture doesn't break the chain.
    await page.evaluate(() => {
        const s = gameScene
        const tick = s.tick
        s.tick = () => {
            const target = s.rows.find(p => p.index === s.hero.last + 1)
            const dx = (target.x - s.hero.x - s.hero.vx / 30 + 720) % 480 - 240
            tick.call(s, Math.abs(dx) < 3 ? 0 : Math.sign(dx))
            if (s.hero.last >= 8 || s.finished) delete s.tick
        }
    })
    await page.waitForFunction(() => gameScene.hero.last === 4 && gameScene.hero.vy > -180, null, {timeout:15000})
    await screenshot(page, 'hell-mobile')
    await page.waitForFunction(() => gameScene.hero.last === 8 && gameScene.hero.vy > -340, null, {timeout:15000})
    assert.ok(await page.evaluate(() => gameScene.hero.auf > 0))
    await screenshot(page, 'hell-auf')
    await page.waitForSelector('#result:visible')
    await screenshot(page, 'hell-result')
    assert.match(await page.textContent('#result .target'), /выигран/)
    const visible = await page.evaluate(() => {
        const box = document.querySelector('main').getBoundingClientRect()
        return [...document.querySelectorAll('#result button')].every(b => b.getBoundingClientRect().bottom <= box.bottom)
    })
    assert.ok(visible)
    await page.tap('#result .random')
    await gameReady(page)
    assert.equal(page.url(), url)
    assert.equal(await page.evaluate(() => gameScene.hell && gameScene.target == null), true)
    await context.close()
    console.log('Adler mobile · touch, retry, precision chain, shield, result layout and new course passed')
}

try {
    await mkdir(output, {recursive:true})
    console.log('Browser', browser.version())
    await desktop()
    await mobile()
    await holiday()
    await holidayMobile()
    assert.deepEqual(errors, [])
    console.log('All browser checks passed · see test-results/')
} finally {
    await browser.close()
    server.close()
}
