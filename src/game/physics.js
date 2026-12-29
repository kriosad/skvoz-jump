import { distance, HEIGHT, wrap } from './course.js'

export const STEP = 1 / 60
export const SPEED = 280
export const FEET = 55
export const STAR_POINTS = 25

export function runner() {
    return { x: 240, y: 610, vy: 0, scroll: 0, highest: 610 }
}

// Advance exactly one tick. Only a downward crossing of the top can bounce.
// A thin or broken platform must never catch the head or side of the player.
export function step(player, direction, platforms) {
    const before = player.y + FEET
    player.x = wrap(player.x + direction * SPEED * STEP)
    player.vy = Math.min(990, player.vy + 1100 * STEP)
    player.y += player.vy * STEP
    player.highest = Math.min(player.highest, player.y)
    player.scroll = Math.min(player.scroll, player.y - 288)
    if (player.vy <= 0) return

    for (const p of platforms) {
        if (p.y >= player.scroll + HEIGHT || p.broken || before > p.y || player.y + FEET < p.y) continue
        if (Math.abs(distance(player.x, p.x)) > p.width / 2 + 13) continue
        player.y = p.y - FEET
        player.vy = p.kind === 'spring' ? -1000 : -760
        if (p.kind === 'brown') p.broken = true
        return p
    }
}

export const hasFallen = player => player.y >= player.scroll + HEIGHT + 8
export const enemyX = (enemy, seconds) =>
    enemy.x + Math.sin(seconds * enemy.speed + enemy.phase) * enemy.range

// Same narrow damage area as the old Arcade bodies (38 x 55 and 39 x 35).
export function hitsEnemy(player, enemy, seconds) {
    return Math.abs(distance(player.x, enemyX(enemy, seconds))) < 38 &&
        Math.abs(player.y + 21 - enemy.y) < 45
}
