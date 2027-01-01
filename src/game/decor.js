import { WIDTH } from './course.js'

// Logical dimensions match the view boxes, independent of the SVG raster size.
export const DOODLES = [
    { key: 'limo', width: 136, height: 80 },
    { key: 'folder', width: 104, height: 84 },
    { key: 'wolf', width: 100, height: 84 },
    { key: 'courier', width: 100, height: 92 },
    { key: 'stamp', width: 123, height: 90 },
    { key: 'tokyo', width: 112, height: 80 },
    { key: 'offline', width: 119, height: 85 }
]

const box = (x, y, w, h) => ({ x, y, w, h })
const overlaps = (a, b, pad) => Math.abs(a.x - b.x) < (a.w + b.w) / 2 + pad &&
    Math.abs(a.y - b.y) < (a.h + b.h) / 2 + pad

function reserved(row) {
    const rects = [row.kind === 'motor'
        ? box(row.base, row.y + 12, row.width + 2 * row.range, 54)
        : box(row.x, row.y + 21, row.width, 42)]
    if (row.spring) rects.push(box(row.spring.x, row.y + 32, row.spring.width, 64))
    if (row.star) rects.push(box(row.star.x, row.star.y, 38, 38))
    if (row.enemy) {
        const { x, y, range } = row.enemy
        rects.push(box(x, y, 2 * (range + 55), 102))
    }
    if (row.index === 0) rects.push(box(240, 607, 88, 125))
    return rects
}

// Place each illustration only after its upper neighbour has been generated.
// Position is fixed in world coordinates. No rerolls or moving decorations.
export function planDoodle(row, rows, seed, ordinal, collection = DOODLES) {
    const art = collection[(seed + ordinal) % collection.length]
    const neighbours = rows.map(r => r.doodle).filter(Boolean)
    const last = neighbours.at(-1)
    const right = last ? last.x < WIDTH / 2 : seed % 2 === 0
    const tilt = 5 + ((seed + row.index * 3) % 5)
    const radians = tilt * Math.PI / 180
    const obstacles = rows.filter(r => Math.abs(r.y - row.y) < 225).flatMap(reserved)
    const fit = scale => {
        const width = Math.round(art.width * scale)
        const height = Math.round(art.height * scale)
        const w = Math.ceil(width * Math.cos(radians) + height * Math.sin(radians))
        const h = Math.ceil(height * Math.cos(radians) + width * Math.sin(radians))
        const spot = findGap(row.y, w, h, right, obstacles, neighbours)
        if (spot) return { key: art.key, width, height, ...spot, angle: spot.x > WIDTH / 2 ? tilt : -tilt }
    }
    // Reduce size only to break up a long blank stretch.
    return fit(1) ?? ((!last || last.y - row.y > 235) ? fit(0.78) : null)
}

function findGap(y, w, h, right, obstacles, neighbours) {
    for (const fromRight of [right, !right]) {
        for (const dy of [0, -26, 28, -50, 50]) {
            for (const margin of [34, 64, 18, 106, 154, (WIDTH - w) / 2]) {
                const x = fromRight ? WIDTH - margin - w / 2 : margin + w / 2
                const candidate = box(x, y + dy, w, h)
                if (obstacles.some(rect => overlaps(candidate, rect, 15))) continue
                if (neighbours.some(d => overlaps(candidate, d, 54) || Math.abs(d.y - candidate.y) < 140)) continue
                return candidate
            }
        }
    }
    // A dense spring or patrol section can leave no safe gap. Leave the paper blank.
    return null
}

export function doodleOpacity(doodle, player) {
    const dx = Math.abs(player.x - doodle.x)
    const x = Math.min(dx, WIDTH - dx) - doodle.w / 2 - 48
    const y = Math.abs(player.y - doodle.y) - doodle.h / 2 - 64
    const fade = Math.max(0, Math.min(1, Math.max(x, y) / 36))
    return 0.43 * 1.1 * fade
}
