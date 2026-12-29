import test from 'node:test'
import assert from 'node:assert/strict'
import { touchesStar } from '../src/game/star.js'
import { recordRun, records } from '../src/game/records.js'

test('visual pickups include hat, hand and feet without physics bodies', () => {
    const player = { x: 100, y: 120, displayWidth: 82, displayHeight: 118, rotation: 0 }
    const hit = (x, y) => touchesStar(player, { x, y, displayWidth: 36 })
    assert.ok(hit(100, 45) && hit(156, 142) && hit(100, 195))
    assert.ok(!hit(168, 120) && !hit(155, 45))
})

test('personal bests persist independently and tolerate blocked or invalid storage', async () => {
    let entry = '{'
    Object.defineProperty(globalThis, 'localStorage', { configurable: true, value: {
        getItem: () => entry, setItem: (_, value) => { entry = value }
    } })
    assert.deepEqual(records(), {score: 0, stars: 0})
    entry = '{"score":"12","stars":-10}'
    assert.deepEqual(records(), {score: 0, stars: 0})
    assert.equal(recordRun(300, 2).improved, true)
    assert.equal(recordRun(100, 5).improved, false)
    const fresh = await import('../src/game/records.js?fresh')
    assert.deepEqual(fresh.records(), {score: 300, stars: 5})
    Object.defineProperty(globalThis, 'localStorage', {get() { throw Error('blocked') }})
    recordRun(500, 3)
    assert.deepEqual(records(), {score: 500, stars: 5})
})
