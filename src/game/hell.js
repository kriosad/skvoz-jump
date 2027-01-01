import { WIDTH, HEIGHT, distance, wrap } from './course.js'
import { runner, FEET, STEP } from './physics.js'

// Local ticket class, awarded by this run's score including precision bonuses.
const classes = [
    [50000, 'SSS', 'Сквозь бог'], [25000, 'SS', 'Легенда'], [15000, 'S', 'АУФ'],
    [7500, 'A', 'Султан'], [3000, 'B', 'Свой'], [1000, 'C', 'Курьер'], [0, 'D', 'Турист']
]

export function ticketClass(score) {
    const [, rank, title] = classes.find(([goal]) => score >= goal)
    return { rank, title }
}

// All coordinates here (including the lava surface) are in world space.
// The two modes have separate random streams and movement rules; changing the
// holiday itinerary must never alter a classic challenge.
export function hellRunner() {
    return {
        ...runner(), vx: 0, lava: 780, cooling: 0, last: -1,
        jumps: 0, perfects: 0, combo: 0, maxCombo: 0, repeats: 0, bonus: 0,
        auf: 0, grade: 'normal'
    }
}

function takeOff(h, p) {
    const miss = Math.abs(distance(h.x, p.x)) / p.width
    const retry = p.index <= h.last
    const ring = p.kind === 'spring'
    h.vy = ring ? -1040 : -840
    h.grade = 'normal'
    if (p.kind === 'flat') p.broken = true
    if (h.last < 0 && p.index === 0) {
        h.last = 0 // Automatic launch doesn't count towards accuracy.
        return
    }

    h.jumps++
    h.last = Math.max(h.last, p.index)
    if (retry) {
        h.repeats++
        h.grade = 'repeat'
    } else if (ring) {
        h.grade = 'spring'
    } else if (miss <= .075) {
        h.grade = 'perfect'
        h.perfects++
        h.combo++
        h.maxCombo = Math.max(h.maxCombo, h.combo)
        h.bonus += 20 * Math.min(4, 1 + Math.floor(h.combo / 3))
        if (h.combo % 7 === 0) h.auf = 4
        // Compensate for extra flight time; the tide never retreats.
        h.cooling = .23
        h.vy *= Math.sqrt(1.18)
        return
    } else if (miss <= .20) {
        h.grade = 'good'
        h.bonus += 8
        h.cooling = .13
        h.vy *= Math.sqrt(1.10)
    } else if (miss >= .45) {
        h.grade = 'edge'
        h.bonus += 5
    }
    h.combo = 0
}

export function hellStep(h, direction, platforms, seconds) {
    const before = h.y + FEET
    // At 60 Hz: six frames to full speed, five to stop, nine to reverse.
    const delta = !direction ? 64 : h.vx * direction < 0 ? 96 : 320 / 6
    h.vx += Math.max(-delta, Math.min(delta, direction * 320 - h.vx))
    h.x = wrap(h.x + h.vx * STEP)
    h.vy = Math.min(1050, h.vy + 1350 * STEP)
    h.y += h.vy * STEP
    h.highest = Math.min(h.highest, h.y)
    h.scroll = Math.min(h.scroll, h.y - 288)
    h.auf = Math.max(0, h.auf - STEP)

    // At the start there is room for a second try. Near the end of the
    // ramp a clean route (or the ring shortcut) is required to stay ahead.
    const speed = Math.min(222, 42 + (610 - h.highest) / 73)
    if (h.cooling > 0) h.cooling -= STEP
    else h.lava -= speed * STEP
    h.lava = Math.min(h.lava, h.scroll + HEIGHT - 20)

    for (const p of platforms) {
        if (p.kind === 'motor') p.x = p.base + p.range * Math.sin(p.phase + p.speed * seconds)
    }
    if (h.vy <= 0) return
    for (const p of platforms) {
        if (p.broken || p.y >= h.lava || before > p.y || h.y + FEET < p.y) continue
        if (Math.abs(distance(h.x, p.x)) > p.width / 2 + 11) continue
        h.y = p.y - FEET
        takeOff(h, p)
        return p
    }
}

// Templates are mirrored, shifted, stretched vertically and interleaved with
// a guarded hairpin and an optional spring detour. Even the hardest templates
// have a route without a perfect bounce; precision buys shortcuts and time.
// Each entry is [lane, optional modifier]. A 'pair' is a two-jump shortcut.
const patterns = [
    [[105], [245], [388], [231]],
    [[238], [80], [230], [82], [240]],
    [[83], [397], [239], [90], [393]],
    [[240], [103, 'flat'], [248], [395, 'flat']],
    [[80], [246, 'pair'], [400, 'pair'], [236]],
    [[210], [362, 'motor'], [218], [75, 'flat']],
    [[403], [82, 'flat'], [398, 'flat'], [86, 'flat'], [246]],
    [[113], [247, 'motor'], [379], [247, 'motor'], [109]],
    [[230], [56, 'narrow'], [363, 'narrow'], [205, 'narrow'], [379]],
    [[89], [391, 'pair'], [224, 'pair'], [72, 'flat'], [395]],
    [[240], [83, 'flat'], [395, 'flat'], [239, 'motor'], [94]],
    [[108], [242, 'motor'], [393, 'flat'], [77, 'narrow'], [243, 'flat']],
    [[68], [414, 'narrow'], [76, 'narrow'], [405, 'narrow'], [249], [74, 'flat']],
    [[353], [216, 'motor'], [79, 'flat'], [213, 'motor'], [350, 'narrow'], [185, 'narrow']],
    [[76], [246, 'flat'], [391, 'motor'], [242, 'flat'], [79, 'narrow'], [389, 'narrow']],
    [[245], [69, 'narrow'], [248, 'narrow'], [68, 'narrow'], [241, 'narrow'], [409, 'flat']],
    [[405], [75, 'flat'], [241, 'flat'], [395, 'flat'], [78, 'flat'], [259, 'flat']],
    [[114], [253, 'motor'], [109, 'narrow'], [403, 'flat'], [261, 'motor'], [126, 'narrow']],
    [[330], [155, 'narrow'], [302, 'motor'], [155, 'narrow'], [335, 'narrow']],
    [[84], [399, 'narrow'], [70, 'pair'], [242, 'pair'], [395, 'flat'], [248, 'motor'], [102, 'narrow']]
]

export function* hellCourse(seed) {
    let state = Math.imul(seed, 0x9e3779b1)
    const roll = (min, max) => {
        state = (Math.imul(state, 1664525) + 1013904223) >>> 0
        return min + Math.floor(state / 4294967296 * (max - min + 1))
    }
    const phase = () => roll(0, 628) / 100
    let index = 0, x = 240, y = 700, previous = -1, ring
    const level = () => Math.min(1, index / 64)
    const gap = () => roll(157 + Math.floor(39 * level()), 174 + Math.floor(45 * level()))
    function row(lane, rise, kind = 'banana', width = 122 - Math.floor(53 * level())) {
        x = lane
        y -= rise
        const p = { index: ++index, x, y, width, kind }
        if (roll(0, 99) < 55 || index === 1) {
            const offset = index < 5 ? 0 : roll(-57, 57)
            p.star = { x: Math.max(24, Math.min(WIDTH - 24, x + offset)), y: y - 64 }
        }
        return p
    }
    yield { index, x, y, width: 148, kind: 'banana' }

    for (;;) {
        const difficulty = level()
        const limit = index === 0 ? 3 : index < 19 ? 7 : index < 34 ? 10 : patterns.length
        let pick
        do {
            // More technical sections dominate the late game, with an
            // occasional return to the opening patterns as a breather.
            pick = roll(index >= 34 && roll(0, 3) ? 7 : 0, limit - 1)
        } while (pick === previous || (index === 0 && pick === 1))
        previous = pick
        const pattern = patterns[pick]
        const shift = roll(-7, 7)
        const mirror = roll(0, 1) === 1
        const position = lane => (mirror ? WIDTH - lane : lane) + shift
        if (ring) {
            // Choose the bridge after seeing both sections. Avoid repeating
            // a lane, and keep both the normal and ring routes reachable.
            const first = position(pattern[0][0])
            const choices = []
            for (let lane = 66; lane <= 414; lane += 3) {
                const a = Math.abs(distance(x, lane))
                const b = Math.abs(distance(lane, first))
                if (Math.min(a, b) >= 55 && Math.max(a, b) <= 187) choices.push(lane)
            }
            const quick = choices.filter(lane => Math.abs(distance(lane, ring.x)) <= 193)
            const safe = quick.length ? quick : choices
            const spaced = safe.filter(lane => Math.min(
                Math.abs(distance(lane, x)), Math.abs(distance(lane, first))) >= 86)
            const lanes = spaced.length ? spaced : safe
            yield row(lanes[roll(0, lanes.length - 1)], roll(173, 187), 'banana', 118)
        }
        for (const [lane, modifier] of pattern) {
            const target = position(lane)
            const motor = modifier === 'motor'
            const rise = modifier === 'pair' ? 146 : motor ? Math.min(190, gap()) : gap()
            const p = row(target, rise, motor || modifier === 'flat' ? modifier : 'banana')
            if (modifier === 'narrow') p.width = 52
            if (motor) Object.assign(p, {
                base: target, range: 24 + Math.round(14 * difficulty),
                speed: 1.65 + difficulty, phase: phase()
            })
            yield p
        }

        // Turn back on the same side of a patrol. It cannot cover the
        // direct path even at the far end of its full movement envelope.
        const entry = x
        const side = entry < WIDTH / 2 ? 1 : -1
        const guard = row(entry + side * roll(84, 112), Math.max(178, gap()))
        const center = entry < 186 || entry > WIDTH - 186
            ? guard.x + side * 154
            : side > 0 ? 80 : 400
        const range = 28 + Math.floor(18 * difficulty)
        guard.enemy = {
            x: Math.max(36 + range, Math.min(WIDTH - 36 - range, center)),
            y: y - 45, range, speed: 1.8 + difficulty, phase: phase()
        }
        // Tempt players towards the patrol, but never let the doll hide
        // the star (or vice versa), even at the limit of its swing.
        const patrol = distance(guard.x, guard.enemy.x)
        const reach = Math.min(68, Math.abs(patrol) - range - 60)
        guard.star = { x: guard.x + Math.sign(patrol) * reach, y: y - 70 }
        yield guard
        yield row(entry, gap())

        // Recovery section. Either follow the wide banana or risk the
        // smaller ring to bypass a ledge. Its 392 px jump spans both gaps.
        const rest = row(entry + side * roll(80, 112), gap(), 'banana', 127)
        const ringX = wrap(entry - side * 152)
        ring = { index, x: Math.max(50, Math.min(430, ringX)), y, width: 82, kind: 'spring' }
        rest.spring = ring
        yield rest
        yield row(x + (x < 240 ? 1 : -1) * roll(90, 133), roll(174, 193))
    }
}
