import test from 'node:test'
import assert from 'node:assert/strict'
import { course, distance } from '../src/game/course.js'
import { runner, FEET, STEP, SPEED, step, hitsEnemy, hasFallen } from '../src/game/physics.js'

test('repeatable by seed and independent of other runs', () => {
    const rows = seed => {
        const route = course(seed)
        return Array.from({ length: 100 }, () => route.next().value)
    }
    assert.deepEqual(rows(0), rows(0))
    assert.notDeepEqual(rows(21), rows(22))
})

test('crossings from below, ordinary bounce, single use and spring recovery', () => {
    for (const kind of ['green', 'spring', 'brown']) {
        const p = { kind, x: 240, y: 680, width: 110 }
        const player = runner()
        player.y = 700
        player.vy = -640
        let hits = 0
        for (let i = 0; i < 215; i++) {
            const scroll = player.scroll
            if (step(player, 0, [p])) {
                assert.ok(i > 45)
                hits++
            }
            assert.ok(player.scroll <= scroll)
            if (kind !== 'brown') assert.ok(!hasFallen(player))
        }
        assert.equal(hits, kind === 'brown' ? 1 : 2)
    }
})

test('offscreen rows cannot catch a fall, visible edges still bounce', () => {
    for (const y of [799, 800, 830]) {
        const player = { ...runner(), y: y - FEET - 3, vy: 600 }
        const platform = { y, x: player.x, width: 120, kind: 'green' }
        assert.equal(step(player, 0, [platform]), y < 800 ? platform : undefined)
    }
})

test('a centre-seeking player can climb the main route with a reaction delay', () => {
    let count = 0, springs = 0, stars = 0, enemies = 0, wraps = 0, brown = 0
    for (let seed = 0; seed < 400; seed++) {
        const route = course(seed * 98251)
        const rows = Array.from({ length: 152 }, () => route.next().value)
        const player = runner()
        let ticks = 0
        for (let i = 0; i < 150; i++) {
            const target = rows[i]
            const local = rows.slice(Math.max(0, i - 1), i + 3)
            const platforms = local.flatMap(row => row.spring ? [row, row.spring] : [row])
            const hazards = local.filter(row => row.enemy).map(row => row.enemy)
            let landed
            for (let j = 0; j < 100 && !landed; j++) {
                const dx = distance(player.x, target.x)
                const direction = j < 9 || Math.abs(dx) < SPEED * STEP / 2 ? 0 : Math.sign(dx)
                landed = step(player, direction, platforms)
                ticks++
                for (const enemy of hazards) {
                    if (hitsEnemy(player, enemy, ticks * STEP)) assert.fail(JSON.stringify({seed, i, j, player, local}))
                }
                assert.ok(!hasFallen(player))
            }
            const skip = landed?.index === i + 1
            if (!skip && landed?.index !== i) assert.fail(JSON.stringify({seed, i, player, local}))
            assert.equal(player.y, landed.y - FEET)
            if (target.star) stars++
            if (target.spring) {
                springs++
                assert.ok(!rows[i+1]?.enemy && !rows[i+2]?.enemy)
            }
            if (target.enemy) enemies++
            if (target.kind === 'brown') brown++
            if (i && Math.abs(rows[i - 1].x - target.x) > 240) wraps++
            count++
            if (skip) i++ // Some short steps can be skipped.
        }
    }
    console.log({ count, stars, springs, enemies, brown, wraps })
    assert.ok(stars > count * .4 && stars < count * .6)
    assert.ok(enemies > count * .1 && enemies < count * .21)
    assert.ok(springs > count * .06 && springs < count * .17)
    assert.ok(wraps > count * .1 && brown > count * .1)
})
