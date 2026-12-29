import test from 'node:test'
import assert from 'node:assert/strict'
import { WIDTH, course } from '../src/game/course.js'
import { DOODLES, planDoodle, doodleOpacity } from '../src/game/decor.js'

function apart(d, x, y, width, height, gap) {
    return Math.abs(x - d.x) >= (width + d.w) / 2 + gap ||
        Math.abs(y - d.y) >= (height + d.h) / 2 + gap
}

test('rotated artwork clears both margins, other drawings and moving patrols', () => {
    let count = 0
    for (let seed = 0; seed < 200; seed++) {
        const route = course(Math.imul(seed, 177711839) >>> 0)
        const rows = Array.from({ length: 154 }, () => route.next().value)
        const seen = new Set()
        let ordinal = 0
        for (let i = 0; i < 150; i++) {
            const row = rows[i]
            const loaded = rows.slice(Math.max(0, i - 7), i + 2)
            const d = planDoodle(row, loaded, seed, ordinal)
            if (!d) continue
            row.doodle = d
            ordinal++
            seen.add(d.key)
            assert.ok(d.x >= d.w / 2 + 16 && d.x + d.w / 2 <= WIDTH - 16)
            // Check even the platforms that have not yet spawned at placement time.
            for (const other of rows.slice(Math.max(0, i - 4), i + 5)) {
                const { x, y, width, spring, star, enemy, doodle } = other
                assert.ok(apart(d, x, y + 21, width, 42, 12))
                if (spring) assert.ok(apart(d, spring.x, spring.y + 32, spring.width, 64, 12))
                if (star) assert.ok(apart(d, star.x, star.y, 36, 36, 12))
                if (enemy) assert.ok(apart(d, enemy.x, enemy.y, 110 + 2 * enemy.range, 102, 12))
                if (doodle && doodle !== d) assert.ok(apart(d, doodle.x, doodle.y, doodle.w, doodle.h, 40))
            }
        }
        assert.equal(seen.size, DOODLES.length)
        count += ordinal
    }
    assert.ok(count > 12000 && count < 27000)
    console.log(`Checked ${count} illustrations across 30,000 rows`)
})

test('ink fades behind the player and its wrapped copy but returns at a distance', () => {
    const drawing = { x: 70, y: 200, w: 100, h: 84 }
    assert.equal(doodleOpacity(drawing, { x: 70, y: 200 }), 0)
    assert.equal(doodleOpacity(drawing, { x: 479, y: 200 }), 0)
    assert.ok(doodleOpacity(drawing, { x: 70, y: 325 }) > 0)
    assert.equal(doodleOpacity(drawing, { x: 70, y: 400 }), 0.43 * 1.1)
})
