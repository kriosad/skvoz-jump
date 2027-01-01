import test from 'node:test'
import assert from 'node:assert/strict'
import { linkFor, readChallenge } from '../src/game/challenge.js'

const base = 'https://kriosad.github.io/skvoz-jump/'

test('holiday challenges and records remain independent of classic runs', async () => {
    const url = linkFor(base, 0, 900, true)
    assert.deepEqual(readChallenge(url), { seed: 0, target: 900, hell: true })
    assert.equal(readChallenge(url + '&v=2'), null)
    assert.deepEqual(readChallenge(linkFor(url, 5, 800)), { seed: 5, target: 800 })
    const saved = new Map()
    globalThis.localStorage = { getItem: k => saved.get(k), setItem: (k,v) => saved.set(k,v) }
    const { recordRun } = await import('../src/game/records.js')
    recordRun(500, 60)
    recordRun(900, 10, true)
    const { records } = await import('../src/game/records.js?reload')
    assert.deepEqual(records(), {score: 500, stars: 60})
    assert.deepEqual(records(true), {score: 900, stars: 10})
})

test('links work in a project subdirectory and replace previous targets', () => {
    const url = linkFor(base + '?v=2&score=3&seed=2#old', 0, 7654)
    assert.equal(url, base + '?v=2&seed=0&score=7654')
    assert.deepEqual(readChallenge(url), { seed: 0, target: 7654 })
    assert.deepEqual(readChallenge(linkFor(base, 4294967295, 0)), { seed: 4294967295, target: 0 })
})

test('malformed challenges start a regular game', () => {
    for (const params of ['v=1&seed=2&score=1','seed=42','v=2&seed=01&score=4',
        'v=2&seed=4294967296&score=1', 'v=2&seed=1&score=-1', 'v=2&seed=2&score=1&seed=3',
        'v=2&seed=5&score=1e2', 'v=2&seed=8&score=']) {
        assert.equal(readChallenge(base + '?' + params), null)
    }
})
