export const WIDTH = 480
export const HEIGHT = 800
export const wrap = x => (x + WIDTH) % WIDTH
export const distance = (x, to) => wrap(to - x + WIDTH / 2) - WIDTH / 2

// One private random stream per course. Never consume it for animation or input.
function random(seed) {
    let state = seed
    return (min, max) => {
        state = (Math.imul(state, 1664525) + 1013904223) >>> 0
        return min + Math.floor(state / 4294967296 * (max - min + 1))
    }
}

export function* course(seed) {
    const roll = random(seed)
    let x = 240, y = 700, width = 132
    let enemyAt = roll(7, 9), springAt = roll(4, 5), lastBrown = 0
    yield { index: 0, x, y, width, kind: 'green' }

    for (let index = 1; ; index++) {
        const level = Math.min(1, index / 48)
        const patrol = index === enemyAt
        const afterPatrol = index === enemyAt + 1
        const rest = index % 9 === 0 || index % 9 === 1
        // Leave room under the lookout. Adjacent jumps stay on its safe side.
        const near = patrol || afterPatrol
        const gap = near || index === enemyAt - 1 ? roll(145, 172)
            : rest ? roll(104, 128)
            : roll(115 + Math.floor(level * 31), 138 + Math.floor(level * 63))
        y -= gap
        width = 128 - Math.floor(level * 32) + (rest ? 4 : 0)
        const prev = x
        const min = near ? 46 : index <= 3 ? 100 : rest ? 58 : 78 + Math.floor(level * 32)
        const max = near ? 95 : rest ? 137 : 149 + Math.floor(level * 66)
        // Uniform choice among valid lanes includes short cuts across the seam.
        const lanes = []
        for (let lane = 72; lane <= 408; lane += 8) {
            const dx = Math.abs(distance(prev, lane))
            if (dx >= min && dx <= max) lanes.push(lane)
        }
        const shortcuts = lanes.filter(lane => Math.abs(lane - prev) > WIDTH / 2)
        const choices = shortcuts.length && roll(0, 99) < 52 ? shortcuts : lanes
        x = choices[roll(0, choices.length - 1)]
        const fragile = index > 4 && !near && index - lastBrown >= 3 && roll(0, 99) < 14 + level * 23
        if (fragile) lastBrown = index
        const row = { index, x, y, width, kind: fragile ? 'brown' : 'green' }

        if (patrol) {
            // Aim away from the inbound path, keeping the whole patrol visible.
            const center = wrap(x + distance(x, prev) / 2 + WIDTH / 2)
            const range = 28 + Math.floor(level * 22)
            row.enemy = {
                x: Math.max(36 + range, Math.min(WIDTH - 36 - range, center)),
                y: y - 45, range, speed: 1.6 + level, phase: roll(0, 628) / 100
            }
        }
        if (afterPatrol) enemyAt = index + roll(5, 8) - Math.floor(level * 2)

        // Springs are optional detours. The direct route always remains intact.
        if (index >= springAt && !near && index !== enemyAt - 1) {
            const side = lanes.filter(lane => Math.abs(distance(x, lane)) >= 150 && Math.abs(distance(prev, lane)) >= 88)
            if (side.length) {
                row.spring = { x: side[roll(0, side.length - 1)], y, width: 106, kind: 'spring' }
                springAt = index + roll(6, 9)
            }
        }
        if (index === 1 || roll(0, 99) < 48) {
            const offset = index < 4 || near ? 0 : roll(-68, 68)
            row.star = { x: Math.max(22, Math.min(458, x + offset)), y: y - 64 }
        }
        yield row
    }
}
