import { distance } from '../src/game/course.js'
import { FEET, STEP, hitsEnemy } from '../src/game/physics.js'
import { hellCourse, hellRunner, hellStep } from '../src/game/hell.js'

// Drives only left / release / right. Wait after each bounce, then react to
// visible positions on an input clock coarser than the 60 Hz simulation.
export function climb(seed, { count = 160, delay = 12, interval = 5, rings = false, offset = 0 } = {}) {
    const route = hellCourse(seed)
    const rows = Array.from({ length: count + 4 }, () => route.next().value)
    const hero = hellRunner()
    let tick = 0, seconds = 0, index = 0, skips = 0, springs = 0, wraps = 0, minLava = Infinity
    const fail = why => {
        throw new Error(JSON.stringify({ why, seed, tick, hero, index, local: rows.slice(index - 1, index + 2) }))
    }
    while (index < count) {
        if (hero.grade === 'perfect' && rings && hero.y + FEET - rows[index + 1].y <= 300) {
            index++
            skips++
        }
        const row = rows[index]
        const target = rings && row.spring ? row.spring : row
        const local = rows.slice(Math.max(index - 3, 0), index + 5)
        const platforms = local.flatMap(p => p.spring ? [p, p.spring] : [p])
        let landed
        let input = 0
        for (let t = 0; t < 115 && !landed; t++) {
            if (t >= delay && (t - delay) % interval === 0) {
                const dx = distance(hero.x + hero.vx / 30, target.x + offset)
                input = Math.abs(dx) < 8 ? 0 : Math.sign(dx)
            }
            const prev = hero.x
            const scroll = hero.scroll
            const lava = hero.lava
            tick++
            seconds += STEP
            landed = hellStep(hero, input, platforms, seconds)
            if (scroll < hero.scroll || lava < hero.lava) fail('retreat')
            if (Math.abs(hero.x - prev) > 240) wraps++
            minLava = Math.min(minLava, hero.lava - hero.y - FEET)
            if (minLava <= 0) fail('lava')
            for (const p of local) {
                if (p.enemy && hero.auf <= 0 && hitsEnemy(hero, p.enemy, seconds)) fail('enemy')
            }
        }
        if (landed !== target) fail('miss')
        if (landed.kind === 'spring') {
            springs++
            skips++
            index++
        }
        index++
    }
    return { hero, skips, springs, wraps, minLava, tick }
}
