import test from 'node:test'
import assert from 'node:assert/strict'
import { distance, WIDTH } from '../src/game/course.js'
import { FEET, STEP } from '../src/game/physics.js'
import { hellCourse, hellRunner, hellStep, ticketClass } from '../src/game/hell.js'
import { climb } from './hell-bot.mjs'

test('Adler · ticket classes promote on score thresholds', () => {
    assert.deepEqual([0,999,1000,3000,7500,15000,25000,50000,999999].map(x => ticketClass(x).rank),
        ['D','D','C','B','A','S','SS','SSS','SSS'])
})

test('Adler · seeded patterns stay on screen, also across section boundaries', () => {
    const rows = seed => {
        const route = hellCourse(seed)
        return Array.from({ length: 160 }, () => route.next().value)
    }
    assert.deepEqual(rows(0xffffffff), rows(0xffffffff))
    assert.notDeepEqual(rows(0), rows(1))
    let motors = 0, flats = 0, stars = 0, guards = 0, narrow = 0
    const seeds = 400
    for (let seed = 0; seed < seeds; seed++) {
        let prev
        for (const p of rows(seed * 98251)) {
            const range = p.range ?? 0
            assert.ok(Math.min(p.x, WIDTH - p.x) >= range + p.width / 2)
            if (prev) {
                const dx = Math.abs(distance(prev.x, p.x))
                const movement = range + (prev.range ?? 0)
                assert.ok(dx - movement >= 55 && dx + movement <= 200)
                assert.ok(prev.y - p.y >= 146 && prev.y - p.y <= 219)
            }
            if (p.spring) {
                assert.equal(p.index, p.spring.index)
                assert.ok(Math.min(p.spring.x, WIDTH - p.spring.x) >= p.spring.width / 2)
                assert.ok(Math.abs(distance(p.x, p.spring.x)) > (p.width + p.spring.width) / 2)
            }
            if (p.star) {
                stars++
                assert.ok(Math.min(p.star.x, WIDTH - p.star.x) >= 18)
            }
            if (p.enemy) {
                guards++
                assert.ok(Math.min(p.enemy.x, WIDTH - p.enemy.x) >= p.enemy.range + 33)
                assert.ok(Math.abs(distance(p.enemy.x, p.star.x)) >= p.enemy.range + 60)
            }
            if (p.kind === 'motor') motors++
            if (p.kind === 'flat') flats++
            if (p.width <= 56) narrow++
            prev = p
        }
    }
    console.log({ rows: seeds * 160, motors, flats, stars, guards, narrow })
    assert.ok(motors > 3000 && flats > 5000 && narrow > 4000 && guards > 5000)
    assert.ok(stars > 30000 && stars < 44000)
})

test('Adler · turns, braking, launch, precision, chains, one use and no repeat farming', () => {
    const h = hellRunner()
    for (let i = 0; i < 6; i++) hellStep(h, 1, [], i * STEP)
    assert.equal(h.vx, 320)
    for (let i = 0; i < 9; i++) hellStep(h, -1, [], i * STEP)
    assert.equal(h.vx, -320)
    for (let i = 0; i < 5; i++) hellStep(h, 0, [], i * STEP)
    assert.equal(h.vx, 0)

    const land = (index, error, kind = 'banana') => {
        const p = { index, x: 240, y: 680, width: 100, kind }
        h.x = p.x + error
        h.y = p.y - FEET - 2
        h.vy = 190
        assert.equal(hellStep(h, 0, [p], 1), p)
        assert.equal(h.y, p.y - FEET)
        return p
    }
    land(0, 0)
    assert.equal(h.jumps, 0)
    assert.equal(h.vy, -840)
    for (let i = 1; i <= 7; i++) land(i, 7)
    assert.equal(h.grade, 'perfect')
    assert.equal(h.maxCombo, 7)
    assert.equal(h.bonus, 280)
    assert.equal(h.auf, 4)
    assert.ok(h.vy < -910)
    land(7, 0)
    assert.equal(h.grade, 'repeat')
    assert.equal(h.bonus, 280)
    assert.equal(h.combo, 0)
    land(8, 8)
    assert.equal(h.grade, 'good')
    land(9, -21)
    assert.equal(h.grade, 'normal')
    const flat = land(10, -48, 'flat')
    assert.equal(h.grade, 'edge')
    assert.ok(flat.broken)
    h.vy = 500
    assert.equal(hellStep(h, 0, [flat], 2), undefined)
    land(11, 0, 'spring')
    assert.equal(h.grade, 'spring')
    assert.equal(h.vy, -1040)
})

test('Adler · lava swallows idle players and submerged platforms cannot rescue them', () => {
    const h = hellRunner()
    const first = hellCourse(0).next().value
    for (let tick = 0; tick < 240 && h.y + FEET < h.lava; tick++) {
        hellStep(h, 0, [first], tick * STEP)
    }
    assert.equal(h.repeats, 1)
    assert.equal(h.bonus, 0)
    assert.ok(h.y + FEET >= h.lava)
    Object.assign(h, { y: first.y - FEET - 1, vy: 600, lava: first.y })
    assert.equal(hellStep(h, 0, [first], 5), undefined)
})

test('Adler · horizontal control only, 200 ms reaction and 12 Hz steering, with and without shortcuts', () => {
    let landings = 0, wraps = 0, rings = 0, precisionSkips = 0, tightest = Infinity
    for (let seed = 0; seed < 200; seed++) {
        for (const shortcuts of [false, true]) {
            const run = climb(seed * 98251, { rings: shortcuts })
            assert.equal(run.hero.repeats, 0)
            landings += run.hero.jumps + 1
            wraps += run.wraps
            rings += run.springs
            precisionSkips += run.skips - run.springs
            tightest = Math.min(tightest, run.minLava)
        }
    }
    console.log({ landings, wraps, rings, precisionSkips, tightest })
    assert.ok(wraps > 4000 && rings > 2500 && precisionSkips > 100 && tightest > 0)
})
